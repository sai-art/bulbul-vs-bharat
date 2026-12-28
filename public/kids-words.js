// What the Kids Zone teaches: twelve picture words in eleven languages, and two short stories of our own. The server reads this file
// too, so a voice can only be made for a line that is written here.
export const PICTURES = { cat: '🐱', dog: '🐶', cow: '🐄', fish: '🐟', sun: '☀️', tree: '🌳', flower: '🌸', milk: '🥛', water: '💧', house: '🏠', book: '📖', mango: '🥭' };
const LIST = {
  en: 'cat|dog|cow|fish|sun|tree|flower|milk|water|house|book|mango',
  hi: 'बिल्ली|कुत्ता|गाय|मछली|सूरज|पेड़|फूल|दूध|पानी|घर|किताब|आम',
  te: 'పిల్లి|కుక్క|ఆవు|చేప|సూర్యుడు|చెట్టు|పువ్వు|పాలు|నీళ్లు|ఇల్లు|పుస్తకం|మామిడి',
  ta: 'பூனை|நாய்|பசு|மீன்|சூரியன்|மரம்|பூ|பால்|தண்ணீர்|வீடு|புத்தகம்|மாம்பழம்',
  kn: 'ಬೆಕ್ಕು|ನಾಯಿ|ಹಸು|ಮೀನು|ಸೂರ್ಯ|ಮರ|ಹೂವು|ಹಾಲು|ನೀರು|ಮನೆ|ಪುಸ್ತಕ|ಮಾವಿನ ಹಣ್ಣು',
  ml: 'പൂച്ച|നായ|പശു|മീൻ|സൂര്യൻ|മരം|പൂവ്|പാൽ|വെള്ളം|വീട്|പുസ്തകം|മാമ്പഴം',
  bn: 'বিড়াল|কুকুর|গরু|মাছ|সূর্য|গাছ|ফুল|দুধ|জল|বাড়ি|বই|আম',
  mr: 'मांजर|कुत्रा|गाय|मासा|सूर्य|झाड|फूल|दूध|पाणी|घर|पुस्तक|आंबा',
  gu: 'બિલાડી|કૂતરો|ગાય|માછલી|સૂરજ|ઝાડ|ફૂલ|દૂધ|પાણી|ઘર|પુસ્તક|કેરી',
  pa: 'ਬਿੱਲੀ|ਕੁੱਤਾ|ਗਾਂ|ਮੱਛੀ|ਸੂਰਜ|ਰੁੱਖ|ਫੁੱਲ|ਦੁੱਧ|ਪਾਣੀ|ਘਰ|ਕਿਤਾਬ|ਅੰਬ',
  od: 'ବିଲେଇ|କୁକୁର|ଗାଈ|ମାଛ|ସୂର୍ଯ୍ୟ|ଗଛ|ଫୁଲ|କ୍ଷୀର|ପାଣି|ଘର|ବହି|ଆମ୍ବ'
};
export const KEYS = Object.keys(PICTURES);
export const PICTURE_WORDS = Object.fromEntries(Object.entries(LIST).map(([l, s]) => [l, Object.fromEntries(s.split('|').map((w, i) => [KEYS[i], w]))]));
export const LETTERS = { en: 'ABDEGHKMRST', hi: 'अआकगचजतदपमर', mr: 'अआकगचजतदपमर', te: 'అఆకగచజతదపమర', ta: 'அஆகசடதபமயரல', kn: 'ಅಆಕಗಚಜತದಪಮರ', ml: 'അആകഗചജതദപമര', bn: 'অআকগচজতদপমর', gu: 'અઆકગચજતદપમર', pa: 'ਅਕਗਚਜਤਦਪਮਰਲ', od: 'ଅଆକଗଚଜତଦପମର' };

/** Each page: a picture, the feeling of the voice, and what can happen next as [page, label]. The texts are below, in the same order. */
export const STORIES = {
  mango: { art: '🥭', pages: { a: ['🥭🧒', 'happy', ['b', 'c']], b: ['🌳😊', 'happy', []], c: ['😟', 'sad', ['d', 'e']], d: ['🫓😊', 'happy', []], e: ['🏫😊', 'happy', []] } },
  fly: { art: '🐦', pages: { a: ['🐦🌿', 'fear', ['b', 'c']], b: ['🍃🐦', 'happy', ['d']], c: ['🐦🐦', 'happy', ['d']], d: ['🌳🎶', 'happy', []] } }
};
export const STORY_WORDS = {
  en: {
    mango: { t: 'One sweet mango', a: 'Meenu has one sweet mango. Her friend Ravi forgot his lunch today. What should Meenu do?', b: 'Ravi smiles a big smile. They eat the mango together under the tree. It tastes even sweeter!', c: 'The mango is all gone. Ravi looks sad. What should Meenu do now?', d: 'Ravi says, thank you! The next day he brings two mangoes, one for each of them.', e: 'The teacher finds some lunch for Ravi. Asking for help was a kind thing to do.', pick: { b: 'Share the mango', c: 'Eat it quickly', d: 'Say sorry and share her roti', e: 'Ask the teacher for help' } },
    fly: { t: 'The first flight', a: 'A little bulbul stands on a branch. Today is her first flight, and the ground looks far away. What should she do?', b: 'In, and out. Her heart is calm now. One, two, three, jump! The wind holds her little wings.', c: 'Mother says, I am right here. They jump together, and the little wings open wide!', d: 'The whole garden sings for her. She was afraid, and she still tried. That is being brave.', pick: { b: 'Take a slow breath', c: 'Ask mother to fly with her', d: 'Fly on' } }
  },
  hi: {
    mango: { t: 'एक मीठा आम', a: 'मीनू के पास एक मीठा आम है। उसका दोस्त रवि आज अपना खाना भूल गया। मीनू को क्या करना चाहिए?', b: 'रवि खिलखिलाकर हँसता है। दोनों पेड़ के नीचे साथ में आम खाते हैं। आम और भी मीठा लगता है!', c: 'आम खत्म हो गया। रवि उदास है। अब मीनू क्या करे?', d: 'रवि कहता है, धन्यवाद! अगले दिन वह दो आम लाता है, दोनों के लिए एक-एक।', e: 'टीचर रवि के लिए खाना ढूँढ लाती हैं। मदद माँगना भी एक अच्छा काम था।', pick: { b: 'आम बाँटकर खाए', c: 'जल्दी से खुद खा ले', d: 'सॉरी कहे और अपनी रोटी बाँटे', e: 'टीचर से मदद माँगे' } },
    fly: { t: 'पहली उड़ान', a: 'एक छोटी बुलबुल डाल पर बैठी है। आज उसकी पहली उड़ान है, और ज़मीन बहुत दूर लगती है। वह क्या करे?', b: 'साँस अंदर, साँस बाहर। अब मन शांत है। एक, दो, तीन, कूदो! हवा उसके छोटे पंख थाम लेती है।', c: 'माँ कहती है, मैं यहीं हूँ। दोनों साथ कूदती हैं, और छोटे पंख खुल जाते हैं!', d: 'पूरा बगीचा उसके लिए गाता है। उसे डर लगा, फिर भी उसने कोशिश की। यही बहादुरी है।', pick: { b: 'धीरे से साँस ले', c: 'माँ से साथ उड़ने को कहे', d: 'आगे उड़े' } }
  },
  te: {
    mango: { t: 'ఒక తియ్యని మామిడి', a: 'మీను దగ్గర ఒక తియ్యని మామిడి పండు ఉంది. తన ఫ్రెండ్ రవి ఈరోజు లంచ్ మర్చిపోయాడు. మీను ఏం చేయాలి?', b: 'రవి పెద్దగా నవ్వాడు. ఇద్దరూ చెట్టు కింద కూర్చుని మామిడి పండు తిన్నారు. ఇంకా తియ్యగా ఉంది!', c: 'మామిడి పండు అయిపోయింది. రవి బాధగా ఉన్నాడు. ఇప్పుడు మీను ఏం చేయాలి?', d: 'రవి థ్యాంక్యూ అన్నాడు! మరుసటి రోజు రెండు మామిడి పండ్లు తెచ్చాడు, ఇద్దరికీ ఒక్కొక్కటి.', e: 'టీచర్ రవికి లంచ్ తెచ్చి ఇచ్చారు. సహాయం అడగడం కూడా మంచి పనే.', pick: { b: 'మామిడి పండు పంచుకోవాలి', c: 'గబగబా తానే తినేయాలి', d: 'సారీ చెప్పి తన రొట్టె పంచాలి', e: 'టీచర్‌ని సహాయం అడగాలి' } },
    fly: { t: 'మొదటిసారి ఎగరడం', a: 'ఒక చిన్న బుల్‌బుల్ కొమ్మ మీద ఉంది. ఈరోజు మొదటిసారి ఎగరాలి, నేల చాలా దూరంగా కనిపిస్తోంది. తను ఏం చేయాలి?', b: 'గాలి లోపలికి, బయటికి. ఇప్పుడు మనసు ప్రశాంతంగా ఉంది. ఒకటి, రెండు, మూడు, దూకు! గాలి తన చిన్న రెక్కలను పట్టుకుంది.', c: 'అమ్మ అంది, నేను ఇక్కడే ఉన్నాను. ఇద్దరూ కలిసి దూకారు, చిన్న రెక్కలు విప్పుకున్నాయి!', d: 'తోట అంతా తన కోసం పాడింది. భయం వేసినా ప్రయత్నించింది. అదే ధైర్యం.', pick: { b: 'నెమ్మదిగా ఊపిరి తీసుకోవాలి', c: 'అమ్మను తోడు రమ్మని అడగాలి', d: 'ఇంకా ఎగరాలి' } }
  }
};
/** The lines of Take a Break and of the Kids Zone that Bulbul can say. */
export const SPOKEN = ['kd1', 'kd2', 'kd3', 'kd4', 'kd5', 'kdRep', 'kdY', 'kdN', 'kdBr', 'rsIn', 'rsOut', ...['rsM', 'rsC', 'rsF', 'rsE'].flatMap((k) => [k + 1, k + 2, k + 3]), 'rsOk'];
