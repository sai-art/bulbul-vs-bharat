// The long "How it works" text, written in each language by Sarvam Translate during setup.
import { LANGS } from '../lib/config.js';
import { Stop, handler } from '../lib/http.js';
import { one } from '../lib/store.js';

export default handler('GET', async (req, res) => {
  if (!Object.hasOwn(LANGS, req.query.lang)) throw new Stop(400, 'Choose a language.');
  res.setHeader('Cache-Control', 'public, s-maxage=60');
  return JSON.parse((await one('GET', `about:${req.query.lang}`)) || '{}');
});
