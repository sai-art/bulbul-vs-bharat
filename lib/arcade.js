// The Games section. The voices are the AI clips the site already has, plus a few new lines that are made once. A finished run
// is checked for a possible score, then it counts for today's leaderboard and for the team of the language it was played in.
import { randomBytes, randomInt } from 'node:crypto';
import { runJobs } from './checkup.js';
import { EMOTIONS, LANGS } from './config.js';
import { Stop, indiaDay, secretHash } from './http.js';
import { coachTake, niceName } from './sarvam.js';
import { count, here } from './metrics.js';
import { isSaved, many, one, toJson, toObject } from './store.js';
import { prepare } from './wav.js';

/** need: how many voices of each feeling the game gets. say: its own lines. perSec and max: more than this cannot be a real score. par: a good run, worth 100 team points. */
export const GAMES = {
  prix: { need: { happy: 6, angry: 6, fear: 6, confused: 3 }, say: [], perSec: 13, max: 800, par: 400 },
  heist: { need: { happy: 8, angry: 7, fear: 5, sad: 2, confused: 3 }, say: [], perSec: 3.4, max: 900, par: 50 },
  cricket: { need: { happy: 3, angry: 3, sad: 3 }, say: ['six', 'four', 'out'], perSec: 2.4, max: 500, par: 60 },
  laddu: { need: {}, say: ['calm', 'glad', 'cross', 'low', 'scared', 'scared2'], perSec: 4, max: 900, par: 60 },
  dark: { need: { happy: 6, angry: 5 }, say: [], perSec: 6, max: 900, par: 90 },
  auto: { need: { happy: 7, fear: 7 }, say: [], perSec: 2.4, max: 500, par: 45 },
  chai: { need: { happy: 4, sad: 4, angry: 4 }, from: 'tea', say: [], perSec: 1.8, max: 400, par: 30 },
  kite: { need: { happy: 7, fear: 7 }, say: [], perSec: 2.4, max: 500, par: 45 },
  echo: { need: { happy: 3, sad: 3, angry: 3, fear: 3 }, say: [], perSec: 6, max: 700, par: 70 },
  cheer: { need: {}, say: [], perSec: 8, max: 150, par: 80 },
  daily: { need: {}, say: [], perSec: 7, max: 100, par: 60, once: true },
  hunt: { need: { happy: 5, confused: 4, sad: 5, angry: 4 }, say: [], perSec: 4, max: 600, par: 60 },
  reflex: { need: { happy: 6, sad: 5, angry: 6 }, say: [], perSec: 5, max: 600, par: 60 },
  typing: { need: {}, say: [], perSec: 6, max: 900, par: 60 },
  sound: { need: {}, say: [], perSec: 8, max: 600, par: 60 },
  bluff: { need: {}, say: [], perSec: 7, max: 400, par: 60 },
  roast: { need: {}, say: [], perSec: 8, max: 150, par: 80 },
  midnight: { need: {}, say: [], perSec: 8, max: 150, par: 100 },
  odd: { need: { happy: 6, sad: 5, angry: 6, fear: 5, confused: 3 }, say: [], perSec: 3, max: 500, par: 60 },
  pairs: { need: { happy: 4, sad: 4, angry: 4, fear: 4, confused: 3 }, say: [], perSec: 4, max: 500, par: 60 },
  twist: { need: {}, say: [], perSec: 6, max: 180, par: 90 }
};
/** Extra sentences, so that nobody can learn a clip by heart. talk: ten everyday lines. tea: orders at the stall. deny: what the birds say about the laddu. */
const MORE = {
  te: [['బయట వర్షం పడుతోంది.', 'బస్సు వచ్చింది.', 'తలుపు తెరిచి ఉంది.', 'అందరూ ఎదురు చూస్తున్నారు.', 'నాకు ఏదో వినిపించింది.', 'షాపు ఈరోజు తెరిచి ఉంది.', 'అది టేబుల్ మీద ఉంది.', 'వాళ్ళు దారిలో ఉన్నారు.', 'లైట్ వెలుగుతోంది.', 'బ్యాగ్ అక్కడ పెట్టాను.'], ['ఒక టీ ఇవ్వండి.', 'నాకు కూడా ఒక టీ.'], ['నాకు ఏమీ తెలియదు.', 'నేను నీళ్ళు మాత్రమే తాగాను.', 'వేరే వాళ్ళని అడగండి.']],
  tenglish: [['బయట rain పడుతోంది.', 'Bus వచ్చేసింది.', 'Door open చేసి ఉంది.', 'అందరూ wait చేస్తున్నారు.', 'నాకు ఏదో sound వినిపించింది.', 'Shop ఈరోజు open ఉంది.', 'అది table మీద ఉంది.', 'వాళ్ళు on the way ఉన్నారు.', 'Light on లో ఉంది.', 'Bag అక్కడ పెట్టాను.'], ['ఒక tea ఇవ్వండి.', 'నాకు కూడా ఒక tea.'], ['నాకు ఏమీ తెలియదు, sir.', 'నేను water మాత్రమే తాగాను.', 'వేరే వాళ్ళని అడగండి, please.']],
  hi: [['बाहर बारिश हो रही है।', 'बस आ गई है।', 'दरवाज़ा खुला है।', 'सब इंतज़ार कर रहे हैं।', 'मैंने कुछ सुना।', 'दुकान आज खुली है।', 'वह मेज़ पर रखा है।', 'वे लोग रास्ते में हैं।', 'बत्ती जल रही है।', 'मैंने बैग वहाँ रखा है।'], ['एक चाय दीजिए।', 'मेरे लिए भी एक चाय।'], ['मुझे कुछ नहीं पता।', 'मैंने बस पानी पिया।', 'किसी और से पूछिए।']],
  hinglish: [['बाहर rain हो रही है।', 'Bus आ गई है।', 'Door खुला है।', 'सब wait कर रहे हैं।', 'मुझे कोई sound सुनाई दिया।', 'Shop आज open है।', 'वो table पर रखा है।', 'वो लोग on the way हैं।', 'Light on है।', 'मैंने bag वहाँ रखा है।'], ['भैया, एक चाय देना।', 'मेरी भी एक चाय।'], ['मुझे कुछ नहीं पता, sir.', 'मैंने बस water पिया।', 'किसी और से पूछो, please.']],
  ta: [['வெளியே மழை பெய்யுது.', 'பஸ் வந்துடுச்சு.', 'கதவு திறந்திருக்கு.', 'எல்லோரும் காத்திருக்காங்க.', 'எனக்கு ஏதோ கேட்டது.', 'கடை இன்னைக்கு திறந்திருக்கு.', 'அது மேஜை மேல இருக்கு.', 'அவங்க வர்ற வழியில இருக்காங்க.', 'லைட் எரியுது.', 'பையை அங்க வச்சிருக்கேன்.'], ['ஒரு டீ குடுங்க.', 'எனக்கும் ஒரு டீ.'], ['எனக்கு எதுவும் தெரியாது.', 'நான் தண்ணி மட்டும்தான் குடிச்சேன்.', 'வேற யாரையாவது கேளுங்க.']],
  kn: [['ಹೊರಗೆ ಮಳೆ ಬರ್ತಿದೆ.', 'ಬಸ್ ಬಂತು.', 'ಬಾಗಿಲು ತೆರೆದಿದೆ.', 'ಎಲ್ಲರೂ ಕಾಯ್ತಿದ್ದಾರೆ.', 'ನನಗೆ ಏನೋ ಕೇಳಿಸಿತು.', 'ಅಂಗಡಿ ಇವತ್ತು ತೆರೆದಿದೆ.', 'ಅದು ಮೇಜಿನ ಮೇಲೆ ಇದೆ.', 'ಅವರು ದಾರಿಯಲ್ಲಿದ್ದಾರೆ.', 'ಲೈಟ್ ಉರಿಯುತ್ತಿದೆ.', 'ಚೀಲವನ್ನು ಅಲ್ಲಿ ಇಟ್ಟಿದ್ದೇನೆ.'], ['ಒಂದು ಟೀ ಕೊಡಿ.', 'ನನಗೂ ಒಂದು ಟೀ.'], ['ನನಗೆ ಏನೂ ಗೊತ್ತಿಲ್ಲ.', 'ನಾನು ನೀರು ಮಾತ್ರ ಕುಡಿದೆ.', 'ಬೇರೆ ಯಾರನ್ನಾದರೂ ಕೇಳಿ.']],
  ml: [['പുറത്ത് മഴ പെയ്യുന്നു.', 'ബസ് വന്നു.', 'വാതിൽ തുറന്നിരിക്കുന്നു.', 'എല്ലാവരും കാത്തിരിക്കുന്നു.', 'ഞാൻ എന്തോ കേട്ടു.', 'കട ഇന്ന് തുറന്നിട്ടുണ്ട്.', 'അത് മേശപ്പുറത്തുണ്ട്.', 'അവർ വഴിയിലാണ്.', 'ലൈറ്റ് കത്തുന്നുണ്ട്.', 'ബാഗ് അവിടെ വെച്ചിട്ടുണ്ട്.'], ['ഒരു ചായ തരൂ.', 'എനിക്കും ഒരു ചായ.'], ['എനിക്ക് ഒന്നും അറിയില്ല.', 'ഞാൻ വെള്ളം മാത്രമേ കുടിച്ചുള്ളൂ.', 'വേറെ ആരോടെങ്കിലും ചോദിക്കൂ.']],
  bn: [['বাইরে বৃষ্টি হচ্ছে।', 'বাস এসে গেছে।', 'দরজাটা খোলা আছে।', 'সবাই অপেক্ষা করছে।', 'আমি কিছু একটা শুনলাম।', 'দোকানটা আজ খোলা।', 'ওটা টেবিলের উপর আছে।', 'ওরা রাস্তায় আছে।', 'আলোটা জ্বলছে।', 'ব্যাগটা ওখানে রেখেছি।'], ['একটা চা দিন।', 'আমাকেও একটা চা।'], ['আমি কিছু জানি না।', 'আমি শুধু জল খেয়েছি।', 'অন্য কাউকে জিজ্ঞেস করুন।']],
  mr: [['बाहेर पाऊस पडतोय.', 'बस आली आहे.', 'दरवाजा उघडा आहे.', 'सगळे वाट बघत आहेत.', 'मला काहीतरी ऐकू आलं.', 'दुकान आज उघडं आहे.', 'ते टेबलावर आहे.', 'ते लोक वाटेत आहेत.', 'दिवा चालू आहे.', 'मी पिशवी तिथे ठेवली आहे.'], ['एक चहा द्या.', 'मलाही एक चहा.'], ['मला काही माहीत नाही.', 'मी फक्त पाणी घेतलं.', 'दुसऱ्या कोणाला तरी विचारा.']],
  gu: [['બહાર વરસાદ પડે છે.', 'બસ આવી ગઈ છે.', 'દરવાજો ખુલ્લો છે.', 'બધા રાહ જુએ છે.', 'મેં કંઈક સાંભળ્યું.', 'દુકાન આજે ખુલ્લી છે.', 'એ ટેબલ પર છે.', 'એ લોકો રસ્તામાં છે.', 'લાઇટ ચાલુ છે.', 'મેં બેગ ત્યાં મૂકી છે.'], ['એક ચા આપો.', 'મને પણ એક ચા.'], ['મને કંઈ ખબર નથી.', 'મેં ફક્ત પાણી પીધું.', 'બીજા કોઈને પૂછો.']],
  pa: [['ਬਾਹਰ ਮੀਂਹ ਪੈ ਰਿਹਾ ਹੈ।', 'ਬੱਸ ਆ ਗਈ ਹੈ।', 'ਦਰਵਾਜ਼ਾ ਖੁੱਲ੍ਹਾ ਹੈ।', 'ਸਾਰੇ ਉਡੀਕ ਕਰ ਰਹੇ ਹਨ।', 'ਮੈਂ ਕੁਝ ਸੁਣਿਆ।', 'ਦੁਕਾਨ ਅੱਜ ਖੁੱਲ੍ਹੀ ਹੈ।', 'ਉਹ ਮੇਜ਼ ਉੱਤੇ ਪਿਆ ਹੈ।', 'ਉਹ ਲੋਕ ਰਸਤੇ ਵਿੱਚ ਹਨ।', 'ਬੱਤੀ ਜਗ ਰਹੀ ਹੈ।', 'ਮੈਂ ਬੈਗ ਉੱਥੇ ਰੱਖਿਆ ਹੈ।'], ['ਇੱਕ ਚਾਹ ਦਿਓ।', 'ਮੈਨੂੰ ਵੀ ਇੱਕ ਚਾਹ।'], ['ਮੈਨੂੰ ਕੁਝ ਨਹੀਂ ਪਤਾ।', 'ਮੈਂ ਸਿਰਫ਼ ਪਾਣੀ ਪੀਤਾ।', 'ਕਿਸੇ ਹੋਰ ਨੂੰ ਪੁੱਛੋ।']],
  od: [['ବାହାରେ ବର୍ଷା ହେଉଛି।', 'ବସ୍ ଆସିଗଲା।', 'କବାଟ ଖୋଲା ଅଛି।', 'ସମସ୍ତେ ଅପେକ୍ଷା କରୁଛନ୍ତି।', 'ମୁଁ କିଛି ଶୁଣିଲି।', 'ଦୋକାନ ଆଜି ଖୋଲା ଅଛି।', 'ତାହା ଟେବୁଲ ଉପରେ ଅଛି।', 'ସେମାନେ ବାଟରେ ଅଛନ୍ତି।', 'ଲାଇଟ୍ ଜଳୁଛି।', 'ମୁଁ ବ୍ୟାଗ୍ ସେଠାରେ ରଖିଛି।'], ['ଗୋଟିଏ ଚା ଦିଅନ୍ତୁ।', 'ମୋତେ ବି ଗୋଟିଏ ଚା।'], ['ମୁଁ କିଛି ଜାଣେ ନାହିଁ।', 'ମୁଁ ଖାଲି ପାଣି ପିଇଲି।', 'ଆଉ କାହାକୁ ପଚାରନ୍ତୁ।']],
  en: [['It is raining outside.', 'The bus is here.', 'The door is open.', 'Everyone is waiting.', 'I heard something.', 'The shop is open today.', 'It is on the table.', 'They are on the way.', 'The light is on.', 'I kept the bag there.'], ['One tea, please.', 'A tea for me too.'], ['I do not know anything.', 'I only drank water.', 'Please ask someone else.']]
};
const LADDU = ['calm', 'glad', 'cross', 'low', 'scared', 'scared2'], DENY = 3;
/** How each feeling is asked for. Players picked these styles most often in Teach the Bulbul, in English: a new speed and pitch for sad and scared, and only the feeling for happy and angry. */
const STYLE = { happy: 'asked', angry: 'asked', sad: 'bold', fear: 'bold', confused: 'bold' }, TALK = Array.from({ length: 10 }, (_, i) => i);
/** Every extra voice: [name, which list, which line, feeling, style, second speaker]. */
const EXTRA = [
  ...TALK.flatMap((i) => Object.keys(STYLE).map((e, n) => [`talk:${e}:${i}`, 0, i, e, STYLE[e], (i + n) % 2 === 1])),
  ...[0, 1].flatMap((i) => ['happy', 'sad', 'angry'].flatMap((e) => [false, true].map((two) => [`tea:${e}:${i}${two ? 'b' : ''}`, 1, i, e, STYLE[e], two])))
];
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

for (let i = 0; i < DENY; i++) for (const v of LADDU) EXTRA.push([`${v}:${i + 1}`, 2, i, VOICES[v][1], VOICES[v][2], false]);

/** Makes the missing lines, a few per call. The list is fixed and each is made once, so anyone may call it. */
export async function growArcade() {
  const all = Object.keys(LANGS).flatMap((lang) => Object.keys(VOICES).map((v) => [lang, v])), have = await one('MGET', ...all.map(([l, v]) => `arcade:${l}:${v}`)), missing = all.filter((_, i) => !have[i]);
  const keep = async (lang, v, text, feeling, kind, two) => {
    const take = (second) => coachTake(text, lang, feeling, kind, second, true), { wav } = prepare(two ? await take(true).catch((e) => { if (e.sarvam === 429) throw e; console.error(e.message); return take(false); }) : await take(false)), id = randomBytes(8).toString('hex');
    await many([['SET', `audio:${id}`, wav.toString('base64')], ['SET', `arcade:${lang}:${v}`, id]]);
  };
  const more = Object.keys(LANGS).flatMap((lang) => EXTRA.map((x) => [lang, ...x])), got = await one('MGET', ...more.map(([l, v]) => `arcade:${l}:${v}`)), rest = more.filter((_, i) => !got[i]);
  // The languages take turns, so that every language gets new lines early.
  rest.sort((a, b) => EXTRA.findIndex((x) => x[0] === a[1]) - EXTRA.findIndex((x) => x[0] === b[1]));
  return { left: missing.length + rest.length, ...(await runJobs([
    ...missing.map(([lang, v]) => [`arcade:${lang}:${v}`, () => keep(lang, v, LINES[lang][VOICES[v][0]], VOICES[v][1], VOICES[v][2], false)]),
    ...rest.map(([lang, v, list, i, feeling, kind, two]) => [`arcade:${lang}:${v}`, () => keep(lang, v, MORE[lang][list][i], feeling, kind, two)])
  ])) };
}

const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
/** The lists of voices change only when new ones are made, so a warm server remembers them for five minutes. That saves most of the database work of a game. */
const shelf = new Map();
async function lists(commands) {
  if (!isSaved()) return many(commands); const key = JSON.stringify(commands), hit = shelf.get(key); if (hit && hit.until > Date.now()) return structuredClone(hit.out);
  const out = await many(commands); shelf.set(key, { out, until: Date.now() + 3e5 }); return structuredClone(out);
}
/** Chooses n voices: first the ones this player has not heard lately, and as many different sentences as there are. */
export function choose(all, n, heard = []) {
  const rank = new Map(heard.map((id, i) => [id, i + 1])), left = mix(all).sort((a, b) => (rank.get(a.id) || 0) - (rank.get(b.id) || 0)), got = [], said = {};
  while (got.length < n && left.length) { let at = 0; for (let i = 1; i < left.length; i++) { const p = left[i], q = left[at], late = (x) => (rank.get(x.id) || 0) / 80 + (said[x.s] || 0) * .6; if (late(p) < late(q)) at = i; } const [x] = left.splice(at, 1); said[x.s] = (said[x.s] || 0) + 1; got.push(x); }
  return got;
}
/** Starts a run: the voices, which sentence each one says, a number that shapes the track, and a ticket that is good for one score. */
export async function deal(game, lang, session, heard = []) {
  const g = Object.hasOwn(GAMES, game) && GAMES[game]; if (!g) throw new Stop(400, 'Choose a game.');
  const feelings = Object.keys(g.need), set = g.from || 'talk', extra = (e) => EXTRA.filter((x) => x[0].startsWith(`${set}:${e}:`)).map((x) => `arcade:${lang}:${x[0]}`), sure = (keys) => (keys.length ? keys : ['none']);
  const deny = Array.from({ length: DENY }, (_, i) => i + 1), out = await lists([...feelings.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`]), ...feelings.map((e) => ['GET', `lesson:${lang}|${e}|bold`]), ...feelings.map((e) => ['MGET', ...sure(extra(e))]), ...g.say.map((v) => ['GET', `arcade:${lang}:${v}`]), ...(game === 'laddu' ? [['MGET', ...deny.flatMap((i) => LADDU.map((v) => `arcade:${lang}:${v}:${i}`))]] : [])]), F = feelings.length;
  const pool = [...new Set(out.slice(0, F).flat())], clips = pool.length ? (await lists([['MGET', ...pool.map((id) => `clip:${id}`)]]))[0] : [], line = Object.fromEntries(pool.map((id, i) => [id, clips[i] ? JSON.parse(clips[i]).line : id]));
  // The tea stall uses only its own lines, once every feeling has one.
  const news = feelings.map((e, i) => extra(e).map((key, j) => ({ id: out[F * 2 + i]?.[j], s: key.replace(/^.*:(\d+)b?$/, 'n$1') })).filter((x) => x.id)), own = g.from && news.every((n) => n.length), lines = {};
  const voices = Object.fromEntries(feelings.map((e, i) => {
    const strong = JSON.parse(out[F + i] || 'null'), old = own ? [] : [...new Map([...out[i].map((id) => [id, { id, s: line[id] }]), ...(strong ? [[strong.id, { id: strong.id, s: line[strong.id] || 'lesson' }]] : [])]).values()];
    return [e, choose([...news[i], ...old], g.need[e], heard).map((x) => { lines[x.id] = x.s; return x.id; })];
  }));
  let say = Object.fromEntries(g.say.map((v, i) => [v, out[F * 3 + i]]));
  if (feelings.some((e) => !voices[e].length && (e !== 'sad' && e !== 'confused' || game === 'echo')) || (game === 'laddu' && !(say.calm && say.glad && say.scared))) throw new Stop(404, 'The voices for this game are not ready in this language yet. Choose another language.');
  if (game === 'laddu') { const all = out.at(-1), sets = [say, ...deny.map((i) => Object.fromEntries(LADDU.map((v, j) => [v, all[(i - 1) * LADDU.length + j]])))].filter((x) => x.calm && x.glad && x.scared); say = Object.fromEntries(mix(sets).slice(0, 3).flatMap((x, i) => LADDU.map((v) => [`${v}.${i}`, x[v]]))); }
  if (game === 'daily') { const list = await dailySet(lang); say = Object.fromEntries(list.map(([id], i) => [`q${i}`, id])); }
  const kept = { game, lang, voices, say, lines, seed: randomInt(1, 2 ** 31), ...(g.once ? { day: today() } : {}) }; if (!session) return { kept }; // a live room opens a ticket for each player later
  return ticket(kept, session);
}
/** Opens a run. What was dealt is kept with it, so that a friend can later get exactly the same. */
export const ticketFor = (d, session, more) => ticket(d, session, more);
async function ticket(d, session, more = {}) {
  const run = randomBytes(12).toString('hex');
  await many([['SET', `run:${run}`, JSON.stringify({ ...d, ...more, at: Date.now() })], ['EXPIRE', `run:${run}`, 7200], ...count(`start|${d.game}`), ...here(session)]);
  const { voices, say, lines, seed } = d; return { run, voices, say, lines, seed };
}
const DAILY = 10;
/** The Daily Challenge: ten voices, two of each feeling, the same for everyone who plays in this language today. The first visitor of the day has them chosen. */
async function dailySet(lang) {
  const key = `daily:${today()}:${lang}`, kept = JSON.parse(await one('GET', key) || 'null'); if (kept) return kept;
  const pool = await many([...EMOTIONS.map((e) => ['SMEMBERS', `pool:${lang}:bulbul:${e}`]), ...EMOTIONS.map((e) => ['MGET', ...TALK.map((i) => `arcade:${lang}:talk:${e}:${i}`)])]);
  const list = mix(EMOTIONS.flatMap((e, i) => { const old = mix(pool[i]), fresh = mix(pool[EMOTIONS.length + i].filter(Boolean)); return [...fresh.slice(0, 1), ...old, ...fresh.slice(1)].slice(0, DAILY / EMOTIONS.length).map((id) => [id, e]); }));
  if (list.length < DAILY) throw new Stop(404, 'The voices for this game are not ready in this language yet. Choose another language.');
  await many([['SET', key, JSON.stringify(list), 'NX'], ['EXPIRE', key, 172800]]); return JSON.parse(await one('GET', key));
}

const today = () => indiaDay();
const whoIs = (session) => secretHash('player:' + session);
const pairs = (flat) => (flat || []).flatMap((x, i, a) => (i % 2 ? [] : [[x, Number(a[i + 1])]]));

/** One guess in the Daily Challenge. The right answer leaves the server only after the guess is saved, and a second guess for the same voice changes nothing. */
export async function dailyGuess({ run, i, guess, left }, session) {
  const r = /^[a-f0-9]{24}$/.test(run || '') && JSON.parse(await one('GET', `run:${run}`) || 'null'); if (!r || r.game !== 'daily') throw new Stop(404, 'This run is too old. Play again.');
  const [stored] = await lists([['GET', `daily:${r.day || today()}:${r.lang}`]]), list = JSON.parse(stored || '[]'); if (!Number.isInteger(i) || !list[i]) throw new Stop(400, 'Unknown voice.'); const want = list[i][1], said = EMOTIONS.includes(guess) ? guess : 'late';
  const n = said === want ? Math.max(4, Math.min(10, Math.round(4 + (Number.isFinite(left) ? Math.max(0, Math.min(7, left)) : 0)))) : 0, key = `run:${run}:daily`; const out = await many([['HSETNX', key, i, JSON.stringify([said, n])], ['EXPIRE', key, 7200], ['HGET', key, i]]); // saved and read back in one trip
  const [g, kept] = JSON.parse(out[2]); return { want, guess: g, n: kept };
}

/** Counts a finished run once. */
export async function finish({ run, score, session, react, named, cues, trace, more }) {
  const r = /^[a-f0-9]{24}$/.test(run || '') && JSON.parse(await one('GET', `run:${run}`) || 'null'); if (!r) throw new Stop(404, 'This run is too old. Play again.');
  const g = GAMES[r.game], secs = (Date.now() - r.at) / 1000;
  // The Daily Challenge is counted from the guesses that the server checked itself, whatever the phone says.
  if (g.once) { const kept = toJson(await one('HGETALL', `run:${run}:daily`)); named = Array.from({ length: DAILY }, (_, i) => kept[i]?.[0] || 'late'); score = Object.values(kept).reduce((a, [, n]) => a + n, 0); }
  if (!Number.isInteger(score) || score < 0 || score > g.max || (!g.once && score > 5 + secs * g.perSec)) throw new Stop(400, 'This score cannot be right.');
  const [used] = await many([['INCR', `run:${run}:used`], ['EXPIRE', `run:${run}:used`, 7200]]); if (used > 1) return { ...(await board(r.game, session)), ...(r.duel ? { duel: await duel(r.duel, session) } : {}) };
  const day = today(), who = whoIs(session), key = `board:${r.game}:${day}`, points = Math.min(100, Math.round((100 * score) / g.par));
  // In the Daily Challenge only the first try of the day counts, for the scoreboard and for the results.
  if (g.once) {
    if (!(await one('ZADD', key, 'NX', score, who))) return { ...(await board(r.game, session)), score, again: true };
    const list = JSON.parse(await one('GET', `daily:${r.day || day}:${r.lang}`) || '[]');
    if (Array.isArray(named) && named.length === list.length) await many(named.flatMap((x, i) => (EMOTIONS.includes(x) || x === 'late' ? [['HINCRBY', 'named', `${r.lang}|${list[i][1]}|${x}`, 1]] : [])).concat([['HINCRBY', 'named', 'runs', 1]]));
  }
  await many([...(score ? [['ZADD', key, 'GT', score, who], ['EXPIRE', key, 172800]] : []), ['ZINCRBY', `teams:${day}`, points, r.lang], ['EXPIRE', `teams:${day}`, 172800], ['HINCRBY', 'plays', `${r.game}|${r.lang}`, 1], ...count(`end|${r.game}`, ...(r.duel ? ['duelend'] : [])), ['HINCRBY', `m:${day}`, `secs|${r.game}`, Math.min(900, Math.round(secs))]]);
  // Which feelings people acted on rightly while they played. This is the listening test inside the games.
  if (Array.isArray(cues)) { const c = cues.slice(0, 60).filter((x) => Array.isArray(x) && EMOTIONS.includes(x[0]) && (x[1] === 0 || x[1] === 1)); if (c.length) await many(c.map(([e, ok]) => ['HINCRBY', 'cues', `${r.lang}|${e}|${ok ? 'right' : 'wrong'}`, 1])); }
  // Mango Heist also measures how quickly people feel that a voice turned angry: from the first sound until they stopped running.
  if (r.game === 'heist' && Array.isArray(react)) { const t = react.filter((x) => x === -1 || (Number.isInteger(x) && x >= 80 && x <= 3000)).slice(0, 40); if (t.length) await many(t.map((x) => ['HINCRBY', 'react', `${r.lang}|${x === -1 ? 'late' : Math.floor(x / 50) * 50}`, 1])); }
  const mine = { score, more: tidy(more), trace: path(trace), at: Date.now() };
  if (r.duel) { await many([['HSETNX', `duel:${r.duel}:s`, who, JSON.stringify(mine)], ['EXPIRE', `duel:${r.duel}:s`, WEEK]]); return { ...(await board(r.game, session)), duel: await duel(r.duel, session) }; }
  if (!g.once) await many([['SET', `run:${run}`, JSON.stringify({ ...r, who, mine })], ['EXPIRE', `run:${run}`, 7200]]);
  return board(r.game, session);
}

// ---- Challenge a friend. A finished run becomes a challenge: a short code that deals the same voices and the same track to
// everyone who opens it. The first try of each player counts.
const WEEK = 604800, CODE = 'ACDEFHJKLMNPRTUVWXY3479', okCode = (c) => (/^[A-Z0-9]{5}$/.test(c || '') ? c : null);
export const newCode = (n) => Array.from({ length: n }, () => CODE[randomInt(CODE.length)]).join('');
/** Small numbers for the result card, such as the time of a race. Nothing else is kept. */
const tidy = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => ['ms', 'right', 'of', 'place'].includes(k) && Number.isInteger(v) && v >= 0 && v < 1e7));
/** Where the player was, every half second, so that a friend can race against it. */
const path = (t) => (Array.isArray(t) && t.length <= 500 && t.every((n) => Number.isInteger(n) && n >= -9 && n < 1e5) ? t : undefined);
export async function makeDuel(run, session) {
  const r = /^[a-f0-9]{24}$/.test(run || '') && JSON.parse(await one('GET', `run:${run}`) || 'null'); if (!r?.mine || r.who !== whoIs(session)) throw new Stop(404, 'This run is too old. Play again.');
  if (r.made) return { code: r.made }; const code = newCode(5), { game, lang, voices, say, lines, seed } = r;
  await many([['SET', `duel:${code}`, JSON.stringify({ game, lang, voices, say, lines, seed, by: r.who })], ['EXPIRE', `duel:${code}`, WEEK], ['HSETNX', `duel:${code}:s`, r.who, JSON.stringify(r.mine)], ['EXPIRE', `duel:${code}:s`, WEEK], ['SET', `run:${run}`, JSON.stringify({ ...r, made: code })], ['EXPIRE', `run:${run}`, 7200], ...count('duel')]);
  return { code };
}
/** Everyone who played a challenge, the best first. */
export async function duel(code, session) {
  const id = okCode(code), [d, flat] = id ? await many([['GET', `duel:${id}`], ['HGETALL', `duel:${id}:s`]]) : []; if (!d) throw new Stop(404, 'This challenge is over. Start a new one.');
  const o = JSON.parse(d), all = toJson(flat), who = whoIs(session), ids = Object.keys(all), names = ids.length ? await one('MGET', ...ids.map((w) => `nick:${w}`)) : [];
  const players = ids.map((w, i) => ({ name: names[i], score: all[w].score, more: all[w].more, me: w === who, first: w === o.by, trace: w === who ? undefined : all[w].trace })).sort((a, b) => b.score - a.score || (a.more?.ms || 0) - (b.more?.ms || 0));
  return { code: id, game: o.game, lang: o.lang, played: ids.includes(who), players: players.slice(0, 10).map((p, i) => (i < 3 || p.first ? p : { ...p, trace: undefined })) };
}
/** Opens a challenge: a run with the same voices, the same sentences and the same track. */
export async function joinDuel(code, session) {
  const table = await duel(code, session); if (table.played) return { duel: table };
  return { duel: table, ...(await ticket(JSON.parse(await one('GET', `duel:${table.code}`)), session, { duel: table.code })) };
}
/** Several challenges at once, for the list of a player's own. */
export const duels = (codes, session) => Promise.all(codes.slice(0, 6).map((c) => duel(c, session).then(({ players, ...d }) => ({ ...d, players: players.map(({ trace, ...p }) => p) }), () => null))).then((x) => x.filter(Boolean));
/** How often people acted rightly on each feeling inside the games. */
export async function cued() { const out = {}; for (const [k, n] of Object.entries(toObject(await one('HGETALL', 'cues')))) { const [l, e, x] = k.split('|'); ((out[l] ||= {})[e] ||= { right: 0, wrong: 0 })[x] += n; } return out; }
/** A nickname is shown to everyone, so Prism looks at it first. */
export async function rename(session, nick) {
  const name = String(nick || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .\u200c\u200d-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if ([...name].length < 2) throw new Stop(400, 'Use at least two letters.');
  if ((name.match(/\p{N}/gu) || []).length > 4) throw new Stop(400, 'Please do not use a phone number as a nickname.');
  if (!(await niceName(name))) throw new Stop(422, 'Choose another nickname.');
  await many([['SET', `nick:${whoIs(session)}`, name], ['EXPIRE', `nick:${whoIs(session)}`, 604800], ...count('name')]);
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
/** The Daily Challenge: how often each feeling was named right within a few seconds. */
export async function namedRight() {
  const all = toObject(await one('HGETALL', 'named')), out = {}; for (const [k, n] of Object.entries(all)) { const [l, e, x] = k.split('|'); if (!e) continue; const o = ((out[l] ||= {})[e] ||= { n: 0, right: 0, as: {} }); o.n += n; if (x === e) o.right += n; else o.as[x] = (o.as[x] || 0) + n; }
  return { runs: all.runs || 0, langs: out };
}
