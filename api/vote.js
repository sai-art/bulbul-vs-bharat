import { EMOTIONS, RATINGS } from '../lib/config.js';
import { counterpart, getClip, vote } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';

export default handler('POST', async (req) => {
  const { id, guess, saysHuman } = req.body || {};
  const session = sessionOf(req.body?.session);
  if (!/^[a-f0-9]{16}$/.test(id || '') || !EMOTIONS.includes(guess) || typeof saysHuman !== 'boolean') throw new Stop(400, 'Pick an emotion and a voice first.');
  // Both extras are optional, and anything unexpected is ignored rather than refused.
  const { sure, rate } = req.body, more = { sure: typeof sure === 'boolean' ? sure : undefined, rate: Array.isArray(rate) && RATINGS.includes(rate[0]) && ['yes', 'partly', 'no'].includes(rate[1]) ? rate : undefined };
  await limit(req, 'vote', 300);
  const clip = await getClip(id);
  if (!clip) throw new Stop(404, 'This clip was deleted.');
  const crowd = await vote(clip, session, guess, saysHuman, more);
  return { emotion: clip.emotion, source: clip.src, from: clip.from, crowd, other: await counterpart(clip) };
});
