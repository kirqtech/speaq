export type RawExpansionLexeme = {
  unit:
    | "algerian-u01"
    | "algerian-u02"
    | "algerian-u03"
    | "algerian-u04"
    | "algerian-u05"
    | "algerian-u06"
    | "algerian-u07"
    | "algerian-u08"
    | "algerian-u09"
    | "algerian-u10"
    | "algerian-u11"
    | "algerian-u12";
  kind: "word" | "chunk" | "phrase" | "sentence";
  ar: string;
  tr: string[];
  en: string;
  de: string;
  pos: string;
  root?: string;
  gender?: "m" | "f" | "pl";
  register?: "spoken" | "whatsapp";
  regionNote?: string;
  grammarTag?: string;
  exAr: string;
  exTr: string;
  exEn: string;
  notes?: string;
};

export const ALGERIAN_EXPANSION_PART1: RawExpansionLexeme[] = [
  // =========================================================================
  // UNIT 1 — Deeper Greetings, Reactions & Street Openers (34 items)
  // =========================================================================
  {
    unit: "algerian-u01", kind: "phrase", ar: "يَا خُو", tr: ["ya khou", "ya 5ou", "yakhou"],
    en: "bro / man (friendly opener)", de: "Bruder / Alter (lockere Anrede)", pos: "interj",
    exAr: "يَا خُو، كُلْ شِي رَاهُو مْرِيقَل الْيُوم؟", exTr: "ya khou, koul chi rahou mrigel lyoum?", exEn: "Bro, is everything sorted today?",
    notes: "Even shorter than خُويَا — ubiquitous in Algiers cafés and street banter."
  },
  {
    unit: "algerian-u01", kind: "word", ar: "تْعَيِّش", tr: ["t3ayyech", "t3ayech", "t3ayich"],
    en: "please / do me a favor (warm)", de: "bitte / sei so lieb (herzlich)", pos: "interj", root: "ع-ي-ش",
    exAr: "تْعَيِّش خْتِي، خَلِّيلِي الْبَاب مَفْتُوح شُوَيَّة.", exTr: "t3ayyech khti, khallili lbab meftou7 chwiya.", exEn: "Please sis, leave the door open a little.",
    notes: "Lit. 'may you live' — one of the warmest Algiers ways to say please or thanks."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "عْلَى سَلَامْتَك", tr: ["3la slamtek", "3la salamtak", "3la slemtek"],
    en: "welcome back / glad you're safe", de: "schön dass du da bist / gut angekommen", pos: "phrase", root: "س-ل-م",
    exAr: "عْلَى سَلَامْتَك خُويَا، طُوَّلْت فِي الْغُرْبَة!", exTr: "3la slamtek khouya, Tawwelt f lghorba!", exEn: "Welcome back bro, you stayed abroad a long time!",
    notes: "Said after a trip, illness, or even arriving safely home."
  },
  {
    unit: "algerian-u01", kind: "sentence", ar: "مَا تْقُولْلِيش", tr: ["ma tgoullich", "ma t9oullich", "matgoullich"],
    en: "don't tell me! / no way!", de: "sag bloß nicht! / echt jetzt?", pos: "sentence", root: "ق-و-ل",
    exAr: "مَا تْقُولْلِيش فَاتَك الْبُوس عْلَى دْقِيقَة!", exTr: "ma tgoullich fatek lbous 3la d9i9a!", exEn: "No way you missed the bus by one minute!"
  },
  {
    unit: "algerian-u01", kind: "sentence", ar: "وَاللهْ مَا عْلَابَالِي", tr: ["wallah ma 3labali", "wllah ma 3labali", "wallah ma 3la bali"],
    en: "I swear I have no idea", de: "ich schwör, ich hab keine Ahnung", pos: "sentence",
    exAr: "وَاللهْ مَا عْلَابَالِي وِينْ رَاحُو الدَّرَارِي.", exTr: "wallah ma 3labali win ra7ou ddrari.", exEn: "I swear I have no idea where the guys went."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "مَاكَايْن حَتَّى مُشْكِل", tr: ["makayn 7atta mouchkil", "makayen 7ata mouchkil", "makach mouchkil"],
    en: "there's no problem at all", de: "überhaupt kein Problem", pos: "phrase", root: "ش-ك-ل",
    exAr: "خُوذْ وَقْتَك، مَاكَايْن حَتَّى مُشْكِل.", exTr: "khoud wa9tek, makayn 7atta mouchkil.", exEn: "Take your time, there's no problem at all."
  },
  {
    unit: "algerian-u01", kind: "chunk", ar: "مَاشِي قَاع", tr: ["machi ga3", "machi 9a3", "machi gaa"],
    en: "not at all", de: "überhaupt nicht / gar nicht", pos: "chunk",
    exAr: "هَذِي الْخَدْمَة مَاشِي قَاع صْعِيبَة.", exTr: "hadi lkhedma machi ga3 s3iba.", exEn: "This job isn't hard at all.",
    notes: "Algiers signature intensifier قَاع (ga3) gives strong punch to negation."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "وَاشْ كَايْن جْدِيد", tr: ["wach kayn jdid", "wash kayen jdid", "wach kayn jdyd"],
    en: "what's new?", de: "was gibt's Neues?", pos: "question", root: "ج-د-د",
    exAr: "السَّلَام صَاحْبِي، وَاشْ كَايْن جْدِيد عَنْدَك؟", exTr: "ssalam sa7bi, wach kayn jdid 3andek?", exEn: "Hey friend, what's new with you?"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "فَرْحَت بْشُوفْتَك", tr: ["fra7t b chouftek", "fer7et bchouftek", "fraht b chouftek"],
    en: "so happy to see you", de: "schön dich zu sehen / freu mich über deinen Besuch", pos: "phrase", root: "ف-ر-ح",
    exAr: "وَاللهْ فَرْحَت بْشُوفْتَك بَعْد كُلّ هَذَا الْوَقْت.", exTr: "wallah fra7t b chouftek ba3d koul hada lwa9t.", exEn: "I'm honestly so happy to see you after all this time."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "وِينْ غَبَرْت", tr: ["win ghabert", "win 8abert", "win ghabart"],
    en: "where've you been hiding? (long time no see)", de: "wo hast du dich versteckt? (lang nicht gesehen)", pos: "question", root: "غ-ب-ر",
    exAr: "يَا لْخَاوَا، وِينْ غَبَرْت هَذَا الشَّهْر؟", exTr: "ya lkhawa, win ghabert hada chhar?", exEn: "Man, where've you been disappearing to this month?"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "هَذِي غِيبَة", tr: ["hadi ghiba", "hadhi 8iba", "hadi ghyba"],
    en: "long time no see! (lit. what an absence)", de: "lange nicht gesehen!", pos: "phrase", root: "غ-ي-ب",
    exAr: "أَهْلًا خُويَا، هَذِي غِيبَة طْوِيلَة!", exTr: "ahlan khouya, hadi ghiba Twila!", exEn: "Hey bro, it's been ages!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "مَا شَفْنَاكْش", tr: ["ma chafnakch", "ma chefnekch", "ma chafnaksh"],
    en: "we haven't seen you around", de: "wir haben dich gar nicht mehr gesehen", pos: "phrase", root: "ش-و-ف",
    exAr: "مَا شَفْنَاكْش فِي الْحُومَة هَذِي الْإِيَّام.", exTr: "ma chafnakch f l7ouma hadi liyam.", exEn: "We haven't seen you around the neighborhood these days."
  },
  {
    unit: "algerian-u01", kind: "word", ar: "دَاكُور", tr: ["dakour", "d'accord", "dacor"],
    en: "okay / agreed (Fr. d'accord)", de: "einverstanden / alles klar (frz. d'accord)", pos: "interj",
    exAr: "دَاكُور خُويَا، نْتْلَاقَاو عْلَى السَّتَّة.", exTr: "dakour khouya, ntla9aw 3la ssetta.", exEn: "Agreed bro, we'll meet at six.",
    notes: "Direct Algiers borrowing from French d'accord."
  },
  {
    unit: "algerian-u01", kind: "word", ar: "مْنَوَّر", tr: ["mnawwar", "mnowar", "mnawar"],
    en: "shining / welcome (you light the place up)", de: "strahlend / schön dass du da bist", pos: "adj", root: "ن-و-ر", gender: "m",
    exAr: "رَاك مْنَوَّر الْقَهْوَة الْيُوم يَا صَاحْبِي!", exTr: "rak mnawwar l9ahwa lyoum ya sa7bi!", exEn: "You're lighting up the café today, my friend!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "رَبِّي يْسَتَّر", tr: ["rabbi ysettar", "rabi yseter", "rabbi yester"],
    en: "may God protect us / fingers crossed", de: "hoffentlich geht alles gut (Gott schütze)", pos: "phrase", root: "س-ت-ر",
    exAr: "الطَّرِيق زَلْجَة، رَبِّي يْسَتَّر.", exTr: "TTri9 zalja, rabbi ysettar.", exEn: "The road is slippery, God protect us."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "عْلَى رَاسِي وْعَيْنِي", tr: ["3la rasi w 3ini", "3la rassi w 3ayni", "3la rasi w 3ayni"],
    en: "gladly / with pleasure (on my head & eye)", de: "sehr gerne / selbstverständlich", pos: "phrase", root: "ر-أ-س",
    exAr: "بْرَك قُولِّي وَاشْ تْسَحَّق، عْلَى رَاسِي وْعَيْنِي.", exTr: "bark 9oulli wach tsa77a9, 3la rasi w 3ini.", exEn: "Just tell me what you need, gladly."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "فِيهَا خِير", tr: ["fiha khir", "fiha 5ir", "fiha kheir"],
    en: "it's for the best / something good will come of it", de: "es ist für etwas gut / wird schon gutgehen", pos: "phrase", root: "خ-ي-ر",
    exAr: "مَا تْزْعَفْش كِي مَا قَبْلُوكْش، فِيهَا خِير.", exTr: "ma tz3afch ki ma 9abloukch, fiha khir.", exEn: "Don't be upset they didn't accept you, it's for the best."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "بْصَحْتَك وَرَاحْتَك", tr: ["bsa7tek w ra7tek", "bsahtek w rahtek", "b sa7tek w ra7tek"],
    en: "enjoy and relax (after shower/food/haircut)", de: "wohl bekomm's / genieß es!", pos: "phrase", root: "ص-ح-ح",
    exAr: "خْرَجْت مْن الْحَمَّام؟ بْصَحْتَك وَرَاحْتَك!", exTr: "khrejt men l7ammam? bsa7tek w ra7tek!", exEn: "Just got out of the bath? Enjoy and rest!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "رَبِّي يْهَنِّيك", tr: ["rabbi yhannik", "rabi yhennik", "rabbi yhanniik"],
    en: "may God bring you peace / congrats (weddings/news)", de: "viel Glück / alles Gute (Segenswunsch)", pos: "phrase", root: "ه-ن-أ",
    exAr: "رَبِّي يْهَنِّيك فِي الدَّار الْجْدِيدَة!", exTr: "rabbi yhannik f ddar ljdida!", exEn: "May God bless you with peace in the new home!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "يَا لَطِيف", tr: ["ya laTif", "ya latif", "yalatif"],
    en: "good grief! / oh my goodness!", de: "ach du meine Güte! / du lieber Himmel!", pos: "interj", root: "ل-ط-ف",
    exAr: "يَا لَطِيف عْلَى السَّخَانَة تَاع الْيُوم!", exTr: "ya laTif 3la ssakhana ta3 lyoum!", exEn: "Oh my goodness, this heat today!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "قُولِّي الصَّح", tr: ["9oulli ssa7", "goulli ssa7", "goulli ssah"],
    en: "tell me the truth / be honest", de: "sag mir ehrlich", pos: "phrase", root: "ص-ح-ح",
    exAr: "قُولِّي الصَّح، عَجْبَك الْمَطْعَم وَلَّا لَا؟", exTr: "9oulli ssa7, 3ajbek lmaT3am wella la?", exEn: "Be honest, did you like the restaurant or not?"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "بْلَا مَا تْقُول", tr: ["bla ma tgoul", "bla ma t9oul", "bla matgoul"],
    en: "no need to say it / goes without saying", de: "brauchst du nicht zu sagen / klar doch", pos: "phrase", root: "ق-و-ل",
    exAr: "نْجِيبْلَك قَهْوَة؟ — بْلَا مَا تْقُول!", exTr: "njiblek 9ahwa? — bla ma tgoul!", exEn: "Should I grab you a coffee? — Goes without saying!"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "تْفَكَّرْتَك", tr: ["tfakkartek", "tfakartek", "tfekkertak"],
    en: "I thought of you / you crossed my mind", de: "ich habe an dich gedacht", pos: "verb", root: "ف-ك-ر", register: "whatsapp",
    exAr: "كِي شَفْت الْكِتَاب تْفَكَّرْتَك دِيرِيكْت.", exTr: "ki cheft lkitab tfakkartek dirikt.", exEn: "When I saw the book I immediately thought of you."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "لَابَاس عْلِيكُم", tr: ["labas 3likoum", "la bas 3likoum", "labess 3likom"],
    en: "are you all doing okay? / hope you're all well", de: "geht's euch allen gut?", pos: "phrase",
    exAr: "السَّلَام، لَابَاس عْلِيكُم وَعْلَى لْوْلَاد؟", exTr: "ssalam, labas 3likoum w 3la loulad?", exEn: "Hi, are you all and the kids doing well?"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "سَبْحَانَ اللَّه", tr: ["sob7an allah", "seb7an llah", "sobhan allah"],
    en: "wow / glory be to God (surprise or awe)", de: "unglaublich / Wahnsinn (Staunen)", pos: "phrase", root: "س-ب-ح",
    exAr: "سَبْحَانَ اللَّه، كِيفَاش تْبَدَّل الْحَال بَالْخَف!", exTr: "sob7an allah, kifach tbeddel l7al b lkhaf!", exEn: "Wow, how fast the weather changed!"
  },
  {
    unit: "algerian-u01", kind: "word", ar: "سْلَامَات", tr: ["slamat", "salamet", "salamaat"],
    en: "hi / cheers / get well soon (casual)", de: "hey / alles Gute (lockerer Gruß)", pos: "interj", root: "س-ل-م", register: "whatsapp",
    exAr: "سْلَامَات خُويَا، كُلّ شِي مْرِيقَل؟", exTr: "slamat khouya, koul chi mrigel?", exEn: "Hey bro, everything good?"
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "اللهْ يْخَلِّي لَكْ وَالْدِيك", tr: ["allah ykhalli lek waldik", "llah y5alli lek waldik", "rabbi ykhalli waldik"],
    en: "God bless your parents (deep thanks)", de: "vielen Dank (Segenswunsch für die Eltern)", pos: "phrase", root: "خ-ل-و",
    exAr: "صَحِّيت عْلَى الْمُسَاعَدَة، اللهْ يْخَلِّي لَكْ وَالْدِيك.", exTr: "sa77it 3la lmousa3ada, allah ykhalli lek waldik.", exEn: "Thanks for the help, God bless your parents."
  },
  {
    unit: "algerian-u01", kind: "word", ar: "أَهْلًا", tr: ["ahlan", "ahlen", "ahla"],
    en: "hey / welcome (warm)", de: "hallo / herzlich willkommen", pos: "interj", root: "أ-ه-ل",
    exAr: "أَهْلًا بْصَاحْبِي! ادْخُل تْفَضَّل.", exTr: "ahlan b sa7bi! odkhol tfaddal.", exEn: "Hey my friend! Come on in."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "كُلْشِي مْرِيقَل", tr: ["koulchi mrigel", "koul chi mrigl", "kolchi mriguel"],
    en: "everything is sorted / all set", de: "alles geregelt / alles im Griff", pos: "phrase",
    exAr: "تْهَنَّى، الْبْرُوقْرَام تَاع غُدْوَا كُلْشِي مْرِيقَل.", exTr: "thanna, lbrougram ta3 ghodwa koulchi mrigel.", exEn: "Relax, tomorrow's plan is all sorted.",
    notes: "مْرِيقَل (mrigel) comes from French 'réglé' — pure Algiers everyday gold."
  },
  {
    unit: "algerian-u01", kind: "word", ar: "مْرِيقَل", tr: ["mrigel", "mriguel", "mrigl"],
    en: "sorted / legit / reliable (Fr. réglé)", de: "geregelt / korrekt / verlässlich", pos: "adj", gender: "m",
    exAr: "صَاحْبِي رَاجَل مْرِيقَل، عَمْرُو مَا يْخْلِف.", exTr: "sa7bi rajel mrigel, 3amrou ma yekhlef.", exEn: "My friend's a stand-up guy, he never lets you down."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "بْنِيَّتِي", tr: ["b niyyti", "bniyeti", "bniyyti"],
    en: "honestly / in good faith", de: "ehrlich gemeint / in bester Absicht", pos: "adv", root: "ن-و-ي",
    exAr: "بْنِيَّتِي رَاهُو الْوَقْت دْرُوك بَاشْ نَمْشُو.", exTr: "b niyyti rahou lwa9t drouk bach nemchou.", exEn: "Honestly it's time to head out now."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "مَا تْعَبْش رُوحَك", tr: ["ma t3abch rou7ek", "ma t3ebch rouhek", "mat3abch rou7ek"],
    en: "don't tire yourself / don't bother", de: "mach dir keinen Umstand / streng dich nicht an", pos: "phrase", root: "ت-ع-ب",
    exAr: "غِير قْعُد، مَا تْعَبْش رُوحَك بَاشْ تْوَقَّف.", exTr: "ghir g3od, ma t3abch rou7ek bach twa99ef.", exEn: "Just stay seated, don't bother getting up."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "تْهَلَّى فِي رُوحَك", tr: ["thalla f rou7ek", "tehalla fi rouhek", "thala f rou7ek"],
    en: "take good care of yourself (m.)", de: "pass gut auf dich auf", pos: "phrase",
    exAr: "رَانِي رَايَح، تْهَلَّى فِي رُوحَك خُويَا!", exTr: "rani raye7, thalla f rou7ek khouya!", exEn: "I'm heading out, take good care of yourself bro!",
    notes: "To a woman: تْهَلَّاي فِي رُوحَك. Plural: تْهَلَّاو فِي رْوَاحْكُم."
  },
  {
    unit: "algerian-u01", kind: "phrase", ar: "نْعَرْفَك مْن قْبَل", tr: ["na3refk men 9bel", "na3rfek men gbel", "na3refek men 9bel"],
    en: "I recognize you from before", de: "ich kenne dich doch von früher", pos: "sentence", root: "ع-ر-ف",
    exAr: "سْمَحْلِي، قُولِّي نْعَرْفَك مْن قْبَل مْن الْجَامْعَة؟", exTr: "sma7li, 9oulli na3refk men 9bel men ljam3a?", exEn: "Excuse me, tell me, do I know you from before at uni?"
  },

  // =========================================================================
  // UNIT 2 — Copula States, Wants, Possession & Negation (32 items)
  // =========================================================================
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَانِي مْزَرُّوب", tr: ["rani mzarrub", "rani mzaroub", "rani mzeroub"],
    en: "I'm in a rush / hurried", de: "ich hab's eilig / ich bin im Stress", pos: "sentence", root: "ز-ر-ب", grammarTag: "copula_rani",
    exAr: "سْمَحْلِي، رَانِي مْزَرُّوب لَازَم نْلَحَّق الْبُوس.", exTr: "sma7li, rani mzarrub lazem nla77a9 lbous.", exEn: "Sorry, I'm in a rush, I have to catch the bus."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَانِي وَاجَد", tr: ["rani wajed", "rani wajd", "rani wejed"],
    en: "I'm ready (m.)", de: "ich bin fertig / bereit", pos: "sentence", root: "و-ج-د", gender: "m", grammarTag: "copula_rani",
    exAr: "هَيَّا، رَانِي وَاجَد نْخَرْجُو دْرُوك!", exTr: "hayya, rani wajed nkherjou drouk!", exEn: "Let's go, I'm ready to head out now!"
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَانِي حَاصَل", tr: ["rani 7aSel", "rani 7asel", "rani hasel"],
    en: "I'm stuck / trapped", de: "ich stecke fest", pos: "sentence", root: "ح-ص-ل", gender: "m", grammarTag: "copula_rani",
    exAr: "رَانِي حَاصَل فِي الْإِيمْبُوتْيَاج مْن الصَّبَاح.", exTr: "rani 7aSel f limboutyaj men ssba7.", exEn: "I've been stuck in traffic since morning."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَانِي مْشُوكِي", tr: ["rani mchouki", "rani mchoki", "rani mshoki"],
    en: "I'm shocked (Fr. choqué)", de: "ich bin geschockt (frz. choqué)", pos: "sentence", grammarTag: "copula_rani",
    exAr: "كِي سَمَعْت الْخْبَر، رَانِي مْشُوكِي وَالله.", exTr: "ki sma3t lkhbar, rani mchouki wallah.", exEn: "When I heard the news, I swear I'm shocked."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَاهِي تَشْتِي", tr: ["rahi techti", "rahi tachti", "rahi teshti"],
    en: "it's raining right now", de: "es regnet gerade", pos: "sentence", root: "ش-ت-و", grammarTag: "copula_rani",
    exAr: "هَزّ الْمَظَلَّة، رَاهِي تَشْتِي بَرَّا.", exTr: "hezz lmaDalla, rahi techti barra.", exEn: "Grab the umbrella, it's raining outside."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "رَاهُو مْغَطِّي", tr: ["rahou mghaTTi", "rahou m8atti", "raho mghatti"],
    en: "he/it is covered (e.g. sky overcast)", de: "es ist bedeckt / zugedeckt", pos: "sentence", root: "غ-ط-و",
    exAr: "الْحَال رَاهُو مْغَطِّي، بَالَاك تَصُبّ.", exTr: "l7al rahou mghaTTi, balak tsubb.", exEn: "The sky is overcast, maybe it'll pour."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "رَاهُم يَسْتَنَّاو", tr: ["rahoum yestannaw", "rahom yestenaw", "rahoum yestenaw"],
    en: "they're waiting", de: "sie warten gerade", pos: "sentence", root: "أ-ن-ي",
    exAr: "عَجِّل شُوَيَّة، الدَّرَارِي رَاهُم يَسْتَنَّاو تَحْت.", exTr: "3ajjel chwiya, ddrari rahoum yestannaw ta7t.", exEn: "Hurry up a bit, the guys are waiting downstairs."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا رَانِيش قَادَر", tr: ["ma ranich 9ader", "ma ranich gader", "maranich 9ader"],
    en: "I can't handle it / I'm not able (m.)", de: "ich schaff's nicht / ich bin nicht in der Lage", pos: "sentence", root: "ق-د-ر", grammarTag: "neg_ma_sh",
    exAr: "مَا رَانِيش قَادَر نَخْرَج الْيُوم، تَعْبَان بَزَّاف.", exTr: "ma ranich 9ader nekhrj lyoum, ta3ban bezzaf.", exEn: "I'm not up for going out today, too tired."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا رَاكْش فْرَاغ", tr: ["ma rakch feragh", "ma rakch faragh", "marakch faragh"],
    en: "you're not free (m.)", de: "du hast keine freie Zeit", pos: "sentence", root: "ف-ر-غ", grammarTag: "neg_ma_sh",
    exAr: "كِي تْشُوف رُوحَك مَا رَاكْش فْرَاغ، خَبَّرْنِي.", exTr: "ki tchouf rou7ek ma rakch faragh, khabbarni.", exEn: "When you see you're not free, let me know."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا عَنْدُوشْ الْوَقْت", tr: ["ma 3andouch lwa9t", "ma 3andouch lwaqt", "ma 3andoch lwa9t"],
    en: "he doesn't have time", de: "er hat keine Zeit", pos: "sentence", root: "و-ق-ت", grammarTag: "neg_ma_sh",
    exAr: "خُويَا مَا عَنْدُوشْ الْوَقْت هَذِي السِّيمَانَة.", exTr: "khouya ma 3andouch lwa9t hadi ssimana.", exEn: "My brother doesn't have time this week."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا عَنْدِي حَتَّى فِكْرَة", tr: ["ma 3andi 7atta fikra", "ma 3andi 7ata fekra", "ma3andi 7atta fikra"],
    en: "I don't have the slightest idea", de: "ich habe nicht die geringste Ahnung", pos: "sentence", root: "ف-ك-ر", grammarTag: "neg_ma_sh",
    exAr: "وَاللهْ مَا عَنْدِي حَتَّى فِكْرَة عَلَى السُّومَة.", exTr: "wallah ma 3andi 7atta fikra 3la ssouma.", exEn: "Honestly I have no idea about the price."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا يْهَمْنِيش", tr: ["ma yhemnich", "ma yehamnich", "mayhemnich"],
    en: "I don't care / doesn't matter to me", de: "ist mir egal / macht mir nichts aus", pos: "sentence", root: "ه-م-م", grammarTag: "neg_ma_sh",
    exAr: "وِينْ نَاكْلُو؟ مَا يْهَمْنِيش، اخْتَار نْتَا.", exTr: "win naklou? ma yhemnich, khtar nta.", exEn: "Where should we eat? Doesn't matter to me, you pick."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا يْصْلَحْش", tr: ["ma ySla7ch", "ma yesla7ch", "ma ysla7sh"],
    en: "it's no good / won't work", de: "taugt nichts / funktioniert so nicht", pos: "sentence", root: "ص-ل-ح", grammarTag: "neg_ma_sh",
    exAr: "هَذَا الشَّارْجُور قْدِيم، مَا يْصْلَحْش قَاع.", exTr: "hada chcharjour 9dim, ma ySla7ch ga3.", exEn: "This charger is old, it's completely useless."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا يَكْفِيش", tr: ["ma yekfich", "ma yakfich", "mayekfich"],
    en: "it's not enough", de: "es reicht nicht", pos: "sentence", root: "ك-ف-ي", grammarTag: "neg_ma_sh",
    exAr: "نُصّ سَاعَة مَا يَكْفِيش بَاشْ نَوَصْلُو لَلْمَطَار.", exTr: "nuSS sa3a ma yekfich bach nwasslou l lmaTar.", exEn: "Half an hour isn't enough to get to the airport."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا تْخَمَّمْش", tr: ["ma tkhammamch", "ma t5ammamch", "matkhamemch"],
    en: "don't worry / don't overthink it", de: "mach dir keinen Kopf / grübel nicht", pos: "sentence", root: "خ-م-م", grammarTag: "neg_ma_sh",
    exAr: "مَا تْخَمَّمْش بَزَّاف، رَاح تْفُوت سَاهْلَة.", exTr: "ma tkhammamch bezzaf, ra7 tfout sahla.", exEn: "Don't overthink it, it'll go smoothly."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا تْخَافْش", tr: ["ma tkhafch", "ma t5afch", "matkhafsh"],
    en: "don't be scared / don't worry", de: "hab keine Angst / keine Sorge", pos: "sentence", root: "خ-و-ف", grammarTag: "neg_ma_sh",
    exAr: "مَا تْخَافْش، رَانِي مْعَاك فِي كُلّ حَاجَة.", exTr: "ma tkhafch, rani m3ak f koul 7aja.", exEn: "Don't worry, I've got your back in everything."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا تَسْتَنَّانِيش", tr: ["ma testannanich", "ma tstennanich", "matestananich"],
    en: "don't wait for me", de: "warte nicht auf mich", pos: "sentence", root: "أ-ن-ي", grammarTag: "neg_ma_sh",
    exAr: "غَادِي نْعَطَّل، ابْدَاو الْعْشَا، مَا تَسْتَنَّانِيش.", exTr: "ghadi n3aTTal, bdaw l3cha, ma testannanich.", exEn: "I'll be late, start dinner, don't wait for me."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "عَنْدِي صْوَارَد", tr: ["3andi sward", "3andi swareud", "3andi swared"],
    en: "I have money / cash on me", de: "ich hab Geld / Bares dabei", pos: "phrase",
    exAr: "تْهَنَّى، عَنْدِي صْوَارَد لَلْقَهْوَة الْيُوم.", exTr: "thanna, 3andi sward l l9ahwa lyoum.", exEn: "Relax, I've got cash for coffee today.",
    notes: "صْوَارَد (sward) is the everyday Algiers word for money (alongside دْرَاهَم)."
  },
  {
    unit: "algerian-u02", kind: "word", ar: "دْرَاهَم", tr: ["drahem", "draham", "drahm"],
    en: "money", de: "Geld", pos: "noun", root: "د-ر-ه-م", gender: "pl",
    exAr: "مَا بْقَاوْلِيش دْرَاهَم قَاع فِي الْجِيب.", exTr: "ma b9awlich drahem ga3 f ljib.", exEn: "I have zero money left in my pocket."
  },
  {
    unit: "algerian-u02", kind: "word", ar: "خَاصْنِي", tr: ["khaSSni", "5assni", "khasni"],
    en: "I need / I'm missing", de: "mir fehlt / ich brauche", pos: "verb", root: "خ-ص-ص",
    exAr: "خَاصْنِي شُوَيَّة نُوم، مَا رْقَدْتْش مْلِيح.", exTr: "khaSSni chwiya noum, ma r9edtch mli7.", exEn: "I need some sleep, I didn't sleep well."
  },
  {
    unit: "algerian-u02", kind: "word", ar: "نَتْمَنَّى", tr: ["netmanna", "natmana", "netmena"],
    en: "I wish / I hope", de: "ich wünsche mir / ich hoffe", pos: "verb", root: "م-ن-ي",
    exAr: "نَتْمَنَّى تْكُون الْعْطْلَة تَاعَك هَايْلَة.", exTr: "netmanna tkoun l3oTla ta3ek hayla.", exEn: "I hope your vacation is awesome."
  },
  {
    unit: "algerian-u02", kind: "word", ar: "نْفَضَّل", tr: ["nfaDDal", "nfaddel", "nfedel"],
    en: "I prefer", de: "ich bevorzuge / mir ist lieber", pos: "verb", root: "ف-ض-ل",
    exAr: "نْفَضَّل نْمْشِي عْلَى رَجْلَيَّا كِي يْكُون الْحَال شَاب.", exTr: "nfaDDal nemchi 3la rejliya ki ykoun l7al chab.", exEn: "I prefer walking when the weather is nice."
  },
  {
    unit: "algerian-u02", kind: "chunk", ar: "لَازَمْلِي", tr: ["lazemli", "lazmli", "lazemly"],
    en: "I really need to / I have to", de: "ich muss unbedingt", pos: "chunk", root: "ل-ز-م",
    exAr: "لَازَمْلِي نْرُوح لَلْبَانْك قْبَل مَا تْسَكَّر.", exTr: "lazemli nrou7 l lbank 9bel ma tsakker.", exEn: "I have to get to the bank before it closes."
  },
  {
    unit: "algerian-u02", kind: "chunk", ar: "بَزَّاف عْلِيَّا", tr: ["bezzaf 3liya", "bezaf 3liya", "bezzaf 3liyya"],
    en: "that's too much for me", de: "das ist mir zu viel", pos: "chunk",
    exAr: "جُوج قَهَاوِي فِي نَهَار؟ بَزَّاف عْلِيَّا.", exTr: "jouj 9hawi f nhar? bezzaf 3liya.", exEn: "Two coffees in a day? Too much for me."
  },
  {
    unit: "algerian-u02", kind: "chunk", ar: "شُوَيَّة بَرْك", tr: ["chwiya bark", "chwiya berk", "shwiya bark"],
    en: "just a little bit", de: "nur ein bisschen", pos: "chunk",
    exAr: "زِدْلِي شُوَيَّة بَرْك مْن الْحْلِيب، مَرْسِي.", exTr: "zidli chwiya bark men l7lib, mersi.", exEn: "Add just a little bit of milk, thanks.",
    notes: "بَرْك (bark) is the quintessential Algiers word for 'just / only'."
  },
  {
    unit: "algerian-u02", kind: "word", ar: "بَرْك", tr: ["bark", "berk", "barek"],
    en: "just / only (Algiers staple)", de: "nur / bloß", pos: "adv",
    exAr: "خَمْس دْقَايَق بَرْك وْنْكُون عَنْدَك.", exTr: "khams d9aye9 bark w nkoun 3andek.", exEn: "Just five minutes and I'll be with you."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "مَازَال الْحَال", tr: ["mazal l7al", "mazel lhal", "mazal lhal"],
    en: "it's still early / there's still time", de: "es ist noch früh / es ist noch Zeit", pos: "phrase", root: "ح-و-ل",
    exAr: "قْعُد تْشْرَب أَتَاي، مَازَال الْحَال عْلَى الرَّحِيل.", exTr: "g3od techreb atay, mazal l7al 3la rra7il.", exEn: "Stay and drink tea, there's still plenty of time before leaving."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "وَالُو مَا تْبَدَّل", tr: ["walou ma tbeddel", "walo ma tbaddel", "walou matbedel"],
    en: "nothing has changed", de: "nichts hat sich verändert", pos: "sentence", root: "ب-د-ل",
    exAr: "رْجَعْت لَلْحُومَة بَعْد سْنَة، وَالُو مَا تْبَدَّل.", exTr: "rja3t l l7ouma ba3d sna, walou ma tbeddel.", exEn: "I came back to the neighborhood after a year, nothing changed."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "مَا كَايْن حَتَّى وَاحَد", tr: ["ma kayn 7atta wa7ed", "makayn 7ata wa7d", "makach 7ata wa7ed"],
    en: "there's nobody here at all", de: "da ist überhaupt niemand", pos: "phrase", root: "ك-و-ن",
    exAr: "طَبَّلْت فِي الْبَاب، بْصَح مَا كَايْن حَتَّى وَاحَد.", exTr: "Tabbalt f lbab, bsa7 ma kayn 7atta wa7ed.", exEn: "I knocked on the door, but nobody's home."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "خَلِّي عْلِيك", tr: ["khalli 3lik", "5alli 3lik", "khali 3lik"],
    en: "drop it / leave it alone", de: "lass es gut sein / vergiss es", pos: "phrase", root: "خ-ل-و",
    exAr: "خَلِّي عْلِيك مْن هَذَا الْمَوْضُوع، خَلِّينَا نْضَحْكُو.", exTr: "khalli 3lik men hada lmawDou3, khallina nda7kou.", exEn: "Drop that topic, let's have a laugh."
  },
  {
    unit: "algerian-u02", kind: "phrase", ar: "مَاشِي مَسْأَلَة تَاع دْرَاهَم", tr: ["machi mas'ala ta3 drahem", "machi mesela ta3 drahm", "machi mas'ala ta3 draham"],
    en: "it's not a matter of money", de: "es geht nicht ums Geld", pos: "phrase", root: "س-أ-ل",
    exAr: "مَاشِي مَسْأَلَة تَاع دْرَاهَم، الْفِكْرَة هِيَ اللِّي تْهَمّ.", exTr: "machi mas'ala ta3 drahem, lfikra hiya lli themm.", exEn: "It's not about money, it's the principle that matters."
  },
  {
    unit: "algerian-u02", kind: "sentence", ar: "مَا كَفَّانِيش الْوَقْت", tr: ["ma kaffanich lwa9t", "ma kafanich lwaqt", "makaffanich lwa9t"],
    en: "I ran out of time", de: "mir hat die Zeit nicht gereicht", pos: "sentence", root: "ك-ف-ي", grammarTag: "neg_ma_sh",
    exAr: "سْمَحْلِي مَا شَرَيْتْلَكْش، مَا كَفَّانِيش الْوَقْت.", exTr: "sma7li ma chritelakch, ma kaffanich lwa9t.", exEn: "Sorry I didn't buy it for you, I ran out of time."
  },

  // =========================================================================
  // UNIT 3 — Everyday Present Verbs, Chores & Daily Rhythm (34 items)
  // =========================================================================
  {
    unit: "algerian-u03", kind: "word", ar: "نْطَيَّب", tr: ["nTayyeb", "ntayeb", "nTayeb"],
    en: "I cook", de: "ich koche", pos: "verb", root: "ط-ي-ب",
    exAr: "الْيُوم فِي الْعْشِيَّة رَاح نْطَيَّب شُورْبَة وْبُورَاك.", exTr: "lyoum f l3chiya ra7 nTayyeb chourba w bourak.", exEn: "This evening I'm going to cook chorba and bourek."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْغْسَل", tr: ["nghsel", "n8sel", "neghsel"],
    en: "I wash (dishes/hands/clothes)", de: "ich wasche / spüle", pos: "verb", root: "غ-س-ل",
    exAr: "نْغْسَل الْمَاعَن كِي نْكَمَّلُو الْمَاكْلَة.", exTr: "nghsel lma3en ki nkamlou lmakla.", exEn: "I'll wash the dishes when we finish eating."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْمْسَح", tr: ["nemsa7", "nmsa7", "nemsah"],
    en: "I wipe / clean / mop", de: "ich wische / putze", pos: "verb", root: "م-س-ح",
    exAr: "نْمْسَح الطَّابْلَة قْبَل مَا تْحُطّ الْقَهْوَة.", exTr: "nemsa7 TTabla 9bel ma t7uTT l9ahwa.", exEn: "I'll wipe the table before you put the coffee down."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْسَقَّم", tr: ["nsa99am", "nsaggam", "nsa9em"],
    en: "I fix / tidy up / arrange", de: "ich bringe in Ordnung / repariere", pos: "verb", root: "س-ق-م",
    exAr: "قَعْدَت سَاعَة بَاشْ نْسَقَّم الشُّومْبْرَة تَاعِي.", exTr: "ga3det sa3a bach nsa99am chchoumbra ta3i.", exEn: "I spent an hour tidying up my room."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْخَمَّل", tr: ["nkhammel", "n5ammel", "nkhamal"],
    en: "I clean out / organize the house", de: "ich räume auf / mache sauber", pos: "verb", root: "خ-م-ل",
    exAr: "كُلّ سَبْت الصَّبَاح نْخَمَّل الدَّار كَامْلَة.", exTr: "koul sabt ssba7 nkhammel ddar kamla.", exEn: "Every Saturday morning I clean the whole house."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْطَفِّي", tr: ["nTaffi", "ntaffi", "nTefi"],
    en: "I turn off / switch off", de: "ich schalte aus / mache aus", pos: "verb", root: "ط-ف-أ",
    exAr: "نْطَفِّي الضُّو قْبَل مَا نْرُوح نَرْقَد.", exTr: "nTaffi DDou 9bel ma nrou7 ner9od.", exEn: "I turn off the light before going to bed."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْشَعَّل", tr: ["ncha33el", "ncha3el", "nshaa3el"],
    en: "I turn on / light up", de: "ich schalte ein / mache an", pos: "verb", root: "ش-ع-ل",
    exAr: "الْبَرْد دْخَل، نْشَعَّل الشُّوفَاج شُوَيَّة.", exTr: "lbard dkhal, ncha33el chchoufaj chwiya.", exEn: "The cold crept in, I'll turn the heater on a bit."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْسَكَّر", tr: ["nsakker", "nsekker", "nsaker"],
    en: "I close / lock", de: "ich schließe / mache zu", pos: "verb", root: "س-ك-ر",
    exAr: "نْسَكَّر الطَّاقَة خَاطَر كَايْن الرِّيح.", exTr: "nsakker TTa9a khaTer kayn rri7.", exEn: "I'm closing the window because it's windy."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْفْتَح", tr: ["nefta7", "nfta7", "neftah"],
    en: "I open", de: "ich öffne / mache auf", pos: "verb", root: "ف-ت-ح",
    exAr: "نْفْتَح الْبَالْكُون كُلّ صْبَاح يَدْخُل الْهْوَا.", exTr: "nefta7 lbalkoun koul sba7 yedkhol lhwa.", exEn: "I open the balcony every morning so air gets in."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْحُطّ", tr: ["n7uTT", "nhot", "n7ott"],
    en: "I put / place down", de: "ich stelle ab / lege hin", pos: "verb", root: "ح-ط-ط",
    exAr: "وِينْ نْحُطّ الْمَفَاتِيح تَاع الطُّومُوبِيل؟", exTr: "win n7uTT lmefati7 ta3 TToumoubil?", exEn: "Where should I put the car keys?"
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْرْفَد", tr: ["nerfed", "narfad", "nerfad"],
    en: "I lift / pick up / carry", de: "ich hebe auf / trage hoch", pos: "verb", root: "ر-ف-د",
    exAr: "عَاوِنِّي نْرْفَد هَذِي الْبَالِيزَة، تْقِيلَة بَزَّاف!", exTr: "3awenni nerfed hadi lbaliza, t9ila bezzaf!", exEn: "Help me lift this suitcase, it's really heavy!"
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْسَرْبِي", tr: ["nserbi", "nsarbi", "nsirbi"],
    en: "I serve (food/drink, Fr. servir)", de: "ich serviere / schenke ein", pos: "verb",
    exAr: "قْعُدُو، دْرُوك نْسَرْبِي لْكُم أَتَاي بَالنَّعْنَاع.", exTr: "g3odou, drouk nserbi lkoum atay b nna3na3.", exEn: "Sit down, I'll serve you mint tea right away."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْبَدَّل", tr: ["nbeddel", "nbaddel", "nbadel"],
    en: "I change (clothes/plans/money)", de: "ich wechsle / ziehe mich um", pos: "verb", root: "ب-د-ل",
    exAr: "دْخَلْت لَلدَّار، نْبَدَّل حْوَايْجِي وْنْجِي.", exTr: "dkhalt l ddar, nbeddel 7wayji w nji.", exEn: "I got home, I'll change clothes and come."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْرَجَّع", tr: ["nrajja3", "nreja3", "nraj3"],
    en: "I return / give back", de: "ich bringe zurück / gebe zurück", pos: "verb", root: "ر-ج-ع",
    exAr: "غُدْوَا نْرَجَّعْلَك الْكِتَاب تَاعَك.", exTr: "ghodwa nrajja3lek lkitab ta3ek.", exEn: "Tomorrow I'll give you back your book."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْسَلَّف", tr: ["nsallef", "nsalef", "nsellef"],
    en: "I lend (money/things)", de: "ich leihe aus", pos: "verb", root: "س-ل-ف",
    exAr: "تَقْدَر تْسَلَّفْلِي شُوَيَّة صَرْف لَلْبُوس؟", exTr: "ta9der tsallefli chwiya sarf l lbous?", exEn: "Can you lend me a little change for the bus?"
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْسَقْسِي", tr: ["nsa9si", "nsagsi", "nsa9ssi"],
    en: "I ask (a question)", de: "ich frage", pos: "verb", root: "ق-ص-ي",
    exAr: "خَلِّينِي نْسَقْسِي الطَّبِيب قْبَل مَا نَشْرِي الدَّوَا.", exTr: "khallini nsa9si TTabib 9bel ma nechri ddwa.", exEn: "Let me ask the doctor before I buy the medicine.",
    regionNote: "Classic Maghrebi verb (from classical استقصى); Algiers says nsa9si, Oran often nsa9si/nsaksi."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْخَمَّم", tr: ["nkhammem", "n5ammam", "nkhmem"],
    en: "I think / ponder", de: "ich denke nach / überlege", pos: "verb", root: "خ-م-م",
    exAr: "عْطِينِي نَهَار نْخَمَّم وْنْرُدّ عْلِيك.", exTr: "3Tini nhar nkhammem w nrodd 3lik.", exEn: "Give me a day to think and I'll get back to you."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْتْفَكَّر", tr: ["netfakker", "ntfakkar", "ntfeker"],
    en: "I remember / recall", de: "ich erinnere mich", pos: "verb", root: "ف-ك-ر",
    exAr: "دِيمَا نْتْفَكَّر لَمَّة الْعَايْلَة فِي تِيبَازَة.", exTr: "dima netfakker lemmet l3ayla f tipaza.", exEn: "I always remember the family gathering in Tipaza."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نَنْسَى", tr: ["nensa", "nansa", "ninsa"],
    en: "I forget", de: "ich vergesse", pos: "verb", root: "ن-س-ي",
    exAr: "كُلّ مَرَّة نَنْسَى نْجِيب السَّاشِي لَلْمَارْشِي.", exTr: "koul marra nensa njib ssachi l lmarchi.", exEn: "Every time I forget to bring a bag to the market."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْتَعَلَّم", tr: ["net3allem", "nta3lam", "net3alem"],
    en: "I learn", de: "ich lerne", pos: "verb", root: "ع-ل-م",
    exAr: "كُلّ يُوم نْتَعَلَّم كْلْمَات جْدَد فِي الدَّارْجَة.", exTr: "koul youm net3allem kelmat jded f ddarja.", exEn: "Every day I learn new words in Darja."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْفَرَّغ", tr: ["nfarregh", "nfaragh", "nfarre8"],
    en: "I pour out / empty", de: "ich gieße ein / leere aus", pos: "verb", root: "ف-ر-غ",
    exAr: "نْفَرَّغْلَك كَاس أَتَاي سْخُون؟", exTr: "nfarreghlek kas atay skhoun?", exEn: "Should I pour you a hot glass of tea?"
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْعَمَّر", tr: ["n3ammar", "n3amer", "n3ammer"],
    en: "I fill up / top up", de: "ich fülle auf / mache voll", pos: "verb", root: "ع-م-ر",
    exAr: "رُوح نْعَمَّر الْقَرْعَة مَا مْن السَّقَّايَة.", exTr: "rou7 n3ammar l9ar3a ma men ssa99aya.", exEn: "I'm going to fill the water bottle up."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْقَصّ", tr: ["n9uSS", "ngoss", "n9oss"],
    en: "I cut / slice", de: "ich schneide (ab/auf)", pos: "verb", root: "ق-ص-ص",
    exAr: "نْقَصّ الْبْصَل وْالطُّمَاطِيش بَالْخَف.", exTr: "n9uSS lbSal w TTomatich b lkhaf.", exEn: "I'll chop the onion and tomato quickly."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْشَدّ", tr: ["nchedd", "nched", "nshed"],
    en: "I hold / grab / catch (also take a road/bus)", de: "ich halte fest / nehme (z.B. Bus)", pos: "verb", root: "ش-د-د",
    exAr: "كُلّ صْبَاح نْشَدّ الْمِيتْرُو مْن تَافُورَة.", exTr: "koul sba7 nchedd lmitrou men tafoura.", exEn: "Every morning I catch the metro from Tafoura."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْطْلَق", tr: ["neTla9", "ntleg", "naTla9"],
    en: "I let go / release", de: "ich lasse los", pos: "verb", root: "ط-ل-ق",
    exAr: "نْطْلَق رُوحِي شُوَيَّة فِي الْوِيكَانْد بَعْد الْخَدْمَة.", exTr: "neTla9 rou7i chwiya f lwikand ba3d lkhedma.", exEn: "I unwind a bit on the weekend after work."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْتَحَرَّك", tr: ["net7arrek", "nt7arek", "netharek"],
    en: "I move / get going", de: "ich bewege mich / mache mich auf den Weg", pos: "verb", root: "ح-ر-ك",
    exAr: "الْوَقْت رَاهُو يْجْرِي، لَازَم نْتَحَرَّك دْرُوك.", exTr: "lwa9t rahou yejri, lazem net7arrek drouk.", exEn: "Time is flying, I need to get moving now."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْدُوَّش", tr: ["ndawwach", "ndouche", "ndawech"],
    en: "I take a shower (from Fr. douche)", de: "ich dusche", pos: "verb",
    exAr: "نْرْجَع مْن الْبْلَاج، نْدُوَّش وْنْرِيَّح.", exTr: "narja3 men lblaj, ndawwach w nrayya7.", exEn: "I get back from the beach, shower and chill."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْحَسَّن", tr: ["n7assen", "nhasen", "n7assan"],
    en: "I get a haircut / shave", de: "ich lass mir die Haare schneiden / rasiere mich", pos: "verb", root: "ح-س-ن",
    exAr: "غُدْوَا نْرُوح عَنْد الْحَلَّاق نْحَسَّن شُوَيَّة.", exTr: "ghodwa nrou7 3and l7alla9 n7assen chwiya.", exEn: "Tomorrow I'm going to the barber for a trim."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْرْتَاح", tr: ["nerta7", "nartah", "nirta7"],
    en: "I rest / relax", de: "ich ruhe mich aus / entspanne", pos: "verb", root: "ر-و-ح",
    exAr: "مَا نْدِير وَالُو الْعْشِيَّة، حَاب بَرْك نْرْتَاح.", exTr: "ma ndir walou l3chiya, 7ab bark nerta7.", exEn: "I'm doing nothing this evening, just want to rest."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "نْتْمَشَّى", tr: ["netmachcha", "netmacha", "natmacha"],
    en: "I stroll / walk around", de: "ich spaziere / gehe zu Fuß", pos: "verb", root: "م-ش-ي",
    exAr: "نْحَب نْتْمَشَّى عْلَى الْبَحْر كِي تْبْرَد الشَّمْس.", exTr: "n7ebb netmachcha 3la lba7r ki tebred chchams.", exEn: "I love strolling along the sea when the sun cools down."
  },
  {
    unit: "algerian-u03", kind: "phrase", ar: "بَعْد غُدْوَا", tr: ["ba3d ghodwa", "ba3d 8odwa", "ba3d ghedwa"],
    en: "the day after tomorrow", de: "übermorgen", pos: "adv", root: "غ-د-و",
    exAr: "بَعْد غُدْوَا عَنْدِي رَانْدِيفُو فِي السْبِيطَار.", exTr: "ba3d ghodwa 3andi randivou f sbiTar.", exEn: "The day after tomorrow I have an appointment at the hospital."
  },
  {
    unit: "algerian-u03", kind: "phrase", ar: "الْعَام لِي فَات", tr: ["l3am li fat", "el3am lli fat", "l3am lifat"],
    en: "last year", de: "letztes Jahr", pos: "adv", root: "ع-و-م",
    exAr: "الْعَام لِي فَات دَوَّزْنَا الصِّيف فِي بْجَايَة.", exTr: "l3am li fat dawwazna SSif f bjaya.", exEn: "Last year we spent summer in Béjaïa."
  },
  {
    unit: "algerian-u03", kind: "phrase", ar: "فِي نُصّ اللِّيل", tr: ["f nuSS llil", "f nous llil", "fi noss lil"],
    en: "in the middle of the night / midnight", de: "mitten in der Nacht / um Mitternacht", pos: "adv", root: "ن-ص-ف",
    exAr: "الْحَسّ تَاع الْمَاطُورَات حَتَّى فِي نُصّ اللِّيل.", exTr: "l7ess ta3 lmaTourat 7atta f nuSS llil.", exEn: "The roar of motorbikes goes on even at midnight."
  },
  {
    unit: "algerian-u03", kind: "word", ar: "دِيمَا", tr: ["dima", "diima", "dyma"],
    en: "always", de: "immer", pos: "adv", root: "د-و-م",
    exAr: "هُوَ دِيمَا يْجِي مْعَطَّل بْرُبْع سَاعَة.", exTr: "houwa dima yji m3aTTal b rob3 sa3a.", exEn: "He always arrives a quarter-hour late."
  },

  // =========================================================================
  // UNIT 4 — City, Directions, Transit, Bank, Post & Errands (34 items)
  // =========================================================================
  {
    unit: "algerian-u04", kind: "phrase", ar: "وْسْط الْبْلَاد", tr: ["wast lblad", "west lblad", "wsT lblad"],
    en: "city center / downtown", de: "Stadtzentrum / Innenstadt", pos: "noun", root: "و-س-ط",
    exAr: "دِيمَا نَتْقَهْوَاو فِي وْسْط الْبْلَاد حْدَا أُودَان.", exTr: "dima net9ahwaw f wast lblad 7da ouden.", exEn: "We always grab coffee downtown near Audin."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "زَنْقَة", tr: ["zan9a", "zanga", "zen9a"],
    en: "narrow street / alley (Casbah vibe)", de: "Gasse / Seitenstraße", pos: "noun", root: "ز-ن-ق", gender: "f",
    exAr: "أُدْخُل فِي الزَّنْقَة اللِّي عْلَى لِيمِين.", exTr: "odkhol f zzan9a lli 3la limin.", exEn: "Go into the side street on the right."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "شَارَع", tr: ["chara3", "chare3", "shara3"],
    en: "avenue / main street", de: "Straße / Boulevard", pos: "noun", root: "ش-ر-ع", gender: "m",
    exAr: "شَارَع دِيدُوش مْرَاد دِيمَا عَامَر بَالنَّاس.", exTr: "chara3 didouch mrad dima 3amer b nnas.", exEn: "Didouche Mourad Street is always packed with people."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "طُلْعَة", tr: ["Tal3a", "tal3a", "tol3a"],
    en: "uphill climb / steep street (classic Algiers!)", de: "Anstieg / steile Straße", pos: "noun", root: "ط-ل-ع", gender: "f",
    exAr: "دْزَايَر الْعَاصِمَة قَاع طُلْعَات وْهَبْطَات.", exTr: "dzayer l3aSima ga3 Tal3at w habTat.", exEn: "Algiers is nothing but uphill climbs and descents."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "هَبْطَة", tr: ["habTa", "habta", "hebTa"],
    en: "downhill slope", de: "Gefälle / abschüssige Straße", pos: "noun", root: "ه-ب-ط", gender: "f",
    exAr: "رَدّ بَالَك فِي الْهَبْطَة كِي تَشْتِي.", exTr: "rodd balek f lhabTa ki techti.", exEn: "Watch your step on the downhill slope when it rains."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "دْرُوج", tr: ["drouj", "droudj", "droujj"],
    en: "stairs / steps", de: "Treppe / Stufen", pos: "noun", root: "د-ر-ج", gender: "pl",
    exAr: "اللَّاسُونْسُور حَابَس، نْطْلْعُو فِي الدْرُوج!", exTr: "lassonsour 7abes, nTal3ou f ddrouj!", exEn: "The elevator's broken, we're taking the stairs!"
  },
  {
    unit: "algerian-u04", kind: "word", ar: "رُونْبْوَان", tr: ["rounbwan", "rond-point", "ronbwan"],
    en: "roundabout (Fr. rond-point)", de: "Kreisverkehr (frz. rond-point)", pos: "noun", gender: "m",
    exAr: "دُور عْلَى الرُّونْبْوَان وْشَدّ الدَّخْلَة التَّانْيَة.", exTr: "dour 3la rrounbwan w chedd ddakhla ttanya.", exEn: "Go around the roundabout and take the second exit."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "طْرُوطْوَار", tr: ["TrouTwar", "trotoir", "trotouar"],
    en: "sidewalk / pavement (Fr. trottoir)", de: "Bürgersteig / Gehweg", pos: "noun", gender: "m",
    exAr: "أَمْشِي عْلَى الطْرُوطْوَار، الطُّومُوبِيلَات يْجْرُو.", exTr: "emchi 3la TTrouTwar, TToumoubilat yejrou.", exEn: "Walk on the sidewalk, the cars are speeding."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "إِيمْبُوتْيَاج", tr: ["imboutyaj", "embouteillage", "l'embouteillage"],
    en: "traffic jam (Fr. embouteillage)", de: "Stau (frz. embouteillage)", pos: "noun", gender: "m",
    exAr: "الْيُوم كَايْن إِيمْبُوتْيَاج كْبِير فِي الطَّرِيق السَّرِيع.", exTr: "lyoum kayn imboutyaj kbir f TTri9 ssari3.", exEn: "Today there's a huge traffic jam on the highway."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "بَارْكِينْق", tr: ["parking", "barking", "lparking"],
    en: "parking lot (Fr. parking)", de: "Parkplatz", pos: "noun", gender: "m",
    exAr: "مَا لَقِينَاش بْلَاصَة فِي الْبَارْكِينْق قْرِيب مْن الْبْلَاج.", exTr: "ma l9inach blaSa f lparking 9rib men lblaj.", exEn: "We didn't find a spot in the parking lot near the beach."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "لِيسَانْس", tr: ["lissans", "l'essence", "lisans"],
    en: "petrol / gasoline (Fr. essence)", de: "Benzin", pos: "noun", gender: "m",
    exAr: "خَاصْنِي نْعَمَّر لِيسَانْس قْبَل مَا نَخَرْجُو لْتِيبَازَة.", exTr: "khaSSni n3ammar lissans 9bel ma nekhrjou l tipaza.", exEn: "I need to fill up with gas before we drive to Tipaza."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "تِيكِي", tr: ["tiki", "ticket", "tike"],
    en: "ticket / receipt (Fr. ticket)", de: "Ticket / Fahrschein / Kassenbon", pos: "noun", gender: "m",
    exAr: "شَدّ التِّيكِي حَتَّى تَخْرَج مْن الْمِيتْرُو.", exTr: "chedd ttiki 7atta tekhrej men lmitrou.", exEn: "Hold onto the ticket until you exit the metro."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "أُوتُورُوت", tr: ["outourout", "autoroute", "otorot"],
    en: "highway / motorway (Fr. autoroute)", de: "Autobahn", pos: "noun", gender: "f",
    exAr: "مْن الْأُوتُورُوت تَوَصَّل لْوْهْرَان فِي رَبْع سْوَايَع.", exTr: "men loutourout twaSSel l wahran f rab3 swaya3.", exEn: "Via the highway you reach Oran in four hours."
  },
  {
    unit: "algerian-u04", kind: "phrase", ar: "كُونْط بَانْكَار", tr: ["kounT bankar", "compte bancaire", "kont bankar"],
    en: "bank account (Fr. compte bancaire)", de: "Bankkonto", pos: "noun", gender: "m",
    exAr: "حَلِّيت كُونْط بَانْكَار جْدِيد فِي الْوِكَالَة اللِّي حْدَا دَارْنَا.", exTr: "7allit kounT bankar jdid f lwikala lli 7da darna.", exEn: "I opened a new bank account at the branch near our place."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "فِيرْمُون", tr: ["firmoun", "virement", "virmon"],
    en: "bank transfer (Fr. virement)", de: "Überweisung", pos: "noun", gender: "m",
    exAr: "بْعَثْلَك الدْرَاهَم بْفِيرْمُون، شُوف الْكُونْط تَاعَك.", exTr: "b3athlek ddrahem b firmoun, chouf lkounT ta3ek.", exEn: "I sent you the money by transfer, check your account."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "كُولِي", tr: ["kouli", "colis", "koli"],
    en: "parcel / package (Fr. colis)", de: "Paket / Päckchen", pos: "noun", gender: "m",
    exAr: "جَانِي مِيسَاج بْلِّي الْكُولِي تَاعِي وْصَل لَلَابُوسْت.", exTr: "jani misaj belli lkouli ta3i wSal l laboust.", exEn: "I got a text saying my parcel arrived at the post office."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "طَابُور", tr: ["Tabour", "tabour", "Taabour"],
    en: "queue / line (e.g. at the post office)", de: "Warteschlange", pos: "noun", root: "ط-ب-ر", gender: "m",
    exAr: "دِيمَا طَابُور طْوِيل فِي لَابُوسْت نْهَار الْأَرْبْعَا.", exTr: "dima Tabour Twil f laboust nhar larb3a.", exEn: "There's always a long queue at the post office on Wednesdays.",
    notes: "Algiers also uses لَاشَان (la chaîne) from French!"
  },
  {
    unit: "algerian-u04", kind: "word", ar: "لَاشَان", tr: ["lachan", "la chaine", "lashan"],
    en: "the line / queue (Fr. la chaîne)", de: "die Warteschlange (frz. la chaîne)", pos: "noun", gender: "f",
    exAr: "شَدّ لَاشَان مْلِيح خُويَا، رَانِي جَاي قْبَالَك!", exTr: "chedd lachan mli7 khouya, rani jay 9balek!", exEn: "Hold the line bro, I was right before you!"
  },
  {
    unit: "algerian-u04", kind: "word", ar: "مَلَف", tr: ["malaf", "milef", "malef"],
    en: "paperwork folder / dossier (bureaucracy classic)", de: "Akte / Unterlagen / Antragsmappen", pos: "noun", root: "ل-ف-ف", gender: "m",
    exAr: "خَاصْنِي نْكَمَّل الْمَلَف تَاع لَابُوسْت غُدْوَا الصَّبَاح.", exTr: "khaSSni nkammel lmalaf ta3 laboust ghodwa ssba7.", exEn: "I need to finish the post office paperwork tomorrow morning."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "كُوبِي", tr: ["koupi", "copie", "kopi"],
    en: "photocopy (Fr. copie)", de: "Fotokopie", pos: "noun", gender: "f",
    exAr: "جِيبْلِي كُوبِي تَاع بْطَاقَة التَّعْرِيف تَاعَك.", exTr: "jibli koupi ta3 bTa9at tta3rif ta3ek.", exEn: "Bring me a photocopy of your ID card."
  },
  {
    unit: "algerian-u04", kind: "phrase", ar: "كَارْت دْ إِيدَانْتِيتِي", tr: ["kart d idantiti", "carte d'identite", "kart didantiti"],
    en: "ID card (Fr. carte d'identité)", de: "Personalausweis", pos: "noun", gender: "f",
    exAr: "طْلَبُولِي الْكَارْت دْ إِيدَانْتِيتِي عَنْد الْقِيشِي.", exTr: "Talbouli lkart d idantiti 3and lgichi.", exEn: "They asked me for my ID card at the counter."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "قِيشِي", tr: ["gichi", "guichet", "9ichi"],
    en: "service counter / window (bank/post, Fr. guichet)", de: "Schalter (Post / Bank)", pos: "noun", gender: "m",
    exAr: "رُوح لَلْقِيشِي التَّالِت بَاشْ تَدْفَع الْفَاتُورَة.", exTr: "rou7 l lgichi ttalet bach tedfa3 lfatoura.", exEn: "Go to the third counter to pay the bill."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "سُومَة", tr: ["souma", "soma", "soumaa"],
    en: "price / rate", de: "Preis", pos: "noun", root: "س-و-م", gender: "f",
    exAr: "هَذِي السُّومَة مْعَقُولَة، نَدِّيهَا دِيرِيكْت.", exTr: "hadi ssouma m3a9oula, neddiha dirikt.", exEn: "This price is fair, I'll take it right away."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "لَاكِيس", tr: ["lakis", "la caisse", "la kes"],
    en: "checkout / cash register (Fr. la caisse)", de: "Kasse (frz. la caisse)", pos: "noun", gender: "f",
    exAr: "نْخَلَّصُو عَنْد لَاكِيس وْنْخَرْجُو.", exTr: "nkhallSou 3and lakis w nekhrjou.", exEn: "We'll pay at the checkout and head out."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "كْرِيدِي", tr: ["kridi", "credit", "kredi"],
    en: "tab / store credit / phone credit (Fr. crédit)", de: "Anschreiben / Guthaben / Kredit", pos: "noun", gender: "m",
    exAr: "مَا بْقَالِيش كْرِيدِي فِي التِّلِيفُون، لَازَم نْفْلِيكْسِي.", exTr: "ma b9alich kridi f ttilifoun, lazem nflliksi.", exEn: "I have no phone credit left, I need to top up."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "أَرِّي", tr: ["arri", "arret", "are"],
    en: "bus/tram stop (Fr. arrêt)", de: "Haltestelle (Bus / Tram)", pos: "noun", gender: "m",
    exAr: "اسْتَنَّانِي فِي الْأَرِّي تَاع التْرَام اللِّي حْدَا الْجَامْعَة.", exTr: "stennani f larri ta3 ttram lli 7da ljam3a.", exEn: "Wait for me at the tram stop near the university."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "فَاتُورَة", tr: ["fatoura", "fatora", "facture"],
    en: "bill / invoice (electricity, water, internet)", de: "Rechnung (Strom / Wasser / Internet)", pos: "noun", gender: "f",
    exAr: "خَلَّصْت الْفَاتُورَة تَاع الضُّو الْبَارَح.", exTr: "khallaSt lfatoura ta3 DDou lbare7.", exEn: "I paid the electricity bill yesterday."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "تَمْبْر", tr: ["tembr", "timbre", "tambr"],
    en: "stamp / tax stamp (Fr. timbre)", de: "Briefmarke / Stempelmarke", pos: "noun", gender: "m",
    exAr: "شْرِيت تَمْبْر مْن لَابُوسْت عْلَى جَال الْبْرِيَّة.", exTr: "chrit tembr men laboust 3la jal lbriyya.", exEn: "I bought a stamp at the post office for the letter."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "بْرِيَّة", tr: ["briyya", "briya", "bria"],
    en: "letter (postal mail)", de: "Brief", pos: "noun", root: "ب-ر-ي", gender: "f",
    exAr: "وَصْلَتْنِي بْرِيَّة مْن الْإِدَارَة الْيُوم الصَّبَاح.", exTr: "waSletni briyya men lidara lyoum ssba7.", exEn: "A letter from the administration reached me this morning."
  },
  {
    unit: "algerian-u04", kind: "phrase", ar: "رَجَّعْلِي الصَّرْف", tr: ["rajja3li SSarf", "raja3li ssarf", "reja3li sarf"],
    en: "give me back my change", de: "gib mir das Wechselgeld zurück", pos: "phrase", root: "ص-ر-ف",
    exAr: "سْمَحْلِي خُويَا، نْسِيت تْرَجَّعْلِي الصَّرْف.", exTr: "sma7li khouya, nsit trajja3li SSarf.", exEn: "Excuse me bro, you forgot to give me back the change."
  },
  {
    unit: "algerian-u04", kind: "phrase", ar: "كَايْن بْرُومُوسْيُون", tr: ["kayn broumousyon", "kayen promotion", "kayn promosion"],
    en: "there's a sale / deal (Fr. promotion)", de: "es gibt ein Angebot / Rabatt", pos: "phrase",
    exAr: "كَايْن بْرُومُوسْيُون هَايْلَة فِي السُّوبَارْمَارْشِي هَذَا الْوِيكَاند.", exTr: "kayn broumousyon hayla f ssoubarmarchi hada lwikand.", exEn: "There's a great deal at the supermarket this weekend."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "كُوَان", tr: ["kwan", "coin", "kouan"],
    en: "corner / chill spot (Fr. coin)", de: "Ecke / Plätzchen (frz. coin)", pos: "noun", gender: "m",
    exAr: "نْعْرَف كُوَان شَابّ قْبَال الْبَحْر نَشْرْبُو فِيه قَهْوَة.", exTr: "na3ref kwan chab 9bal lba7r necherbou fih 9ahwa.", exEn: "I know a nice corner facing the sea to drink coffee."
  },
  {
    unit: "algerian-u04", kind: "word", ar: "جْرِيدَة", tr: ["jrida", "jarida", "jryda"],
    en: "park / public garden (or newspaper)", de: "Park / Grünanlage", pos: "noun", root: "ج-ر-د", gender: "f",
    exAr: "دَيْنَا لْوْلَاد لَلْجْرِيدَة الْعْشِيَّة يَلْعْبُو.", exTr: "dina loulad l ljrida l3chiya yela3bou.", exEn: "We took the kids to the park in the afternoon to play.",
    notes: "Algiers calls a public park either جْنَان (jnan), جَارْدَان (jardin), or جْرِيدَة (for newspaper too)."
  },
  {
    unit: "algerian-u04", kind: "phrase", ar: "فِي الدُّورَة", tr: ["f ddoura", "f dora", "fi ddoura"],
    en: "around the bend / right around the corner", de: "um die Ecke / gleich nach der Kurve", pos: "phrase", root: "د-و-ر",
    exAr: "الْبُولُونْجِي رَاهُو هْنَا بَرْك، فِي الدُّورَة.", exTr: "lboulounji rahou hna bark, f ddoura.", exEn: "The bakery is right here, just around the corner."
  },

  // =========================================================================
  // UNIT 5 — Kitchen, Deeper Food, Drinks & Café Banter (34 items)
  // =========================================================================
  {
    unit: "algerian-u05", kind: "word", ar: "كَاس", tr: ["kas", "kass", "kaas"],
    en: "glass / cup", de: "Glas / Becher", pos: "noun", root: "ك-أ-س", gender: "m",
    exAr: "أَعْطِينِي كَاس مَا بَارَد تْعَيِّش.", exTr: "3Tini kas ma bared t3ayyech.", exEn: "Give me a glass of cold water please."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "فَنْجَال", tr: ["fenjal", "finjal", "fenjel"],
    en: "small coffee cup", de: "kleine Kaffeetasse", pos: "noun", root: "ف-ن-ج-ن", gender: "m",
    exAr: "نَشْرَب فَنْجَال قَهْوَة كْحَلَة كُلّ صْبَاح.", exTr: "nechreb fenjal 9ahwa ka7la koul sba7.", exEn: "I drink a small cup of black coffee every morning."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "طَبْسِي", tr: ["TabSi", "tabsi", "Tebsi"],
    en: "plate / dish", de: "Teller", pos: "noun", root: "ط-ب-س", gender: "m",
    exAr: "حُطْلِي شُوَيَّة كُسْكْسِي فِي الطَّبْسِي الْكْبِير.", exTr: "7uTTli chwiya kousksi f TTabSi lkbir.", exEn: "Put a little couscous on the big plate for me."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مُغْرَف", tr: ["mughref", "moghraf", "mu8ref"],
    en: "spoon", de: "Löffel", pos: "noun", root: "غ-ر-ف", gender: "f",
    exAr: "جِيبْلِي مُغْرَف صْغِيرَة بَاشْ نْحَرَّك السُّكَّر.", exTr: "jibli mughref sghira bach n7arrek ssokkar.", exEn: "Bring me a small spoon to stir the sugar."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مُوس", tr: ["mous", "mouss", "moos"],
    en: "knife", de: "Messer", pos: "noun", gender: "m",
    exAr: "هَذَا الْمُوس حَافِي، مَا يْقَصّْش الْخُبْز.", exTr: "hada lmous 7afi, ma y9uSSch lkhobz.", exEn: "This knife is dull, it doesn't cut the bread."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "فُرْشِيطَة", tr: ["fourchiTa", "fourchette", "forchita"],
    en: "fork (Fr. fourchette)", de: "Gabel (frz. fourchette)", pos: "noun", gender: "f",
    exAr: "نْسِيت تْحُطّ الْفُرْشِيطَات عْلَى الطَّابْلَة.", exTr: "nsit t7uTT lfourchiTat 3la TTabla.", exEn: "You forgot to put the forks on the table."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "بْرِيق", tr: ["bri9", "brig", "briq"],
    en: "teapot / kettle", de: "Teekanne / Wasserkessel", pos: "noun", root: "ب-ر-ق", gender: "m",
    exAr: "الْبْرِيق تَاع أَتَاي رَاهُو يُغْلِي فِي الْكُوزِينَة.", exTr: "lbri9 ta3 atay rahou yeghli f lkouzina.", exEn: "The teapot is boiling in the kitchen."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مَقْلَة", tr: ["ma9la", "magla", "meqla"],
    en: "frying pan", de: "Bratpfanne", pos: "noun", root: "ق-ل-و", gender: "f",
    exAr: "سَخَّن الزِّيت فِي الْمَقْلَة قْبَل مَا تْقَلِّي الْفْرِيت.", exTr: "sakhkhen zzit f lma9la 9bel ma t9alli lfrit.", exEn: "Heat the oil in the pan before frying the fries."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "كُوكُوط", tr: ["koukouT", "cocotte", "kokot"],
    en: "pressure cooker (Fr. cocotte)", de: "Schnellkochtopf", pos: "noun", gender: "f",
    exAr: "دِرْنَا اللَّحْم فِي الْكُوكُوط بَاشْ يْطِيب بَالْخَف.", exTr: "dirna lla7m f lkoukouT bach yTib b lkhaf.", exEn: "We put the meat in the pressure cooker so it cooks fast."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "سِينِيَّة", tr: ["siniyya", "siniya", "sinya"],
    en: "serving tray (tea/coffee tray)", de: "Tablett (Tee- / Kaffeetablett)", pos: "noun", gender: "f",
    exAr: "رَفَد السِّينِيَّة تَاع أَتَاي بْشْوِيَّة، رَاهَا سْخُونَة!", exTr: "rfed ssiniyya ta3 atay b chwiya, raha skhouna!", exEn: "Carry the tea tray carefully, it's hot!"
  },
  {
    unit: "algerian-u05", kind: "word", ar: "سَرْفِيطَة", tr: ["servita", "serviette", "sarfiTa"],
    en: "napkin / dish towel (Fr. serviette)", de: "Serviette / Handtuch", pos: "noun", gender: "f",
    exAr: "عَنْدَك سَرْفِيطَة نْمْسَح يَدَّيَّا؟", exTr: "3andek servita nemsa7 yeddiya?", exEn: "Do you have a napkin so I can wipe my hands?"
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "زِيت زَيْتُون", tr: ["zit zitoun", "zit zaytoun", "zayt zitoun"],
    en: "olive oil", de: "Olivenöl", pos: "noun", root: "ز-ي-ت", gender: "m",
    exAr: "زِيت الزَّيْتُون تَاع الْقَبَايِل بْنِين بَزَّاف.", exTr: "zit zzitoun ta3 l9bayel bnin bezzaf.", exEn: "Kabyle olive oil is seriously delicious."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مَلْح", tr: ["mel7", "mal7", "melh"],
    en: "salt", de: "Salz", pos: "noun", root: "م-ل-ح", gender: "m",
    exAr: "هَذِي الشُّورْبَة نَاقْصَة شُوَيَّة مَلْح.", exTr: "hadi chchourba na9Sa chwiya mel7.", exEn: "This chorba needs a pinch more salt."
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "فَلْفَل كْحَل", tr: ["felfel k7al", "felfel ka7el", "felfel khal"],
    en: "black pepper", de: "schwarzer Pfeffer", pos: "noun", root: "ف-ل-ف-ل", gender: "m",
    exAr: "زِدْلُو شُوَيَّة فَلْفَل كْحَل وْكَمُّون.", exTr: "zidlou chwiya felfel k7al w kammoun.", exEn: "Add a bit of black pepper and cumin to it."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "طُمَاطِيش", tr: ["TomaTich", "tomatich", "tomatish"],
    en: "tomatoes", de: "Tomaten", pos: "noun", gender: "pl",
    exAr: "شْرِيت كِيلُو طُمَاطِيش طَازَة مْن الْمَارْشِي.", exTr: "chrit kilou TomaTich Taza men lmarchi.", exEn: "I bought a kilo of fresh tomatoes from the market."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "بْصَل", tr: ["bSal", "bsel", "bessel"],
    en: "onion(s)", de: "Zwiebel(n)", pos: "noun", root: "ب-ص-ل", gender: "m",
    exAr: "الْبْصَل بَكَّانِي كِي قَطَّعْتُو!", exTr: "lbSal bakkani ki 9aTTa3tou!", exEn: "The onion made me cry when I chopped it!"
  },
  {
    unit: "algerian-u05", kind: "word", ar: "ثُوم", tr: ["thoum", "toum", "thoume"],
    en: "garlic", de: "Knoblauch", pos: "noun", root: "ث-و-م", gender: "m",
    exAr: "الدَّرْسَة تَاع الْحُوت لَازَمْلْهَا الثُّوم بَزَّاف.", exTr: "ddarsa ta3 l7out lazemlha tthoum bezzaf.", exEn: "Fish dersa sauce needs plenty of garlic."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "بَطَاطَا", tr: ["baTaTa", "batata", "btaTa"],
    en: "potatoes", de: "Kartoffeln", pos: "noun", gender: "f",
    exAr: "طَيَّبْت مَرْقَة بَطَاطَا بَالزَّيْتُون وْالدّْجَاج.", exTr: "Tayyebt mar9et baTaTa b zzitoun w ddjaj.", exEn: "I cooked a potato stew with olives and chicken."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "زْرُودِيَّة", tr: ["zroudya", "zroudiya", "zrodia"],
    en: "carrots (authentic Maghrebi word!)", de: "Karotten / Möhren", pos: "noun", gender: "f",
    exAr: "حُطّ الزْرُودِيَّة مْعَا الْكُسْكْسِي تْجِي حْلُوَّة.", exTr: "7uTT zzroudya m3a lkousksi tji 7louwa.", exEn: "Put carrots in the couscous, it turns out sweet."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "شْلَاضَة", tr: ["chlaDa", "chlada", "shlada"],
    en: "salad (also street-side mixed dish)", de: "Salat", pos: "noun", gender: "f",
    exAr: "دِرْلْنَا شْلَاضَة خْفِيفَة حْدَا الْحُوت الْمَشْوِي.", exTr: "dirlna chlaDa khfifa 7da l7out lmechwi.", exEn: "Make us a light salad next to the grilled fish."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "حْلِيب", tr: ["7lib", "hlib", "7liib"],
    en: "milk", de: "Milch", pos: "noun", root: "ح-ل-ب", gender: "m",
    exAr: "مَا بْقَاش حْلِيب فِي الْفْرِيجِيدَار، انْزَل شْرِي سَاشِي.", exTr: "ma b9ach 7lib f lfrigidar, nzel chri sachi.", exEn: "There's no milk left in the fridge, go down and buy a bag."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "فْرُومَاج", tr: ["froumaj", "fromage", "fromaj"],
    en: "cheese (Fr. fromage)", de: "Käse", pos: "noun", gender: "m",
    exAr: "نْحَب الْبُوَرَاك بَالْفْرُومَاج وْالْمَعْدْنُوس.", exTr: "n7ebb lbourak b lfroumaj w lma3dnous.", exEn: "I love bourek with cheese and parsley."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "بَيْض", tr: ["bayD", "bid", "bayd"],
    en: "eggs (also called عْضَام in Algiers!)", de: "Eier", pos: "noun", root: "ب-ي-ض", gender: "m",
    exAr: "فْطَرْت بَالْبَيْض مْقْلِي وْخُبْز طَاجِين.", exTr: "fTart b lbayD m9li w khobz Tajin.", exEn: "I had fried eggs and flatbread for breakfast.",
    regionNote: "Classic Algiers families also say وْلَاد الدّْجَاج or عْضَام (3Dam)."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مَحَاجَب", tr: ["m7ajeb", "mhajeb", "mahajeb"],
    en: "mhajeb (spicy stuffed Algerian crêpe)", de: "Mhajeb (scharf gefüllter Teigfladen)", pos: "noun", root: "ح-ج-ب", gender: "pl",
    exAr: "رِيحَة الْمَحَاجَب الْحَارَّة تْجِيبَك مْن رَاس الشَّارَع!", exTr: "ri7et lm7ajeb l7arra tjibek men ras chchara3!", exEn: "The smell of spicy mhajeb pulls you in from the end of the street!"
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "قَلْب اللُّوز", tr: ["9alb ellouz", "galb ellouz", "qalb louz"],
    en: "qalb el-louz (iconic Algerian semolina pastry)", de: "Qalb el-Louz (algerisches Grießgebäck)", pos: "noun", root: "ق-ل-ب", gender: "m",
    exAr: "فِي رَمْضَان لَازَم طَبْسِي قَلْب اللُّوز بَعْد الْعْشَا.", exTr: "f ramDan lazem TabSi 9alb ellouz ba3d l3cha.", exEn: "In Ramadan you need a plate of qalb el-louz after dinner."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "مَقْرُوط", tr: ["ma9rouT", "magrout", "makrout"],
    en: "makrout (date-stuffed semolina diamond pastry)", de: "Makrout (Dattel-Grießgebäck)", pos: "noun", root: "ق-ر-ط", gender: "m",
    exAr: "جَابَتْلْنَا خَالْتِي مَقْرُوط بَالْعْسَل مْعَ الْأَتَاي.", exTr: "jabetlna khalti ma9rouT b l3sal m3a latay.", exEn: "My aunt brought us honey makrout with the tea."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "دَلَّاع", tr: ["della3", "dalla3", "dela3"],
    en: "watermelon (summer staple!)", de: "Wassermelone", pos: "noun", gender: "m",
    exAr: "الدَّلَّاع الْبَارَد فِي الصِّيف يْنَحِّي الْعَطَش.", exTr: "ddella3 lbared f SSif yna77i l3aTach.", exEn: "Cold watermelon in summer kills the thirst."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "تَمْر", tr: ["tmar", "tamer", "tamr"],
    en: "dates (Algeria's Deglet Nour!)", de: "Datteln", pos: "noun", root: "ت-م-ر", gender: "m",
    exAr: "نْفْطَر الصَّبَاح بْتَمْر دَقْلَة نُور وْلْبَن.", exTr: "nefTar ssba7 b tmar deglet nour w lben.", exEn: "I break fast with Deglet Nour dates and buttermilk."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "لْبَن", tr: ["lben", "lban", "leben"],
    en: "buttermilk / cultured fermented milk", de: "Buttermilch (Lben)", pos: "noun", root: "ل-ب-ن", gender: "m",
    exAr: "الْكُسْكْسِي يْجِي وَاعَر مْعَ كَاس لْبَن بَارَد.", exTr: "lkousksi yji wa3er m3a kas lben bared.", exEn: "Couscous hits different with a glass of cold lben."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "قَارُوص", tr: ["9arouS", "garous", "qaros"],
    en: "lemon (Algiers word!)", de: "Zitrone", pos: "noun", root: "ق-ر-ص", gender: "m",
    exAr: "عْصَر شُوَيَّة قَارُوص عْلَى الشُّورْبَة وْالْبُوَرَاك.", exTr: "3Sar chwiya 9arouS 3la chchourba w lbourak.", exEn: "Squeeze some lemon over the chorba and bourek."
  },
  {
    unit: "algerian-u05", kind: "word", ar: "غَارْصُون", tr: ["gharSoun", "garcon", "garsoun"],
    en: "waiter (café classic, Fr. garçon)", de: "Kellner (frz. garçon)", pos: "noun", gender: "m",
    exAr: "يَا غَارْصُون، جِيبْلْنَا جُوج نُصّ نُصّ وْمَا!", exTr: "ya gharSoun, jiblna jouj nuSS nuSS w ma!", exEn: "Waiter, bring us two half-and-half coffees and water!"
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "بَايْنَة بْنِينَة", tr: ["bayna bnina", "beyna bnina", "bayna bniina"],
    en: "it looks delicious! (f.)", de: "sieht richtig lecker aus!", pos: "phrase", root: "ب-ي-ن", gender: "f",
    exAr: "وَاه عْلَى هَذِي الشَّكْشُوكَة، بَايْنَة بْنِينَة!", exTr: "wah 3la hadi chchakchouka, bayna bnina!", exEn: "Wow look at this chakchouka, it looks delicious!"
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "رِيحَة الْقَهْوَة", tr: ["ri7et l9ahwa", "ri7at lgahwa", "rihet l9ahwa"],
    en: "the smell of coffee", de: "Kaffeeduft", pos: "phrase", root: "ر-و-ح", gender: "f",
    exAr: "مَاكَايْن وَالُو خِير مْن رِيحَة الْقَهْوَة الصَّبَاح.", exTr: "makayn walou khir men ri7et l9ahwa ssba7.", exEn: "Nothing beats the smell of coffee in the morning."
  },
  {
    unit: "algerian-u05", kind: "phrase", ar: "قْعُد تْشْرَب قَهْوَة", tr: ["g3od techreb 9ahwa", "93od tochrob 9ahwa", "g3od tshreb gahwa"],
    en: "sit down and have a coffee (classic Algiers invite)", de: "setz dich auf einen Kaffee", pos: "phrase", root: "ق-ع-د",
    exAr: "وِينْ رَاك مْزَرُّوب؟ قْعُد تْشْرَب قَهْوَة مْعَانَا.", exTr: "win rak mzarrub? g3od techreb 9ahwa m3ana.", exEn: "Where are you rushing off to? Sit and have coffee with us."
  },

  // =========================================================================
  // UNIT 6 — Family, Relationships, Clothes & Character (32 items)
  // =========================================================================
  {
    unit: "algerian-u06", kind: "word", ar: "خَالْتِي", tr: ["khalti", "5alti", "khalty"],
    en: "my maternal aunt", de: "meine Tante (mütterlicherseits)", pos: "noun", root: "خ-و-ل", gender: "f",
    exAr: "خَالْتِي تَسْكُن فِي بَاب الْوَاد وْكُلّ جُمْعَة نْرُوحُو لْهَا.", exTr: "khalti teskoun f bab el oued w koul jem3a nrou7ou lha.", exEn: "My aunt lives in Bab El Oued and we visit her every Friday."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "عَمَّتِي", tr: ["3ammati", "3amti", "3ammeti"],
    en: "my paternal aunt", de: "meine Tante (väterlicherseits)", pos: "noun", root: "ع-م-م", gender: "f",
    exAr: "عَمَّتِي طَيَّابَتْلْنَا كُسْكْسِي هَايَل الْبَارَح.", exTr: "3ammati Tayyabetlna kousksi hayel lbare7.", exEn: "My aunt cooked us awesome couscous yesterday."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "وَلْد عَمِّي", tr: ["weld 3ammi", "ould 3ammi", "weld 3ami"],
    en: "my cousin (father's brother's son)", de: "mein Cousin (väterlicherseits)", pos: "noun", root: "و-ل-د", gender: "m",
    exAr: "وَلْد عَمِّي خَدَّام فِي شَرِيكَة تَاع التِّيكْنُولُوجِي.", exTr: "weld 3ammi khaddam f charika ta3 ttiknoulouji.", exEn: "My cousin works at a tech company."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "بَنْت خَالْتِي", tr: ["bent khalti", "bent 5alti", "bint khalti"],
    en: "my female cousin (mother's sister's daughter)", de: "meine Cousine (mütterlicherseits)", pos: "noun", root: "ب-ن-ي", gender: "f",
    exAr: "بَنْت خَالْتِي رَاح تَدْخُل لَلْجَامْعَة هَذَا الْعَام.", exTr: "bent khalti ra7 tedkhol l ljam3a hada l3am.", exEn: "My cousin is starting university this year."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "مَانِي", tr: ["mani", "maani", "many"],
    en: "grandma (warm Algiers term!)", de: "Oma / Großmutter", pos: "noun", gender: "f",
    exAr: "حْكَايَات مَانِي عَمْرْهُم مَا يْخْلَاصُو.", exTr: "7kayat mani 3amrhom ma yekhlaSou.", exEn: "Grandma's stories never run out.",
    notes: "Algiers families warmly say مَانِي or جَدَّتِي (jeddati)."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "نْسِيبِي", tr: ["nsibi", "nesibi", "nsiby"],
    en: "my brother-in-law / in-law", de: "mein Schwager / angeheirateter Verwandter", pos: "noun", root: "ن-س-ب", gender: "m",
    exAr: "نْسِيبِي جَا مْن فْرَانْسَا الصِّيف لِي فَات.", exTr: "nsibi ja men fransa SSif li fat.", exEn: "My brother-in-law came from France last summer."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "عَرْس", tr: ["3ars", "3ers", "3arss"],
    en: "wedding", de: "Hochzeit", pos: "noun", root: "ع-ر-س", gender: "m",
    exAr: "مَعْرُوضِين لْعَرْس وَلْد جَارْنَا السَّبْت الْجَاي.", exTr: "ma3rouDin l 3ars weld jarna ssabt ljay.", exEn: "We're invited to our neighbor's son's wedding next Saturday."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "خُطْبَة", tr: ["khoTba", "5otba", "khotba"],
    en: "engagement (party)", de: "Verlobung", pos: "noun", root: "خ-ط-ب", gender: "f",
    exAr: "فِي الْخُطْبَة كَانَت الْقَاعَة عَامْرَة بَالْغْنَا وْالْفَرْحَة.", exTr: "f lkhoTba kanet l9a3a 3amra b lghna w lfar7a.", exEn: "At the engagement the hall was packed with singing and joy."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "تْرِيكُو", tr: ["trikou", "tricot", "triko"],
    en: "t-shirt / sweater (Fr. tricot)", de: "T-Shirt / Pullover", pos: "noun", gender: "m",
    exAr: "لْبَس تْرِيكُو خْفِيف، الْحَال سْخُون الْيُوم.", exTr: "lbes trikou khfif, l7al skhoun lyoum.", exEn: "Wear a light t-shirt, it's warm today."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "سْرْوَال", tr: ["serwal", "srwal", "sarwal"],
    en: "trousers / pants", de: "Hose", pos: "noun", root: "س-ر-و-ل", gender: "m",
    exAr: "هَذَا السَّرْوَال جَا عْلِيك حَطَّة!", exTr: "hada ssarwal ja 3lik 7aTTa!", exEn: "These pants fit you super sharp!"
  },
  {
    unit: "algerian-u06", kind: "word", ar: "فِيسْتَة", tr: ["fista", "veste", "vista"],
    en: "jacket / blazer (Fr. veste)", de: "Jacke / Sakko", pos: "noun", gender: "f",
    exAr: "هَزّ فِيسْتَة مْعَاك، يْبْرَد الْحَال فِي اللِّيل.", exTr: "hezz fista m3ak, yebred l7al f llil.", exEn: "Take a jacket with you, it gets chilly at night."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "قَمْجَة", tr: ["9amja", "gamja", "qamja"],
    en: "button-up shirt", de: "Hemd", pos: "noun", root: "ق-م-ص", gender: "f",
    exAr: "لْبَس الْقَمْجَة الْبَيْضَا لَلرَّانْدِيفُو تَاع الْخَدْمَة.", exTr: "lbes l9amja lbayDa l rrandivou ta3 lkhedma.", exEn: "Wear the white shirt for the job interview."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "صَبَّاط", tr: ["SabbaT", "sabbat", "sabat"],
    en: "shoe(s)", de: "Schuh(e)", pos: "noun", root: "ص-ب-ط", gender: "m",
    exAr: "شْرِيت صَبَّاط جْدِيد مْن الْحَانُوت اللِّي فِي الْقُبَّة.", exTr: "chrit SabbaT jdid men l7anout lli f l9oubba.", exEn: "I bought new shoes from the shop in Kouba."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "بَاسْكِيت", tr: ["baskit", "basket", "baskette"],
    en: "sneakers / trainers (Fr. basket)", de: "Sneaker / Turnschuhe", pos: "noun", gender: "f",
    exAr: "كِي تْطْلَع الْقَصْبَة لْبَس بَاسْكِيت مُرِيحَة.", exTr: "ki teTla3 l9aSba lbes baskit mri7a.", exEn: "When you walk up the Casbah wear comfortable sneakers."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "تَقَاشَر", tr: ["t9acher", "tgacher", "tqacher"],
    en: "socks (Maghrebi classic!)", de: "Socken", pos: "noun", root: "ق-ش-ر", gender: "pl",
    exAr: "وِينْ رَاهِي الْفَرْدَة التَّانْيَة تَاع التَّقَاشَر؟", exTr: "win rahi lfarda ttanya ta3 tt9acher?", exEn: "Where's the other sock from this pair?"
  },
  {
    unit: "algerian-u06", kind: "word", ar: "نْوَاضَر", tr: ["nwaDer", "nwader", "nwaDar"],
    en: "glasses / sunglasses", de: "Brille / Sonnenbrille", pos: "noun", root: "ن-ظ-ر", gender: "pl",
    exAr: "الشَّمْس قَاوْيَة الْيُوم، مَا تَنْسَاش النْوَاضَر.", exTr: "chchams 9awya lyoum, ma tensach nnwaDer.", exEn: "The sun is intense today, don't forget your sunglasses."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "كَاسْكِيطَة", tr: ["kaskiTa", "casquette", "kaskita"],
    en: "cap / baseball hat (Fr. casquette)", de: "Cappy / Schirmmütze", pos: "noun", gender: "f",
    exAr: "الْبَس كَاسْكِيطَة قْبَل مَا تَخْرَج فِي الْقَايْلَة.", exTr: "lbes kaskiTa 9bel ma tekhrej f l9ayla.", exEn: "Put on a cap before heading out in the midday sun."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "مَانْطُو", tr: ["manTou", "manteau", "manto"],
    en: "coat (Fr. manteau)", de: "Mantel", pos: "noun", gender: "m",
    exAr: "فِي جَانْفِي لَازَمْلَك مَانْطُو تْقِيل فِي دْزَايَر.", exTr: "f janfi lazemlek manTou t9il f dzayer.", exEn: "In January you need a heavy coat in Algiers."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "قَشَّابِيَّة", tr: ["9achchabiya", "gachabiya", "qachabia"],
    en: "traditional Algerian wool cloak/robe", de: "traditioneller algerischer Wollmantel", pos: "noun", gender: "f",
    exAr: "الْقَشَّابِيَّة تْحَمِّي مْلِيح مْن بَرْد الشِّتَا.", exTr: "l9achchabiya t7ammi mli7 men bard cchita.", exEn: "The qachabiya keeps you really warm from the winter cold."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "حْوَايْج", tr: ["7wayej", "hwayej", "7wayj"],
    en: "clothes / outfits / stuff", de: "Kleidung / Sachen", pos: "noun", root: "ح-و-ج", gender: "pl",
    exAr: "حْوَايْجَك قَاع مَنْشُورِين فِي الْبَالْكُون.", exTr: "7wayjek ga3 menchourin f lbalkoun.", exEn: "All your clothes are hanging out on the balcony."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "خْفِيف الرُّوح", tr: ["khfif rrou7", "5fif rrou7", "khfif rouh"],
    en: "fun / witty / light-hearted (lit. light of spirit)", de: "humorvoll / locker / sympathisch", pos: "adj", root: "خ-ف-ف", gender: "m",
    exAr: "جَارْنَا خْفِيف الرُّوح، دِيمَا يْضَحَّكْنَا.", exTr: "jarna khfif rrou7, dima yDa77akna.", exEn: "Our neighbor is super witty, he always cracks us up."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "رْزِين", tr: ["rzin", "razin", "rzyn"],
    en: "calm / mature / level-headed", de: "besonnen / ruhig / reif", pos: "adj", root: "ر-ز-ن", gender: "m",
    exAr: "خُويَا الْكْبِير رَاجَل رْزِين، يْخَمَّم قْبَل مَا يْهَدَر.", exTr: "khouya lkbir rajel rzin, ykhammem 9bel ma yehder.", exEn: "My older brother is level-headed, thinks before speaking."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "حَنُون", tr: ["7anoun", "hanoun", "7anoune"],
    en: "warm-hearted / tender / kind", de: "warmherzig / liebevoll", pos: "adj", root: "ح-ن-ن", gender: "m",
    exAr: "يْمَّا إِنْسَانَة حَنُونَة، دِيمَا تْسَقْسِي عْلِينَا.", exTr: "yemma insana 7anouna, dima tsa9si 3lina.", exEn: "Mom is so tender-hearted, always checking on us."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "مْتْرَبِّي", tr: ["mtrabbi", "metrabbi", "mtrabi"],
    en: "well-mannered / well-raised", de: "gut erzogen / höflich", pos: "adj", root: "ر-ب-و", gender: "m",
    exAr: "وْلَادُه قَاع مْتْرَبِّيِّين وْيْحْتَرْمُو الْكْبِير.", exTr: "ouladou ga3 mtrabbiyin w ye7tarmou lkbir.", exEn: "His kids are all well-raised and respect elders."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "مَاشِي سَاهَل", tr: ["machi sahel", "machi sahl", "machi sehla"],
    en: "not easy / tough to deal with", de: "nicht ohne / gar nicht einfach", pos: "adj", root: "س-ه-ل", gender: "m",
    exAr: "الْبَاتْرُون الْجْدِيد مَاشِي سَاهَل قَاع.", exTr: "lbatroun ljdid machi sahel ga3.", exEn: "The new boss isn't easy at all."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "كْرِيم", tr: ["krim", "karim", "kreem"],
    en: "generous", de: "großzügig", pos: "adj", root: "ك-ر-م", gender: "m",
    exAr: "الْجَزَايْرِيِّين نَاس كْرَام، عَمْرَك مَا تَخْرَج جِيعَان.", exTr: "ljazayriyin nas kram, 3amrek ma tekhrej ji3an.", exEn: "Algerians are generous, you never leave hungry."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "مْقَلَّق", tr: ["m9alla9", "mgallag", "m9ala9"],
    en: "stressed / grumpy / on edge", de: "genervt / gestresst / gereizt", pos: "adj", root: "ق-ل-ق", gender: "m",
    exAr: "خَلِّيه شُوَيَّة، رَاهُو مْقَلَّق مْن الْخَدْمَة.", exTr: "khallih chwiya, rahou m9alla9 men lkhedma.", exEn: "Give him a minute, he's stressed from work."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "حَقَّانِي", tr: ["7a99ani", "ha9ani", "7aggani"],
    en: "fair / honest / speaks the truth", de: "gerecht / ehrlich / fair", pos: "adj", root: "ح-ق-ق", gender: "m",
    exAr: "بْنَادَم حَقَّانِي مَا يْخَافْش يْقُول الصَّح.", exTr: "bnadem 7a99ani ma ykhafch ygoul SSa7.", exEn: "An honest person isn't afraid to tell the truth."
  },
  {
    unit: "algerian-u06", kind: "word", ar: "عَاقَل", tr: ["3a9el", "3agel", "3aqel"],
    en: "sensible / well-behaved / wise", de: "vernünftig / brav", pos: "adj", root: "ع-ق-ل", gender: "m",
    exAr: "وْلْدْكُم عَاقَل بَزَّاف، رَبِّي يْخَلِّيهْلْكُم.", exTr: "wldkoum 3a9el bezzaf, rabbi ykhallihlkom.", exEn: "Your boy is so well-behaved, may God keep him for you."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "صَاحَب الْعَمْر", tr: ["sa7eb l3omr", "sa7b l3mer", "saheb l3omr"],
    en: "lifelong best friend", de: "bester Freund fürs Leben", pos: "noun", root: "ص-ح-ب", gender: "m",
    exAr: "كْرِيم صَاحَب الْعَمْر، مْن الصُّغْر وْحْنَا مْعَا بَعْض.", exTr: "karim sa7eb l3omr, men ssoghr w 7na m3a ba3D.", exEn: "Karim's my lifelong friend, we've been together since childhood."
  },
  {
    unit: "algerian-u06", kind: "phrase", ar: "بَالْمُبَارَك", tr: ["b lmoubarek", "belmoubarek", "b lmbarek"],
    en: "congratulations! (engagements, new house/car)", de: "herzlichen Glückwunsch!", pos: "phrase", root: "ب-ر-ك",
    exAr: "بَالْمُبَارَك عْلِيك الطُّومُوبِيل الْجْدِيدَة!", exTr: "b lmoubarek 3lik TToumoubil ljdida!", exEn: "Congrats on the new car!"
  },
  {
    unit: "algerian-u06", kind: "word", ar: "سْمِيّتِي", tr: ["smiyti", "semmiyti", "smeyti"],
    en: "my namesake (someone with the same first name)", de: "mein Namensvetter", pos: "noun", root: "س-م-و", gender: "m",
    exAr: "أَنَا وْيَّاه اسْمْنَا سْمِير، سْمِيّتِي!", exTr: "ana wyah esmna samir, smiyti!", exEn: "He and I are both named Samir — my namesake!"
  },
];
