// Takes a guess. A second call, with reasons, says what made that voice sound like AI (the free hosting plan allows 12 files here, so both live in one).
import { EMOTIONS, RATINGS, REASONS } from '../lib/config.js';
import { counterpart, getClip, vote, why } from '../lib/game.js';
import { Stop, handler, limit, sessionOf } from '../lib/http.js';
import { dailyGuess, finish, makeDuel, rename } from '../lib/arcade.js';
import { quiz } from '../lib/quiz.js';
import { room } from '../lib/room.js';
import { teach } from '../lib/teach.js';
import { note } from '../lib/metrics.js';

// Ticks are counted in public. A written note goes only to the owner's setup page.
async function reasonsFor({ body }) {
  const { id, reasons, note } = body, session = sessionOf(body.session);
  const picked = Array.isArray(reasons) ? [...new Set(reasons)].filter((r) => REASONS.includes(r)) : [];
  if (!/^[a-f0-9]{16}$/.test(id || '') || !picked.length) throw new Stop(400, 'Pick at least one reason.');
  const clip = await getClip(id);
  if (!clip) throw new Stop(404, 'This clip was deleted.');
  return why(clip, session, picked, String(note || '').replace(/\s+/g, ' ').trim().slice(0, 200));
}

export default handler('POST', async (req) => {
  if (req.body?.reasons !== undefined) { await limit(req, 'why', 300); return reasonsFor(req); }
  const { id, guess, saysHuman } = req.body || {};
  const session = sessionOf(req.body?.session);
  // In Teach the Bulbul the answer is one of three tries, or -1 for none of them.
  if (req.body.teach !== undefined) {
    await limit(req, 'teach', 3000);
    const out = await teach(id, session, req.body.teach);
    if (!out) throw new Stop(404, 'This lesson is too old. Start again.');
    return out;
  }
  // The page counts a visit, a share or an install for the owner's dashboard. It sends no name and no address.
  if (req.body.event !== undefined) { await limit(req, 'event', 6000); return note({ ...req.body, session }); }
  // One guess in the Daily Challenge. The server holds the answers.
  if (req.body.daily !== undefined) { const [, out] = await Promise.all([limit(req, 'daily', 3000), dailyGuess(req.body.daily || {}, session)]); return out; }
  // The Games section sends a finished run, or a nickname for the scoreboard.
  if (req.body.run !== undefined) { await limit(req, 'run', 3000); const { run, score, react, named, cues, trace, more } = req.body; return finish({ run, score, react, named, cues, trace, more, session }); }
  // Live rooms. Saying where you are happens every second, so only opening and joining rooms is counted here.
  if (req.body.room !== undefined) { const b = req.body.room || {}; if (b.do !== 'tick') await limit(req, 'room', 600); return room(b, session); }
  // Bulbul Live: hosting a quiz, joining it and answering.
  if (req.body.quiz !== undefined) return quiz(req, session);
  // A finished run becomes a challenge for a friend.
  if (req.body.duel !== undefined) { await limit(req, 'duel', 300); return makeDuel(req.body.duel, session); }
  if (req.body.nick !== undefined) { await limit(req, 'nick', 200); return rename(session, req.body.nick); }
  if (!/^[a-f0-9]{16}$/.test(id || '') || !EMOTIONS.includes(guess) || typeof saysHuman !== 'boolean') throw new Stop(400, 'Pick an emotion and a voice first.');
  // Both extras are optional, and anything unexpected is ignored rather than refused.
  const { sure, rate } = req.body, more = { sure: typeof sure === 'boolean' ? sure : undefined, rate: Array.isArray(rate) && RATINGS.includes(rate[0]) && ['yes', 'partly', 'no'].includes(rate[1]) ? rate : undefined };
  await limit(req, 'vote', 3000);
  const clip = await getClip(id);
  if (!clip) throw new Stop(404, 'This clip was deleted.');
  const crowd = await vote(clip, session, guess, saysHuman, more);
  return { emotion: clip.emotion, source: clip.src, from: clip.from, crowd, other: await counterpart(clip) };
});
