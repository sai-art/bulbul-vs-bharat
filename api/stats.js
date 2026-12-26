import { checkup } from '../lib/checkup.js';
import { stats } from '../lib/game.js';
import { handler } from '../lib/http.js';

export default handler('GET', async (_req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
  const [results, voice] = await Promise.all([stats(), checkup()]);
  return { ...results, checkup: voice };
});
