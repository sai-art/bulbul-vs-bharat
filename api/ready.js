// Which languages can be played right now, so nobody is sent to an empty one.
import { EMOTIONS, LANGS } from '../lib/config.js';
import { handler } from '../lib/http.js';
import { many } from '../lib/store.js';

export default handler('GET', async (_req, res) => {
  const langs = Object.keys(LANGS);
  const counts = await many(langs.flatMap((l) => EMOTIONS.map((e) => ['SCARD', `pool:${l}:bulbul:${e}`])));
  res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
  return { ready: langs.filter((_, i) => counts.slice(i * EMOTIONS.length, (i + 1) * EMOTIONS.length).every((n) => n > 0)) };
});
