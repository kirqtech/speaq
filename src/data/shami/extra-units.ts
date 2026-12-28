import type { grammarNotes, skills, units } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type UnitInsert = typeof units.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;

const rule = (
  label: string,
  pattern: string,
  exampleAr: string,
  exampleTr: string,
  exampleEn: string,
  note?: string
) => ({
  label,
  pattern,
  exampleAr,
  examplePlain: stripArabicDiacritics(exampleAr),
  exampleTr,
  exampleEn,
  ...(note ? { note } : {}),
});

export const SHAMI_EXTRA_UNITS: UnitInsert[] = [
  {
    id: "shami-u00",
    dialectId: "shami",
    unitNumber: 0,
    slug: "sounds-arabizi-first-words",
    title: "Sounds, Arabizi & First Words",
    subtitle: "Throat letters, emphatics, il- sun assimilation & tiny glue words",
    cefrBand: "A0",
    goalSummary:
      "Tune your ear to the 5 signature Arabic sounds (7, 3, 2, kh, gh), heavy emphatic letters, the assimilated article il-, and your first instant survival words — zero alphabet tracing.",
    icon: "volume-2",
    isCheckpoint: false,
    sortOrder: 0,
  },
  {
    id: "shami-u13",
    dialectId: "shami",
    unitNumber: 4,
    slug: "numbers-prices-clock-time",
    title: "Numbers, Prices & Clock Time",
    subtitle: "Counting 0–1000, halves/quarters, currency & telling the hour",
    cefrBand: "A1.1",
    goalSummary:
      "Handle real prices, café totals, phone digits, and clock times effortlessly before stepping into taxis, cafés, and markets.",
    icon: "hash",
    isCheckpoint: false,
    sortOrder: 4,
  },
  {
    id: "shami-u14",
    dialectId: "shami",
    unitNumber: 8,
    slug: "days-months-colors-clothes",
    title: "Days, Months, Colors & Clothes",
    subtitle: "Weekly calendar, color agreement, wardrobe & crisp descriptions",
    cefrBand: "A1.2",
    goalSummary:
      "Plan around days of the week, talk about colors with the masculine/feminine color pattern, buy clothes in your size, and describe objects cleanly.",
    icon: "palette",
    isCheckpoint: false,
    sortOrder: 8,
  },
  {
    id: "shami-u15",
    dialectId: "shami",
    unitNumber: 15,
    slug: "work-travel-body-emergencies",
    title: "Work, Study, Travel & Emergencies",
    subtitle: "Countries, professions, airport/hotel, body parts & urgent help",
    cefrBand: "A1+",
    goalSummary:
      "Talk about where you are from and what you do, breeze through airports and hotel check-ins, name core body parts, and ask for urgent help without freezing.",
    icon: "plane",
    isCheckpoint: true,
    sortOrder: 15,
  },
];

export const SHAMI_EXTRA_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "shami-g00",
    dialectId: "shami",
    unitId: "shami-u00",
    slug: "sounds-arabizi-sun-letters",
    title: "Shami Sounds, Arabizi Digits & Sun Letters",
    summary:
      "Before speaking sentences, lock in three fast sound habits: (1) Arabizi numbers represent throat sounds not in English, (2) emphatic letters deepen the vowel next to them, and (3) the article الْـ doubles into sun letters. Starting from zero on the alphabet? Check the optional Script Bootcamp anytime.",
    germanHook:
      "خ klingt wie deutsches ch in 'Bach', ع sitzt tiefer im Hals und ح (7) ist ein scharfer Hauch aus der Kehle. Und bei 'il-' + Sun-Letter gilt einfache Assimilation — genau wie deutsches 'in + möglich → immöglich' wird الْ + شَمْس zu ish-shams!",
    englishHook:
      "Treat Arabizi digits like sound icons: 7 = ح (sharp breathy h), 3 = ع (squeezed throat vowel), 2 = ء/ق (glottal catch, like 'uh-oh'), 5/kh = خ (throaty scrape), gh = غ (French r).",
    rules: [
      rule(
        "Core Arabizi digits",
        "7 = ح | 3 = ع | 2 = ء / urban ق | 5/kh = خ | gh = غ",
        "حَبِيبِي، عَرَبِي، قَلْب، خَبَر، غَرِيب",
        "7abeebi, 3arabi, 2alb, khabar, ghareeb",
        "my dear, Arabic, heart, news, strange",
        "In Damascus, Beirut, and Amman, ق is usually a clean glottal stop (2)."
      ),
      rule(
        "Heavy (emphatic) letters",
        "S (ص), D (ض), T (ط), Z (ظ) deepen nearby vowels",
        "صُوت، ضَوّ، طَرِيق، ظَرْف",
        "Soot, Daww, Tareeq, Zarf",
        "voice, light, road, envelope",
        "Pull the back of your tongue slightly down — 'a' sounds darker, closer to 'o' in 'dog'."
      ),
      rule(
        "Sun vs. Moon article الْـ",
        "Sun letters (ت ث د ذ ر ز س ش ص ض ط ظ ل ن) absorb the l",
        "الشَّمْس / النُّور / السَّلَام vs الْقَمَر / الْبَيْت",
        "ish-shams / in-noor / is-salaam vs il-2amar / il-bayt",
        "the sun / the light / the peace vs the moon / the house",
        "Written the same in Arabic (ال), spoken doubled for sun letters."
      ),
      rule(
        "Tiny glue words never stand alone in stress",
        "وَ (w) attaches in speech; عَ is short for عَلَى before الْـ",
        "أَنَا وَإِنْتَ فِي الْبَيْت مَع بَسّ وَاحِد",
        "ana w enta fil-bayt ma3 bas waa7id",
        "me and you in the house with just one",
        "Notice Arabic fuses وَ right onto the next word with zero space."
      ),
    ],
    pitfalls: [
      "Pronouncing ح (7) like soft English h (ه) — ح needs real throat friction.",
      "Dropping ع (3) completely so عَرَبِي sounds like arabi — feel a gentle squeeze in the throat.",
      "Saying 'il-shams' or 'il-noor' instead of assimilated 'ish-shams' and 'in-noor'.",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "9alb (ق = g/q), chouiya (ch = ش), ou (و)",
      explanation:
        "Shami uses glottal 2 for ق (2alb) and 'sh/ee/oo' in Latin chat. Algerian often keeps hard q/g/9 for ق (galb/9alb) and follows French spelling ('ch', 'ou', 'dj').",
    },
    sortOrder: 0,
  },
  {
    id: "shami-g13",
    dialectId: "shami",
    unitId: "shami-u13",
    slug: "numbers-prices-time-rules",
    title: "Numbers, Counting, Prices & Clock Time",
    summary:
      "Spoken Shami drops Classical interdentals inside numbers (تْنَيْن, تْلَاتِة, تْمَانْيِة), pairs '1' and '2' directly with nouns/dual endings, and tells time cleanly with السَّاعَة + number + وَنُصّ / وَرُبْع / إِلَّا رُبْع.",
    germanHook:
      "Wie 'um halb vier' hat Shami eine eigene Logik, aber umgekehrt: السَّاعَة تْلَاتِة وَنُصّ heißt wörtlich '3 und halb' (= 3:30). Und إِلَّا رُبْع heißt 'außer ein Viertel' (= Viertel vor): أَرْبَعَة إِلَّا رُبْع = 3:45!",
    englishHook:
      "For 1–10 before a plural noun, Shami uses the short construct form (خَمْسِة → خَمْس دَقَايِق, '5 minutes'). From 11 upward (20, 30, 50), keep the noun SINGULAR: عِشْرِين لِيرَة ('20 lira', never plural!).",
    rules: [
      rule(
        "Core numbers 0–10 (no Fusha ث/ذ)",
        "تْنَيْن / تْلَاتِة / تْمَانْيِة replace ث-forms",
        "وَاحِد، تْنَيْن، تْلَاتِة، أَرْبَعَة، خَمْسِة",
        "waa7id, tneen, tlaate, arba3a, khamse",
        "1, 2, 3, 4, 5",
        "For 6–10: سِتِّة (sitte), سَبْعَة (sab3a), تْمَانْيِة (tmaanye), تِسْعَة (tis3a), عَشْرَة (3ashara)."
      ),
      rule(
        "Tens 20–90 & counting rule",
        "20/30/40/50/60/70/80/90 + SINGULAR noun",
        "أَرْبَعِين (40)، سِتِّين (60)، سَبْعِين (70)، تْمَانِين (80)، تِسْعِين (90)",
        "arba3een, sitteen, sab3een, tmaaneen, tis3een",
        "40, 60, 70, 80, 90",
        "Example: خَمْسِين دِينَار ('50 dinars' — singular noun after 11+!)."
      ),
      rule(
        "Telling clock time",
        "السَّاعَة + hour + (وَرُبْع / وَنُصّ / إِلَّا رُبْع / تَمَام)",
        "أَدِّيش السَّاعَة؟ تْلَاتِة وَنُصّ",
        "2addeesh is-saa3a? tlaate w nuSS",
        "What time is it? 3:30.",
        "Say تَمَام for 'on the dot' (خَمْسِة تَمَام = 5:00 sharp) and إِلَّا رُبْع for 'quarter to'."
      ),
      rule(
        "Asking prices & currency",
        "بِأَدِّيش + item / أَدِّيش الْحِسَاب",
        "بِأَدِّيش هَاد؟ بِعِشْرِين لِيرَة",
        "b2addeesh haad? b3ishreen leera",
        "How much is this? Twenty lira.",
        "In Jordan use دِينَار (deenaar); in Lebanon/Syria use لِيرَة (leera); in Palestine شِيقِل (sheekil)."
      ),
    ],
    pitfalls: [
      "Pronouncing Fusha ثَلَاثَة / ثَمَانِيَة in cafés — urban Shami says تْلَاتِة (tlaate) and تْمَانْيِة (tmaanye).",
      "Forgetting that nouns after 11–99 stay SINGULAR (عِشْرِين دَقِيقَة, never عِشْرِين دَقَايِق).",
      "Reading '4:30' like German 'halb fünf' — Arabic always names the hour already passed (أَرْبَعَة وَنُصّ = 4:30).",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "شْحَال السَّاعَة؟ / زُوج / رَبْعَة / غِير رْبُع",
      explanation:
        "Shami asks أَدِّيش السَّاعَة؟ (or قَدِّيش in Jordan) and says تْنَيْن / إِلَّا رُبْع. Algerian asks شْحَال السَّاعَة؟, says زُوج for '2', and غِير رْبُع for 'quarter to'.",
    },
    sortOrder: 4,
  },
  {
    id: "shami-g14",
    dialectId: "shami",
    unitId: "shami-u14",
    slug: "days-colors-clothes-agreement",
    title: "Days of the Week, Color Pattern & Clothes",
    summary:
      "Basic colors follow a unique root pattern — أَفْعَل (m), فَعْلَا (f), فُعْل (pl) — instead of adding -e/-a! Days of the week always carry the article الْـ when spoken as dates.",
    germanHook:
      "Wie deutsche starke Adjektive haben die 6 Grundfarben ein eigenes Stamm-Muster: aus أَبْيَض (m) wird بَيْضَا (f, nicht 'abyaDe'!), aus أَحْمَر wird حَمْرَا. Und Wochentage heißen einfach 'der Zweite (Montag), der Dritte (Dienstag)...'!",
    englishHook:
      "Remember the color rule once and unlock all 6 colors: drop initial أَ and end in -a: أَسْوَد → سُودَا (sooda), أَحْمَر → حَمْرَا (7amra), أَخْضَر → خَضْرَا (khaDra), أَزْرَق → زَرْقَا (zar2a), أَصْفَر → صَفْرَا (Safra), أَبْيَض → بَيْضَا (bayDa).",
    rules: [
      rule(
        "The أَفْعَل → فَعْلَا color pattern",
        "Masc: aCCaC | Fem: CaCCa | Non-human pl: Fem sg",
        "قَمِيص أَبْيَض / جَاكِيت سُودَا / كَنْدَرَة حَمْرَا",
        "2ameeS abyaD / jaakeet sooda / kandara 7amra",
        "a white shirt / a black jacket / red shoes",
        "Note جَاكِيت and كَنْدَرَة are feminine in Shami!"
      ),
      rule(
        "Days of the week = numbers!",
        "الْأَحَد (1st) → التِّنَيْن (2nd) → التَّلَاتَا (3rd) → الْأَرْبْعَا (4th) → الْخَمِيس (5th)",
        "يُوم الْجُمْعَة وَالسَّبْت عُطْلِة",
        "yoom il-jum3a wis-sabt 3uTle",
        "Friday and Saturday are the weekend.",
        "In spoken Shami, the Middle Eastern weekend is usually Fri–Sat (or Sat–Sun in Lebanon)."
      ),
      rule(
        "Asking for sizes & clean opposites",
        "فِيه مَقَاس أَكْبَر / أَصْغَر؟",
        "هَاد الْبَنْطَلُون نْضِيف، مِش وِسِخ",
        "haad il-banTaloon nDeef, mish wisikh",
        "These pants are clean, not dirty.",
        "Notice بَنْطَلُون is masculine singular in Arabic, just like 'a pair of pants' is treated as one item."
      ),
    ],
    pitfalls: [
      "Adding -e to masculine colors (NEVER أَسْوَدِة or أَحْمَرِة — always سُودَا / حَمْرَا!).",
      "Treating بَنْطَلُون as plural (say بَنْطَلُون أَزْرَق, not plural).",
      "Using Fusha الِاثْنَيْنِ / الثُّلَاثَاءِ — everyday Shami says التِّنَيْن and التَّلَاتَا.",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "سَرْوَال / صَبَّاط / كْحَل / حْمَر",
      explanation:
        "Shami uses بَنْطَلُون and كَنْدَرَة and keeps أَ in masculine colors (أَسْوَد, أَحْمَر). Algerian says سَرْوَال (pants), صَبَّاط (shoes), and shortens colors (كْحَل = black, حْمَر = red).",
    },
    sortOrder: 8,
  },
  {
    id: "shami-g15",
    dialectId: "shami",
    unitId: "shami-u15",
    slug: "countries-travel-body-emergencies",
    title: "Origins, Paired Body Parts & Urgent Travel Shami",
    summary:
      "Form nationalities cleanly by adding -i (m) / -iyye (f) to countries, treat ALL paired body parts (eyes, hands, legs) as feminine, and keep emergency lines short and punchy.",
    germanHook:
      "Nationalitäten hängen einfach -i (m) / -iyye (f) an: أَلْمَانْيَا → أَلْمَانِي / أَلْمَانِيِّة, لُبْنَان → لُبْنَانِي. Und merk dir den Körper-Trick: Alles, was du zweimal hast (عَيْن, إِيد, رِجْل), ist im Arabischen grammatisch weiblich!",
    englishHook:
      "At airports, hotels, and clinics, drop extra politeness fluff — clear phrases like ضَيَّعْت جَوَاز سَفَرِي ('I lost my passport'), عِنْدِي حَجْز ('I have a booking'), and سَاعْدُونِي ('Help me!') work immediately.",
    rules: [
      rule(
        "Country → nationality / language (-i / -iyye)",
        "Country + -i (m / lang) | -iyye (f)",
        "أَنَا مِن أَلْمَانْيَا، أَنَا أَلْمَانِي",
        "ana min almaanya, ana almaani",
        "I'm from Germany, I'm German.",
        "Same pattern for سُورِي / سُورِيِّة, لُبْنَانِي / لُبْنَانِيِّة, أُرْدُنِّي / أُرْدُنِّيِّة, فِلَسْطِينِي (Palestinian)."
      ),
      rule(
        "Paired body parts are feminine!",
        "عَيْن، إِيد، رِجْل (+ إِذْن) → feminine verb/adj",
        "إِيدِي بْتُوجَعْنِي / عَيْنِي حَمْرَا",
        "eedi btooja3ni / 3ayni 7amra",
        "My hand hurts / my eye is red.",
        "Compare masculine single parts: ظَهْرِي بْيُوجَعْنِي ('my back hurts')."
      ),
      rule(
        "Travel & emergency essentials",
        "عِنْدِي حَجْز / ضَيَّعْت ... / سَاعْدُونِي",
        "سَاعْدُونِي، ضَيَّعْت جَوَاز سَفَرِي!",
        "saa3dooni, Dayya3t jawaaz safari!",
        "Help me, I lost my passport!",
        "Plural imperative سَاعْدُونِي gets attention fast in a crowd; singular is سَاعِدْنِي (m) / سَاعْدِينِي (f)."
      ),
    ],
    pitfalls: [
      "Saying إِيدِي بْيُوجَعْنِي (masculine) — hands, eyes, ears, and legs ALWAYS take feminine بْتُوجَعْنِي!",
      "Saying Fusha أَسْنَانِي/فَمِي in casual Damascus/Beirut chat when locals say سْنَانِي and تُمِّي.",
      "Overcomplicating emergencies — stay crisp: شُرْطَة! إِسْعَاف! وِين الْمُسْتَشْفَى؟",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "بَاسْبُور / أُوتِيل / وَذَّرْت / عَاوْنُونِي",
      explanation:
        "Shami uses شَنْتَايَة / ضَيَّعْت / سَاعْدُونِي. Algerian mixes French travel nouns (بَاسْبُور, أُوتِيل, سْبِيطَار) with Darja verbs (عَاوْنُونِي = help me, وَذَّرْت = I lost).",
    },
    sortOrder: 15,
  },
];

export const SHAMI_EXTRA_SKILLS: SkillInsert[] = [
  // Unit 0: Sounds, Arabizi & First Words (28 items across 5 micro-skills of 5–6)
  {
    id: "shami-u00-s1",
    unitId: "shami-u00",
    dialectId: "shami",
    slug: "throat-arabizi-sounds",
    title: "Throat & Arabizi Sounds",
    description: "Hear and pronounce 7 (ح), 3 (ع), 2 (ق/ء), kh/5 (خ), gh (غ), and soft h (ه).",
    skillType: "phonetics",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g00",
    sortOrder: 1,
  },
  {
    id: "shami-u00-s2",
    unitId: "shami-u00",
    dialectId: "shami",
    slug: "emphatic-heavy-letters",
    title: "Heavy (Emphatic) Letters",
    description: "Contrast heavy S/D/T/Z (ص ض ط ظ) against light s/d/t/z.",
    skillType: "phonetics",
    stageCount: 5,
    targetLexemeCount: 5,
    grammarNoteId: "shami-g00",
    sortOrder: 2,
  },
  {
    id: "shami-u00-s3",
    unitId: "shami-u00",
    dialectId: "shami",
    slug: "article-il-sun-letters",
    title: "The Article il- & Sun Letters",
    description: "Spot when الْـ assimilates into ish-, in-, is- vs stays il-.",
    skillType: "phonetics",
    stageCount: 5,
    targetLexemeCount: 5,
    grammarNoteId: "shami-g00",
    sortOrder: 3,
  },
  {
    id: "shami-u00-s4",
    unitId: "shami-u00",
    dialectId: "shami",
    slug: "core-glue-words",
    title: "Core Connectors & Glue Words",
    description: "Unlock وَ, فِي, مِن, عَلَى, مَع, and بَسّ from Day 1.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g00",
    sortOrder: 4,
  },
  {
    id: "shami-u00-s5",
    unitId: "shami-u00",
    dialectId: "shami",
    slug: "first-survival-words",
    title: "First Instant Survival Words",
    description: "Say yes, no, thanks, sorry, hey (ya), and very (kteer) right away.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g00",
    sortOrder: 5,
  },

  // Unit 13 (displayed at unitNumber 4): Numbers, Prices & Clock Time (30 items across 5 micro-skills of 6)
  {
    id: "shami-u13-s1",
    unitId: "shami-u13",
    dialectId: "shami",
    slug: "numbers-0-to-5",
    title: "Numbers 0 to 5",
    description: "Count zero through five using authentic urban Shami pronunciation.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g13",
    sortOrder: 1,
  },
  {
    id: "shami-u13-s2",
    unitId: "shami-u13",
    dialectId: "shami",
    slug: "numbers-6-to-10-hundred",
    title: "Numbers 6 to 10 & Hundred",
    description: "Complete 6–10 plus one hundred (مِيِّة) for everyday totals.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g13",
    sortOrder: 2,
  },
  {
    id: "shami-u13-s3",
    unitId: "shami-u13",
    dialectId: "shami",
    slug: "tens-fractions-thousand",
    title: "Tens, Thousand & Fractions",
    description: "Handle 20, 30, 50, 1000, half (نُصّ), and quarter (رُبْع).",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g13",
    sortOrder: 3,
  },
  {
    id: "shami-u13-s4",
    unitId: "shami-u13",
    dialectId: "shami",
    slug: "asking-telling-time",
    title: "Asking & Telling Time",
    description: "Ask what time it is and answer with half past, quarter past, and quarter to.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g13",
    sortOrder: 4,
  },
  {
    id: "shami-u13-s5",
    unitId: "shami-u13",
    dialectId: "shami",
    slug: "quantities-currency-prices",
    title: "Quantities, Currency & Prices",
    description: "Ask prices with بِأَدِّيش and pay in lira, dinar, or cash.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g13",
    sortOrder: 5,
  },

  // Unit 14 (displayed at unitNumber 8): Days, Months, Colors & Clothes (28 items across 5 micro-skills of 5–6)
  {
    id: "shami-u14-s1",
    unitId: "shami-u14",
    dialectId: "shami",
    slug: "weekdays-and-week",
    title: "Weekdays: Mon to Thu",
    description: "Learn أُسْبُوع and spoken Levantine Monday through Thursday.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 5,
    grammarNoteId: "shami-g14",
    sortOrder: 1,
  },
  {
    id: "shami-u14-s2",
    unitId: "shami-u14",
    dialectId: "shami",
    slug: "weekend-month-year",
    title: "Weekend, Month & Year",
    description: "Cover Friday–Sunday plus month (شَهْر) and year (سَنِة).",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 5,
    grammarNoteId: "shami-g14",
    sortOrder: 2,
  },
  {
    id: "shami-u14-s3",
    unitId: "shami-u14",
    dialectId: "shami",
    slug: "core-colors",
    title: "Core Colors",
    description: "Master the 6 primary colors and the أَفْعَل → فَعْلَا gender switch.",
    skillType: "morphology",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g14",
    sortOrder: 3,
  },
  {
    id: "shami-u14-s4",
    unitId: "shami-u14",
    dialectId: "shami",
    slug: "everyday-clothes-sizes",
    title: "Everyday Clothes & Sizes",
    description: "Shop for shirts, pants, jackets, dresses, shoes, and sizes.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g14",
    sortOrder: 4,
  },
  {
    id: "shami-u14-s5",
    unitId: "shami-u14",
    dialectId: "shami",
    slug: "describing-quality",
    title: "Clean, Easy & Quality Adjectives",
    description: "High-frequency everyday opposites: clean/dirty, easy/hard, light/heavy.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g14",
    sortOrder: 5,
  },

  // Unit 15 (displayed at unitNumber 15): Work, Study, Countries, Travel & Emergencies (30 items across 5 micro-skills of 6)
  {
    id: "shami-u15-s1",
    unitId: "shami-u15",
    dialectId: "shami",
    slug: "languages-and-countries",
    title: "Languages & Countries",
    description: "Talk about English, German, Germany, Syria, Lebanon, and Jordan.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g15",
    sortOrder: 1,
  },
  {
    id: "shami-u15-s2",
    unitId: "shami-u15",
    dialectId: "shami",
    slug: "jobs-and-study",
    title: "Jobs & Study",
    description: "Introduce professions (teacher, student, engineer, employee, boss) and exams.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g15",
    sortOrder: 2,
  },
  {
    id: "shami-u15-s3",
    unitId: "shami-u15",
    dialectId: "shami",
    slug: "airport-travel-hotel",
    title: "Airport, Travel & Hotel",
    description: "Navigate passports, tickets, bookings, hotels, and luggage.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g15",
    sortOrder: 3,
  },
  {
    id: "shami-u15-s4",
    unitId: "shami-u15",
    dialectId: "shami",
    slug: "body-parts",
    title: "Body Parts",
    description: "Name eyes, hands, legs, back, mouth, and teeth with exact gender agreement.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g15",
    sortOrder: 4,
  },
  {
    id: "shami-u15-s5",
    unitId: "shami-u15",
    dialectId: "shami",
    slug: "emergencies-urgent-help",
    title: "Emergencies & Urgent Help",
    description: "Call for help, police, ambulance, hospital, lost items, and danger.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g15",
    sortOrder: 5,
  },
];
