import type { grammarNotes, skills, units } from "@/db/schema";

type UnitInsert = typeof units.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;

export const BULGARIAN_UNITS: UnitInsert[] = [
  {
    id: "bg-u00",
    dialectId: "bulgarian",
    unitNumber: 0,
    slug: "everyday-spoken-basics",
    title: "Everyday Spoken Basics",
    subtitle: "Greetings, Cyrillic sounds, да-clauses & café essentials",
    cefrBand: "A0",
    goalSummary:
      "Start speaking real urban Bulgarian right away: casual vs. polite greetings, reading Cyrillic with confidence, postposed definite articles (-ът/-та/-то/-те), and да-clauses instead of infinitives.",
    icon: "message-circle",
    isCheckpoint: false,
    sortOrder: 0,
  },
];

export const BULGARIAN_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "bg-g00",
    dialectId: "bulgarian",
    unitId: "bg-u00",
    slug: "articles-da-clauses-and-stress",
    title: "Attached Articles, да-Clauses & Stress",
    summary:
      "Bulgarian skips noun cases (unlike Russian or Lithuanian) and instead snaps 'the' onto the end of a noun. It also has no infinitive — you connect verbs with 'да'.",
    germanHook:
      "No noun declension table to memorize — just snap -ът/-та/-то/-те onto the end of the word.",
    englishHook:
      "Think of Bulgarian as 'plug-and-play': say 'bill-the' (сметката) and 'I want that I pay' (искам да платя).",
    rules: [
      {
        label: "Postposed definite articles",
        pattern: "-ът/-а (m.) · -та (f.) · -то (n.) · -те (pl.)",
        exampleAr: "кафето · сметката",
        examplePlain: "кафето · сметката",
        exampleTr: "kafeto · smetkata",
        exampleEn: "the coffee · the bill",
        note: "In everyday speech, masculine -ът often shortens to -а.",
      },
      {
        label: "да-clauses instead of infinitives",
        pattern: "verb 1 + да + conjugated verb 2",
        exampleAr: "Искам да платя.",
        examplePlain: "Искам да платя.",
        exampleTr: "iskam da platya",
        exampleEn: "I want to pay.",
        note: "Both verbs match the subject ('I want that I pay').",
      },
      {
        label: "Unpredictable stress & vowel reduction",
        pattern: "Unstressed а/е/о soften slightly toward ъ/и/у in rapid speech",
        exampleAr: "благодаря · добре",
        examplePlain: "благодаря · добре",
        exampleTr: "blagodarya · dobre",
        exampleEn: "thank you · good",
        note: "Standard Bulgarian does not print accent marks. Listen for the stressed beat (bla-go-da-RYA, do-BRE).",
      },
      {
        label: "Everyday particles",
        pattern: "май (probably) · нали (right?) · всъщност (actually)",
        exampleAr: "Всичко е наред, нали?",
        examplePlain: "Всичко е наред, нали?",
        exampleTr: "vsichko e nared, nali?",
        exampleEn: "Everything is fine, right?",
        note: "Use 'нали' at the end of a sentence as an effortless confirmation tag.",
      },
    ],
    pitfalls: [
      "False friend: Bulgarian 'да' means 'yes' AND acts as the clause connector 'to/that' — context makes it obvious.",
      "False script friends: Cyrillic 'р' = /r/, 'в' = /v/, 'н' = /n/, 'с' = /s/, 'х' = /h/.",
    ],
    contrastOtherDialect: null,
    sortOrder: 0,
  },
];

export const BULGARIAN_SKILLS: SkillInsert[] = [
  {
    id: "bg-u00-s1",
    unitId: "bg-u00",
    dialectId: "bulgarian",
    slug: "greetings-cafe-basics",
    title: "Greetings, Café & Core Phrases",
    description: "First everyday Bulgarian phrases in Cyrillic with 2009 streamlined transliteration.",
    skillType: "core",
    stageCount: 3,
    targetLexemeCount: 16,
    grammarNoteId: "bg-g00",
    sortOrder: 1,
  },
];
