// "Hear how to play": one host voice explains the game in every language. Bulbul records it in English once,
// and Sarvam's dubbing says it in ten more languages with the same voice. It runs once and is then kept.
import { dubResults, hear, speakReply, startDub } from './sarvam.js';
import { many, one } from './store.js';
import { prepare } from './wav.js';

export const SCRIPT = 'Hello everyone! Welcome to Bulbul versus Bharat. In this game, you will hear a voice. First, tell us which feeling you hear. Is it happiness, sadness, anger, fear or confusion? After that, tell us who was speaking. Was it a real person, or was it AI? Now press the play button, and listen with care!';
export const DUBS = ['te', 'hi', 'ta', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'od'];
const SCRIPTS = { te: 'Telugu', hi: 'Devanagari', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', bn: 'Bengali', mr: 'Devanagari', gu: 'Gujarati', pa: 'Gurmukhi', od: 'Oriya' };
// Change this to make the guide again after changing the words. Each version is paid for once.
const V = 'guide:2';

/** Moves the guide one step on: record, send for dubbing, then collect. Safe to call again and again. */
export async function growGuide() {
  const [have, job] = await many([['SMEMBERS', `${V}:langs`], ['GET', `${V}:job`]]);
  // Once complete, it returns what Saaras heard in each dub, so that native speakers can check the words.
  if (have.length === DUBS.length + 1) return { have, state: 'ready', heard: Object.fromEntries((await one('MGET', ...DUBS.map((l) => `${V}:${l}`))).map((s, i) => [DUBS[i], JSON.parse(s)?.heard])) };
  if (!job) {
    if ((await one('INCR', `${V}:started`)) > 1) return { have, state: 'starting' };
    const wav = await speakReply({ say: SCRIPT, feeling: 'happy', lang: 'en', speaker: 'aparna_en_companion' });
    await many([['SET', `${V}:en`, JSON.stringify({ type: 'audio/wav', audio: wav.toString('base64') })], ['SADD', `${V}:langs`, 'en']]);
    await one('SET', `${V}:job`, await startDub(wav, DUBS));
    return { have: ['en'], state: 'dubbing' };
  }
  const { status, progress, files } = await dubResults(job), problems = []; let tried = 0;
  // Two at a time, and Saaras listens to each one first: a dub in the wrong language is not used.
  for (const f of files.filter((x) => DUBS.includes(x.lang) && !have.includes(x.lang))) {
    if (tried === 2) break;
    if ((await many([['INCR', `${V}:try:${f.lang}`], ['EXPIRE', `${V}:try:${f.lang}`, 90]]))[0] > 1) continue;
    tried++;
    const r = await fetch(f.url, { signal: AbortSignal.timeout(30000) }), type = String(r.headers.get('content-type') || '').split(';')[0], file = Buffer.from(await r.arrayBuffer());
    let audio = file, kind = /^audio\//.test(type) ? type : 'audio/mpeg';
    // Studio files are large, so a WAV gets the same small format as every other clip here.
    if (file.toString('latin1', 0, 4) === 'RIFF') { try { audio = prepare(file).wav; kind = 'audio/wav'; } catch (e) { problems.push(`${f.lang}: ${e.message}`); continue; } }
    if (!r.ok || audio.length < 5000 || audio.length > 1.2e6) { problems.push(`${f.lang}: no usable file (${r.status}, ${type}, ${file.length} bytes)`); continue; }
    const heard = await hear(audio, f.lang), letters = heard.match(/\p{L}/gu) || [], right = letters.filter((c) => new RegExp(`\\p{Script=${SCRIPTS[f.lang]}}`, 'u').test(c)).length;
    if (letters.length < 40 || right / letters.length < 0.7) { problems.push(`${f.lang}: not clear enough`); continue; }
    await many([['SET', `${V}:${f.lang}`, JSON.stringify({ type: kind, audio: audio.toString('base64'), heard: heard.slice(0, 600) })], ['SADD', `${V}:langs`, f.lang]]); have.push(f.lang);
  }
  return { have, state: status, progress, files: files.length, ...(problems.length ? { problems } : {}) };
}
export const guideLangs = () => one('SMEMBERS', `${V}:langs`);
export async function guideFile(lang) { const s = [...DUBS, 'en'].includes(lang) && (await one('GET', `${V}:${lang}`)); return s ? JSON.parse(s) : null; }
