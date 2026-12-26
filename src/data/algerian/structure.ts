import type { grammarNotes, skills, units } from "@/db/schema";
import { stripArabicDiacritics } from "../../lib/arabic/translit";
import {
  ALGERIAN_EXTRA_GRAMMAR_NOTES,
  ALGERIAN_EXTRA_SKILLS,
  ALGERIAN_EXTRA_UNITS,
} from "./extra-units";
import {
  ALGERIAN_A2_BAND1_GRAMMAR_NOTES,
  ALGERIAN_A2_BAND1_SKILLS,
  ALGERIAN_A2_BAND1_UNITS,
} from "./a2-band1";
import {
  ALGERIAN_A2_BAND2_GRAMMAR_NOTES,
  ALGERIAN_A2_BAND2_SKILLS,
  ALGERIAN_A2_BAND2_UNITS,
} from "./a2-band2";

type UnitInsert = typeof units.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;

const p = (ar: string) => stripArabicDiacritics(ar);

const CORE_ALGERIAN_UNITS: UnitInsert[] = [
  {
    id: "algerian-u01",
    dialectId: "algerian",
    unitNumber: 1,
    slug: "first-contact-survival",
    title: "First Contact & Survival",
    subtitle: "Greetings, labas, pronouns & repair",
    cefrBand: "A0+",
    goalSummary:
      "Open and survive real conversations in Algiers using natural greetings, pronouns, politeness cues, and quick repair phrases.",
    icon: "hand",
    isCheckpoint: false,
    sortOrder: 1,
  },
  {
    id: "algerian-u02",
    dialectId: "algerian",
    unitNumber: 2,
    slug: "rani-wants-negation",
    title: "Copula رَانِي, Wants & مَا...ش",
    subtitle: "State copula, possession, desire & negation",
    cefrBand: "A0+",
    goalSummary:
      "Say where you are, what you have, what exists, what you want, and negate anything with the iconic مَا...ش circumfix.",
    icon: "toggle-left",
    isCheckpoint: false,
    sortOrder: 2,
  },
  {
    id: "algerian-u03",
    dialectId: "algerian",
    unitNumber: 3,
    slug: "present-tense-daily-rhythm",
    title: "Present Tense ن-...(-و) & Daily Rhythm",
    subtitle: "The #1 Maghrebi unlock + daily time words",
    cefrBand: "A0+",
    goalSummary:
      "Master Algerian ن- (I) and ن-...-و (we) present verbs so you can narrate everyday routines effortlessly.",
    icon: "clock",
    isCheckpoint: false,
    sortOrder: 3,
  },
  {
    id: "algerian-u04",
    dialectId: "algerian",
    unitNumber: 5,
    slug: "questions-getting-around",
    title: "Questions & Getting Around",
    subtitle: "The 7 Algiers WH-words, directions & transit",
    cefrBand: "A1.1",
    goalSummary:
      "Ask crisp street questions with وَاش/وِين/عْلَاش/كِيفَاش/شْكُون/وَقْتَاش/شْحَال and navigate taxis, buses, and the tram.",
    icon: "compass",
    isCheckpoint: true,
    sortOrder: 5,
  },
  {
    id: "algerian-u05",
    dialectId: "algerian",
    unitNumber: 6,
    slug: "cafe-food-hosting",
    title: "Café, Food & Hosting",
    subtitle: "Coffee, street food, bodily states & blessings",
    cefrBand: "A1.1",
    goalSummary:
      "Order qahwa or atay like a local, talk about hunger/thirst/tiredness, and return classic Algiers politeness blessings.",
    icon: "coffee",
    isCheckpoint: false,
    sortOrder: 6,
  },
  {
    id: "algerian-u06",
    dialectId: "algerian",
    unitNumber: 7,
    slug: "people-family-possession",
    title: "People, Family & Possession تَاع",
    subtitle: "Analytical possession, family & agreement",
    cefrBand: "A1.1",
    goalSummary:
      "Express ownership effortlessly with تَاع and attached suffixes, introduce family and friends, and match adjective gender.",
    icon: "users",
    isCheckpoint: false,
    sortOrder: 7,
  },
  {
    id: "algerian-u07",
    dialectId: "algerian",
    unitNumber: 9,
    slug: "home-work-algiers-everyday",
    title: "Home, Work & Algiers Everyday",
    subtitle: "Rooms, natural French loans & errands",
    cefrBand: "A1.2",
    goalSummary:
      "Navigate apartments, work, and Algiers neighborhoods while blending everyday French loanwords the way locals actually speak.",
    icon: "home",
    isCheckpoint: false,
    sortOrder: 9,
  },
  {
    id: "algerian-u08",
    dialectId: "algerian",
    unitNumber: 10,
    slug: "past-tense-core",
    title: "Past Tense Core",
    subtitle: "Regular, hollow & defective verbs + مَا...ش past",
    cefrBand: "A1.2",
    goalSummary:
      "Recount yesterday and tell short stories using the highest-frequency regular, hollow, and negated past-tense verbs.",
    icon: "history",
    isCheckpoint: true,
    sortOrder: 10,
  },
  {
    id: "algerian-u09",
    dialectId: "algerian",
    unitNumber: 11,
    slug: "active-participles-moods",
    title: "Active Participles & Moods",
    subtitle: "رَايَح/جَاي/فَاهَم, feelings & real reactions",
    cefrBand: "A1.2",
    goalSummary:
      "Use active participles as living present/state verbs and express emotions, exhaustion, and playful complaints naturally.",
    icon: "sparkles",
    isCheckpoint: false,
    sortOrder: 11,
  },
  {
    id: "algerian-u10",
    dialectId: "algerian",
    unitNumber: 12,
    slug: "future-plans-excuses",
    title: "Future رَاح/غَادِي, Plans & Excuses",
    subtitle: "Upcoming plans, weather & postponing",
    cefrBand: "A1+",
    goalSummary:
      "Make plans with رَاح/غَادِي, talk about Algiers weather and the sea, and postpone smoothly when traffic hits.",
    icon: "calendar",
    isCheckpoint: false,
    sortOrder: 12,
  },
  {
    id: "algerian-u11",
    dialectId: "algerian",
    unitNumber: 13,
    slug: "connectors-discourse-glue",
    title: "Connectors & Discourse Glue",
    subtitle: "بَصَّح/خَاطَر/مَلَا/صَافِي & filler fluency",
    cefrBand: "A1+",
    goalSummary:
      "Stitch thoughts together into real paragraphs with Algerian connectors, quantifiers, hedges, and opinion markers.",
    icon: "link",
    isCheckpoint: false,
    sortOrder: 13,
  },
  {
    id: "algerian-u12",
    dialectId: "algerian",
    unitNumber: 14,
    slug: "whatsapp-health-capstone",
    title: "WhatsApp, Health & Algiers Capstone",
    subtitle: "Unvoweled texting, pharmacy & spontaneous talk",
    cefrBand: "A1+",
    goalSummary:
      "Read and write real unvoweled Darja messages, handle pharmacy visits, honor cultural etiquette, and sustain spontaneous chats.",
    icon: "message-circle",
    isCheckpoint: true,
    sortOrder: 14,
  },
];

export const ALGERIAN_UNITS: UnitInsert[] = [
  ...CORE_ALGERIAN_UNITS,
  ...ALGERIAN_EXTRA_UNITS,
  ...ALGERIAN_A2_BAND1_UNITS,
  ...ALGERIAN_A2_BAND2_UNITS,
].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

const CORE_ALGERIAN_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "algerian-g01",
    dialectId: "algerian",
    unitId: "algerian-u01",
    slug: "greetings-pronouns-sounds",
    title: "Algiers Greeting Rhythm & Key Sounds",
    summary:
      "Algiers Darja drops classical short vowels into snappy consonant clusters and pairs greetings with رَاك / رَاكِي or لَابَاس. You never need stiff textbook greetings to sound respectful.",
    germanHook:
      "Wie 'Na, alles klar?' statt 'Wie ist Ihr Befinden?': لَابَاس (lā bās = 'kein Schlechtes') funktioniert exakt wie 'passt schon / alles gut'. Und خ klingt wie das ch in 'Bach' — vertrauter Klang für dich!",
    englishHook:
      "Think of وَاش رَاك as 'what's up with you?' — casual yet warm everywhere in Algiers. Remember: Darja omits 'is/are' in simple identity sentences (أَنَا جَزَايْرِي = I Algerian).",
    rules: [
      {
        label: "Gendered 'you' greetings",
        pattern: "وَاش رَاك (m.) / وَاش رَاكِي (f.)",
        exampleAr: "وَاش رَاك؟ لَابَاس الْحَمْدُ لِلَّه",
        examplePlain: p("وَاش رَاك؟ لَابَاس الْحَمْدُ لِلَّه"),
        exampleTr: "wach rak? labas l7amdoullah",
        exampleEn: "How are you (m.)? All good, thank God.",
        note: "Algiers says رَاكِي for feminine 'you'; some regions shorten it to رَاكْ.",
      },
      {
        label: "Core Algiers pronouns",
        pattern: "أَنَا · نْتَا · نْتِي · هُوَ · هِيَ · حْنَا · نْتُومَا · هُومَا",
        exampleAr: "حْنَا مْن دْزَايَر وَنْتُومَا؟",
        examplePlain: p("حْنَا مْن دْزَايَر وَنْتُومَا؟"),
        exampleTr: "7na men dzayer w ntouma?",
        exampleEn: "We're from Algiers/Algeria, and you guys?",
      },
      {
        label: "Instant repair phrase",
        pattern: "سْمَحْلِي، مَا فْهَمْتْش",
        exampleAr: "سْمَحْلِي، مَا فْهَمْتْش، عَاوَدْلِي بْشْوِيَّة",
        examplePlain: p("سْمَحْلِي، مَا فْهَمْتْش، عَاوَدْلِي بْشْوِيَّة"),
        exampleTr: "sma7li, ma fhemtch, 3awedli bchwiya",
        exampleEn: "Excuse me, I didn't understand — repeat slowly for me.",
      },
      {
        label: "Consonant clusters & schwa",
        pattern: "CCVC reduction (C + vowel drops → snappy beat)",
        exampleAr: "سْمَحْلِي / بْشْوِيَّة / دْزَايَر",
        examplePlain: p("سْمَحْلِي / بْشْوِيَّة / دْزَايَر"),
        exampleTr: "sma7li / bchwiya / dzayer",
        exampleEn: "Excuse me / slowly / Algeria (Algiers).",
        note: "Unstressed short vowels shrink dramatically in Maghrebi speech compared to eastern dialects.",
      },
    ],
    pitfalls: [
      "Don't introduce yourself with stiff textbook questions for 'how are you?' — stick to وَاش رَاك / لَابَاس.",
      "Keep ق flexible: in Algiers everyday words like قَهْوَة it's uvular /q/ (9), while in words like قَال or قَاع locals often say /g/.",
      "Notice ج is /dʒ/ (dj) in Algiers, and ش is often written `ch` in Algerian Arabizi (influence of French orthography).",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "كِيفَك؟ مْنِيح، شُكْرًا",
      explanation:
        "Shami says كِيفَك / مْنِيح / عَفْوًا, whereas Algiers Darja greets with وَاش رَاك / لَابَاس / صَحِّيت. Even pronouns differ: Shami إِحْنَا / هُنِّ vs Algerian حْنَا / هُومَا.",
    },
    sortOrder: 1,
  },
  {
    id: "algerian-g02",
    dialectId: "algerian",
    unitId: "algerian-u02",
    slug: "rani-copula-negation",
    title: "The رَانِي Copula, Possession & مَا...ش Negation",
    summary:
      "رَانِي is the Swiss Army knife of Algerian present-state sentences ('I am right now...'). Negating verbs and عَنْد- wraps both sides with مَا...ش, while nouns and adjectives take مَاشِي.",
    germanHook:
      "مَا...ش funktioniert 1-zu-1 wie französisches ne ... pas — eine Klammer um das Verb! Vergiss das -ش hinten nie, sonst klingt der Satz offen. مَاشِي hingegen entspricht eher deutschem 'nicht' vor Adjektiven oder Nomen.",
    englishHook:
      "Think of رَانِي as 'here I am / I'm currently': رَانِي هْنَا (I'm here), رَاهُو مْلِيح (he's fine). Use مَا...ش around conjugated verbs/have/there-is, and مَاشِي in front of nouns/adjectives/participles.",
    rules: [
      {
        label: "The رَانِي paradigm",
        pattern: "رَانِي · رَاك · رَاكِي · رَاهُو · رَاهِي · رَانَا · رَاكُم · رَاهُم",
        exampleAr: "رَانِي هْنَا وَرَاهِي جَايَّة دُرْك",
        examplePlain: p("رَانِي هْنَا وَرَاهِي جَايَّة دُرْك"),
        exampleTr: "rani hna w rahi jayya dourk",
        exampleEn: "I'm here and she's coming right now.",
      },
      {
        label: "Existence: كَايْن / مَاكَايْنْش",
        pattern: "كَايْن (there is) ↔ مَاكَايْنْش (there isn't)",
        exampleAr: "كَايْن قَهْوَة بَصَّح مَاكَايْنْش أَتَاي",
        examplePlain: p("كَايْن قَهْوَة بَصَّح مَاكَايْنْش أَتَاي"),
        exampleTr: "kayen 9ahwa bassa7 makaynch atay",
        exampleEn: "There is coffee, but there's no mint tea.",
      },
      {
        label: "Possession with عَنْد-",
        pattern: "عَنْد + suffix / مَا عَنْد + suffix + ش",
        exampleAr: "عَنْدِي وَقْت بَصَّح مَا عَنْدِيش دْرَاهَم",
        examplePlain: p("عَنْدِي وَقْت بَصَّح مَا عَنْدِيش دْرَاهَم"),
        exampleTr: "3andi wa9t bassa7 ma 3andich drahem",
        exampleEn: "I have time, but I don't have money.",
      },
      {
        label: "Two negators: مَا...ش vs مَاشِي",
        pattern: "Verbs: مَا [verb] ش · Non-verbs: مَاشِي [adj/noun]",
        exampleAr: "مَا نَحَبّْش الْبَرْد، هَذِي مَاشِي مْلِيحَة",
        examplePlain: p("مَا نَحَبّْش الْبَرْد، هَذِي مَاشِي مْلِيحَة"),
        exampleTr: "ma n7ebbch lberd, hadi machi mli7a",
        exampleEn: "I don't like the cold; this one isn't good.",
      },
      {
        label: "Negative-concord words drop -ش",
        pattern: "مَا + verb/عَنْد- + وَالُو / حَتَّى وَاحَد",
        exampleAr: "مَا عَنْدِي وَالُو الْيُوم، مَا كَايْن حَتَّى وَاحَد",
        examplePlain: p("مَا عَنْدِي وَالُو الْيُوم، مَا كَايْن حَتَّى وَاحَد"),
        exampleTr: "ma 3andi walou lyoum, ma kayn 7atta wa7ed",
        exampleEn: "I have nothing on today; there's nobody here.",
        note: "When وَالُو (nothing) or حَتَّى وَاحَد (no one) closes the slot, drop the -ش.",
      },
    ],
    pitfalls: [
      "Never drop the final -ش on normal negated verbs (saying مَا عَنْدِي sounds incomplete or eastern).",
      "Don't put مَا...ش around standalone adjectives — say مَاشِي مْلِيح, not مَا مْلِيحْش (though colloquial joking exceptions exist).",
      "Never use eastern 'not' words or textbook negation particles in spoken Algiers Darja.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "مَا بِدِّي · مَا فِيه · مِشْ مْنِيح",
      explanation:
        "Shami uses بِدِّي (want), مَا فِيه (there isn't), and مِش (not) with optional -ش. Algerian Darja locks in حَبِّيت/نَحَبّ, مَاكَايْنْش, مَاشِي, and obligatory مَا...ش.",
    },
    sortOrder: 2,
  },
  {
    id: "algerian-g03",
    dialectId: "algerian",
    unitId: "algerian-u03",
    slug: "maghrebi-n-present-tense",
    title: "The #1 Maghrebi Unlock: ن- (I) & ن-...-و (We)",
    summary:
      "Every North African dialect flips the classic Arabic present-tense prefix for 'I' to ن-. Plural 'we' simply adds -و at the end. Master this pair once and you unlock hundreds of Algiers verbs immediately.",
    germanHook:
      "Das größte Umdenken gegenüber dem Osten: Denk an eine simple Formel wie deutsche Konjugationsendungen — 'ich' = vorne ن-, 'wir' = vorne ن- UND hinten -و. Einmal automatisiert, läuft jedes neue Verb sofort.",
    englishHook:
      "Singular 'I' = n- (نْدِير I do, نَرُوح I go). Plural 'we' = n-...-ou (نْدِيرُو we do, نَرُوحُو we go). No extra continuous particle is needed — context or رَانِي handles 'right now'.",
    rules: [
      {
        label: "1st-person singular (I)",
        pattern: "نـ + verb stem (NO suffix)",
        exampleAr: "كُلّ يُوم نْشْرَب قَهْوَة الصَّبَاح",
        examplePlain: p("كُلّ يُوم نْشْرَب قَهْوَة الصَّبَاح"),
        exampleTr: "koul youm nchreb 9ahwa sba7",
        exampleEn: "Every day I drink coffee in the morning.",
      },
      {
        label: "1st-person plural (We)",
        pattern: "نـ + verb stem + ـو",
        exampleAr: "غُدْوَا نَرُوحُو نَتْلَاقَاو فِي السُّونْتْر",
        examplePlain: p("غُدْوَا نَرُوحُو نَتْلَاقَاو فِي السُّونْتْر"),
        exampleTr: "ghoudwa nrou7ou netla9aw f ssountr",
        exampleEn: "Tomorrow we'll go meet up in the center.",
      },
      {
        label: "2nd & 3rd person pattern",
        pattern: "تـ (you m./she) · تـ...-ي (you f.) · تـ...-و (you pl.) · يـ (he) · يـ...-و (they)",
        exampleAr: "نْتِي تَهْدْرِي دَارْجَة وَهُومَا يَفْهْمُو كُلّ شِي",
        examplePlain: p("نْتِي تَهْدْرِي دَارْجَة وَهُومَا يَفْهْمُو كُلّ شِي"),
        exampleTr: "nti tehderi darja w houma yefehmou koul chi",
        exampleEn: "You (f.) speak Darja and they understand everything.",
      },
      {
        label: "Ongoing action right now",
        pattern: "رَانِي / رَاك + present verb (or participle)",
        exampleAr: "رَانِي نَخْدَم دُرْك، نْكَلْمَك مِنْ بَعْد",
        examplePlain: p("رَانِي نَخْدَم دُرْك، نْكَلْمَك مِنْ بَعْد"),
        exampleTr: "rani nakhdem dourk, nkelmek men ba3d",
        exampleEn: "I'm working right now, I'll call you later.",
      },
    ],
    pitfalls: [
      "Don't attach a Shami ب- prefix to verbs — نْدِير is 'I do', never بِدِير.",
      "Don't forget the final -و for 'we': نَرُوح = I go, نَرُوحُو = we go.",
      "Darja colloquial plurals end in plain ـو (no silent alif needed in everyday writing).",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "بَعْمِل / عَم بَعْمِل · مْنَعْمِل",
      explanation:
        "In Shami, ب- means 'I' and ن- means 'we'. In Algerian Darja, ن- alone means 'I', and ن-...-و means 'we' — a classic cross-dialect mental flip!",
    },
    sortOrder: 3,
  },
  {
    id: "algerian-g04",
    dialectId: "algerian",
    unitId: "algerian-u04",
    slug: "algiers-wh-words-directions",
    title: "The 7 Algiers Question Words & Street Navigation",
    summary:
      "Seven compact words power 90% of all questions in Algiers. They usually sit right at the front of the clause — or at the end for surprise/emphasis.",
    germanHook:
      "Genau wie unsere deutschen W-Fragen (was, wo, wie, warum, wer, wann, wie viel) — lerne diese 7 Wörter als festen Block. Besonders wichtig: شْحَال fragt nach Preis UND Menge.",
    englishHook:
      "Lock in the Algiers 7: وَاش (what), وِين (where), كِيفَاش (how), عْلَاش (why), شْكُون (who), وَقْتَاش (when), شْحَال (how much/many). Notice most end in -āch!",
    rules: [
      {
        label: "The -āch family",
        pattern: "وَاش · كِيفَاش · عْلَاش · وَقْتَاش",
        exampleAr: "وَقْتَاش نَرُوحُو وَكِيفَاش نَوَصْلُو؟",
        examplePlain: p("وَقْتَاش نَرُوحُو وَكِيفَاش نَوَصْلُو؟"),
        exampleTr: "wa9tach nrou7ou w kifach nwaslou?",
        exampleEn: "When are we going and how do we get there?",
      },
      {
        label: "Where, who & how much",
        pattern: "وِين (where) · مْنِين (from where) · شْكُون (who) · شْحَال (how much)",
        exampleAr: "شْحَال لَاكُورْسَا مِنْ هْنَا لَلْمَحَطَّة؟",
        examplePlain: p("شْحَال لَاكُورْسَا مِنْ هْنَا لَلْمَحَطَّة؟"),
        exampleTr: "ch7al la coursa men hna l lma7aTTa?",
        exampleEn: "How much is the ride from here to the station?",
      },
      {
        label: "Yes/no questions",
        pattern: "Rising intonation (or وَاش at start)",
        exampleAr: "وَاش رَاك جَاي مْعَانَا؟",
        examplePlain: p("وَاش رَاك جَاي مْعَانَا؟"),
        exampleTr: "wach rak jay m3ana?",
        exampleEn: "Are you coming with us?",
        note: "وَاش can also open yes/no questions in Algiers — zero stiff question particles needed.",
      },
      {
        label: "Imperative directions",
        pattern: "دُور عْلَى لِيمِين/لِيسَار · رُوح نِيشَان · حْبَس هْنَا",
        exampleAr: "رُوح نِيشَان وَمِنْ بَعْد حْبَس هْنَا عْلَى لِيمِين",
        examplePlain: p("رُوح نِيشَان وَمِنْ بَعْد حْبَس هْنَا عْلَى لِيمِين"),
        exampleTr: "rou7 nichan w men ba3d 7bes hna 3la limin",
        exampleEn: "Go straight ahead and then stop here on the right.",
      },
    ],
    pitfalls: [
      "Algiers says وَاش (not Moroccan شْنُو and never eastern Shami question words).",
      "Algiers says وَقْتَاش (some eastern/western towns say وَقْتَاه) — stick to وَقْتَاش in Algiers.",
      "لَاكُورْسَا (ride/trip), التْرَام (tram), and لَاسِيرْكُولَاسْيُون (traffic) are everyday Algiers French loanwords — use them proudly.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "شُو / لِيش / أَدِّيش / إِيمْتَى / مِين",
      explanation:
        "Almost every WH-word switches cleanly between east and west: شُو→وَاش, لِيش→عْلَاش, أَدِّيش→شْحَال, إِيمْتَى→وَقْتَاش, مِين→شْكُون. Only وِين stays the same!",
    },
    sortOrder: 5,
  },
  {
    id: "algerian-g05",
    dialectId: "algerian",
    unitId: "algerian-u05",
    slug: "cafe-states-blessings",
    title: "Café Requests, State Adjectives & Hosting Blessings",
    summary:
      "Algiers hospitality runs on crisp imperatives (أَعْطِينِي / جِيبْلِي), -ān bodily-state adjectives (جِيعَان hungry, عَيَّان tired), and warm blessing exchanges.",
    germanHook:
      "Die -ān-Endung verhält sich wie deutsche Partizipien/Zustandsadjektive: رَانِي جِيعَان (ich habe Hunger / bin hungrig). Und بْصَحَّتَك ist vielseitiger als 'Guten Appetit' — es gilt auch für neuen Haarschnitt, neue Jacke oder heißen Kaffee!",
    englishHook:
      "Pair رَانِي + -ān adjectives for states (جِيعَان/جِيعَانَة/جِيعَانِين). Always answer بْصَحَّتَك (enjoy!) with يْسَلْمَك (God keep you safe) or صَحِّيت!",
    rules: [
      {
        label: "Polite ordering with أَعْطِينِي / جِيبْلِي",
        pattern: "أَعْطِينِي / جِيبْلِي + item + تْعَيِّش",
        exampleAr: "تْعَيِّش جِيبْلِي قَهْوَة كَحْلَة وَمَا بَارَد",
        examplePlain: p("تْعَيِّش جِيبْلِي قَهْوَة كَحْلَة وَمَا بَارَد"),
        exampleTr: "t3ayyech jibli 9ahwa ka7la w ma bared",
        exampleEn: "Please bring me a black coffee and cold water.",
      },
      {
        label: "Bodily state adjectives (-ān)",
        pattern: "m. -ān · f. -āna · pl. -ānīn",
        exampleAr: "رَانِي جِيعَان بَزَّاف، مَا كْلِيتْش الصَّبَاح",
        examplePlain: p("رَانِي جِيعَان بَزَّاف، مَا كْلِيتْش الصَّبَاح"),
        exampleTr: "rani ji3an bezzaf, ma klitch sba7",
        exampleEn: "I'm really hungry, I didn't eat this morning.",
      },
      {
        label: "Coffee ordering vocabulary",
        pattern: "كَحْلَة (black/espresso) · نُصْ نُصْ (half milk) · بْلَا سُكَّر (no sugar)",
        exampleAr: "وَحْدَة نُصْ نُصْ بْلَا سُكَّر تْعَيِّش",
        examplePlain: p("وَحْدَة نُصْ نُصْ بْلَا سُكَّر تْعَيِّش"),
        exampleTr: "wa7da nouss nouss bla soukker t3ayyech",
        exampleEn: "One half-and-half (coffee with milk) without sugar, please.",
        note: "قَهْوَة is feminine, so you count/order it as وَحْدَة (one f.).",
      },
      {
        label: "The صَحَّا blessing loop",
        pattern: "بْصَحَّتَك → يْسَلْمَك · يَعْطِيك الصَّحَّة → بْلَا مْزِيَّة",
        exampleAr: "بْصَحَّتَك الْقَهْوَة! — اللَّه يْسَلْمَك خُويَا",
        examplePlain: p("بْصَحَّتَك الْقَهْوَة! — اللَّه يْسَلْمَك خُويَا"),
        exampleTr: "bsa7tek l9ahwa! — llah yselmek khouya",
        exampleEn: "Enjoy the coffee! — God keep you safe, brother.",
      },
    ],
    pitfalls: [
      "Remember gender on the recipient: بْصَحَّتَك (sg m./f. often both bsa7tek in Algiers; pl. بْصَحَّتْكُم).",
      "جِيعَان means hungry and عَيَّان means tired — don't confuse عَيَّان (tired) with eastern meanings ('sick').",
      "Say لَادِيسْيُون تْعَيِّش or شْحَال الْحْسَاب for the bill at a café or restaurant.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "يَسْلَمُو إِيدِيك · صَحْتِين · تَعْبَان",
      explanation:
        "Shami says صَحْتِين (bon appétit) and تَعْبَان (tired), while Algiers says بْصَحَّتَك / صَحَّا and عَيَّان (note: تَعْبَان also exists, but عَيَّان is #1 everyday Algiers).",
    },
    sortOrder: 6,
  },
  {
    id: "algerian-g06",
    dialectId: "algerian",
    unitId: "algerian-u06",
    slug: "possession-taa-agreement",
    title: "Possession with تَاع & Gender/Number Agreement",
    summary:
      "Instead of memorizing complex construct chains for every noun, Algiers Darja glues almost any two nouns together with تَاع ('of'). Family nouns keep compact attached suffixes.",
    germanHook:
      "تَاع funktioniert exakt wie das englische 'of' oder ein lockeres deutsches 'von': الطُومُوبِيل تَاعِي = das Auto von mir. Viel entspannter als ein Genitiv!",
    englishHook:
      "Use attached suffixes directly on body parts and close family (دَارْنَا, خُويَا, صَاحْبِي), and use تَاع + suffix for everything else — especially French loanwords (التَّلِيفُون تَاعَك, لَابْلَاص تَاعِي).",
    rules: [
      {
        label: "The تَاع suffix set",
        pattern: "تَاعِي · تَاعَك · تَاعُو · تَاعْهَا · تَاعْنَا · تَاعْكُم · تَاعْهُم",
        exampleAr: "هَذِي الدَّار تَاعْنَا وَالطُّومُوبِيل تَاعْهُم",
        examplePlain: p("هَذِي الدَّار تَاعْنَا وَالطُّومُوبِيل تَاعْهُم"),
        exampleTr: "hadi ddar ta3na w TToumoubil ta3houm",
        exampleEn: "This is our house and that's their car.",
      },
      {
        label: "Linking two nouns",
        pattern: "[definite noun] + تَاع + [owner]",
        exampleAr: "هَذَا التَّلِيفُون تَاع خُويَا وَهَذَا تَاع صَاحْبِي",
        examplePlain: p("هَذَا التَّلِيفُون تَاع خُويَا وَهَذَا تَاع صَاحْبِي"),
        exampleTr: "hada ttelifoun ta3 khouya w hada ta3 sa7bi",
        exampleEn: "This phone is my brother's and this one is my friend's.",
        note: "Algiers default is تَاع (western border & Morocco often use دْيَال).",
      },
      {
        label: "Attached suffixes on family",
        pattern: "خُويَا (my brother) · خْتِي (my sister) · رَاجْلِي (my husband) · مَرْتِي (my wife)",
        exampleAr: "خْتِي تَخْدَم مْعَا صَاحَبْتِي فِي السُّونْتْر",
        examplePlain: p("خْتِي تَخْدَم مْعَا صَاحَبْتِي فِي السُّونْتْر"),
        exampleTr: "khti takhdem m3a sa7ebti f ssountr",
        exampleEn: "My sister works with my (f.) friend in the center.",
      },
      {
        label: "Adjective agreement",
        pattern: "f. adds ـَة (-a) · pl. often adds ـِين (-in) or broken plural",
        exampleAr: "طُومُوبِيل جْدِيدَة وَنَاس مْلَاح",
        examplePlain: p("طُومُوبِيل جْدِيدَة وَنَاس مْلَاح"),
        exampleTr: "Toumoubil jdida w nas mla7",
        exampleEn: "A new car and nice/good people.",
        note: "Notice مْلِيح becomes مْلَاح in the plural — a super high-frequency broken plural!",
      },
    ],
    pitfalls: [
      "Use تَاع (not Moroccan دْيَال) as your default in Algiers.",
      "دَار (house) and طُومُوبِيل (car) are feminine — say دَار كْبِيرَة and طُومُوبِيل شَابَّة.",
      "Algiers says شَابّ/شَابَّة or هَايْل/هَايْلَة for nice/handsome/beautiful (avoid Moroccan-only adjectives).",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "تَبَعِي / تَبَعَك · أَخُويِي / مَرَتِي",
      explanation:
        "Shami uses تَبَع (analytical possessive) where Algiers uses تَاع. Notice both dialects avoid stiff classical possessive phrasing in casual speech!",
    },
    sortOrder: 7,
  },
  {
    id: "algerian-g07",
    dialectId: "algerian",
    unitId: "algerian-u07",
    slug: "french-loans-code-switching",
    title: "How Algiers Integrates Everyday French Loanwords",
    summary:
      "Urban Algiers Darja weaves French nouns, adjectives, and verbs seamlessly into Arabic grammar — attaching لْ- (the), تَاع (of), feminine -a, and Arabic verb prefixes.",
    germanHook:
      "Wie Denglisch im deutschen Alltag ('ich hab's gecancelt', 'das Meeting')! Du merkst schnell: französische Wörter bekommen einfach arabische Artikel (الطُّومُوبِيل) und Endungen (تَاعِي, مْلَاح).",
    englishHook:
      "Don't avoid French loans trying to sound 'pure' — using طُومُوبِيل, بْلَاصَة, بْرُوقْرَام, and صَافِي is exactly what makes speech sound genuinely Algiers instead of textbook.",
    rules: [
      {
        label: "Attach the Arabic article لْـ",
        pattern: "لْـ / الـ + French loanword",
        exampleAr: "الْبْرُوقْرَام تَاع الْيُوم صَافِي دِيرِيكْت",
        examplePlain: p("الْبْرُوقْرَام تَاع الْيُوم صَافِي دِيرِيكْت"),
        exampleTr: "lprogram ta3 lyoum safi direkt",
        exampleEn: "Today's plan is set / straight ahead.",
      },
      {
        label: "Gender follows natural/ending rules",
        pattern: "Feminine French nouns take ـَة (-a) and f. adjectives",
        exampleAr: "الْبْلَاصَة هَذِي تْرَانْكِيل بَزَّاف",
        examplePlain: p("الْبْلَاصَة هَذِي تْرَانْكِيل بَزَّاف"),
        exampleTr: "lblaSa hadi trankil bezzaf",
        exampleEn: "This spot is really chill/quiet.",
      },
      {
        label: "Algiers loanword vs Arabic core",
        pattern: "Learn the high-frequency city defaults",
        exampleAr: "الطُّومُوبِيل رَاهِي قُدَّام السُّوبَارْمَارْشِي",
        examplePlain: p("الطُّومُوبِيل رَاهِي قُدَّام السُّوبَارْمَارْشِي"),
        exampleTr: "TToumoubil rahi 9oudam ssoupermarchi",
        exampleEn: "The car is right in front of the supermarket.",
      },
      {
        label: "Negating borrowed adjectives",
        pattern: "مَاشِي + French adjective (never wrap with مَا...ش)",
        exampleAr: "مَاشِي نُورْمَال هَذَا الْبْرُوبْلَام",
        examplePlain: p("مَاشِي نُورْمَال هَذَا الْبْرُوبْلَام"),
        exampleTr: "machi normal hada lproblam",
        exampleEn: "This problem is unreal / not normal.",
      },
    ],
    pitfalls: [
      "Pronounce French loans with Maghrebi rhythm — e.g. French 'r' stays trilled Arabic ر in older integrated loans like بْرُوقْرَام / طْرَانْسْبُور.",
      "Don't guess English words instead of Algiers French ones — locals say بْلَاصَة (place), فَارْمَاسِي (pharmacy), لَابُوسْت (post office).",
      "Always negate borrowed adjectives with مَاشِي (مَاشِي تْرَانْكِيل), not مَا...ش.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "سَيَّارَة · مَحَلّ / مَكَان · مَا فِي مُشْكِلَة / مِش نُورْمَال",
      explanation:
        "Beirut mixes in some French/English (merci, bonjour, OK), whereas Algiers embeds French deep into the core daily lexicon (طُومُوبِيل, بْلَاصَة, كُوزِينَة, حَانُوت/بُولُونْجِي, دِيرِيكْت, صَافِي).",
    },
    sortOrder: 9,
  },
  {
    id: "algerian-g08",
    dialectId: "algerian",
    unitId: "algerian-u08",
    slug: "past-tense-hollow-negation",
    title: "Past Tense Core & Negated Past (مَا...ش)",
    summary:
      "The Algerian past tense marks the subject purely at the END of the verb (-ت for I/you, -و for they, -نا for we). Hollow verbs shrink in the 1st/2nd person — and مَا...ش wraps the whole verb tightly.",
    germanHook:
      "Ähnlich wie im Deutschen das Präteritum nur eine kurze Endung ändert — im Algerischen ist die 1. Person Singular ('ich') und 2. Person m. ('du') identisch (-ت)! Der Kontext (oder أَنَا/نْتَا) klärt es sofort.",
    englishHook:
      "Hollow roots lose their long middle vowel for I/you/we: رَاح → رُحْت (I went), قَال → قُلْت (I said), شَاف → شُفْت (I saw), كَان → كُنْت (I was). Defective verbs end in -īt: كْلَا → كْلِيت, خْدَا → خْدِيت, جَا → جِيت.",
    rules: [
      {
        label: "Regular past suffixes",
        pattern: "ـت (I/you m.) · ـتِي (you f.) · ـَ (he) · ـَت (she) · ـنَا (we) · ـتُو (you pl.) · ـُو (they)",
        exampleAr: "الْبَارَح هْدَرْت مْعَا خُويَا وَخْرَجْنَا لَالسُّونْتْر",
        examplePlain: p("الْبَارَح هْدَرْت مْعَا خُويَا وَخْرَجْنَا لَالسُّونْتْر"),
        exampleTr: "lbare7 hdert m3a khouya w khrejna l ssountr",
        exampleEn: "Yesterday I talked with my brother and we went out downtown.",
      },
      {
        label: "Hollow verb vowel shrink",
        pattern: "رَاح → رُحْت · قَال → قُلْت · شَاف → شُفْت · دَار → دَرْت · جَاب → جَبْت",
        exampleAr: "رُحْت لَلدَّار وَشُفْت كُلّ شِي",
        examplePlain: p("رُحْت لَلدَّار وَشُفْت كُلّ شِي"),
        exampleTr: "rou7t l ddar w chouft koul chi",
        exampleEn: "I went home and saw everything.",
      },
      {
        label: "Defective verbs (-a → -īt)",
        pattern: "جَا → جِيت · كْلَا → كْلِيت · خْدَا → خْدِيت · قْرَا → قْرِيت",
        exampleAr: "كْلِيت كُسْكْسِي وَخْدِيت أَتَاي",
        examplePlain: p("كْلِيت كُسْكْسِي وَخْدِيت أَتَاي"),
        exampleTr: "klit kousksi w khdit atay",
        exampleEn: "I ate couscous and had mint tea.",
      },
      {
        label: "Past negation circumfix",
        pattern: "مَا + past verb + ش",
        exampleAr: "مَا رُحْتْش الْبَارَح، مَا كَانْش عَنْدِي وَقْت",
        examplePlain: p("مَا رُحْتْش الْبَارَح، مَا كَانْش عَنْدِي وَقْت"),
        exampleTr: "ma rou7tch lbare7, ma kanch 3andi wa9t",
        exampleEn: "I didn't go yesterday; I didn't have time.",
        note: "Notice 3rd m.sg. adds the -ش directly: مَا جَاش (he didn't come), مَا قَالْش (he didn't say).",
      },
    ],
    pitfalls: [
      "Remember مَا...ش keeps the -ت right before -ش: مَا رُحْتْش (ma rou7tch), مَا كْلِيتْش (ma klitch).",
      "For 'I ate' say كْلِيت and for 'I took' say خْدِيت (Algiers drops the initial hamza of أكل/أخذ!).",
      "For 'I slept', Algiers uses رْقَدْت (from رْقَد) as the everyday #1 choice.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "عْمِلْت · حَكِيت · نِمْت · مَا رِحْت",
      explanation:
        "Shami uses عْمِلْت (did), حَكِيت (spoke), and نِمْت (slept), negating with plain مَا. Algiers Darja swaps in دَرْت, هْدَرْت, رْقَدْت, and always closes with -ش!",
    },
    sortOrder: 10,
  },
  {
    id: "algerian-g09",
    dialectId: "algerian",
    unitId: "algerian-u09",
    slug: "active-participles-moods",
    title: "Active Participles (فَاعَل): Living Verbs for Motion & Mind",
    summary:
      "In Algiers Darja, active participles (رَايَح, جَاي, قَاعَد, فَاهَم, عَارَف, حَابّ) often replace the present tense to describe current actions, immediate intentions, and mental states.",
    germanHook:
      "Denk an das deutsche Partizip I/II als lebendiges Prädikat ('ich bin unterwegs' = رَانِي رَايَح, 'ich bin sitzend / bleibend' = رَانِي قَاعَد). Es hat NUR 3 Formen (m., f., pl.) statt 8 Verbkonjugationen!",
    englishHook:
      "Participles are a cheat code: learn just 3 endings (m.sg. ـ / f.sg. ـَة / pl. ـِين) and pair them with رَانِي/رَاك or pronouns. Negate them with مَاشِي — NEVER مَا...ش!",
    rules: [
      {
        label: "Only 3 forms to learn",
        pattern: "m. رَايَح · f. رَايْحَة · pl. رَايْحِين",
        exampleAr: "وِين رَاك رَايَح؟ — رَانِي رَايَح لَلْخْدْمَة",
        examplePlain: p("وِين رَاك رَايَح؟ — رَانِي رَايَح لَلْخْدْمَة"),
        exampleTr: "win rak raye7? — rani raye7 l lkhedma",
        exampleEn: "Where are you headed? — I'm heading to work.",
      },
      {
        label: "Motion & position participles",
        pattern: "رَايَح (going) · جَاي (coming) · قَاعَد (sitting/staying) · خَارَج (going out)",
        exampleAr: "رَاهِي قَاعْدَة فِي الدَّار وَحْنَا جَايِّين",
        examplePlain: p("رَاهِي قَاعْدَة فِي الدَّار وَحْنَا جَايِّين"),
        exampleTr: "rahi 9a3da f ddar w 7na jayyin",
        exampleEn: "She's staying at home and we're on our way.",
      },
      {
        label: "Mental-state participles",
        pattern: "فَاهَم (understand) · عَارَف (know) · حَابّ (want) · شَايَف (think/see) · نَاسِي (forgot)",
        exampleAr: "رَانِي فَاهَم كُلّ شِي بَصَّح مَاشِي مْتَأَكَّد",
        examplePlain: p("رَانِي فَاهَم كُلّ شِي بَصَّح مَاشِي مْتَأَكَّد"),
        exampleTr: "rani fahem koul chi bassa7 machi mtakked",
        exampleEn: "I understand everything, but I'm not sure.",
      },
      {
        label: "Always negate participles with مَاشِي",
        pattern: "مَاشِي + participle",
        exampleAr: "مَاشِي رَايَح الْيُوم، رَانِي مْدِيكُوطِي",
        examplePlain: p("مَاشِي رَايَح الْيُوم، رَانِي مْدِيكُوطِي"),
        exampleTr: "machi raye7 lyoum, rani mdicouti",
        exampleEn: "I'm not going today, I'm fed up / bummed out.",
      },
    ],
    pitfalls: [
      "Don't say مَا رَايَحْش — participles are nominal forms, so always use مَاشِي رَايَح / مَاشِي فَاهَم.",
      "Use حَابّ (m.) / حَابَّة (f.) in Algiers for 'wanting' (avoid Moroccan-only participles).",
      "Notice رَانِي قَاعَد + verb can also mean 'I'm busy doing / keeping on doing X'!",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "رَايِح / قَاعِد / فَاهِم / مِش رَايِح",
      explanation:
        "Great news — this grammar pattern transfers 95% cleanly between Shami and Algerian! Just swap the negator (مِش→مَاشِي) and the copula (no رَانِي in Shami).",
    },
    sortOrder: 11,
  },
  {
    id: "algerian-g10",
    dialectId: "algerian",
    unitId: "algerian-u10",
    slug: "future-rah-ghadi-plans",
    title: "Future with رَاح / غَادِي, Plans & Algiers Weather",
    summary:
      "Algiers forms the future effortlessly by placing رَاح or غَادِي right before any present-tense verb. To negate the future, use مَا رَاحْش or مَاشِي غَادِي.",
    germanHook:
      "Wie englisches 'going to' (oder deutsches 'ich werde gleich...'): رَاح bleibt unveränderlich vor jedem Verb (رَاح نَرُوح, رَاح نْشُوفُو). غَادِي kann zusätzlich nach Geschlecht/Zahl gebeugt werden (غَادِي/غَادْيَة/غَادْيِين).",
    englishHook:
      "Keep رَاح invariable before any present verb: رَاح نْدِير (I'm gonna do), رَاح تْجِي (she's gonna come), رَاح نَتْلَاقَاو (we're gonna meet). In Algiers, add إِنْ شَاءَ اللَّه naturally to almost every future plan!",
    rules: [
      {
        label: "Invariable رَاح future",
        pattern: "رَاح + present-tense verb",
        exampleAr: "الْوِيكَاند رَاح نَرُوحُو لَلْبْحَر إِنْ شَاءَ اللَّه",
        examplePlain: p("الْوِيكَاند رَاح نَرُوحُو لَلْبْحَر إِنْ شَاءَ اللَّه"),
        exampleTr: "lweekend ra7 nrou7ou l lb7ar nchallah",
        exampleEn: "This weekend we're going to go to the beach, God willing.",
      },
      {
        label: "Alternative غَادِي future",
        pattern: "غَادِي (m.) / غَادْيَة (f.) / غَادْيِين (pl.) + present verb",
        exampleAr: "غُدْوَا غَادِي يْكُون الْحَال سْخُون بَزَّاف",
        examplePlain: p("غُدْوَا غَادِي يْكُون الْحَال سْخُون بَزَّاف"),
        exampleTr: "ghoudwa ghadi ykoun l7al skhoun bezzaf",
        exampleEn: "Tomorrow the weather is going to be very hot.",
      },
      {
        label: "Negating the future",
        pattern: "مَا رَاحْش + verb  OR  مَاشِي غَادِي + verb",
        exampleAr: "مَا رَاحْش نَقْدَر نْجِي، حْبَسْت فِي السِّيرْكُولَاسْيُون",
        examplePlain: p("مَا رَاحْش نَقْدَر نْجِي، حْبَسْت فِي السِّيرْكُولَاسْيُون"),
        exampleTr: "ma ra7ch ne9der nji, 7best f ssirkoulasyoun",
        exampleEn: "I'm not going to be able to come — I got stuck in traffic.",
      },
      {
        label: "Weather uses الْحَال",
        pattern: "الْحَال + adj / كَايْن + noun (rain/wind/sun)",
        exampleAr: "الْيُوم الْحَال سْخُون بَصَّح كَايْن الرِّيح",
        examplePlain: p("الْيُوم الْحَال سْخُون بَصَّح كَايْن الرِّيح"),
        exampleTr: "lyoum l7al skhoun bassa7 kayen rri7",
        exampleEn: "Today it's hot, but there's wind.",
      },
    ],
    pitfalls: [
      "Never use textbook future prefixes or formal particles in spoken Algiers plans.",
      "Weather 'it' is الْحَال (the condition), e.g., الْحَال بَارَد — never say هُوَ بَارَد for weather.",
      "When declining or postponing politely, cushion it with خَلِّي نْشُوفُو or الْمَرَّة الْجَايَّة إِنْ شَاءَ اللَّه.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "رَح رُوح · الطَّقْس شُوب · مَا رَح إِجِي",
      explanation:
        "Shami رَح matches Algerian رَاح almost identically (watch the verb prefix: Shami رَح رُوح vs Algiers رَاح نَرُوح!). Weather differs sharply: Shami الطَّقْس/شُوب vs Algiers الْحَال/سْخُون.",
    },
    sortOrder: 12,
  },
  {
    id: "algerian-g11",
    dialectId: "algerian",
    unitId: "algerian-u11",
    slug: "connectors-discourse-glue",
    title: "Connectors, Quantifiers & Algiers Discourse Glue",
    summary:
      "Sounding fluent isn't about rare nouns — it's about connecting ideas with بَصَّح (but), خَاطَر (because), مَلَا (so), بَاش (so that), and Algiers rhythm words like زَعْمَا and بَالَاك.",
    germanHook:
      "Wie deutsche Modalpartikeln und Brückenwörter ('aber, weil, also, vielleicht, halt, naja')! Mit بَصَّح, خَاطَر, مَلَا und بَالَاك klingen deine Sätze sofort flüssig statt abgehackt.",
    englishHook:
      "Master two critical verb triggers: بَاش (in order to) and قْبَل مَا (before) always take a present-tense verb right after them (بَاش نَفْهَم = so that I understand).",
    rules: [
      {
        label: "The Big Four connectors",
        pattern: "بَصَّح (but) · خَاطَر (because) · مَلَا (so/then) · وَلَّا (or)",
        exampleAr: "حَبِّيت نْجِي بَصَّح مَا قْدَرْتْش خَاطَر كُنْت مَرِيض، مَلَا غُدْوَا نْشَاءَ اللَّه",
        examplePlain: p("حَبِّيت نْجِي بَصَّح مَا قْدَرْتْش خَاطَر كُنْت مَرِيض، مَلَا غُدْوَا نْشَاءَ اللَّه"),
        exampleTr: "7abbit nji bassa7 ma 9dertch khater kount mriD, mala ghoudwa nchallah",
        exampleEn: "I wanted to come but I couldn't because I was sick, so tomorrow God willing.",
      },
      {
        label: "Purpose & time clauses",
        pattern: "بَاش / قْبَل مَا + present verb",
        exampleAr: "نَخْرُج بْكَرِي بَاش مَا نَتْعَطَّلْش",
        examplePlain: p("نَخْرُج بْكَرِي بَاش مَا نَتْعَطَّلْش"),
        exampleTr: "nakhrouj bekri bach ma net3aTTelch",
        exampleEn: "I leave early so I don't get delayed.",
        note: "Notice مَا...ش wraps the verb right inside the بَاش clause!",
      },
      {
        label: "All-purpose quantifiers",
        pattern: "بَزَّاف (a lot) · شْوِيَّة (a bit) · قَاع (all/completely) · غِير (just/only)",
        exampleAr: "قَاع النَّاس عَجْبَتْهُم الْفِكْرَة بَصَّح غِير أَنَا كُنْت مْعَطَّل",
        examplePlain: p("قَاع النَّاس عَجْبَتْهُم الْفِكْرَة بَصَّح غِير أَنَا كُنْت مْعَطَّل"),
        exampleTr: "ga3 nnas 3ejbethoum lfikra bassa7 ghir ana kount m3aTTel",
        exampleEn: "Everyone liked the idea, it was just me who was late.",
      },
      {
        label: "Hedges & discourse flow",
        pattern: "بَالَاك (maybe/watch out) · زَعْمَا (like/supposedly) · بِالْخَف (fast) · الْحَاصُول (anyway)",
        exampleAr: "بَالَاك نَجِي بِالْخَف، الْحَاصُول نْعَيَّطْلَك",
        examplePlain: p("بَالَاك نَجِي بِالْخَف، الْحَاصُول نْعَيَّطْلَك"),
        exampleTr: "balak nji belkhaf, l7aSoul n3ayyeTlek",
        exampleEn: "Maybe I'll come quickly — anyway, I'll call you.",
      },
    ],
    pitfalls: [
      "بَالَاك has two super common meanings: 'maybe/perhaps' AND 'watch out / be careful!' — tone decides.",
      "Use بَزَّاف in Algiers (يَاسَر is widely understood from other Algerian regions, especially east/south).",
      "Always pair بَصَّح and خَاطَر directly without formal connectors.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "بَس · لَأَنّو / عَشَان · لَكَان · كْتِير · بَس/شْوَي",
      explanation:
        "Connector pairs are a dead giveaway of your dialect: بَس→بَصَّح, لَأَنّو→خَاطَر, لَكَان→مَلَا, عَشَان→بَاش, كْتِير→بَزَّاف.",
    },
    sortOrder: 13,
  },
  {
    id: "algerian-g12",
    dialectId: "algerian",
    unitId: "algerian-u12",
    slug: "whatsapp-plain-health-etiquette",
    title: "Unvoweled WhatsApp Darja, Health & Cultural Etiquette",
    summary:
      "Real Algerian texts drop all harakat (and often mix Arabic script with Arabizi numbers like 3, 7, 9). Learn to read consonant skeletons effortlessly alongside health phrases and social blessings.",
    germanHook:
      "Wie beim Schnelllesen ohne Vokale im Deutschen ('wrsch.', 'vgl.'): Sobald du die Konsonantenwurzeln (س-م-ح, ع-ي-ط, ش-و-ف) kennst, liest dein Gehirn unvokalisierte WhatsApp-Nachrichten ganz automatisch — inklusive Arabizi-Zahlen (3=ع, 7=ح, 9=ق/g).",
    englishHook:
      "In real Algiers texting, عَيَّطْلِي means 'call me' (NOT 'cry'!), يْضُرْنِي means 'hurts me', and Arabizi `ch/ou/9/7/3/5` maps one-to-one onto Arabic letters.",
    rules: [
      {
        label: "Reading unvoweled Darja skeletons",
        pattern: "Spot prefix نـ/تـ/يـ + root + suffix ـو/ـي/ـش",
        exampleAr: "كي تكمل عيطلي ما تنساش",
        examplePlain: p("كي تكمل عيطلي ما تنساش"),
        exampleTr: "ki tkemmel 3ayyeTli ma tensach",
        exampleEn: "When you finish, call me — don't forget.",
        note: "Notice how recognizable كي/تكمل/عيطلي/ما تنساش become once harakat fade away.",
      },
      {
        label: "Pain & symptoms with يْضُرْنِي",
        pattern: "[body part] + يْضُرْنِي (m.) / تْضُرْنِي (f.)",
        exampleAr: "رَاسِي يْضُرْنِي وَكْرْشِي تْضُرْنِي، رَانِي مَرِيض",
        examplePlain: p("رَاسِي يْضُرْنِي وَكْرْشِي تْضُرْنِي، رَانِي مَرِيض"),
        exampleTr: "rasi yDorni w kerchi tDorni, rani mriD",
        exampleEn: "My head hurts and my stomach hurts, I'm sick.",
      },
      {
        label: "Algiers texting verbs",
        pattern: "رَاسْلْنِي (text me) · عَيَّطْلِي (call me) · صُونِيتْلَك (I rang you)",
        exampleAr: "صُونِيتْلَك وَبَعَثْتْلَك مِيسَاج بَصَّح لَا كُونِيكْسْيُون طَايْحَة",
        examplePlain: p("صُونِيتْلَك وَبَعَثْتْلَك مِيسَاج بَصَّح لَا كُونِيكْسْيُون طَايْحَة"),
        exampleTr: "Sounitlek w b3athtlek misaj bassa7 la kouniksyoun Tay7a",
        exampleEn: "I rang you and sent you a message, but the connection is down.",
      },
      {
        label: "High-value social blessings",
        pattern: "رَبِّي يْشَافِيك (get well) · طَرِيق السَّلَامَة (safe trip) · سَلِّم عْلَى الدَّار (say hi to family)",
        exampleAr: "رَبِّي يْشَافِيك خُويَا، طَرِيق السَّلَامَة وَسَلِّم عْلَى الدَّار",
        examplePlain: p("رَبِّي يْشَافِيك خُويَا، طَرِيق السَّلَامَة وَسَلِّم عْلَى الدَّار"),
        exampleTr: "rabbi ychafik khouya, Tri9 ssalama w sellem 3la ddar",
        exampleEn: "May God heal you, brother — safe travels and say hi to the family.",
      },
    ],
    pitfalls: [
      "False friend! In Algiers, عَيَّط means 'to call (someone)' (on phone or shout over), NOT only 'to cry' like in Egyptian/some eastern contexts.",
      "Body-part agreement: كَرْش (stomach) is feminine (كْرْشِي تْضُرْنِي), while رَاس (head) is masculine (رَاسِي يْضُرْنِي).",
      "In Arabizi texts from Algerians, `5` or `kh` = خ, `8` or `gh` = غ, `9` = ق (and `g` for hard /g/), `ch` = ش, `ou` = و.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "رِنِّلِّي · رَاسِي عَم يْوَجِّعْنِي · سَلَامْتَك",
      explanation:
        "Shami says رِنِّلِّي / اتَّصِل فِينِي (call me) and يْوَجِّعْنِي (hurts me), whereas Algiers prefers عَيَّطْلِي / صُونِيلِي and يْضُرْنِي — and answers illness with رَبِّي يْشَافِيك!",
    },
    sortOrder: 14,
  },
];

export const ALGERIAN_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  ...CORE_ALGERIAN_GRAMMAR_NOTES,
  ...ALGERIAN_EXTRA_GRAMMAR_NOTES,
  ...ALGERIAN_A2_BAND1_GRAMMAR_NOTES,
  ...ALGERIAN_A2_BAND2_GRAMMAR_NOTES,
].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

type SkillTuple = [
  unitNum: number,
  skillNum: number,
  slug: string,
  title: string,
  description: string,
  skillType: string,
  stageCount: number,
  targetLexemeCount: number,
];

const SKILL_TUPLES: SkillTuple[] = [
  // Unit 1
  [1, 1, "greetings-labas", "Greetings & Labas", "Open any Algiers interaction warmly from morning to night.", "core", 4, 10],
  [1, 2, "pronouns-whos-who", "Pronouns & Who's Who", "Master all 8 Algerian subject pronouns and introductions.", "grammar", 4, 10],
  [1, 3, "politeness-repair", "Politeness & Repair", "Say sorry, thank you, slow down, and ask for repeats.", "core", 4, 10],
  [1, 4, "first-meeting-flow", "First Meeting Flow", "Handle small talk, origins, and language basics effortlessly.", "conversation", 5, 10],
  // Unit 2
  [2, 1, "rani-copula", "The رَانِي Copula", "Anchor present states and locations with رَانِي through رَاهُم.", "grammar", 4, 10],
  [2, 2, "have-exists", "Have & Exists (عَنْد- / كَايْن)", "Express possession, availability, and necessity (لَازَم).", "grammar", 4, 10],
  [2, 3, "wants-likes", "Wants & Likes (نَحَبّ / حَبِّيت)", "State desires, needs, and preferences without Fusha.", "core", 4, 10],
  [2, 4, "negation-ma-sh", "Negation مَا...ش & مَاشِي", "Close the circumfix, say 'nothing', and negate non-verbs.", "grammar", 5, 10],
  // Unit 3
  [3, 1, "action-verbs-n", "Action Verbs with ن-", "Unlock the Maghrebi 1st-person ن- prefix on top daily verbs.", "grammar", 4, 10],
  [3, 2, "talk-study-work-rest", "Talk, Study, Work & Rest", "Expand into speaking, understanding, working, and sleeping.", "core", 4, 10],
  [3, 3, "plural-n-ou-rhythm", "Plural ن-...-و Rhythm", "Switch effortlessly from 'I' to 'we' in real-time plans.", "grammar", 4, 10],
  [3, 4, "daily-time-words", "Daily Time Words", "Place actions today, tomorrow, yesterday, early, or late.", "core", 5, 10],
  // Unit 4
  [4, 1, "seven-question-words", "The 7 Algiers Question Words", "Drill وَاش, وِين, كِيفَاش, عْلَاش, شْكُون, وَقْتَاش, شْحَال.", "grammar", 4, 10],
  [4, 2, "directions-street-cues", "Directions & Street Cues", "Ask for and give crisp left, right, straight, and stop cues.", "core", 4, 10],
  [4, 3, "taxi-yassir-tram", "Taxi, Yassir, Bus & Tram", "Ride around Algiers and handle stations and traffic.", "core", 4, 10],
  [4, 4, "price-street-survival", "Price & Street Survival", "Bargain politely, ask for change, and find your way.", "conversation", 5, 10],
  // Unit 5
  [5, 1, "algiers-cafe-culture", "Algiers Café Culture", "Order black coffee, nouss-nouss, mint tea, and water.", "core", 4, 10],
  [5, 2, "food-bakery-snacks", "Food, Bakery & Snacks", "Talk about couscous, chorba, bourek, garantita, and staples.", "core", 4, 10],
  [5, 3, "bodily-states-appetite", "Bodily States & Appetite", "Say you're hungry, thirsty, tired, full, or love the spice.", "grammar", 4, 10],
  [5, 4, "ordering-hosting-blessings", "Ordering & Hosting Blessings", "Master ordering imperatives and the صَحَّا politeness loop.", "conversation", 5, 10],
  // Unit 6
  [6, 1, "possession-taa", "Possession with تَاع", "Attach all 7 possessive suffixes to تَاع naturally.", "grammar", 4, 10],
  [6, 2, "family-household", "Family & Household", "Talk about parents, siblings, relatives, and spouses.", "core", 4, 10],
  [6, 3, "friends-algiers-people", "Friends & Algiers People", "Describe friends, neighbors, guys, girls, and good people.", "core", 4, 10],
  [6, 4, "adjectives-agreement", "Adjectives & Agreement", "Match feminine -ة and plural forms on core adjectives.", "grammar", 5, 10],
  // Unit 7
  [7, 1, "home-rooms", "At Home & Rooms", "Name rooms, doors, windows, phone, and Wi-Fi at home.", "core", 4, 10],
  [7, 2, "french-loans-speech", "French Loans in Algiers", "Blend طُومُوبِيل, بْلَاصَة, بْرُوقْرَام, and صَافِي like a local.", "core", 4, 10],
  [7, 3, "work-study-hustle", "Work, Study & Hustle", "Talk about office, company, uni, network, and laptop.", "core", 4, 10],
  [7, 4, "errands-neighborhood", "Errands & Neighborhood", "Hit the hanout, bakery, market, post office, and houma.", "conversation", 5, 10],
  // Unit 8
  [8, 1, "past-regular-core", "Past Tense Regular Core", "Narrate everyday completed actions in the 1st person.", "grammar", 4, 10],
  [8, 2, "hollow-defective-past", "Hollow & Defective Past", "Drill كُنْت, رُحْت, جِيت, قُلْت, شُفْت, خْدِيت, كْلِيت.", "grammar", 4, 10],
  [8, 3, "negated-past-ma-sh", "Negated Past مَا...ش", "Say what you didn't do cleanly without dropping -ش.", "grammar", 4, 10],
  [8, 4, "telling-what-happened", "Telling What Happened", "Recap nights out, hanging out, laughing, and coming home.", "conversation", 5, 10],
  // Unit 9
  [9, 1, "motion-state-participles", "Motion & State Participles", "Use رَايَح, جَاي, قَاعَد, خَارَج, and دَاخَل live.", "grammar", 4, 10],
  [9, 2, "mental-participles", "Mental Participles", "Express knowing, understanding, wanting, and forgetting.", "grammar", 4, 10],
  [9, 3, "feelings-energy", "Feelings & Energy", "Talk about happiness, anger, shyness, sickness, and moods.", "core", 4, 10],
  [9, 4, "complaints-real-reactions", "Complaints & Real Reactions", "React authentically with Algiers humor and calmers.", "conversation", 5, 10],
  // Unit 10
  [10, 1, "future-rah-ghadi", "Future with رَاح / غَادِي", "State upcoming plans positively and negatively.", "grammar", 4, 10],
  [10, 2, "weather-seasons", "Weather & Seasons", "Talk heat, cold, rain, wind, summer, and the sea.", "core", 4, 10],
  [10, 3, "making-confirming-plans", "Making & Confirming Plans", "Coordinate dinners, trips, free time, and availability.", "conversation", 4, 10],
  [10, 4, "postponing-excuses", "Postponing & Excuses", "Blame traffic, run late politely, and reschedule warmly.", "conversation", 5, 10],
  // Unit 11
  [11, 1, "core-logical-connectors", "Core Logical Connectors", "Link clauses with بَصَّح, خَاطَر, مَلَا, وَلَّا, بَاش.", "grammar", 4, 10],
  [11, 2, "quantifiers-degree", "Quantifiers & Degree", "Calibrate amount with بَزَّاف, شْوِيَّة, قَاع, غِير.", "core", 4, 10],
  [11, 3, "algiers-filler-flow", "Algiers Filler & Flow", "Buy thinking time with بَالَاك, زَعْمَا, بِالْخَف, الْحَاصُول.", "conversation", 4, 10],
  [11, 4, "opinions-comparisons", "Opinions & Comparisons", "Agree, disagree, compare better/more/less naturally.", "conversation", 5, 10],
  // Unit 12
  [12, 1, "whatsapp-texting-shorthand", "WhatsApp & Texting", "Handle unvoweled texts, calls, weak Wi-Fi, and battery.", "reading", 4, 10],
  [12, 2, "health-pharmacy-doctor", "Health, Pharmacy & Doctor", "Explain pain, fever, dizziness, and get medicine.", "core", 4, 10],
  [12, 3, "social-politeness-culture", "Social Politeness & Culture", "Deliver heartfelt wishes for holidays, travel, and family.", "conversation", 4, 10],
  [12, 4, "spontaneous-algiers-capstone", "Algiers Capstone", "Combine everything into natural, unscripted Algiers flow.", "conversation", 5, 10],
];

const CORE_SKILL_ORDER_BY_UNIT: Record<number, number> = {
  1: 6,
  2: 10,
  3: 14,
  4: 23,
  5: 27,
  6: 31,
  7: 40,
  8: 44,
  9: 48,
  10: 52,
  11: 56,
  12: 60,
};

const CORE_ALGERIAN_SKILLS: SkillInsert[] = SKILL_TUPLES.map(
  ([unitNum, skillNum, slug, title, description, skillType, _stageCount, targetLexemeCount]) => {
    const uPad = String(unitNum).padStart(2, "0");
    return {
      id: `algerian-u${uPad}-s${skillNum}`,
      unitId: `algerian-u${uPad}`,
      dialectId: "algerian",
      slug,
      title,
      description,
      skillType,
      stageCount: 5,
      targetLexemeCount,
      grammarNoteId: `algerian-g${uPad}`,
      sortOrder: (CORE_SKILL_ORDER_BY_UNIT[unitNum] ?? 1) + (skillNum - 1),
    };
  }
);

export const ALGERIAN_SKILLS: SkillInsert[] = [
  ...CORE_ALGERIAN_SKILLS,
  ...ALGERIAN_EXTRA_SKILLS,
  ...ALGERIAN_A2_BAND1_SKILLS,
  ...ALGERIAN_A2_BAND2_SKILLS,
].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
