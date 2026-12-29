// Bulbul Live, the Kids Zone, Take a Break and exact speech. The people in these tests are simulated.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { onceEach, readReply } from '../lib/agents.js';
import { closeness } from '../lib/twist.js';
import { nearby, points } from '../lib/quiz.js';
import { zoneLine } from '../lib/zone.js';
import { KEYS, LETTERS, PICTURES, PICTURE_WORDS, SPOKEN, STORIES, STORY_WORDS } from '../public/kids-words.js';
import { UI } from '../public/languages.js';
import { BLUFF, PARTY, SOUNDS, TWISTERS, TYPING } from '../public/play-lines.js';
import { NOISES } from '../public/noises.js';
import { existsSync, readFileSync } from 'node:fs';
import { server } from './dev-server.js';
import { calls, installMock, mock, tone } from './mock.js';

let base; const sid = () => randomBytes(16).toString('hex'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const send = async (path, body, headers = {}) => { const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) } : {}); return [r.status, await r.json().catch(() => null)]; };
const quiz = (session, what, more = {}) => send('/api/vote', { session, quiz: { do: what, ...more } }), page = async (code) => (await send('/api/stats?quiz=' + code))[1];
before(async () => { installMock(); await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; }); after(() => server.close());
const Q = { kind: 'choice', text: 'Which city is called the Pink City?', options: ['Jaipur', 'Vizag', 'Kochi', 'Pune'], answer: 0, seconds: 10 };

test('faster right answers earn more, unless the host switches speed off', () => {
  assert.ok(points(true, 0, 10, true) > points(true, 9000, 10, true)); assert.equal(points(true, 0, 10, false), points(true, 9000, 10, false)); assert.equal(points(false, 0, 10, true), 0);
});
test('a live quiz: the answer stays secret, only the host can lead, one answer counts, late answers do not', async () => {
  const host = sid(), a = sid(), b = sid(), [st, q] = await quiz(host, 'open', { lang: 'en', title: 'Test', speed: true, voice: false, questions: [Q, { kind: 'cloud', text: 'One word', seconds: 10 }] }); assert.equal(st, 200); const code = q.code; assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal((await quiz(a, 'join', { code, name: 'Asha' }))[0], 200); const [, second] = await quiz(b, 'join', { code, name: 'Asha' }); assert.notEqual(second.name, 'Asha', 'two people never share a name');
  for (const [what, more] of [['host'], ['next', { from: -1 }], ['show', { i: 0 }], ['kick', { id: second.id }], ['report']]) assert.equal((await quiz(a, what, { code, ...more }))[0], 403, what);
  await quiz(host, 'next', { code, from: -1 }); await quiz(host, 'next', { code, from: -1 }); let p = await page(code); assert.equal(p.i, 0, 'a double tap opens one question'); assert.equal(p.state, 'open');
  for (const seen of [p, (await quiz(a, 'join', { code }))[1]]) { assert.ok(!JSON.stringify(seen).includes('"answer"')); assert.ok(!JSON.stringify(seen).includes('"why"')); }
  assert.equal((await quiz(a, 'answer', { code, i: 0, a: 0 }))[0], 425, 'nobody can answer before the question is shown'); await wait(p.startAt - p.now + 50);
  assert.equal((await quiz(a, 'answer', { code, i: 0, a: 0 }))[1].counted, true); assert.equal((await quiz(a, 'answer', { code, i: 0, a: 1 }))[1].counted, false); assert.equal((await quiz(b, 'answer', { code, i: 0, a: 9 }))[0], 400); assert.equal((await quiz(b, 'answer', { code, i: 0, a: 2 }))[0], 200); assert.equal((await quiz(sid(), 'answer', { code, i: 0, a: 0 }))[0], 403);
  const [, s] = await quiz(host, 'show', { code, i: 0 }); assert.deepEqual(s.shown.counts, [1, 0, 1, 0]); assert.equal(s.shown.answer, 0); assert.equal(s.board[0][1], 'Asha'); assert.ok(s.board[0][2] > 0); assert.equal(s.board[1][2], 0);
  assert.equal((await quiz(b, 'answer', { code, i: 0, a: 0 }))[0], 409, 'an answer after the reveal is late');
  await quiz(host, 'next', { code, from: 0 }); p = await page(code); await wait(p.startAt - p.now + 50); await quiz(a, 'answer', { code, i: 1, a: 'Growth' }); await quiz(b, 'answer', { code, i: 1, a: 'growth' }); const [, c] = await quiz(host, 'show', { code, i: 1 }); assert.equal(c.shown.words.length, 1); assert.equal(c.shown.words[0][1], 2);
  assert.equal((await quiz(host, 'hide', { code, word: c.shown.words[0][0] }))[1].shown.words.length, 0); await quiz(host, 'kick', { code, id: second.id }); assert.equal((await quiz(b, 'join', { code }))[0], 403);
  await quiz(host, 'next', { code, from: 1 }); assert.equal((await page(code)).state, 'done'); const [, r] = await quiz(host, 'report', { code }); assert.equal(r.questions[0].right, 1); assert.equal((await send('/api/stats?quiz=ZZZZZZ'))[0], 404);
});
test('open answers can be voted for once each, and a guessed number earns points for being close', async () => {
  assert.equal(nearby(100, 100), 1000); assert.equal(nearby(90, 100), 900); assert.equal(nearby(500, 100), 0); assert.equal(nearby(0, 0), 1000);
  const host = sid(), a = sid(), b = sid(), bad = await quiz(host, 'open', { lang: 'en', title: 'x', questions: [{ kind: 'guess', text: 'How many?', answer: '' }] }); assert.equal(bad[0], 400);
  const [, q] = await quiz(host, 'open', { lang: 'en', title: 'Open', speed: true, voice: false, questions: [{ kind: 'open', text: 'What should we change?', seconds: 60 }, { kind: 'guess', text: 'How many states has India?', answer: 28, seconds: 10 }] }), code = q.code; const [, ja] = await quiz(a, 'join', { code, name: 'Asha' }); await quiz(b, 'join', { code, name: 'Ravi' });
  await quiz(host, 'next', { code, from: -1 }); let p = await page(code); await wait(p.startAt - p.now + 50); await quiz(a, 'answer', { code, i: 0, a: 'Shorter meetings' }); await quiz(b, 'answer', { code, i: 0, a: 'More tea' }); let [, s] = await quiz(host, 'show', { code, i: 0 }); assert.equal(s.shown.lines.length, 2); assert.ok(!JSON.stringify(s.shown.lines).includes(ja.id), 'an open answer does not show who wrote it');
  const line = s.shown.lines.find((l) => l[1] === 'More tea')[0]; assert.equal((await quiz(a, 'like', { code, i: 0, id: line }))[1].counted, true); assert.equal((await quiz(a, 'like', { code, i: 0, id: line }))[1].counted, false); assert.equal((await quiz(sid(), 'like', { code, i: 0, id: line }))[0], 403); assert.equal((await quiz(a, 'like', { code, i: 0, id: 'zz' }))[0], 409);
  p = await page(code); assert.deepEqual(p.shown.lines[0].slice(1), ['More tea', 1]); assert.equal((await quiz(host, 'hide', { code, word: line }))[1].shown.lines.length, 1);
  await quiz(host, 'next', { code, from: 0 }); p = await page(code); assert.ok(!JSON.stringify(p).includes('"answer"')); await wait(p.startAt - p.now + 50); assert.equal((await quiz(a, 'answer', { code, i: 1, a: 'many' }))[0], 400); await quiz(a, 'answer', { code, i: 1, a: 28 }); await quiz(b, 'answer', { code, i: 1, a: 21 }); [, s] = await quiz(host, 'show', { code, i: 1 }); assert.equal(s.shown.answer, 28); assert.deepEqual(s.shown.near[0], ['Asha', 28]); assert.deepEqual(s.board.map((r) => r[2]), [1000, 750]);
  const [, r] = await quiz(host, 'report', { code }); assert.deepEqual(r.questions[0].lines[0], ['More tea', 1]); assert.equal(r.questions[1].right, 1);
});
test('fifty simulated phones fill a quiz, and the next one is told that it is full', async () => {
  const host = sid(), [, q] = await quiz(host, 'open', { lang: 'en', title: 'Full', speed: true, voice: false, questions: [Q] }), code = q.code, people = Array.from({ length: 50 }, sid);
  for (let i = 0; i < 50; i += 10) for (const [st] of await Promise.all(people.slice(i, i + 10).map((s, k) => quiz(s, 'join', { code, name: `P${i + k}` })))) assert.equal(st, 200); assert.equal((await quiz(sid(), 'join', { code, name: 'Late' }))[0], 409);
  await quiz(host, 'next', { code, from: -1 }); const p = await page(code); await wait(p.startAt - p.now + 50); const got = await Promise.all(people.map((s, i) => quiz(s, 'answer', { code, i: 0, a: i % 4 }))); assert.ok(got.every(([st, r]) => st === 200 && r.counted));
  const [, s] = await quiz(host, 'show', { code, i: 0 }); assert.deepEqual(s.shown.counts, [13, 13, 12, 12]); assert.equal(s.answered, 50);
});
test('the AI writes for the chosen age, and a question that the second model doubts is marked', async () => {
  const keep = mock.reply; mock.reply = { questions: [{ text: 'What does a cow give us?', options: ['Milk', 'Rice', 'Paper', 'Salt'], answer: 0, why: 'Cows give milk.' }, { text: 'Broken', options: ['a', 'a'], answer: 5, why: '' }], doubtful: [0] };
  try { calls.length = 0; const [st, r] = await quiz(sid(), 'draft', { lang: 'en', about: 'Farm animals', n: 5, who: 'kids6' }); assert.equal(st, 200); assert.equal(r.questions.length, 1, 'a broken question is dropped'); assert.equal(r.questions[0].options[r.questions[0].answer], 'Milk'); assert.ok(calls.some((c) => /children of 6 to 8/.test(c.body?.messages?.[0]?.content || ''))); } finally { mock.reply = keep; }
});
test('"Say exactly this" changes no word, and the other way shows the words first', async () => {
  const say = (body) => send('/api/agent', { do: 'say', session: sid(), feeling: 'happy', ...body });
  for (const [lang, text] of [['te', 'నాకు ఈ రోజు office లో meeting ఉంది, 5 గంటలకి call చెయ్యి'], ['hi', 'राहुल ने ₹500 दिए, 31 दिसंबर को मिलते हैं।'], ['ta', 'நான் வீட்டுக்கு போறேன்'], ['hinglish', 'Kal party hai yaar, please time pe aana!'], ['tenglish', 'Naaku chala happy ga undi'], ['en', 'Dr. Rao lives in Vizag. Call him at 5:30 pm.']]) { calls.length = 0; const [st, r] = await say({ exact: true, lang, text }); assert.equal(st, 200); assert.equal(r.text, text); assert.ok(calls.some((c) => c.path === '/text-to-speech' && c.body.text.includes(text)), text); assert.ok(!calls.some((c) => /translat|transliterat/.test(c.path))); }
  calls.length = 0; const [, w] = await say({ words: true, lang: 'ta', text: 'See you tomorrow' }); assert.match(w.text, /tomorrow/); assert.equal(w.audio, undefined); assert.ok(!calls.some((c) => c.path === '/text-to-speech'));
});
test('an agent does not say the same sentence twice', () => {
  assert.equal(onceEach('Once there was a small bird. Once there was a small bird. She sang.'), 'Once there was a small bird. She sang.'); assert.equal(onceEach('Once there was a small bird. Then it rained.', 'Once there was a small bird. She sang.'), 'Then it rained.'); assert.equal(onceEach('Ha! Ha! Ha!'), 'Ha! Ha! Ha!');
});
test('the Kids Zone has every word in every language, and every story ends', () => {
  const langs = Object.keys(PICTURE_WORDS); assert.equal(langs.length, 11); for (const l of langs) { assert.ok(UI[l]); assert.equal(new Set(KEYS.map((k) => PICTURE_WORDS[l][k])).size, KEYS.length, l); assert.ok(new Set(LETTERS[l]).size >= 10, l); for (const k of SPOKEN) assert.ok(UI[l][k], `${l} ${k}`); } assert.equal(KEYS.length, Object.keys(PICTURES).length);
  for (const [l, told] of Object.entries(STORY_WORDS)) for (const [id, s] of Object.entries(STORIES)) { const walk = (at, depth) => { assert.ok(depth < 6 && told[id][at], `${l} ${id} ${at}`); for (const w of s.pages[at][2]) { assert.ok(told[id].pick[w], `${l} ${id} ${w}`); walk(w, depth + 1); } }; walk('a', 0); }
});
test('a Kids Zone voice is made once and shared, and only fixed lines can be asked for', async () => {
  calls.length = 0; const get = (n) => fetch(`${base}/api/audio?zone=${n}`), one = await get('te.w.cat'); assert.equal(one.status, 200); assert.equal(one.headers.get('content-type'), 'audio/wav'); assert.match(one.headers.get('cache-control'), /public/); await get('te.w.cat'); assert.equal(calls.filter((c) => c.path === '/text-to-speech').length, 1);
  for (const bad of ['te.w.gun', 'xx.kd1', 'te.toString', '__proto__.w.cat', 'te.navResults']) assert.equal((await get(bad)).status, 404, bad); assert.equal(zoneLine('ta.s.fly.a'), null);
});
test('the quick games: every line, sound and picture is there, and a run is counted', async () => {
  for (const [l, list] of Object.entries(TYPING)) { assert.equal(list.length, 8); for (const [typed, said] of list) { assert.match(typed, /^[A-Za-z ,]+$/, `${l}: any keyboard can type it`); assert.ok(typed.length <= 90 && said); } }
  for (const [l, sets] of Object.entries(BLUFF)) { assert.equal(sets.length, BLUFF.en.length); for (const x of sets) { assert.equal(x.length, 4, l); assert.equal(new Set(x).size, 4); } }
  for (const [id, s] of Object.entries(SOUNDS)) { assert.ok(s[1] && s[2] && s[3], id); assert.ok(s[4] === 'fx' ? existsSync(new URL(`../public/sfx/${id}.mp3`, import.meta.url)) : typeof NOISES[id] === 'function', id); }
  const code = readFileSync(new URL('../public/games.js', import.meta.url), 'utf8'); for (const id of ['hunt', 'reflex', 'typing', 'sound', 'bluff', 'roast', 'odd', 'pairs', 'twist']) { assert.ok(existsSync(new URL(`../public/games/${id}.jpg`, import.meta.url)), id); assert.ok(existsSync(new URL(`../public/game-${id}.js`, import.meta.url)), id); assert.ok(code.includes(`${id}: Q(`), id); }
  const session = sid(); for (const game of ['typing', 'sound', 'bluff', 'roast']) { const [st, d] = await send(`/api/round?game=${game}&lang=od&session=${session}`); assert.equal(st, 200, game); const [ok, r] = await send('/api/vote', { run: d.run, score: 4, session }); assert.equal(ok, 200, game); assert.equal(r.best, 4); assert.equal((await send('/api/vote', { run: 'f'.repeat(24), score: 4, session }))[0] >= 400, true); }
  for (const n of ['hi.b.2.3', 'te.t.7', 'en.b.9.0']) assert.equal((await fetch(`${base}/api/audio?zone=${n}`)).status, 200, n); for (const n of ['hi.b.2.9', 'te.t.8', 'ta.t.1']) assert.equal((await fetch(`${base}/api/audio?zone=${n}`)).status, 404, n);
});
test('Roast the Bot: a good joke lowers the ego, and the rules forbid jokes about people', async () => {
  const keep = mock.reply; mock.reply = { say: 'Ouch! Even my battery felt that.', feeling: 'sad', ego: { show: true, hit: 'great' } };
  try { calls.length = 0; const [st, r] = await send('/api/agent', { do: 'talk', session: sid(), agent: 'roaster', lang: 'en', past: [], text: 'You need a software update to understand jokes' }); assert.equal(st, 200); assert.deepEqual(r.action, { kind: 'ego', drop: 34 }); assert.ok(calls.some((c) => /Never joke about a real person/.test(c.body?.messages?.[0]?.content || ''))); } finally { mock.reply = keep; }
});
test('daily challenges are the same for everyone on a day, and the rank only grows', async () => {
  const src = readFileSync(new URL('../public/quests.js', import.meta.url), 'utf8').replace("import { portrait } from '/cast.js';", 'const portrait = () => "";'), q = await import(`data:text/javascript,${encodeURIComponent(src)}`), store = {}, box = { get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = structuredClone(v); } };
  for (let i = 0; i < 40; i++) { const d = new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10), c = q.challenges(d); assert.equal(c.length, 3); assert.deepEqual(c, q.challenges(d)); assert.ok(c[2].game); }
  const x = q.quests({ box, t: (k) => UI.en[k] || k, esc: (s) => s, words: (k) => UI.en[k], name: () => 'h1n' }); let up = 0; for (let i = 0; i < 12; i++) up += Number(x.played('hunt', 20, 3).up); assert.ok(store.xp >= 120 && store.xp <= 230); assert.ok(up >= 1); assert.equal(store.streak.n, 1); assert.match(x.card(), /Today’s challenges/); assert.ok(!/\{[ngr]\}|undefined|NaN/.test(x.card())); assert.equal(q.rankOf(0), 0); assert.equal(q.rankOf(5000), 4);
});
test('when the first model writes without end, its words are rescued, and when it says nothing the spare model answers', async () => {
  assert.equal(readReply('roaster', '{"say":"Ouch! That hurt.","feeling":"sad","ego":{"show":true,"hit":"   \n\n', '2026-12-29T09:00').say, 'Ouch! That hurt.'); assert.equal(readReply('roaster', '\n\n  {"say":', 'x'), null);
  const real = globalThis.fetch, seen = []; globalThis.fetch = async (url, init) => { const u = String(url); if (u.endsWith('/v1/chat/completions')) { seen.push('105b'); return new Response(JSON.stringify({ choices: [{ message: { content: '   ' } }] }), { status: 200 }); } if (u.endsWith('/v2/chat/completions') && /only, that fits this schema/.test(init.body)) { seen.push('spare'); return new Response(JSON.stringify({ choices: [{ message: { content: 'Sure: {"say":"I am back.","feeling":"happy"}' } }] }), { status: 200 }); } return real(url, init); };
  try { const [st, r] = await send('/api/agent', { do: 'talk', session: sid(), agent: 'guide', lang: 'en', past: [], text: 'Hello' }); assert.equal(st, 200); assert.equal(r.say, 'I am back.'); assert.deepEqual(seen, ['105b', 'spare']); } finally { globalThis.fetch = real; }
});
test('Tongue Twister: the server compares what Saaras heard with the line, and keeps nothing', async () => {
  for (const [l, list] of Object.entries(TWISTERS)) { assert.equal(list.length, 6, l); for (const s of list) assert.equal(closeness(s, s.replace(/[,.।?]/g, '')), 100); } assert.equal(closeness('Red lorry', ''), 0); assert.ok(closeness(TWISTERS.en[0], 'red lolly yellow lolly red lorry yellow lorry') > 80); assert.ok(closeness(TWISTERS.en[0], 'hello how are you') < 50);
  const keep = mock.transcript, audio = tone(2).toString('base64'); mock.transcript = 'Betty bought a bit of better butter'; try { const [st, r] = await send('/api/agent', { do: 'twist', session: sid(), lang: 'en', i: 1, audio }); assert.equal(st, 200); assert.equal(r.score, 100); assert.equal((await send('/api/agent', { do: 'twist', session: sid(), lang: 'ta', i: 1, audio }))[0], 400); assert.equal((await send('/api/agent', { do: 'twist', session: sid(), lang: 'en', i: 9, audio }))[0], 400); } finally { mock.transcript = keep; }
});
test('every ready-made quiz can be opened as it is, in each of its languages', async () => {
  for (const sets of Object.values(PARTY)) for (const [lang, list] of Object.entries(sets)) { const questions = list.filter(([k]) => k !== 'feel').map(([kind, text, ...rest]) => ({ kind, text, seconds: 20, ...(kind === 'guess' ? { answer: rest[0] } : { options: rest, answer: 0 }) })), [st, q] = await quiz(sid(), 'open', { lang, title: 'x', questions }); assert.equal(st, 200, `${lang} ${q?.error}`); }
});
test('research quiz: the agent is made once, every question keeps its page, an invented page is marked, and the conversation is deleted', async () => {
  const q = (text, url) => ({ text, options: ['Asia', 'Africa', 'Europe', 'Australia'], answer: 0, why: 'It is there.', source_title: 'Atlas', source_url: url }), host = sid();
  mock.managed = { turn: { structuredOutput: { questions: [q('Where is India?', 'https://www.example.org/india/'), q('Where is Nepal?', 'https://made-up.example/x'), q('Where is Oman?', 'javascript:alert(1)')] }, output: [{ parts: [{ type: 'dynamic-tool', toolName: 'web_search', output: { results: [{ url: 'https://example.org/india' }] } }, { type: 'text', text: '{}' }] }] } };
  try {
    calls.length = 0; const [st, r] = await quiz(host, 'research', { lang: 'te', about: 'Asia', who: 'teen' }); assert.equal(st, 200); assert.match(r.job, /^[a-f0-9]{16}$/);
    const made = calls.filter((c) => c.path.startsWith('managed')); assert.deepEqual(made.map((c) => c.path.slice(8)), ['POST /v2/agents', 'POST /v2/agents/ag1/versions', 'POST /v2/agents/ag1/deploy', 'POST /v1/conversations', 'POST /v1/responses']); assert.equal(made[0].headers.Authorization, 'Bearer test'); assert.equal(made[0].body.settings.builtin_tools.sandbox, false); assert.match(made[4].body.message.parts[0].text, /Telugu/);
    assert.equal((await quiz(sid(), 'research', { job: r.job }))[0], 410, 'another visitor cannot read it'); assert.deepEqual((await quiz(host, 'research', { job: r.job }))[1], { waiting: true });
    const [, done] = await quiz(host, 'research', { job: r.job }); assert.deepEqual(done.questions.map((x) => x.doubt), [false, true, true]); assert.equal(done.questions[2].source, undefined, 'only web addresses become links'); assert.equal(done.questions[0].options[done.questions[0].answer], 'Asia'); assert.ok(calls.some((c) => c.path === 'managed DELETE /v1/conversations/co1')); assert.equal((await quiz(host, 'research', { job: r.job }))[0], 410);
    calls.length = 0; mock.managed.status = 'failed'; const [, again] = await quiz(host, 'research', { lang: 'en', about: 'Asia' }); assert.ok(!calls.some((c) => c.path.endsWith('/v2/agents')), 'the agent is used again'); assert.equal((await quiz(host, 'research', { job: again.job }))[0], 422);
  } finally { mock.managed = null; }
});
test('fair play: no game layers voices, a skipped voice ends like a finished one, and every note stands on its own line', async () => {
  const { readdirSync } = await import('node:fs'), dir = new URL('../public/', import.meta.url), games = readdirSync(dir).filter((f) => /^game(s|-[a-z]+)\.js$/.test(f));
  for (const f of games) { const s = readFileSync(new URL(f, dir), 'utf8'); assert.doesNotMatch(s, /over: true/, f); for (const line of s.split('\n')) { const note = line.split(/(?<!:)\/\/ /)[1]; if (note) assert.doesNotMatch(note, /; [\w$.]+(\(|\.| = ).*;/, `${f}: a note switches off code: ${note.slice(0, 80)}`); } }
  const { Mixer } = await import('../public/audio.js'), m = new Mixer({ get: (k, d) => d, set() {} }); let ended = 0; m.on.add({ stop() { ended += 1; }, onend() { ended += 10; } }); m.skip(); assert.equal(ended, 11);
});
test('Save Midnight: a kind message wins trust, each person has a voice, and the ending is a story', async () => {
  const keep = mock.reply, talk = (more) => send('/api/agent', { do: 'talk', session: sid(), agent: 'story', lang: 'en', past: [], text: 'Thank you for driving all day, Raju', ...more }), told = () => calls.filter((c) => /chat\/completions/.test(c.path || c.url || '') && c.body?.messages).map((c) => c.body.messages[0].content).join('\n');
  try {
    mock.reply = { say: 'Hmm. Nobody said that today.', feeling: 'confused', trust: { show: true, hit: 'good' } }; calls.length = 0; let [st, r] = await talk({ worry: 0, won: 0 }); assert.equal(st, 200); assert.deepEqual(r.action, { kind: 'trust', rise: 32 }); assert.match(told(), /You are Raju/); assert.match(told(), /This is your first answer/); assert.match(told(), /do not trust the visitor yet/);
    calls.length = 0; [st, r] = await talk({ worry: 0, won: 32 }); assert.match(told(), /start your auto and bring the big wheel/);
    mock.reply = { say: 'No!', feeling: 'angry', trust: { show: true, hit: 'cruel' } }; [st, r] = await talk({ worry: 1, won: 20 }); assert.equal(r.action.rise, -15);
    mock.reply = { say: 'The clock struck twelve. Happy New Year!', feeling: 'happy', trust: { show: false, hit: 'okay' } }; calls.length = 0; [st, r] = await talk({ worry: 3 }); assert.equal(st, 200); assert.match(told(), /warm and cheerful storyteller/); assert.doesNotMatch(told(), /Stay in the story and in your character/);
  } finally { mock.reply = keep; }
  const { agentVoice, ROLES } = await import('../lib/agents.js'); for (const lang of Object.keys(UI)) { const v = [0, 1, 2, 3].map((n) => agentVoice('story', lang, '', n)); assert.ok(v.every(Boolean), lang); assert.notEqual(v[0], v[1], lang); for (const w of ['mnn', 'mnd', 'mnn', 'mnM', 'mnP', 'mnW', 'mnL', 'mnT', 'mnF', 'mnE']) assert.ok(UI[lang][w], `${lang} ${w}`); } assert.equal(ROLES.length, 4);
  const page = readFileSync(new URL('../public/game-midnight.js', import.meta.url), 'utf8'); assert.match(page, /midnight2d\.js/, 'there must be a version without 3D'); assert.match(page, /happy: 46, confused: 32/, 'a missing score must not cost the player a good message'); assert.ok(existsSync(new URL('../public/games/midnight.jpg', import.meta.url)));
});
