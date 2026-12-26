// Live calls with Sarvam Voice Agents. One agent, built in Sarvam's dashboard, takes every call. For each call the server
// picks a hidden mood (the guessing game) or a role (a live talk with one of our agents) and asks Sarvam for a single-use
// address. The visitor's phone then talks to Sarvam directly. The API key never leaves the server.
import { randomBytes } from 'node:crypto';
import { AGENTS } from './agents.js';
import { EMOTIONS, LANGS } from './config.js';
import { many, one, toObject } from './store.js';

const APP = { org: '019e98ec-b903-7160-a1f8-90995068e36c', workspace: '019e98ec-b90b-7cd5-9df5-b0d6e595fb0d', app: 'Bulbul-live-b03430b1-a233' };
const BASE = 'https://apps.sarvam.ai/api/app-runtime';
/** Agents that can be called. The others need the screen, or a safety check before every reply. */
export const CALLABLE = ['guide', 'teacher', 'story', 'cook', 'practice'];
/** Calls a day for all visitors together. A call ends by itself after 2 minutes, so 28 calls cost at most about 196 credits. */
export const callsPerDay = () => Number(process.env.DAILY_LIVE_CALLS ?? 28);
const NAMES = { te: 'Telugu', tenglish: 'Telugu', hi: 'Hindi', hinglish: 'Hindi', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', bn: 'Bengali', mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi', od: 'Odia', en: 'English' };
const GAME = 'a friendly bulbul bird who chats about small everyday things in India, such as food, travel, weather and neighbours';

/** Asks Sarvam for a single-use call address. Voice Agents has its own key, separate from the one for the other products. */
async function address() {
  const key = (process.env.VOICE_AGENTS_KEY || '').trim();
  if (!key) throw Object.assign(new Error('VOICE_AGENTS_KEY is not set'), { setup: true });
  const r = await fetch(`${BASE}/orgs/${APP.org}/workspaces/${APP.workspace}/apps/${APP.app}/url?interaction_type=call`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Object.assign(new Error(`Voice Agents answered ${r.status}: ${(await r.text()).slice(0, 200)}`), { sarvam: r.status });
  const { url, reference_id: reference } = await r.json();
  if (!/^wss:\/\//.test(url || '') && !process.env.MOCK_PHONE) throw new Error('Voice Agents gave no call address');
  return { url, reference };
}

/** The page offers calls only after Sarvam has really accepted the key. The answer is kept for an hour, or for a minute if it was no. */
export async function canCall() {
  if (!process.env.VOICE_AGENTS_KEY) return false;
  const known = await one('GET', 'calls:ok'); if (known) return known === 'yes';
  const ok = await address().then(() => true, (e) => { console.error(e.message); return false; });
  await many([['SET', 'calls:ok', ok ? 'yes' : 'no'], ['EXPIRE', 'calls:ok', ok ? 3600 : 60]]); return ok;
}

export async function ticket(lang, agent) {
  const { url, reference } = await address();
  const id = randomBytes(8).toString('hex'), mood = agent ? 'none' : EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
  if (!agent) await many([['SET', `call:${id}`, JSON.stringify({ lang, mood })], ['EXPIRE', `call:${id}`, 1800]]);
  return { id, url, reference, language: NAMES[lang], vars: { role: agent ? AGENTS[agent].job : GAME, mood } };
}

/** The guess after a call. It is counted once, and the hidden mood is shown only now. */
export async function guessMood(id, session, guess) {
  const saved = /^[a-f0-9]{16}$/.test(id || '') && EMOTIONS.includes(guess) && (await one('GET', `call:${id}`)); if (!saved) return null;
  const { lang, mood } = JSON.parse(saved), [isNew] = await many([['SADD', `called:${id}`, session], ['EXPIRE', `called:${id}`, 1800]]);
  if (isNew) await one('HINCRBY', 'calls', `${lang}|${mood}|${guess}`, 1);
  return { mood, right: mood === guess, all: await moods() };
}
/** How many callers found the hidden mood. */
export async function moods() {
  const out = { n: 0, right: 0 };
  for (const [key, n] of Object.entries(toObject(await one('HGETALL', 'calls')))) { const [lang, mood, guess] = key.split('|'); if (Object.hasOwn(LANGS, lang) && EMOTIONS.includes(mood)) { out.n += Number(n); if (mood === guess) out.right += Number(n); } }
  return out;
}
