import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";

type ScenarioInsert = typeof scenarios.$inferInsert;

function c(
  id: string,
  lt: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice {
  return {
    id,
    ar: lt,
    plain: lt,
    tr: lt,
    en,
    isBest,
    feedback,
    nextTurnId,
  };
}

function npc(
  id: string,
  speakerName: string,
  lt: string,
  en: string,
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "npc",
    speakerName,
    ar: lt,
    plain: lt,
    tr: lt,
    en,
    hint,
  };
}

function user(
  id: string,
  lt: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "user",
    speakerName: "You",
    ar: lt,
    plain: lt,
    tr: lt,
    en,
    hint,
    choices,
  };
}

export const LITHUANIAN_SCENARIOS: ScenarioInsert[] = [
  {
    id: "lt-sc01",
    dialectId: "lithuanian",
    unitId: "lt-u00",
    slug: "vilnius-cafe-order",
    title: "Coffee Stop in Vilnius",
    setting: "A small specialty café in Vilnius Old Town.",
    difficulty: 1,
    objective: "Greet politely, order coffee using the genitive 'kavos', ask the price, and leave warmly.",
    roleplayPrompt:
      "You are a friendly barista in Vilnius speaking natural everyday Lithuanian (polite 'jūs' with a customer).",
    vocabFocus: ["Laba diena", "Galima kavos?", "Kiek kainuoja?", "Ačiū", "Viso gero"],
    sortOrder: 1,
    turns: [
      npc(
        "t1",
        "Barista",
        "Laba diena! Ko norėtumėte?",
        "Hello! What would you like?",
        "Polite 'jūs' ending '-tumėte' — 'would like'."
      ),
      user(
        "t2",
        "Laba diena! Galima kavos?",
        "Hello! Can I have a coffee?",
        [
          c(
            "c1",
            "Laba diena! Galima kavos?",
            "Hello! Can I have a coffee?",
            true,
            "Spot on — natural spoken Lithuanian using the genitive 'kavos'.",
            "t3"
          ),
          c(
            "c2",
            "Labas rytas, prašau duoti kava.",
            "Good morning, please give coffee.",
            false,
            "Too abrupt for a stranger, and 'kava' needs the genitive ending 'kavos'.",
            "t3"
          ),
        ]
      ),
      npc(
        "t3",
        "Barista",
        "Taip, žinoma! Ar dar ko nors?",
        "Yes, of course! Anything else?"
      ),
      user(
        "t4",
        "Ne, ačiū. Kiek kainuoja?",
        "No, thank you. How much does it cost?",
        [
          c(
            "c3",
            "Ne, ačiū. Kiek kainuoja?",
            "No, thank you. How much does it cost?",
            true,
            "Crisp and completely natural.",
            "t5"
          ),
          c(
            "c4",
            "Nieko tokio, tai gerai, iki!",
            "No worries, that's fine, bye!",
            false,
            "Wait — ask the price before walking away!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Barista",
        "Trys eurai. Prašom!",
        "Three euros. Here you go!"
      ),
      user(
        "t6",
        "Ačiū labai! Viso gero!",
        "Thank you very much! Goodbye!",
        [
          c(
            "c5",
            "Ačiū labai! Viso gero!",
            "Thank you very much! Goodbye!",
            true,
            "Warm, polite, and natural."
          ),
          c(
            "c6",
            "Ačiū, tai gerai.",
            "Thanks, everything is good.",
            false,
            "Fine casually, though 'Viso gero' is the safer polite goodbye when leaving a café."
          ),
        ]
      ),
    ],
  },
];
