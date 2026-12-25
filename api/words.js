import { LANGS } from '../lib/config.js';
import { Stop, handler } from '../lib/http.js';
import { one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  if (!Object.hasOwn(LANGS, req.query.lang)) throw new Stop(400, 'Choose a language.');
  res.setHeader('Cache-Control', 'public, s-maxage=60');
  return JSON.parse((await one('GET', `words:${req.query.lang}`)) || '{}');
});
