// Which languages can be played right now, so nobody is sent to an empty one.
// With ?baseline=1 it also fetches the open human clips, a few per call. Anyone may ask: the list is fixed, it costs nothing, and it does nothing once full.
import { growBaseline } from '../lib/baseline.js';
import { growCheckup } from '../lib/checkup.js';
import { growGuide, guideLangs } from '../lib/guide.js';
import { canCall } from '../lib/live.js';
import { EMOTIONS, LANGS } from '../lib/config.js';
import { Stop, handler, limit } from '../lib/http.js';
import { many, one } from '../lib/store.js';
import { growArcade } from '../lib/arcade.js';
import { growLessons } from '../lib/teach.js';

export default handler('GET', async (req, res) => {
  if (req.query?.baseline) { await limit(req, 'baseline', 60); return growBaseline(); }
  // With ?guide=1 it moves the spoken guide one step on. The words are fixed and it is made only once.
  if (req.query?.guide) { await limit(req, 'guide', 60); return growGuide(); }
  // With ?checkup=1 it tests a few more AI clips. The list is fixed and each clip is tested once. Results are in /api/stats.
  if (req.query?.checkup) { await limit(req, 'checkup', 120); return growCheckup(); }
  // With ?games=1 it makes a few more lines for the Games section, from a fixed list.
  if (req.query?.games) { await limit(req, 'lessons', 120); return growArcade(); }
  // With ?teach=1 it makes a few more voices for Teach the Bulbul. The list is fixed and each is made once.
  if (req.query?.teach) { await limit(req, 'lessons', 120); return growLessons(); }
  // With ?words=te it returns the "How it works" text, written in that language by Sarvam Translate during setup.
  if (req.query?.words) {
    if (!Object.hasOwn(LANGS, req.query.words)) throw new Stop(400, 'Choose a language.');
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return JSON.parse((await one('GET', `about:${req.query.words}`)) || '{}');
  }
  const langs = Object.keys(LANGS), guide = await guideLangs();
  const counts = await many(langs.flatMap((l) => EMOTIONS.map((e) => ['SCARD', `pool:${l}:bulbul:${e}`])));
  res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
  return { ready: langs.filter((_, i) => counts.slice(i * EMOTIONS.length, (i + 1) * EMOTIONS.length).every((n) => n > 0)), guide, calls: await canCall() };
});
