import type { DialectId } from "@/db/schema";
import { normalizeArabicForComparison } from "./translit";
import {
  ALGERIAN_EXCLUSIVE,
  FUSHA_MARKERS,
  SHAMI_EXCLUSIVE,
  hasWholeArabicPhrase,
} from "./phonology";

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

/**
 * Optimal string alignment (restricted Damerau-Levenshtein) distance between two strings.
 * Counts insertions, deletions, substitutions, and adjacent transpositions.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i]![0] = i;
  for (let j = 0; j <= n; j += 1) dp[0]![j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + cost);
      }
      dp[i]![j] = val;
    }
  }
  return dp[m]![n]!;
}

export function classifyAnswerError(params: {
  dialectId: DialectId;
  userAnswer: string;
  expectedArabic: string;
  expectedTranslit?: string;
  scriptMode: "arabic" | "latin" | "tiles";
}): ErrorDiagnosis {
  const { dialectId, userAnswer, expectedArabic, expectedTranslit, scriptMode } = params;
  // Unwrap `|`-joined morpheme strings produced by morphology_snap / clitic_surgery
  const rawUser = userAnswer.trim().replaceAll("|", " ").replace(/\s+/g, " ");
  const rawExp = expectedArabic.trim().replaceAll("|", " ").replace(/\s+/g, " ");
  const normUser = normalizeArabicForComparison(rawUser);
  const normExp = normalizeArabicForComparison(rawExp);
  const userLower = rawUser.toLowerCase();
  const expLower = (expectedTranslit ?? "").toLowerCase();

  // 1. Fusha leak check (whole-token / phrase boundary matching avoids false positives like اين in كاين or هل in اهلا)
  for (const [marker, tip] of Object.entries(FUSHA_MARKERS)) {
    if (hasWholeArabicPhrase(normUser, marker) && !hasWholeArabicPhrase(normExp, marker)) {
      return {
        tag: "fusha_leak",
        title: "Fusha leak detected",
        explanation: tip,
      };
    }
  }

  // 2. Cross-dialect leak check (Shami ↔ Algerian; shared words like راح are never flagged)
  if (dialectId === "shami") {
    const leaked = ALGERIAN_EXCLUSIVE.find(
      (w) => hasWholeArabicPhrase(normUser, w) && !hasWholeArabicPhrase(normExp, w)
    );
    if (leaked) {
      return {
        tag: "dialect_leak",
        title: "Algerian word inside Shami",
        explanation: `You used "${leaked}", which is Algerian Darja — switch back to Shami.`,
      };
    }
  } else {
    const leaked = SHAMI_EXCLUSIVE.find(
      (w) => hasWholeArabicPhrase(normUser, w) && !hasWholeArabicPhrase(normExp, w)
    );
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

  // 7. Gender / pronoun suffix hints BEFORE Arabizi vowel_length (otherwise
  //    biddak/biddik, 3andak/3andik, keefak/keefik collapse to vowel_length!)
  const genderSwap =
    (expLower.includes("ik") && userLower.includes("ak") && expLower.replaceAll("ik", "ak") === userLower) ||
    (expLower.includes("ak") && userLower.includes("ik") && expLower.replaceAll("ak", "ik") === userLower) ||
    (/\benti\b/.test(expLower) && /\benta\b/.test(userLower)) ||
    (/\benta\b/.test(expLower) && /\benti\b/.test(userLower)) ||
    (/\braki\b/.test(expLower) && /\brak\b/.test(userLower)) ||
    (/\brak\b/.test(expLower) && /\braki\b/.test(userLower)) ||
    (normExp.endsWith("ها") && (normUser.endsWith("ه") || normUser.endsWith("و")));
  if (genderSwap) {
    return {
      tag: "gender_flip",
      title: "Gender / pronoun suffix mismatch",
      explanation: "Check who you're talking to or about (masculine -ak/-o vs feminine -ik/-ha).",
    };
  }

  // 8. Arabizi guttural, vowel length & doubled consonant hints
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

  // 9. Friendly typo proximity check via Damerau-Levenshtein
  const compareUser = scriptMode === "latin" && expLower ? userLower : normUser;
  const compareExp = scriptMode === "latin" && expLower ? expLower : normExp;
  const maxTypoDist = compareExp.length >= 6 ? 2 : 1;
  if (compareUser.length >= 2 && compareExp.length >= 2) {
    const dist = damerauLevenshtein(compareUser, compareExp);
    if (dist > 0 && dist <= maxTypoDist) {
      return {
        tag: "vocab_recall",
        title: `Close — just ${dist} character${dist === 1 ? "" : "s"} off!`,
        explanation: expectedTranslit
          ? `Target form: ${expectedArabic} (${expectedTranslit}).`
          : `Target form: ${expectedArabic}.`,
      };
    }
  }

  return {
    tag: "vocab_recall",
    title: "Not quite — lock this one in",
    explanation: expectedTranslit
      ? `Target form: ${expectedArabic} (${expectedTranslit}). We'll bring it back sooner.`
      : `Target form: ${expectedArabic}. We'll bring it back sooner.`,
  };
}
