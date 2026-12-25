import { EMOTIONS, LANGS, LINES } from '../lib/config.js';
import { Stop, handler } from '../lib/http.js';

export default handler('GET', async (req) => {
  if (!Object.hasOwn(LANGS, req.query.lang)) throw new Stop(400, 'Choose a language.');
  const lines = LINES.filter((l) => l.lang === req.query.lang);
  const line = lines[Math.floor(Math.random() * lines.length)];
  return { id: line.id, text: line.text, roman: line.roman, emotion: EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)] };
});
