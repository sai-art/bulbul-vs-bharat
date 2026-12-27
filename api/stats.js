import { checkup } from '../lib/checkup.js';
import { picks } from '../lib/coach.js';
import { moods } from '../lib/live.js';
import { stats } from '../lib/game.js';
import { board, feltIn, namedRight } from '../lib/arcade.js';
import { handler, limit, sessionOf } from '../lib/http.js';
import { recipes } from '../lib/teach.js';

export default handler('GET', async (req, res) => {
  // With ?board=heist it gives today's leaderboard for one game, and the language teams.
  if (req.query?.board) { await limit(req, 'board', 600); return board(String(req.query.board), sessionOf(req.query.session)); }
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
  const [results, voice, coach, calls, book, felt, named] = await Promise.all([stats(), checkup(), picks(), moods(), recipes(), feltIn(), namedRight()]);
  return { ...results, checkup: voice, coach, calls, recipes: book, felt, named };
});
