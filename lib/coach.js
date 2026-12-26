// The Feeling Coach. A visitor types a line and picks a feeling. The AI says it three ways, the visitor hears them without
// labels and picks one, and only then sees which direction it was and what was measured. The picks show which direction works.
import { randomBytes } from 'node:crypto';
import { measure } from './checkup.js';
import { EMOTIONS, LANGS } from './config.js';
import { coachTake, hear, saidTheLine } from './sarvam.js';
import { many, one, toObject } from './store.js';
import { prepare } from './wav.js';
import { steps } from '../public/measure.js';

export const KINDS = ['plain', 'asked', 'bold'];

export async function coach({ text, lang, feeling }) {
  const made = (await Promise.all(KINDS.map(async (kind) => {
    try {
      const { wav, seconds } = prepare(await coachTake(text, lang, feeling, kind));
      // The words are checked by ear. If that check is down, the voice still plays and no claim is made about its words.
      const words = await hear(wav, lang).then((heard) => saidTheLine({ text }, heard)).then((p) => p >= 0.6).catch((e) => { console.error(e.message); return null; });
      return { kind, wav, words, pitch: measure(wav).pitch, seconds: Math.round(seconds * 10) / 10 };
    } catch (e) { if (e.setup) throw e; console.error(kind, e.message); return null; }
  }))).filter(Boolean);
  if (made.length < 2) throw new Error('Fewer than two takes were made');
  const base = made.find((m) => m.kind === 'plain')?.pitch, id = randomBytes(8).toString('hex');
  const takes = made.map((m) => [Math.random(), m]).sort((a, b) => a[0] - b[0]).map(([, m]) => m);
  await many([['SET', `coach:${id}`, JSON.stringify({ lang, feeling, takes: takes.map(({ kind, words, pitch, seconds }) => ({ kind, words, moved: kind === 'plain' ? 0 : steps(pitch, base), seconds })) })], ['EXPIRE', `coach:${id}`, 1800]]);
  return { id, takes: takes.map((m) => m.wav.toString('base64')) };
}

/** The blind pick. It is counted once, and the answer to "which was which" comes back only now. */
export async function choose(id, session, index) {
  const saved = /^[a-f0-9]{16}$/.test(id || '') && (await one('GET', `coach:${id}`)); if (!saved) return null;
  const { lang, feeling, takes } = JSON.parse(saved); if (!Number.isInteger(index) || !takes[index]) return null;
  const [isNew] = await many([['SADD', `coached:${id}`, session], ['EXPIRE', `coached:${id}`, 1800]]);
  if (isNew) await one('HINCRBY', 'coach', `${lang}|${feeling}|${takes[index].kind}`, 1);
  return { takes, others: (await picks())[feeling] };
}

/** How often each direction was picked, by feeling. */
export async function picks() {
  const all = toObject(await one('HGETALL', 'coach')), out = Object.fromEntries(EMOTIONS.map((e) => [e, Object.fromEntries(KINDS.map((k) => [k, 0]))]));
  for (const [key, n] of Object.entries(all)) { const [lang, feeling, kind] = key.split('|'); if (Object.hasOwn(LANGS, lang) && out[feeling]?.[kind] !== undefined) out[feeling][kind] += Number(n); }
  return out;
}
