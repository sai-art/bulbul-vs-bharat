// A small human baseline: 24 clips by professional actors from SUBESCO, an open Bangla emotional speech corpus.
// Source, licence and changes are listed in DATA.md. Nothing here uses Sarvam credits.
import { saveClip } from './game.js';
import { lineById } from './config.js';
import { many, one } from './store.js';
import { prepare } from './wav.js';

const ROWS = 'https://datasets-server.huggingface.co/rows?dataset=sustcsenlp%2Fbn_emotion_speech_corpus&config=default&split=train&length=1&offset=';
const LABEL = { angry: 'ANGRY', fear: 'FEAR', happy: 'HAPPY', sad: 'SAD' };
const BLOCK = ['ANGRY', 'DISGUST', 'FEAR', 'HAPPY', 'NEUTRAL', 'SAD', 'SURPRISE'];

/** Three sentences, four feelings, one woman and one man each. Speakers rotate, so that no single actor stands for everyone. */
export const BASELINE = [7, 8, 9].flatMap((s, i) => ['happy', 'sad', 'angry', 'fear'].flatMap((emotion, j) => ['F', 'M'].map((sex, g) => {
  const speaker = ((i * 4 + j) % 10) + 1;
  // The corpus is sorted by speaker (350 clips each), sentence (10 comes before 1), feeling and take.
  const row = g * 3500 + (speaker - 1) * 350 + s * 35 + BLOCK.indexOf(LABEL[emotion]) * 5;
  return { key: `${sex}${speaker}-S${s}-${emotion}`, line: `bn-s${s}`, emotion, sex, speaker, sentence: s, take: 1, row };
})));

/** True when the corpus's own label for a clip is the one we expect: sex, speaker, sentence, feeling and take. */
export const isRow = (b, label) => new RegExp(`^${b.sex}_0?${b.speaker}_[A-Z]+_S_${b.sentence}_${LABEL[b.emotion]}_${b.take}$`).test(label);

export async function fetchClip(b) {
  const r = await fetch(ROWS + b.row, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`The voice library answered ${r.status}`);
  const row = (await r.json()).rows?.[0]?.row;
  if (!row || !isRow(b, String(row.text))) throw new Error(`The voice library returned a different clip for ${b.key}`);
  const url = new URL(row.audio?.[0]?.src);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.huggingface.co')) throw new Error('Unexpected address for a clip');
  const a = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!a.ok) throw new Error(`A clip could not be downloaded: ${a.status}`);
  return Buffer.from(await a.arrayBuffer());
}

const saved = async () => one('MGET', ...BASELINE.map((b) => `base:${b.key}`));

/** Adds up to three missing clips. Safe to call again and again: each clip is taken once. */
export async function growBaseline() {
  const have = await saved(), missing = BASELINE.filter((_, i) => !have[i]).slice(0, 3), errors = [];
  await Promise.all(missing.map(async (b) => {
    const lock = `base:try:${b.key}`, [n] = await many([['INCR', lock], ['EXPIRE', lock, 60]]);
    if (n > 1) return;
    try {
      const { wav } = prepare(await fetchClip(b));
      const clip = await saveClip({ line: lineById(b.line), emotion: b.emotion, src: 'human', wav, from: 'subesco' });
      await one('SET', `base:${b.key}`, clip.id);
    } catch (e) { console.error(e.message); errors.push(e.message); }
    await one('DEL', lock);
  }));
  const now = (await saved()).filter(Boolean).length;
  return { have: now, of: BASELINE.length, ...(errors.length ? { problem: errors[0] } : {}) };
}
