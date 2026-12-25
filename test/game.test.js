import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test, { after, before } from 'node:test';
import { server } from './dev-server.js';
import { calls, installMock, mock, tone } from './mock.js';
import { factsFrom, onlyKnownNumbers, range, verdict, weakest } from '../lib/game.js';
import { ABOUT, FEELINGS, LANGUAGES, UI } from '../public/languages.js';
import { explain } from '../api/admin.js';
import { EMOTIONS, LANGS, LINES } from '../lib/config.js';
import { prepare, readWav } from '../lib/wav.js';

let base;
const sid = () => randomBytes(16).toString('hex');
const send = async (path, body, headers = {}) => { const r = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) } : {}); return [r.status, await r.json()]; };
const admin = (body) => send('/api/admin', body, { 'x-admin-code': 'test-admin-code' });
const act = (over = {}) => send('/api/perform', { session: sid(), lineId: 'en-who', emotion: 'sad', audio: tone().toString('base64'), adult: true, consent: true, ...over });
before(async () => { installMock(); await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
after(() => server.close());

test('every line is complete and every language has the same number of base lines', () => {
  assert.equal(new Set(LINES.map((l) => l.id)).size, LINES.length);
  for (const l of LINES) assert.ok(LANGS[l.lang] && l.text);
  for (const l of Object.keys(LANGS).filter((x) => LANGS[x].stt === 'transcribe')) assert.equal(LINES.filter((x) => x.lang === l).length, 4);
});
test('the page and the server know the same languages and feelings', () => {
  assert.deepEqual(Object.keys(LANGUAGES), Object.keys(LANGS)); assert.deepEqual(FEELINGS, EMOTIONS);
  for (const [k, v] of Object.entries(LANGUAGES)) if (k !== 'en') assert.equal(new Set(v.feelings).size, 5, k);
  const block = { te: /[\u0C00-\u0C7F]/, hi: /[\u0900-\u097F]/, ta: /[\u0B80-\u0BFF]/, kn: /[\u0C80-\u0CFF]/, ml: /[\u0D00-\u0D7F]/, bn: /[\u0980-\u09FF]/, mr: /[\u0900-\u097F]/, gu: /[\u0A80-\u0AFF]/, pa: /[\u0A00-\u0A7F]/, od: /[\u0B00-\u0B7F]/ };
  for (const [k, re] of Object.entries(block)) for (const text of [...LINES.filter((l) => l.lang === k).map((l) => l.text), ...LANGUAGES[k].feelings]) assert.ok([...text].every((c) => re.test(c) || /[\s,.?।\u200c\u200d]/.test(c)), `${k}: ${text}`);
});
test('Sarvam Translate writes the long page and reads each line back in English', async () => {
  await admin({ action: 'words', lang: 'ta' });
  assert.match((await send('/api/words?lang=ta'))[1].a1, /^\[ta-IN\]/);
  assert.match((await admin({ action: 'check', lineId: 'ta-who' }))[1].english, /^\[en-IN\]/);
});
test('only languages with a voice for every feeling are offered', async () => {
  for (const emotion of EMOTIONS) await admin({ action: 'voice', lineId: 'gu-who', emotion });
  await admin({ action: 'voice', lineId: 'pa-who', emotion: 'sad' });
  const { ready } = (await send('/api/ready'))[1]; assert.ok(ready.includes('gu')); assert.ok(!ready.includes('pa'));
});
test('every language has every instruction, in its own script', () => {
  const block = { te: /[\u0C00-\u0C7F]/, hi: /[\u0900-\u097F]/, ta: /[\u0B80-\u0BFF]/, kn: /[\u0C80-\u0CFF]/, ml: /[\u0D00-\u0D7F]/, bn: /[\u0980-\u09FF]/, mr: /[\u0900-\u097F]/, gu: /[\u0A80-\u0AFF]/, pa: /[\u0A00-\u0A7F]/, od: /[\u0B00-\u0B7F]/ };
  for (const [k, v] of Object.entries(LANGUAGES)) assert.ok(UI[v.ui || k], k);
  for (const [k, re] of Object.entries(block)) {
    assert.deepEqual(Object.keys(UI[k]).sort(), Object.keys(UI.en).sort(), k);
    for (const [key, text] of Object.entries(UI[k])) { if (key === 'ai') continue; assert.match(text, re, `${k} ${key}`); assert.ok([...text.replace(/AI|Sarvam/g, '')].every((c) => re.test(c) || /[\s\d,.?!/…’\-\u0964\u200c\u200d]/.test(c)), `${k} ${key}: ${text}`); }
  }
  assert.equal(Object.keys(ABOUT).length, 5);
});
test('the home page example is one AI line in five feelings, and is not used in the game while others are left', async () => {
  assert.equal((await send('/api/sample?lang=mr'))[1].line, null);
  for (const lineId of ['mr-who', 'mr-photo']) for (const emotion of EMOTIONS) await admin({ action: 'voice', lineId, emotion });
  const [, s] = await send('/api/sample?lang=mr'); assert.deepEqual(Object.keys(s.clips), EMOTIONS); assert.match(s.line.roman, /sangitla/);
  const heard = Object.values(s.clips).join(','), me = sid();
  for (let i = 0; i < 5; i++) { const [, r] = await send(`/api/round?lang=mr&session=${me}&heard=${heard}`); assert.ok(!heard.includes(r.id)); await send('/api/vote', { id: r.id, session: me, guess: 'sad', saysHuman: false }); }
  assert.ok(heard.includes((await send(`/api/round?lang=mr&session=${me}&heard=${heard}`))[1].id));
});
test('setup needs the admin code', async () => {
  assert.equal((await send('/api/admin', { action: 'status' }))[0], 401);
  assert.equal((await admin({ action: 'status' }))[0], 200);
});
test('Prism check marks a line that gives the emotion away', async () => {
  assert.equal((await admin({ action: 'check', lineId: 'en-who' }))[1].neutral, true);
  const keep = mock.probabilities; mock.probabilities = { angry: 0.9, unclear: 0.1 };
  assert.equal((await admin({ action: 'check', lineId: 'en-came' }))[1].neutral, false); mock.probabilities = keep;
});
test('a line that gives the feeling away is never played or handed out, even if it has voices', async () => {
  for (const emotion of EMOTIONS) await admin({ action: 'voice', lineId: 'hl-boss', emotion });
  const [, ok] = await admin({ action: 'voice', lineId: 'hl-phone', emotion: 'sad' });
  const keep = mock.probabilities; mock.probabilities = { happy: 0.9, unclear: 0.1 }; await admin({ action: 'check', lineId: 'hl-boss' }); mock.probabilities = keep;
  const s = sid(); assert.equal((await send(`/api/round?lang=hinglish&session=${s}`))[1].id, ok.id);
  await send('/api/vote', { id: ok.id, session: s, guess: 'sad', saysHuman: false }); assert.equal((await send(`/api/round?lang=hinglish&session=${s}`))[1].done, true);
  for (let i = 0; i < 20; i++) assert.notEqual((await send('/api/line?lang=hinglish'))[1].id, 'hl-boss');
});
test('Bulbul gets the emotion tag, and making a clip again replaces the old one', async () => {
  const a = (await admin({ action: 'voice', lineId: 'en-who', emotion: 'sad' }))[1].id;
  assert.equal(calls.at(-1).body.text, '<sad> Who told you this?');
  const b = (await admin({ action: 'voice', lineId: 'en-who', emotion: 'sad' }))[1].id;
  assert.notEqual(a, b);
  assert.equal((await fetch(`${base}/api/audio?id=${a}`)).status, 404);
  assert.equal((await fetch(`${base}/api/audio?id=${b}`)).headers.get('content-type'), 'audio/wav');
});
test('a recording needs age, consent, sound and the right words', async () => {
  mock.transcript = 'Who told you this?';
  assert.equal((await act({ adult: false }))[0], 400);
  assert.equal((await act({ consent: undefined }))[0], 400);
  assert.equal((await act({ audio: tone(1, 200, 0.001).toString('base64') }))[0], 422);
  assert.equal((await act({ audio: 'AAAA' }))[0], 422);
  mock.transcript = 'Buy my product'; mock.noul = 0.02;
  assert.equal((await act())[0], 422);
  mock.transcript = 'Who told you this?'; mock.noul = 0.95;
  assert.equal((await act())[0], 200);
});
test('a full round hides the answer, counts one vote per player, and allows deleting', async () => {
  const [, mine] = await act();
  const s = sid();
  const [, round] = await send(`/api/round?lang=en&session=${s}&clip=${mine.id}`);
  assert.deepEqual(Object.keys(round).sort(), ['id', 'lang', 'roman', 'text']);
  assert.equal(round.id, mine.id);
  const [, v] = await send('/api/vote', { id: mine.id, session: s, guess: 'sad', saysHuman: true });
  assert.equal(v.source, 'human'); assert.equal(v.emotion, 'sad'); assert.equal(v.crowd.total, 1); assert.ok(v.other);
  assert.equal((await send('/api/vote', { id: mine.id, session: s, guess: 'happy', saysHuman: true }))[1].crowd.total, 1);
  assert.equal((await send('/api/delete', { id: mine.id, deleteCode: 'wrong' }))[0], 403);
  assert.equal((await send('/api/delete', { id: mine.id, deleteCode: mine.deleteCode }))[0], 200);
  assert.equal((await fetch(`${base}/api/audio?id=${mine.id}`)).status, 404);
});
test('players never get their own clip or the same clip twice', async () => {
  const s = sid(); const [, mine] = await act({ session: s }); const met = new Set();
  for (;;) {
    const [, r] = await send(`/api/round?lang=en&session=${s}`);
    if (r.done) break;
    assert.notEqual(r.id, mine.id); assert.ok(!met.has(r.id)); met.add(r.id);
    await send('/api/vote', { id: r.id, session: s, guess: 'sad', saysHuman: false });
  }
  assert.ok(met.size >= 1);
});
test('the map stays quiet until there are enough guesses', async () => {
  const before = (await send('/api/stats'))[1];
  assert.equal(before.langs.te.human.share, null); assert.equal(before.verdict, 'open');
  const { id } = (await admin({ action: 'voice', lineId: 'te-who', emotion: 'angry' }))[1];
  for (let i = 0; i < 10; i++) await send('/api/vote', { id, session: sid(), guess: i < 7 ? 'angry' : 'confused', saysHuman: i < 4 });
  const te = (await send('/api/stats'))[1].langs.te.bulbul;
  assert.equal(te.share, 0.7); assert.equal(te.thoughtHuman, 0.4); assert.equal(te.cells[EMOTIONS.indexOf('angry')].guesses.confused, 3);
});
test('a rematch keeps the first voice, changes the delivery and is scored on its own', async () => {
  const [, s] = await send('/api/stats'); assert.deepEqual(weakest(s), []);
  const [, a] = await admin({ action: 'voice', lineId: 'kn-who', emotion: 'fear' }), [, b] = await admin({ action: 'voice', lineId: 'kn-who', emotion: 'fear', take: 2 });
  assert.equal(calls.at(-1).body.speaker, 'shubh_enhi_companion'); assert.equal(calls.at(-1).body.temperature, undefined);
  await admin({ action: 'voice', lineId: 'kn-who', emotion: 'fear', take: 1 }); assert.equal(calls.at(-1).body.pace, 1.15);
  for (let i = 0; i < 10; i++) { await send('/api/vote', { id: a.id, session: sid(), guess: i < 3 ? 'fear' : 'sad', saysHuman: false }); await send('/api/vote', { id: b.id, session: sid(), guess: i < 8 ? 'fear' : 'sad', saysHuman: false }); }
  const [, after] = await send('/api/stats'); const r = after.rematches.find((x) => x.lang === 'kn');
  assert.deepEqual(r.takes.map((x) => x.share), [0.3, 0.8]);
});
test('open data has no player ids', async () => {
  const text = await (await fetch(base + '/api/data')).text(); assert.match(text, /^clip,line,lang,src,take,emotion,guess,saysHuman,at\n/); assert.doesNotMatch(text, /[a-f0-9]{32}/);
});
test('the report is refused early, and thrown away if it invents a number', async () => {
  assert.equal(onlyKnownNumbers('Bulbul reached 71 percent.', { a: 70 }), false); assert.equal(onlyKnownNumbers('Sarvam 105B saw 70 percent.', { a: 70 }), true);
  assert.equal((await admin({ action: 'report' }))[0], 400);
  const [, c] = await admin({ action: 'voice', lineId: 'bn-who', emotion: 'angry' }); for (let i = 0; i < 40; i++) await send('/api/vote', { id: c.id, session: sid(), guess: i < 30 ? 'angry' : 'fear', saysHuman: true });
  const s = (await send('/api/stats'))[1]; assert.ok(factsFrom(s).total_guesses >= 50);
  mock.report = 'It scored 99999 percent.'; assert.equal((await admin({ action: 'report' }))[0], 502);
  mock.report = 'Anger was felt well above luck.'; assert.equal((await admin({ action: 'report' }))[0], 200);
  assert.equal((await send('/api/stats'))[1].report.text, mock.report);
});
test('the narrator speaks only the fixed lines and is saved', async () => {
  const before = calls.length; const [, a] = await admin({ action: 'narrate', part: 0 }); assert.match(a.text, /Only people can/); assert.ok(a.audio);
  await admin({ action: 'narrate', part: 0 }); assert.equal(calls.length, before + 1);
  assert.equal((await admin({ action: 'narrate', part: 99 }))[0], 400);
});
test('practice guesses can be cleared only on purpose, and voices stay', async () => {
  assert.equal((await admin({ action: 'reset' }))[0], 400);
  const n = (await admin({ action: 'status' }))[1].clips.length;
  assert.equal((await admin({ action: 'reset', confirm: 'RESET' }))[0], 200);
  const s = (await send('/api/stats'))[1]; assert.equal(s.guesses, 0); assert.equal(s.report, null);
  assert.equal((await admin({ action: 'status' }))[1].clips.length, n);
});
test('setup errors tell the owner what to do', () => {
  assert.match(explain({ sarvam: 404, path: '/text-to-speech', message: 'x' }), /TTS_MODEL/); assert.match(explain({ sarvam: 422, path: '/text-to-speech', message: 'x' }), /not switched on/); assert.match(explain({ sarvam: 402, message: 'x' }), /credits/); assert.match(explain({ setup: true, message: 'TTS_MODEL is not set' }), /redeploy/);
});
test('no winner is named when the ranges overlap', () => {
  const s = (r, n) => ({ share: r / n, range: range(r, n) });
  assert.equal(verdict({ human: s(7, 10), bulbul: s(5, 10) }), 'close');
  assert.equal(verdict({ human: s(170, 200), bulbul: s(90, 200) }), 'human');
});
test('human and Bulbul clips leave in the same format', () => {
  const { wav } = prepare(tone(1, 200, 0.1)); const { rate, samples } = readWav(wav);
  assert.equal(rate, 16000); assert.ok(Math.abs(Math.max(...samples) - 0.89) < 0.01);
});
