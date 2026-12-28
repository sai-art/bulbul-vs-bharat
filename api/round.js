import { LANGS, lineById } from '../lib/config.js';
import { getClip, nextClip } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';
import { many } from '../lib/store.js';
import { deal, joinDuel } from '../lib/arcade.js';
import { lesson } from '../lib/teach.js';

export default handler('GET', async (req) => {
  const { lang, clip: asked } = req.query;
  const session = sessionOf(req.query.session);
  if (!Object.hasOwn(LANGS, lang)) throw new Stop(400, 'Choose a language.');
  await limit(req, 'round', 6000);
  // With ?teach=1 it gives the next lesson of Teach the Bulbul: one feeling and three tries, without names.
  if (req.query.teach) {
    const next = await lesson(lang, session);
    if (!next) throw new Stop(404, 'The bulbul is still practising in this language. Choose another one.');
    return next;
  }
  const heard = String(req.query.heard || '').split(',').filter((x) => /^[a-f0-9]{16}$/.test(x)).slice(-80);
  // With ?duel=ABCDE it opens a friend's challenge. With ?game=heist it starts a run in the Games section.
  if (req.query.duel) return joinDuel(String(req.query.duel).toUpperCase(), session);
  if (req.query.game) return deal(String(req.query.game), lang, session, heard);
  let clip = null;
  if (/^[a-f0-9]{16}$/.test(asked || '')) {
    const [voted] = await many([['SMEMBERS', `voted:${asked}`]]);
    if (!voted.includes(session)) clip = await getClip(asked);
  }
  // Voices the player already heard as examples are left out while there are others.
  clip ||= (heard.length ? await nextClip(lang, session, heard) : null) || await nextClip(lang, session);
  if (!clip) return { done: true };
  const line = lineById(clip.line);
  // The emotion and the source are never sent before the player has guessed.
  return { id: clip.id, text: line.text, roman: line.roman, lang: clip.lang };
});
