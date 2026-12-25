// The five emotions, the languages and the lines. The same four lines appear in every
// language so that results can be compared across languages.
export const EMOTIONS = ['happy', 'sad', 'angry', 'fear', 'confused'];
export const TAGS = { happy: '<happy>', sad: '<sad>', angry: '<angry>', fear: '<fear>', confused: '<confused>' };

const V = (code, voice, stt = 'transcribe') => ({ code, voice, stt });
export const LANGS = {
  te: V('te-IN', 'kavitha_te_narration'),
  tenglish: V('te-IN', 'kavitha_te_narration', 'codemix'),
  hi: V('hi-IN', 'roopa_hi_companion'),
  hinglish: V('hi-IN', 'roopa_hi_companion', 'codemix'),
  ta: V('ta-IN', 'gokul_ta_narration'),
  kn: V('kn-IN', 'suchitra_kn_narration'),
  ml: V('ml-IN', 'roopa_hi_companion'),
  bn: V('bn-IN', 'bimal_bn_suspense'),
  mr: V('mr-IN', 'mrunal_mr_narration'),
  gu: V('gu-IN', 'roopa_hi_companion'),
  pa: V('pa-IN', 'harpreet_pa_narration'),
  od: V('od-IN', 'roopa_hi_companion'),
  en: V('en-IN', 'aparna_en_companion')
};

const L = (id, lang, text, roman) => ({ id, lang, text, roman });
export const LINES = [
  L('te-came', 'te', 'అయితే, నువ్వు వచ్చేశావు.', 'Ayithe, nuvvu vachesavu.'),
  L('te-tomorrow', 'te', 'సరే, రేపు మాట్లాడదాం.', 'Sare, repu matladadam.'),
  L('te-who', 'te', 'ఇది నీకు ఎవరు చెప్పారు?', 'Idi neeku evaru chepparu?'),
  L('te-photo', 'te', 'ఈ ఫోటో నేను చూశాను.', 'Ee photo nenu choosanu.'),
  L('hi-came', 'hi', 'अच्छा, तो तुम आ गए।', 'Achha, toh tum aa gaye.'),
  L('hi-tomorrow', 'hi', 'ठीक है, कल बात करते हैं।', 'Theek hai, kal baat karte hain.'),
  L('hi-who', 'hi', 'ये तुम्हें किसने बताया?', 'Ye tumhe kisne bataya?'),
  L('hi-photo', 'hi', 'ये फ़ोटो मैंने देखी है।', 'Ye photo maine dekhi hai.'),
  L('ta-came', 'ta', 'அப்போ, நீ வந்துட்ட.', 'Appo, nee vandhutta.'),
  L('ta-tomorrow', 'ta', 'சரி, நாளைக்கு பேசலாம்.', 'Sari, naalaikku pesalaam.'),
  L('ta-who', 'ta', 'இதை உனக்கு யார் சொன்னாங்க?', 'Idhai unakku yaar sonnaanga?'),
  L('ta-photo', 'ta', 'இந்த போட்டோவை நான் பார்த்தேன்.', 'Indha photovai naan paarthen.'),
  L('kn-came', 'kn', 'ಹಾಗಾದ್ರೆ, ನೀನು ಬಂದೆ.', 'Haagaadre, neenu bande.'),
  L('kn-tomorrow', 'kn', 'ಸರಿ, ನಾಳೆ ಮಾತಾಡೋಣ.', 'Sari, naale maataadona.'),
  L('kn-who', 'kn', 'ಇದನ್ನು ನಿನಗೆ ಯಾರು ಹೇಳಿದರು?', 'Idannu ninage yaaru helidaru?'),
  L('kn-photo', 'kn', 'ಈ ಫೋಟೋ ನಾನು ನೋಡಿದ್ದೇನೆ.', 'Ee photo naanu nodiddene.'),
  L('ml-came', 'ml', 'അപ്പോൾ, നീ വന്നു.', 'Appol, nee vannu.'),
  L('ml-tomorrow', 'ml', 'ശരി, നാളെ സംസാരിക്കാം.', 'Shari, naale samsaarikkaam.'),
  L('ml-who', 'ml', 'ഇത് നിന്നോട് ആരാ പറഞ്ഞത്?', 'Ithu ninnodu aaraa paranjathu?'),
  L('ml-photo', 'ml', 'ഈ ഫോട്ടോ ഞാൻ കണ്ടിട്ടുണ്ട്.', 'Ee photo njaan kandittundu.'),
  L('bn-came', 'bn', 'তাহলে, তুমি এসে গেছ।', 'Tahole, tumi eshe gecho.'),
  L('bn-tomorrow', 'bn', 'ঠিক আছে, কাল কথা হবে।', 'Thik ache, kal kotha hobe.'),
  L('bn-who', 'bn', 'এটা তোমাকে কে বলেছে?', 'Eta tomake ke boleche?'),
  L('bn-photo', 'bn', 'এই ছবিটা আমি দেখেছি।', 'Ei chobita ami dekhechi.'),
  L('mr-came', 'mr', 'अच्छा, तुम्ही आलात तर.', 'Achha, tumhi aalaat tar.'),
  L('mr-tomorrow', 'mr', 'ठीक आहे, उद्या बोलूया.', 'Theek aahe, udya boluya.'),
  L('mr-who', 'mr', 'हे तुला कोणी सांगितलं?', 'He tula koni sangitla?'),
  L('mr-photo', 'mr', 'हा फोटो मी पाहिला आहे.', 'Ha photo mi pahila aahe.'),
  L('gu-came', 'gu', 'અચ્છા, તો તમે આવી ગયા.', 'Achha, to tame aavi gaya.'),
  L('gu-tomorrow', 'gu', 'ઠીક છે, કાલે વાત કરીએ.', 'Theek chhe, kaale vaat kariye.'),
  L('gu-who', 'gu', 'આ તમને કોણે કહ્યું?', 'Aa tamne kone kahyu?'),
  L('gu-photo', 'gu', 'આ ફોટો મેં જોયો છે.', 'Aa photo me joyo chhe.'),
  L('pa-came', 'pa', 'ਅੱਛਾ, ਤਾਂ ਤੁਸੀਂ ਆ ਗਏ।', 'Achha, taan tusi aa gaye.'),
  L('pa-tomorrow', 'pa', 'ਠੀਕ ਹੈ, ਕੱਲ੍ਹ ਗੱਲ ਕਰਦੇ ਹਾਂ।', 'Theek hai, kallh gall karde haan.'),
  L('pa-who', 'pa', 'ਇਹ ਤੁਹਾਨੂੰ ਕਿਸਨੇ ਦੱਸਿਆ?', 'Eh tuhanu kisne dassiya?'),
  L('pa-photo', 'pa', 'ਇਹ ਫੋਟੋ ਮੈਂ ਦੇਖੀ ਹੈ।', 'Eh photo main dekhi hai.'),
  L('od-came', 'od', 'ଆଚ୍ଛା, ତୁମେ ଆସିଗଲ।', 'Achha, tume asigala.'),
  L('od-tomorrow', 'od', 'ଠିକ୍ ଅଛି, କାଲି କଥା ହେବା।', 'Thik achhi, kali katha heba.'),
  L('od-who', 'od', 'ଏହା ତୁମକୁ କିଏ କହିଲା?', 'Eha tumaku kie kahila?'),
  L('od-photo', 'od', 'ଏହି ଫଟୋ ମୁଁ ଦେଖିଛି।', 'Ehi photo mun dekhichhi.'),
  L('en-came', 'en', 'So, you are here.', ''),
  L('en-tomorrow', 'en', 'Okay, we will talk tomorrow.', ''),
  L('en-who', 'en', 'Who told you this?', ''),
  L('en-photo', 'en', 'I have seen this photo.', ''),
  L('tl-result', 'tenglish', 'Result వచ్చేసింది.', 'Result vachesindi.'),
  L('tl-boss', 'tenglish', 'Boss నీ గురించి అడిగారు.', 'Boss nee gurinchi adigaru.'),
  L('tl-phone', 'tenglish', 'నీ phone నా దగ్గర ఉంది.', 'Nee phone naa daggara undi.'),
  L('hl-result', 'hinglish', 'Result आ गया है।', 'Result aa gaya hai.'),
  L('hl-boss', 'hinglish', 'Boss तुम्हारे बारे में पूछ रहे थे।', 'Boss tumhare baare mein pooch rahe the.'),
  L('hl-phone', 'hinglish', 'तुम्हारा phone मेरे पास है।', 'Tumhara phone mere paas hai.')
];
// Three sentences that professional actors also speak in SUBESCO, an open Bangla corpus. The AI acts the same words, so the
// comparison is matched. The corpus has no "confused", so these lines use four feelings. Players are not asked to record them.
const FOUR = ['happy', 'sad', 'angry', 'fear'];
LINES.push(
  { ...L('bn-s7', 'bn', 'এখন প্রশ্ন করা যাবে না।', 'Ekhon proshno kora jabe na.'), matched: 'subesco', emotions: FOUR },
  { ...L('bn-s8', 'bn', 'দরজার বাইরে কুকুরটি দাঁড়িয়ে আছে।', 'Dorjar baire kukurti dariye ache.'), matched: 'subesco', emotions: FOUR },
  { ...L('bn-s9', 'bn', 'একদিন পরেই তার বিয়ে।', 'Ekdin porei tar biye.'), matched: 'subesco', emotions: FOUR }
);
export const lineById = (id) => LINES.find((l) => l.id === id);

export function voiceFor(lang) {
  try {
    const v = JSON.parse(process.env.VOICES || '{}')[lang];
    if (v) return v;
  } catch { /* a badly typed VOICES value falls back to the default voice */ }
  return LANGS[lang].voice;
}
// Fewer guesses than this and the map says "more guesses needed" instead of a percentage.
export const MIN_GUESSES = 10;
// Rematch: when people beat Bulbul on a feeling, it tries again in two other ways and players decide.
// The expressive model ignores temperature, so a second try changes speed and pitch, or the voice.
const MOOD = { happy: { pace: 1.1, pitch: 0.06 }, sad: { pace: 0.85, pitch: -0.06 }, angry: { pace: 1.12, pitch: 0.04 }, fear: { pace: 1.15, pitch: 0.08 }, confused: { pace: 0.9, pitch: 0.04 } };
const SECOND_VOICE = { te: 'tarun_te_narration', tenglish: 'tarun_te_narration', hi: 'simran_hi_conversation', hinglish: 'simran_hi_conversation', mr: 'mukul_mr_stories', en: 'simran_en_therapist' };
export const TAKES = [
  { name: 'Standard', settings: () => ({}) },
  { name: 'New pace and pitch', settings: (emotion) => MOOD[emotion] },
  { name: 'Another voice', settings: (emotion, lang) => ({ speaker: SECOND_VOICE[lang] || 'shubh_enhi_companion' }) }
];
// The demo film's narrator. Only these lines can be spoken, so the page cannot be used to voice anything else.
export const NARRATOR = 'shubh_en_narration';
export const NARRATION = [
  'AI voices now promise real feeling. But a machine cannot tell you if that is true. Only people can.',
  'So here is one ordinary line, in five feelings.',
  'In Bulbul versus भारत, you hear one voice. You guess the feeling. Then you guess who spoke: a person, or the AI.',
  'Real people act the same lines too. So the AI is measured against human acting, and not against another machine.',
  'And when people win, Bulbul has to try again. Players decide which version works.',
  'Ten Indian languages, and English. Five Sarvam tools. One question.',
  'Can you feel what an AI feels?'
];
// One quick rating per voice, given before the answer is shown. The question rotates, so each voice costs one tap.
export const RATINGS = ['natural', 'clear', 'stress'];
export const REASONS = ['robotic', 'feeling', 'pauses', 'words', 'emphasis', 'perfect', 'other'];
// The public report needs at least this many guesses.
export const MIN_REPORT = 50;
