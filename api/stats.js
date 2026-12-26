import { checkup } from '../lib/checkup.js';
import { picks } from '../lib/coach.js';
import { moods } from '../lib/live.js';
import { stats } from '../lib/game.js';
import { handler } from '../lib/http.js';
import { recipes } from '../lib/teach.js';

export default handler('GET', async (_req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
  const [results, voice, coach, calls, book] = await Promise.all([stats(), checkup(), picks(), moods(), recipes()]);
  return { ...results, checkup: voice, coach, calls, recipes: book };
});
