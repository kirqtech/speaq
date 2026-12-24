import type { DialectId } from "@/db/schema";
import { normalizeArabicForComparison } from "./translit";

export type ErrorTag =
  | "negation_sh_drop"
  | "dialect_leak"
  | "fusha_leak"
  | "gender_flip"
  | "guttural_mix"
  | "emphatic_mix"
  | "vowel_length"
  | "shadda_miss"
  | "prefix_verb"
  | "suffix_pronoun"
  | "word_order"
  | "vocab_recall"
  | "other";

export interface ErrorDiagnosis {
  tag: ErrorTag;
  title: string;
  explanation: string;
  germanTip?: string;
}

const FUSHA_MARKERS: Record<string, string> = {
  هل: "Use intonation (or شُو / وَاش) instead of Fusha هَلْ.",
  ماذا: "Use شُو (Shami) or وَاش (Algerian), never Fusha مَاذَا.",
  لماذا: "Use لِيش (Shami) or عْلَاش (Algerian), never Fusha لِمَاذَا.",
  سوف: "Use رَح (Shami) or رَاح/غَادِي (Algerian), never Fusha سَوْفَ.",
  ليس: "Use مِش/مُو (Shami) or مَاشِي (Algerian), never Fusha لَيْسَ.",
  اريد: "Use بِدِّي (Shami) or حَبِّيت/نَحَبّ (Algerian), never Fusha أُرِيدُ.",
  اين: "Use وِين in both Shami and Algerian instead of Fusha أَيْنَ.",
  "كيف حالك": "Say كِيفَك/كِيفِك (Shami) or وَاش رَاك / لَابَاس (Algerian).",
};

const SHAMI_EXCLUSIVE = ["بدي", "بدك", "هلق", "هلا", "شو", "ليش", "منيح", "كتير", "عم", "مش", "اديش", "ايمتى"];
const ALGERIAN_EXCLUSIVE = ["راني", "راك", "راهو", "راها", "بزاف", "واش", "علاش", "شحال", "وقتاش", "ماشي", "تاع", "ديال", "دروك", "درك", "كاين", "ماكاينش"];

export function classifyAnswerError(params: {
  dialectId: DialectId;
  userAnswer: string;
  expectedArabic: string;
  expectedTranslit?: string;
  scriptMode: "arabic" | "latin" | "tiles";
}): ErrorDiagnosis {
  const { dialectId, userAnswer, expectedArabic, expectedTranslit, scriptMode } = params;
  const rawUser = userAnswer.trim();
  const normUser = normalizeArabicForComparison(rawUser);
  const normExp = normalizeArabicForComparison(expectedArabic);
  const userLower = rawUser.toLowerCase();
  const expLower = (expectedTranslit ?? "").toLowerCase();

  // 1. Fusha leak check
  for (const [marker, tip] of Object.entries(FUSHA_MARKERS)) {
    if (normUser.includes(marker) && !normExp.includes(marker)) {
      return {
        tag: "fusha_leak",
        title: "Fusha leak detected",
        explanation: tip,
        germanTip: "Wie Hochdeutsch im Kneipengespräch — klingt steif. Bleib im Dialekt!",
      };
    }
  }

  // 2. Cross-dialect leak check (Shami ↔ Algerian)
  if (dialectId === "shami") {
    const leaked = ALGERIAN_EXCLUSIVE.find((w) => normUser.split(" ").includes(w) && !normExp.includes(w));
    if (leaked) {
      return {
        tag: "dialect_leak",
        title: "Algerian word inside Shami",
        explanation: `You used "${leaked}", which is Algerian Darja — switch brain tracks back to Shami.`,
        germanTip: "Dialekte sauber trennen — sonst mischst du Beirut und Algier.",
      };
    }
  } else {
    const leaked = SHAMI_EXCLUSIVE.find((w) => normUser.split(" ").includes(w) && !normExp.includes(w));
    if (leaked) {
      return {
        tag: "dialect_leak",
        title: "Shami word inside Algerian Darja",
        explanation: `You used "${leaked}", which is Shami — Algerian Darja uses a different word here.`,
        germanTip: "Dialekte sauber trennen — in Algier klingt das sofort nach Osten.",
      };
    }
  }

  // 3. Algerian circumfix negation dropping final ش
  if (
    dialectId === "algerian" &&
    normExp.startsWith("ما") &&
    normExp.endsWith("ش") &&
    normUser.startsWith("ما") &&
    !normUser.endsWith("ش")
  ) {
    return {
      tag: "negation_sh_drop",
      title: "Missing closing ش",
      explanation: "Algerian Darja wraps negation with مَا ... ش (like French ne ... pas). Don't drop the final -ش!",
      germanTip: "Merkhilfe: genau wie französisches ne ... pas — die Klammer hinten schließen.",
    };
  }

  // 4. Shami vs Algerian present prefix mixup (ب- vs ن-)
  if (
    dialectId === "algerian" &&
    normExp.startsWith("ن") &&
    normUser.startsWith("ب") &&
    normExp.slice(1) === normUser.slice(1)
  ) {
    return {
      tag: "prefix_verb",
      title: "Wrong 1st-person prefix (ب vs ن)",
      explanation: "In Algerian Darja, 'I' in the present tense starts with ن- (e.g. نَحَبّ, نْدِير), not Shami ب-.",
    };
  }
  if (
    dialectId === "shami" &&
    normExp.startsWith("ب") &&
    normUser.startsWith("ن") &&
    normExp.slice(1) === normUser.slice(1)
  ) {
    return {
      tag: "prefix_verb",
      title: "Wrong 1st-person prefix (ن vs ب)",
      explanation: "In Shami, 'I' in the present tense starts with ب- (e.g. بِعْمِل, بِحِبّ); ن- means 'we'.",
    };
  }

  // 5. Word-tile reordering error (same words, wrong order)
  if (scriptMode === "tiles") {
    const uWords = normUser.split(" ").filter(Boolean).sort().join("|");
    const eWords = normExp.split(" ").filter(Boolean).sort().join("|");
    if (uWords === eWords && normUser !== normExp) {
      return {
        tag: "word_order",
        title: "Right words, wrong order",
        explanation: "You picked the right tiles — check RTL sentence order (Arabic reads right to left!).",
        germanTip: "Arabisch baut Sätze von rechts nach links — oft steht das Verb oder Pronomen ganz vorne.",
      };
    }
  }

  // 6. Arabic guttural/emphatic letter mixups
  const arabicPairs: Array<[string, string, ErrorTag, string, string]> = [
    ["ح", "ه", "guttural_mix", "ح vs ه mixup", "ح (7) is breathed sharply from the throat; ه (h) is soft like English 'hat'."],
    ["خ", "ح", "guttural_mix", "خ vs ح mixup", "خ (kh) scrapes like German 'Bach'; ح (7) is smooth throat friction."],
    ["ع", "ا", "guttural_mix", "Missed ع (3)", "ع is a real voiced consonant from deep in the throat — don't drop it to a plain vowel."],
    ["ص", "س", "emphatic_mix", "ص vs س emphatic contrast", "ص (S) pulls the tongue back with deeper vowel resonance than س (s)."],
    ["ط", "ت", "emphatic_mix", "ط vs ت emphatic contrast", "ط (T) is heavy/emphatic; ت (t) is light."],
    ["ض", "د", "emphatic_mix", "ض vs د emphatic contrast", "ض (D) is heavy/emphatic; د (d) is light."],
    ["ق", "ك", "guttural_mix", "ق vs ك contrast", "ق is deep uvular (or glottal ' / g depending on city); ك is ordinary k."],
  ];
  for (const [a, b, tag, title, explanation] of arabicPairs) {
    if (
      (normExp.includes(a) && normUser.includes(b) && normExp.replaceAll(a, b) === normUser) ||
      (normExp.includes(b) && normUser.includes(a) && normExp.replaceAll(b, a) === normUser)
    ) {
      return { tag, title, explanation };
    }
  }

  // 7. Arabizi doubled consonant / vowel length hints
  if (scriptMode === "latin" && expLower && userLower) {
    const stripVowels = (s: string) => s.replace(/[aeiou]/g, "");
    if (stripVowels(userLower) === stripVowels(expLower)) {
      return {
        tag: "vowel_length",
        title: "Close! Vowel length or color",
        explanation: `Your consonants are right. Target spelling: ${expectedTranslit}.`,
      };
    }
    const collapseDoubles = (s: string) => s.replace(/(.)\1+/g, "$1");
    if (collapseDoubles(userLower) === collapseDoubles(expLower)) {
      return {
        tag: "shadda_miss",
        title: "Watch the shadda (doubled consonant)",
        explanation: `A doubled consonant (ّ) changes meaning and rhythm. Target: ${expectedTranslit}.`,
      };
    }
  }

  // 8. Gender suffix hints (e.g., كيفك vs كيفكي, -ak/-ik, -o/-ha)
  if (
    (normExp.endsWith("ك") && normUser.endsWith("ك") && expLower.endsWith("ik") && userLower.endsWith("ak")) ||
    (normExp.endsWith("ها") && (normUser.endsWith("ه") || normUser.endsWith("و"))) ||
    (normExp.endsWith("ي") && normUser.endsWith("ك"))
  ) {
    return {
      tag: "gender_flip",
      title: "Gender / pronoun suffix mismatch",
      explanation: "Check who you're talking to or about (masculine -ak/-o vs feminine -ik/-ha).",
      germanTip: "Im Arabischen trägt sogar 'du' im Pronomensuffix ein Geschlecht.",
    };
  }

  return {
    tag: "vocab_recall",
    title: "Not quite — lock this one in",
    explanation: expectedTranslit
      ? `Target form: ${expectedArabic} (${expectedTranslit}). We'll bring it back sooner.`
      : `Target form: ${expectedArabic}. We'll bring it back sooner.`,
  };
}
