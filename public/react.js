// The bulbul listens while you type. A small list of common words and signs, read on the phone, moves its face before anything
// is sent. It is only a reaction: Sarvam Prism decides the real feeling once the line is sent.
const SIGNS = [
  ['angry', /😠|😡|🤬|\b(angry|hate|stupid|idiot|shut up|furious|annoy\w*|worst)\b|gussa|kopam|కోపం|గుస్స|गुस्सा|नफ़?रत|கோபம்|ಕೋಪ|ദേഷ്യം|রাগ|राग|ગુસ્સો|ਗੁੱਸਾ|ରାଗ/i],
  ['sad', /😢|😭|😔|💔|\b(sad|sorry|miss(ing)? you|cry\w*|lonely|lost|tired|alone)\b|dukh|baadha|బాధ|दुख|दुःख|रो(ना|या|यी)|சோகம்|ದುಃಖ|സങ്കടം|দুঃখ|દુઃખ|ਦੁੱਖ|ଦୁଃଖ/i],
  ['fear', /😨|😱|👻|\b(scared|afraid|ghost|help me|danger\w*|scary|snake)\b|\bdar\b|bhayam|భయం|डर|भीती|பயம்|ಭಯ|പേടി|ভয়|ડર|ਡਰ|ଭୟ/i],
  ['happy', /😀|😁|😂|😄|😊|😍|🥰|❤|🎉|🥳|\b(love|happy|yay|won|win|great|thank\w*|congrat\w*|party|awesome|lol|haha\w*|good)\b|prema|pyaar|khush|సంతోష|ప్రేమ|ఇష్టం|గెలిచ|खुश|प्यार|प्रेम|आनंद|மகிழ்ச்சி|காதல்|ಸಂತೋಷ|ಪ್ರೀತಿ|സന്തോഷം|ഇഷ്ട|আনন্দ|ভালোবাস|ખુશ|પ્રેમ|ਖੁਸ਼|ਪਿਆਰ|ଖୁସି|ଭଲପାଏ/i],
  ['confused', /🤔|😕|\?|\b(what|why|how|where|who|confus\w*)\b|\b(kya|kyun|enduku|ela|enti)\b/i]
];
export const guessMood = (text) => { const s = String(text || ''); if (!s.trim()) return null; if (/!{2,}/.test(s) && s === s.toUpperCase() && /[A-Z]{4}/.test(s)) return 'angry'; return SIGNS.find(([, r]) => r.test(s))?.[0] || 'still'; };
/** Calls `on(feeling)` while someone types, and `on(null)` when the box is empty again. */
export function whileTyping(input, on) { let last = null; input.addEventListener('input', () => { const m = guessMood(input.value); if (m !== last) { last = m; on(m); } }); }
