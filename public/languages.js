// Names shown to players. Order of the feelings: happy, sad, angry, fear, confused.
export const FEELINGS = ['happy', 'sad', 'angry', 'fear', 'confused'];
export const LANGUAGES = {
  te: { name: 'తెలుగు', english: 'Telugu', feelings: ['సంతోషం', 'బాధ', 'కోపం', 'భయం', 'అయోమయం'] },
  tenglish: { name: 'Telugu + English', english: 'Telugu + English', feelings: ['సంతోషం', 'బాధ', 'కోపం', 'భయం', 'అయోమయం'], ui: 'te' },
  hi: { name: 'हिन्दी', english: 'Hindi', feelings: ['खुशी', 'दुख', 'गुस्सा', 'डर', 'उलझन'] },
  hinglish: { name: 'Hinglish', english: 'Hindi + English', feelings: ['खुशी', 'दुख', 'गुस्सा', 'डर', 'उलझन'], ui: 'hi' },
  ta: { name: 'தமிழ்', english: 'Tamil', feelings: ['மகிழ்ச்சி', 'சோகம்', 'கோபம்', 'பயம்', 'குழப்பம்'] },
  kn: { name: 'ಕನ್ನಡ', english: 'Kannada', feelings: ['ಸಂತೋಷ', 'ದುಃಖ', 'ಕೋಪ', 'ಭಯ', 'ಗೊಂದಲ'] },
  ml: { name: 'മലയാളം', english: 'Malayalam', feelings: ['സന്തോഷം', 'സങ്കടം', 'ദേഷ്യം', 'പേടി', 'ആശയക്കുഴപ്പം'] },
  bn: { name: 'বাংলা', english: 'Bengali', feelings: ['আনন্দ', 'দুঃখ', 'রাগ', 'ভয়', 'বিভ্রান্তি'] },
  mr: { name: 'मराठी', english: 'Marathi', feelings: ['आनंद', 'दुःख', 'राग', 'भीती', 'गोंधळ'] },
  gu: { name: 'ગુજરાતી', english: 'Gujarati', feelings: ['ખુશી', 'દુઃખ', 'ગુસ્સો', 'ડર', 'મૂંઝવણ'] },
  pa: { name: 'ਪੰਜਾਬੀ', english: 'Punjabi', feelings: ['ਖੁਸ਼ੀ', 'ਦੁੱਖ', 'ਗੁੱਸਾ', 'ਡਰ', 'ਉਲਝਣ'] },
  od: { name: 'ଓଡ଼ିଆ', english: 'Odia', feelings: ['ଖୁସି', 'ଦୁଃଖ', 'ରାଗ', 'ଭୟ', 'ଦ୍ୱନ୍ଦ୍ୱ'] },
  en: { name: 'English', english: 'English', feelings: null }
};
// Instructions a player must understand. Sarvam Translate writes them in each language during setup.
export const WORDS = {
  feelQ: 'What is this voice feeling?',
  whoQ: 'Who is speaking?',
  person: 'A person',
  ai: 'Bulbul, the AI',
  reveal: 'Show me who it was',
  next: 'Next voice',
  again: 'Hear it again',
  record: 'Start recording',
  stop: 'Stop recording',
  redo: 'Record again',
  send: 'Send my voice',
  another: 'Give me another line',
  adult: 'I am 18 or older.',
  consent: 'This is my own voice. Sarvam may process it to check the words, and players may hear it without my name. I can delete it.'
};
