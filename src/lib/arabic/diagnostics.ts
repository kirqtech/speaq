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

/**
 * Bridges curriculum `grammarTag` values (in Shami & Darja lexemes) directly to
 * diagnostic `ErrorTag`s so adaptive weakness scoring & error curing stay live.
 */
export const GRAMMAR_TAG_TO_ERROR_TAGS: Record<string, ErrorTag[]> = {
  "b-present": ["prefix_verb"],
  "present_n": ["prefix_verb"],
  "present-prefix": ["prefix_verb"],
  "progressive": ["prefix_verb"],
  "negation": ["negation_sh_drop", "fusha_leak"],
  "negation_mash": ["negation_sh_drop"],
  "negation-sh": ["negation_sh_drop"],
  "pseudo-verb": ["suffix_pronoun", "gender_flip"],
  "pseudo_verb": ["suffix_pronoun", "gender_flip"],
  "copula_rani": ["suffix_pronoun", "gender_flip"],
  "possessive": ["suffix_pronoun", "gender_flip"],
  "suffix_pronoun": ["suffix_pronoun", "gender_flip"],
  "gender": ["gender_flip"],
  "idafa": ["word_order"],
  "sun_letter": ["shadda_miss"],
  "emphatic": ["emphatic_mix"],
  "guttural": ["guttural_mix"],
  "false_friend": ["dialect_leak"],
  "question": ["fusha_leak", "dialect_leak"],
  "future": ["fusha_leak", "dialect_leak"],
};

export function errorTagsForGrammarTag(grammarTag: string | null | undefined): ErrorTag[] {
  if (!grammarTag) return [];
  const key = grammarTag.trim().toLowerCase();
  if (key in GRAMMAR_TAG_TO_ERROR_TAGS) return GRAMMAR_TAG_TO_ERROR_TAGS[key]!;
  if (key.includes("neg")) return ["negation_sh_drop"];
  if (key.includes("verb") || key.includes("present") || key.includes("past")) return ["prefix_verb"];
  if (key.includes("suffix") || key.includes("poss") || key.includes("pron")) return ["suffix_pronoun", "gender_flip"];
  if (key.includes("gend")) return ["gender_flip"];
  if (key.includes("order")) return ["word_order"];
  if (key.includes("sun") || key.includes("shadda")) return ["shadda_miss"];
  return [];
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
const ALGERIAN_EXCLUSIVE = ["راني", "راك", "راهو", "راها", "بزاف", "واش", "علاش", "شحال", "وقتاش", "ماشي", "تاع", "دروك", "درك", "دركا", "كاين", "ماكاينش"];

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
        explanation: `You used "${leaked}", which is Algerian Darja — switch back to Shami.`,
      };
    }
  } else {
    const leaked = SHAMI_EXCLUSIVE.find((w) => normUser.split(" ").includes(w) && !normExp.includes(w));
    if (leaked) {
      return {
        tag: "dialect_leak",
        title: "Shami word inside Algerian Darja",
        explanation: `You used "${leaked}", which is Shami — Algerian Darja uses a different word here.`,
      };
    }
  }

  // 3. Circumfix negation dropping final ش (supports multi-word phrases!)
  const expWords = normExp.split(" ").filter(Boolean);
  const userWords = normUser.split(" ").filter(Boolean);
  const expHasMaSh = expWords.some((w, i) => w === "ما" && expWords.slice(i + 1).some((nw) => nw.endsWith("ش"))) ||
    (normExp.startsWith("ما") && normExp.endsWith("ش"));
  const userHasMa = userWords.includes("ما") || normUser.startsWith("ما");
  const userHasSh = userWords.some((w) => w.endsWith("ش"));
  if (dialectId === "algerian" && expHasMaSh && userHasMa && !userHasSh) {
    return {
      tag: "negation_sh_drop",
      title: "Missing closing ش",
      explanation: "Algerian Darja wraps negation with مَا ... ش (like French ne ... pas). Close the bracket with -ش!",
    };
  }
  if (dialectId === "shami" && normUser.includes("ما") && userHasSh && !expHasMaSh) {
    return {
      tag: "negation_sh_drop",
      title: "Shami doesn't wrap -ش",
      explanation: "In urban Shami, negate verbs with plain مَا (no trailing -ش) and nouns/adjectives with مِش.",
    };
  }

  // 4. Shami vs Algerian present prefix mixup (ب- vs ن-, Arabic AND Arabizi!)
  if (
    dialectId === "algerian" &&
    ((normExp.startsWith("ن") && normUser.startsWith("ب") && normExp.slice(1) === normUser.slice(1)) ||
      (scriptMode === "latin" && expLower.startsWith("n") && userLower.startsWith("b") && expLower.slice(1) === userLower.slice(1)))
  ) {
    return {
      tag: "prefix_verb",
      title: "Wrong 1st-person prefix (b vs n)",
      explanation: "In Algerian Darja, 'I' in the present tense starts with ن- (n-), not Shami ب- (b-).",
    };
  }
  if (
    dialectId === "shami" &&
    ((normExp.startsWith("ب") && normUser.startsWith("ن") && normExp.slice(1) === normUser.slice(1)) ||
      (scriptMode === "latin" && expLower.startsWith("b") && userLower.startsWith("n") && expLower.slice(1) === userLower.slice(1)))
  ) {
    return {
      tag: "prefix_verb",
      title: "Wrong 1st-person prefix (n vs b)",
      explanation: "In Shami, 'I' in the present tense starts with ب- (b-); ن- (n-) means 'we'.",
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
        explanation: "You picked the right tiles — check RTL sentence order (Arabic reads right to left).",
      };
    }
  }

  // 6. Arabic guttural/emphatic letter mixups
  const arabicPairs: Array<[string, string, ErrorTag, string, string]> = [
    ["ح", "ه", "guttural_mix", "ح vs ه mixup", "ح (7) is breathed sharply from the throat; ه (h) is soft like English 'hat'."],
    ["خ", "ح", "guttural_mix", "خ vs ح mixup", "خ (kh) scrapes like 'loch'; ح (7) is smooth throat friction."],
    ["ع", "ا", "guttural_mix", "Missed ع (3)", "ع is a voiced consonant from deep in the throat — don't drop it to a plain vowel."],
    ["ص", "س", "emphatic_mix", "ص vs س emphatic contrast", "ص (S) pulls the tongue back with deeper vowel resonance than س (s)."],
    ["ط", "ت", "emphatic_mix", "ط vs ت emphatic contrast", "ط (T) is heavy/emphatic; ت (t) is light."],
    ["ض", "د", "emphatic_mix", "ض vs د emphatic contrast", "ض (D) is heavy/emphatic; د (d) is light."],
    ["ق", "ك", "guttural_mix", "ق vs ك contrast", "ق is deep uvular (or glottal ' / g depending on dialect); ك is ordinary k."],
  ];
  for (const [a, b, tag, title, explanation] of arabicPairs) {
    if (
      (normExp.includes(a) && normUser.includes(b) && normExp.replaceAll(a, b) === normUser) ||
      (normExp.includes(b) && normUser.includes(a) && normExp.replaceAll(b, a) === normUser)
    ) {
      return { tag, title, explanation };
    }
  }

  // 7. Arabizi guttural, doubled consonant, vowel length & gender hints
  if (scriptMode === "latin" && expLower && userLower) {
    if (
      (expLower.includes("7") && userLower.includes("h") && expLower.replaceAll("7", "h") === userLower) ||
      (expLower.includes("kh") && userLower.includes("h") && expLower.replaceAll("kh", "h") === userLower) ||
      (expLower.includes("3") && !userLower.includes("3") && expLower.replaceAll("3", "") === userLower)
    ) {
      return {
        tag: "guttural_mix",
        title: "Watch the throat letter",
        explanation: `7 = ح (sharp h), 3 = ع (deep voiced), kh = خ (raspy). Target: ${expectedTranslit}.`,
      };
    }
    const stripVowels = (s: string) => s.replace(/[aeiou]/g, "");
    if (stripVowels(userLower) === stripVowels(expLower)) {
      return {
        tag: "vowel_length",
        title: "Close — vowel length or color",
        explanation: `Your consonants are right. Target spelling: ${expectedTranslit}.`,
      };
    }
    const collapseDoubles = (s: string) => s.replace(/(.)\1+/g, "$1");
    if (collapseDoubles(userLower) === collapseDoubles(expLower)) {
      return {
        tag: "shadda_miss",
        title: "Watch the shadda (doubled consonant)",
        explanation: `A doubled consonant changes rhythm and meaning. Target: ${expectedTranslit}.`,
      };
    }
  }

  // 8. Gender suffix hints (e.g., -ak/-ik inside phrases, enta/enti, rak/raki, -o/-ha)
  const genderSwap =
    (expLower.includes("ik") && userLower.includes("ak") && expLower.replace("ik", "ak") === userLower) ||
    (expLower.includes("ak") && userLower.includes("ik") && expLower.replace("ak", "ik") === userLower) ||
    (expLower.includes("enti") && userLower.includes("enta")) ||
    (expLower.includes("raki") && userLower.includes("rak")) ||
    (normExp.endsWith("ها") && (normUser.endsWith("ه") || normUser.endsWith("و"))) ||
    (normExp.endsWith("ي") && normUser.endsWith("ك"));
  if (genderSwap) {
    return {
      tag: "gender_flip",
      title: "Gender / pronoun suffix mismatch",
      explanation: "Check who you're talking to or about (masculine -ak/-o vs feminine -ik/-ha).",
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
