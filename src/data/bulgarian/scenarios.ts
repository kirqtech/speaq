import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";

type ScenarioInsert = typeof scenarios.$inferInsert;

function c(
  id: string,
  bg: string,
  tr: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice {
  return {
    id,
    ar: bg,
    plain: bg,
    tr,
    en,
    isBest,
    feedback,
    nextTurnId,
  };
}

function npc(
  id: string,
  speakerName: string,
  bg: string,
  tr: string,
  en: string,
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "npc",
    speakerName,
    ar: bg,
    plain: bg,
    tr,
    en,
    hint,
  };
}

function user(
  id: string,
  bg: string,
  tr: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "user",
    speakerName: "You",
    ar: bg,
    plain: bg,
    tr,
    en,
    hint,
    choices,
  };
}

export const BULGARIAN_SCENARIOS: ScenarioInsert[] = [
  {
    id: "bg-sc01",
    dialectId: "bulgarian",
    unitId: "bg-u00",
    slug: "sofia-cafe-order",
    title: "Morning Coffee in Sofia",
    setting: "A quiet neighborhood café in central Sofia.",
    difficulty: 1,
    objective: "Greet politely, order a coffee, ask the price, and close warmly.",
    roleplayPrompt:
      "You are a friendly barista in Sofia speaking natural everyday Bulgarian (polite 'вие' with a new customer).",
    vocabFocus: ["Здравейте", "Едно кафе, моля", "Колко струва?", "Благодаря", "Довиждане"],
    sortOrder: 1,
    turns: [
      npc(
        "t1",
        "Бариста",
        "Здравейте! Какво ще желаете?",
        "zdraveyte! kakvo shte zhelaete?",
        "Hello! What would you like?",
        "Polite 'вие' form ending in -те."
      ),
      user(
        "t2",
        "Здравейте, едно кафе, моля.",
        "zdraveyte, edno kafe, molya.",
        "Hello, one coffee, please.",
        [
          c(
            "c1",
            "Здравейте, едно кафе, моля.",
            "zdraveyte, edno kafe, molya.",
            "Hello, one coffee, please.",
            true,
            "Clean, polite, and natural for any café in Sofia.",
            "t3"
          ),
          c(
            "c2",
            "Здравей, искам едно кафе за из път.",
            "zdravey, iskam edno kafe za iz pat.",
            "Hi, I want one coffee to go.",
            false,
            "With staff you don't know, polite 'Здравейте' + 'моля' sounds much warmer.",
            "t3"
          ),
        ]
      ),
      npc(
        "t3",
        "Бариста",
        "Добре, веднага! Нещо друго?",
        "dobre, vednaga! neshto drugo?",
        "Okay, right away! Anything else?"
      ),
      user(
        "t4",
        "Не, благодаря. Колко струва?",
        "ne, blagodarya. kolko struva?",
        "No, thank you. How much does it cost?",
        [
          c(
            "c3",
            "Не, благодаря. Колко струва?",
            "ne, blagodarya. kolko struva?",
            "No, thank you. How much does it cost?",
            true,
            "Natural and direct — exact phrase you hear every day.",
            "t5"
          ),
          c(
            "c4",
            "Няма проблем, благодаря много и довиждане!",
            "nyama problem, blagodarya mnogo i dovizhdane!",
            "No problem, thank you very much and goodbye!",
            false,
            "You still need to ask the price and pay first!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Бариста",
        "Четири лева, моля. Заповядайте кафето!",
        "chetiri leva, molya. zapovyadayte kafeto!",
        "Four leva, please. Here's your coffee!",
        "Notice the postposed definite article '-то' on 'кафето' ('the coffee')."
      ),
      user(
        "t6",
        "Благодаря много! Довиждане!",
        "blagodarya mnogo! dovizhdane!",
        "Thank you very much! Goodbye!",
        [
          c(
            "c5",
            "Благодаря много! Довиждане!",
            "blagodarya mnogo! dovizhdane!",
            "Thank you very much! Goodbye!",
            true,
            "Polite and completely natural."
          ),
          c(
            "c6",
            "Мерси, чао!",
            "mersi, chao!",
            "Thanks, bye!",
            false,
            "Very common with friends or younger baristas in casual spots — slightly informal for a general default."
          ),
        ]
      ),
    ],
  },
];
