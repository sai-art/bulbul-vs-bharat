// The voice check-up: what can be measured about the AI voice without a listener.
// 1. Words: Saaras writes down each clip, and Prism says whether it is still the same sentence.
// 2. Change: plain code measures how far pitch and speed move between feelings, for the AI and for professional actors.
// Everything here is a fixed list, done once and kept, so anyone may call it and it cannot run up a bill.
import { BASELINE, fetchClip } from './baseline.js';
import { EMOTIONS, LANGS, LINES } from './config.js';
import { saveClip } from './game.js';
import { hear, perform, saidTheLine, translate, wordsGiveAway } from './sarvam.js';
import { many, one } from './store.js';
import { RATE, prepare, readWav } from './wav.js';

const PAD = 0.24; // prepare() leaves this much quiet around every clip
/** Middle pitch in Hz, how far the pitch moves (in semitones) and length in seconds. */
export function measure(wav) {
  const x = readWav(wav).samples, half = new Float32Array(x.length >> 1), rate = RATE / 2, size = 320, hop = 80, found = [];
  for (let i = 0; i < half.length; i++) half[i] = (x[2 * i] + x[2 * i + 1]) / 2;
  let top = 0; for (const v of half) top = Math.max(top, Math.abs(v));
  const low = Math.floor(rate / 450), high = Math.ceil(rate / 70);
  for (let at = 0; at + size + high < half.length; at += hop) {
    let power = 0; for (let i = 0; i < size; i++) power += half[at + i] ** 2;
    if (Math.sqrt(power / size) < top * 0.06) continue;
    const match = new Float32Array(high + 1); let best = 0;
    for (let lag = low; lag <= high; lag++) {
      let s = 0, e = 0; for (let i = 0; i < size; i++) { s += half[at + i] * half[at + i + lag]; e += half[at + i + lag] ** 2; }
      match[lag] = s / Math.sqrt(power * e + 1e-9); best = Math.max(best, match[lag]);
    }
    if (best < 0.6) continue;
    // The first strong peak is the pitch. Later ones are its echoes at half the pitch.
    for (let lag = low + 1; lag < high; lag++) if (match[lag] >= best * 0.88 && match[lag] >= match[lag - 1] && match[lag] >= match[lag + 1]) { found.push(rate / lag); break; }
  }
  found.sort((a, b) => a - b);
  const q = (p) => found[Math.floor(p * (found.length - 1))];
  return { pitch: found.length < 8 ? null : Math.round(q(0.5) * 10) / 10, moves: found.length < 8 ? null : Math.round(120 * Math.log2(q(0.9) / q(0.1))) / 10, seconds: Math.round((x.length / RATE - PAD) * 100) / 100 };
}

/** Ten actors, one sentence, four feelings each. The same person in every feeling, so the change is theirs and not a different speaker's. */
export const ACTORS = Array.from({ length: 10 }, (_, k) => ({ sex: k < 5 ? 'F' : 'M', speaker: k < 5 ? k + 1 : k - 4 })).flatMap(({ sex, speaker }) => ['happy', 'sad', 'angry', 'fear'].map((emotion) => {
  const like = BASELINE.find((b) => b.sentence === 7 && b.emotion === emotion && b.sex === sex);
  return { ...like, key: `${sex}${speaker}|${emotion}`, sex, speaker, row: like.row + (speaker - like.speaker) * 350 };
}));

export async function checkLine(line) {
  const [give, english] = await Promise.all([wordsGiveAway(line), line.lang === 'en' ? line.text : translate(line.text, LANGS[line.lang].code, 'en-IN')]);
  const check = { ...give, english };
  await one('SET', `check:${line.id}`, JSON.stringify(check));
  return check;
}

async function clipsNow() {
  const ids = (await many(Object.keys(LANGS).flatMap((l) => EMOTIONS.map((e) => ['SMEMBERS', `pool:${l}:bulbul:${e}`])))).flat();
  return ids.length ? (await one('MGET', ...ids.map((id) => `clip:${id}`))).filter(Boolean).map((c) => JSON.parse(c)).filter((c) => !c.take) : [];
}
const all = async (key) => { const flat = (await one('LRANGE', key, 0, -1)) || []; return flat.map((x) => JSON.parse(x)); };
/** Everything still to do, in order: lines to check, voices to make, clips to test, actors to measure. */
async function waiting() {
  const [checks, clips, done, actors] = [await one('MGET', ...LINES.map((l) => `check:${l.id}`)), await clipsNow(), await all('checkup'), await all('checkup:actors')];
  const fair = LINES.filter((l, i) => checks[i] && JSON.parse(checks[i]).neutral), tested = new Set(done.map((d) => d.id)), measured = new Set(actors.map((a) => a.key));
  return {
    lines: LINES.filter((_, i) => !checks[i]),
    voices: fair.flatMap((line) => (line.emotions || EMOTIONS).filter((e) => !clips.some((c) => c.line === line.id && c.emotion === e)).map((emotion) => ({ line, emotion }))),
    clips: clips.filter((c) => fair.some((l) => l.id === c.line) && !tested.has(c.id)), actors: ACTORS.filter((a) => !measured.has(a.key))
  };
}

/** Moves the check-up on by a few items. Each item is tried at most three times a day. Being asked to slow down is not a failed try. */
export async function growCheckup() {
  const left = await waiting(), errors = [], until = Date.now() + 45000;
  const jobs = [
    ...left.lines.map((line) => [`line:${line.id}`, () => checkLine(line)]),
    ...left.voices.map(({ line, emotion }) => [`voice:${line.id}:${emotion}`, async () => { await saveClip({ line, emotion, src: 'bulbul', wav: prepare(await perform(line, emotion)).wav, take: 0 }); }]),
    ...left.clips.map((c) => [`clip:${c.id}`, async () => {
      const wav = Buffer.from(await one('GET', `audio:${c.id}`), 'base64'), line = LINES.find((l) => l.id === c.line), heard = await hear(wav, c.lang);
      await one('RPUSH', 'checkup', JSON.stringify({ id: c.id, line: c.line, lang: c.lang, emotion: c.emotion, heard: heard.slice(0, 200), same: Math.round((await saidTheLine(line, heard)) * 100) / 100, ...measure(wav) }));
    }]),
    ...left.actors.map((a) => [`actor:${a.key}`, async () => { await one('RPUSH', 'checkup:actors', JSON.stringify({ key: a.key, who: a.sex + a.speaker, emotion: a.emotion, ...measure(prepare(await fetchClip(a)).wav) })); }])
  ];
  const day = new Date().toISOString().slice(0, 10); let done = 0, slow = false;
  const work = async () => {
    while (jobs.length && !slow && Date.now() < until) {
      const [name, run] = jobs.shift(), lock = `checkup:busy:${name}`, tries = `checkup:try:${day}:${name}`;
      const [busy] = await many([['INCR', lock], ['EXPIRE', lock, 130]]); if (busy > 1) continue;
      const [n] = await many([['INCR', tries], ['EXPIRE', tries, 90000]]); if (n > 3) continue;
      try { await run(); done++; } catch (e) {
        if (e.sarvam === 429) { slow = true; await one('DEL', lock, tries); continue; }
        console.error(name, e.message); errors.push(`${name}: ${e.setup ? 'not set up' : e.message.slice(0, 120)}`);
      }
      if (!errors.length || errors.length < 4) await one('DEL', lock); else return;
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return { done, ...(slow ? { slow } : {}), left: Object.fromEntries(Object.entries(left).map(([k, v]) => [k, v.length])), ...(errors.length ? { problems: errors.slice(0, 4) } : {}) };
}

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null), round = (v, d = 1) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);
/** How far apart the feelings are in one set: the same words, said by the same voice. */
function spread(set) {
  const p = set.map((c) => c.pitch).filter(Boolean), t = set.map((c) => c.seconds);
  return { pitch: p.length === set.length ? 12 * Math.log2(Math.max(...p) / Math.min(...p)) : null, speed: 100 * (Math.max(...t) / Math.min(...t) - 1) };
}
const average = (sets) => ({ sets: sets.length, pitch: round(mean(sets.map((s) => s.pitch).filter((v) => v !== null))), speed: round(mean(sets.map((s) => s.speed)), 0) });
const group = (list, by) => Object.values(list.reduce((o, x) => { (o[by(x)] ||= []).push(x); return o; }, {}));

/** The finished numbers for the Results page. */
export function summary(tests, actors) {
  const good = (c) => c.same >= 0.6, // the same bar a player's recording has to pass
    count = (list) => ({ n: list.length, same: list.filter(good).length });
  const langs = Object.fromEntries(Object.keys(LANGS).map((l) => { const mine = tests.filter((c) => c.lang === l); return [l, { ...count(mine), ...average(group(mine, (c) => c.line).filter((s) => s.length === EMOTIONS.length).map(spread)) }]; }));
  const four = tests.filter((c) => /^bn-s\d$/.test(c.line));
  return {
    ...count(tests), langs, feelings: Object.fromEntries(EMOTIONS.map((e) => [e, count(tests.filter((c) => c.emotion === e))])),
    actors: average(group(actors, (a) => a.who).filter((s) => s.length === 4).map(spread)), ai: average(group(four, (c) => c.line).filter((s) => s.length === 4).map(spread)),
    fix: tests.filter((c) => !good(c)).sort((a, b) => a.same - b.same).map(({ id, line, lang, emotion, heard }) => ({ id, lang, emotion, heard, text: LINES.find((l) => l.id === line).text }))
  };
}
export const checkup = async () => summary(await all('checkup'), await all('checkup:actors'));
