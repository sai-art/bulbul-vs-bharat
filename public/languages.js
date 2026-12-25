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
// Checked wording for the languages the team reads. A machine translation once turned "What is this voice
// feeling?" into "How is this voice?", so these never come from the translator.
export const BY_HAND = {
  te: { feelQ: 'ఈ గొంతులో ఏ భావం వినిపిస్తోంది?', whoQ: 'మాట్లాడింది ఎవరు?', person: 'మనిషి', ai: 'బుల్బుల్ (AI)', reveal: 'జవాబు చూపించు', next: 'తర్వాతి గొంతు', again: 'మళ్ళీ వినండి', record: 'రికార్డింగ్ మొదలుపెట్టండి', stop: 'రికార్డింగ్ ఆపండి', redo: 'మళ్ళీ రికార్డ్ చేయండి', send: 'నా గొంతు పంపండి', another: 'ఇంకో వాక్యం ఇవ్వండి', adult: 'నాకు 18 ఏళ్ళు నిండాయి.', consent: 'ఇది నా సొంత గొంతు. మాటలు సరిచూడటానికి Sarvam దీన్ని వాడవచ్చు. ఆటగాళ్ళు నా పేరు లేకుండా దీన్ని వినవచ్చు. నేను దీన్ని తొలగించవచ్చు.' },
  hi: { feelQ: 'इस आवाज़ में कौन सी भावना है?', whoQ: 'कौन बोल रहा है?', person: 'इंसान', ai: 'बुलबुल (AI)', reveal: 'जवाब दिखाओ', next: 'अगली आवाज़', again: 'फिर से सुनें', record: 'रिकॉर्डिंग शुरू करें', stop: 'रिकॉर्डिंग रोकें', redo: 'फिर से रिकॉर्ड करें', send: 'मेरी आवाज़ भेजें', another: 'दूसरी लाइन दें', adult: 'मेरी उम्र 18 साल या उससे ज़्यादा है।', consent: 'यह मेरी अपनी आवाज़ है। शब्द जाँचने के लिए Sarvam इसे इस्तेमाल कर सकता है। खिलाड़ी इसे मेरे नाम के बिना सुन सकते हैं। मैं इसे हटा सकता/सकती हूँ।' }
};
// Instructions a player must understand. Sarvam Translate writes them in each language during setup.
export const WORDS = {
  feelQ: 'Which feeling do you hear in this voice?',
  whoQ: 'Who spoke, a person or an AI?',
  person: 'A person',
  ai: 'Bulbul, the AI',
  reveal: 'Show the answer',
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
