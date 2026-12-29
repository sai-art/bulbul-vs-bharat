// The contents of the quick games. The server reads this file too, so a voice can only be made for a line that is written here.
/** Typing Terror. Each line: what the player types, in English letters so that every keyboard can do it, and what Bulbul says. */
export const TYPING = {
  en: ['Who ate my samosa', 'My phone has one percent left', 'The auto meter runs faster than the auto', 'Mummy said five minutes, fifty minutes ago', 'I will start my diet on Monday, after lunch', 'The network came, saw my exam, and left again', 'Ten tiny tigers tried to type on a tablet', 'Six sleepy sheep shared seven spicy samosas on Sunday'].map((s) => [s, s]),
  hi: [['Mera samosa kisne khaya', 'मेरा समोसा किसने खाया?'], ['Phone mein sirf ek percent bacha hai', 'फोन में सिर्फ एक परसेंट बचा है।'], ['Auto ka meter auto se tez bhaagta hai', 'ऑटो का मीटर ऑटो से तेज़ भागता है।'], ['Mummy ne kaha tha paanch minute, pachaas minute pehle', 'मम्मी ने कहा था पाँच मिनट, पचास मिनट पहले।'], ['Diet kal se pakka, aaj toh biryani hai', 'डाइट कल से पक्का, आज तो बिरयानी है।'], ['Network aaya, exam dekha, aur wapas chala gaya', 'नेटवर्क आया, एग्ज़ाम देखा, और वापस चला गया।'], ['Chaar chatur chuhe chai ki chhat par chadhe', 'चार चतुर चूहे चाय की छत पर चढ़े।'], ['Kal karoon ya parson karoon, soch kar batata hoon narson', 'कल करूँ या परसों करूँ, सोच कर बताता हूँ नरसों।']],
  te: [['Naa samosa evaru tinnaru', 'నా సమోసా ఎవరు తిన్నారు?'], ['Phone lo okka percent matrame undi', 'ఫోన్‌లో ఒక్క పర్సెంట్ మాత్రమే ఉంది.'], ['Auto kante auto meter fast ga parigedutundi', 'ఆటో కంటే ఆటో మీటర్ ఫాస్ట్‌గా పరిగెడుతుంది.'], ['Amma aidu nimishalu antundi, yabhai nimishalu avutundi', 'అమ్మ ఐదు నిమిషాలు అంటుంది, యాభై నిమిషాలు అవుతుంది.'], ['Diet repati nundi pakka, ee roju matram biryani', 'డైట్ రేపటి నుండి పక్కా, ఈ రోజు మాత్రం బిర్యానీ.'], ['Network vachindi, exam chusindi, vellipoyindi', 'నెట్‌వర్క్ వచ్చింది, ఎగ్జామ్ చూసింది, వెళ్ళిపోయింది.'], ['Nalla nakka nalugu nallulani navvinchindi', 'నల్ల నక్క నాలుగు నల్లులని నవ్వించింది.'], ['Repu chestha, ellundi chestha, leda malli repu chestha', 'రేపు చేస్తా, ఎల్లుండి చేస్తా, లేదా మళ్ళీ రేపు చేస్తా.']]
};
/** Bluff Master. Two things that are true, then the bluff, then why it is one. Only well-known facts. The game mixes the order. */
export const BLUFF = {
  en: [
    ['An octopus has three hearts.', 'Honey can stay good for many years.', 'A goldfish forgets everything after three seconds.', 'Goldfish can remember things for months.'],
    ['For a scientist, a banana is a berry.', 'On Venus, one day is longer than one year.', 'You can see the Great Wall of China from the Moon.', 'From the Moon, no wall can be seen with bare eyes.'],
    ['Chess has its roots in India.', 'Srinagar has a post office on a boat.', 'India has thirty-five states.', 'India has 28 states and 8 union territories.'],
    ['Sharks lived on Earth before trees did.', 'Butterflies taste with their feet.', 'All bats are blind.', 'Bats can see, and many see well.'],
    ['The unicorn is the national animal of Scotland.', 'Snakes have no eyelids.', 'The colour red makes a bull angry.', 'Bulls cannot see red well. The moving cloth excites them.'],
    ['The river dolphin is India’s national aquatic animal.', 'Mawsynram in Meghalaya is one of the wettest places on Earth.', 'The mango flower is India’s national flower.', 'The national flower is the lotus. The mango is the national fruit.'],
    ['An elephant cannot jump.', 'Sea otters hold hands while they sleep.', 'A camel keeps water in its hump.', 'The hump holds fat, not water.'],
    ['Sunlight needs about eight minutes to reach us.', 'Sound travels faster in water than in air.', 'Lightning never strikes the same place twice.', 'Tall buildings are struck many times a year.'],
    ['The smallest bone in your body is in your ear.', 'Fingernails grow faster than toenails.', 'We use only ten percent of our brain.', 'We use all parts of the brain.'],
    ['The word shampoo comes from India.', 'Snakes and Ladders began in India.', 'Potatoes first grew in India.', 'Potatoes came from South America.']
  ],
  hi: [
    ['ऑक्टोपस के तीन दिल होते हैं।', 'शहद कई सालों तक ठीक रह सकता है।', 'सुनहरी मछली तीन सेकंड में सब भूल जाती है।', 'सुनहरी मछली महीनों तक याद रख सकती है।'],
    ['विज्ञान की नज़र में केला एक बेरी है।', 'शुक्र ग्रह पर एक दिन, एक साल से लंबा होता है।', 'चीन की दीवार चाँद से दिखती है।', 'चाँद से कोई दीवार नंगी आँखों से नहीं दिखती।'],
    ['शतरंज की जड़ें भारत में हैं।', 'श्रीनगर में एक डाकघर नाव पर है।', 'भारत में पैंतीस राज्य हैं।', 'भारत में 28 राज्य और 8 केंद्र शासित प्रदेश हैं।'],
    ['शार्क धरती पर पेड़ों से पहले से हैं।', 'तितलियाँ पैरों से स्वाद लेती हैं।', 'सभी चमगादड़ अंधे होते हैं।', 'चमगादड़ देख सकते हैं, कई तो अच्छा देखते हैं।'],
    ['स्कॉटलैंड का राष्ट्रीय पशु यूनिकॉर्न है।', 'साँप की पलकें नहीं होतीं।', 'लाल रंग देखकर साँड को गुस्सा आता है।', 'साँड को लाल रंग ठीक से नहीं दिखता। हिलता कपड़ा उसे उकसाता है।'],
    ['भारत का राष्ट्रीय जलीय जीव नदी की डॉल्फिन है।', 'मेघालय का मौसिनराम दुनिया की सबसे ज़्यादा बारिश वाली जगहों में है।', 'आम का फूल भारत का राष्ट्रीय फूल है।', 'राष्ट्रीय फूल कमल है। आम राष्ट्रीय फल है।'],
    ['हाथी कूद नहीं सकता।', 'समुद्री ऊदबिलाव सोते समय हाथ पकड़ते हैं।', 'ऊँट अपने कूबड़ में पानी रखता है।', 'कूबड़ में चर्बी होती है, पानी नहीं।'],
    ['सूरज की रोशनी को हम तक आने में करीब आठ मिनट लगते हैं।', 'पानी में आवाज़ हवा से तेज़ चलती है।', 'बिजली एक जगह दो बार नहीं गिरती।', 'ऊँची इमारतों पर साल में कई बार बिजली गिरती है।'],
    ['शरीर की सबसे छोटी हड्डी कान में होती है।', 'हाथ के नाखून पैर के नाखूनों से तेज़ बढ़ते हैं।', 'हम दिमाग का सिर्फ दस प्रतिशत इस्तेमाल करते हैं।', 'हम दिमाग के सभी हिस्से इस्तेमाल करते हैं।'],
    ['शैम्पू शब्द भारत से आया है।', 'साँप सीढ़ी का खेल भारत में शुरू हुआ।', 'आलू सबसे पहले भारत में उगा।', 'आलू दक्षिण अमेरिका से आया।']
  ],
  te: [
    ['ఆక్టోపస్‌కి మూడు గుండెలు ఉంటాయి.', 'తేనె చాలా ఏళ్ళ వరకు పాడవదు.', 'గోల్డ్ ఫిష్ మూడు సెకన్లలో అన్నీ మర్చిపోతుంది.', 'గోల్డ్ ఫిష్ నెలల తరబడి గుర్తుపెట్టుకోగలదు.'],
    ['సైన్స్ ప్రకారం అరటిపండు ఒక బెర్రీ.', 'శుక్ర గ్రహం మీద ఒక రోజు, ఒక సంవత్సరం కంటే పెద్దది.', 'చైనా గోడ చంద్రుడి మీద నుంచి కనిపిస్తుంది.', 'చంద్రుడి మీద నుంచి ఏ గోడా కంటికి కనిపించదు.'],
    ['చదరంగం మూలాలు భారతదేశంలో ఉన్నాయి.', 'శ్రీనగర్‌లో పడవ మీద ఒక పోస్టాఫీసు ఉంది.', 'భారతదేశంలో ముప్పై ఐదు రాష్ట్రాలు ఉన్నాయి.', 'మన దేశంలో 28 రాష్ట్రాలు, 8 కేంద్రపాలిత ప్రాంతాలు ఉన్నాయి.'],
    ['భూమి మీద చెట్ల కంటే ముందు షార్క్‌లు ఉన్నాయి.', 'సీతాకోకచిలుకలు కాళ్ళతో రుచి చూస్తాయి.', 'గబ్బిలాలన్నీ గుడ్డివి.', 'గబ్బిలాలు చూడగలవు, చాలా వాటికి చూపు బాగుంటుంది.'],
    ['స్కాట్లాండ్ జాతీయ జంతువు యూనికార్న్.', 'పాములకి కనురెప్పలు ఉండవు.', 'ఎరుపు రంగు చూస్తే ఎద్దుకి కోపం వస్తుంది.', 'ఎద్దుకి ఎరుపు సరిగ్గా కనిపించదు. కదిలే గుడ్డే దాన్ని రెచ్చగొడుతుంది.'],
    ['మన జాతీయ జలచరం నది డాల్ఫిన్.', 'మేఘాలయలోని మౌసిన్‌రామ్‌లో ప్రపంచంలోనే చాలా ఎక్కువ వర్షం పడుతుంది.', 'మామిడి పువ్వు మన జాతీయ పుష్పం.', 'జాతీయ పుష్పం తామర. మామిడి జాతీయ పండు.'],
    ['ఏనుగు గెంతలేదు.', 'సముద్రపు ఆటర్లు నిద్రపోయేటప్పుడు చేతులు పట్టుకుంటాయి.', 'ఒంటె తన మూపురంలో నీళ్ళు దాచుకుంటుంది.', 'మూపురంలో కొవ్వు ఉంటుంది, నీళ్ళు కాదు.'],
    ['సూర్యకాంతి మన దగ్గరికి రావడానికి సుమారు ఎనిమిది నిమిషాలు పడుతుంది.', 'శబ్దం గాలిలో కంటే నీటిలో వేగంగా వెళ్తుంది.', 'పిడుగు ఒకే చోట రెండుసార్లు పడదు.', 'ఎత్తైన భవనాల మీద ఏడాదికి చాలాసార్లు పిడుగు పడుతుంది.'],
    ['మన శరీరంలో అతి చిన్న ఎముక చెవిలో ఉంది.', 'చేతి గోళ్ళు కాలి గోళ్ళ కంటే వేగంగా పెరుగుతాయి.', 'మనం మెదడులో పది శాతమే వాడతాం.', 'మనం మెదడులోని అన్ని భాగాలనూ వాడతాం.'],
    ['షాంపూ అనే మాట భారతదేశం నుంచి వచ్చింది.', 'వైకుంఠపాళి ఆట భారతదేశంలో మొదలైంది.', 'బంగాళాదుంపలు మొదట భారతదేశంలో పండాయి.', 'బంగాళాదుంపలు దక్షిణ అమెరికా నుంచి వచ్చాయి.']
  ]
};
/** What Made That Sound? A picture and the name in English, Hindi and Telugu. Those marked `fx` are free recordings from /sfx. The others are made by noises.js. */
export const SOUNDS = {
  cooker: ['♨️', 'Pressure cooker', 'प्रेशर कुकर', 'ప్రెషర్ కుక్కర్'], train: ['🚆', 'Train horn', 'ट्रेन का हॉर्न', 'రైలు హారన్'], phone: ['☎️', 'Old telephone', 'पुराना टेलीफोन', 'పాత టెలిఫోన్'], cycle: ['🚲', 'Bicycle bell', 'साइकिल की घंटी', 'సైకిల్ బెల్'], cuckoo: ['🐦', 'Cuckoo', 'कोयल', 'కోయిల'], mosquito: ['🦟', 'Mosquito', 'मच्छर', 'దోమ'], heart: ['❤️', 'Heartbeat', 'दिल की धड़कन', 'గుండె చప్పుడు'], balloon: ['🎈', 'Balloon bursting', 'गुब्बारा फूटना', 'బెలూన్ పగలడం'], mixer: ['🥤', 'Kitchen mixer', 'मिक्सर', 'మిక్సీ'], drip: ['🚰', 'Dripping tap', 'टपकता नल', 'కారుతున్న కుళాయి'], siren: ['🚑', 'Ambulance', 'एम्बुलेंस', 'అంబులెన్స్'], frog: ['🐸', 'Frog', 'मेंढक', 'కప్ప'],
  bat: ['🏏', 'Cricket bat', 'क्रिकेट बैट', 'క్రికెట్ బ్యాట్', 'fx'], pour: ['🍵', 'Tea being poured', 'चाय उड़ेलना', 'టీ పోయడం', 'fx'], cash: ['🧾', 'Cash register', 'कैश मशीन', 'క్యాష్ కౌంటర్', 'fx'], horn: ['🛺', 'Auto horn', 'ऑटो का हॉर्न', 'ఆటో హారన్', 'fx'], rain: ['🌧️', 'Rain', 'बारिश', 'వర్షం', 'fx'], paper: ['📰', 'Newspaper', 'अखबार', 'న్యూస్ పేపర్', 'fx'], skid: ['🛞', 'Tyres skidding', 'टायर फिसलना', 'టైర్లు జారడం', 'fx'], step1: ['👣', 'Footstep', 'कदमों की आहट', 'అడుగుల చప్పుడు', 'fx']
};
/** The language of a list that is not written in every language yet. */
export const lineLang = (list, l) => (list[l] ? l : 'en');
/** Tongue Twister. Old folk lines and a few of our own, from easy to hard. Saaras writes down what the player said, and the server compares the two. */
export const TWISTERS = {
  en: ['Red lorry, yellow lorry, red lorry, yellow lorry.', 'Betty bought a bit of better butter.', 'Ten tall taxis turned towards Tirupati.', 'Six sticky snacks sat on Sita’s seat.', 'Fresh fried fish, fish fresh fried.', 'Seven slippery snails slowly slid south.'],
  hi: ['कच्चा पापड़, पक्का पापड़, कच्चा पापड़, पक्का पापड़।', 'ऊँट ऊँचा, ऊँट की पीठ ऊँची।', 'पीतल के पतीले में पपीता पीला पीला।', 'खड़क सिंह के खड़कने से खड़कती हैं खिड़कियाँ।', 'समझ समझ के समझ को समझो, समझ समझना भी एक समझ है।', 'चंदू के चाचा ने चंदू की चाची को चाँदनी चौक में चाँदी के चम्मच से चटनी चटाई।'],
  te: ['నల్ల లారీ, ఎర్ర లారీ, నల్ల లారీ, ఎర్ర లారీ.', 'నానీ, నీ నూనె నాది, నా నూనె నీది.', 'గాదె కింద పందికొక్కు, పందికొక్కు మీద గాదె.', 'కాకీ కప్ప కాకరకాయ కొరికింది.', 'చిట్టి చిలకమ్మ చెట్టు మీద చిటపట చినుకులు చూసింది.', 'లక్ష భక్ష్యాలు భక్షించే లక్ష్మయ్యకు ఒక భక్ష్యం లక్ష్యమా?']
};
/** Ready-made quizzes: the kind, the question, and the answers with the right one first. The host can change everything. */
export const PARTY = {
  newyear: {
    en: [['poll', 'How will you welcome 2027?', 'With family', 'With friends', 'Fast asleep', 'At work'], ['cloud', 'One word for 2026'], ['choice', 'Which of these countries enters the New Year first?', 'Kiribati', 'India', 'Brazil', 'United Kingdom'], ['feel', ''], ['open', 'What is your promise for 2027?']],
    hi: [['poll', '2027 का स्वागत कैसे करेंगे?', 'परिवार के साथ', 'दोस्तों के साथ', 'सोते हुए', 'काम पर'], ['cloud', '2026 के लिए एक शब्द'], ['choice', 'इनमें से किस देश में नया साल सबसे पहले आता है?', 'किरिबाती', 'भारत', 'ब्राज़ील', 'ब्रिटेन'], ['feel', ''], ['open', '2027 के लिए आपका वादा क्या है?']],
    te: [['poll', '2027కి ఎలా స్వాగతం పలుకుతారు?', 'కుటుంబంతో', 'ఫ్రెండ్స్‌తో', 'నిద్రపోతూ', 'పని చేస్తూ'], ['cloud', '2026ని ఒక్క మాటలో చెప్పండి'], ['choice', 'వీటిలో ఏ దేశంలో కొత్త సంవత్సరం ముందుగా వస్తుంది?', 'కిరిబాటి', 'భారతదేశం', 'బ్రెజిల్', 'బ్రిటన్'], ['feel', ''], ['open', '2027 కోసం మీ మాట ఏమిటి?']]
  },
  india: {
    en: [['choice', 'Which animal is India’s national animal?', 'Tiger', 'Lion', 'Elephant', 'Peacock'], ['choice', 'Which city is called the Pink City?', 'Jaipur', 'Udaipur', 'Mysuru', 'Bhopal'], ['choice', 'Which state is the largest by area?', 'Rajasthan', 'Maharashtra', 'Uttar Pradesh', 'Madhya Pradesh'], ['choice', 'Who wrote India’s national anthem?', 'Rabindranath Tagore', 'Sarojini Naidu', 'Premchand', 'Subramania Bharati'], ['guess', 'How many states does India have?', 28]],
    hi: [['choice', 'भारत का राष्ट्रीय पशु कौन सा है?', 'बाघ', 'शेर', 'हाथी', 'मोर'], ['choice', 'गुलाबी नगरी किसे कहते हैं?', 'जयपुर', 'उदयपुर', 'मैसूरु', 'भोपाल'], ['choice', 'क्षेत्रफल में सबसे बड़ा राज्य कौन सा है?', 'राजस्थान', 'महाराष्ट्र', 'उत्तर प्रदेश', 'मध्य प्रदेश'], ['choice', 'भारत का राष्ट्रगान किसने लिखा?', 'रवींद्रनाथ टैगोर', 'सरोजिनी नायडू', 'प्रेमचंद', 'सुब्रमण्यम भारती'], ['guess', 'भारत में कितने राज्य हैं?', 28]],
    te: [['choice', 'భారతదేశ జాతీయ జంతువు ఏది?', 'పులి', 'సింహం', 'ఏనుగు', 'నెమలి'], ['choice', 'పింక్ సిటీ అని ఏ నగరాన్ని అంటారు?', 'జైపూర్', 'ఉదయపూర్', 'మైసూరు', 'భోపాల్'], ['choice', 'విస్తీర్ణంలో అతిపెద్ద రాష్ట్రం ఏది?', 'రాజస్థాన్', 'మహారాష్ట్ర', 'ఉత్తరప్రదేశ్', 'మధ్యప్రదేశ్'], ['choice', 'జాతీయ గీతాన్ని ఎవరు రాశారు?', 'రవీంద్రనాథ్ ఠాగూర్', 'సరోజినీ నాయుడు', 'ప్రేమ్‌చంద్', 'సుబ్రహ్మణ్య భారతి'], ['guess', 'భారతదేశంలో ఎన్ని రాష్ట్రాలు ఉన్నాయి?', 28]]
  }
};
