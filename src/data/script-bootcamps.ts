import type { TrackId } from "@/lib/languages/types";

/**
 * Extensible key for non-Latin script families.
 * Future scripts ("greek", "hangul", "devanagari", etc.) can be added directly
 * to `SCRIPT_BOOTCAMPS` without changing component or lookup signatures.
 */
export type ScriptFamilyKey = "arabic" | "cyrillic" | (string & {});

export interface ScriptLetterForms {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

export interface ScriptBootcampCard {
  id: string;
  glyph: string;
  name: string;
  sound: string;
  hint?: string;
  translit?: string;
  example?: string;
  exampleTr?: string;
  exampleEn?: string;
  tag?: string;
  ttsText?: string;
  forms?: ScriptLetterForms;
  isNonConnector?: boolean;
  isSunLetter?: boolean;
}

export interface ScriptQuizItem {
  id: string;
  prompt: string;
  glyph?: string;
  glyphLang?: string;
  glyphDir?: "rtl" | "ltr";
  options: string[];
  answerIndex: number;
  explanation: string;
  ttsText?: string;
}

export interface ScriptBootcampModule {
  id: string;
  title: string;
  shortLabel: string;
  intro: string;
  callout?: string;
  cards: ScriptBootcampCard[];
  quiz?: ScriptQuizItem[];
}

export interface ScriptBootcamp {
  key: ScriptFamilyKey;
  title: string;
  subtitle: string;
  nativeName: string;
  dir: "rtl" | "ltr";
  htmlLang: string;
  defaultTrackId: TrackId;
  estimatedMinutes: number;
  translitLabel?: string;
  modules: ScriptBootcampModule[];
}

const ARABIC_BOOTCAMP: ScriptBootcamp = {
  key: "arabic",
  title: "Arabic Script Basics",
  subtitle:
    "Spoken-first primer for everyday Darja and Shami — short vowels, connecting shapes, Arabizi digits, and all 14 sun letters.",
  nativeName: "الحروف العربية",
  dir: "rtl",
  htmlLang: "ar",
  defaultTrackId: "shami",
  estimatedMinutes: 5,
  translitLabel: "Arabizi",
  modules: [
    {
      id: "ar-vowels",
      title: "Short Vowels, Sukun & Shadda",
      shortLabel: "1 · Vowels",
      intro:
        "Everyday Arabic signs omit short vowels — only long vowels (ا و ي) appear in the skeleton. Learning the 3 tiny marks plus sukun and shadda unlocks voweled cards instantly.",
      callout:
        "In fast Algerian Darja, unstressed short vowels often drop (كْتَاب ktab), while Shami keeps slightly fuller vowel rhythm.",
      cards: [
        {
          id: "ar-fatha",
          glyph: "بَ",
          name: "Fatha",
          sound: "/a/ — short 'a'",
          hint: "Small diagonal stroke above the letter.",
          example: "سَلَام",
          exampleTr: "salaam",
          exampleEn: "peace",
          ttsText: "سَلَام",
          tag: "short vowel",
        },
        {
          id: "ar-kasra",
          glyph: "بِ",
          name: "Kasra",
          sound: "/i/ — short 'i'",
          hint: "Small diagonal stroke below the letter.",
          example: "مِن",
          exampleTr: "min",
          exampleEn: "from",
          ttsText: "مِن",
          tag: "short vowel",
        },
        {
          id: "ar-damma",
          glyph: "بُ",
          name: "Damma",
          sound: "/u/ — short 'u'",
          hint: "Tiny comma-like loop above the letter.",
          example: "شُكْرًا",
          exampleTr: "shukran",
          exampleEn: "thank you",
          ttsText: "شُكْرًا",
          tag: "short vowel",
        },
        {
          id: "ar-sukun",
          glyph: "بْ",
          name: "Sukun",
          sound: "no vowel (stop)",
          hint: "Small open circle above: close the syllable directly.",
          example: "كْتَاب",
          exampleTr: "ktab",
          exampleEn: "book (Darja cluster)",
          ttsText: "كْتَاب",
          tag: "mark",
        },
        {
          id: "ar-shadda",
          glyph: "بّ",
          name: "Shadda",
          sound: "double consonant",
          hint: "Tiny 'w' above: hold the consonant twice as long.",
          example: "حَبَّة",
          exampleTr: "7abba",
          exampleEn: "one piece",
          ttsText: "حَبَّة",
          tag: "mark",
        },
        {
          id: "ar-alif",
          glyph: "ا",
          name: "Alif (long ā)",
          sound: "/aː/ — long 'aa'",
          hint: "Always written; never connects to the letter after it.",
          example: "دَار",
          exampleTr: "daar",
          exampleEn: "house",
          ttsText: "دَار",
          tag: "long vowel",
        },
        {
          id: "ar-waw",
          glyph: "و",
          name: "Waw (long ū / w)",
          sound: "/uː/ or /w/",
          hint: "Written 'ou' in Algerian chat, 'oo' in Shami chat.",
          example: "سُوق",
          exampleTr: "sou9 / soo2",
          exampleEn: "market",
          ttsText: "سُوق",
          tag: "long vowel",
        },
        {
          id: "ar-ya",
          glyph: "ي",
          name: "Ya (long ī / y)",
          sound: "/iː/ or /y/",
          hint: "Two dots underneath. Written 'i'/'ee' in Latin chat.",
          example: "كْبِير",
          exampleTr: "kbir / kbeer",
          exampleEn: "big",
          ttsText: "كْبِير",
          tag: "long vowel",
        },
        {
          id: "ar-tanwin",
          glyph: "بً",
          name: "Tanwin (-an)",
          sound: "-an ending on common words",
          hint: "Two stacked fathas add an '-n' sound — mostly seen in set adverbs like شُكْرًا (shukran).",
          example: "شُكْرًا",
          exampleTr: "shukran",
          exampleEn: "thank you",
          ttsText: "شُكْرًا",
          tag: "mark",
        },
        {
          id: "ar-alif-maqsura",
          glyph: "ى",
          name: "Alif Maqsura (final ā)",
          sound: "/aː/ — word-final 'aa'",
          hint: "Looks like a dotless ya (ي), appears only at the end of words, and sounds just like long alif (ا).",
          example: "مُسْتَشْفَى",
          exampleTr: "mustashfa",
          exampleEn: "hospital",
          ttsText: "مُسْتَشْفَى",
          tag: "special",
        },
      ],
    },
    {
      id: "ar-connectors",
      title: "The 6 Non-Connectors & Letter Shapes",
      shortLabel: "2 · Shapes",
      intro:
        "Arabic flows right-to-left and connects most letters on both sides. Only 6 letters NEVER connect to the letter that follows them (on their left): ا د ذ ر ز و.",
      callout:
        "Memory hook: once you recognize a letter's dots (1, 2, or 3) and basic shape, initial/medial/final forms feel completely predictable.",
      cards: [
        {
          id: "ar-nc-alif",
          glyph: "ا",
          name: "Alif",
          sound: "long ā",
          hint: "Right-connector only — leaves a tiny gap to the left.",
          example: "بَاب",
          exampleTr: "baab",
          exampleEn: "door",
          ttsText: "بَاب",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "ا", initial: "ا", medial: "ـا", final: "ـا" },
        },
        {
          id: "ar-nc-dal",
          glyph: "د",
          name: "Dal",
          sound: "/d/",
          hint: "Never connects left; no dot.",
          example: "دَار",
          exampleTr: "daar",
          exampleEn: "house",
          ttsText: "دَار",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "د", initial: "د", medial: "ـد", final: "ـد" },
        },
        {
          id: "ar-nc-dhal",
          glyph: "ذ",
          name: "Dhal",
          sound: "/ð/ (spoken /d/ in Darja & urban Shami)",
          hint: "Dal with one dot above. Never connects left.",
          example: "هَذَا",
          exampleTr: "hada / haaza",
          exampleEn: "this",
          ttsText: "هَذَا",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "ذ", initial: "ذ", medial: "ـذ", final: "ـذ" },
        },
        {
          id: "ar-nc-ra",
          glyph: "ر",
          name: "Ra",
          sound: "tapped /r/",
          hint: "Curved tail under the line. Never connects left.",
          example: "رَاح",
          exampleTr: "raa7",
          exampleEn: "he went",
          ttsText: "رَاح",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "ر", initial: "ر", medial: "ـر", final: "ـر" },
        },
        {
          id: "ar-nc-zay",
          glyph: "ز",
          name: "Zay",
          sound: "/z/",
          hint: "Ra with one dot above. Never connects left. (Shami uses تْنَيْن tneyn for 'two'.)",
          example: "زُوج",
          exampleTr: "zouj (Darja)",
          exampleEn: "two (Algerian Darja)",
          ttsText: "زُوج",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "ز", initial: "ز", medial: "ـز", final: "ـز" },
        },
        {
          id: "ar-nc-waw",
          glyph: "و",
          name: "Waw",
          sound: "/w/ or /uː/",
          hint: "Never connects left — also stands alone as 'and' (و).",
          example: "وَقْت",
          exampleTr: "wa9t / wa2t",
          exampleEn: "time",
          ttsText: "وَقْت",
          tag: "non-connector",
          isNonConnector: true,
          forms: { isolated: "و", initial: "و", medial: "ـو", final: "ـو" },
        },
        {
          id: "ar-form-ba",
          glyph: "ب",
          name: "Ba",
          sound: "/b/",
          hint: "1 dot below. Same boat shape as ت (2 dots up) and ث (3 dots up).",
          ttsText: "بَ",
          tag: "connector",
          forms: { isolated: "ب", initial: "بـ", medial: "ـبـ", final: "ـب" },
        },
        {
          id: "ar-form-jim",
          glyph: "ج",
          name: "Jim",
          sound: "/ʒ/ or /dʒ/",
          hint: "1 dot inside. Shares its frame with ح (no dot) and خ (dot up).",
          ttsText: "جَ",
          tag: "connector",
          forms: { isolated: "ج", initial: "جـ", medial: "ـجـ", final: "ـج" },
        },
        {
          id: "ar-form-ayn",
          glyph: "ع",
          name: "Ayn",
          sound: "Arabizi 3 — tight throat",
          hint: "Notice the loop closes neatly when medial or final.",
          ttsText: "عَ",
          tag: "connector",
          forms: { isolated: "ع", initial: "عـ", medial: "ـعـ", final: "ـع" },
        },
        {
          id: "ar-form-kaf",
          glyph: "ك",
          name: "Kaf",
          sound: "/k/",
          hint: "Changes dramatically between initial/medial (diagonal) and final (box).",
          ttsText: "كَ",
          tag: "connector",
          forms: { isolated: "ك", initial: "كـ", medial: "ـكـ", final: "ـك" },
        },
        {
          id: "ar-form-mim",
          glyph: "م",
          name: "Mim",
          sound: "/m/",
          hint: "Compact circle that tucks into words cleanly.",
          ttsText: "مَ",
          tag: "connector",
          forms: { isolated: "م", initial: "مـ", medial: "ـمـ", final: "ـم" },
        },
        {
          id: "ar-form-ha",
          glyph: "ه",
          name: "Ha",
          sound: "soft /h/",
          hint: "4 very distinct shapes — loop in the middle, 'o' at the end.",
          ttsText: "هَ",
          tag: "connector",
          forms: { isolated: "ه", initial: "هـ", medial: "ـهـ", final: "ـه" },
        },
        {
          id: "ar-ta-marbuta",
          glyph: "ة",
          name: "Ta Marbuta",
          sound: "-a / -e (or -t in constructs)",
          hint: "Ha shape with two dots above — appears only at word end, usually marking feminine nouns like حَبَّة.",
          example: "حَبَّة",
          exampleTr: "7abba",
          exampleEn: "one piece",
          ttsText: "حَبَّة",
          tag: "special",
          isNonConnector: true,
        },
        {
          id: "ar-lam-alif",
          glyph: "لا",
          name: "Lam-Alif (ligature)",
          sound: "/laː/ — 'laa'",
          hint: "Whenever ل is followed by ا, they fuse into this single mandatory ribbon shape (ـلا after a connector).",
          example: "لَا",
          exampleTr: "laa",
          exampleEn: "no",
          ttsText: "لَا",
          tag: "ligature",
        },
        {
          id: "ar-hamza",
          glyph: "ء أ إ آ",
          name: "Hamza Seats",
          sound: "/ʔ/ — glottal stop",
          hint: "Sits alone (ء) or rides on alif: أ (a/u), إ (i), آ (long aa). Urban Shami also pronounces ق as /ʔ/.",
          example: "أَنَا · إِذَا",
          exampleTr: "ana · iza",
          exampleEn: "I · if",
          ttsText: "أَنَا",
          tag: "special",
        },
      ],
    },
    {
      id: "ar-throat-arabizi",
      title: "Throat, Emphatic Sounds & Arabizi",
      shortLabel: "3 · Throat",
      intro:
        "Most Arabic letters match English sounds easily. Only a handful sit deeper in the throat — real-world texts map them to Arabizi digits so you can read chats immediately.",
      cards: [
        {
          id: "ar-ha7",
          glyph: "ح",
          name: "Ḥa (breathy h)",
          sound: "Sharp whisper from the throat",
          translit: "7",
          hint: "Like steaming up glasses — sharper than soft English h (ه).",
          example: "حَبِيبِي",
          exampleTr: "7abeebi",
          exampleEn: "my dear",
          ttsText: "حَبِيبِي",
          tag: "Arabizi 7",
        },
        {
          id: "ar-ayn",
          glyph: "ع",
          name: "ʿAyn",
          sound: "Gentle squeeze in the throat",
          translit: "3",
          hint: "Shaped like a mirrored 3 — keep the voice humming while constricting.",
          example: "عَرَبِي",
          exampleTr: "3arabi",
          exampleEn: "Arabic",
          ttsText: "عَرَبِي",
          tag: "Arabizi 3",
        },
        {
          id: "ar-qaf",
          glyph: "ق",
          name: "Qaf",
          sound: "/q/ or /g/ (Darja) · /ʔ/ (urban Shami)",
          translit: "9 / 2",
          hint: "Algerian writes 9 (and often says /q/ or /g/); urban Shami writes 2 (glottal stop like 'uh-oh').",
          example: "قَلْب",
          exampleTr: "9elb / 2alb",
          exampleEn: "heart",
          ttsText: "قَلْب",
          tag: "Arabizi 9 / 2",
        },
        {
          id: "ar-kha",
          glyph: "خ",
          name: "Kha",
          sound: "Raspy 'ch' as in German Bach",
          translit: "5 / kh",
          hint: "Same shape as ح, just with a dot on top.",
          example: "خُبْز",
          exampleTr: "khoubz / khubz",
          exampleEn: "bread",
          ttsText: "خُبْز",
          tag: "Arabizi 5/kh",
        },
        {
          id: "ar-ghayn",
          glyph: "غ",
          name: "Ghayn",
          sound: "Voiced French 'r' (gargled)",
          translit: "gh / 3'",
          hint: "Same shape as ع, with a dot on top.",
          example: "غَالِي",
          exampleTr: "ghali",
          exampleEn: "expensive",
          ttsText: "غَالِي",
          tag: "Arabizi gh",
        },
        {
          id: "ar-emphatics",
          glyph: "ص ض ط ظ",
          name: "Emphatic Quartet (S D T Z)",
          sound: "Heavy, dark versions of s/d/t/z",
          translit: "S / D / T / Z",
          hint: "Pull the back of your tongue down so nearby 'a' sounds darker (like 'o' in dog).",
          example: "صُوت · طَرِيق",
          exampleTr: "Soot · Tareeq",
          exampleEn: "voice · road",
          ttsText: "صُوت، طَرِيق",
          tag: "emphatic",
        },
      ],
    },
    {
      id: "ar-dialect-sun",
      title: "Dialect Sounds, Loans & All 14 Sun Letters",
      shortLabel: "4 · Dialects",
      intro:
        "Spoken dialects add loan sounds from French/English and share the exact same 14 sun letters that absorb the 'l' in ال (el- / il-).",
      callout:
        "Algerian Darja merger: spoken ث and ذ normally flatten to ت (/t/) and د (/d/) — e.g. تْلَاتَة (tlata, 'three') and هَذَا (hada, 'this'). Urban Shami also turns ق into a glottal stop ʔ (2).",
      cards: [
        {
          id: "ar-loans",
          glyph: "ڨ پ ڤ چ",
          name: "Loan & Dialect Letters",
          sound: "g · p · v · ch · dj",
          hint: "Common in street signs, names, and French/English loans (especially in Algeria: ب/پ for p, ف/ڤ for v, ق/ڨ for g, ج for dj/j, ش for ch).",
          example: "طَاكْسِي · پَارْكِي · فِيلْم",
          exampleTr: "TTaksi · parki · film",
          exampleEn: "taxi · parking (Darja) · film",
          ttsText: "طَاكْسِي",
          tag: "loans",
        },
        {
          id: "ar-sun-1",
          glyph: "ت ث د ذ ر ز س",
          name: "Sun Letters (1–7 of 14)",
          sound: "Double the consonant after الـ",
          hint: "ت، ث، د، ذ، ر، ز، س — in Algiers Darja, ث/ذ usually merge into ت/د in everyday speech.",
          example: "الدَّار · السَّلَام",
          exampleTr: "ed-dar · is-salaam",
          exampleEn: "the house · the peace",
          ttsText: "الدَّار، السَّلَام",
          tag: "sun letters",
          isSunLetter: true,
        },
        {
          id: "ar-sun-2",
          glyph: "ش ص ض ط ظ ل ن",
          name: "Sun Letters (8–14 of 14)",
          sound: "Double the consonant after الـ",
          hint: "ش، ص، ض، ط، ظ، ل، ن — the l of ال is written but never pronounced.",
          example: "الشَّمْس · النَّاس · الطَّاكْسِي",
          exampleTr: "ish-shams · en-nas · eTTaksi",
          exampleEn: "the sun · the people · the taxi",
          ttsText: "الشَّمْس، النَّاس",
          tag: "sun letters",
          isSunLetter: true,
        },
        {
          id: "ar-moon-contrast",
          glyph: "ا ب ج ح خ ع غ ف ق ك م ه و ي",
          name: "Moon Letters (14 — keep the l!)",
          sound: "Pronounce the crisp 'l' in el- / il-",
          hint: "All 14 remaining letters keep the 'l' clear: الْبَيْت (il-bayt), الْوَقْت (lwa9t), الْقَمَر (il-2amar).",
          example: "الْقَمَر · الْوَقْت",
          exampleTr: "il-2amar · lwa9t",
          exampleEn: "the moon · the time",
          ttsText: "الْقَمَر، الْوَقْت",
          tag: "moon letters",
        },
      ],
    },
    {
      id: "ar-quiz",
      title: "Quick Check (Optional)",
      shortLabel: "5 · Check",
      intro:
        "Test your instinct on 5 quick recognition items. Zero scoring pressure — skip or retake anytime.",
      cards: [],
      quiz: [
        {
          id: "ar-q1",
          prompt: "Which Arabizi digit represents the tight throat sound ع?",
          glyph: "ع",
          glyphLang: "ar",
          glyphDir: "rtl",
          options: ["7", "3", "9", "5"],
          answerIndex: 1,
          explanation: "ع = 3 (squeezed throat). ح = 7, ق = 9 (or 2 in urban Shami), خ = 5.",
          ttsText: "عَرَبِي",
        },
        {
          id: "ar-q2",
          prompt: "Which of these is one of the 6 non-connectors (never joins to its left)?",
          options: ["ب (ba)", "د (dal)", "س (sin)", "م (mim)"],
          answerIndex: 1,
          explanation: "The 6 non-connectors are ا د ذ ر ز و. Dal (د) leaves a gap after it.",
        },
        {
          id: "ar-q3",
          prompt: "How is الشَّمْس pronounced in spoken Arabic?",
          glyph: "الشَّمْس",
          glyphLang: "ar",
          glyphDir: "rtl",
          options: ["il-shams", "ish-shams", "is-shams", "el-hams"],
          answerIndex: 1,
          explanation: "ش is one of the 14 sun letters, so ال assimilates and doubles ش → ish-shams.",
          ttsText: "الشَّمْس",
        },
        {
          id: "ar-q4",
          prompt: "What does a small 'w' mark (shadda) above a consonant do?",
          glyph: "بّ",
          glyphLang: "ar",
          glyphDir: "rtl",
          options: ["Deletes the vowel", "Makes it a long 'oo'", "Doubles the consonant", "Turns it silent"],
          answerIndex: 2,
          explanation: "Shadda doubles/holds the consonant (like the double b in حَبَّة 7abba).",
        },
        {
          id: "ar-q5",
          prompt: "In urban Shami (Beirut/Damascus), what sound does ق usually become?",
          glyph: "قَلْب",
          glyphLang: "ar",
          glyphDir: "rtl",
          options: ["Glottal stop /ʔ/ (2)", "Soft /h/", "English /w/", "Hard /k/"],
          answerIndex: 0,
          explanation: "Urban Shami uses a glottal stop 2 (2alb), whereas Algerian Darja keeps /q/ or /g/ (9alb/galb).",
          ttsText: "قَلْب",
        },
      ],
    },
  ],
};

const CYRILLIC_BOOTCAMP: ScriptBootcamp = {
  key: "cyrillic",
  title: "Bulgarian Cyrillic Basics",
  subtitle:
    "Spoken-first primer for everyday Sofia Bulgarian — look-alikes, false friends, unique letters (Ъ, Щ), and stress marks.",
  nativeName: "Българска кирилица",
  dir: "ltr",
  htmlLang: "bg",
  defaultTrackId: "bulgarian",
  estimatedMinutes: 4,
  translitLabel: "Translit",
  modules: [
    {
      id: "bg-friends",
      title: "Look-Alike Friends",
      shortLabel: "1 · Friends",
      intro:
        "You already know 6 Bulgarian Cyrillic letters on sight — they look and sound just like their Latin twins.",
      cards: [
        { id: "bg-a", glyph: "А а", name: "A", sound: "/a/ as in 'father'", example: "мама", exampleTr: "mama", exampleEn: "mom", ttsText: "мама", tag: "friend" },
        { id: "bg-e", glyph: "Е е", name: "E", sound: "/ɛ/ as in 'bed'", example: "кафе", exampleTr: "kafe", exampleEn: "coffee", ttsText: "кафе", tag: "friend" },
        { id: "bg-k", glyph: "К к", name: "K", sound: "/k/ as in 'kite'", example: "как", exampleTr: "kak", exampleEn: "how", ttsText: "как", tag: "friend" },
        { id: "bg-m", glyph: "М м", name: "M", sound: "/m/ as in 'map'", example: "моля", exampleTr: "molya", exampleEn: "please", ttsText: "моля", tag: "friend" },
        { id: "bg-o", glyph: "О о", name: "O", sound: "/o/ as in 'more'", example: "добре", exampleTr: "dobre", exampleEn: "good / well", ttsText: "добре", tag: "friend" },
        { id: "bg-t", glyph: "Т т", name: "T", sound: "/t/ as in 'top'", example: "такси", exampleTr: "taksi", exampleEn: "taxi", ttsText: "такси", tag: "friend" },
      ],
    },
    {
      id: "bg-false-friends",
      title: "The 6 False Friends",
      shortLabel: "2 · Traps",
      intro:
        "These 6 letters look familiar from Latin, so your brain will guess wrong for the first day — lock them in once and you'll breeze through signs and chats.",
      callout: "Quick mnemonic: В=v, Н=n, Р=r, С=s, У=u, Х=h → think 'VeNeRSky U-H'.",
      cards: [
        { id: "bg-v", glyph: "В в", name: "Ve", sound: "/v/ — NOT b!", example: "вода", exampleTr: "voda", exampleEn: "water", ttsText: "вода", tag: "false friend" },
        { id: "bg-n", glyph: "Н н", name: "En", sound: "/n/ — NOT h!", example: "не", exampleTr: "ne", exampleEn: "no", ttsText: "не", tag: "false friend" },
        { id: "bg-r", glyph: "Р р", name: "Er", sound: "rolled /r/ — NOT p!", example: "река", exampleTr: "reka", exampleEn: "river", ttsText: "река", tag: "false friend" },
        { id: "bg-s", glyph: "С с", name: "Es", sound: "/s/ — NOT k!", example: "сутрин", exampleTr: "sutrin", exampleEn: "morning", ttsText: "сутрин", tag: "false friend" },
        { id: "bg-u", glyph: "У у", name: "U", sound: "/u/ as in 'soon' — NOT y!", example: "улица", exampleTr: "ulitsa", exampleEn: "street", ttsText: "улица", tag: "false friend" },
        { id: "bg-h", glyph: "Х х", name: "Ha", sound: "/h/ as in German 'Bach' — NOT x!", example: "хляб", exampleTr: "hlyab", exampleEn: "bread", ttsText: "хляб", tag: "false friend" },
      ],
    },
    {
      id: "bg-unique",
      title: "Unique Bulgarian Letters",
      shortLabel: "3 · Unique",
      intro:
        "Most of these are straightforward one-letter = one-sound icons. Pay extra attention to Bulgarian's signature vowel Ъ (uh) and consonant cluster Щ (sht).",
      cards: [
        { id: "bg-b", glyph: "Б б", name: "Be", sound: "/b/", example: "бързо", exampleTr: "barzo", exampleEn: "fast", ttsText: "бързо" },
        { id: "bg-g", glyph: "Г г", name: "Ge", sound: "/ɡ/ as in 'go'", example: "град", exampleTr: "grad", exampleEn: "city", ttsText: "град" },
        { id: "bg-d", glyph: "Д д", name: "De", sound: "/d/", example: "да", exampleTr: "da", exampleEn: "yes", ttsText: "да" },
        { id: "bg-zh", glyph: "Ж ж", name: "Zhe", sound: "/ʒ/ as in 'measure'", translit: "zh", example: "жена", exampleTr: "zhena", exampleEn: "woman", ttsText: "жена" },
        { id: "bg-z", glyph: "З з", name: "Ze", sound: "/z/", example: "здравей", exampleTr: "zdravey", exampleEn: "hello", ttsText: "здравей" },
        { id: "bg-i", glyph: "И и", name: "I", sound: "/i/ as in 'machine'", example: "кино", exampleTr: "kino", exampleEn: "cinema", ttsText: "кино" },
        { id: "bg-y", glyph: "Й й", name: "I kratko", sound: "/j/ as in 'boy'", translit: "y", example: "чай", exampleTr: "chay", exampleEn: "tea", ttsText: "чай" },
        { id: "bg-l", glyph: "Л л", name: "El", sound: "/l/", example: "лято", exampleTr: "lyato", exampleEn: "summer", ttsText: "лято" },
        { id: "bg-p", glyph: "П п", name: "Pe", sound: "/p/", example: "пари", exampleTr: "pari", exampleEn: "money", ttsText: "пари" },
        { id: "bg-f", glyph: "Ф ф", name: "Ef", sound: "/f/", example: "филм", exampleTr: "film", exampleEn: "film", ttsText: "филм" },
        { id: "bg-ts", glyph: "Ц ц", name: "Tse", sound: "/ts/ as in 'cats'", translit: "ts", example: "цена", exampleTr: "tsena", exampleEn: "price", ttsText: "цена" },
        { id: "bg-ch", glyph: "Ч ч", name: "Che", sound: "/tʃ/ as in 'chair'", translit: "ch", example: "час", exampleTr: "chas", exampleEn: "hour", ttsText: "час" },
        { id: "bg-sh", glyph: "Ш ш", name: "Sha", sound: "/ʃ/ as in 'ship'", translit: "sh", example: "шофьор", exampleTr: "shofyor", exampleEn: "driver", ttsText: "шофьор" },
        { id: "bg-sht", glyph: "Щ щ", name: "Shta", sound: "/ʃt/ ('sht') — Bulgarian trademark!", translit: "sht", example: "всъщност", exampleTr: "vsashtnost", exampleEn: "actually", ttsText: "всъщност", tag: "signature" },
        { id: "bg-er-gol", glyph: "Ъ ъ", name: "Er golyam", sound: "/ɤ/ schwa ('uh' as in 'turn')", translit: "a / u", example: "съм", exampleTr: "sam", exampleEn: "I am", ttsText: "съм", tag: "signature" },
        { id: "bg-er-mal", glyph: "Ь ь", name: "Er malak", sound: "softens consonant before о", translit: "y", example: "актьор", exampleTr: "aktyor", exampleEn: "actor", ttsText: "актьор" },
        { id: "bg-yu", glyph: "Ю ю", name: "Yu", sound: "/ju/ as in 'you'", translit: "yu", example: "юли", exampleTr: "yuli", exampleEn: "July", ttsText: "юли" },
        { id: "bg-ya", glyph: "Я я", name: "Ya", sound: "/ja/ as in 'yard'", translit: "ya", example: "няма", exampleTr: "nyama", exampleEn: "there isn't", ttsText: "няма" },
      ],
    },
    {
      id: "bg-stress-quiz",
      title: "Stress Marks & Quick Check",
      shortLabel: "4 · Check",
      intro:
        "Bulgarian doesn't write stress marks in daily signs, but Speaq shows an acute accent (а́) on learner cards to tell you which syllable carries the punch.",
      callout:
        "Stress is unpredictable and can even change meaning — you never have to type the accent mark when practicing!",
      cards: [
        {
          id: "bg-stress-ex",
          glyph: "Здраве́й",
          name: "Acute stress mark",
          sound: "zdra-VEY (stress on -ве́й)",
          hint: "Optional reading aid — typing 'Здравей' without the accent is always 100% correct.",
          ttsText: "Здравей",
          tag: "stress",
        },
        {
          id: "bg-stress-pair",
          glyph: "пъ́т / път",
          name: "2009 official Latin map",
          sound: "ъ → a (also accepts u/ă)",
          hint: "Official Bulgarian transliteration writes ъ as 'a' (България = Bulgaria is the famous exception).",
          ttsText: "път",
          tag: "translit",
        },
      ],
      quiz: [
        {
          id: "bg-q1",
          prompt: "How do you pronounce the false friend 'Р р' in Bulgarian?",
          glyph: "река",
          glyphLang: "bg",
          glyphDir: "ltr",
          options: ["p", "r", "n", "v"],
          answerIndex: 1,
          explanation: "Cyrillic Р is a rolled /r/ (река = reka, 'river').",
          ttsText: "река",
        },
        {
          id: "bg-q2",
          prompt: "What sound does Bulgarian's signature letter 'Щ щ' make?",
          glyph: "всъщност",
          glyphLang: "bg",
          glyphDir: "ltr",
          options: ["shch", "sht", "sk", "ts"],
          answerIndex: 1,
          explanation: "Unlike Russian ('shch'), Bulgarian Щ is always crisp 'sht' (/ʃt/).",
          ttsText: "всъщност",
        },
        {
          id: "bg-q3",
          prompt: "Which false friend stands for the English /n/ sound?",
          options: ["В", "Н", "Р", "С"],
          answerIndex: 1,
          explanation: "Н = /n/ (не = ne, 'no'). В = v, Р = r, С = s.",
        },
        {
          id: "bg-q4",
          prompt: "In official 2009 Bulgarian transliteration, how is 'съм' written?",
          glyph: "съм",
          glyphLang: "bg",
          glyphDir: "ltr",
          options: ["sam", "som", "sem", "sym"],
          answerIndex: 0,
          explanation: "Ъ is transliterated as 'a' officially ('sam'), though Speaq also accepts 'sum' and 'săm'.",
          ttsText: "съм",
        },
        {
          id: "bg-q5",
          prompt: "What does the word 'хляб' start with?",
          glyph: "хляб",
          glyphLang: "bg",
          glyphDir: "ltr",
          options: ["x (/ks/)", "h (Bach ch)", "z", "k"],
          answerIndex: 1,
          explanation: "Cyrillic Х is always /h/ (хляб = hlyab, 'bread').",
          ttsText: "хляб",
        },
      ],
    },
  ],
};

export const SCRIPT_BOOTCAMPS: Record<string, ScriptBootcamp> = {
  arabic: ARABIC_BOOTCAMP,
  cyrillic: CYRILLIC_BOOTCAMP,
};

/**
 * Resolves a script bootcamp directly by script family key ("arabic", "cyrillic", ...).
 */
export function getScriptBootcamp(scriptKey: string): ScriptBootcamp | null {
  return SCRIPT_BOOTCAMPS[scriptKey.toLowerCase()] ?? null;
}

/**
 * Returns the optional script bootcamp for a track (or `null` for Latin-script tracks
 * like German and Lithuanian, or any script without a bootcamp yet).
 */
export function getScriptBootcampForTrack(
  trackId: string,
  script?: string
): ScriptBootcamp | null {
  if (script) {
    const normalized = script.toLowerCase();
    if (normalized === "latin") return null;
    return SCRIPT_BOOTCAMPS[normalized] ?? null;
  }

  switch (trackId) {
    case "shami":
    case "algerian":
      return ARABIC_BOOTCAMP;
    case "bulgarian":
      return CYRILLIC_BOOTCAMP;
    case "german":
    case "lithuanian":
    default:
      return null;
  }
}
