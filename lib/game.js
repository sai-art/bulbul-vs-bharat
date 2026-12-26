import { AGENTS, FIT } from './agents.js';
import { randomBytes } from 'node:crypto';
import { EMOTIONS, LANGS, LINES, MIN_GUESSES, RATINGS, REASONS, TAKES, lineById } from './config.js';
import { many, one, toObject } from './store.js';

const SOURCES = ['human', 'bulbul'];
const pool = (lang, src, emotion) => `pool:${lang}:${src}:${emotion}`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

export const getClip = async (id) => JSON.parse((await one('GET', `clip:${id}`)) || 'null');

export async function saveClip({ line, emotion, src, wav, session, deleteHash, take, from }) {
  const id = randomBytes(8).toString('hex');
  const clip = { id, line: line.id, lang: line.lang, emotion, src, at: new Date().toISOString() };
  if (deleteHash) clip.deleteHash = deleteHash;
  if (src === 'bulbul') clip.take = take || 0;
  if (from) clip.from = from; // an open dataset, not a player
  const cmds = [['SET', `audio:${id}`, wav.toString('base64')], ['SET', `clip:${id}`, JSON.stringify(clip)], ['SADD', pool(line.lang, src, emotion), id]];
  if (session) cmds.push(['SADD', `seen:${session}`, id], ['EXPIRE', `seen:${session}`, 604800]);
  await many(cmds);
  return clip;
}

export async function removeClip(clip) {
  await many([['SREM', pool(clip.lang, clip.src, clip.emotion), clip.id], ['DEL', `clip:${clip.id}`, `audio:${clip.id}`]]);
}

/** The lines of a language that Prism has not flagged for giving the feeling away in words alone. */
export async function fairLines(lang) {
  const lines = LINES.filter((l) => l.lang === lang), checks = await one('MGET', ...lines.map((l) => `check:${l.id}`));
  const fair = lines.filter((_, i) => !checks[i] || JSON.parse(checks[i]).neutral);
  return fair.length ? fair : lines;
}

/** Picks a clip this player has not met. Source and emotion are drawn first, so each gets an equal share. */
export async function nextClip(lang, session, heard = []) {
  const cells = SOURCES.flatMap((s) => EMOTIONS.map((e) => [s, e]));
  const [seen, ...sets] = await many([['SMEMBERS', `seen:${session}`], ...cells.map(([s, e]) => ['SMEMBERS', pool(lang, s, e)])]);
  const met = new Set([...seen, ...heard]), fair = new Set((await fairLines(lang)).map((l) => l.id));
  const fresh = cells.map((c, i) => [c, shuffle(sets[i].filter((id) => !met.has(id)))]);
  for (const src of shuffle(SOURCES)) {
    for (const [, ids] of shuffle(fresh.filter(([[s], ids]) => s === src && ids.length))) {
      for (const id of ids) {
        const clip = await getClip(id);
        // A matched sentence is played only when both the actor and the AI have it. Otherwise the words would give the speaker away.
        if (clip && fair.has(clip.line) && (!lineById(clip.line)?.matched || await counterpart(clip))) return clip;
      }
    }
  }
  return null;
}

export async function counterpart(clip) {
  const other = clip.src === 'human' ? 'bulbul' : 'human';
  const ids = await one('SMEMBERS', pool(clip.lang, other, clip.emotion));
  if (!ids.length) return null;
  const clips = (await one('MGET', ...ids.map((id) => `clip:${id}`))).filter(Boolean).map((c) => JSON.parse(c)).filter((c) => c.line === clip.line);
  return clips.length ? pick(clips).id : null;
}

/** `more` holds the optional extras: how sure the player is, and one blind rating. */
export async function vote(clip, session, guess, saysHuman, more = {}) {
  const [isNew] = await many([['SADD', `voted:${clip.id}`, session], ['SADD', `seen:${session}`, clip.id], ['EXPIRE', `seen:${session}`, 604800]]);
  if (isNew) {
    const felt = guess === clip.emotion, knew = saysHuman === (clip.src === 'human'), who = `${clip.lang}|${clip.src}`;
    await many([
      ['HINCRBY', 'tally', `${clip.lang}|${clip.src}|${clip.emotion}|${guess}`, 1],
      ['HINCRBY', 'source', `${clip.lang}|${clip.src}|${saysHuman ? 'human' : 'bulbul'}`, 1],
      ['HINCRBY', `clipvotes:${clip.id}`, guess, 1],
      ['RPUSH', 'votes', JSON.stringify({ clip: clip.id, line: clip.line, lang: clip.lang, src: clip.src, take: clip.take ?? '', emotion: clip.emotion, guess, saysHuman, at: new Date().toISOString(), sure: more.sure ?? '', question: more.rate?.[0] ?? '', rating: more.rate?.[1] ?? '', from: clip.from || (clip.src === 'human' ? 'player' : 'ai') })],
      ...(typeof more.sure === 'boolean' ? [['HINCRBY', 'sure', `${who}|${more.sure ? 'sure' : 'unsure'}|${felt ? 1 : 0}|${knew ? 1 : 0}`, 1]] : []),
      ...(more.rate ? [['HINCRBY', 'ratings', `${who}|${more.rate[0]}|${more.rate[1]}`, 1]] : []),
      ...(lineById(clip.line)?.matched ? [['HINCRBY', 'matched', `${clip.src}|${clip.emotion}|${felt ? 'right' : 'wrong'}|${saysHuman ? 'human' : 'bulbul'}`, 1]] : []),
      ...(clip.src === 'bulbul' ? [['HINCRBY', 'takes', `${clip.lang}|${clip.emotion}|${clip.take || 0}|${guess === clip.emotion ? 'right' : 'wrong'}`, 1]] : [])
    ]);
  }
  const votes = toObject(await one('HGETALL', `clipvotes:${clip.id}`));
  return { counted: Boolean(isNew), right: votes[clip.emotion] || 0, total: Object.values(votes).reduce((a, b) => a + b, 0) };
}

/** Counts why a voice sounded like AI, once per player and clip, and only from players who guessed it. */
export async function why(clip, session, reasons, note) {
  if (!(await one('SMEMBERS', `voted:${clip.id}`)).includes(session)) return { counted: false };
  if (!(await one('SADD', `why:${clip.id}`, session))) return { counted: false };
  await many([
    ['HINCRBY', 'reasons', `${clip.lang}|${clip.src}|people`, 1],
    ...reasons.map((r) => ['HINCRBY', 'reasons', `${clip.lang}|${clip.src}|${r}`, 1]),
    ...(note ? [['RPUSH', 'notes', JSON.stringify({ lang: clip.lang, src: clip.src, emotion: clip.emotion, line: clip.line, note, at: new Date().toISOString().slice(0, 10) })]] : [])
  ]);
  return { counted: true };
}

/** 95% Wilson interval: the honest range around a percentage when there are few guesses. */
export function range(right, n) {
  if (!n) return null;
  const z = 1.96, p = right / n, d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d, half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

function score(cells) {
  const n = cells.reduce((s, c) => s + c.n, 0), right = cells.reduce((s, c) => s + c.right, 0);
  return { n, right, share: n >= MIN_GUESSES ? right / n : null, range: n >= MIN_GUESSES ? range(right, n) : null };
}

export async function stats() {
  const [t, s, r, k, q, c, w, m, f] = await many([['HGETALL', 'tally'], ['HGETALL', 'source'], ['GET', 'report'], ['HGETALL', 'takes'], ['HGETALL', 'ratings'], ['HGETALL', 'sure'], ['HGETALL', 'reasons'], ['HGETALL', 'matched'], ['HGETALL', 'fit']]);
  const tally = toObject(t), source = toObject(s), takes = toObject(k);
  const cellsOf = (lang, src) => EMOTIONS.map((e) => {
    const guesses = Object.fromEntries(EMOTIONS.map((g) => [g, tally[`${lang}|${src}|${e}|${g}`] || 0]));
    return { emotion: e, guesses, n: Object.values(guesses).reduce((a, b) => a + b, 0), right: guesses[e] };
  });
  const build = (langs) => Object.fromEntries(SOURCES.map((src) => {
    const per = langs.map((l) => cellsOf(l, src));
    const cells = EMOTIONS.map((emotion, i) => {
      const guesses = Object.fromEntries(EMOTIONS.map((g) => [g, per.reduce((a, p) => a + p[i].guesses[g], 0)]));
      const cell = { n: per.reduce((a, p) => a + p[i].n, 0), right: per.reduce((a, p) => a + p[i].right, 0) };
      return { emotion, guesses, ...score([cell]) };
    });
    const yes = langs.reduce((a, l) => a + (source[`${l}|${src}|human`] || 0), 0), no = langs.reduce((a, l) => a + (source[`${l}|${src}|bulbul`] || 0), 0);
    return [src, { ...score(cells), cells, asHuman: yes, thoughtHuman: yes + no >= MIN_GUESSES ? yes / (yes + no) : null }];
  }));
  const langs = Object.keys(LANGS);
  const all = build(langs);
  // A rematch is a feeling where Bulbul has been heard in more than one way.
  const rematches = langs.flatMap((l) => EMOTIONS.map((e) => ({
    lang: l, emotion: e,
    takes: TAKES.map((take, i) => { const right = takes[`${l}|${e}|${i}|right`] || 0; return { name: take.name, take: i, ...score([{ right, n: right + (takes[`${l}|${e}|${i}|wrong`] || 0) }]) }; }).filter((x) => x.n)
  }))).filter((x) => x.takes.length > 1);
  const card = { ...voiceCard(langs, toObject(q), toObject(c), toObject(w)), matched: matchedCard(toObject(m)), fit: fitCard(langs, toObject(f)) };
  return { card, rematches, minGuesses: MIN_GUESSES, chance: 1 / EMOTIONS.length, guesses: all.human.n + all.bulbul.n, all, langs: Object.fromEntries(langs.map((l) => [l, build([l])])), verdict: verdict(all), report: r ? JSON.parse(r) : null };
}

/** The parts of the report card beyond the feeling: ratings, confidence and reasons, as plain counts for each language. */
function voiceCard(langs, ratings, sure, reasons) {
  const each = (make) => Object.fromEntries(langs.map((l) => [l, Object.fromEntries(SOURCES.map((src) => [src, make(`${l}|${src}`)]))]));
  return {
    ratings: each((k) => Object.fromEntries(RATINGS.map((q) => [q, ['yes', 'partly', 'no'].map((a) => ratings[`${k}|${q}|${a}`] || 0)]))),
    sure: each((k) => Object.fromEntries(['sure', 'unsure'].map((x) => { const n = (f, w) => sure[`${k}|${x}|${f}|${w}`] || 0; return [x, { n: n(0, 0) + n(0, 1) + n(1, 0) + n(1, 1), felt: n(1, 0) + n(1, 1), knew: n(0, 1) + n(1, 1) }]; }))),
    reasons: each((k) => ({ people: reasons[`${k}|people`] || 0, ...Object.fromEntries(REASONS.map((r) => [r, reasons[`${k}|${r}`] || 0])) }))
  };
}

/** Which jobs the voice suits, from the Agent Factory: [yes, partly, no] for each language and agent. */
const fitCard = (langs, fit) => Object.fromEntries(langs.map((l) => [l, Object.fromEntries(Object.keys(AGENTS).map((a) => [a, FIT.map((x) => fit[`${a}|${l}|${x}`] || 0)]))]));

/** Actors and AI on the same sentences and the same four feelings. */
function matchedCard(m) {
  return Object.fromEntries(SOURCES.map((src) => {
    const cell = (e) => { const get = (f, w) => m[`${src}|${e}|${f}|${w}`] || 0, right = get('right', 'human') + get('right', 'bulbul'), wrong = get('wrong', 'human') + get('wrong', 'bulbul'); return { emotion: e, ...score([{ right, n: right + wrong }]), asHuman: get('right', 'human') + get('wrong', 'human') }; };
    const cells = EMOTIONS.filter((e) => e !== 'confused').map(cell);
    return [src, { ...score(cells), cells, asHuman: cells.reduce((a, c) => a + c.asHuman, 0) }];
  }));
}

export function verdict({ human, bulbul }) {
  // One recording, or one feeling, cannot speak for people. Both sides need most of the feelings.
  const wide = (side) => !side.cells || side.cells.filter((c) => c.n).length >= 4;
  if (human.share === null || bulbul.share === null || !wide(human) || !wide(bulbul)) return 'open';
  if (human.range[0] > bulbul.range[1]) return 'human';
  if (bulbul.range[0] > human.range[1]) return 'bulbul';
  return 'close';
}

/** The feelings where Bulbul most needs another try: heard enough, and behind people or below half right. */
export const weakest = (s) => Object.entries(s.langs).flatMap(([lang, v]) => v.bulbul.cells.map((c, i) => ({ lang, emotion: c.emotion, share: c.share, people: v.human.cells[i].share })))
  .filter((c) => c.share !== null && (c.share < 0.5 || (c.people !== null && c.share < c.people)))
  .sort((a, b) => a.share - b.share).slice(0, 3);

/** The facts Sarvam 105B may use, already rounded and worded. */
export function factsFrom(s) {
  const pct = (x) => Math.round(x * 100);
  const read = (side) => side.cells.map((c) => (c.share === null ? { feeling: c.emotion, note: 'too few guesses' } : {
    feeling: c.emotion, recognised_percent: pct(c.share), guesses: c.n,
    most_often_mistaken_for: Object.entries(c.guesses).filter(([g, n]) => g !== c.emotion && n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'nothing'
  }));
  return {
    total_guesses: s.guesses, random_guessing_percent: pct(s.chance),
    ai_voice: { overall_percent: s.all.bulbul.share === null ? 'too few guesses' : pct(s.all.bulbul.share), taken_for_a_person_percent: s.all.bulbul.thoughtHuman === null ? 'too few guesses' : pct(s.all.bulbul.thoughtHuman), feelings: read(s.all.bulbul) },
    people: { overall_percent: s.all.human.share === null ? 'too few guesses' : pct(s.all.human.share), feelings: read(s.all.human) },
    second_tries_by_ai: s.rematches.filter((r) => r.takes.every((x) => x.share !== null)).map((r) => ({ language: r.lang, feeling: r.emotion, ways: r.takes.map((x) => ({ way: x.name, recognised_percent: pct(x.share), guesses: x.n })) })),
    comparison: { open: 'not enough guesses to compare', close: 'too close to call', human: 'people are ahead', bulbul: 'the AI voice is ahead' }[s.verdict],
    warning: 'Players chose to take part, so this is not a controlled study.'
  };
}
/** True when every number in the text also appears in the facts. A report that invents a number is thrown away. */
export function onlyKnownNumbers(text, facts) {
  const known = new Set(JSON.stringify(facts).match(/\d+/g));
  return (text.replace(/105B|V4|\bv4\b/gi, '').match(/\d+(?:\.\d+)?/g) || []).every((n) => known.has(n));
}
