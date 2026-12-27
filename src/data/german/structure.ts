import type { grammarNotes, skills, units } from "@/db/schema";

type UnitInsert = typeof units.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;

export const GERMAN_UNITS: UnitInsert[] = [
  {
    id: "de-u00",
    dialectId: "german",
    unitNumber: 0,
    slug: "everyday-spoken-basics",
    title: "Everyday Spoken Basics",
    subtitle: "Greetings, modal particles & natural contractions",
    cefrBand: "A0",
    goalSummary:
      "Start sounding like a real speaker instead of a textbook: casual greetings, café basics, modal particles (mal, doch, eigentlich), and natural contractions like geht's and gibt's.",
    icon: "message-circle",
    isCheckpoint: false,
    sortOrder: 0,
  },
];

export const GERMAN_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "de-g00",
    dialectId: "german",
    unitId: "de-u00",
    slug: "modal-particles-and-contractions",
    title: "Modal Particles & Everyday Contractions",
    summary:
      "Spoken German softens direct statements with tiny modal particles (mal, doch, halt, eigentlich) and compresses short words together (geht es → geht's, ich habe → ich hab'). Textbooks skip them; daily speech runs on them.",
    germanHook:
      "Compare stiff written German (Wie geht es Ihnen? Ich habe keine Zeit.) with relaxed street speech (Wie geht's? Ich hab' grad keine Zeit.).",
    englishHook:
      "Think of modal particles like tone words in English: 'just', 'though', 'actually'. They don't change the core dictionary meaning — they change how warm, casual, or surprised you sound.",
    rules: [
      {
        label: "Contractions with -'s",
        pattern: "verb + es → verb's (geht's, gibt's, mach's)",
        exampleAr: "Wie geht's?",
        examplePlain: "Wie geht's?",
        exampleTr: "vee gayts",
        exampleEn: "How's it going?",
        note: "Everyday speech almost always contracts 'geht es' to 'geht's'. Saying 'Wie geht es?' sounds robotic.",
      },
      {
        label: "Dropped final -e in 'ich' forms",
        pattern: "ich habe → ich hab' · ich mache → ich mach'",
        exampleAr: "Ich hab' keine Ahnung.",
        examplePlain: "Ich hab' keine Ahnung.",
        exampleTr: "ikh hab ky-nuh ah-noong",
        exampleEn: "I have no idea.",
        note: "The apostrophe is optional in casual texts; in speech the final -e almost always disappears.",
      },
      {
        label: "Softener particle 'mal'",
        pattern: "imperative/verb + mal (makes requests friendlier)",
        exampleAr: "Schauen wir mal.",
        examplePlain: "Schauen wir mal.",
        exampleTr: "show-en veer mal",
        exampleEn: "Let's just see / We'll see.",
        note: "Adding 'mal' (short for einmal) takes the edge off commands and suggestions.",
      },
      {
        label: "du vs. Sie register",
        pattern: "du (friends, peers, casual) · Sie (strangers, staff, formal)",
        exampleAr: "Entschuldigung, was kostet das?",
        examplePlain: "Entschuldigung, was kostet das?",
        exampleTr: "ent-shool-dee-goong, vas kos-tet das",
        exampleEn: "Excuse me, how much is that?",
        note: "Default to 'Sie' with strangers and service staff in shops until invited to switch to 'du'.",
      },
    ],
    pitfalls: [
      "Don't translate 'mal', 'doch', or 'halt' literally word-for-word — learn the mood they add.",
      "Avoid stiff textbook phrases like 'Es ist mir egal' when 'Mir egal' or 'Kein Problem' fits better.",
    ],
    contrastOtherDialect: null,
    sortOrder: 0,
  },
];

export const GERMAN_SKILLS: SkillInsert[] = [
  {
    id: "de-u00-s1",
    unitId: "de-u00",
    dialectId: "german",
    slug: "greetings-cafe-particles",
    title: "Greetings, Café & Modal Particles",
    description: "First everyday German phrases with natural spoken contractions and du/Sie tone.",
    skillType: "core",
    stageCount: 3,
    targetLexemeCount: 15,
    grammarNoteId: "de-g00",
    sortOrder: 1,
  },
];
