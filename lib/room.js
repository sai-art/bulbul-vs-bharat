// Live rooms: two to four people race on the same track, with the same voices, at the same time. The free hosting has no open
// connections, so every phone says where it is about once a second and gets everyone's place back. Between two answers the
// other cars are moved on by their own speed. A room is forgotten after an hour.
import { deal, newCode, ticketFor } from './arcade.js';
import { LANGS } from './config.js';
import { Stop, dailyCap, secretHash } from './http.js';
import { count } from './metrics.js';
import { many, one, toJson } from './store.js';

const HOUR = 3600, MOST = 4, LEAD = 6000, QUIET = 9000;
/** Rooms a day for everyone together. One race is roughly 300 to 1,200 requests to the free database. */
export const roomsPerDay = () => Number(process.env.DAILY_ROOMS ?? 40);
const idOf = (code, session) => secretHash(`room:${code}:${session}`).slice(0, 10);
const whole = (v, low, high, or = 0) => (Number.isFinite(v) ? Math.min(high, Math.max(low, Math.round(v))) : or);
const read = async (code) => { const [m, p, names] = await many([['GET', `room:${code}`], ['HGETALL', `room:${code}:p`], ['HGETALL', `room:${code}:n`]]); if (!m) throw new Stop(404, 'This room is closed. Open a new one.'); return { meta: JSON.parse(m), players: toJson(p), names: toJson(names) }; };
const put = (code, meta) => many([['SET', `room:${code}`, JSON.stringify(meta)], ['EXPIRE', `room:${code}`, HOUR]]);
const place = (code, id, p) => [['HSET', `room:${code}:p`, id, JSON.stringify(p)], ['EXPIRE', `room:${code}:p`, HOUR]];
const fresh = (at = Date.now()) => ({ at, ready: false, s: 0, x: 0, v: 0, ms: 0, score: 0 });

/** What a phone sees. Nobody gets anything that points to another player's session. */
function view(code, me, { meta, players, names }) {
  const now = Date.now(), list = Object.entries(players).map(([id, p]) => ({ id, name: names[id]?.name, coat: names[id]?.coat ?? 0, me: id === me, ...p, gone: now - p.at > QUIET, ago: now - p.at })).sort((a, b) => a.coat - b.coat);
  return { code, now, lang: meta.lang, round: meta.round, state: meta.state, startAt: meta.startAt || 0, players: list };
}
async function enter(code, session, nick) {
  const id = idOf(code, session), r = await read(code), here = Object.values(r.players).filter((p) => Date.now() - p.at < 20000 || r.meta.state === 'race').length;
  if (!r.players[id]) {
    if (r.meta.state === 'race') throw new Stop(409, 'This race has started. Wait for the next one.');
    if (here >= MOST) throw new Stop(409, 'This room is full. Open a new one.');
    // Someone who left before the start makes room for the next.
    for (const [old, p] of Object.entries(r.players)) if (Date.now() - p.at > 20000) { await many([['HDEL', `room:${code}:p`, old], ['HDEL', `room:${code}:n`, old]]); delete r.players[old]; delete r.names[old]; }
    const used = Object.values(r.names).map((n) => n.coat), coat = [0, 1, 2, 3].find((c) => !used.includes(c)) ?? 0; r.players[id] = fresh(); r.names[id] = { name: nick, coat };
    await many([...place(code, id, r.players[id]), ['HSET', `room:${code}:n`, id, JSON.stringify(r.names[id])], ['EXPIRE', `room:${code}:n`, HOUR]]);
  }
  return view(code, id, r);
}
/** Starts once everyone who is still here is ready. Only one phone can start a round. */
async function maybeStart(code, r) {
  const here = Object.values(r.players).filter((p) => Date.now() - p.at < QUIET); if (r.meta.state !== 'lobby' || here.length < 2 || !here.every((p) => p.ready)) return r;
  if ((await one('SET', `room:${code}:go:${r.meta.round}`, '1', 'NX')) === null) return read(code); await many([['EXPIRE', `room:${code}:go:${r.meta.round}`, HOUR]]);
  r.meta = { ...r.meta, state: 'race', startAt: Date.now() + LEAD }; await put(code, r.meta); return r;
}
export async function room(body, session) {
  const { do: what } = body, code = String(body.code || '').toUpperCase(), nick = await one('GET', `nick:${secretHash('player:' + session)}`);
  if (what === 'new') {
    if (!Object.hasOwn(LANGS, body.lang || '')) throw new Stop(400, 'Choose a language.'); await dailyCap('room', roomsPerDay(), 'Today’s free rooms are used up. You can still challenge a friend with a link.');
    const id = newCode(4), d = await deal('prix', body.lang, null); await put(id, { lang: body.lang, round: 1, state: 'lobby', deal: d.kept }); await many(count('room')); return enter(id, session, nick);
  }
  if (!/^[A-Z0-9]{4}$/.test(code)) throw new Stop(400, 'A room code has four letters or numbers.'); const id = idOf(code, session);
  if (what === 'join') return enter(code, session, nick);
  let r = await read(code); const me = r.players[id]; if (!me) throw new Stop(403, 'Join the room first.');
  // The voices and the track of this round, with a ticket for the player's own score.
  if (what === 'run') return ticketFor(r.meta.deal, session, { room: code });
  if (what === 'leave') { if (r.meta.state === 'lobby') await many([['HDEL', `room:${code}:p`, id], ['HDEL', `room:${code}:n`, id]]); return { ok: true }; }
  // Back to the waiting room for another race, with new voices and a new track.
  if (what === 'again') {
    if (r.meta.state === 'race' && Object.values(r.players).some((p) => !p.ms && Date.now() - p.at < QUIET && Date.now() < r.meta.startAt + 24e4)) throw new Stop(409, 'Someone is still racing.');
    if (r.meta.state === 'race' && (await one('SET', `room:${code}:re:${r.meta.round}`, '1', 'NX')) !== null) { const d = await deal('prix', r.meta.lang, null); await many([['EXPIRE', `room:${code}:re:${r.meta.round}`, HOUR]]); await put(code, { lang: r.meta.lang, round: r.meta.round + 1, state: 'lobby', deal: d.kept }); await many(Object.entries(r.players).flatMap(([p, o]) => place(code, p, fresh(o.at)))); }
    await many(place(code, id, fresh())); return view(code, id, await read(code));
  }
  if (what === 'tick') {
    const now = Date.now(), p = { ...me, at: now }, racing = r.meta.state === 'race';
    if (!racing) p.ready = body.ready === true;
    else if (!me.ms) {
      // A car cannot jump: it is held to what the fastest one could have driven since the last answer.
      p.s = Math.min(whole(body.s, 0, 5000), me.s + 45 * Math.max(1, (now - Math.max(me.at, r.meta.startAt)) / 1000 + 1)); p.x = whole(body.x, -300, 300); p.v = whole(body.v, 0, 400);
      const ms = whole(body.ms, 0, 9e5); if (ms && ms > 3e4 && ms < now - r.meta.startAt + 2500) { p.ms = ms; p.score = whole(body.score, 0, 800); await many(count('roomend')); }
    }
    r.players[id] = p; await many(place(code, id, p)); if (!racing) r = await maybeStart(code, r); return view(code, id, r);
  }
  throw new Stop(400, 'Unknown request');
}
