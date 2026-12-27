// The Games section. The voices are the AI clips the site already has, plus a few new lines that are made once. A finished run
// is checked for a possible score, then it counts for today's leaderboard and for the team of the language it was played in.
import { randomBytes } from 'node:crypto';
import { runJobs } from './checkup.js';
import { LANGS } from './config.js';
import { Stop, secretHash } from './http.js';
import { coachTake, niceName } from './sarvam.js';
import { many, one, toObject } from './store.js';
import { prepare } from './wav.js';

/** need: how many voices of each feeling the game gets. say: its own lines. perSec and max: more than this cannot be a real score. par: a good run, worth 100 team points. */
export const GAMES = {
  heist: { need: { happy: 5, angry: 5, sad: 2, confused: 2 }, say: [], perSec: 2.4, max: 600, par: 40 },
  cricket: { need: { happy: 3, angry: 3, sad: 3 }, say: ['six', 'four', 'out'], perSec: 2.4, max: 500, par: 60 },
  laddu: { need: {}, say: ['calm', 'glad', 'cross', 'low', 'scared', 'scared2'], perSec: .5, max: 120, par: 8 },
  dark: { need: { happy: 5, angry: 4 }, say: [], perSec: 1.2, max: 200, par: 15 }
};
const S = (six, four, out, laddu) => ({ six, four, out, laddu });
const LINES = {
  te: S('సిక్స్! అదిరిపోయింది!', 'ఫోర్! అద్భుతం!', 'అయ్యో, ఔట్!', 'లడ్డు నేను తినలేదు.'),
  tenglish: S('Six! Super shot!', 'Four! అదిరింది!', 'అయ్యో, out!', 'Laddu నేను తినలేదు.'),
  hi: S('छक्का! क्या शॉट है!', 'चौका! बहुत बढ़िया!', 'अरे नहीं, आउट!', 'लड्डू मैंने नहीं खाया।'),
  hinglish: S('Six! क्या shot है!', 'Four! मज़ा आ गया!', 'अरे नहीं, out!', 'Laddu मैंने नहीं खाया।'),
  ta: S('சிக்ஸர்! என்ன ஒரு ஷாட்!', 'ஃபோர்! அருமை!', 'ஐயோ, அவுட்!', 'லட்டு நான் சாப்பிடல.'),
  kn: S('ಸಿಕ್ಸರ್! ಎಂಥಾ ಹೊಡೆತ!', 'ಫೋರ್! ಅದ್ಭುತ!', 'ಅಯ್ಯೋ, ಔಟ್!', 'ಲಡ್ಡು ನಾನು ತಿಂದಿಲ್ಲ.'),
  ml: S('സിക്സർ! എന്തൊരു ഷോട്ട്!', 'ഫോർ! ഗംഭീരം!', 'അയ്യോ, ഔട്ട്!', 'ലഡ്ഡു ഞാൻ കഴിച്ചില്ല.'),
  bn: S('ছক্কা! কী দারুণ শট!', 'চার! চমৎকার!', 'ইশ, আউট!', 'লাড্ডু আমি খাইনি।'),
  mr: S('सिक्सर! काय फटका आहे!', 'चौकार! मस्त!', 'अरेरे, आऊट!', 'लाडू मी खाल्ला नाही.'),
  gu: S('છગ્ગો! શું શોટ છે!', 'ચોગ્ગો! સરસ!', 'અરે, આઉટ!', 'લાડુ મેં નથી ખાધો.'),
  pa: S('ਛੱਕਾ! ਕਿਆ ਸ਼ਾਟ ਹੈ!', 'ਚੌਕਾ! ਬਹੁਤ ਵਧੀਆ!', 'ਓਹੋ, ਆਊਟ!', 'ਲੱਡੂ ਮੈਂ ਨਹੀਂ ਖਾਧਾ।'),
  od: S('ଛକା! କି ସଟ୍!', 'ଚୌକା! ବହୁତ ବଢ଼ିଆ!', 'ଆରେ, ଆଉଟ୍!', 'ଲଡ଼ୁ ମୁଁ ଖାଇନାହିଁ।'),
  en: S('Six! What a shot!', 'Four! Beautiful!', 'Oh no, out!', 'I did not take the laddu.')
};
/** Each new voice: which line, which feeling, and how it is asked for (see TRIES in teach.js). */
const VOICES = { six: ['six', 'happy', 'bold'], four: ['four', 'happy', 'asked'], out: ['out', 'sad', 'asked'], calm: ['laddu', 'happy', 'plain'], glad: ['laddu', 'happy', 'asked'], scared: ['laddu', 'fear', 'bold'], cross: ['laddu', 'angry', 'asked'], low: ['laddu', 'sad', 'asked'], scared2: ['laddu', 'fear', 'asked'] };

/** Makes the missing lines, a few per call. The list is fixed and each is made once, so anyone may call it. */
export async function growArcade() {
  const all = Object.keys(LANGS).flatMap((lang) => Object.keys(VOICES).map((v) => [lang, v])), have = await one('MGET', ...all.map(([l, v]) => `arcade:${l}:${v}`)), missing = all.filter((_, i) => !have[i]);
  return { left: missing.length, ...(await runJobs(missing.map(([lang, v]) => [`arcade:${lang}:${v}`, async () => {
    const [line, feeling, kind] = VOICES[v], { wav } = prepare(await coachTake(LINES[lang][line], lang, feeling, kind)), id = randomBytes(8).toString('hex');
    await many([['SET', `audio:${id}`, wav.toString('base64')], ['SET', `arcade:${lang}:${v}`, id]]);
  }]))) };
}

const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
/** Starts a run: the voices, and a ticket that is good for one score. */
export async function deal(game, lang) {
  const g = Object.hasOwn(GAMES, game) && GAMES[game]; if (!g) throw new Stop(400, 'Choose a game.');
  const feelings = Object.keys(g.need), out = await many([...feelings.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`]), ...feelings.map((e) => ['GET', `lesson:${lang}|${e}|bold`]), ...g.say.map((v) => ['GET', `arcade:${lang}:${v}`])]);
  const voices = Object.fromEntries(feelings.map((e, i) => { const strong = JSON.parse(out[feelings.length + i] || 'null'); return [e, [...(strong ? [strong.id] : []), ...mix(out[i])].slice(0, g.need[e])]; }));
  const say = Object.fromEntries(g.say.map((v, i) => [v, out[feelings.length * 2 + i]]));
  if (feelings.some((e) => !voices[e].length && (e === 'happy' || e === 'angry')) || (game === 'laddu' && !(say.calm && say.glad && say.scared))) throw new Stop(404, 'The voices for this game are not ready in this language yet. Choose another language.');
  const run = randomBytes(12).toString('hex');
  await many([['SET', `run:${run}`, JSON.stringify({ game, lang, at: Date.now() })], ['EXPIRE', `run:${run}`, 7200]]);
  return { run, voices, say };
}

const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10); // the day changes at midnight in India
const whoIs = (session) => secretHash('player:' + session);
const pairs = (flat) => (flat || []).flatMap((x, i, a) => (i % 2 ? [] : [[x, Number(a[i + 1])]]));

/** Counts a finished run once. */
export async function finish({ run, score, session, react }) {
  const r = /^[a-f0-9]{24}$/.test(run || '') && JSON.parse(await one('GET', `run:${run}`) || 'null'); if (!r) throw new Stop(404, 'This run is too old. Play again.');
  const g = GAMES[r.game], secs = (Date.now() - r.at) / 1000;
  if (!Number.isInteger(score) || score < 0 || score > g.max || score > 5 + secs * g.perSec) throw new Stop(400, 'This score cannot be right.');
  const [used] = await many([['INCR', `run:${run}:used`], ['EXPIRE', `run:${run}:used`, 7200]]); if (used > 1) return board(r.game, session);
  const day = today(), who = whoIs(session), key = `board:${r.game}:${day}`, points = Math.min(100, Math.round((100 * score) / g.par));
  await many([...(score ? [['ZADD', key, 'GT', score, who], ['EXPIRE', key, 172800]] : []), ['ZINCRBY', `teams:${day}`, points, r.lang], ['EXPIRE', `teams:${day}`, 172800], ['HINCRBY', 'plays', `${r.game}|${r.lang}`, 1]]);
  // Mango Heist also measures how quickly people feel that a voice turned angry: from the first sound until they stopped running.
  if (r.game === 'heist' && Array.isArray(react)) { const t = react.filter((x) => x === -1 || (Number.isInteger(x) && x >= 80 && x <= 3000)).slice(0, 40); if (t.length) await many(t.map((x) => ['HINCRBY', 'react', `${r.lang}|${x === -1 ? 'late' : Math.floor(x / 50) * 50}`, 1])); }
  return board(r.game, session);
}
/** A nickname is shown to everyone, so Prism looks at it first. */
export async function rename(session, nick) {
  const name = String(nick || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .\u200c\u200d-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if ([...name].length < 2) throw new Stop(400, 'Use at least two letters.');
  if ((name.match(/\p{N}/gu) || []).length > 4) throw new Stop(400, 'Please do not use a phone number as a nickname.');
  if (!(await niceName(name))) throw new Stop(422, 'Choose another nickname.');
  await many([['SET', `nick:${whoIs(session)}`, name], ['EXPIRE', `nick:${whoIs(session)}`, 604800]]);
  return { name };
}
export async function board(game, session) {
  if (!Object.hasOwn(GAMES, game)) throw new Stop(400, 'Choose a game.');
  const day = today(), key = `board:${game}:${day}`, who = whoIs(session), [top, rank, mine, teams, nick] = await many([['ZREVRANGE', key, 0, 9, 'WITHSCORES'], ['ZREVRANK', key, who], ['ZSCORE', key, who], ['ZREVRANGE', `teams:${day}`, 0, 12, 'WITHSCORES'], ['GET', `nick:${who}`]]);
  const rows = pairs(top), names = rows.length ? await one('MGET', ...rows.map(([w]) => `nick:${w}`)) : [];
  return { top: rows.map(([w, score], i) => ({ name: names[i], score, me: w === who })), place: rank === null ? null : Number(rank) + 1, best: mine === null ? null : Number(mine), teams: pairs(teams), name: nick };
}
/** How fast people feel an angry voice, in each language. The middle value, once there are enough. */
export async function feltIn() {
  const by = {}; for (const [k, n] of Object.entries(toObject(await one('HGETALL', 'react')))) { const [l, b] = k.split('|'); (by[l] ||= {})[b] = n; }
  return Object.fromEntries(Object.entries(by).map(([l, b]) => { const late = b.late || 0, t = Object.entries(b).filter(([k]) => k !== 'late').map(([k, n]) => [Number(k), n]).sort((x, y) => x[0] - y[0]), n = t.reduce((a, [, c]) => a + c, 0); let half = n / 2, ms = null; for (const [k, c] of t) { half -= c; if (half <= 0) { ms = k + 25; break; } } return [l, { n: n + late, late, ms: n + late >= 10 ? ms : null }]; }));
}
