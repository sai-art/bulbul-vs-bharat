import { randomBytes } from 'node:crypto';
import { EMOTIONS, lineById } from '../lib/config.js';
import { saveClip } from '../lib/game.js';
import { Stop, dailyCap, handler, limit, secretHash, sessionOf } from '../lib/http.js';
import { hear, saidTheLine } from '../lib/sarvam.js';
import { prepare } from '../lib/wav.js';

export default handler('POST', async (req) => {
  const { lineId, emotion, audio, adult, consent } = req.body || {};
  const session = sessionOf(req.body?.session);
  const line = lineById(lineId);
  if (!line || !EMOTIONS.includes(emotion)) throw new Stop(400, 'Get a new line and try again.');
  if (adult !== true || consent !== true) throw new Stop(400, 'Tick both boxes before you send a recording.');
  if (typeof audio !== 'string' || audio.length > 700000) throw new Stop(413, 'The recording is too long. Keep it under 8 seconds.');
  await limit(req, 'perform', 25);

  let clip;
  try { clip = prepare(Buffer.from(audio, 'base64')); }
  catch (e) { throw new Stop(422, e.message === 'silent' ? 'We could not hear anything. Move closer to the mic and record again.' : 'This recording could not be read. Record it again.'); }
  if (clip.seconds < 0.5 || clip.seconds > 9) throw new Stop(422, 'Say only the line, in under 8 seconds.');
  await dailyCap('perform', Number(process.env.DAILY_RECORDINGS || 600));

  // Two Sarvam products guard the game: Saaras hears the clip and Prism checks that it is the given line.
  // This keeps strangers from using the site to publish anything else.
  const heard = await hear(clip.wav, line.lang);
  if ((await saidTheLine(line, heard)) < 0.6) throw new Stop(422, `We heard “${heard.slice(0, 80) || 'nothing clear'}”. Say the line exactly as written.`);

  const deleteCode = randomBytes(9).toString('hex');
  const saved = await saveClip({ line, emotion, src: 'human', wav: clip.wav, session, deleteHash: secretHash(deleteCode) });
  return { id: saved.id, deleteCode };
});
