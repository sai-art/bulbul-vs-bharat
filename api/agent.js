// The Agent Factory, live calls and the Feeling Coach. "call" opens a live call, "mood" counts the guess after it, "team" splits a task between agents. "coach" says a line three ways, "choose" counts the blind pick, "page" reads a photo of a page, "talk" writes a reply, "voice" says it, "rate" counts whether the voice suits the job, and "say" reads a typed line aloud with its feeling, in the language you pick.
// What visitors say is not stored. A reply is kept for half an hour so that it can be voiced and rated.
import { randomBytes } from 'node:crypto';
import { AGENTS, CHECKED, FIT, NAMES, STYLES, agentVoice, cut, goodLang, pageText, perDay, readReply } from '../lib/agents.js';
import { coach, choose } from '../lib/coach.js';
import { EMOTIONS, voiceFor } from '../lib/config.js';
import { CALLABLE, callsPerDay, guessMood, ticket } from '../lib/live.js';
import { Stop, dailyCap, handler, limit, sessionOf } from '../lib/http.js';
import { carry, converse, dictate, feelingOf, guard, hear, readPage, secondCheck, speakReply } from '../lib/sarvam.js';
import { count } from '../lib/metrics.js';
import { twist } from '../lib/twist.js';
import { many, one } from '../lib/store.js';
import { learned, settings } from '../lib/teach.js';
import { split } from '../lib/team.js';
import { prepare } from '../lib/wav.js';

const FULL = 'The agents have used up today’s free talks. Come back tomorrow. The listening game is still open.';

/** Agents speak each feeling the way people taught in Teach the Bulbul, once there is a winner. If that cannot be read, they ask for the feeling as before. */
const how = ({ lang, feeling }) => learned(lang, feeling).then((kind) => kind && settings(lang, feeling, kind)).catch((e) => { console.error(e.message); return null; });

/** The visitor's own date and time, or India's if the phone did not send it. */
const nowOf = (req) => (/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(req.body.now || '') && !Number.isNaN(Date.parse(req.body.now + 'Z')) ? req.body.now : new Date(Date.now() + 198e5).toISOString().slice(0, 16));

async function talk(req) {
  const { agent, lang, own = {}, past = [], audio } = req.body;
  if (!Object.hasOwn(AGENTS, agent || '') || !goodLang(lang)) throw new Stop(400, 'Choose an agent and a language.');
  const mine = agent === 'own' ? { name: cut(own?.name, 30), job: cut(own?.job, 160) } : null;
  if (mine && (!mine.name || mine.job.length < 5)) throw new Stop(400, 'Give your agent a name and a job.');
  if (audio !== undefined && (typeof audio !== 'string' || audio.length > 700000)) throw new Stop(413, 'That was too long. Speak for up to 12 seconds.');
  await limit(req, 'agent', 60);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The agents are resting for now. The listening game is still open.');
  await dailyCap('agent', perDay(), FULL);

  let message = cut(req.body.text, 300);
  if (audio) {
    let clip;
    try { clip = prepare(Buffer.from(audio, 'base64')); } catch { throw new Stop(422, 'We could not hear anything. Move closer to the mic and try again.'); }
    if (clip.seconds > 13) throw new Stop(422, 'That was too long. Speak for up to 12 seconds.');
    message = cut(await dictate(clip.wav, lang).catch((e) => { console.error(e.message); return hear(clip.wav, lang); }), 300);
    if (!message) throw new Stop(422, 'We could not hear any words. Try again.');
  }
  if (!message) throw new Stop(400, 'Say or type something first.');
  const page = pageText(req.body.page);
  const before = (Array.isArray(past) ? past : []).slice(-6).map((m) => ({ me: m?.me === true, text: cut(m?.text, 320) })).filter((m) => m.text);
  const now = nowOf(req);

  // Prism goes first. A message that needs care gets a fixed, checked notice and never reaches the writer.
  const notice = await guard(message, mine ? `${mine.name}: ${mine.job}` : AGENTS[agent].job, before.at(-1)?.text || '', page);
  if (notice !== 'ok') return { heard: message, notice };
  const ask = { agent, lang, own: mine, now, past: before, message, page, team: req.body.team === true, worry: Number.isInteger(req.body.worry) ? req.body.worry : undefined, won: Number.isInteger(req.body.won) ? Math.max(0, Math.min(100, req.body.won)) : 0 };
  const last = before.findLast((m) => !m.me)?.text || ''; const once = async (spare) => { try { const raw = await converse(ask, spare), r = readReply(agent, raw, now, last); if (!r) console.warn(`${spare ? 'The spare model' : 'Sarvam 105B'} gave no usable reply: ${raw.length} letters, ${raw.slice(0, 160)}`); return r; } catch (e) { console.warn(e.message); return null; } };
  let reply = (await once(false)) || (await once(true)) || (await once(false)), checked = false;
  if (!reply) throw new Stop(503, 'Bulbul is very busy right now. Send it once more.');
  if (CHECKED.includes(agent)) {
    const check = (r) => secondCheck({ message, page, reply: r, job: mine ? mine.job : agent }).catch((e) => { console.error(e.message); return null; });
    const first = await check(reply); checked = first?.ok === true;
    if (first?.ok === false) {
      // One corrected try. If the checker still objects, the extra (such as a quiz) is dropped and the reply is not marked as checked.
      const again = readReply(agent, await converse({ ...ask, fix: first.problem }), now, last), second = again && (await check(again));
      checked = second?.ok === true; reply = again || reply; if (!checked) reply.action = null;
    }
  }
  const id = randomBytes(8).toString('hex'), style = Object.hasOwn(STYLES, own?.style || '') ? own.style : 'warm';
  await many([['SET', `said:${id}`, JSON.stringify({ agent, lang, say: reply.say, feeling: reply.feeling, speaker: agentVoice(agent, lang, style, ask.worry) })], ['EXPIRE', `said:${id}`, 1800]]);
  return { heard: message, id, checked, ...reply };
}

/** Reads a photo of a page. The photo is not stored, and the text goes back to the visitor's own page. */
async function page(req) {
  const { image, lang } = req.body;
  if (!goodLang(lang) || typeof image !== 'string' || image.length > 3e6) throw new Stop(413, 'That photo is too large. Try again a little further away.');
  const bytes = Buffer.from(image, 'base64');
  if (bytes.length < 2000 || bytes.readUIntBE(0, 3) !== 0xffd8ff) throw new Stop(415, 'That is not a photo we can read.');
  await limit(req, 'page', 12);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The agents are resting for now. The listening game is still open.');
  await dailyCap('page', 60, 'Today’s free page photos are used up. You can still type or speak.');
  const text = pageText(await readPage(bytes, lang));
  if (text.length < 3) throw new Stop(422, 'We could not find words in that photo. Try more light, and fill the picture with the page.');
  return { text };
}

/** The Feeling Coach: one line, three directions, heard without labels. */
async function threeWays(req) {
  const { lang, feeling } = req.body, text = cut(req.body.text, 120);
  if (!goodLang(lang) || !EMOTIONS.includes(feeling)) throw new Stop(400, 'Choose a feeling and a language.');
  if (text.length < 3 || !/\p{L}/u.test(text)) throw new Stop(400, 'Type a short line first.');
  await limit(req, 'coach', 15);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The coach is resting for now. The listening game is still open.');
  const back = await dailyCap('coach', 150, 'The coach has used up today’s free voices. Come back tomorrow. The listening game is still open.');
  const notice = await guard(text, 'Says one line aloud with a feeling, like an actor. Lines from everyday life, films and adverts are ok.', '');
  if (notice === 'selfharm' || notice === 'emergency') { await back(); return { notice }; }
  if (notice === 'unsafe') { await back(); throw new Stop(422, 'We cannot say this line. Try another one.'); }
  return coach({ text, lang, feeling }).catch(async (e) => { await back(); throw e; });
}

/** What works best for each feeling so far, until enough people have taught it. */
const START = { happy: 'asked', angry: 'asked', sad: 'bold', fear: 'bold', confused: 'asked' };
/** Say it with feeling: one typed line, carried into a language and spoken. Nothing is stored. */
async function say(req) {
  // exact: the bird says the words as they were typed. words: only the translation comes back, so the visitor can read and change it before anything is said.
  const { lang, feeling, exact, words } = req.body, text = cut(req.body.text, exact || words ? 300 : 120);
  if (!goodLang(lang) || (feeling !== undefined && !EMOTIONS.includes(feeling))) throw new Stop(400, 'Choose a feeling and a language.');
  if (!/[\p{L}\p{N}]/u.test(text)) throw new Stop(400, 'Type something first.');
  await limit(req, 'say', 40);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The bulbul is resting for now. The games are still open.');
  if (words) {
    await dailyCap('saywords', 400, 'Today’s free translations are used up. Bulbul can still say your own words.'); const [notice, moved] = await Promise.all([guard(text, 'Translates one typed line for a friend. Lines from everyday life are ok.', ''), carry(text, lang)]);
    if (notice === 'selfharm' || notice === 'emergency') return { notice }; if (notice === 'unsafe') throw new Stop(422, 'We cannot say this line. Try another one.'); return { text: cut(moved, 300) || text };
  }
  const back = await dailyCap('say', perDay(), 'The bulbul has used up today’s free voices. Come back tomorrow. The games are still open.');
  const [notice, felt, moved] = await Promise.all([
    guard(text, 'Says one typed line aloud with a feeling, like an actor. Lines from everyday life are ok.', ''),
    feeling || feelingOf(text).catch((e) => { console.error(e.message); return 'happy'; }),
    // A line that is already in the chosen language is refused by the translator. Then the bird says it as it was typed.
    exact ? text : carry(text, lang).catch((e) => { console.warn(e.message); return text; })
  ]);
  if (notice === 'selfharm' || notice === 'emergency') { await back(); return { notice }; }
  if (notice === 'unsafe') { await back(); throw new Stop(422, 'We cannot say this line. Try another one.'); }
  const line = exact ? text : cut(moved, 240) || text, recipe = (await how({ lang, feeling: felt })) || settings(lang, felt, START[felt]);
  const { wav } = prepare(await speakReply({ say: line, feeling: felt, lang, speaker: voiceFor(lang) }, recipe).catch(async (e) => { await back(); throw e; }));
  await many([['HINCRBY', 'saidit', `${lang}|${felt}`, 1], ...count('say')]);
  return { text: line, feeling: felt, audio: wav.toString('base64') };
}

/** A live call. The answer holds a single-use address, so the visitor's phone can talk to Sarvam directly. */
async function call(req) {
  const { lang, agent } = req.body;
  if (!goodLang(lang) || (agent && !CALLABLE.includes(agent))) throw new Stop(400, 'Choose an agent and a language.');
  if (req.body.adult !== true) throw new Stop(400, 'Calls are for people of 18 or older.');
  await limit(req, 'call', 4);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The phone line is resting for now. The listening game is still open.');
  await dailyCap('call', callsPerDay(), 'Today’s free calls are used up. Come back tomorrow. The other agents are still here.');
  try { return await ticket(lang, agent); } catch (e) { if (e.sarvam === 429) throw new Stop(429, 'The line is busy. Try again in a minute.'); throw e; }
}

/** The Agent Team: who does what for one task. */
async function team(req) {
  const { lang } = req.body, task = cut(req.body.text, 200);
  if (!goodLang(lang)) throw new Stop(400, 'Choose a language.');
  if (task.length < 5 || !/\p{L}/u.test(task)) throw new Stop(400, 'Type a task first.');
  await limit(req, 'team', 10);
  if (await one('GET', 'agents:off')) throw new Stop(503, 'The agents are resting for now. The listening game is still open.');
  await dailyCap('team', 60, 'The team has finished its free tasks for today. You can still talk to one agent at a time.');
  const notice = await guard(task, 'A team of helpers for everyday tasks: food, dates, music, greetings, stories and learning.', '');
  return notice === 'ok' ? split(task, NAMES[lang], nowOf(req)) : { notice };
}

async function saved(id) {
  const said = /^[a-f0-9]{16}$/.test(id || '') && (await one('GET', `said:${id}`));
  if (!said) throw new Stop(404, 'This reply is too old. Ask again.');
  return JSON.parse(said);
}

export default handler('POST', async (req, res) => {
  const { do: what, id, fit } = req.body || {}, session = sessionOf(req.body?.session);
  if (what === 'talk') return talk(req);
  if (what === 'page') return page(req);
  if (what === 'say') return say(req);
  if (what === 'twist') return twist(req);
  if (what === 'coach') return threeWays(req);
  if (what === 'team') return team(req);
  if (what === 'call') return call(req);
  if (what === 'mood') {
    await limit(req, 'mood', 30);
    const out = await guessMood(id, session, req.body.guess);
    if (!out) throw new Stop(404, 'That call is too old. Call again.');
    return out;
  }
  if (what === 'choose') {
    await limit(req, 'choose', 120);
    const out = await choose(id, session, req.body.index);
    if (!out) throw new Stop(404, 'These voices are too old. Make them again.');
    return out;
  }
  if (what === 'voice') {
    await limit(req, 'agentvoice', 60);
    const said = await saved(id);
    const [n] = await many([['INCR', `voiced:${id}`], ['EXPIRE', `voiced:${id}`, 1800]]);
    if (n > 2) throw new Stop(429, 'This reply already has a voice.');
    const { wav } = prepare(await speakReply(said, await how(said)));
    res.setHeader('Content-Type', 'audio/wav');
    res.status(200).send(wav);
    return undefined;
  }
  if (what === 'rate') {
    if (!FIT.includes(fit)) throw new Stop(400, 'Pick an answer.');
    await limit(req, 'agentrate', 120);
    const said = await saved(id);
    if (!(await one('GET', `voiced:${id}`))) throw new Stop(409, 'Listen to the voice first.');
    const [isNew] = await many([['SADD', `fitted:${id}`, session], ['EXPIRE', `fitted:${id}`, 1800]]);
    if (isNew) await one('HINCRBY', 'fit', `${said.agent}|${said.lang}|${fit}`, 1);
    return { counted: Boolean(isNew) };
  }
  throw new Stop(400, 'Unknown request');
});
