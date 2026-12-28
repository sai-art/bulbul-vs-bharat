import { checkup } from '../lib/checkup.js';
import { picks } from '../lib/coach.js';
import { moods } from '../lib/live.js';
import { stats } from '../lib/game.js';
import { GAMES, board, cued, duels, feltIn, namedRight } from '../lib/arcade.js';
import { leaders } from '../lib/metrics.js';
import { handler, limit, sessionOf } from '../lib/http.js';
import { recipes } from '../lib/teach.js';

export default handler('GET', async (req, res) => {
  // With ?board=heist it gives today's leaderboard for one game, and the language teams.
  if (req.query?.leaders) { await limit(req, 'board', 6000); return leaders(Object.keys(GAMES), sessionOf(req.query.session)); }
  // With ?duels=ABCDE,FGHJK it gives the scores of those challenges.
  if (req.query?.duels) { await limit(req, 'board', 6000); return duels(String(req.query.duels).toUpperCase().split(','), sessionOf(req.query.session)); }
  if (req.query?.board) { await limit(req, 'board', 6000); return board(String(req.query.board), sessionOf(req.query.session)); }
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
  const [results, voice, coach, calls, book, felt, named, cues] = await Promise.all([stats(), checkup(), picks(), moods(), recipes(), feltIn(), namedRight(), cued()]);
  return { ...results, checkup: voice, coach, calls, recipes: book, felt, named, cues };
});
