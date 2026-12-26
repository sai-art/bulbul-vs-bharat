// Teach the Bulbul. One line in every language, five feelings, three tries for each. People hear the tries without names and
// pick the one that feels right, or say that none does. When enough people agree, that becomes the recipe for the feeling in
// that language, and the agents on this site start to speak that way.
import { randomBytes } from 'node:crypto';
import { measure, runJobs } from './checkup.js';
import { EMOTIONS, LANGS, MIN_GUESSES, TAGS, TAKES, lineById } from './config.js';
import { fairLines, range } from './game.js';
import { coachTake, hear, saidTheLine } from './sarvam.js';
import { many, one, toObject } from './store.js';
import { prepare } from './wav.js';

export const TRIES = ['plain', 'asked', 'bold'];
const ANSWERS = [...TRIES, 'none'], key = (lang, feeling, kind) => `lesson:${lang}|${kind === 'plain' ? 'any' : feeling}|${kind}`; // the plain try is the same for every feeling
const taughtKey = (session) => `taught:${session}`;
const read = (s) => JSON.parse(s || 'null');

/** The line of a language: the first that every feeling already has a voice for, and that the home page does not play as its example. */
async function lineOf(lang) {
  const kept = await one('GET', `lesson:line:${lang}`); if (kept) return lineById(kept);
  const ids = (await many(EMOTIONS.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`]))).flat();
  const clips = ids.length ? (await one('MGET', ...ids.map((id) => `clip:${id}`))).filter(Boolean).map((c) => JSON.parse(c)).filter((c) => !c.take) : [];
  const full = (await fairLines(lang)).filter((l) => !l.matched && EMOTIONS.every((e) => clips.some((c) => c.line === l.id && c.emotion === e)));
  const line = full.find((l) => !l.id.endsWith('-who')) || full[0]; if (!line) return null;
  await one('SET', `lesson:line:${lang}`, line.id);
  return line;
}
/** Is every word still there? A check that is down makes no claim. */
const wordsKept = (wav, line) => hear(wav, line.lang).then((heard) => saidTheLine(line, heard)).then((p) => p >= 0.6).catch((e) => { console.error(e.message); return null; });

async function makeTry(line, feeling, kind) {
  let wav, words = null;
  if (kind === 'asked') {
    // The game already has this voice, and the check-up may have tested its words, so it is copied and not made again.
    const ids = await one('SMEMBERS', `pool:${line.lang}:bulbul:${feeling}`), clip = (await one('MGET', ...ids.map((x) => `clip:${x}`))).map(read).find((c) => c && c.line === line.id && !c.take);
    wav = Buffer.from(await one('GET', `audio:${clip.id}`), 'base64');
    const tested = (await one('LRANGE', 'checkup', 0, -1)).map(read).find((c) => c.id === clip.id); words = tested ? tested.same >= 0.6 : await wordsKept(wav, line);
  } else {
    // If a word was lost, it gets one more chance. After that the voice stays as it is, and the page says so.
    for (let n = 0; n < 2; n++) { ({ wav } = prepare(await coachTake(line.text, line.lang, feeling, kind))); words = await wordsKept(wav, line); if (words !== false) break; }
  }
  const id = randomBytes(8).toString('hex');
  await many([['SET', `audio:${id}`, wav.toString('base64')], ['SET', key(line.lang, feeling, kind), JSON.stringify({ id, line: line.id, words, pitch: measure(wav).pitch })]]);
}
/** Makes the missing tries, a few per call. The list is fixed and each is made once, so anyone may call it and it cannot run up a bill. */
export async function growLessons() {
  const all = Object.keys(LANGS).flatMap((lang) => [[lang, 'happy', 'plain'], ...EMOTIONS.flatMap((e) => [[lang, e, 'asked'], [lang, e, 'bold']])]);
  const have = await one('MGET', ...all.map((a) => key(...a))), missing = all.filter((_, i) => !have[i]), lines = {};
  for (const lang of new Set(missing.map(([l]) => l))) lines[lang] = await lineOf(lang);
  const jobs = missing.filter(([lang]) => lines[lang]).map(([lang, e, kind]) => [`try:${lang}:${e}:${kind}`, () => makeTry(lines[lang], e, kind)]);
  return { left: missing.length, ...(await runJobs(jobs)) };
}

/** The next feeling this visitor has not taught yet. Which try is which stays on the server until they pick. */
export async function lesson(lang, session) {
  const kinds = EMOTIONS.flatMap((e) => TRIES.map((k) => key(lang, e, k))), found = (await one('MGET', ...kinds)).map(read);
  const ready = EMOTIONS.map((feeling, i) => ({ feeling, tries: found.slice(i * 3, i * 3 + 3) })).filter((x) => x.tries.every(Boolean));
  if (!ready.length) return null;
  const [mine, tally] = await many([['SMEMBERS', taughtKey(session)], ['HGETALL', 'teach']]), n = toObject(tally);
  const left = ready.filter((x) => !mine.includes(`${lang}|${x.feeling}`)), of = ready.length;
  if (!left.length) return { done: true, of };
  const picks = (f) => ANSWERS.reduce((a, k) => a + (n[`${lang}|${f}|${k}`] || 0), 0);
  // The feeling with the fewest picks comes first, so every recipe grows at the same speed.
  const { feeling, tries } = left.map((x) => [picks(x.feeling), Math.random(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
  const order = TRIES.map((kind, i) => ({ kind, ...tries[i] })).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x), id = randomBytes(8).toString('hex'), line = lineById(tries[0].line);
  await many([['SET', `teaching:${id}`, JSON.stringify({ lang, feeling, tries: order.map(({ kind, words }) => ({ kind, words })) })], ['EXPIRE', `teaching:${id}`, 7200]]);
  return { id, feeling, text: line.text, roman: line.roman, tries: order.map((x) => x.id), step: of - left.length + 1, of };
}

/** Counts one pick for each visitor and feeling. -1 means that none of the three felt right. */
export async function teach(id, session, index) {
  const open = /^[a-f0-9]{16}$/.test(id || '') && read(await one('GET', `teaching:${id}`));
  if (!open || !Number.isInteger(index) || index < -1 || index > 2) return null;
  const { lang, feeling, tries } = open, kind = index < 0 ? 'none' : tries[index].kind;
  const [isNew] = await many([['SADD', taughtKey(session), `${lang}|${feeling}`], ['EXPIRE', taughtKey(session), 2592000]]);
  if (isNew) await one('HINCRBY', 'teach', `${lang}|${feeling}|${kind}`, 1);
  return { feeling, tries, kind, counted: Boolean(isNew), picks: judge(toObject(await one('HGETALL', 'teach')), [lang], feeling) };
}

/** Counts for one feeling. `best` is named only after enough picks, and only if it is clearly ahead of a lucky one in three. */
function judge(tally, langs, feeling) {
  const c = Object.fromEntries(ANSWERS.map((k) => [k, langs.reduce((a, l) => a + (tally[`${l}|${feeling}|${k}`] || 0), 0)])), n = ANSWERS.reduce((a, k) => a + c[k], 0);
  const [top, second] = [...ANSWERS].sort((a, b) => c[b] - c[a]);
  return { ...c, n, best: n >= MIN_GUESSES && c[top] > c[second] && range(c[top], n)[0] > 1 / 3 ? top : null };
}
/** The recipe book: picks and winners for each language and feeling, and for each feeling across languages. */
export async function recipes() {
  const tally = toObject(await one('HGETALL', 'teach')), langs = Object.keys(LANGS), book = (l) => Object.fromEntries(EMOTIONS.map((e) => [e, judge(tally, l, e)]));
  const all = book(langs);
  return { n: EMOTIONS.reduce((a, e) => a + all[e].n, 0), least: MIN_GUESSES, all, langs: Object.fromEntries(langs.map((l) => [l, book([l])])) };
}
/** What each try sends to the voice, so that anyone can use a recipe. */
export const settings = (lang, feeling, kind) => (kind === 'plain' ? {} : { tag: TAGS[feeling], ...(kind === 'bold' ? TAKES[1].settings(feeling, lang) : {}) });
export async function openBook() {
  const { n, least, langs } = await recipes();
  return { about: 'Picks from "Teach the Bulbul". People heard three AI voices without names and chose the one that fits the feeling, or none. A recipe is named after ' + least + ' picks, if it is clearly ahead of a lucky one in three. One line per language, so treat it as a lead. Players chose to take part.', picks: n,
    recipes: Object.entries(langs).flatMap(([lang, book]) => EMOTIONS.map((feeling) => ({ lang, language_code: LANGS[lang].code, feeling, picks: Object.fromEntries(ANSWERS.map((k) => [k, book[feeling][k]])), recipe: book[feeling].best, settings: book[feeling].best && book[feeling].best !== 'none' ? settings(lang, feeling, book[feeling].best) : null }))) };
}
/** How the agents say a feeling: the way people taught, once there is a winner. Until then, the feeling is simply asked for. */
export async function learned(lang, feeling) {
  if (!EMOTIONS.includes(feeling)) return null;
  const { best } = judge(toObject(await one('HGETALL', 'teach')), [lang], feeling);
  return best && best !== 'none' ? best : null;
}
