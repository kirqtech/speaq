import type { grammarNotes, skills, units } from "@/db/schema";

type UnitInsert = typeof units.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;

export const LITHUANIAN_UNITS: UnitInsert[] = [
  {
    id: "lt-u00",
    dialectId: "lithuanian",
    unitNumber: 0,
    slug: "everyday-spoken-basics",
    title: "Everyday Spoken Basics",
    subtitle: "Greetings, diacritics, tu/jūs & café essentials",
    cefrBand: "A0",
    goalSummary:
      "Speak natural everyday Lithuanian from day one: casual vs. polite greetings, mastering the 9 diacritic letters (ą č ę ė į š ų ū ž), and ordering coffee using the real genitive ending (kavos).",
    icon: "message-circle",
    isCheckpoint: false,
    sortOrder: 0,
  },
];

export const LITHUANIAN_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "lt-g00",
    dialectId: "lithuanian",
    unitId: "lt-u00",
    slug: "diacritics-register-and-genitive",
    title: "Diacritics, Polite jūs & Café Genitive",
    summary:
      "Lithuanian diacritics are not decorative — they mark vowel length, vowel quality, and crisp 'sh'/'ch'/'zh' sounds. Alongside them, polite 'jūs' vs. casual 'tu' and the genitive ending '-os' on café orders unlock real everyday speech.",
    germanHook:
      "Treat Lithuanian letters with hooks/macrons (ą ę į ų ū ė) as distinct long vowels and č/š/ž as tsch/sch/soft-j.",
    englishHook:
      "Three quick wins for Unit 00: (1) every diacritic changes sound or length, (2) use 'jūs' with strangers and 'tu' with peers, (3) 'some coffee' takes the genitive ending '-os' (kava → kavos).",
    rules: [
      {
        label: "The 9 Lithuanian diacritics",
        pattern: "ą č ę ė į š ų ū ž",
        exampleAr: "Ačiū · Prašom · Viso gero",
        examplePlain: "Ačiū · Prašom · Viso gero",
        exampleTr: "AH-choo · PRAH-shom · VEE-so GE-ro",
        exampleEn: "Thank you · Please / You're welcome · Goodbye",
        note: "Ogonek letters (ą ę į ų) and ū mark long vowels; ė is a long tight 'e'; č = ch, š = sh, ž = s in 'measure'.",
      },
      {
        label: "Partitive genitive in orders",
        pattern: "Galima + genitive (kava → kavos)",
        exampleAr: "Galima kavos?",
        examplePlain: "Galima kavos?",
        exampleTr: "GAH-lee-ma ka-VOS",
        exampleEn: "Can I have a coffee?",
        note: "Literally 'Is (some) of-coffee allowed?' — the most natural café order in Lithuania.",
      },
      {
        label: "Polite jūs vs. casual tu",
        pattern: "Labas / Iki (tu) · Laba diena / Viso gero (jūs)",
        exampleAr: "Kaip sekasi? · Kaip jums sekasi?",
        examplePlain: "Kaip sekasi? · Kaip jums sekasi?",
        exampleTr: "kayp SE-ka-see · kayp yooms SE-ka-see",
        exampleEn: "How's it going? · How are you doing? (polite)",
        note: "'Kaip sekasi?' works nicely with almost anyone; add 'jums' for extra politeness.",
      },
      {
        label: "Everyday conversational particles",
        pattern: "tai (so / then) · šiaip (actually / otherwise) · gi (you know)",
        exampleAr: "Tai gerai!",
        examplePlain: "Tai gerai!",
        exampleTr: "tay ge-RAY",
        exampleEn: "Okay then / Sounds good!",
        note: "Tiny glue words like 'tai' keep replies warm and natural instead of abrupt.",
      },
    ],
    pitfalls: [
      "Don't drop diacritics when learning new words — spelling 'ačiū' as 'aciu' hides both the 'ch' sound and the long 'ū'.",
      "In Lithuanian, 3rd-person singular and plural verb forms are always identical (jis/ji yra = jie/jos yra).",
    ],
    contrastOtherDialect: null,
    sortOrder: 0,
  },
];

export const LITHUANIAN_SKILLS: SkillInsert[] = [
  {
    id: "lt-u00-s1",
    unitId: "lt-u00",
    dialectId: "lithuanian",
    slug: "greetings-cafe-basics",
    title: "Greetings, Café & Diacritics",
    description: "First everyday Lithuanian phrases with full diacritics, tu/jūs tone, and genitive café orders.",
    skillType: "core",
    stageCount: 3,
    targetLexemeCount: 16,
    grammarNoteId: "lt-g00",
    sortOrder: 1,
  },
];
