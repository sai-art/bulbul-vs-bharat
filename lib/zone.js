// The voices of the Kids Zone, of Take a Break and of the quick games. They are fixed lines, so each one is made once and then shared by everybody.
// Nothing about a child or an employee reaches this file: the request holds a language and the name of a line.
import { PICTURE_WORDS, SPOKEN, STORIES, STORY_WORDS } from '../public/kids-words.js';
import { BLUFF, TWISTERS, TYPING } from '../public/play-lines.js';
import { UI } from '../public/languages.js';
import { voiceFor } from './config.js';
import { Stop, dailyCap, limit } from './http.js';

import { speakReply } from './sarvam.js';
import { many, one } from './store.js';
import { prepare } from './wav.js';

const KEEP = 30 * 86400;
export const zoneVoices = () => Number(process.env.ZONE_VOICES_PER_DAY) || 200;
const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
/** The words and the feeling of a line such as te.kd1, hi.w.cat, en.s.fly.a, te.t.0 or hi.b.3.1. Unknown names get nothing. */
export function zoneLine(name) {
  const [lang, a, b, c] = String(name).split('.'); if (!own(UI, lang)) return null;
  if (a === 'w') { const text = own(own(PICTURE_WORDS, lang), b); return text ? { lang, text, feeling: 'happy' } : null; }
  if (a === 's') { const page = own(own(STORIES, b)?.pages, c), text = own(own(own(STORY_WORDS, lang), b), c); return page && text ? { lang, text, feeling: page[1] } : null; }
  if (a === 't') { const line = own(TYPING, lang)?.[Number(b)]; return line && /^\d$/.test(b) && c === undefined ? { lang, text: line[1], feeling: 'happy' } : null; }
  if (a === 'w2') { const text = own(TWISTERS, lang)?.[Number(b)]; return text && /^\d$/.test(b) && c === undefined ? { lang, text, feeling: 'happy' } : null; }
  // The voice of Bluff Master is the same for all three lines, so it gives nothing away.
  if (a === 'b') { const text = own(BLUFF, lang)?.[Number(b)]?.[Number(c)]; return text && /^\d$/.test(b) && /^[0-3]$/.test(c) ? { lang, text, feeling: 'confused' } : null; }
  return b === undefined && SPOKEN.includes(a) ? { lang, text: UI[lang][a], feeling: 'happy' } : null;
}
export async function zoneVoice(name, req) {
  const line = zoneLine(name); if (!line) throw new Stop(404, 'This voice does not exist.'); const key = `zone:${name}`, had = await one('GET', key); if (had) return had;
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The bulbul is resting for now.'); await limit(req, 'zone', 60);
  if (!(await one('SET', `${key}:making`, '1', 'NX', 'EX', 40))) throw new Stop(425, 'This voice is being made. Try again in a moment.');
  try {
    const back = await dailyCap('zone', zoneVoices(), 'Today’s new voices are used up. Everything works without them.');
    try { const { wav } = prepare(await speakReply({ say: line.text, feeling: line.feeling, lang: line.lang, speaker: voiceFor(line.lang) }, {})), audio = wav.toString('base64'); await many([['SET', key, audio], ['EXPIRE', key, KEEP]]); return audio; } catch (e) { await back(); throw e; }
  } finally { await one('DEL', `${key}:making`); }
}
