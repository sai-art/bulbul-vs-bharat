import { battle } from '../lib/checkup.js';
import { EMOTIONS, LANGS } from '../lib/config.js';
import { fairLines } from '../lib/game.js';
import { Stop, handler } from '../lib/http.js';

export default handler('GET', async (req) => {
  if (!Object.hasOwn(LANGS, req.query.lang)) throw new Stop(400, 'Choose a language.');
  if (req.query.battle) {
    const b = await battle(req.query.lang, req.query.line);
    if (!b) throw new Stop(404, 'No battle in this language yet. Choose another language.');
    return b;
  }
  const lines = (await fairLines(req.query.lang)).filter((l) => !l.matched);
  const line = lines[Math.floor(Math.random() * lines.length)];
  return { id: line.id, text: line.text, roman: line.roman, emotion: EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)] };
});
