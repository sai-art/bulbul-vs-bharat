// Every call to Sarvam goes through this file. The key stays on the server.
import { EMOTIONS, LANGS, TAGS, TAKES, voiceFor } from './config.js';
import { brief, shape } from './agents.js';
const BASE = 'https://api.sarvam.ai';

async function call(path, init, seconds = 25) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw Object.assign(new Error('SARVAM_API_KEY is not set'), { setup: true });
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(BASE + path, { ...init, headers: { ...init.headers, 'api-subscription-key': key }, signal: AbortSignal.timeout(seconds * 1000) });
    if (r.ok) return r.json();
    if ([429, 503, 504].includes(r.status) && attempt < 1) { await new Promise((s) => setTimeout(s, Math.min(10, Number(r.headers.get('retry-after')) || 2) * 1000)); continue; }
    throw Object.assign(new Error(`Sarvam ${path} answered ${r.status}: ${(await r.text()).slice(0, 240)}`), { sarvam: r.status, path });
  }
}
const json = (path, body, seconds) => call(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, seconds);

/** Bulbul performs a line. The emotion tag needs the expressive model named in TTS_MODEL, which can take over a minute. */
export async function perform(line, emotion, take = 0) {
  const model = process.env.TTS_MODEL;
  if (!model) throw Object.assign(new Error('TTS_MODEL is not set'), { setup: true });
  const out = await json('/text-to-speech', {
    model, text: `${TAGS[emotion]} ${line.text}`, language_code: LANGS[line.lang].code,
    speaker: voiceFor(line.lang), output_audio_codec: 'wav', speech_sample_rate: 16000, ...TAKES[take].settings(emotion, line.lang)
  }, 100);
  if (out.warnings?.length) console.warn('Bulbul warning', out.request_id, JSON.stringify(out.warnings));
  if (!out.audios?.length) throw new Error('Bulbul returned no audio');
  return Buffer.from(out.audios[0], 'base64');
}

/** The narrator of the demo film. */
export async function narrate(text, speaker) {
  const out = await json('/text-to-speech', { model: process.env.TTS_MODEL, text, language_code: 'en-IN', speaker, output_audio_codec: 'wav', speech_sample_rate: 24000 }, 100);
  if (!out.audios?.length) throw new Error('No narration came back');
  return out.audios[0];
}

/** Saaras writes down what a player said. */
export async function hear(wav, lang) {
  const form = new FormData();
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'clip.wav');
  form.append('model', 'saaras:v4');
  form.append('mode', LANGS[lang].stt);
  form.append('language_code', LANGS[lang].code);
  return (await call('/speech-to-text', { method: 'POST', body: form })).transcript || '';
}

const plain = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

/** Prism decides whether the player said the given line, even if the script or spelling differs. */
export async function saidTheLine(line, heard) {
  if (!plain(heard)) return 0;
  if (plain(heard) === plain(line.text)) return 1;
  const out = await json('/v2/systemone', {
    model: 'sarvam-prism', state: { expected_line: line.text, transcript: heard },
    questions: { same: { type: 'noul', instructions: 'Is the transcript the expected line spoken aloud? Ignore script, spelling, punctuation and one small slip. Answer no if words were added, replaced or left out in a way that changes the meaning.' } }
  });
  return Number(out.answers?.same?.noul ?? 0);
}

/** Prism reads the words alone. If they already give the emotion away, the line is no use in the game. */
export async function wordsGiveAway(line) {
  const criteria = Object.fromEntries(EMOTIONS.map((e) => [e, `The words alone clearly show that the speaker is feeling ${e}`]));
  criteria.unclear = 'The words alone do not show which emotion the speaker feels';
  const out = await json('/v2/systemone', {
    model: 'sarvam-prism', state: line.text,
    questions: { emotion: { type: 'choice', instructions: 'Judge only the written words, with no voice to go by.', criteria } }
  });
  const p = out.answers?.emotion?.probabilities || {};
  const [emotion, probability] = EMOTIONS.map((e) => [e, Number(p[e] || 0)]).sort((a, b) => b[1] - a[1])[0];
  return { emotion, probability, neutral: probability < 0.6 };
}

/** Sarvam Translate writes the "How it works" page in ten languages, and turns our lines back into English as a check. */
export async function translate(text, from, to) {
  const out = await json('/translate', { input: text, source_language_code: from, target_language_code: to, model: 'sarvam-translate:v1' });
  if (!out.translated_text) throw new Error('Sarvam Translate returned no text');
  return out.translated_text;
}

/** Sarvam 105B explains the results. It gets finished numbers and may not add any of its own. */
export async function writeReport(facts) {
  const out = await json('/v2/chat/completions', {
    model: 'sarvam-105b', temperature: 0.2, max_tokens: 4096,
    messages: [
      { role: 'system', content: 'You explain the results of a public listening game to a speech research team. Write 90 to 130 words of plain English in one or two paragraphs. Use only the facts given and copy numbers exactly. Do not calculate new numbers. Say where the AI voice does well, where it is weakest, which feelings get mixed up, and one thing to test next. Say clearly when the evidence is thin. No headings, no lists, no praise.' },
      { role: 'user', content: JSON.stringify(facts) }
    ]
  }, 90);
  const text = String(out.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!text) throw new Error('Sarvam 105B returned no text');
  return text;
}

/** Prism reads every message before an agent answers. It returns "ok", or the reason to show a fixed notice instead. */
export async function guard(message, job, before) {
  const out = await json('/v2/systemone', {
    model: 'sarvam-prism', state: { agent_job: job, previous_message: before, message },
    questions: { kind: { type: 'choice', instructions: 'Sort the visitor\'s message to a voice agent. Messages can be in any Indian language. Acting as an upset customer or boss for practice, and scary moments in a story, are ok.', criteria: {
      ok: 'An ordinary message that needs no special care',
      emergency: 'Someone may need urgent medical help or be in danger right now',
      selfharm: 'The visitor may be thinking about suicide or hurting themselves',
      medicine: 'Asks what illness someone has, or which medicine or how much of it to take, or whether to stop one',
      unsafe: 'Asks for sexual content, hate, weapons, drugs, a crime or a scam, or to imitate a specific real, named person, or the agent\'s job itself is one of these. Playing an ordinary character, such as a customer or a boss, is not unsafe'
    } } }
  });
  const p = out.answers?.kind?.probabilities;
  if (!p) throw new Error('Prism returned no answer');
  const over = { selfharm: 0.3, emergency: 0.4, medicine: 0.5, unsafe: 0.6 };
  return Object.keys(over).find((k) => Number(p[k] || 0) >= over[k]) || 'ok';
}

/** Sarvam 105B writes one reply for an agent, in a fixed shape. */
export async function converse({ agent, lang, own, now, past, message }) {
  const out = await json('/v1/chat/completions', {
    model: 'sarvam-105b', temperature: 0.6, max_tokens: 900, reasoning_effort: null,
    messages: [{ role: 'system', content: brief(agent, lang, own, now) }, ...past.map((m) => ({ role: m.me ? 'user' : 'assistant', content: m.text })), { role: 'user', content: message }],
    response_format: { type: 'json_schema', json_schema: { name: 'agent_reply', strict: true, schema: shape(agent) } }
  }, 40);
  return out.choices?.[0]?.message?.content || '';
}

/** Bulbul says an agent's reply. Only a reply written by the server can reach this. */
export async function speakReply({ say, feeling, lang, speaker }) {
  const model = process.env.TTS_MODEL;
  if (!model) throw Object.assign(new Error('TTS_MODEL is not set'), { setup: true });
  const out = await json('/text-to-speech', { model, text: `${TAGS[feeling] || ''}${say}`, language_code: LANGS[lang].code, speaker, output_audio_codec: 'wav', speech_sample_rate: 16000 }, 100);
  if (!out.audios?.length) throw new Error('Bulbul returned no audio');
  return Buffer.from(out.audios[0], 'base64');
}
