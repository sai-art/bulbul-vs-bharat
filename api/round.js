import { LANGS, lineById } from '../lib/config.js';
import { getClip, nextClip } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';
import { many } from '../lib/store.js';

export default handler('GET', async (req) => {
  const { lang, clip: asked } = req.query;
  const session = sessionOf(req.query.session);
  if (!Object.hasOwn(LANGS, lang)) throw new Stop(400, 'Choose a language.');
  await limit(req, 'round', 400);
  let clip = null;
  if (/^[a-f0-9]{16}$/.test(asked || '')) {
    const [voted] = await many([['SMEMBERS', `voted:${asked}`]]);
    if (!voted.includes(session)) clip = await getClip(asked);
  }
  clip ||= await nextClip(lang, session);
  if (!clip) return { done: true };
  const line = lineById(clip.line);
  // The emotion and the source are never sent before the player has guessed.
  return { id: clip.id, text: line.text, roman: line.roman, lang: clip.lang };
});
