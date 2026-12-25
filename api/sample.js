// The five example voices on the home page: one line, five feelings, always the AI.
import { EMOTIONS, LANGS, LINES } from '../lib/config.js';
import { Stop, handler } from '../lib/http.js';
import { many, one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  const { lang } = req.query;
  if (!Object.hasOwn(LANGS, lang)) throw new Stop(400, 'Choose a language.');
  const ids = (await many(EMOTIONS.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`]))).flat();
  const clips = ids.length ? (await one('MGET', ...ids.map((id) => `clip:${id}`))).filter(Boolean).map((c) => JSON.parse(c)).filter((c) => !c.take) : [];
  const full = LINES.filter((l) => l.lang === lang && EMOTIONS.every((e) => clips.some((c) => c.line === l.id && c.emotion === e)));
  const line = full.find((l) => l.id.endsWith('-who')) || full[0];
  res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
  if (!line) return { line: null };
  return { line: { text: line.text, roman: line.roman }, clips: Object.fromEntries(EMOTIONS.map((e) => [e, clips.find((c) => c.line === line.id && c.emotion === e).id])) };
});
