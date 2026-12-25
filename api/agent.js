// The Agent Factory. "talk" writes a reply, "voice" says it, and "rate" counts whether the voice suits the job.
// What visitors say is not stored. A reply is kept for half an hour so that it can be voiced and rated.
import { randomBytes } from 'node:crypto';
import { AGENTS, FIT, STYLES, agentVoice, cut, goodLang, perDay, readReply } from '../lib/agents.js';
import { Stop, dailyCap, handler, limit, sessionOf } from '../lib/http.js';
import { converse, guard, hear, speakReply } from '../lib/sarvam.js';
import { many, one } from '../lib/store.js';
import { prepare } from '../lib/wav.js';

const FULL = 'The agents have used up today’s free talks. Come back tomorrow. The listening game is still open.';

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
    message = cut(await hear(clip.wav, lang), 300);
    if (!message) throw new Stop(422, 'We could not hear any words. Try again.');
  }
  if (!message) throw new Stop(400, 'Say or type something first.');
  const before = (Array.isArray(past) ? past : []).slice(-6).map((m) => ({ me: m?.me === true, text: cut(m?.text, 320) })).filter((m) => m.text);
  const now = /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(req.body.now || '') && !Number.isNaN(Date.parse(req.body.now + 'Z')) ? req.body.now : new Date(Date.now() + 198e5).toISOString().slice(0, 16);

  // Prism goes first. A message that needs care gets a fixed, checked notice and never reaches the writer.
  const notice = await guard(message, mine ? `${mine.name}: ${mine.job}` : AGENTS[agent].job, before.at(-1)?.text || '');
  if (notice !== 'ok') return { heard: message, notice };
  const ask = { agent, lang, own: mine, now, past: before, message };
  const reply = readReply(agent, await converse(ask), now) || readReply(agent, await converse(ask), now);
  if (!reply) throw new Error('Sarvam 105B gave no usable reply');
  const id = randomBytes(8).toString('hex'), style = Object.hasOwn(STYLES, own?.style || '') ? own.style : 'warm';
  await many([['SET', `said:${id}`, JSON.stringify({ agent, lang, say: reply.say, feeling: reply.feeling, speaker: agentVoice(agent, lang, style) })], ['EXPIRE', `said:${id}`, 1800]]);
  return { heard: message, id, ...reply };
}

async function saved(id) {
  const said = /^[a-f0-9]{16}$/.test(id || '') && (await one('GET', `said:${id}`));
  if (!said) throw new Stop(404, 'This reply is too old. Ask again.');
  return JSON.parse(said);
}

export default handler('POST', async (req, res) => {
  const { do: what, id, fit } = req.body || {}, session = sessionOf(req.body?.session);
  if (what === 'talk') return talk(req);
  if (what === 'voice') {
    await limit(req, 'agentvoice', 60);
    const said = await saved(id);
    const [n] = await many([['INCR', `voiced:${id}`], ['EXPIRE', `voiced:${id}`, 1800]]);
    if (n > 2) throw new Stop(429, 'This reply already has a voice.');
    const { wav } = prepare(await speakReply(said));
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
