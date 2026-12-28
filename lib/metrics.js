// Numbers for the owner's dashboard. Visitors are counted with Redis HyperLogLog, which keeps a rough count and no list of
// people: nobody can be looked up in it. Everything is kept for 90 days.
import { LANGS } from './config.js';
import { indiaDay, secretHash } from './http.js';
import { many, one, toObject } from './store.js';

const KEEP = 90 * 86400;
export const dayOf = indiaDay; // days change at midnight in India
const hourNow = () => new Date(Date.now() + 19800000).toISOString().slice(11, 13), slot = () => Math.floor(Date.now() / 3e5);
const EVENTS = ['open', 'share', 'install', 'mini', 'name', 'again', 'noaudio', 'slow'];

/** One small count for today. Commands to add to a request that is already on its way to the database. */
export const count = (...fields) => [...fields.map((f) => ['HINCRBY', `m:${dayOf()}`, f, 1]), ['EXPIRE', `m:${dayOf()}`, KEEP]];

/** The page says that it was opened, or that something was shared or installed. */
export async function note({ event, lang, wide, session }) {
  if (!EVENTS.includes(event)) return { ok: false }; const l = Object.hasOwn(LANGS, lang || '') ? lang : 'en';
  if (event !== 'open') { await many(count(event)); return { ok: true }; }
  const who = secretHash('visitor:' + session), day = dayOf(), now = `now:${slot()}`;
  const [fresh, first] = await many([['PFADD', 'people:all', who], ['PFADD', `people:${day}`, who], ['EXPIRE', `people:${day}`, KEEP], ['PFADD', now, who], ['EXPIRE', now, 900], ...count('open', `hour|${hourNow()}`)]);
  // Language and screen are counted once for each visitor and day.
  if (first) await many(count(`lang|${l}`, wide ? 'dev|laptop' : 'dev|phone', ...(fresh ? ['new'] : [])));
  return { ok: true };
}
/** Someone is playing right now. */
export const here = (session) => [['PFADD', `now:${slot()}`, secretHash('visitor:' + session)], ['EXPIRE', `now:${slot()}`, 900]];

const add = (rows, start) => { const o = {}; for (const r of rows) for (const [k, n] of Object.entries(r)) if (k.startsWith(start)) o[k.slice(start.length)] = (o[k.slice(start.length)] || 0) + n; return o; };
/** Everything the dashboard shows. */
export async function dashboard(days = 14, caps = {}) {
  const list = Array.from({ length: days }, (_, i) => dayOf(days - 1 - i)), today0 = dayOf(), week = Array.from({ length: 7 }, (_, i) => `people:${dayOf(i)}`), names = Object.keys(caps);
  const out = await many([...list.map((d) => ['HGETALL', `m:${d}`]), ...list.map((d) => ['PFCOUNT', `people:${d}`]), ['PFCOUNT', ...week], ['PFCOUNT', 'people:all'], ['PFCOUNT', `now:${slot()}`, `now:${slot() - 1}`], ['HGETALL', 'plays'], ...(names.length ? [['MGET', ...names.map((n) => `day:${n}:${today0}`)]] : [])]);
  const rows = list.map((_, i) => toObject(out[i])), people = list.map((_, i) => Number(out[days + i]) || 0), [w, all, now, plays] = out.slice(days * 2).map((x, i) => (i === 3 ? toObject(x) : Number(x) || 0)), used = names.length ? out.at(-1) : [];
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), started = (r) => sum(add([r], 'start|')), ended = (r) => sum(add([r], 'end|')), today = rows.at(-1), byLang = {}; for (const [k, n] of Object.entries(plays)) { const l = k.split('|')[1]; byLang[l] = (byLang[l] || 0) + n; }
  return {
    at: new Date().toISOString(), now, week: w, all,
    today: { people: people.at(-1), fresh: today.new || 0, opens: today.open || 0, started: started(today), ended: ended(today), shares: today.share || 0, installs: today.install || 0, names: today.name || 0, mini: today.mini || 0, say: today.say || 0 },
    play: { duels: today.duel || 0, duelsDone: today.duelend || 0, rooms: today.room || 0, roomsDone: today.roomend || 0, again: today.again || 0, noaudio: today.noaudio || 0, slow: today.slow || 0 }, secs: add(rows, 'secs|'),
    days: list.map((d, i) => ({ day: d, people: people[i], fresh: rows[i].new || 0, started: started(rows[i]), ended: ended(rows[i]), shares: rows[i].share || 0, say: rows[i].say || 0 })),
    games: { started: add(rows, 'start|'), ended: add(rows, 'end|') }, langs: add(rows, 'lang|'), screens: add(rows, 'dev|'), hours: add(rows, 'hour|'), finishedByLang: byLang,
    limits: names.map((n, i) => ({ name: n, used: Number(used[i]) || 0, most: caps[n] }))
  };
}
/** Today's best three in every game, and where this player stands. One screen, one trip to the database. */
export async function leaders(games, session) {
  const day = dayOf(), who = secretHash('player:' + session), out = await many([...games.flatMap((g) => [['ZREVRANGE', `board:${g}:${day}`, 0, 2, 'WITHSCORES'], ['ZREVRANK', `board:${g}:${day}`, who], ['ZSCORE', `board:${g}:${day}`, who]]), ['GET', `nick:${who}`]]);
  const tops = games.map((g, i) => (out[i * 3] || []).flatMap((x, j, a) => (j % 2 ? [] : [[x, Number(a[j + 1])]]))), ids = [...new Set(tops.flat().map(([w]) => w))], names = ids.length ? await one('MGET', ...ids.map((w) => `nick:${w}`)) : [], name = Object.fromEntries(ids.map((w, i) => [w, names[i]]));
  // A board that is still empty today shows who was best yesterday, so the morning does not look deserted.
  const empty = games.filter((_, i) => !tops[i].length), past = {}; if (empty.length) { const old = await many(empty.map((g) => ['ZREVRANGE', `board:${g}:${dayOf(1)}`, 0, 2, 'WITHSCORES'])), rows = old.map((x) => (x || []).flatMap((y, j, a) => (j % 2 ? [] : [[y, Number(a[j + 1])]]))), all = [...new Set(rows.flat().map(([w]) => w))], known = all.length ? await one('MGET', ...all.map((w) => `nick:${w}`)) : []; empty.forEach((g, i) => { if (rows[i].length) past[g] = rows[i].map(([w, score]) => ({ name: known[all.indexOf(w)], score, me: w === who })); }); }
  return { name: out.at(-1), past, games: Object.fromEntries(games.map((g, i) => [g, { top: tops[i].map(([w, score]) => ({ name: name[w], score, me: w === who })), place: out[i * 3 + 1] === null ? null : Number(out[i * 3 + 1]) + 1, best: out[i * 3 + 2] === null ? null : Number(out[i * 3 + 2]) }])) };
}
