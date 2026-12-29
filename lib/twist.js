// Tongue Twister: the player says a line, Saaras writes down what it heard, and this file compares the two. Nothing is stored.
import { TWISTERS } from '../public/play-lines.js';
import { goodLang } from './agents.js';
import { Stop, dailyCap, limit } from './http.js';
import { count } from './metrics.js';
import { hear } from './sarvam.js';
import { many } from './store.js';
import { prepare } from './wav.js';

const bare = (s) => String(s).normalize('NFC').toLowerCase().replace(/[\u093c\u200b-\u200d]/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** How close what was heard is to the line, from 0 to 100, letter by letter. Spaces and punctuation do not matter, because a fast line has neither. */
export function closeness(want, got) {
  const a = [...bare(want)], b = [...bare(got)]; if (!a.length || !b.length) return 0; let row = b.map((_, j) => j + 1); row.unshift(0);
  for (let i = 1; i <= a.length; i++) { let was = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const up = row[j]; row[j] = Math.min(up + 1, row[j - 1] + 1, was + (a[i - 1] === b[j - 1] ? 0 : 1)); was = up; } }
  return Math.max(0, Math.round(100 * (1 - row[b.length] / Math.max(a.length, b.length))));
}
export async function twist(req) {
  const { lang, i, audio } = req.body, line = Object.hasOwn(TWISTERS, lang || '') && goodLang(lang) && Number.isInteger(i) ? TWISTERS[lang][i] : null; if (!line) throw new Stop(400, 'Choose a line.'); if (typeof audio !== 'string' || audio.length > 700000) throw new Stop(413, 'That was too long. Speak for up to 12 seconds.');
  await limit(req, 'twist', 60); let clip; try { clip = prepare(Buffer.from(audio, 'base64')); } catch { throw new Stop(422, 'We could not hear anything. Move closer to the mic and try again.'); } if (clip.seconds > 13) throw new Stop(422, 'That was too long. Speak for up to 12 seconds.');
  const back = await dailyCap('twist', Number(process.env.DAILY_TWISTS) || 400, 'Today’s free listening is used up. The other games are still open.'); let heard; try { heard = await hear(clip.wav, lang); } catch (e) { await back(); throw e; }
  await many(count('twist')); return { heard: String(heard).slice(0, 200), score: closeness(line, heard), seconds: Math.round(clip.seconds * 10) / 10 };
}
