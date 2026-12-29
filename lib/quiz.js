// Bulbul Live. One person hosts a quiz on a big screen and everyone else answers on their own phone. The server keeps the right
// answers, the clock and the points. A phone gets the right answer only after the host has closed the question.
// Every phone reads the same public page of the quiz, so the hosting network answers most of them and the free database is asked
// about once a second, however many people are in. A quiz and its names are deleted after a day.
import { goodLang } from './agents.js';
import { newCode } from './arcade.js';
import { EMOTIONS, LINES, voiceFor } from './config.js';
import { Stop, dailyCap, limit, secretHash } from './http.js';
import { count } from './metrics.js';
import { lookResearch, startResearch } from './research.js';
import { checkQuiz, draftQuiz, guard, niceName, speakReply } from './sarvam.js';
import { many, one, toJson } from './store.js';
import { prepare } from './wav.js';

const DAY = 86400, WEEK = 604800, LEAD = 3500, GRACE = 1500, MOST_Q = 20, SECONDS = [10, 20, 30, 60];
export const KINDS = ['choice', 'feel', 'guess', 'poll', 'rate', 'cloud', 'open'], SCORED = ['choice', 'feel', 'guess'];
export const quizPeople = () => Number(process.env.QUIZ_PEOPLE ?? 50), quizzesPerDay = () => Number(process.env.DAILY_QUIZZES ?? 30), quizVoices = () => Number(process.env.DAILY_QUIZ_VOICES ?? 80), quizDrafts = () => Number(process.env.DAILY_QUIZ_DRAFTS ?? 40);
const tidy = (v, most) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hostOf = (code, session) => secretHash(`quizhost:${code}:${session}`), idOf = (code, session) => secretHash(`quizme:${code}:${session}`).slice(0, 10);
const voiceId = (lang, text) => secretHash(`quizvoice:${lang}:${text}`).slice(0, 16);
const answers = (code, i) => `quiz:${code}:a:${i}`, folk = (code) => `quiz:${code}:p`, liked = (code, i) => `quiz:${code}:n:${i}`, lineId = (code, i, id) => secretHash(`quizline:${code}:${i}:${id}`).slice(0, 8); // the id of an open answer says nothing about who wrote it
const number = (v) => { const n = typeof v === 'number' ? v : NaN; return Number.isFinite(n) && Math.abs(n) <= 1e12 ? Math.round(n * 100) / 100 : null; };
const put = (q) => many([['SET', `quiz:${q.code}`, JSON.stringify(q)], ['EXPIRE', `quiz:${q.code}`, DAY]]);
const codeOf = (v) => { const c = String(v || '').toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(c)) throw new Stop(400, 'A quiz code has six letters or numbers.'); return c; };
async function read(code) { const q = JSON.parse((await one('GET', `quiz:${code}`)) || 'null'); if (!q) throw new Stop(404, 'There is no open quiz with this code.'); return q; }
async function mine(code, session) { const q = await read(code); if (q.host !== hostOf(code, session)) throw new Stop(403, 'Only the host can do this.'); return q; }

/** One question, checked. A question that cannot be played is refused with its number, so the host can find it. */
function clean(raw, n) {
  const o = raw && typeof raw === 'object' ? raw : {}, bad = (why) => { throw new Stop(400, `Question ${n + 1}: ${why}`); }; if (!KINDS.includes(o.kind)) bad('choose what kind it is.');
  const q = { kind: o.kind, text: tidy(o.text, 200), seconds: SECONDS.includes(o.seconds) ? o.seconds : 20 };
  if (o.kind === 'feel') return { ...q, e: EMOTIONS.includes(o.e) ? o.e : null };
  if (!/[\p{L}\p{N}]/u.test(q.text)) bad('write the question.');
  if (o.kind === 'choice' || o.kind === 'poll') {
    const options = (Array.isArray(o.options) ? o.options : []).slice(0, 4).map((x) => tidy(x, 80)), full = options.filter(Boolean); if (full.length < 2) bad('write at least two answers.');
    if (new Set(full.map((x) => x.toLowerCase())).size < full.length) bad('two answers are the same.');
    q.options = full; if (o.kind === 'choice') { const right = options[o.answer]; if (!Number.isInteger(o.answer) || !right) bad('tick the right answer.'); q.answer = full.indexOf(right); q.why = tidy(o.why, 200); }
  }
  if (o.kind === 'guess') { q.answer = number(o.answer); if (q.answer === null) bad('write the right number.'); q.why = tidy(o.why, 200); }
  return q;
}
/** The AI voices for the listening questions: a different one each time, from the library that the games use. */
async function giveVoices(list, lang) {
  if (!list.some((q) => q.kind === 'feel')) return; const pools = await many(EMOTIONS.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`])), used = new Set(); let turn = EMOTIONS.map((e) => [Math.random(), e]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const q of list) {
    if (q.kind !== 'feel') continue; const e = q.e || turn[0]; turn = [...turn.filter((x) => x !== e), e]; const all = pools[EMOTIONS.indexOf(e)] || [], left = all.filter((id) => !used.has(id)); if (!all.length) throw new Stop(409, 'There are no AI voices in this language yet. Choose another language.');
    q.clip = pick(left.length ? left : all); used.add(q.clip); q.answer = EMOTIONS.indexOf(e); delete q.e;
  }
  const clips = await one('MGET', ...[...used].map((id) => `clip:${id}`)), said = Object.fromEntries(clips.filter(Boolean).map((c) => { const o = JSON.parse(c); return [o.id, LINES.find((l) => l.id === o.line)?.text || '']; })); for (const q of list) if (q.clip) q.words = said[q.clip] || '';
}

/** What everybody may see. The right answer and the counts are here only after the question is closed. */
function view(q, names, answered, votes) {
  const now = Date.now(), at = q.questions[q.i], shown = q.state === 'shown' || q.state === 'done', out = { code: q.code, title: q.title, lang: q.lang, state: q.state, i: q.i, n: q.questions.length, now, people: Object.keys(names).length, speed: q.speed, scored: q.questions.some((x) => SCORED.includes(x.kind)) };
  if (q.state === 'lobby') return { ...out, names: Object.entries(names).slice(-50) };
  if (q.state !== 'done') Object.assign(out, { startAt: q.startAt, endsAt: q.endsAt, answered, q: { kind: at.kind, text: at.text, options: at.options, seconds: at.seconds, clip: at.clip, words: at.words, say: at.say } });
  if (shown) Object.assign(out, { board: q.board || [], ...(q.state === 'shown' ? { shown: { answer: at.answer, why: at.why, ...q.tally, ...(q.tally?.lines ? { lines: q.tally.lines.map(([id, text]) => [id, text, Number(votes?.[id]) || 0]).sort((a, b) => b[2] - a[2]) } : {}) } } : {}) });
  return out;
}
/** What a page needs from the database. The votes are asked for only while open answers are on the screen. */
const state = (q) => [['HGETALL', folk(q.code)], ['HLEN', answers(q.code, Math.max(0, q.i))], ...(q.state === 'shown' && q.tally?.lines ? [['HGETALL', liked(q.code, q.i)]] : [])];
/** The public page of a quiz. It is the same for every phone. */
export async function quizPage(raw) {
  const code = codeOf(raw), q = await read(code), [names, answered, votes] = await many(state(q)); return view(q, toJson(names), answered, votes && toJson(votes));
}
const pageOf = async (q) => { const [names, n, votes] = await many(state(q)); return view(q, toJson(names), n, votes && toJson(votes)); };

/** Points for one answer. Right is 1,000. With the speed bonus, half of that depends on how quickly it came. */
export const points = (right, ms, seconds, speed) => (!right ? 0 : speed ? 500 + Math.round(500 * Math.max(0, 1 - ms / (seconds * 1000))) : 1000);
/** Points for a guessed number: 1,000 for the exact number, and fewer the further away it is. */
export const nearby = (guess, right) => Math.max(0, Math.round(1000 * (1 - Math.abs(guess - right) / Math.max(1, Math.abs(right)))));
/** The whole board, always counted again from the saved answers. The same answers give the same board, however often it is counted.
    Equal points: more right answers first, then less time in total, then the name. */
export function board(q, names, sheets) {
  const rows = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, { id, name, pts: 0, right: 0, ms: 0 }]));
  sheets.forEach((sheet, i) => { const at = q.questions[i]; if (!SCORED.includes(at.kind)) return; for (const [id, a] of Object.entries(sheet)) { const r = rows[id]; if (!r) continue; if (at.kind === 'guess') { r.pts += nearby(a.a, at.answer); r.ms += a.ms; if (a.a === at.answer) r.right++; continue; } if (a.a !== at.answer) continue; r.right++; r.ms += a.ms; r.pts += points(true, a.ms, at.seconds, q.speed); } });
  return Object.values(rows).sort((a, b) => b.pts - a.pts || b.right - a.right || a.ms - b.ms || a.name.localeCompare(b.name)).map((r) => [r.id, r.name, r.pts, r.right]);
}
const sheetsOf = async (q, upTo) => { const [names, ...sheets] = await many([['HGETALL', folk(q.code)], ...Array.from({ length: upTo + 1 }, (_, i) => ['HGETALL', answers(q.code, i)])]); return [toJson(names), sheets.map(toJson)]; };
function tally(at, sheet, names, hidden = [], code = '', i = 0) {
  if (at.kind === 'open') { const all = Object.entries(sheet).filter(([id]) => names[id]); return { lines: all.filter(([, a]) => a.ok).map(([id, a]) => [lineId(code, i, id), a.a]).filter(([id]) => !hidden.includes(id)).slice(0, 60), held: all.filter(([, a]) => !a.ok).length }; }
  if (at.kind === 'guess') return { near: Object.entries(sheet).filter(([id]) => names[id]).map(([id, a]) => [names[id], a.a]).sort((a, b) => Math.abs(a[1] - at.answer) - Math.abs(b[1] - at.answer)).slice(0, 5) };
  const list = Object.entries(sheet).filter(([id]) => names[id]).map(([, a]) => a);
  if (at.kind === 'cloud') { const words = {}; for (const a of list) if (a.ok) { const key = a.a.toLowerCase(), w = (words[key] ||= [a.a, 0]); w[1]++; } return { words: Object.entries(words).filter(([k]) => !hidden.includes(k)).map(([, w]) => w).sort((a, b) => b[1] - a[1]).slice(0, 40), held: list.filter((a) => !a.ok).length }; }
  const counts = Array(at.kind === 'feel' ? 5 : at.kind === 'rate' ? 5 : at.options.length).fill(0); for (const a of list) counts[a.a]++; return { counts };
}
async function close(q, hidden) { const [names, sheets] = await sheetsOf(q, q.i); q.state = 'shown'; q.tally = tally(q.questions[q.i], sheets[q.i], names, hidden, q.code, q.i); q.board = board(q, names, sheets); await put(q); return pageOf(q); }

async function open(body, req, session) {
  const { lang } = body, title = tidy(body.title, 60) || 'Bulbul Live', list = (Array.isArray(body.questions) ? body.questions : []).slice(0, MOST_Q + 1);
  if (!goodLang(lang)) throw new Stop(400, 'Choose a language.'); if (!list.length) throw new Stop(400, 'Add a question first.'); if (list.length > MOST_Q) throw new Stop(400, `A quiz can have up to ${MOST_Q} questions.`);
  const questions = list.map(clean); await limit(req, 'quizopen', 20); await giveVoices(questions, lang);
  const back = await dailyCap('quiz', quizzesPerDay(), 'Today’s free quizzes are used up. Come back tomorrow. The games are still open.'); let code = newCode(6);
  // The words go on a big screen in front of other people, so Prism reads them once. If Prism cannot be reached, the quiz still opens: the host wrote it.
  const all = [title, ...questions.flatMap((q) => [q.text, ...(q.options || [])])].filter(Boolean).join(' | ').slice(0, 1800); const notice = await guard(all, 'A quiz that a teacher, trainer or friend shows to a group. Quiz questions about history, health, science, law or safety are ok.', '').catch((e) => { console.error(e.message); return 'ok'; });
  if (notice === 'unsafe') { await back(); throw new Stop(422, 'We cannot open this quiz. Please change the questions.'); }
  if (await one('GET', `quiz:${code}`)) code = newCode(6); const q = { code, host: hostOf(code, session), title, lang, speed: body.speed !== false, voice: body.voice === true, state: 'lobby', i: -1, questions, made: new Date().toISOString() }; await put(q); await many(count('quiz')); return { ...(await pageOf(q)), quiz: secretsOf(q) };
}
const secretsOf = (q) => ({ title: q.title, lang: q.lang, speed: q.speed, voice: q.voice, questions: q.questions });

/** Bulbul reads one question. It is made once and every phone plays the same file. The same words in another quiz use it again. */
async function voice(q, i, req) {
  const at = q.questions[i]; if (!at?.text || at.kind === 'feel') return { ready: false }; const id = voiceId(q.lang, at.text); if (await one('GET', `qv:${id}`)) return { ready: true };
  if (await one('GET', 'agents:off')) return { ready: false }; await limit(req, 'quizvoice', 120); const back = await dailyCap('quizvoice', quizVoices(), 'Today’s free question voices are used up. The quiz works without them.');
  try { const { wav } = prepare(await speakReply({ say: at.text, feeling: 'happy', lang: q.lang, speaker: voiceFor(q.lang) }, {})); await many([['SET', `audio:${id}`, wav.toString('base64')], ['EXPIRE', `audio:${id}`, WEEK], ['SET', `qv:${id}`, '1'], ['EXPIRE', `qv:${id}`, WEEK - 3600]]); return { ready: true }; } catch (e) { await back(); throw e; }
}

/** Who will play. It changes the words, the difficulty and the examples. */
export const WHO = { kids6: 'children of 6 to 8 years: very short questions, simple words, things from home, school, animals and nature. Nothing frightening', kids9: 'children of 9 to 12 years: school-level questions with everyday Indian examples. Nothing frightening', teen: 'teenagers of 13 to 17 years: respectful, clear questions at school level that make them think', adult: 'adults: general and interesting', team: 'a team at work, for a training or a workshop: practical, situation-based questions, professional and friendly. Never ask about a real employee, pay or performance' };
/** What the host asked for, cleaned. */
function wish(body) {
  const { lang } = body, about = String(body.about ?? '').replace(/[<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, 4000), n = [3, 5, 8].includes(body.n) ? body.n : 5, who = WHO[Object.hasOwn(WHO, body.who || '') ? body.who : 'adult']; if (!goodLang(lang)) throw new Stop(400, 'Choose a language.'); if (about.length < 3 || !/\p{L}/u.test(about)) throw new Stop(400, 'Type a topic first.');
  return { lang, about, n, who };
}
/** Turns what a model wrote into questions for the editor. Broken and repeated ones are left out. */
function polish(raw, n) {
  const list = raw.map((q) => ({ kind: 'choice', text: tidy(q.text, 200), options: (q.options || []).map((o) => tidy(o, 80)), answer: q.answer, why: tidy(q.why, 200), seconds: 20, ...(q.source ? { source: q.source } : {}) })).filter((q, i, all) => { try { clean(q, i); } catch { return false; } return all.findIndex((x) => x.text === q.text) === i; }).slice(0, n);
  if (!list.length) throw new Stop(502, 'The AI could not write good questions about this. Try a clearer topic.');
  // A writer often puts the right answer first. Here every place is as likely as the others.
  for (const q of list) { const right = q.options[q.answer]; q.options = q.options.map((o) => [Math.random(), o]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); q.answer = q.options.indexOf(right); }
  return list;
}
const SUBJECT = 'Writes quiz questions about a topic or from notes, for a class or a team. History, health, science, law and safety are ok.';
/** A Managed Agent reads the web first. A question whose page it never saw gets the same "please check" note as a doubtful one. */
async function research(body, req, session) {
  if (body.job) {
    const r = await lookResearch(body.job, session); if (!r) return { waiting: true }; if (r.gone) throw new Stop(410, 'This search is over. Start it again.'); if (r.failed) throw new Stop(422, 'The search did not finish. Try again, or use the normal draft.');
    const list = polish(r.list, 8), notice = await guard(list.flatMap((q) => [q.text, ...q.options]).join(' | ').slice(0, 1800), SUBJECT, ''); if (notice === 'unsafe') throw new Stop(422, 'We cannot write a quiz about this. Try another topic.');
    return { questions: list.map((q) => ({ ...q, doubt: !q.source?.found })), pages: r.pages };
  }
  const { lang, about, n, who } = wish(body), topic = about.slice(0, 200); await limit(req, 'quizresearch', 6); if (await one('GET', 'agents:off')) throw new Stop(503, 'The AI is resting for now. You can still write the questions yourself.');
  const back = await dailyCap('quizresearch', Number(process.env.DAILY_RESEARCH) || 25, 'Today’s free web searches are used up. The normal draft still works.');
  try { if ((await guard(topic, SUBJECT + ' Finding out things about a private person is not ok.', '')) === 'unsafe') throw new Stop(422, 'We cannot write a quiz about this. Try another topic.'); return { job: await startResearch({ about: topic, lang, n, who, owner: session }) }; } catch (e) { await back(); throw e; }
}

/** Sarvam 105B writes a draft from a topic or from notes, and a second model from Token Factory checks the marked answers. The host reads it before anyone else does. */
async function draft(body, req) {
  const { lang, about, n, who } = wish(body);
  await limit(req, 'quizdraft', 12); if (await one('GET', 'agents:off')) throw new Stop(503, 'The AI is resting for now. You can still write the questions yourself.');
  const back = await dailyCap('quizdraft', quizDrafts(), 'The AI has written today’s free quizzes. You can still write the questions yourself.');
  try {
    if ((await guard(about.slice(0, 900), SUBJECT, '')) === 'unsafe') throw new Stop(422, 'We cannot write a quiz about this. Try another topic.');
    const list = polish(await draftQuiz({ about, notes: about.length > 160, lang, n, who }), n);
    const doubts = await checkQuiz(list, about).catch((e) => { console.error(e.message); return null; }); return { questions: list.map((q, i) => ({ ...q, doubt: doubts ? doubts.includes(i) : true })), checked: Boolean(doubts) };
  } catch (e) { await back(); throw e; }
}

/** The host's table after the quiz: for every question, how many answered, how many were right, and the most common wrong answer. */
async function report(q) {
  const [names, sheets] = await sheetsOf(q, Math.max(0, q.i)), votes = (await many(sheets.map((_, i) => ['HGETALL', liked(q.code, i)]))).map(toJson); return { title: q.title, made: q.made, people: Object.keys(names).length, board: board(q, names, sheets), questions: sheets.map((sheet, i) => { const at = q.questions[i], list = Object.entries(sheet).filter(([id]) => names[id]).map(([, a]) => a), right = SCORED.includes(at.kind) ? list.filter((a) => a.a === at.answer).length : null, t = tally(at, sheet, names, [], q.code, i); if (t.lines) t.lines = t.lines.map(([id, text]) => [text, Number(votes[i][id]) || 0]).sort((a, b) => b[1] - a[1]); const wrong = right === null || !t.counts ? null : t.counts.map((n, k) => [k === at.answer ? 0 : n, k]).sort((a, b) => b[0] - a[0])[0];
    return { kind: at.kind, text: at.text, options: at.options, answer: at.answer, answered: list.length, right, ms: list.length ? Math.round(list.reduce((s, a) => s + a.ms, 0) / list.length) : null, wrong: wrong?.[0] ? wrong[1] : null, ...t }; }) };
}

export async function quiz(req, session) {
  const body = req.body.quiz || {}, what = body.do; if (what === 'open') return open(body, req, session); if (what === 'draft') return draft(body, req); if (what === 'research') return research(body, req, session); const code = codeOf(body.code);
  if (what === 'join') {
    await limit(req, 'quizjoin', 1500); const q = await read(code).catch(async (e) => { await limit(req, 'quizmiss', 60); throw e; }), id = idOf(code, session), [names, outs] = await many([['HGETALL', folk(code)], ['SMEMBERS', `quiz:${code}:out`]]), all = toJson(names); if ((outs || []).includes(id)) throw new Stop(403, 'The host has removed you from this quiz.');
    if (all[id]) return { ...(await pageOf(q)), id, name: all[id], done: JSON.parse((q.i >= 0 && (await one('HGET', answers(code, q.i), id))) || 'null')?.a ?? null };
    if (q.state === 'done') throw new Stop(410, 'This quiz is over.'); if (Object.keys(all).length >= quizPeople()) throw new Stop(409, `This quiz is full. It holds ${quizPeople()} people.`);
    // Names appear on the big screen. Anything doubtful becomes a number.
    const guest = `#${Object.keys(all).length + 1}`; let name = tidy(body.name, 40).replace(/[^\p{L}\p{M}\p{N} .\u200c\u200d-]/gu, '').trim().slice(0, 16); if ((name.match(/\p{N}/gu) || []).length > 4) name = ''; if (name && !(await niceName(name).catch((e) => { console.error(e.message); return false; }))) name = ''; name ||= guest;
    if (Object.values(all).includes(name)) name = `${name} ${guest}`; await many([['HSETNX', folk(code), id, JSON.stringify(name)], ['EXPIRE', folk(code), DAY], ...count('quizjoin')]); return { ...(await pageOf(q)), id, name, done: null };
  }
  if (what === 'answer') {
    const now = Date.now(), id = idOf(code, session), [raw, name] = await many([['GET', `quiz:${code}`], ['HGET', folk(code), id]]), q = JSON.parse(raw || 'null'); if (!q) throw new Stop(404, 'There is no open quiz with this code.'); if (!name) throw new Stop(403, 'Join the quiz first.');
    const at = q.questions[q.i]; if (q.state !== 'open' || body.i !== q.i || now > q.endsAt + GRACE) throw new Stop(409, 'Time is up.'); if (now < q.startAt - 600) throw new Stop(425, 'Not yet.');
    let a = body.a, ok = true; if (at.kind === 'guess') { a = number(a); if (a === null) throw new Stop(400, 'Type a number.'); } else if (at.kind === 'open') { a = tidy(a, 140); if (!/[\p{L}\p{N}]/u.test(a)) throw new Stop(400, 'Type something first.'); ok = await guard(a, 'Shows a short answer or question from the audience on a big screen, in a class or at work. Opinions, criticism and questions are ok.', '').then((n) => !['unsafe', 'selfharm', 'emergency'].includes(n), (e) => { console.error(e.message); return false; }); } else if (at.kind === 'cloud') { a = tidy(a, 30).split(' ').slice(0, 3).join(' '); if (!/[\p{L}\p{N}]/u.test(a)) throw new Stop(400, 'Type a word first.'); ok = await niceName(a).catch((e) => { console.error(e.message); return false; }); } else { const most = at.kind === 'choice' || at.kind === 'poll' ? at.options.length : 5; if (!Number.isInteger(a) || a < 0 || a >= most) throw new Stop(400, 'Pick an answer.'); }
    // The first answer counts. The second tap, or the same request sent twice, changes nothing.
    const key = answers(code, q.i), ms = Math.min(at.seconds * 1000, Math.max(0, now - q.startAt)), [fresh] = await many([['HSETNX', key, id, JSON.stringify({ a, ms, ...(['cloud', 'open'].includes(at.kind) ? { ok } : {}) })], ['EXPIRE', key, DAY]]); return { ok: true, counted: Boolean(fresh), now: Date.now() };
  }
  if (what === 'like') {
    // One vote from each person for each open answer.
    const id = idOf(code, session), line = String(body.id || ''), [raw, name] = await many([['GET', `quiz:${code}`], ['HGET', folk(code), id]]), q = JSON.parse(raw || 'null'); if (!q || !name) throw new Stop(403, 'Join the quiz first.'); if (q.state !== 'shown' || body.i !== q.i || !q.tally?.lines?.some(([l]) => l === line)) throw new Stop(409, 'Voting is closed.');
    const key = `quiz:${code}:l:${q.i}`, [fresh] = await many([['HSETNX', key, `${id}:${line}`, '1'], ['EXPIRE', key, DAY]]); if (fresh) await many([['HINCRBY', liked(code, q.i), line, 1], ['EXPIRE', liked(code, q.i), DAY]]); return { ok: true, counted: Boolean(fresh), now: Date.now() };
  }
  const q = await mine(code, session);
  if (what === 'host') return { ...(await pageOf(q)), quiz: secretsOf(q) };
  if (what === 'voice') return voice(q, Number(body.i), req);
  if (what === 'next') {
    // `from` is the question the host was looking at. A second tap on the same button then does nothing.
    if (body.from !== q.i || q.state === 'open' || q.state === 'done') return pageOf(q);
    if (q.i + 1 >= q.questions.length) { const [names, sheets] = await sheetsOf(q, q.i); q.state = 'done'; q.board = board(q, names, sheets); await put(q); await many(count('quizend')); return pageOf(q); }
    const at = q.questions[++q.i], now = Date.now(); if (q.voice && at.text && at.kind !== 'feel' && (await one('GET', `qv:${voiceId(q.lang, at.text)}`))) at.say = voiceId(q.lang, at.text);
    Object.assign(q, { state: 'open', startAt: now + LEAD, endsAt: now + LEAD + at.seconds * 1000, tally: null }); await put(q); return pageOf(q);
  }
  if (what === 'show') return q.state === 'open' && body.i === q.i ? close(q) : pageOf(q);
  if (what === 'hide') { if (q.state !== 'shown' || !['cloud', 'open'].includes(q.questions[q.i].kind)) return pageOf(q); q.hidden = [...(q.hidden || []), tidy(body.word, 40).toLowerCase()].slice(-60); return close(q, q.hidden); }
  if (what === 'kick') { const id = String(body.id || ''); if (!/^[a-f0-9]{10}$/.test(id)) throw new Stop(400, 'Unknown person.'); await many([['HDEL', folk(code), id], ['SADD', `quiz:${code}:out`, id], ['EXPIRE', `quiz:${code}:out`, DAY]]); return pageOf(q); }
  if (what === 'report') return report(q);
  throw new Stop(400, 'Unknown request');
}
