import { EMOTIONS } from '../lib/config.js';
import { counterpart, getClip, vote } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';

export default handler('POST', async (req) => {
  const { id, guess, saysHuman } = req.body || {};
  const session = sessionOf(req.body?.session);
  if (!/^[a-f0-9]{16}$/.test(id || '') || !EMOTIONS.includes(guess) || typeof saysHuman !== 'boolean') throw new Stop(400, 'Pick an emotion and a voice first.');
  await limit(req, 'vote', 300);
  const clip = await getClip(id);
  if (!clip) throw new Stop(404, 'This clip was deleted.');
  const crowd = await vote(clip, session, guess, saysHuman);
  return { emotion: clip.emotion, source: clip.src, crowd, other: await counterpart(clip) };
});
