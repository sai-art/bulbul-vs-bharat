// The voices of the Kids Zone and of Take a Break. They are fixed lines, so each one is made once and then shared by everybody.
// Nothing about a child or an employee reaches this file: the request holds a language and the name of a line.
import { PICTURE_WORDS, SPOKEN, STORIES, STORY_WORDS } from '../public/kids-words.js';
import { UI } from '../public/languages.js';
import { voiceFor } from './config.js';
import { Stop, dailyCap, limit } from './http.js';

import { speakReply } from './sarvam.js';
import { many, one } from './store.js';
import { prepare } from './wav.js';

const KEEP = 30 * 86400;
export const zoneVoices = () => Number(process.env.ZONE_VOICES_PER_DAY) || 200;
const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
/** The words and the feeling of a line such as te.kd1, hi.w.cat or en.s.fly.a. Unknown names get nothing. */
export function zoneLine(name) {
  const [lang, a, b, c] = String(name).split('.'); if (!own(UI, lang)) return null;
  if (a === 'w') { const text = own(own(PICTURE_WORDS, lang), b); return text ? { lang, text, feeling: 'happy' } : null; }
  if (a === 's') { const page = own(own(STORIES, b)?.pages, c), text = own(own(own(STORY_WORDS, lang), b), c); return page && text ? { lang, text, feeling: page[1] } : null; }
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
