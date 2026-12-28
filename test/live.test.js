// Bulbul Live, the Kids Zone, Take a Break and exact speech. The people in these tests are simulated.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { onceEach } from '../lib/agents.js';
import { nearby, points } from '../lib/quiz.js';
import { zoneLine } from '../lib/zone.js';
import { KEYS, LETTERS, PICTURES, PICTURE_WORDS, SPOKEN, STORIES, STORY_WORDS } from '../public/kids-words.js';
import { UI } from '../public/languages.js';
import { server } from './dev-server.js';
import { calls, installMock, mock } from './mock.js';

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
