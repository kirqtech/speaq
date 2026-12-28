import type { grammarNotes, skills, units } from "@/db/schema";
import { stripArabicDiacritics } from "../../lib/arabic/translit";

type UnitInsert = typeof units.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;

const p = (ar: string) => stripArabicDiacritics(ar);

export const ALGERIAN_EXTRA_UNITS: UnitInsert[] = [
  {
    id: "algerian-u00",
    dialectId: "algerian",
    unitNumber: 0,
    slug: "sounds-arabizi-first-words",
    title: "Sounds, Arabizi & First Words",
    subtitle: "Throat letters, Arabizi digits, el- & Algiers glue",
    cefrBand: "A0",
    goalSummary:
      "Hear and read core Algerian Darja sounds, decode Arabizi digits (3, 7, 9, 5), master the article el-, and pick up essential prepositions plus Algiers politeness from day one.",
    icon: "volume-2",
    isCheckpoint: false,
    sortOrder: 0,
  },
  {
    id: "algerian-u13",
    dialectId: "algerian",
    unitNumber: 4,
    slug: "numbers-prices-clock-time",
    title: "Numbers, Prices & Clock Time",
    subtitle: "Counting, centimes, telling time & street prices",
    cefrBand: "A1.1",
    goalSummary:
      "Count effortlessly, decode Algerian dinars vs centimes, tell clock time with رُبْع and نُصّ, and handle everyday market quantities and prices.",
    icon: "hash",
    isCheckpoint: false,
    sortOrder: 4,
  },
  {
    id: "algerian-u14",
    dialectId: "algerian",
    unitNumber: 8,
    slug: "days-months-colors-clothes",
    title: "Days, Months, Colors & Clothes",
    subtitle: "Calendar rhythm, colors, sizes & descriptions",
    cefrBand: "A1.2",
    goalSummary:
      "Plan your week with Algiers days and calendar words, describe outfits with core colors and sizes, and talk about everyday objects naturally.",
    icon: "palette",
    isCheckpoint: false,
    sortOrder: 8,
  },
  {
    id: "algerian-u15",
    dialectId: "algerian",
    unitNumber: 15,
    slug: "work-study-travel-emergencies",
    title: "Work, Study, Countries, Travel & Emergencies",
    subtitle: "Languages, careers, airport basics, body & urgent help",
    cefrBand: "A1+",
    goalSummary:
      "Talk about nationalities, languages, jobs, and exams; clear airport customs and hotel check-in; name core body parts; and ask for urgent help in emergencies.",
    icon: "plane",
    isCheckpoint: true,
    sortOrder: 15,
  },
];

export const ALGERIAN_EXTRA_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "algerian-g00",
    dialectId: "algerian",
    unitId: "algerian-u00",
    slug: "sounds-arabizi-article-glue",
    title: "Darja Sounds, Arabizi Digits & The Article el-",
    summary:
      "You don't need alphabet tracing to speak Algiers Darja (and an optional Script Bootcamp is available if you want letter basics). Focus on 5 non-English sounds (mapped cleanly to Arabizi digits), snappy consonant clusters, sun-letter assimilation on el-, and core glue prepositions.",
    germanHook:
      "خ (5/kh) klingt genau wie das ch in 'Bach' — schon bekannt! Und دْزَايَر oder كْتَاب schlucken unbetonte Kurzvokale weg, fast wie lockeres 'guten' → 'gtn' im schnellen Deutsch.",
    englishHook:
      "Memorize the Algiers Arabizi map once: 3 = ع (tight throat), 7 = ح (breathy h), 9 = ق (deep q or Algiers g), 5/kh = خ (Bach ch), gh = غ (French r), ch = ش (sh), ou = و (oo). Capital S/D/T/Z mark heavy emphatic sounds.",
    rules: [
      {
        label: "Arabizi digits in real texts",
        pattern: "7 = ح · 3 = ع · 9 = ق (/q/ or /g/) · 5/kh = خ · gh = غ · ch = ش",
        exampleAr: "حَاجَة · عَسَل · قَلْب · خَال · غَلْطَة · شَعْر",
        examplePlain: p("حَاجَة · عَسَل · قَلْب · خَال · غَلْطَة · شَعْر"),
        exampleTr: "7aja · 3sel · 9elb · khal · ghalTa · ch3ar",
        exampleEn: "thing · honey · heart · uncle · mistake · hair",
      },
      {
        label: "Short-vowel drop (Maghrebi rhythm)",
        pattern: "Classical CiCāC → Darja CCāC (snappy consonant clusters)",
        exampleAr: "كْتَاب جْدِيد فِي طْرِيق الدَّار",
        examplePlain: p("كْتَاب جْدِيد فِي طْرِيق الدَّار"),
        exampleTr: "ktab jdid f Tri9 ddar",
        exampleEn: "A new book on the road home.",
        note: "Darja compresses unstressed short vowels into quick clusters — lean into the long vowel beat.",
      },
      {
        label: "Article el- & sun-letter doubling (14 letters)",
        pattern: "ال + sun letter (ت ث د ذ ر ز س ش ص ض ط ظ ل ن) → doubles the consonant",
        exampleAr: "النَّاس وَالصُّبْح وَالطَّاكْسِي · الْوَقْت",
        examplePlain: p("النَّاس وَالصُّبْح وَالطَّاكْسِي · الْوَقْت"),
        exampleTr: "nnas w SSoub7 w TTaksi · lwa9t",
        exampleEn: "The people, the morning, and the taxi · the time.",
        note: "Moon letters like و keep a crisp l- sound (lwa9t), while all 14 sun letters double right into nnas, SSoub7, TTaksi. In spoken Algiers Darja, ث and ذ usually merge into ت (/t/) and د (/d/).",
      },
      {
        label: "Core prepositions & Algiers glue",
        pattern: "مَعَ (with) · مِن (from) · فِي (in) · عْلَى (on/about) · بَيْن (between) · شِي (thing/some-)",
        exampleAr: "كُلّ شِي مَعَ النَّاس فِي الْوَقْت",
        examplePlain: p("كُلّ شِي مَعَ النَّاس فِي الْوَقْت"),
        exampleTr: "koul chi m3a nnas f lwa9t",
        exampleEn: "Everything with the people on time.",
      },
    ],
    pitfalls: [
      "Don't confuse خ (5/kh, raspy 'Bach' sound) with ح (7, crisp breathy throat h).",
      "In classic Algiers speech, يْعَيِّشَك ('may you live' = please/thank you) is warmer and more local than عَافَاك (widely used by youth and western Algeria).",
      "Algiers writes `ch` (French influence) instead of `sh` for ش, `ou` instead of `u` for و, and borrows `p` / `v` (often written پ/ب and ڤ/ف) in French loanwords alongside `g`.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "بْصَحَّا? → صَحْتِين · شِي → إِشِي · عْلَى → عَلَى",
      explanation:
        "Shami uses `sh`, `2` (for glottalized ق), and words like إِشِي ('something'). Algiers uses `ch`, `9` (/q/ or /g/), `ou`, and crisp consonant clusters like كْتَاب and طْرِيق.",
    },
    sortOrder: 0,
  },
  {
    id: "algerian-g13",
    dialectId: "algerian",
    unitId: "algerian-u13",
    slug: "numbers-centimes-time-prices",
    title: "Numbers, Algerian Centimes & Telling Clock Time",
    summary:
      "Algiers simplifies 'two' to زُوج (never stiff dual forms), talks money in centimes (add two zeros to dinars!), and tells time effortlessly with وَ (past) and غِير (to).",
    germanHook:
      "Merke dir beim Geld den wichtigsten Algerien-Trick: Preise auf der Straße klingen oft riesig, weil Locals in 'Centimes' rechnen — 100 Centimes = 1 Dinar! 'Un million' heißt also 10.000 Dinar (ca. 40–70 €).",
    englishHook:
      "For prices, ask بْشْحَال؟ ('for how much?'). For clock time, ask شْحَال السَّاعَة؟ and attach وَنُصّ (half past), وَرُبْع (quarter past), or غِير رُبْع (quarter to).",
    rules: [
      {
        label: "Core counting 0–10",
        pattern: "صِفْر · وَاحَد · زُوج · تْلَاتَة · رَبْعَة · خَمْسَة · سِتَّة · سَبْعَة · تْمَنِيَّة · تَسْعَة · عَشْرَة",
        exampleAr: "أَعْطِينِي زُوج كِيلُو بَصَل وَتْلَاتَة خُبْزَات",
        examplePlain: p("أَعْطِينِي زُوج كِيلُو بَصَل وَتْلَاتَة خُبْزَات"),
        exampleTr: "a3Tini zouj kilou bSal w tlata khoubzat",
        exampleEn: "Give me two kilos of onions and three loaves of bread.",
        note: "Always use زُوج for 'two' (never formal duals like اثْنَان).",
      },
      {
        label: "Dinars vs Centimes mental math",
        pattern: "1 Dinar (دِينَار) = 100 Centimes (سَنْتِيم) · 100,000 centimes = 1,000 DA",
        exampleAr: "هَذِي بْمِيَّة أَلْف سَنْتِيم، يَعْنِي أَلْف دِينَار",
        examplePlain: p("هَذِي بْمِيَّة أَلْف سَنْتِيم، يَعْنِي أَلْف دِينَار"),
        exampleTr: "hadi b myat alf santim, ya3ni alf dinar",
        exampleEn: "This is 100,000 centimes — meaning 1,000 dinars.",
        note: "In street bargaining, أَلْف (alf) = 10 DA, عَشْرَة آلَاف = 100 DA, مِيَّة أَلْف = 1,000 DA, مَلْيُون = 10,000 DA!",
      },
      {
        label: "Telling clock time",
        pattern: "number + وَنُصّ (:30) / وَرُبْع (:15) / غِير رُبْع (:45)",
        exampleAr: "شْحَال السَّاعَة دُرْك؟ — تْلَاتَة غِير رُبْع",
        examplePlain: p("شْحَال السَّاعَة دُرْك؟ — تْلَاتَة غِير رُبْع"),
        exampleTr: "ch7al ssa3a dourk? — tlata ghir rbou3",
        exampleEn: "What time is it right now? — Quarter to three (2:45).",
      },
      {
        label: "Prices & quantities",
        pattern: "بْشْحَال + item · كِيلُو / لِيتْر / بَاكِي / سَاشِي",
        exampleAr: "بْشْحَال الْكِيلُو؟ هَذَا غَالِي شْوِيَّة",
        examplePlain: p("بْشْحَال الْكِيلُو؟ هَذَا غَالِي شْوِيَّة"),
        exampleTr: "bch7al lkilou? hada ghali chwiya",
        exampleEn: "How much per kilo? That's a bit expensive.",
      },
    ],
    pitfalls: [
      "Don't panic when a taxi or shop quotes 'خَمْسِين أَلْف' — that's 500 dinars (centimes!), NOT 50,000 dinars.",
      "Always say زُوج (zouj) for 'two', and remember غِير (ghir) before رُبْع means 'minus / to the hour'.",
      "For exact amounts without asking 'how much?', بْشْحَال asks the price while شْحَال asks price OR quantity.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "تْنِين · أَدِّيش السَّاعَة · إِلَّا رُبْع · بِأَدِّيش",
      explanation:
        "Shami says تْنِين (two), إِلَّا رُبْع (quarter to), and بِأَدِّيش (how much). Algiers locks in زُوج, غِير رُبْع, and بْشْحَال — plus the uniquely Algerian centimes pricing system!",
    },
    sortOrder: 4,
  },
  {
    id: "algerian-g14",
    dialectId: "algerian",
    unitId: "algerian-u14",
    slug: "days-colors-clothes-agreement",
    title: "Days of the Week, Colors & Describing Things",
    summary:
      "Algerian weekday names fuse the article directly (لْحَدّ, لْتْنِين, لْتْلَات, لَرْبْعَا, لْخْمِيس). Core colors drop the initial hamza in fast Algiers speech and take -a / -in endings for feminine and plural.",
    germanHook:
      "Die Wochentage starten mit 'Sonntag = der Erste (لْحَدّ)' und kleben den Artikel direkt vorne dran. Bei Kleidung funktioniert die Reihenfolge wie im Französischen: Erst das Teil, dann die Farbe (صَنْدَالَة حَمْرَا).",
    englishHook:
      "Algiers weekdays: l7add (Sun), ltnin (Mon), ltlat (Tue), larb3a (Wed), lkhmis (Thu), ljem3a (Fri), ssebt (Sat). Weekend in Algeria is Friday & Saturday!",
    rules: [
      {
        label: "The Algerian week (weekend = Fri–Sat)",
        pattern: "لْحَدّ · لْتْنِين · لْتْلَات · لَرْبْعَا · لْخْمِيس · لْجُمْعَة · السَّبْت",
        exampleAr: "نَخْدَم مِن لْحَدّ حَتَّى لْخْمِيس، وَلْجُمْعَة نَرْتَاح",
        examplePlain: p("نَخْدَم مِن لْحَدّ حَتَّى لْخْمِيس، وَلْجُمْعَة نَرْتَاح"),
        exampleTr: "nakhdem men l7add 7atta lkhmis, w ljem3a nerta7",
        exampleEn: "I work from Sunday until Thursday, and Friday I rest.",
      },
      {
        label: "Core colors (fast spoken drop of أ-)",
        pattern: "m. أَبْيَض / كْحَل / حْمَر / خْضَر / زْرَق / أَصْفَر  →  f. بَيْضَا / كَحْلَا / حَمْرَا / خَضْرَا / زَرْقَا / صَفْرَا",
        exampleAr: "عَنْدَك صْبَابَط كُحْل وَلَّا بُويْض فِي هَذَا الْقْيَاس؟",
        examplePlain: p("عَنْدَك صْبَابَط كُحْل وَلَّا بُويْض فِي هَذَا الْقْيَاس؟"),
        exampleTr: "3andek SbabaT kou7l wella bouyD f hada l9yas?",
        exampleEn: "Do you have black or white shoes in this size?",
        note: "In fast speech people say byaD (white) and Sfar (yellow); we write أَبْيَض / أَصْفَر here to tell them apart from بَيْض (eggs) and صِفْر (zero).",
      },
      {
        label: "Shopping for sizes & clothes",
        pattern: "الْقْيَاس (size) · الطَّاي (Fr. taille) · وَاسَع (loose) · ضَيِّق (tight)",
        exampleAr: "هَذِي الْجَبَّة ضَيِّقَة شْوِيَّة، نَحَبّ طَاي وَاسْعَة",
        examplePlain: p("هَذِي الْجَبَّة ضَيِّقَة شْوِيَّة، نَحَبّ طَاي وَاسْعَة"),
        exampleTr: "hadi ljebba Dayy9a chwiya, n7ebb Tay was3a",
        exampleEn: "This dress is a bit tight; I want a looser size.",
      },
      {
        label: "Everyday adjectives match gender",
        pattern: "مُوسَّخ/مُوسْخَة · خْفِيف/خْفِيفَة · تْقِيل/تْقِيلَة · طْوِيل/طْوِيلَة",
        exampleAr: "الْبَاقَاج تْقِيل بَصَّح الصَّنْدَالَة خْفِيفَة",
        examplePlain: p("الْبَاقَاج تْقِيل بَصَّح الصَّنْدَالَة خْفِيفَة"),
        exampleTr: "lbagaj t9il bassa7 SSandala khfifa",
        exampleEn: "The luggage is heavy, but the sandal is light.",
      },
    ],
    pitfalls: [
      "Remember the Algerian workweek runs Sunday–Thursday; Friday (لْجُمْعَة) and Saturday (السَّبْت) are the weekend!",
      "Don't say أَسْوَد for everyday black in Algiers — locals strongly prefer كْحَل (m.) / كَحْلَا (f.).",
      "Clothes like تْرِيكُو, سْرْوَال, فِيسْتَة, صَبَّاط, and قَمْجَة already appear in Unit 7 expansion — combine them freely with colors here!",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "أَحَد / تْنِين / تْلَاتَا · جُمْعَة وَسَبْت · نِمْرَة · وَسْخَان",
      explanation:
        "Shami says أَسْوَد for black and نِمْرَة for shoe/clothing size. Algiers says كْحَل, قْيَاس/طَاي, and fuses لْـ onto every weekday name (لْحَدّ, لْتْنِين, لْتْلَات, لَرْبْعَا).",
    },
    sortOrder: 8,
  },
  {
    id: "algerian-g15",
    dialectId: "algerian",
    unitId: "algerian-u15",
    slug: "countries-travel-body-emergencies",
    title: "Languages, Jobs, Travel, Body & Emergencies",
    summary:
      "Round out A1 survival with Algerian country/language names, everyday French-infused airport terms (دِيوَانَة, بَاقَاج, بْيِي, رِيسِيبْسْيُون), singular body parts, and crisp emergency calls.",
    germanHook:
      "Viele Reise- und Notfallwörter kommen direkt aus dem Französischen und sind sofort lesbar: بُولِيس (police), أَمْبُولُونْس (ambulance), فِيزَا (visa), دِيوَانَة (douane/Zoll), بَاقَاج (bagage).",
    englishHook:
      "Memorize عَاوْنُونِي! ('help me!' — shouting to people around you). Notice body pairs like عَيْن (eye), يَدّ (hand), and رْجَل (foot/leg) take feminine agreement when talking about pain (يَدِّي تْضُرْنِي).",
    rules: [
      {
        label: "Algiers names for languages & countries",
        pattern: "دْزَايَر · الْمَغْرِب · تُونَس · أَلْمَانْيَا · عَرْبِيَّة · فْرُونْسِي · إِنْقْلِيز",
        exampleAr: "فِي دْزَايَر نَهْدْرُو عَرْبِيَّة وَشْوِيَّة فْرُونْسِي",
        examplePlain: p("فِي دْزَايَر نَهْدْرُو عَرْبِيَّة وَشْوِيَّة فْرُونْسِي"),
        exampleTr: "f dzayer nehdrou 3arbiya w chwiya fronsi",
        exampleEn: "In Algeria we speak Arabic and a bit of French.",
      },
      {
        label: "Jobs & study without stiff filler",
        pattern: "أَنَا + job (no 'am/is' needed!)",
        exampleAr: "خُويَا مُهَنْدِس وَخْتِي أُسْتَاذَة فِي الْجَامْعَة",
        examplePlain: p("خُويَا مُهَنْدِس وَخْتِي أُسْتَاذَة فِي الْجَامْعَة"),
        exampleTr: "khouya mouhandis w khti oustada f ljam3a",
        exampleEn: "My brother is an engineer and my sister is a university teacher.",
      },
      {
        label: "Airport & hotel check-in kit",
        pattern: "فِيزَا · دِيوَانَة · بَاقَاج · بْيِي · رِيسِيبْسْيُون",
        exampleAr: "عَنْدِي الْبْيِي وَالْفِيزَا، وَالْبَاقَاج تَاعِي فِي الدِّيوَانَة",
        examplePlain: p("عَنْدِي الْبْيِي وَالْفِيزَا، وَالْبَاقَاج تَاعِي فِي الدِّيوَانَة"),
        exampleTr: "3andi lbiyi w lviza, w lbagaj ta3i f ddiwana",
        exampleEn: "I have my ticket and visa, and my luggage is at customs.",
      },
      {
        label: "Emergency calls (short & unmistakable)",
        pattern: "عَاوْنُونِي! · عَيَّطُو لَلْبُولِيس / لَلْأَمْبُولُونْس! · كَايْن حْرِيقَة!",
        exampleAr: "عَاوْنُونِي! عَيَّطُو لَلْأَمْبُولُونْس بِالْخَف، كَايْن خَطَر!",
        examplePlain: p("عَاوْنُونِي! عَيَّطُو لَلْأَمْبُولُونْس بِالْخَف، كَايْن خَطَر!"),
        exampleTr: "3awnouni! 3ayyTou l lamboulouns belkhaf, kayen khaTar!",
        exampleEn: "Help me! Call an ambulance quickly, there's danger!",
      },
    ],
    pitfalls: [
      "Remember Algiers says عَيَّطُو لَلْبُولِيس ('call the police') — عَيَّط means 'call' in Darja, never 'cry'!",
      "In Algeria, emergency numbers are 1548 (police), 14 (protection civile / fire & ambulance), and 1055 (gendarmerie).",
      "For 'I have an exam', say عَنْدِي إِكْزَامَان (everyday student Darja) alongside امْتِحَان.",
    ],
    contrastOtherDialect: {
      dialectId: "shami",
      otherLabel: "Shami (Beirut/Damascus)",
      otherExample: "سَاعِدُونِي · شُرْطَة · سَيَّارَة إِسْعَاف · إِنْكْلِيزِي",
      explanation:
        "Shami shouts سَاعِدُونِي! and calls شُرْطَة / إِسْعَاف, while Algiers instinctively uses عَاوْنُونِي!, بُولِيس, and أَمْبُولُونْس — plus دْزَايَر and فْرُونْسِي.",
    },
    sortOrder: 15,
  },
];

type ExtraSkillTuple = [
  unitId: string,
  unitNum: number,
  skillNum: number,
  slug: string,
  title: string,
  description: string,
  skillType: string,
  targetLexemeCount: number,
  sortOrder: number,
];

// sortOrder values match global unit order:
// u00 (1..5), u01 (6..9), u02 (10..13), u03 (14..17), u13 (18..22),
// u04 (23..26), u05 (27..30), u06 (31..34), u14 (35..39),
// u07 (40..43), u08 (44..47), u09 (48..51), u10 (52..55), u11 (56..59), u12 (60..63), u15 (64..68)
const EXTRA_SKILL_TUPLES: ExtraSkillTuple[] = [
  // Unit 0 (A0) — Sounds, Arabizi & First Words
  ["algerian-u00", 0, 1, "throat-arabizi-digits", "Throat & Arabizi Digits", "Hear and decode 7 (ح), 3 (ع), 9 (ق), 5/kh (خ), gh (غ), and ch (ش).", "reading", 6, 1],
  ["algerian-u00", 0, 2, "heavy-letters-vowels", "Heavy Letters & Darja Vowels", "Master emphatic S/D/T/Z plus snappy Maghrebi vowel drops.", "reading", 6, 2],
  ["algerian-u00", 0, 3, "article-el-sun-letters", "The Article el- & Sun Letters", "Feel l- vs sun-letter doubling on everyday Algiers nouns.", "grammar", 5, 3],
  ["algerian-u00", 0, 4, "core-prepositions-glue", "Core Prepositions & Glue Words", "Lock in standalone مَعَ, شِي, مِن, فِي, عْلَى, and بَيْن.", "core", 6, 4],
  ["algerian-u00", 0, 5, "survival-algiers-politeness", "Instant Survival & Algiers Politeness", "Start with يْعَيِّشَك, سْلَام, مْرَحْبَا, مَا عْلِيش, and بْالصَّحَّة.", "conversation", 6, 5],

  // Unit 13 (order 4, A1.1) — Numbers, Prices & Clock Time
  ["algerian-u13", 13, 1, "numbers-zero-five", "Numbers 0–5", "Count zero through five with everyday Algiers زُوج (two).", "core", 6, 18],
  ["algerian-u13", 13, 2, "numbers-six-ten-hundred", "Numbers 6–10 & 100", "Complete 6–10 and مِيَّة (hundred) cleanly.", "core", 6, 19],
  ["algerian-u13", 13, 3, "money-tens-centimes", "Money, Tens & Centimes", "Decode عِشْرِين, خَمْسِين, أَلْف, dinars, centimes, and half.", "core", 6, 20],
  ["algerian-u13", 13, 4, "asking-telling-time", "Asking & Telling Time", "Ask شْحَال السَّاعَة and answer with رُبْع, غِير رُبْع, and وَنُصّ.", "conversation", 6, 21],
  ["algerian-u13", 13, 5, "quantities-street-prices", "Quantities & Prices", "Ask بْشْحَال and shop with kilos, liters, packs, and bags.", "conversation", 6, 22],

  // Unit 14 (order 8, A1.2) — Days, Months, Colors & Clothes
  ["algerian-u14", 14, 1, "weekdays-part1", "Days Part 1 & Week", "Lock in Sunday through Thursday with fused لْـ plus أُسْبُوع.", "core", 6, 35],
  ["algerian-u14", 14, 2, "weekdays-part2-calendar", "Days Part 2 & Calendar", "Cover the Fri–Sat weekend, month, year, date, and daytime.", "core", 6, 36],
  ["algerian-u14", 14, 3, "core-colors", "Core Colors", "Describe anything with Algiers white, black, red, green, blue, and yellow.", "core", 6, 37],
  ["algerian-u14", 14, 4, "shopping-sizes-clothes", "Shopping, Sizes & Clothing", "Ask for size (قْيَاس / طَاي), shoes, sandals, dress, and scarf.", "conversation", 6, 38],
  ["algerian-u14", 14, 5, "describing-everyday-things", "Describing Everyday Things", "Contrast dirty, light, heavy, loose, tight, and tall/long.", "core", 6, 39],

  // Unit 15 (order 15, A1+) — Work, Study, Countries, Travel & Emergencies
  ["algerian-u15", 15, 1, "languages-countries", "Languages & Countries", "Say Algeria, Arabic, French, English, Germany, and Morocco.", "core", 6, 64],
  ["algerian-u15", 15, 2, "jobs-study", "Jobs & Study", "Name teachers, pupils, engineers, workers, exams, and studying.", "core", 6, 65],
  ["algerian-u15", 15, 3, "travel-airport-hotel", "Travel, Airport & Hotel", "Handle trips, visas, customs, luggage, tickets, and reception.", "conversation", 6, 66],
  ["algerian-u15", 15, 4, "body-parts", "Body Parts", "Name eye, hand, foot/leg, back, mouth, and teeth.", "core", 6, 67],
  ["algerian-u15", 15, 5, "emergencies-urgent-help", "Emergencies & Urgent Help", "Shout for help and call police, ambulance, fire, and reports.", "conversation", 6, 68],
];

export const ALGERIAN_EXTRA_SKILLS: SkillInsert[] = EXTRA_SKILL_TUPLES.map(
  ([unitId, unitNum, skillNum, slug, title, description, skillType, targetLexemeCount, sortOrder]) => {
    const uPad = String(unitNum).padStart(2, "0");
    return {
      id: `${unitId}-s${skillNum}`,
      unitId,
      dialectId: "algerian",
      slug,
      title,
      description,
      skillType,
      stageCount: 5,
      targetLexemeCount,
      grammarNoteId: `algerian-g${uPad}`,
      sortOrder,
    };
  }
);
