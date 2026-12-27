import type { RawLexeme } from "./lexemes-types";

export const ALGERIAN_LEXEMES_PART1: RawLexeme[] = [
  // =========================================================================
  // UNIT 1 — First Contact & Survival (40 items)
  // =========================================================================
  // s1: Greetings & Labas
  {
    skill: "algerian-u01-s1", kind: "word", ar: "السَّلَام", tr: ["ssalam", "salam", "slem"],
    en: "hello / hi (peace)", de: "Hallo / Frieden (Alltagsbegrüßung)", pos: "interj", root: "س-ل-م",
    exAr: "السَّلَام خُويَا، وَاش رَاك الْيُوم؟", exTr: "ssalam khouya, wach rak lyoum?", exEn: "Hey brother, how are you today?",
    notes: "Universal opener across Algiers — warmer and shorter than textbook full forms."
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "صَبَاح الْخِير", tr: ["sba7 lkhir", "sba7 l5ir", "sbah lkhir"],
    en: "good morning", de: "guten Morgen", pos: "phrase", root: "ص-ب-ح",
    literalGloss: "morning of goodness",
    exAr: "صَبَاح الْخِير خُويَا، وَاش رَاك لَابَاس؟", exTr: "sba7 lkhir khouya, wach rak labas?", exEn: "Good morning brother, how are you, all good?",
    notes: "Notice 7 = ح, 5/kh = خ (like German 'Bach')."
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "صَبَاح النُّور", tr: ["sba7 nnour", "sbah nnour", "sba7 nour"],
    en: "good morning (reply)", de: "guten Morgen (Antwort: Morgen des Lichts)", pos: "phrase",
    literalGloss: "morning of light",
    exAr: "صَبَاح النُّور، وَاش رَاك لَابَاس؟", exTr: "sba7 nnour, wach rak labas?", exEn: "Good morning back, how are you, all good?"
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "مَسَا الْخِير", tr: ["msa lkhir", "msa l5ir", "masa lkhir"],
    en: "good evening", de: "guten Abend", pos: "phrase",
    literalGloss: "evening of goodness",
    exAr: "مَسَا الْخِير، مَرْحْبَا بْكُم فِي الدَّار.", exTr: "msa lkhir, mar7ba bikoum f ddar.", exEn: "Good evening, welcome to the house."
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "وَاش رَاك", tr: ["wach rak", "wash rak", "wach rakk"],
    en: "how are you? (m.)", de: "wie geht's? (m. — wörtl. was bist du?)", pos: "phrase", grammarTag: "copula_rani",
    literalGloss: "what are you? (m.)",
    exAr: "السَّلَام صَاحْبِي، وَاش رَاك؟", exTr: "ssalam sa7bi, wach rak?", exEn: "Hey friend, how are you?"
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "وَاش رَاكِي", tr: ["wach raki", "wash raki", "wach rakii"],
    en: "how are you? (f.)", de: "wie geht's? (f.)", pos: "phrase", gender: "f", grammarTag: "copula_rani",
    literalGloss: "what are you? (f.)",
    exAr: "وَاش رَاكِي خْتِي، كُلّ شِي مْلِيح؟", exTr: "wach raki khti, koul chi mli7?", exEn: "How are you sis, is everything good?"
  },
  {
    skill: "algerian-u01-s1", kind: "word", ar: "لَابَاس", tr: ["labas", "la bas", "labess"],
    en: "all good / fine", de: "alles gut / passt (wörtl. kein Schlechtes)", pos: "adj",
    literalGloss: "no harm / no bad",
    exAr: "لَابَاس الْحَمْدُ لِلَّه، وَنْتَا؟", exTr: "labas l7amdoullah, w nta?", exEn: "All good thank God, and you?",
    notes: "Works both as question (لَابَاس؟) and answer (لَابَاس)."
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "الْحَمْدُ لِلَّه", tr: ["l7amdoullah", "el7amdoulillah", "hamdoullah"],
    en: "thank God / doing well", de: "Gott sei Dank (Standardantwort auf 'wie geht's?')", pos: "phrase",
    literalGloss: "praise belongs to God",
    exAr: "رَانِي بْخِير الْحَمْدُ لِلَّه.", exTr: "rani bkhir l7amdoullah.", exEn: "I'm doing well, thank God."
  },
  {
    skill: "algerian-u01-s1", kind: "word", ar: "بْخِير", tr: ["bkhir", "b5ir", "bkhayr"],
    en: "well / in good shape", de: "gut / wohlauf", pos: "adj",
    exAr: "الدَّار قَاع بْخِير الْيُوم.", exTr: "ddar ga3 bkhir lyoum.", exEn: "Everyone at home is well today."
  },
  {
    skill: "algerian-u01-s1", kind: "phrase", ar: "تَبْقَى عَلَى خِير", tr: ["teb9a 3la khir", "tebqa 3la 5ir", "tb9a 3la khir"],
    en: "goodbye / take care (lit. stay well)", de: "mach's gut / bleib gesund (Verabschiedung)", pos: "phrase",
    literalGloss: "remain upon goodness",
    exAr: "سْلَام خُويَا، تَبْقَى عَلَى خِير!", exTr: "slam khouya, teb9a 3la khir!", exEn: "Bye brother, take care!",
    notes: "Say تَبْقَاي (f.) or تَبْقَاو (pl.) for feminine or a group."
  },

  // s2: Pronouns & Who's Who
  {
    skill: "algerian-u01-s2", kind: "word", ar: "أَنَا", tr: ["ana", "anna", "an"],
    en: "I / me", de: "ich", pos: "pronoun",
    exAr: "أَنَا مْن أَلْمَانْيَا وَنَسْكُن هْنَا.", exTr: "ana men almanya w neskoun hna.", exEn: "I'm from Germany and I live here."
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "نْتَا", tr: ["nta", "enta", "nt"],
    en: "you (m. sg.)", de: "du (m.)", pos: "pronoun", gender: "m",
    exAr: "نْتَا تَهْدَر الدَّارْجَة مْلِيح!", exTr: "nta tehder ddarja mli7!", exEn: "You (m.) speak Darja well!"
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "نْتِي", tr: ["nti", "enti", "ntiya"],
    en: "you (f. sg.)", de: "du (f.)", pos: "pronoun", gender: "f",
    exAr: "نْتِي مْن دْزَايَر وَلَّا وَهْرَان؟", exTr: "nti men dzayer wella wahran?", exEn: "Are you (f.) from Algiers or Oran?"
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "هُوَ", tr: ["houwa", "houa", "hwa"],
    en: "he / him", de: "er", pos: "pronoun", gender: "m",
    exAr: "هُوَ خُويَا الصْغِير، يَقْرَا فِي الْجَامْعَة.", exTr: "houwa khouya ssghir, ye9ra f ljam3a.", exEn: "He's my little brother, he studies at university."
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "هِيَ", tr: ["hiya", "hiyya", "haya"],
    en: "she / her", de: "sie (Sg.)", pos: "pronoun", gender: "f",
    exAr: "هِيَ تَخْدَم فِي الْبِيرُو حْدَا السُّونْتْر.", exTr: "hiya takhdem f lbirou 7da ssountr.", exEn: "She works in the office near downtown."
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "حْنَا", tr: ["7na", "hna", "a7na"],
    en: "we / us", de: "wir", pos: "pronoun", gender: "pl",
    exAr: "حْنَا مِن دْزَايَر.", exTr: "7na men dzayer.", exEn: "We're from Algiers / Algeria."
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "نْتُومَا", tr: ["ntouma", "entouma", "ntoma"],
    en: "you (pl.)", de: "ihr (Plural)", pos: "pronoun", gender: "pl",
    exAr: "نْتُومَا مِن دْزَايَر وَلَّا أَلْمَانْيَا؟", exTr: "ntouma men dzayer wella almanya?", exEn: "Are you guys from Algeria or Germany?"
  },
  {
    skill: "algerian-u01-s2", kind: "word", ar: "هُومَا", tr: ["houma", "homa", "houmaa"],
    en: "they / them", de: "sie (Plural)", pos: "pronoun", gender: "pl",
    exAr: "هُومَا نَاس مْلَاح بَزَّاف.", exTr: "houma nas mla7 bezzaf.", exEn: "They are really nice people."
  },
  {
    skill: "algerian-u01-s2", kind: "chunk", ar: "اسْمِي", tr: ["ismi", "esmi", "smi"],
    en: "my name is", de: "ich heiße (mein Name)", pos: "chunk",
    exAr: "اسْمِي كُولِين، تْشَرَّفْنَا!", exTr: "ismi Colin, tcharrafna!", exEn: "My name is Colin, nice to meet you!"
  },
  {
    skill: "algerian-u01-s2", kind: "chunk", ar: "مِنْ وِين", tr: ["men win", "m nin", "mnin"],
    en: "from where?", de: "woher?", pos: "question",
    literalGloss: "from where",
    exAr: "مِنْ وِين نْتَا خُويَا؟", exTr: "men win nta khouya?", exEn: "Where are you from, brother?",
    regionNote: "In fast Algiers speech also shortened to مْنِين (mnin)."
  },

  // s3: Politeness & Repair
  {
    skill: "algerian-u01-s3", kind: "chunk", ar: "سْمَحْلِي", tr: ["sma7li", "smahli", "sme7li"],
    en: "excuse me / sorry", de: "Entschuldigung / tut mir leid", pos: "interj", root: "س-م-ح",
    literalGloss: "forgive me",
    exAr: "سْمَحْلِي خُويَا، تْعَيِّش وِين الْبُوس؟", exTr: "sma7li khouya, t3ayyech win lbous?", exEn: "Excuse me brother, please where's the bus?"
  },
  {
    skill: "algerian-u01-s3", kind: "phrase", ar: "مَاكَايْنْش مُشْكِل", tr: ["makaynch mouchkil", "makaynch mochkil", "ma kaynch mouchkil"],
    en: "no problem", de: "kein Problem", pos: "phrase", grammarTag: "negation_mash",
    literalGloss: "there is not a problem",
    exAr: "تْعَطَّلْت شْوِيَّة؟ مَاكَايْنْش مُشْكِل!", exTr: "t3aTTelt chwiya? makaynch mouchkil!", exEn: "Late a little? No problem!"
  },
  {
    skill: "algerian-u01-s3", kind: "phrase", ar: "مِنْ فَضْلَك", tr: ["men faDlek", "men fadlek", "min faDlak"],
    en: "please (polite / neutral)", de: "bitte (höflich / neutral)", pos: "phrase", root: "ف-ض-ل",
    exAr: "مِنْ فَضْلَك جِيبْلِي مَا بَارَد.", exTr: "men faDlek jibli ma bared.", exEn: "Please bring me cold water.",
    regionNote: "Polite neutral 'please'. Classic Algiers Darja prefers تْعَيِّش (t3ayyech, f. تْعَيِّشِي · pl. تْعَيِّشُو) or يْعَيِّشَك (y3aychek); عَافَاك (3afak) is also heard in western Algeria and Morocco.",
    notes: "Safe polite form across Algeria (f. مِنْ فَضْلِك · pl. مِنْ فَضْلْكُم); use تْعَيِّش / تْعَيِّشِي / تْعَيِّشُو for warmer everyday Algiers speech."
  },
  {
    skill: "algerian-u01-s3", kind: "phrase", ar: "يَرْحَم بَابَاك", tr: ["yer7am babak", "yar7am babak", "yarham babak"],
    en: "please (warmly / bless your dad)", de: "bitte sehr (wörtl. Gott segne deinen Vater)", pos: "phrase", tier: 2,
    literalGloss: "may He have mercy on your father",
    exAr: "يَرْحَم بَابَاك عَاوَدْلِي بْشْوِيَّة.", exTr: "yer7am babak 3awedli bchwiya.", exEn: "Please repeat that slowly for me.",
    notes: "Super authentic Algiers politeness — instantly earns smiles!"
  },
  {
    skill: "algerian-u01-s3", kind: "word", ar: "صَحِّيت", tr: ["sa77it", "sahhit", "sa7it"],
    en: "thank you / well done", de: "danke / stark!", pos: "interj", root: "ص-ح-ح",
    exAr: "صَحِّيت خُويَا، رَبِّي يْخَلِّيك!", exTr: "sa77it khouya, rabbi ykhallik!", exEn: "Thanks brother, may God keep you!"
  },
  {
    skill: "algerian-u01-s3", kind: "phrase", ar: "مَرْحْبَا بْك", tr: ["mar7ba bik", "marhba bik", "mer7ba bik"],
    en: "welcome / you're welcome", de: "willkommen / gern geschehen", pos: "phrase", root: "ر-ح-ب",
    literalGloss: "welcome to you",
    exAr: "مَرْحْبَا بْك فِي دْزَايَر!", exTr: "mar7ba bik f dzayer!", exEn: "Welcome to Algeria / Algiers!"
  },
  {
    skill: "algerian-u01-s3", kind: "phrase", ar: "مَا فْهَمْتْش", tr: ["ma fhemtch", "mafhemtch", "ma fhemtsh"],
    en: "I didn't understand", de: "ich habe nicht verstanden", pos: "sentence", grammarTag: "negation_mash",
    literalGloss: "not understood-I (thing)",
    exAr: "سْمَحْلِي، مَا فْهَمْتْش، عَاوَدْلِي بْشْوِيَّة.", exTr: "sma7li, ma fhemtch, 3awedli bchwiya.", exEn: "Sorry, I didn't understand — repeat slowly for me.",
    notes: "French ne...pas bracket: مَا + فْهَمْت + ش!"
  },
  {
    skill: "algerian-u01-s3", kind: "chunk", ar: "عَاوَدْلِي", tr: ["3awedli", "3awdli", "awedli"],
    en: "repeat for me", de: "wiederhol es für mich", pos: "verb", root: "ع-و-د",
    exAr: "عَاوَدْلِي الْجُمْلَة بْشْوِيَّة تْعَيِّش.", exTr: "3awedli ljoumla bchwiya t3ayyech.", exEn: "Repeat the sentence slowly for me please."
  },
  {
    skill: "algerian-u01-s3", kind: "word", ar: "بْشْوِيَّة", tr: ["bchwiya", "bshwiya", "bchwia"],
    en: "slowly / gently / carefully", de: "langsam / vorsichtig / sachte", pos: "adv",
    exAr: "اهْدَر بْشْوِيَّة، رَانِي نَتْعَلَّم دَارْجَة.", exTr: "ahder bchwiya, rani net3allem darja.", exEn: "Speak slowly, I'm learning Darja."
  },
  {
    skill: "algerian-u01-s3", kind: "word", ar: "تَفْضَل", tr: ["tfaDDel", "tfaddal", "tfaddel"],
    en: "here you go / go ahead / please", de: "bitte sehr / tritt ein / bedien dich", pos: "interj", root: "ف-ض-ل",
    exAr: "تَفْضَل اقْعَد خُويَا، الْقَهْوَة جَايَّة.", exTr: "tfaDDel a93ed khouya, l9ahwa jayya.", exEn: "Go ahead have a seat brother, the coffee's coming."
  },

  // s4: First Meeting Flow
  {
    skill: "algerian-u01-s4", kind: "word", ar: "وَلَّه", tr: ["wellah", "wallah", "welah"],
    en: "honestly / I swear (emphasis)", de: "ehrlich / ich schwöre (Betonungswort)", pos: "particle",
    exAr: "وَلَّه غِير الدَّارْجَة سَاهْلَة كِي تَوَالْفْهَا.", exTr: "wellah ghir ddarja sahla ki twalefha.", exEn: "Honestly Darja is easy once you get used to it."
  },
  {
    skill: "algerian-u01-s4", kind: "word", ar: "إِيه", tr: ["ih", "eyh", "yeh"],
    en: "yes / yeah", de: "ja", pos: "particle",
    exAr: "إِيه، نْحَبّ الْقَهْوَة السْخُونَة.", exTr: "ih, n7ebb l9ahwa sskhouna.", exEn: "Yes, I like hot coffee."
  },
  {
    skill: "algerian-u01-s4", kind: "word", ar: "لَالَا", tr: ["lala", "la la", "la"],
    en: "no / nope", de: "nein", pos: "particle",
    exAr: "لَالَا، مَا عَنْدِيش وَقْت دُرْك.", exTr: "lala, ma 3andich wa9t dourk.", exEn: "No, I don't have time right now."
  },
  {
    skill: "algerian-u01-s4", kind: "word", ar: "تْشَرَّفْنَا", tr: ["tcharrafna", "tsherrafna", "tcharafna"],
    en: "nice to meet you", de: "freut mich / angenehm", pos: "phrase", root: "ش-ر-ف",
    exAr: "تْشَرَّفْنَا خُويَا، نَاس مْلَاح!", exTr: "tcharrafna khouya, nas mla7!", exEn: "Nice to meet you brother, lovely people!"
  },
  {
    skill: "algerian-u01-s4", kind: "sentence", ar: "نْتَا جَزَايْرِي", tr: ["nta dzayri", "nta jazayri", "enta dzayri"],
    en: "are you Algerian? (m.)", de: "bist du Algerier? (m.)", pos: "sentence", tier: 2,
    exAr: "نْتَا جَزَايْرِي وَلَّا مْن بْلَاد وَحْدُخْرَى؟", exTr: "nta dzayri wella men blad wa7doukhra?", exEn: "Are you Algerian or from another country?",
    notes: "Algiers naturally pronounces جَزَايْرِي as 'dzayri'."
  },
  {
    skill: "algerian-u01-s4", kind: "sentence", ar: "نَسْكُن فِي دْزَايَر", tr: ["neskoun f dzayer", "neskon fi dzayer", "nskon f dzayer"],
    en: "I live in Algiers / Algeria", de: "ich wohne in Algier / Algerien", pos: "sentence", tier: 2,
    exAr: "رَانِي نَسْكُن فِي دْزَايَر هَذِي السَّنَة.", exTr: "rani neskoun f dzayer hadi ssana.", exEn: "I'm living in Algiers this year.",
    notes: "دْزَايَر means both Algeria and Algiers city — context clarifies!"
  },
  {
    skill: "algerian-u01-s4", kind: "sentence", ar: "نَهْدَر شْوِيَّة دَارْجَة", tr: ["nehder chwiya darja", "nhder chwiya darja", "nahder shwiya darja"],
    en: "I speak a little Darja", de: "ich spreche ein bisschen Darja", pos: "sentence",
    exAr: "نَهْدَر شْوِيَّة دَارْجَة بَصَّح رَانِي نَتْعَلَّم.", exTr: "nehder chwiya darja bassa7 rani net3allem.", exEn: "I speak a little Darja, but I'm learning."
  },
  {
    skill: "algerian-u01-s4", kind: "phrase", ar: "وَاش اسْمَك", tr: ["wach ismek", "wach esmek", "wash ismek"],
    en: "what's your name?", de: "wie heißt du?", pos: "phrase",
    literalGloss: "what (is) your name?",
    exAr: "السَّلَام خُويَا، وَاش اسْمَك؟", exTr: "ssalam khouya, wach ismek?", exEn: "Hey brother, what's your name?"
  },
  {
    skill: "algerian-u01-s4", kind: "sentence", ar: "نَقْدَر نْعَاوْنَك", tr: ["ne9der n3awnek", "neqder n3awnek", "negder n3awnek"],
    en: "can I help you?", de: "kann ich dir helfen?", pos: "sentence", tier: 2,
    exAr: "تَبَّان ضَايَع، نَقْدَر نْعَاوْنَك؟", exTr: "teban Daye3, ne9der n3awnek?", exEn: "You look lost, can I help you?"
  },
  {
    skill: "algerian-u01-s4", kind: "phrase", ar: "مَا عْلَابَالِيش", tr: ["ma 3labalich", "ma3labalich", "ma 3la balich"],
    en: "I have no idea / I don't know", de: "keine Ahnung (wörtl. nicht in meinem Sinn)", pos: "phrase", tier: 2,
    literalGloss: "not on my mind (thing)",
    exAr: "وَلَّه مَا عْلَابَالِيش خُويَا.", exTr: "wellah ma 3labalich khouya.", exEn: "Honestly I have no idea, brother."
  },

  // =========================================================================
  // UNIT 2 — Copula رَانِي, Wants & Negation مَا...ش (40 items)
  // =========================================================================
  // s1: The رَانِي Copula
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَانِي", tr: ["rani", "ranii", "rany"],
    en: "I am (right now)", de: "ich bin (gerade / aktuell)", pos: "particle", grammarTag: "copula_rani",
    exAr: "رَانِي فِي الدَّار دُرْك.", exTr: "rani f ddar dourk.", exEn: "I'm at home right now."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاك", tr: ["rak", "raakk", "rakk"],
    en: "you are (m. right now)", de: "du bist (m., gerade)", pos: "particle", gender: "m", grammarTag: "copula_rani",
    exAr: "وِين رَاك يَا صَاحْبِي؟", exTr: "win rak ya sa7bi?", exEn: "Where are you, my friend?"
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاكِي", tr: ["raki", "rakii", "raky"],
    en: "you are (f. right now)", de: "du bist (f., gerade)", pos: "particle", gender: "f", grammarTag: "copula_rani",
    exAr: "وَاش رَاكِي تْدِيرِي دُرْك؟", exTr: "wach raki tdiri dourk?", exEn: "What are you (f.) doing right now?"
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاهُو", tr: ["rahou", "raho", "rah"],
    en: "he is (right now)", de: "er ist (gerade)", pos: "particle", gender: "m", grammarTag: "copula_rani",
    exAr: "رَاهُو فِي الْقَهْوَة مْعَا أَصْحَابُو.", exTr: "rahou f l9ahwa m3a as7abou.", exEn: "He's at the café with his friends.",
    regionNote: "Shortened to رَاه (rah) very frequently in Algiers."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاهِي", tr: ["rahi", "rahaa", "raha"],
    en: "she is / it (f.) is (right now)", de: "sie ist (gerade)", pos: "particle", gender: "f", grammarTag: "copula_rani",
    exAr: "هِيَ رَاهِي فِي الدَّار دُرْك.", exTr: "hiya rahi f ddar dourk.", exEn: "She's at home right now.",
    regionNote: "Some western/rural accents say رَاهَا (raha)."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَانَا", tr: ["rana", "ranaa", "rn"],
    en: "we are (right now)", de: "wir sind (gerade)", pos: "particle", gender: "pl", grammarTag: "copula_rani",
    exAr: "رَانَا نَسْتَنَّاو قُدَّام لَاغَار.", exTr: "rana nestennaw 9oudam lagar.", exEn: "We're waiting in front of the station."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاكُم", tr: ["rakoum", "rakom", "rakum"],
    en: "you (pl.) are (right now)", de: "ihr seid (gerade)", pos: "particle", gender: "pl", grammarTag: "copula_rani",
    exAr: "وِين رَاكُم يَا لْجْمَاعَة؟", exTr: "win rakoum ya ljma3a?", exEn: "Where are you guys, everyone?"
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "رَاهُم", tr: ["rahoum", "rahom", "rahum"],
    en: "they are (right now)", de: "sie sind (Pl., gerade)", pos: "particle", gender: "pl", grammarTag: "copula_rani",
    exAr: "رَاهُم يَاكْلُو فِي الرِّيسْتُورُون.", exTr: "rahoum yaklou f rristouroun.", exEn: "They're eating at the restaurant."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "هْنَا", tr: ["hna", "hena", "hnaa"],
    en: "here", de: "hier", pos: "adv",
    exAr: "اقْعَد هْنَا، هَذِي بْلَاصَة مْلِيحَة.", exTr: "a93ed hna, hadi blaSa mli7a.", exEn: "Sit here, this is a nice spot."
  },
  {
    skill: "algerian-u02-s1", kind: "word", ar: "تَمَّا", tr: ["temma", "tamma", "ltemma"],
    en: "there", de: "dort", pos: "adv",
    exAr: "رُوح تَمَّا حْدَا الْحَانُوت.", exTr: "rou7 temma 7da l7anout.", exEn: "Go over there next to the corner shop.",
    regionNote: "Algiers also says لْهِيه (lhih = over there farther away)."
  },

  // s2: Have & Exists
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "عَنْدِي", tr: ["3andi", "andi", "3andii"],
    en: "I have", de: "ich habe", pos: "chunk", grammarTag: "poss_3and",
    exAr: "عَنْدِي خْدْمَة بَزَّاف الْيُوم.", exTr: "3andi khedma bezzaf lyoum.", exEn: "I have a lot of work today."
  },
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "عَنْدَك", tr: ["3andek", "andek", "3andak"],
    en: "you have (sg.)", de: "du hast", pos: "chunk", grammarTag: "poss_3and",
    exAr: "عَنْدَك تَلِيفُون جْدِيد؟", exTr: "3andek telifoun jdid?", exEn: "Do you have a new phone?"
  },
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "عَنْدُو", tr: ["3andou", "andou", "3ando"],
    en: "he has", de: "er hat", pos: "chunk", gender: "m", grammarTag: "poss_3and",
    exAr: "خُويَا عَنْدُو طُومُوبِيل شَابَّة.", exTr: "khouya 3andou Toumoubil chabba.", exEn: "My brother has a nice car."
  },
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "عَنْدْهَا", tr: ["3andha", "andha", "3andeha"],
    en: "she has", de: "sie hat", pos: "chunk", gender: "f", grammarTag: "poss_3and",
    exAr: "خْتِي عَنْدْهَا امْتِحَان غُدْوَا.", exTr: "khti 3andha imti7an ghoudwa.", exEn: "My sister has an exam tomorrow."
  },
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "عَنْدْنَا", tr: ["3andna", "andna", "3andena"],
    en: "we have", de: "wir haben", pos: "chunk", gender: "pl", grammarTag: "poss_3and",
    exAr: "عَنْدْنَا وَقْت، نْشْرْبُو أَتَاي.", exTr: "3andna wa9t, ncherbou atay.", exEn: "We have time, let's drink mint tea."
  },
  {
    skill: "algerian-u02-s2", kind: "chunk", ar: "مَا عَنْدِيش", tr: ["ma 3andich", "ma3andich", "ma andich"],
    en: "I don't have", de: "ich habe nicht / kein", pos: "chunk", grammarTag: "negation_mash",
    literalGloss: "not at-me (thing)",
    exAr: "سْمَحْلِي، مَا عَنْدِيش الصَّرْف دُرْك.", exTr: "sma7li, ma 3andich ssarf dourk.", exEn: "Sorry, I don't have small change right now."
  },
  {
    skill: "algerian-u02-s2", kind: "word", ar: "كَايْن", tr: ["kayen", "kayn", "kaayn"],
    en: "there is / available", de: "es gibt / vorhanden", pos: "particle",
    exAr: "كَايْن بْلَاصَة فِي السَّالُون.", exTr: "kayen blaSa f ssaloun.", exEn: "There's room in the living room.",
    notes: "Agrees loosely if you want: كَايْنَة (f.) / كَايْنِين (pl.)."
  },
  {
    skill: "algerian-u02-s2", kind: "word", ar: "مَاكَايْنْش", tr: ["makaynch", "ma kaynch", "makanch"],
    en: "there isn't / none", de: "es gibt kein / nicht vorhanden", pos: "particle", grammarTag: "negation_mash",
    exAr: "الْيُوم مَاكَايْنْش الشّْتَا.", exTr: "lyoum makaynch chta.", exEn: "There's no rain today."
  },
  {
    skill: "algerian-u02-s2", kind: "word", ar: "لَازَم", tr: ["lazem", "lazm", "laazem"],
    en: "must / have to / necessary", de: "muss / nötig", pos: "particle",
    exAr: "لَازَم نَرُوح دُرْك، تْعَطَّلْت.", exTr: "lazem nrou7 dourk, t3aTTelt.", exEn: "I have to go now, I'm late."
  },
  {
    skill: "algerian-u02-s2", kind: "word", ar: "يَلْزَم", tr: ["yelzem", "yelzm", "ilzem"],
    en: "it takes / one needs to", de: "es braucht / man muss", pos: "verb", root: "ل-ز-م", tier: 2,
    exAr: "يَلْزَم تَاخُد الدْوَا بَاش تَبْرَا.", exTr: "yelzem takhoud ddwa bach tebra.", exEn: "You need to take the medicine so you heal."
  },

  // s3: Wants & Likes
  {
    id: "alg-v-hebb", skill: "algerian-u02-s3", kind: "word", ar: "حَبّ", tr: ["7ebb", "hebb", "7abb"],
    en: "to want / like / love", de: "wollen / mögen / lieben", pos: "verb", root: "ح-ب-ب",
    exAr: "حَبّ الْبْلَاصَة هَذِي مِنْ أَوَّل يُوم.", exTr: "7abb lblaSa hadi men awwel youm.", exEn: "He loved this place from day one."
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "نَحَبّ", tr: ["n7ebb", "nhebb", "n7abb"],
    en: "I want / I like / I love", de: "ich möchte / ich mag", pos: "verb", root: "ح-ب-ب", grammarTag: "present_n",
    exAr: "نَحَبّ نْشْرَب قَهْوَة بْلَا سُكَّر.", exTr: "n7ebb nchreb 9ahwa bla soukker.", exEn: "I like to drink coffee without sugar."
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "حَبِّيت", tr: ["7abbit", "habbit", "7abit"],
    en: "I'd like / I wanted", de: "ich hätte gern / ich wollte", pos: "verb", root: "ح-ب-ب",
    exAr: "حَبِّيت نْشُوفَك قْبَل مَا تْسَافَر.", exTr: "7abbit nchoufek 9bel ma tsafer.", exEn: "I wanted to see you before you travel.",
    notes: "Polite softened 'I'd like' in Algiers — much warmer than plain commands!"
  },
  {
    skill: "algerian-u02-s3", kind: "chunk", ar: "مَا حَبِّيتْش", tr: ["ma 7abbitch", "ma habbitch", "ma7abitch"],
    en: "I didn't want to", de: "ich wollte nicht", pos: "chunk", grammarTag: "negation_mash",
    exAr: "مَا حَبِّيتْش نَقْلْقَك فِي اللِّيل.", exTr: "ma 7abbitch n9el9ek f llil.", exEn: "I didn't want to bother you at night."
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "تَحَبّ", tr: ["t7ebb", "thebb", "t7abb"],
    en: "do you want? / you like", de: "möchtest du? / du magst", pos: "verb", root: "ح-ب-ب",
    exAr: "تَحَبّ تَخْرُج مْعَانَا الْيُوم؟", exTr: "t7ebb takhrouj m3ana lyoum?", exEn: "Do you want to go out with us today?"
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "نَحَوَّس", tr: ["n7awwes", "nhawwes", "n7awes"],
    en: "I look for / I stroll around", de: "ich suche / ich schlendere", pos: "verb", root: "ح-و-س", tier: 2,
    exAr: "رَانِي نَحَوَّس عْلَى فَارْمَاسِي قْرِيبَة.", exTr: "rani n7awwes 3la farmasi 9riba.", exEn: "I'm looking for a nearby pharmacy.",
    notes: "Super Algerian! حَوَّس + عْلَى = look for; alone = go for a walk/hang out."
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "نَسْحَق", tr: ["nes7a9", "neshaq", "nes7aq"],
    en: "I need", de: "ich brauche", pos: "verb", root: "س-ح-ق",
    exAr: "نَسْحَق نَرْقَد شْوِيَّة، رَانِي عَيَّان.", exTr: "nes7a9 nerged chwiya, rani 3ayyan.", exEn: "I need to sleep a bit, I'm tired."
  },
  {
    skill: "algerian-u02-s3", kind: "chunk", ar: "مَا نَسْحَقْش", tr: ["ma nes7a9ch", "ma neshaqch", "ma nes7agch"],
    en: "I don't need", de: "ich brauche nicht", pos: "chunk", grammarTag: "negation_mash",
    exAr: "صَحِّيت، مَا نَسْحَقْش حَاجَة وَحْدُخْرَى.", exTr: "sa77it, ma nes7a9ch 7aja wa7doukhra.", exEn: "Thanks, I don't need anything else."
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "عَجَبْنِي", tr: ["3jebni", "3ajebni", "ajebni"],
    en: "I liked it (lit. it pleased me)", de: "es hat mir gefallen", pos: "verb", root: "ع-ج-ب",
    literalGloss: "it pleased me",
    exAr: "وَلَّه عَجَبْنِي الْبْرُوقْرَام تَاع الْيُوم!", exTr: "wellah 3jebni lprogram ta3 lyoum!", exEn: "Honestly I loved today's plan!"
  },
  {
    skill: "algerian-u02-s3", kind: "word", ar: "تْوَاحَّشْتَك", tr: ["twa7achtek", "twahachtek", "twa7echtek"],
    en: "I missed you", de: "ich habe dich vermisst", pos: "verb", root: "و-ح-ش", tier: 2,
    exAr: "آه خُويَا، تْوَاحَّشْتَك بَزَّاف!", exTr: "ah khouya, twa7achtek bezzaf!", exEn: "Oh brother, I missed you so much!"
  },

  // s4: Negation مَا...ش & مَاشِي
  {
    skill: "algerian-u02-s4", kind: "word", ar: "مَاشِي", tr: ["machi", "mashi", "machiya"],
    en: "not (before nouns / adj / participles)", de: "nicht (vor Nomen/Adjektiven)", pos: "particle", grammarTag: "negation_machi",
    exAr: "هَذَا الْخُبْز مَاشِي سْخُون.", exTr: "hada lkhoubz machi skhoun.", exEn: "This bread isn't warm."
  },
  {
    skill: "algerian-u02-s4", kind: "phrase", ar: "مَاشِي هَكَذَا", tr: ["machi hakda", "machi haka", "mashi hakda"],
    en: "not like that", de: "nicht so", pos: "phrase", grammarTag: "negation_machi",
    literalGloss: "not thus",
    exAr: "مَاشِي هَكَذَا تَدَّار، شُوف نْوَرِّيلَك.", exTr: "machi hakda teddar, chouf nwerrilek.", exEn: "It's not done like that — look, I'll show you.",
    regionNote: "Algiers often shortens هَكَذَا to هَكَّا (hakka)."
  },
  {
    skill: "algerian-u02-s4", kind: "word", ar: "وَالُو", tr: ["walou", "walo", "walu"],
    en: "nothing / not at all", de: "nichts / gar nichts", pos: "pronoun",
    exAr: "مَا عَنْدِي وَالُو الْيُوم.", exTr: "ma 3andi walou lyoum.", exEn: "I have nothing on today.",
    notes: "Drops closing -ش on the verb or عَنْد-: مَا عَنْدِي وَالُو."
  },
  {
    skill: "algerian-u02-s4", kind: "chunk", ar: "حَتَّى وَاحَد", tr: ["7atta wa7ed", "hatta wahed", "7ta wa7ed"],
    en: "no one / nobody (with مَا)", de: "niemand (zusammen mit مَا)", pos: "chunk",
    literalGloss: "even one",
    exAr: "مَا كَايْن حَتَّى وَاحَد هْنَا.", exTr: "ma kayn 7atta wa7ed hna.", exEn: "There's nobody here."
  },
  {
    skill: "algerian-u02-s4", kind: "sentence", ar: "مَا شُفْت وَالُو", tr: ["ma chouft walou", "ma cheft walou", "mashouft walou"],
    en: "I didn't see anything", de: "ich habe nichts gesehen", pos: "sentence", grammarTag: "negation_mash",
    literalGloss: "not saw-I nothing",
    exAr: "حَوَّسْت بَزَّاف بَصَّح مَا شُفْت وَالُو.", exTr: "7awwest bezzaf bassa7 ma chouft walou.", exEn: "I looked hard but I didn't see anything.",
    notes: "Past-tense preview of negative concord (drop -ش before وَالُو); past tense is drilled in full in Unit 10."
  },
  {
    skill: "algerian-u02-s4", kind: "chunk", ar: "مَا نَقْدَرْش", tr: ["ma ne9derch", "ma neqderch", "ma negderch"],
    en: "I can't", de: "ich kann nicht", pos: "chunk", grammarTag: "negation_mash",
    exAr: "سْمَحْلِي، مَا نَقْدَرْش نْجِي الْيُوم.", exTr: "sma7li, ma ne9derch nji lyoum.", exEn: "Sorry, I can't come today."
  },
  {
    skill: "algerian-u02-s4", kind: "sentence", ar: "مَا عَنْدِي وَالُو", tr: ["ma 3andi walou", "ma3andi walou", "ma andi walo"],
    en: "I have nothing / I'm free", de: "ich habe nichts (auch: ich habe frei)", pos: "sentence", tier: 2,
    literalGloss: "not at-me nothing",
    exAr: "الْيُوم مَا عَنْدِي وَالُو، رَانِي فِي الدَّار.", exTr: "lyoum ma 3andi walou, rani f ddar.", exEn: "Today I've got nothing on, I'm at home."
  },
  {
    skill: "algerian-u02-s4", kind: "word", ar: "بْلَا", tr: ["bla", "bela", "blaa"],
    en: "without", de: "ohne", pos: "prep",
    exAr: "أَعْطِينِي قَهْوَة بْلَا سُكَّر تْعَيِّش.", exTr: "a3Tini 9ahwa bla soukker t3ayyech.", exEn: "Give me coffee without sugar please."
  },
  {
    skill: "algerian-u02-s4", kind: "word", ar: "مَازَال", tr: ["mazal", "mazel", "mazaal"],
    en: "still / not yet", de: "noch / noch nicht", pos: "adv",
    exAr: "مَازَال مَا وَصَلْتْش لَلدَّار.", exTr: "mazal ma wsaltch l ddar.", exEn: "I still haven't gotten home yet."
  },
  {
    skill: "algerian-u02-s4", kind: "word", ar: "خْلَاص", tr: ["khlas", "5las", "khlass"],
    en: "ran out / all done / enough", de: "alle / aus / vorbei (nicht 'fertig' wie im Osten)", pos: "particle",
    exAr: "خْلَاص الْخُبْز عَنْد الْبُولُونْجِي.", exTr: "khlas lkhoubz 3and lboulounji.", exEn: "The bread ran out at the bakery.",
    notes: "Algiers uses كَمَّلْت for 'I finished (a task)', and خْلَاص for 'used up / that's enough'."
  },

  // =========================================================================
  // UNIT 3 — Present Tense ن-...(-و) & Daily Rhythm (40 items)
  // =========================================================================
  // s1: Action Verbs with ن- (holds 10 verb lemmas matching verbs.ts!)
  {
    id: "alg-v-dar", skill: "algerian-u03-s1", kind: "word", ar: "دَار", tr: ["dar", "daar", "dair"],
    en: "to do / make / put", de: "machen / tun / legen", pos: "verb", root: "د-و-ر", grammarTag: "present_n",
    exAr: "وَاش رَاك تْدِير دُرْك؟ — نْدِير قَهْوَة.", exTr: "wach rak tdir dourk? — ndir 9ahwa.", exEn: "What are you doing now? — I'm making coffee.",
    notes: "1st sg. نْدِير (ndir), 1st pl. نْدِيرُو (ndirou)."
  },
  {
    id: "alg-v-rah", skill: "algerian-u03-s1", kind: "word", ar: "رَاح", tr: ["ra7", "rah", "raa7"],
    en: "to go", de: "gehen / fahren", pos: "verb", root: "ر-و-ح", grammarTag: "present_n",
    exAr: "كُلّ صْبَاح نَرُوح لَلْخْدْمَة بَالتْرَام.", exTr: "koul sba7 nrou7 l lkhedma b ttram.", exEn: "Every morning I go to work by tram.",
    notes: "1st sg. نَرُوح (nrou7), 1st pl. نَرُوحُو (nrou7ou)."
  },
  {
    id: "alg-v-ja", skill: "algerian-u03-s1", kind: "word", ar: "جَا", tr: ["ja", "dja", "jaa"],
    en: "to come", de: "kommen", pos: "verb", root: "ج-ي-أ", grammarTag: "present_n",
    exAr: "نْجِي عَنْدَك فِي الْعْشِيَّة إِنْ شَاءَ اللَّه.", exTr: "nji 3andek f l3chiya nchallah.", exEn: "I'll come to yours in the evening God willing.",
    notes: "1st sg. نْجِي (nji), 1st pl. نْجُو (njou)."
  },
  {
    id: "alg-v-qal", skill: "algerian-u03-s1", kind: "word", ar: "قَال", tr: ["9al", "gal", "qal"],
    en: "to say / tell", de: "sagen", pos: "verb", root: "ق-و-ل", grammarTag: "present_n",
    exAr: "كِيفَاش نْقُول هَذِي بَالدَّارْجَة؟", exTr: "kifach n9oul hadi b ddarja?", exEn: "How do I say this in Darja?",
    notes: "Algiers alternates /9/ and /g/: n9oul / ngoul."
  },
  {
    id: "alg-v-chaf", skill: "algerian-u03-s1", kind: "word", ar: "شَاف", tr: ["chaf", "shaf", "chaaf"],
    en: "to see / look / check", de: "sehen / schauen", pos: "verb", root: "ش-و-ف", grammarTag: "present_n",
    exAr: "نْشُوف الْبْرُوقْرَام وَنْرُدْلَك الْخَبَر.", exTr: "nchouf lprogram w nroddlek lkhabar.", exEn: "I'll check the schedule and let you know."
  },
  {
    id: "alg-v-kla", skill: "algerian-u03-s1", kind: "word", ar: "كْلَا", tr: ["kla", "klaa", "kela"],
    en: "to eat", de: "essen", pos: "verb", root: "أ-ك-ل", grammarTag: "present_n",
    exAr: "مَا نَاكُلْش اللْحَم بَزَّاف، نَحَبّ الْحُوت.", exTr: "ma nakoulch ll7am bezzaf, n7ebb l7out.", exEn: "I don't eat much meat, I like fish."
  },
  {
    id: "alg-v-chreb", skill: "algerian-u03-s1", kind: "word", ar: "شْرَب", tr: ["chreb", "shreb", "charab"],
    en: "to drink", de: "trinken", pos: "verb", root: "ش-ر-ب", grammarTag: "present_n",
    exAr: "نْشْرَب أَتَاي بِالنَّعْنَاع بَعْد الْغْدَا.", exTr: "nchreb atay bnna3na3 ba3d lghda.", exEn: "I drink mint tea after lunch."
  },
  {
    id: "alg-v-khda", skill: "algerian-u03-s1", kind: "word", ar: "خْدَا", tr: ["khda", "5da", "khdaa"],
    en: "to take / grab", de: "nehmen", pos: "verb", root: "أ-خ-ذ", grammarTag: "present_n",
    exAr: "نَاخُد طَاكْسِي بَاش مَا نَتْعَطَّلْش.", exTr: "nakhoud taksi bach ma net3aTTelch.", exEn: "I take a taxi so I don't run late."
  },
  {
    id: "alg-v-jab", skill: "algerian-u03-s1", kind: "word", ar: "جَاب", tr: ["jab", "djab", "jaab"],
    en: "to bring / fetch", de: "bringen / holen", pos: "verb", root: "ج-ي-ب", grammarTag: "present_n",
    exAr: "نْجِيب مْعَايَا الْخُبْز وَالْحَلْوَة.", exTr: "njib m3aya lkhoubz w l7alwa.", exEn: "I'll bring bread and sweets with me."
  },
  {
    id: "alg-v-khrej", skill: "algerian-u03-s1", kind: "word", ar: "خْرَج", tr: ["khrej", "5rej", "kherej"],
    en: "to go out / leave", de: "rausgehen / verlassen", pos: "verb", root: "خ-ر-ج", grammarTag: "present_n",
    exAr: "نَخْرُج مِن الدَّار بْكَرِي الصَّبَاح.", exTr: "nakhrouj men ddar bekri sba7.", exEn: "I leave the house early in the morning."
  },

  // s2: Talk, Study, Work & Rest (holds 8 more verb lemmas!)
  {
    id: "alg-v-hder", skill: "algerian-u03-s2", kind: "word", ar: "هْدَر", tr: ["hder", "hdar", "hadar"],
    en: "to talk / speak", de: "sprechen / reden", pos: "verb", root: "ه-د-ر", grammarTag: "present_n",
    exAr: "نَهْدَر مْعَا خَالِي فِي التَّلِيفُون كُلّ أُسْبُوع.", exTr: "nehder m3a khali f ttelifoun koul ousbou3.", exEn: "I talk with my uncle on the phone every week."
  },
  {
    id: "alg-v-fhem", skill: "algerian-u03-s2", kind: "word", ar: "فْهَم", tr: ["fhem", "fham", "faham"],
    en: "to understand", de: "verstehen", pos: "verb", root: "ف-ه-م", grammarTag: "present_n",
    exAr: "نَفْهَم الدَّارْجَة خِير مِن قْبَل!", exTr: "nefhem ddarja khir men 9bel!", exEn: "I understand Darja better than before!"
  },
  {
    id: "alg-v-aref", skill: "algerian-u03-s2", kind: "word", ar: "عْرَف", tr: ["3ref", "3raf", "aref"],
    en: "to know", de: "kennen / wissen", pos: "verb", root: "ع-ر-ف", grammarTag: "present_n",
    exAr: "نَعْرَف وَاحْد الْقَهْوَة شَابَّة حْدَا الْبْحَر.", exTr: "na3ref wa7d l9ahwa chabba 7da lb7ar.", exEn: "I know a nice café near the sea."
  },
  {
    id: "alg-v-kteb", skill: "algerian-u03-s2", kind: "word", ar: "كْتَب", tr: ["kteb", "ktab", "keteb"],
    en: "to write", de: "schreiben", pos: "verb", root: "ك-ت-ب", grammarTag: "present_n",
    exAr: "نَكْتَب كُلّ كَلِمَة جْدِيدَة بَاش نَحْفَظْهَا.", exTr: "nekteb koul kelma jdida bach na7feDha.", exEn: "I write every new word down so I memorize it."
  },
  {
    id: "alg-v-qra", skill: "algerian-u03-s2", kind: "word", ar: "قْرَا", tr: ["9ra", "qra", "gra"],
    en: "to study / read", de: "studieren / lernen / lesen", pos: "verb", root: "ق-ر-أ", grammarTag: "present_n",
    exAr: "خْتِي تَقْرَا فِي جَامْعَة دْزَايَر.", exTr: "khti te9ra f jam3et dzayer.", exEn: "My sister studies at Algiers University."
  },
  {
    id: "alg-v-q3ed", skill: "algerian-u03-s2", kind: "word", ar: "قْعَد", tr: ["93ed", "g3ed", "q3ed"],
    en: "to sit / stay", de: "sitzen / bleiben", pos: "verb", root: "ق-ع-د", grammarTag: "present_n",
    exAr: "نَقْعَد فِي الدَّار الْيُوم خَاطَر كَايْن الشّْتَا.", exTr: "ne93ed f ddar lyoum khater kayen chta.", exEn: "I'm staying home today because it's raining."
  },
  {
    id: "alg-v-rged", skill: "algerian-u03-s2", kind: "word", ar: "رْقَد", tr: ["rged", "r9ed", "rqed"],
    en: "to sleep", de: "schlafen", pos: "verb", root: "ر-ق-د", grammarTag: "present_n",
    exAr: "مَا نَرْقَدْش بْكَرِي فِي الْوِيكَاند.", exTr: "ma nergedch bekri f lweekend.", exEn: "I don't sleep early on weekends."
  },
  {
    id: "alg-v-khalles", skill: "algerian-u03-s2", kind: "word", ar: "خَلَّص", tr: ["khalles", "5alles", "khallas"],
    en: "to pay", de: "bezahlen", pos: "verb", root: "خ-ل-ص", grammarTag: "present_n",
    exAr: "أَنَا نْخَلَّص الْقَهْوَة هَذِي الْمَرَّة!", exTr: "ana nkhalles l9ahwa hadi lmerra!", exEn: "I'm paying for the coffee this time!"
  },
  {
    skill: "algerian-u03-s2", kind: "word", ar: "نَخْدَم", tr: ["nakhdem", "nekhdem", "na5dem"],
    en: "I work", de: "ich arbeite", pos: "verb", root: "خ-د-م", grammarTag: "present_n",
    exAr: "نَخْدَم فِي شَرِيكَة حْدَا السُّونْتْر.", exTr: "nakhdem f charika 7da ssountr.", exEn: "I work at a company near downtown."
  },
  {
    skill: "algerian-u03-s2", kind: "word", ar: "نَعَاوَن", tr: ["n3awen", "na3awen", "n3awn"],
    en: "I help", de: "ich helfe", pos: "verb", root: "ع-و-ن", grammarTag: "present_n",
    exAr: "خَلِّينِي نَعَاوْنَك فِي هَذِي الْخْدْمَة.", exTr: "khallini n3awnek f hadi lkhedma.", exEn: "Let me help you with this task."
  },

  // s3: Plural ن-...-و Rhythm
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نْدِيرُو", tr: ["ndirou", "ndiro", "ndirouu"],
    en: "we do / let's do", de: "wir machen / lass uns machen", pos: "verb", root: "د-و-ر", grammarTag: "present_n_ou",
    exAr: "وَاش نْدِيرُو الْيُوم فِي الْعْشِيَّة؟", exTr: "wach ndirou lyoum f l3chiya?", exEn: "What are we doing this evening?"
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَرُوحُو", tr: ["nrou7ou", "nrouho", "nrou7o"],
    en: "we go / let's go", de: "wir gehen / lass uns gehen", pos: "verb", root: "ر-و-ح", grammarTag: "present_n_ou",
    exAr: "نَرُوحُو نْشْرْبُو قَهْوَة بَرَّا؟", exTr: "nrou7ou ncherbou 9ahwa barra?", exEn: "Shall we go grab coffee outside?"
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَاكْلُو", tr: ["naklou", "naklo", "naklu"],
    en: "we eat / let's eat", de: "wir essen", pos: "verb", root: "أ-ك-ل", grammarTag: "present_n_ou",
    exAr: "وِين نَاكْلُو الْيُوم؟ كَايْن رِيسْتُورُون بْنِين.", exTr: "win naklou lyoum? kayen ristouroun bnin.", exEn: "Where are we eating today? There's a tasty restaurant."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نْشْرْبُو", tr: ["ncherbou", "nchrbou", "nshrbou"],
    en: "we drink / let's drink", de: "wir trinken", pos: "verb", root: "ش-ر-ب", grammarTag: "present_n_ou",
    exAr: "نْشْرْبُو أَتَاي فِي الْبَالْكُون.", exTr: "ncherbou atay f lbalkoun.", exEn: "We drink tea on the balcony."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَهَدْرُو", tr: ["nehdrou", "nhdrou", "nehdro"],
    en: "we talk / let's talk", de: "wir reden / sprechen", pos: "verb", root: "ه-د-ر", grammarTag: "present_n_ou",
    exAr: "نَهَدْرُو فِي اللِّيل بَعْد الْخْدْمَة.", exTr: "nehdrou f llil ba3d lkhedma.", exEn: "We'll talk tonight after work."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَتْلَاقَاو", tr: ["netla9aw", "ntla9aw", "netlaqaw"],
    en: "we meet up / let's meet", de: "wir treffen uns", pos: "verb", root: "ل-ق-ي", grammarTag: "present_n_ou",
    exAr: "نَتْلَاقَاو قُدَّام لَابُوسْت غُدْوَا!", exTr: "netla9aw 9oudam lapost ghoudwa!", exEn: "Let's meet in front of the post office tomorrow!"
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَخَرْجُو", tr: ["nakherjou", "nakhroujou", "na5erjou"],
    en: "we go out", de: "wir gehen raus", pos: "verb", root: "خ-ر-ج", grammarTag: "present_n_ou",
    exAr: "فِي الْوِيكَاند نَخَرْجُو مْعَا الْجْمَاعَة.", exTr: "f lweekend nakherjou m3a ljma3a.", exEn: "On the weekend we go out with the crew."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَرَجْعُو", tr: ["neraj3ou", "nerj3ou", "narj3ou"],
    en: "we return / come back", de: "wir kommen zurück", pos: "verb", root: "ر-ج-ع", grammarTag: "present_n_ou",
    exAr: "مَا نَرَجْعُوش مْعَطَّلِين الْيُوم.", exTr: "ma neraj3ouch m3aTTlin lyoum.", exEn: "We won't come back late today."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نْحَوَّسُو", tr: ["n7awwsou", "nhawwsou", "n7awesou"],
    en: "we stroll / hang out / look around", de: "wir spazieren / schauen uns um", pos: "verb", root: "ح-و-س", grammarTag: "present_n_ou", tier: 2,
    exAr: "نْحَوَّسُو شْوِيَّة فِي السُّونْتْر.", exTr: "n7awwsou chwiya f ssountr.", exEn: "Let's stroll around downtown a bit."
  },
  {
    skill: "algerian-u03-s3", kind: "word", ar: "نَكَمْلُو", tr: ["nkemlou", "nkemmlou", "nekemlou"],
    en: "we finish", de: "wir beenden / machen fertig", pos: "verb", root: "ك-م-ل", grammarTag: "present_n_ou",
    exAr: "نَكَمْلُو الْخْدْمَة وَمِنْ بَعْد نَتْعَشَّاو.", exTr: "nkemlou lkhedma w men ba3d net3achaw.", exEn: "We finish work and then have dinner."
  },

  // s4: Daily Time Words
  {
    skill: "algerian-u03-s4", kind: "word", ar: "دُرْك", tr: ["dourk", "derk", "drok"],
    en: "now / right now", de: "jetzt / sofort", pos: "adv",
    exAr: "رَانِي طَالَع لَلدَّار دُرْك.", exTr: "rani Tale3 l ddar dourk.", exEn: "I'm heading up home right now.",
    regionNote: "Algiers also says دُورْكَا (dourka) / دْرُوك (drouk). Morocco uses دَابَا."
  },
  {
    skill: "algerian-u03-s4", kind: "word", ar: "الْيُوم", tr: ["lyoum", "elyoum", "lyom"],
    en: "today", de: "heute", pos: "adv",
    exAr: "الْيُوم الْحَال هَايْل بَزَّاف.", exTr: "lyoum l7al hayel bezzaf.", exEn: "Today the weather is super nice."
  },
  {
    skill: "algerian-u03-s4", kind: "word", ar: "غُدْوَا", tr: ["ghoudwa", "8oudwa", "ghodwa"],
    en: "tomorrow", de: "morgen", pos: "adv",
    exAr: "نْشُوفَك غُدْوَا الصَّبَاح إِنْ شَاءَ اللَّه.", exTr: "nchoufek ghoudwa sba7 nchallah.", exEn: "See you tomorrow morning God willing."
  },
  {
    skill: "algerian-u03-s4", kind: "word", ar: "الْبَارَح", tr: ["lbare7", "lbareh", "elbare7"],
    en: "yesterday", de: "gestern", pos: "adv",
    exAr: "الْبَارَح رْقَدْت مْعَطَّل بَزَّاف.", exTr: "lbare7 rgedt m3aTTel bezzaf.", exEn: "Yesterday I slept super late."
  },
  {
    skill: "algerian-u03-s4", kind: "chunk", ar: "كُلّ يُوم", tr: ["koul youm", "kol youm", "koul yom"],
    en: "every day", de: "jeden Tag", pos: "chunk",
    literalGloss: "every day",
    exAr: "نَمْشِي كُلّ يُوم فِي الصَّبَاح.", exTr: "nemchi koul youm f sba7.", exEn: "I walk every day in the morning."
  },
  {
    skill: "algerian-u03-s4", kind: "word", ar: "بْكَرِي", tr: ["bekri", "bkri", "bakri"],
    en: "early", de: "früh", pos: "adv",
    exAr: "لَازَم نْنُوض بْكَرِي غُدْوَا.", exTr: "lazem nnouD bekri ghoudwa.", exEn: "I need to wake up early tomorrow."
  },
  {
    skill: "algerian-u03-s4", kind: "word", ar: "مْعَطَّل", tr: ["m3aTTel", "ma3aTTel", "m3atel"],
    en: "late / delayed", de: "spät / verspätet", pos: "adj", root: "ع-ط-ل",
    exAr: "سْمَحْلِي رَانِي مْعَطَّل شْوِيَّة.", exTr: "sma7li rani m3aTTel chwiya.", exEn: "Sorry I'm a little late."
  },
  {
    skill: "algerian-u03-s4", kind: "chunk", ar: "فِي اللِّيل", tr: ["f llil", "fi llil", "fellil"],
    en: "at night / tonight", de: "nachts / abends", pos: "chunk",
    literalGloss: "in the night",
    exAr: "نَهْدْرُو فِي اللِّيل كِي نَكْمَل.", exTr: "nehdrou f llil ki nkemmel.", exEn: "Let's talk tonight when I finish."
  },
  {
    skill: "algerian-u03-s4", kind: "chunk", ar: "فِي الصَّبَاح", tr: ["f sba7", "f ssba7", "fi sba7"],
    en: "in the morning", de: "morgens / am Morgen", pos: "chunk",
    literalGloss: "in the morning",
    exAr: "فِي الصَّبَاح لَاسِيرْكُولَاسْيُون تْكُون صْعِيبَة.", exTr: "f sba7 lasirkoulasyoun tkoun s3iba.", exEn: "In the morning traffic is tough."
  },
  {
    skill: "algerian-u03-s4", kind: "chunk", ar: "فِي الْعْشِيَّة", tr: ["f l3chiya", "f l3shiya", "fi l3chiya"],
    en: "in the afternoon / early evening", de: "nachmittags / am frühen Abend", pos: "chunk",
    literalGloss: "in the late afternoon",
    exAr: "نَتْلَاقَاو فِي الْعْشِيَّة فِي الْقَهْوَة.", exTr: "netla9aw f l3chiya f l9ahwa.", exEn: "Let's meet at the café in the afternoon."
  },

  // =========================================================================
  // UNIT 4 — Questions & Getting Around (40 items)
  // =========================================================================
  // s1: The 7 Algiers Question Words
  {
    skill: "algerian-u04-s1", kind: "word", ar: "وَاش", tr: ["wach", "wash", "wesh"],
    en: "what?", de: "was?", pos: "question", grammarTag: "wh_algiers",
    exAr: "وَاش تَحَبّ تَشْرَب خُويَا؟", exTr: "wach t7ebb techreb khouya?", exEn: "What do you want to drink brother?",
    regionNote: "Algiers primary word (never Shami or Moroccan شْنُو)."
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "وِين", tr: ["win", "wayn", "wein"],
    en: "where?", de: "wo?", pos: "question", grammarTag: "wh_algiers",
    exAr: "وِين رَاهِي مَحَطَّة التْرَام؟", exTr: "win rahi ma7aTTet ttram?", exEn: "Where is the tram station?"
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "كِيفَاش", tr: ["kifach", "kifash", "kifech"],
    en: "how?", de: "wie?", pos: "question", grammarTag: "wh_algiers",
    exAr: "كِيفَاش نَرُوح لْلَاغَار مِنْ هْنَا؟", exTr: "kifach nrou7 l lagar men hna?", exEn: "How do I get to the station from here?"
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "عْلَاش", tr: ["3lach", "3lash", "alach"],
    en: "why?", de: "warum?", pos: "question", grammarTag: "wh_algiers",
    exAr: "عْلَاش مَا جِيتْش الْبَارَح؟", exTr: "3lach ma jitch lbare7?", exEn: "Why didn't you come yesterday?"
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "شْكُون", tr: ["chkoun", "shkoun", "chkon"],
    en: "who?", de: "wer?", pos: "question", grammarTag: "wh_algiers",
    exAr: "شْكُون هَذَا الرَّاجَل؟", exTr: "chkoun hada rrajel?", exEn: "Who is that man?"
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "وَقْتَاش", tr: ["wa9tach", "waqtach", "wa9tesh"],
    en: "when?", de: "wann?", pos: "question", grammarTag: "wh_algiers",
    exAr: "وَقْتَاش تَكْمَل الْخْدْمَة الْيُوم؟", exTr: "wa9tach tkemmel lkhedma lyoum?", exEn: "When do you finish work today?",
    regionNote: "Oran/West often says وَقْتَاه (wa9tah)."
  },
  {
    skill: "algerian-u04-s1", kind: "word", ar: "شْحَال", tr: ["ch7al", "chhal", "sh7al"],
    en: "how much? / how many?", de: "wie viel? / wie viele?", pos: "question", grammarTag: "wh_algiers",
    exAr: "شْحَال الْوَقْت بَاش نَوَصْلُو؟", exTr: "ch7al lwa9t bach nwaslou?", exEn: "How long until we arrive?"
  },
  {
    skill: "algerian-u04-s1", kind: "sentence", ar: "وِين رَاك رَايَح", tr: ["win rak raye7", "win rak rayeh", "win rak ray7"],
    en: "where are you headed? (m.)", de: "wohin gehst du gerade?", pos: "sentence",
    literalGloss: "where are-you going? (m.)",
    exAr: "وَاش صَاحْبِي، وِين رَاك رَايَح بْكَرِي هَكَّا؟", exTr: "wach sa7bi, win rak raye7 bekri hakka?", exEn: "Hey friend, where are you headed this early?"
  },
  {
    skill: "algerian-u04-s1", kind: "phrase", ar: "وَاش صْرَا", tr: ["wach Sra", "wach sra", "wash sra"],
    en: "what happened?", de: "was ist passiert?", pos: "phrase", tier: 2,
    literalGloss: "what happened?",
    exAr: "عْلَاش رَاك زَعْفَان؟ وَاش صْرَا؟", exTr: "3lach rak za3fan? wach Sra?", exEn: "Why are you upset? What happened?"
  },
  {
    skill: "algerian-u04-s1", kind: "phrase", ar: "عْلَاش لَا", tr: ["3lach la", "3lash la", "alach la"],
    en: "why not?", de: "warum nicht?", pos: "phrase",
    literalGloss: "upon what no?",
    exAr: "نَرُوحُو لَلْبْحَر غُدْوَا؟ — عْلَاش لَا!", exTr: "nrou7ou l lb7ar ghoudwa? — 3lach la!", exEn: "Shall we go to the beach tomorrow? — Why not!"
  },

  // s2: Directions & Street Cues
  {
    skill: "algerian-u04-s2", kind: "word", ar: "مْنِين", tr: ["mnin", "mennin", "min"],
    en: "from where / which way", de: "woher / wo entlang", pos: "question",
    exAr: "مْنِين نَجُوزُو بَاش نَلْحْقُو لَلْسُّونْتْر؟", exTr: "mnin njouzou bach nal79ou l ssountr?", exEn: "Which way do we pass to reach downtown?"
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "قُدَّام", tr: ["9oudam", "goudam", "qoudam"],
    en: "in front of / ahead", de: "vor / geradeaus vor", pos: "prep",
    exAr: "رَانِي نَسْتَنَّاك قُدَّام الْبَاب.", exTr: "rani nestennak 9oudam lbab.", exEn: "I'm waiting for you in front of the door."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "مُور", tr: ["mour", "mor", "mwra"],
    en: "behind / after", de: "hinter / nach", pos: "prep",
    exAr: "الْبَنْكَة رَاهِي مُور لَابُوسْت.", exTr: "lbanka rahi mour lapost.", exEn: "The bank is right behind the post office.",
    notes: "Also spelled مْوَرَا (moura) in some regions."
  },
  {
    skill: "algerian-u04-s2", kind: "chunk", ar: "عْلَى لِيمِين", tr: ["3la limin", "ala limin", "3la lyamin"],
    en: "on the right", de: "rechts / auf der rechten Seite", pos: "chunk",
    literalGloss: "on the right",
    exAr: "دُور عْلَى لِيمِين مُور الْجَامَع.", exTr: "dour 3la limin mour ljama3.", exEn: "Turn right after the mosque."
  },
  {
    skill: "algerian-u04-s2", kind: "chunk", ar: "عْلَى لِيسَار", tr: ["3la lisar", "ala lisar", "3la lysar"],
    en: "on the left", de: "links / auf der linken Seite", pos: "chunk",
    literalGloss: "on the left",
    exAr: "لَابُوسْت رَاهِي عْلَى لِيسَار.", exTr: "lapost rahi 3la lisar.", exEn: "The post office is on the left."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "نِيشَان", tr: ["nichan", "nishan", "nichaan"],
    en: "straight ahead / directly", de: "geradeaus / direkt", pos: "adv",
    exAr: "رُوح نِيشَان وَمَا تْدُورْش.", exTr: "rou7 nichan w ma tdourch.", exEn: "Go straight ahead and don't turn."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "قْرِيب", tr: ["9rib", "qrib", "grib"],
    en: "close / near / soon", de: "nah / bald", pos: "adj", root: "ق-ر-ب",
    exAr: "السُّوق قْرِيب بَزَّاف مِنْ هْنَا.", exTr: "ssou9 9rib bezzaf men hna.", exEn: "The market is really close to here."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "بْعِيد", tr: ["b3id", "ba3id", "b3iid"],
    en: "far", de: "weit / entfernt", pos: "adj", root: "ب-ع-د",
    exAr: "لَاغَار مَاشِي بْعِيدَة عْلَى رَجْلِيك.", exTr: "lagar machi b3ida 3la rejlik.", exEn: "The station isn't far on foot."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "دُور", tr: ["dour", "dor", "duur"],
    en: "turn! / go around", de: "bieg ab! / dreh um", pos: "verb", root: "د-و-ر",
    exAr: "دُور عْلَى لِيسَار عَنْد الطُّومُوبِيل الْكَحْلَا.", exTr: "dour 3la lisar 3and TToumoubil lka7la.", exEn: "Turn left at the black car."
  },
  {
    skill: "algerian-u04-s2", kind: "word", ar: "حْدَا", tr: ["7da", "hda", "7daa"],
    en: "next to / beside", de: "neben", pos: "prep",
    exAr: "نَتْلَاقَاو حْدَا الْبُولُونْجِي.", exTr: "netla9aw 7da lboulounji.", exEn: "Let's meet right next to the bakery."
  },

  // s3: Taxi, Yassir, Bus & Tram
  {
    skill: "algerian-u04-s3", kind: "word", ar: "طَاكْسِي", tr: ["taksi", "taxi", "Taksi"],
    en: "taxi", de: "Taxi", pos: "noun",
    exAr: "شْحَال طَاكْسِي لَلْمَطَار؟", exTr: "ch7al taksi l lmaTar?", exEn: "How much is a taxi to the airport?"
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "كُورْسَا", tr: ["koursa", "coursa", "la coursa"],
    en: "ride / taxi trip (Fr. course)", de: "Fahrt / Taxifahrt (frz. course)", pos: "noun", gender: "f",
    exAr: "شْحَال لَاكُورْسَا مِنْ بَاب الزُّوَار؟", exTr: "ch7al la coursa men bab zzouwar?", exEn: "How much is the ride from Bab Ezzouar?"
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "الْبُوس", tr: ["lbous", "lbus", "l'bus"],
    en: "the bus", de: "der Bus", pos: "noun",
    exAr: "الْبُوس مْعَمَّر بَزَّاف الْيُوم.", exTr: "lbous m3ammer bezzaf lyoum.", exEn: "The bus is super packed today."
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "التْرَام", tr: ["ttram", "tram", "ltram"],
    en: "the tramway", de: "die Straßenbahn / Tram", pos: "noun",
    exAr: "نَطْلَع فِي التْرَام بَاش مَا نَحْبَسْش.", exTr: "naTla3 f ttram bach ma na7besch.", exEn: "I take the tram so I don't get stuck."
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "الْمِيتْرُو", tr: ["lmitrou", "lmetro", "mitrou"],
    en: "the metro / subway", de: "die U-Bahn / Metro", pos: "noun",
    exAr: "الْمِيتْرُو سَاهَل وَسْرِيع فِي دْزَايَر.", exTr: "lmitrou sahel w sri3 f dzayer.", exEn: "The metro is easy and fast in Algiers."
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "لَاغَار", tr: ["lagar", "la gare", "lagare"],
    en: "the train/bus station (Fr. la gare)", de: "der Bahnhof (frz. la gare)", pos: "noun", gender: "f",
    exAr: "رَانِي قْرِيب نَوَصَّل لْلَاغَار.", exTr: "rani 9rib nwasel l lagar.", exEn: "I'm about to arrive at the station."
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "الْمَحَطَّة", tr: ["lma7aTTa", "lma7atta", "lmahatta"],
    en: "the stop / station", de: "die Haltestelle / Station", pos: "noun", gender: "f",
    exAr: "نَنْزَل فِي الْمَحَطَّة الْجَايَّة.", exTr: "nenzel f lma7aTTa ljayya.", exEn: "I get off at the next stop."
  },
  {
    skill: "algerian-u04-s3", kind: "phrase", ar: "حْبَس هْنَا", tr: ["7bes hna", "hbes hna", "7bas hna"],
    en: "stop here!", de: "halt hier an!", pos: "phrase", root: "ح-ب-س",
    literalGloss: "stop here",
    exAr: "تْعَيِّش خُويَا، حْبَس هْنَا حْدَا الْحَانُوت.", exTr: "t3ayyech khouya, 7bes hna 7da l7anout.", exEn: "Please brother, stop here by the shop."
  },
  {
    skill: "algerian-u04-s3", kind: "chunk", ar: "وَصَّلْنِي لْـ", tr: ["wasselni l", "wasselni", "wesselni l"],
    en: "drop me off at...", de: "bring mich zu...", pos: "chunk", root: "و-ص-ل",
    literalGloss: "make-reach me to...",
    exAr: "وَصَّلْنِي لْسَاحَة أُودَان تْعَيِّش.", exTr: "wasselni l sa7et oudan t3ayyech.", exEn: "Drop me off at Audin Square please."
  },
  {
    skill: "algerian-u04-s3", kind: "word", ar: "السِّيرْكُولَاسْيُون", tr: ["ssirkoulasyoun", "la circulation", "sirkoulasyon"],
    en: "traffic (Fr. circulation)", de: "der Verkehr / Stau", pos: "noun", gender: "f", tier: 2,
    exAr: "وَلَّه السِّيرْكُولَاسْيُون قَاتْلَتْنَا الْيُوم!", exTr: "wellah ssirkoulasyoun 9atletna lyoum!", exEn: "Honestly the traffic killed us today!",
    notes: "Every Algiers driver uses this French loanword daily."
  },

  // s4: Price & Street Survival
  {
    skill: "algerian-u04-s4", kind: "phrase", ar: "شْحَال هَذَا", tr: ["ch7al hada", "chhal hada", "sh7al hada"],
    en: "how much is this?", de: "wie viel kostet das?", pos: "phrase",
    literalGloss: "how much this?",
    exAr: "سْمَحْلِي خُويَا، شْحَال هَذَا؟", exTr: "sma7li khouya, ch7al hada?", exEn: "Excuse me brother, how much is this?"
  },
  {
    skill: "algerian-u04-s4", kind: "chunk", ar: "غَالِي بَزَّاف", tr: ["ghali bezzaf", "8ali bezzaf", "ghali bzaf"],
    en: "way too expensive", de: "viel zu teuer", pos: "chunk",
    exAr: "وَلَّه غَالِي بَزَّاف عْلَى الْجِيب!", exTr: "wellah ghali bezzaf 3la ljib!", exEn: "Honestly way too expensive for the wallet!"
  },
  {
    skill: "algerian-u04-s4", kind: "word", ar: "رْخِيص", tr: ["rkhis", "r5is", "rkhiS"],
    en: "cheap / affordable", de: "billig / günstig", pos: "adj",
    exAr: "فِي هَذَا السُّوق كُلّ شِي رْخِيص.", exTr: "f hada ssou9 koul chi rkhis.", exEn: "At this market everything is cheap."
  },
  {
    skill: "algerian-u04-s4", kind: "chunk", ar: "نَقَّصْلِي شْوِيَّة", tr: ["na99esli chwiya", "naqqesli chwiya", "ne9esli chwiya"],
    en: "lower the price a bit for me", de: "mach's mir ein bisschen günstiger", pos: "phrase", tier: 2,
    exAr: "خُويَا نَقَّصْلِي شْوِيَّة، رَانِي كْلِيَان تَاعَك!", exTr: "khouya na99esli chwiya, rani kliyan ta3ek!", exEn: "Brother drop it a little, I'm your regular customer!"
  },
  {
    skill: "algerian-u04-s4", kind: "word", ar: "الصَّرْف", tr: ["ssarf", "sarf", "esarf"],
    en: "small change / coins", de: "Kleingeld / Wechselgeld", pos: "noun",
    exAr: "عَنْدَك الصَّرْف وَلَّا غِير بِيِّي؟", exTr: "3andek ssarf wella ghir biyi?", exEn: "Do you have small change or just a bill?"
  },
  {
    skill: "algerian-u04-s4", kind: "sentence", ar: "مَا عَنْدِيش الصَّرْف", tr: ["ma 3andich ssarf", "ma3andich ssarf", "ma andich sarf"],
    en: "I don't have small change", de: "ich habe kein Kleingeld", pos: "sentence", grammarTag: "negation_mash",
    literalGloss: "not at-me the change",
    exAr: "سْمَحْلِي، مَا عَنْدِيش الصَّرْف الْيُوم.", exTr: "sma7li, ma 3andich ssarf lyoum.", exEn: "Sorry, I don't have small change today."
  },
  {
    skill: "algerian-u04-s4", kind: "word", ar: "وَرِّيلِي", tr: ["werrili", "warili", "warrili"],
    en: "show me!", de: "zeig mir!", pos: "verb", root: "ر-أ-ي",
    exAr: "وَرِّيلِي وِين جَات الطَّرِيق فِي التَّلِيفُون.", exTr: "werrili win jat TTri9 f ttelifoun.", exEn: "Show me where the road is on the phone."
  },
  {
    skill: "algerian-u04-s4", kind: "sentence", ar: "رَانِي ضَايَع", tr: ["rani Daye3", "rani daye3", "rani day3"],
    en: "I'm lost (m.)", de: "ich habe mich verlaufen (m.)", pos: "sentence",
    literalGloss: "here-I-am lost",
    exAr: "سْمَحْلِي خُويَا، رَانِي ضَايَع فِي السُّونْتْر.", exTr: "sma7li khouya, rani Daye3 f ssountr.", exEn: "Excuse me brother, I'm lost downtown."
  },
  {
    skill: "algerian-u04-s4", kind: "chunk", ar: "عْلَى قَدَّاش", tr: ["3la geddach", "3la 9eddach", "ala geddach"],
    en: "at what time?", de: "um wie viel Uhr?", pos: "question", tier: 2,
    literalGloss: "on how-much?",
    exAr: "عْلَى قَدَّاش تَفْتَح الْبَنْكَة؟", exTr: "3la geddach tefta7 lbanka?", exEn: "At what time does the bank open?"
  },
  {
    skill: "algerian-u04-s4", kind: "word", ar: "السُّونْتْر", tr: ["ssountr", "l'centre", "sountr"],
    en: "city center / downtown (Fr. le centre)", de: "Innenstadt / Zentrum", pos: "noun",
    exAr: "نَتْلَاقَاو فِي السُّونْتْر بْكَرِي.", exTr: "netla9aw f ssountr bekri.", exEn: "Let's meet downtown early."
  },

  // =========================================================================
  // UNIT 5 — Café, Food & Hosting (40 items)
  // =========================================================================
  // s1: Algiers Café Culture
  {
    skill: "algerian-u05-s1", kind: "word", ar: "قَهْوَة", tr: ["9ahwa", "qahwa", "kahwa"],
    en: "coffee / café", de: "Kaffee / Café", pos: "noun", gender: "f",
    exAr: "نَرُوحُو نَقْعْدُو فِي الْقَهْوَة شْوِيَّة؟", exTr: "nrou7ou ne93dou f l9ahwa chwiya?", exEn: "Shall we go sit at the café for a bit?"
  },
  {
    skill: "algerian-u05-s1", kind: "chunk", ar: "قَهْوَة كَحْلَة", tr: ["9ahwa ka7la", "qahwa ka7la", "9ahwa kahla"],
    en: "black coffee / espresso", de: "schwarzer Kaffee / Espresso", pos: "chunk", gender: "f",
    literalGloss: "coffee black (f.)",
    exAr: "كُلّ صْبَاح لَازَم قَهْوَة كَحْلَة!", exTr: "koul sba7 lazem 9ahwa ka7la!", exEn: "Every morning I must have a black coffee!"
  },
  {
    skill: "algerian-u05-s1", kind: "chunk", ar: "نُصْ نُصْ", tr: ["nouss nouss", "nos nos", "nous nous"],
    en: "half-coffee half-milk", de: "Milchkaffee halb/halb (Klassiker in Algier)", pos: "chunk", tier: 2,
    literalGloss: "half half",
    exAr: "تْعَيِّش وَحْدَة نُصْ نُصْ سْخُونَة.", exTr: "t3ayyech wa7da nouss nouss skhouna.", exEn: "One hot nouss-nouss please."
  },
  {
    skill: "algerian-u05-s1", kind: "word", ar: "أَتَاي", tr: ["atay", "atey", "latay"],
    en: "mint tea", de: "Minztee", pos: "noun",
    exAr: "فِي اللِّيل نْشْرْبُو أَتَاي فِي الدَّار.", exTr: "f llil ncherbou atay f ddar.", exEn: "At night we drink mint tea at home."
  },
  {
    skill: "algerian-u05-s1", kind: "chunk", ar: "بِالنَّعْنَاع", tr: ["bnna3na3", "benna3na3", "b na3na3"],
    en: "with mint", de: "mit Minze", pos: "chunk",
    literalGloss: "with the mint",
    exAr: "جِيبْلِي أَتَاي بِالنَّعْنَاع تْعَيِّش.", exTr: "jibli atay bnna3na3 t3ayyech.", exEn: "Bring me tea with mint please."
  },
  {
    skill: "algerian-u05-s1", kind: "word", ar: "مَا", tr: ["ma", "l'ma", "maa"],
    en: "water", de: "Wasser", pos: "noun",
    exAr: "تْعَيِّش قَارُورَة مَا مْعَا الْقَهْوَة.", exTr: "t3ayyech 9aroura ma m3a l9ahwa.", exEn: "Please a bottle of water with the coffee.",
    notes: "Algiers says مَا (ma), never Shami مَيّ (mayy)."
  },
  {
    skill: "algerian-u05-s1", kind: "word", ar: "بَارَد", tr: ["bared", "bard", "baredh"],
    en: "cold", de: "kalt", pos: "adj", root: "ب-ر-د",
    exAr: "تْعَيِّش مَا بَارَد، الْحَال سْخُون بَزَّاف!", exTr: "t3ayyech ma bared, l7al skhoun bezzaf!", exEn: "Cold water please, it's really hot!"
  },
  {
    skill: "algerian-u05-s1", kind: "word", ar: "سْخُون", tr: ["skhoun", "s5oun", "skhon"],
    en: "hot / warm", de: "heiß / warm", pos: "adj", root: "س-خ-ن",
    exAr: "الشُّورْبَة رَاهِي سْخُونَة بَزَّاف.", exTr: "chchorba rahi skhouna bezzaf.", exEn: "The chorba soup is piping hot."
  },
  {
    skill: "algerian-u05-s1", kind: "word", ar: "السُّكَّر", tr: ["ssoukker", "soukkar", "souker"],
    en: "sugar", de: "Zucker", pos: "noun",
    exAr: "زِيدْلِي شْوِيَّة السُّكَّر فِي أَتَاي.", exTr: "zidli chwiya ssoukker f atay.", exEn: "Add a little sugar to my tea."
  },
  {
    skill: "algerian-u05-s1", kind: "chunk", ar: "بْلَا سُكَّر", tr: ["bla soukker", "bla souker", "bla sokkar"],
    en: "without sugar", de: "ohne Zucker", pos: "chunk",
    literalGloss: "without sugar",
    exAr: "قَهْوَة كَحْلَة بْلَا سُكَّر تْعَيِّش.", exTr: "9ahwa ka7la bla soukker t3ayyech.", exEn: "Black coffee without sugar please."
  },

  // s2: Food, Bakery & Snacks
  {
    skill: "algerian-u05-s2", kind: "word", ar: "خُبْز", tr: ["khoubz", "5oubz", "khobz"],
    en: "bread", de: "Brot", pos: "noun",
    exAr: "رُوح شْرِي خُبْز سْخُون مِن الْبُولُونْجِي.", exTr: "rou7 chri khoubz skhoun men lboulounji.", exEn: "Go buy warm bread from the bakery."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "مَاكْلَة", tr: ["makla", "l'makla", "maklaa"],
    en: "food / meal", de: "Essen / Mahlzeit", pos: "noun", gender: "f", root: "أ-ك-ل",
    exAr: "الْمَاكْلَة تَاع يَمَّا وَلَّه مَا تَتْعَوَّضْش.", exTr: "lmakla ta3 yemma wellah ma tet3awweDch.", exEn: "Mom's cooking honestly can't be beat."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "كُسْكْسِي", tr: ["kousksi", "kouskous", "t3am"],
    en: "couscous", de: "Couscous (Freitagsklassiker)", pos: "noun",
    exAr: "الْجُمْعَة فِي الدَّار دِيمَا نَاكْلُو كُسْكْسِي.", exTr: "ljem3a f ddar dima naklou kousksi.", exEn: "Fridays at home we always eat couscous.",
    regionNote: "In Algiers families also call couscous الطَّعَام (TTa3am)."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "شُورْبَة", tr: ["chorba", "shorba", "chourba"],
    en: "chorba (spiced tomato soup)", de: "Chorba (algerische Suppe)", pos: "noun", gender: "f",
    exAr: "فِي رَمْضَان الشُّورْبَة لَازَم تْكُون ف الطَّابْلَة.", exTr: "f ramDan chchorba lazem tkoun f TTabla.", exEn: "In Ramadan chorba has to be on the table."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "بُورَاك", tr: ["bourek", "bourak", "burek"],
    en: "bourek (crispy stuffed pastry roll)", de: "Bourek (knusprige Teigröllchen)", pos: "noun",
    exAr: "جِيبْلِي بُورَاك بَاللْحَم وَالْقَارَص.", exTr: "jibli bourek b ll7am w l9ares.", exEn: "Bring me bourek with meat and lemon."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "كَارَانْتِيتَا", tr: ["karantita", "garantita", "calentica"],
    en: "garantita (chickpea street bake)", de: "Garantita (Kichererbsen-Streetfood in Algier)", pos: "noun", gender: "f", tier: 2,
    exAr: "كْلِينَا كَارَانْتِيتَا سْخُونَة بِالْكَمُّون!", exTr: "klina karantita skhouna b lkammoun!", exEn: "We ate hot garantita with cumin!"
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "لْحَم", tr: ["l7am", "lham", "la7m"],
    en: "meat", de: "Fleisch", pos: "noun",
    exAr: "مَا نَاكُلْش اللْحَم كُلّ يُوم.", exTr: "ma nakoulch ll7am koul youm.", exEn: "I don't eat meat every day."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "دْجَاج", tr: ["djaj", "jaj", "djaaj"],
    en: "chicken", de: "Hähnchen", pos: "noun",
    exAr: "دَارَتْ يَمَّا دْجَاج مْحَمَّر الْيُوم.", exTr: "daret yemma djaj m7ammer lyoum.", exEn: "Mom made roasted chicken today."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "حُوت", tr: ["7out", "hout", "7uut"],
    en: "fish", de: "Fisch", pos: "noun",
    exAr: "الْحُوت فِي تِيبَازَا طَازَج وَبْنِين.", exTr: "l7out f tipaza tazej w bnin.", exEn: "The fish in Tipaza is fresh and delicious."
  },
  {
    skill: "algerian-u05-s2", kind: "word", ar: "فْرِيت", tr: ["frit", "les frites", "frite"],
    en: "fries (Fr. frites)", de: "Pommes frites", pos: "noun",
    exAr: "اعْطِينِي كَاسْكْرُوط دْجَاج وَفْرِيت.", exTr: "a3Tini kaskrouT djaj w frit.", exEn: "Give me a chicken and fries sandwich."
  },

  // s3: Bodily States & Appetite
  {
    skill: "algerian-u05-s3", kind: "word", ar: "جِيعَان", tr: ["ji3an", "dji3an", "ji3aan"],
    en: "hungry (m.)", de: "hungrig", pos: "adj", root: "ج-و-ع", grammarTag: "state_an",
    exAr: "رَانِي جِيعَان بَزَّاف، وَقْتَاش نَاكْلُو؟", exTr: "rani ji3an bezzaf, wa9tach naklou?", exEn: "I'm starving, when are we eating?"
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "عَطْشَان", tr: ["3aTchan", "3atshan", "atchan"],
    en: "thirsty (m.)", de: "durstig", pos: "adj", root: "ع-ط-ش", grammarTag: "state_an",
    exAr: "مَعَ السْخَانَة هَذِي رَانِي عَطْشَان.", exTr: "m3a sskhana hadi rani 3aTchan.", exEn: "With this heat I'm thirsty."
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "عَيَّان", tr: ["3ayyan", "3ayan", "ayyan"],
    en: "tired / exhausted (m.)", de: "müde / erschöpft", pos: "adj", grammarTag: "state_an",
    exAr: "رَانِي عَيَّان بَزَّاف مِن الْخْدْمَة.", exTr: "rani 3ayyan bezzaf men lkhedma.", exEn: "I'm really tired from work.",
    notes: "Key Darja trap: عَيَّان means TIRED (not sick — sick is مَرِيض)."
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "شَبْعَان", tr: ["cheb3an", "shab3an", "cheb3aan"],
    en: "full (from eating, m.)", de: "satt", pos: "adj", root: "ش-ب-ع", grammarTag: "state_an",
    exAr: "الْحَمْدُ لِلَّه، رَانِي شَبْعَان بَزَّاف!", exTr: "l7amdoullah, rani cheb3an bezzaf!", exEn: "Thank God, I'm totally full!"
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "بْنِين", tr: ["bnin", "benin", "bniin"],
    en: "delicious / tasty", de: "lecker / köstlich", pos: "adj",
    exAr: "وَلَّه غِير هَذَا الْكُسْكْسِي بْنِين!", exTr: "wellah ghir hada lkousksi bnin!", exEn: "Honestly this couscous is delicious!"
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "حَارّ", tr: ["7arr", "harr", "7ar"],
    en: "spicy / hot (pepper)", de: "scharf", pos: "adj",
    exAr: "مَا نَحَبّْش الْحَارّ بَزَّاف فِي الشُّورْبَة.", exTr: "ma n7ebbch l7arr bezzaf f chchorba.", exEn: "I don't like too much spice in the chorba."
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "مَالَح", tr: ["male7", "mal7", "maleh"],
    en: "salty", de: "salzig", pos: "adj", root: "م-ل-ح",
    exAr: "هَذِي الْفْرِيت مَالْحَة شْوِيَّة.", exTr: "hadi lfrit mal7a chwiya.", exEn: "These fries are a bit salty."
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "حْلُو", tr: ["7lou", "hlou", "7louw"],
    en: "sweet", de: "süß", pos: "adj", root: "ح-ل-و",
    exAr: "أَتَاي تَاعَك حْلُو بَزَّاف، هَايْل!", exTr: "atay ta3ek 7lou bezzaf, hayel!", exEn: "Your tea is super sweet, awesome!"
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "طَايَب", tr: ["Tayeb", "tayeb", "Tayb"],
    en: "cooked / ripe / ready", de: "gar / reif / fertig gekocht", pos: "adj", root: "ط-ي-ب", tier: 2,
    exAr: "الْعْشَا رَاهُو طَايَب، أَرْوَحُو!", exTr: "l3cha rahou Tayeb, arwa7ou!", exEn: "Dinner's ready, come on over!"
  },
  {
    skill: "algerian-u05-s3", kind: "word", ar: "نَقِي", tr: ["n9i", "nqi", "ngi"],
    en: "clean", de: "sauber", pos: "adj", root: "ن-ق-ي",
    exAr: "هَذَا الرِّيسْتُورُون نَقِي وَتْرَانْكِيل.", exTr: "hada rristouroun n9i w trankil.", exEn: "This restaurant is clean and chill."
  },

  // s4: Ordering & Hosting Blessings
  {
    skill: "algerian-u05-s4", kind: "word", ar: "أَعْطِينِي", tr: ["a3Tini", "a3tini", "3tini"],
    en: "give me (sg.)", de: "gib mir", pos: "verb", root: "ع-ط-ي",
    exAr: "أَعْطِينِي خُبْز وَمَا تْعَيِّش.", exTr: "a3Tini khoubz w ma t3ayyech.", exEn: "Give me bread and water please."
  },
  {
    skill: "algerian-u05-s4", kind: "word", ar: "جِيبْلِي", tr: ["jibli", "djibli", "jiibli"],
    en: "bring me", de: "bring mir", pos: "verb", root: "ج-ي-ب",
    exAr: "جِيبْلِي كَاس أَتَاي بْشْوِيَّة سُكَّر.", exTr: "jibli kas atay bchwiya soukker.", exEn: "Bring me a glass of tea with a little sugar."
  },
  {
    skill: "algerian-u05-s4", kind: "phrase", ar: "بْصَحَّتَك", tr: ["bsa7tek", "bsahtek", "b sa7tek"],
    en: "enjoy! / bless you (food, haircut, new item)", de: "lass es dir schmecken / gönn dir!", pos: "phrase", root: "ص-ح-ح",
    literalGloss: "with your health",
    exAr: "بْصَحَّتَك الْكُسْكْسِي خُويَا!", exTr: "bsa7tek lkousksi khouya!", exEn: "Enjoy the couscous brother!"
  },
  {
    skill: "algerian-u05-s4", kind: "word", ar: "صَحَّا", tr: ["sa77a", "sahha", "sa7a"],
    en: "thanks / cheers / okay / nicely done", de: "danke / super / alles klar (Universalwort)", pos: "interj", root: "ص-ح-ح",
    exAr: "صَحَّا خُويَا، نْشُوفَك غُدْوَا!", exTr: "sa77a khouya, nchoufek ghoudwa!", exEn: "Thanks brother, see you tomorrow!"
  },
  {
    skill: "algerian-u05-s4", kind: "phrase", ar: "يَعْطِيك الصَّحَّة", tr: ["ya3Tik ssa77a", "ya3tik sa7a", "yatik sahha"],
    en: "thank you / well done (lit. God give you health)", de: "danke sehr / gute Arbeit!", pos: "phrase",
    literalGloss: "may He give you health",
    exAr: "يَعْطِيك الصَّحَّة عْلَى الْمَاكْلَة الْبْنِينَة.", exTr: "ya3Tik ssa77a 3la lmakla lbnina.", exEn: "Thank you for the delicious food."
  },
  {
    skill: "algerian-u05-s4", kind: "word", ar: "يْسَلْمَك", tr: ["yselmek", "ysalmek", "llah yselmek"],
    en: "thank you (reply to بْصَحَّتَك / bless you)", de: "danke (Antwort auf بْصَحَّتَك)", pos: "phrase", root: "س-ل-م",
    exAr: "بْصَحَّتَك! — اللَّه يْسَلْمَك.", exTr: "bsa7tek! — llah yselmek.", exEn: "Enjoy! — God keep you safe."
  },
  {
    skill: "algerian-u05-s4", kind: "phrase", ar: "اللَّه يْبَارَك", tr: ["llah ybarek", "lah ybarek", "allah ybarek"],
    en: "wow / may God bless it (admiration)", de: "toll! / wie schön (Bewunderung)", pos: "phrase",
    literalGloss: "may God bless",
    exAr: "اللَّه يْبَارَك، تَهْدَر الدَّارْجَة مْلِيح!", exTr: "llah ybarek, tehder ddarja mli7!", exEn: "Wow bless you, you speak Darja well!"
  },
  {
    skill: "algerian-u05-s4", kind: "word", ar: "لَادِيسْيُون", tr: ["ladisyoun", "l'addition", "ladisyon"],
    en: "the check / bill (Fr. l'addition)", de: "die Rechnung (frz. l'addition)", pos: "noun", gender: "f",
    exAr: "تْعَيِّش خُويَا، لَادِيسْيُون!", exTr: "t3ayyech khouya, ladisyoun!", exEn: "Excuse me brother, the bill please!"
  },
  {
    skill: "algerian-u05-s4", kind: "phrase", ar: "شَهِيَّة طَيِّبَة", tr: ["chahiya Tayba", "chahia tayba", "shahia tayiba"],
    en: "bon appétit", de: "guten Appetit", pos: "phrase",
    literalGloss: "good appetite",
    exAr: "تَفْضَلُو كُولُو، شَهِيَّة طَيِّبَة!", exTr: "tfaDDlou koulou, chahiya Tayba!", exEn: "Go ahead and eat, enjoy your meal!"
  },
  {
    skill: "algerian-u05-s4", kind: "phrase", ar: "بْلَا مْزِيَّة", tr: ["bla mziya", "bla mziyya", "bela mziya"],
    en: "you're welcome / no trouble at all", de: "kein Ding / gern geschehen", pos: "phrase", tier: 2,
    literalGloss: "without favor / obligation",
    exAr: "صَحِّيت عْلَى الْمُسَاعَدَة! — بْلَا مْزِيَّة خُويَا.", exTr: "sa77it 3la lmousa3ada! — bla mziya khouya.", exEn: "Thanks for the help! — No problem at all brother."
  },

  // =========================================================================
  // UNIT 6 — People, Family & Possession تَاع (40 items)
  // =========================================================================
  // s1: Possession with تَاع
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاع", tr: ["ta3", "ntaa", "ta"],
    en: "of / belonging to", de: "von / gehörig zu (Besitzpartikel)", pos: "prep", grammarTag: "poss_taa",
    exAr: "الدَّار تَاع جَدِّي كْبِيرَة بَزَّاف.", exTr: "ddar ta3 jeddi kbira bezzaf.", exEn: "My grandfather's house is very big.",
    regionNote: "Algiers default is تَاع (Morocco & western border prefer دْيَال / dyal)."
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعِي", tr: ["ta3i", "ntaa3i", "tayi"],
    en: "my / mine", de: "mein / meiner", pos: "pronoun", grammarTag: "poss_taa",
    exAr: "التَّلِيفُون تَاعِي طَفَى.", exTr: "ttelifoun ta3i Tfa.", exEn: "My phone died."
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعَك", tr: ["ta3ek", "ta3ak", "ntaa3ek"],
    en: "your / yours (sg.)", de: "dein / deiner", pos: "pronoun", grammarTag: "poss_taa",
    exAr: "الْبْرُوقْرَام تَاعَك هَايْل!", exTr: "lprogram ta3ek hayel!", exEn: "Your plan is awesome!"
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعُو", tr: ["ta3ou", "ta3o", "ntaa3ou"],
    en: "his", de: "sein / seiner", pos: "pronoun", gender: "m", grammarTag: "poss_taa",
    exAr: "الطُّومُوبِيل تَاعُو جْدِيدَة.", exTr: "TToumoubil ta3ou jdida.", exEn: "His car is new."
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعْهَا", tr: ["ta3ha", "ta3eha", "ntaa3ha"],
    en: "her / hers", de: "ihr / ihrer (Sg.)", pos: "pronoun", gender: "f", grammarTag: "poss_taa",
    exAr: "الْخْدْمَة تَاعْهَا تْرَانْكِيل بَزَّاف.", exTr: "lkhedma ta3ha trankil bezzaf.", exEn: "Her job is super chill."
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعْنَا", tr: ["ta3na", "ta3ena", "ntaa3na"],
    en: "our / ours", de: "unser / unserer", pos: "pronoun", gender: "pl", grammarTag: "poss_taa",
    exAr: "الْحُومَة تَاعْنَا قْرِيبَة لَلْبْحَر.", exTr: "l7ouma ta3na 9riba l lb7ar.", exEn: "Our neighborhood is close to the sea."
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعْكُم", tr: ["ta3koum", "ta3kom", "ta3kum"],
    en: "your / yours (pl.)", de: "euer / eurer", pos: "pronoun", gender: "pl", grammarTag: "poss_taa",
    exAr: "الدَّار تَاعْكُم شَابَّة بَزَّاف!", exTr: "ddar ta3koum chabba bezzaf!", exEn: "Your house is gorgeous!"
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "تَاعْهُم", tr: ["ta3houm", "ta3hom", "ta3hum"],
    en: "their / theirs", de: "ihr / ihrer (Pl.)", pos: "pronoun", gender: "pl", grammarTag: "poss_taa",
    exAr: "الْمَاكْلَة تَاعْهُم دِيمَا بْنِينَة.", exTr: "lmakla ta3houm dima bnina.", exEn: "Their food is always delicious."
  },
  {
    skill: "algerian-u06-s1", kind: "phrase", ar: "تَاع شْكُون", tr: ["ta3 chkoun", "ta3 shkoun", "nta3 chkoun"],
    en: "whose?", de: "wessen?", pos: "question", grammarTag: "poss_taa",
    exAr: "هَذَا الشَّارْجُور تَاع شْكُون؟", exTr: "hada chcharjour ta3 chkoun?", exEn: "Whose charger is this?"
  },
  {
    skill: "algerian-u06-s1", kind: "word", ar: "دَارْنَا", tr: ["darna", "darena", "ddarna"],
    en: "our home / our family", de: "unser Zuhause / unsere Familie", pos: "noun", gender: "f",
    exAr: "دَارْنَا قْرِيبَة لَلْمِيتْرُو.", exTr: "darna 9riba l lmitrou.", exEn: "Our place is close to the metro."
  },

  // s2: Family & Household
  {
    skill: "algerian-u06-s2", kind: "word", ar: "الْوَالِد", tr: ["lwalid", "baba", "lwalyd"],
    en: "father / dad (respectful)", de: "Vater (respektvoll; kurz: بَابَا)", pos: "noun", gender: "m",
    exAr: "الْوَالِد يَخْدَم فِي بْلِيدَة.", exTr: "lwalid yakhdem f blida.", exEn: "My dad works in Blida."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "الْوَالِدَة", tr: ["lwalida", "yemma", "lwalyda"],
    en: "mother / mom (respectful)", de: "Mutter (respektvoll; warm: يَمَّا)", pos: "noun", gender: "f",
    exAr: "سَلِّم عْلَى الْوَالِدَة بَزَّاف!", exTr: "sellem 3la lwalida bezzaf!", exEn: "Say a big hi to your mom!"
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "خُويَا", tr: ["khouya", "5ouya", "khoya"],
    en: "my brother (also 'bro!')", de: "mein Bruder (auch Anrede: Kumpel!)", pos: "noun", gender: "m",
    exAr: "خُويَا الْكْبِير يَسْكُن فِي وَهْرَان.", exTr: "khouya lkbir yeskoun f wahran.", exEn: "My older brother lives in Oran."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "خْتِي", tr: ["khti", "5ti", "okhti"],
    en: "my sister (also 'sis!')", de: "meine Schwester", pos: "noun", gender: "f",
    exAr: "خْتِي الصْغِيرَة تَقْرَا الطِّبّ.", exTr: "khti ssghira te9ra TTibb.", exEn: "My younger sister studies medicine."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "عَمِّي", tr: ["3ammi", "ammi", "3ami"],
    en: "my paternal uncle (or respectful 'sir')", de: "mein Onkel (väterlicherseits)", pos: "noun", gender: "m",
    exAr: "عَمِّي عَنْدُو حَانُوت فِي الْحُومَة.", exTr: "3ammi 3andou 7anout f l7ouma.", exEn: "My uncle owns a corner shop in the neighborhood."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "خَالِي", tr: ["khali", "5ali", "khaali"],
    en: "my maternal uncle", de: "mein Onkel (mütterlicherseits)", pos: "noun", gender: "m",
    exAr: "غُدْوَا نَرُوحُو عَنْد خَالِي.", exTr: "ghoudwa nrou7ou 3and khali.", exEn: "Tomorrow we're going over to my uncle's."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "جَدِّي", tr: ["jeddi", "djeddi", "jaddi"],
    en: "my grandfather", de: "mein Großvater / Opa", pos: "noun", gender: "m",
    exAr: "جَدِّي يَحْكِي قِصَص شَابَّة.", exTr: "jeddi ya7ki 9iSas chabba.", exEn: "My grandpa tells great stories."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "رَاجْلِي", tr: ["rajli", "radjli", "rajeli"],
    en: "my husband", de: "mein Ehemann", pos: "noun", gender: "m",
    exAr: "رَاجْلِي رَاهُو رَايَح لَلْخْدْمَة دُرْك.", exTr: "rajli rahou raye7 l lkhedma dourk.", exEn: "My husband is heading to work now."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "مَرْتِي", tr: ["marti", "merti", "marati"],
    en: "my wife", de: "meine Ehefrau", pos: "noun", gender: "f",
    exAr: "أَنَا وَمَرْتِي نْحَبُّو السَّفَر.", exTr: "ana w marti n7ebbou ssafar.", exEn: "My wife and I love traveling."
  },
  {
    skill: "algerian-u06-s2", kind: "word", ar: "لُولَاد", tr: ["loulad", "lewlid", "lwlad"],
    en: "the kids / the guys", de: "die Kinder / die Jungs", pos: "noun", gender: "pl",
    exAr: "لُولَاد رَاهُم يَلْعْبُو فِي الْحُومَة.", exTr: "loulad rahoum yal3bou f l7ouma.", exEn: "The kids are playing in the neighborhood."
  },

  // s3: Friends & Algiers People
  {
    skill: "algerian-u06-s3", kind: "word", ar: "صَاحْبِي", tr: ["sa7bi", "sahbi", "sa7bii"],
    en: "my friend (m.)", de: "mein Freund / Kumpel", pos: "noun", gender: "m", root: "ص-ح-ب",
    exAr: "صَاحْبِي جَا مِن عَنَّابَة الْبَارَح.", exTr: "sa7bi ja men 3annaba lbare7.", exEn: "My friend came from Annaba yesterday."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "صَاحَبْتِي", tr: ["sa7ebti", "sahbti", "sa7bti"],
    en: "my friend (f.)", de: "meine Freundin", pos: "noun", gender: "f", root: "ص-ح-ب",
    exAr: "صَاحَبْتِي تَسْكُن فِي حَيْدْرَا.", exTr: "sa7ebti teskoun f 7aydra.", exEn: "My friend (f.) lives in Hydra."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "جَارْنَا", tr: ["jarna", "djarna", "jarena"],
    en: "our neighbor (m.)", de: "unser Nachbar", pos: "noun", gender: "m",
    exAr: "جَارْنَا رَاجَل ضْرِيف بَزَّاف.", exTr: "jarna rajel Drif bezzaf.", exEn: "Our neighbor is a really kind man."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "الدْرَارِي", tr: ["ddrari", "drari", "eddrari"],
    en: "the kids / children", de: "die Kinder", pos: "noun", gender: "pl", tier: 2,
    exAr: "الدْرَارِي رَاهُم فِي الْمَسِيد دُرْك.", exTr: "ddrari rahoum f lmsid dourk.", exEn: "The kids are at school right now."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "رَاجَل", tr: ["rajel", "radjel", "rajal"],
    en: "man", de: "Mann", pos: "noun", gender: "m",
    exAr: "هَذَاك الرَّاجَل عَاوْنِّي فِي الطَّرِيق.", exTr: "hadak rrajel 3awenni f TTri9.", exEn: "That man helped me on the road."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "مْرَا", tr: ["mra", "mraa", "emra"],
    en: "woman", de: "Frau", pos: "noun", gender: "f",
    exAr: "وَاحْد الْمْرَا سَقْسَاتْنِي عْلَى لَاغَار.", exTr: "wa7d lmra sa9satni 3la lagar.", exEn: "A woman asked me about the station."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "طْفَل", tr: ["Tfel", "tfel", "Tfal"],
    en: "boy / young guy", de: "Junge / junger Mann", pos: "noun", gender: "m",
    exAr: "هَذَا الطْفَل يَهْدَر تْلَات لُغَات.", exTr: "hada TTfel yehder tlat loughat.", exEn: "This guy speaks several languages."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "طَفْلَة", tr: ["Tafla", "tefla", "tfla"],
    en: "girl / young woman", de: "Mädchen / junge Frau", pos: "noun", gender: "f",
    exAr: "هَذِيك الطَفْلَة تَخْدَم مْعَا خْتِي.", exTr: "hadik TTafla takhdem m3a khti.", exEn: "That girl works with my sister."
  },
  {
    skill: "algerian-u06-s3", kind: "chunk", ar: "نَاس مْلَاح", tr: ["nas mla7", "nas mlah", "nass mla7"],
    en: "nice / good people", de: "nette / gute Leute", pos: "chunk", gender: "pl",
    exAr: "نَاس الْحُومَة هَذِي قَاع نَاس مْلَاح.", exTr: "nas l7ouma hadi ga3 nas mla7.", exEn: "People in this neighborhood are all nice."
  },
  {
    skill: "algerian-u06-s3", kind: "word", ar: "فَامِيلِيَا", tr: ["familiya", "l'familia", "famila"],
    en: "family (Fr./Sp. loan)", de: "Familie", pos: "noun", gender: "f",
    exAr: "الْوِيكَاند نَرُوح نْشُوف الْفَامِيلِيَا.", exTr: "lweekend nrou7 nchouf lfamiliya.", exEn: "This weekend I'm going to see the family."
  },

  // s4: Adjectives & Agreement
  {
    skill: "algerian-u06-s4", kind: "word", ar: "كْبِير", tr: ["kbir", "kbiir", "kebir"],
    en: "big / old (person)", de: "groß / älter", pos: "adj", root: "ك-ب-ر",
    exAr: "عَنْدْهُم دَار كْبِيرَة فِي الْقُبَّة.", exTr: "3andhoum dar kbira f l9oubba.", exEn: "They have a big house in Kouba."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "صْغِير", tr: ["sghir", "s8ir", "sghiir"],
    en: "small / young", de: "klein / jung", pos: "adj", root: "ص-غ-ر",
    exAr: "هَذَا الْحَانُوت صْغِير بَصَّح فِيه كُلّ شِي.", exTr: "hada l7anout sghir bassa7 fih koul chi.", exEn: "This shop is small but has everything."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "جْدِيد", tr: ["jdid", "djdid", "jdiid"],
    en: "new", de: "neu", pos: "adj", root: "ج-د-د",
    exAr: "شْرِيت تَلِيفُون جْدِيد الْبَارَح.", exTr: "chrit telifoun jdid lbare7.", exEn: "I bought a new phone yesterday."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "قْدِيم", tr: ["9dim", "qdim", "gdim"],
    en: "old (things)", de: "alt (Dinge)", pos: "adj", root: "ق-د-م",
    exAr: "الْقَصْبَة حُومَة قْدِيمَة وَمَعْرُوفَة.", exTr: "l9aSba 7ouma 9dima w ma3roufa.", exEn: "The Casbah is an old and famous quarter."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "شَابّ", tr: ["chabb", "chab", "shabb"],
    en: "beautiful / handsome / nice", de: "schön / hübsch / toll", pos: "adj",
    exAr: "وَلَّه غِير بْلَاصَة شَابَّة بَزَّاف!", exTr: "wellah ghir blaSa chabba bezzaf!", exEn: "Honestly a really beautiful place!",
    regionNote: "Algiers default is شَابّ/شَابَّة (Morocco uses زْوِين)."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "هَايْل", tr: ["hayel", "hayl", "haayel"],
    en: "awesome / great", de: "super / mega / großartig", pos: "adj", tier: 2,
    exAr: "الْجَوّ الْيُوم هَايْل لَلْبْحَر.", exTr: "ljaw lyoum hayel l lb7ar.", exEn: "The vibe/weather today is awesome for the beach."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "سَاهَل", tr: ["sahel", "sahl", "saahel"],
    en: "easy", de: "einfach / leicht", pos: "adj", root: "س-ه-ل",
    exAr: "الْمِيتْرُو سَاهَل بَزَّاف، مَا تْخَافْش.", exTr: "lmitrou sahel bezzaf, ma tkhafch.", exEn: "The metro is super easy, don't worry."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "صْعِيب", tr: ["s3ib", "s3iib", "sa3ib"],
    en: "hard / difficult", de: "schwierig / hart", pos: "adj", root: "ص-ع-ب",
    exAr: "النُّطْق تَاع ع صْعِيب فِي الْبْدَايَة.", exTr: "nnoT9 ta3 3 s3ib f lbdaya.", exEn: "Pronouncing ع is hard at first."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "ضْرِيف", tr: ["Drif", "drif", "Driif"],
    en: "kind / gentle / sweet (person)", de: "nett / lieb / freundlich", pos: "adj", tier: 2,
    exAr: "الْجَارَة تَاعْنَا ضْرِيفَة بَزَّاف.", exTr: "ljara ta3na Drifa bezzaf.", exEn: "Our neighbor (f.) is super sweet."
  },
  {
    skill: "algerian-u06-s4", kind: "word", ar: "مْلِيح", tr: ["mli7", "mlih", "mlii7"],
    en: "good / fine (pl. مْلَاح)", de: "gut (Pl. مْلَاح — nie Shami منيح!)", pos: "adj",
    exAr: "هَذَا الْبْرُوقْرَام مْلِيح بَزَّاف.", exTr: "hada lprogram mli7 bezzaf.", exEn: "This plan is really good."
  },
];
