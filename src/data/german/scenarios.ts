import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";

type ScenarioInsert = typeof scenarios.$inferInsert;

function c(
  id: string,
  text: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice {
  return {
    id,
    ar: text,
    plain: text,
    tr: text,
    en,
    isBest,
    feedback,
    nextTurnId,
  };
}

function npc(
  id: string,
  speakerName: string,
  text: string,
  en: string,
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "npc",
    speakerName,
    ar: text,
    plain: text,
    tr: text,
    en,
    hint,
  };
}

function user(
  id: string,
  text: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "user",
    speakerName: "You",
    ar: text,
    plain: text,
    tr: text,
    en,
    hint,
    choices,
  };
}

export const GERMAN_SCENARIOS: ScenarioInsert[] = [
  {
    id: "de-sc01",
    dialectId: "german",
    unitId: "de-u00",
    slug: "berlin-corner-cafe",
    title: "Corner Café Order",
    setting: "A small neighborhood café in Berlin on a weekday morning.",
    difficulty: 1,
    objective: "Greet the barista naturally, order a coffee, ask about Wi-Fi, and close warmly.",
    roleplayPrompt:
      "You are a relaxed barista in a neighborhood German café speaking natural everyday German (Umgangssprache).",
    vocabFocus: ["Hallo", "Einen Kaffee, bitte", "Gibt's hier WLAN?", "Passt schon", "Tschüss"],
    sortOrder: 1,
    turns: [
      npc(
        "t1",
        "Barista",
        "Hallo! Was darf's sein?",
        "Hello! What can I get you?",
        "'Was darf's sein?' is a classic natural contraction of 'Was darf es sein?'."
      ),
      user(
        "t2",
        "Hallo, einen Kaffee, bitte.",
        "Hi, one coffee, please.",
        [
          c(
            "c1",
            "Hallo, einen Kaffee, bitte.",
            "Hi, one coffee, please.",
            true,
            "Spot on — polite, natural, and uses accusative 'einen' cleanly.",
            "t3"
          ),
          c(
            "c2",
            "Ich möchte einen Kaffee bestellen, bitte schön.",
            "I would like to order a coffee, please.",
            false,
            "Grammatically fine, just a bit textbook-stiff for a busy counter. 'Einen Kaffee, bitte' sounds much smoother.",
            "t3"
          ),
        ]
      ),
      npc(
        "t3",
        "Barista",
        "Alles klar, kommt sofort! Sonst noch was?",
        "Got it, coming right up! Anything else?",
        "'Sonst noch was?' is short for 'Sonst noch etwas?'."
      ),
      user(
        "t4",
        "Entschuldigung, gibt's hier WLAN?",
        "Excuse me, is there Wi-Fi here?",
        [
          c(
            "c3",
            "Entschuldigung, gibt's hier WLAN?",
            "Excuse me, is there Wi-Fi here?",
            true,
            "Natural spoken German! Using 'gibt's' and 'WLAN' sounds completely everyday.",
            "t5"
          ),
          c(
            "c4",
            "Gibt es hier Internet?",
            "Is there internet here?",
            false,
            "In Germany everyone says 'WLAN' for Wi-Fi, and 'gibt's' sounds much more natural than 'gibt es'.",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Barista",
        "Ja, klar! Drei Euro, bitte.",
        "Yes, sure! Three euros, please."
      ),
      user(
        "t6",
        "Danke dir! Tschüss!",
        "Thanks! Bye!",
        [
          c(
            "c5",
            "Danke dir! Tschüss!",
            "Thanks! Bye!",
            true,
            "Friendly and completely natural for leaving a café counter."
          ),
          c(
            "c6",
            "Vielen Dank und auf Wiedersehen!",
            "Many thanks and farewell!",
            false,
            "A bit stiff for a corner café — save 'Auf Wiedersehen' for formal offices."
          ),
        ]
      ),
    ],
  },
];
