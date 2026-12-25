import { ABOUT, LANGUAGES } from '../public/languages.js';
import { perDay } from '../lib/agents.js';
import { EMOTIONS, LANGS, LINES, MIN_REPORT, NARRATION, NARRATOR, TAKES, lineById, voiceFor } from '../lib/config.js';
import { factsFrom, getClip, onlyKnownNumbers, removeClip, saveClip, stats, weakest } from '../lib/game.js';
import { Stop, handler, limit, requireAdmin } from '../lib/http.js';
import { narrate, perform, translate, wordsGiveAway, writeReport } from '../lib/sarvam.js';
import { isSaved, many, one } from '../lib/store.js';
import { prepare } from '../lib/wav.js';

async function load(ids) {
  if (!ids.length) return [];
  return (await one('MGET', ...ids.map((id) => `clip:${id}`))).filter(Boolean).map((c) => { const { deleteHash, ...rest } = JSON.parse(c); return rest; });
}
const allClips = async () => load((await many(Object.keys(LANGS).flatMap((l) => ['human', 'bulbul'].flatMap((s) => EMOTIONS.map((e) => ['SMEMBERS', `pool:${l}:${s}:${e}`]))))).flat());

/** Says what to do about an error, for someone who does not write code. */
export function explain(e) {
  if (e.setup) return `${e.message}. Add it in Vercel under Settings, Environment Variables, then redeploy.`;
  const why = {
    401: 'Sarvam does not accept the key. Copy it again from Indus into SARVAM_API_KEY, then redeploy.',
    402: 'Your Sarvam credits have run out. Check your balance on Indus.',
    403: 'Sarvam refused the key for this. Check SARVAM_API_KEY, and check that your account has access to the model in TTS_MODEL.',
    404: 'Sarvam does not know this model. Compare TTS_MODEL with your access message, letter by letter.',
    429: 'Too many requests or no credits left. Wait a minute, then press the button again.'
  }[e.sarvam] || (e.path === '/text-to-speech' && e.sarvam === 422 ? 'The expressive voice is not switched on for your Sarvam account. Ask on the hackathon Discord to enable it for the account that made this key.' : e.path === '/text-to-speech' && e.sarvam === 400 ? 'Sarvam did not accept the model, the voice or a setting. Check TTS_MODEL first.' : e.name === 'TimeoutError' ? 'Sarvam took too long to answer. Press the button again.' : 'Something failed. Press the button again. If it repeats, send this message to Claude.');
  return `${why} Details: ${e.message}`;
}

export default handler('POST', async (req) => {
  await limit(req, 'admin', 2000);
  requireAdmin(req);
  const { action, lineId, emotion, id, lang, take = 0 } = req.body || {};
  const line = lineById(lineId);
  try {
    if (action === 'status') {
      const langs = Object.keys(LANGS);
      const [checks, words, report, clips] = [await one('MGET', ...LINES.map((l) => `check:${l.id}`)), await one('MGET', ...langs.map((l) => `about:${l}`)), await one('GET', 'report'), await allClips()];
      return {
        ready: { sarvamKey: Boolean(process.env.SARVAM_API_KEY), voiceModel: Boolean(process.env.TTS_MODEL), database: isSaved() },
        emotions: EMOTIONS, lines: LINES.map((l, i) => ({ ...l, voice: voiceFor(l.lang), check: checks[i] && JSON.parse(checks[i]) })),
        words: Object.fromEntries(langs.map((l, i) => [l, words[i] && JSON.parse(words[i])])), report: report && JSON.parse(report), clips, weakest: weakest(await stats()), notes: (await one('LRANGE', 'notes', 0, -1)).map((n) => JSON.parse(n)).slice(-60).reverse(), takes: TAKES.map((t) => t.name),
        agents: { off: Boolean(await one('GET', 'agents:off')), today: Number(await one('GET', `day:agent:${new Date().toISOString().slice(0, 10)}`)) || 0, most: perDay() }
      };
    }
    if (action === 'remove') { const clip = await getClip(String(id)); if (clip) await removeClip(clip); return { ok: true }; }
    if (action === 'words' && Object.hasOwn(LANGS, lang)) {
      if (LANGUAGES[lang].ui || lang === 'en') return { ok: true };
      const keys = Object.keys(ABOUT), done = {};
      for (let i = 0; i < keys.length; i += 5) await Promise.all(keys.slice(i, i + 5).map(async (k) => { done[k] = await translate(ABOUT[k], 'en-IN', LANGS[lang].code); }));
      await one('SET', `about:${lang}`, JSON.stringify(done));
      return done;
    }
    if (action === 'check' && line) {
      const [give, english] = await Promise.all([wordsGiveAway(line), line.lang === 'en' ? line.text : translate(line.text, LANGS[line.lang].code, 'en-IN')]);
      const check = { ...give, english };
      await one('SET', `check:${line.id}`, JSON.stringify(check));
      return check;
    }
    if (action === 'voice' && line && (line.emotions || EMOTIONS).includes(emotion) && TAKES[take]) {
      const made = prepare(await perform(line, emotion, take));
      const old = (await load(await one('SMEMBERS', `pool:${line.lang}:bulbul:${emotion}`))).filter((c) => c.line === line.id && (c.take || 0) === take);
      const clip = await saveClip({ line, emotion, src: 'bulbul', wav: made.wav, take });
      for (const o of old) await removeClip(o);
      return { ...clip };
    }
    if (action === 'narrate' && NARRATION[req.body.part]) {
      const text = NARRATION[req.body.part], key = `narration:${req.body.part}`, saved = JSON.parse((await one('GET', key)) || 'null');
      if (saved?.text === text && !req.body.again) return saved;
      if (!process.env.TTS_MODEL) throw new Stop(503, 'Add TTS_MODEL in Vercel, then redeploy.');
      const made = { text, audio: await narrate(text, NARRATOR) };
      await one('SET', key, JSON.stringify(made));
      return made;
    }
    // Stops or restarts the agents at once, without a redeploy.
    if (action === 'agents') { await one(...(req.body.off ? ['SET', 'agents:off', '1'] : ['DEL', 'agents:off'])); return { ok: true }; }
    // Clears practice guesses before launch. Voices and recordings stay.
    if (action === 'reset' && req.body.confirm === 'RESET') {
      const ids = (await allClips()).map((c) => c.id);
      await one('DEL', 'tally', 'source', 'takes', 'votes', 'report', 'ratings', 'sure', 'reasons', 'matched', 'notes', 'fit', ...ids.flatMap((x) => [`clipvotes:${x}`, `voted:${x}`, `why:${x}`]));
      return { ok: true };
    }
    if (action === 'report') {
      const s = await stats();
      if (s.guesses < MIN_REPORT) throw new Stop(400, `The report needs ${MIN_REPORT} guesses. There are ${s.guesses} now.`);
      const facts = factsFrom(s);
      for (let i = 0; i < 2; i++) {
        const text = await writeReport(facts);
        if (!onlyKnownNumbers(text, facts)) continue;
        const report = { text, guesses: s.guesses, at: new Date().toISOString() };
        await one('SET', 'report', JSON.stringify(report));
        return report;
      }
      throw new Stop(502, 'The report used a number that is not in the results, so it was thrown away. Try again.');
    }
  } catch (e) {
    if (e instanceof Stop) throw e;
    throw new Stop(502, explain(e));
  }
  throw new Stop(400, 'Unknown action');
});
