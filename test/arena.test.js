// The race, challenges between friends, live rooms, the backup voice and fair daily limits.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test, { after, before } from 'node:test';
import { server } from './dev-server.js';
import { installMock, mock } from './mock.js';
import { chooser, dice } from '../public/audio.js';
import { indiaDay } from '../lib/http.js';
import { many, one } from '../lib/store.js';

let base; const sid = () => randomBytes(16).toString('hex');
const send = async (path, body) => { const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}` }, body: JSON.stringify(body) } : {}); return [r.status, await r.json()]; };
const deal = (game, session, lang = 'en') => send(`/api/round?game=${game}&lang=${lang}&session=${session}`).then(([s, d]) => { assert.equal(s, 200, d.error); return d; });
before(async () => { installMock(); await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; for (let i = 0; i < 80; i++) if ((await send('/api/ready?games=1'))[1].left === 0) break; });
after(() => server.close());
/** Lets time pass for a run, so that a score is believable. */
const older = async (run, seconds) => { const key = (await one('GET', `run:${run}`)) && `run:${run}`; assert.ok(key, 'the run is stored'); const v = JSON.parse(await one('GET', key)); for (const k of ['at', 'from', 'time']) if (typeof v[k] === 'number') v[k] -= seconds * 1000; await one('SET', key, JSON.stringify(v)); };

test('one race never uses the same voice twice, and the next race brings new sentences first', async () => {
  const me = sid(), a = await deal('prix', me), all = Object.values(a.voices).flat(); assert.equal(new Set(all).size, all.length);
  const said = all.map((v) => a.lines[v]); assert.ok(said.every((l) => typeof l === 'string' && l)); for (const [e, ids] of Object.entries(a.voices)) assert.equal(new Set(ids.map((v) => a.lines[v])).size, ids.length, `${e} says a sentence twice`);
  const [, b] = await send(`/api/round?game=prix&lang=en&session=${me}&heard=${all.slice(0, 40).join()}`), again = Object.values(b.voices).flat().filter((v) => all.includes(v)); assert.ok(again.length < all.length / 2, `${again.length} of ${all.length} came back`);
});
test('the player hears every voice and every sentence once before one comes back', () => {
  const lines = { a: 'one', b: 'one', c: 'two', d: 'two' }, list = Object.keys(lines).map((id) => ({ id })), pick = chooser(lines), r = dice(7, 'x'), got = [0, 1, 2, 3].map(() => pick(list, r).id); assert.equal(new Set(got).size, 4); assert.ok(got.every((g, i) => !i || lines[g] !== lines[got[i - 1]]));
  assert.deepEqual([1, 2, 3].map(dice(5, 'town')), [1, 2, 3].map(dice(5, 'town'))); assert.notEqual(dice(5, 'town')(), dice(6, 'town')());
});
test('a challenge gives the friend the same voices and course, keeps the first try, and names one winner', async () => {
  const a = sid(), b = sid(), d = await deal('heist', a); await older(d.run, 60); const [ok] = await send('/api/vote', { run: d.run, score: 40, session: a, cues: [['angry', 1], ['happy', 0]], trace: [1, 2, 3, 4] }); assert.equal(ok, 200);
  assert.notEqual((await send('/api/vote', { duel: d.run, session: b }))[0], 200); // only the player of a run can make a challenge from it
  const [s, made] = await send('/api/vote', { duel: d.run, session: a }); assert.equal(s, 200, made.error); assert.match(made.code, /^[A-Z0-9]{5}$/); assert.equal((await send('/api/vote', { duel: d.run, session: a }))[1].code, made.code);
  const [, f] = await send(`/api/round?duel=${made.code}&lang=te&session=${b}`); assert.deepEqual(f.voices, d.voices); assert.equal(f.seed, d.seed); assert.equal(f.duel.players[0].score, 40); assert.equal(f.duel.played, false);
  await older(f.run, 60); const [, r] = await send('/api/vote', { run: f.run, score: 55, session: b }); assert.deepEqual(r.duel.players.map((p) => [p.score, p.me]), [[55, true], [40, false]]);
  const [, t] = await send(`/api/round?duel=${made.code}&lang=te&session=${b}`); assert.equal(t.duel.played, true); assert.equal(t.duel.players.length, 2);
  assert.ok(!JSON.stringify(t).includes(a) && !JSON.stringify(t).includes(b)); const [, l] = await send(`/api/stats?duels=${made.code},ZZZZZ&session=${a}`); assert.equal(l.length, 1); assert.equal(l[0].players[0].me, false);
  assert.equal((await send(`/api/round?duel=ZZZZZ&lang=en&session=${b}`))[0], 404);
});
test('a live room: two people join, get the same race, start together, finish, and race again', async () => {
  const a = sid(), b = sid(), c = sid(), ask = (session, room) => send('/api/vote', { room, session }), [s, r] = await ask(a, { do: 'new', lang: 'en' }); assert.equal(s, 200, r.error); const { code } = r; assert.equal(r.players.length, 1);
  assert.equal((await ask(b, { do: 'join', code: 'ZZZZ' }))[0], 404); assert.equal((await ask(c, { do: 'tick', code }))[0], 403);
  assert.equal((await ask(a, { do: 'tick', code, ready: true }))[1].state, 'lobby'); // nobody can start alone
  const j = (await ask(b, { do: 'join', code: code.toLowerCase() }))[1]; assert.deepEqual(j.players.map((p) => p.coat), [0, 1]); const [x, y] = await Promise.all([a, b].map((p) => ask(p, { do: 'run', code }).then((q) => q[1]))); assert.equal(x.seed, y.seed); assert.deepEqual(x.voices, y.voices); assert.notEqual(x.run, y.run);
  const go = (await ask(b, { do: 'tick', code, ready: true }))[1]; assert.equal(go.state, 'race'); assert.ok(go.startAt > go.now + 4000); assert.equal((await ask(c, { do: 'join', code }))[0], 409);
  const far = (await ask(a, { do: 'tick', code, s: 900, x: 0, v: 150, ms: 5000 }))[1].players.find((p) => p.me); assert.ok(far.s < 100, 'a car cannot jump to the end'); assert.equal(far.ms, 0);
  // Later: the race is long over for the first player, and the second one has stopped answering.
  const meta = JSON.parse(await one('GET', `room:${code}`)); meta.startAt -= 90000; await one('SET', `room:${code}`, JSON.stringify(meta)); const done = (await ask(a, { do: 'tick', code, s: 900, ms: 61000, score: 300 }))[1].players.find((p) => p.me); assert.equal(done.ms, 61000);
  assert.equal((await ask(a, { do: 'again', code }))[0], 409); await ask(b, { do: 'tick', code, s: 900, ms: 64000, score: 200 }); const n = (await ask(b, { do: 'again', code }))[1]; assert.equal(n.state, 'lobby'); assert.equal(n.round, 2); assert.ok(n.players.every((p) => !p.ms && !p.ready));
  assert.ok(!JSON.stringify(n).includes(a)); const four = await Promise.all([sid(), sid()].map((p) => ask(p, { do: 'join', code }))); assert.ok(four.every(([q]) => q === 200)); assert.equal((await ask(c, { do: 'join', code }))[0], 409); // four is the most
});
test('when the voice of the day is refused, the public voice speaks instead', async () => {
  const wrapped = globalThis.fetch, err = console.error; console.error = () => {}; const used = [];
  globalThis.fetch = async (u, i) => { if (String(u).endsWith('/text-to-speech')) { const m = JSON.parse(i.body).model; used.push(m); if (m !== 'bulbul:v4-flash') return new Response('{"error":"model not found"}', { status: 404 }); } return wrapped(u, i); };
  mock.probabilities = { happy: .9 }; try { const [s, r] = await send('/api/agent', { do: 'say', text: 'I love you', lang: 'te', session: sid() }); assert.equal(s, 200, r.error); assert.equal(used.at(-1), 'bulbul:v4-flash'); } finally { globalThis.fetch = wrapped; console.error = err; }
});
test('a blocked line gives its place in the daily limit back, and the day is India’s', async () => {
  assert.equal(indiaDay(), new Date(Date.now() + 19800000).toISOString().slice(0, 10)); const used = async () => Number(await one('GET', `day:say:${indiaDay()}`)) || 0, before2 = await used(); mock.guard = { unsafe: .9 };
  try { const [s] = await send('/api/agent', { do: 'say', text: 'bad thing', lang: 'en', feeling: 'happy', session: sid() }); assert.notEqual(s, 200); assert.equal(await used(), before2); } finally { mock.guard = { ok: 1 }; }
});
test('after midnight an empty board shows yesterday’s best', async () => {
  const who = 'a'.repeat(20); await many([['ZADD', `board:kite:${indiaDay(1)}`, 'GT', 77, who], ['SET', `nick:${who}`, 'Asha']]); const [, b] = await send(`/api/stats?leaders=1&session=${sid()}`);
  assert.equal(b.games.kite.top.length, 0); assert.deepEqual(b.past.kite.map((r) => [r.name, r.score]), [['Asha', 77]]);
});
