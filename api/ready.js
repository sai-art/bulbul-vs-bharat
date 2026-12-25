// Which languages can be played right now, so nobody is sent to an empty one.
// With ?baseline=1 it also fetches the open human clips, a few per call. Anyone may ask: the list is fixed, it costs nothing, and it does nothing once full.
import { growBaseline } from '../lib/baseline.js';
import { EMOTIONS, LANGS } from '../lib/config.js';
import { Stop, handler, limit } from '../lib/http.js';
import { many, one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  if (req.query?.baseline) { await limit(req, 'baseline', 60); return growBaseline(); }
  // With ?words=te it returns the "How it works" text, written in that language by Sarvam Translate during setup.
  if (req.query?.words) {
    if (!Object.hasOwn(LANGS, req.query.words)) throw new Stop(400, 'Choose a language.');
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return JSON.parse((await one('GET', `about:${req.query.words}`)) || '{}');
  }
  const langs = Object.keys(LANGS);
  const counts = await many(langs.flatMap((l) => EMOTIONS.map((e) => ['SCARD', `pool:${l}:bulbul:${e}`])));
  res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
  return { ready: langs.filter((_, i) => counts.slice(i * EMOTIONS.length, (i + 1) * EMOTIONS.length).every((n) => n > 0)) };
});
