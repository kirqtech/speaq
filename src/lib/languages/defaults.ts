import type {
  DiagnosticsAdapter,
  ErrorDiagnosis,
  ScriptAdapter,
  ScriptKind,
  ScriptMatchResult,
  TextDirection,
  TrackId,
  VerbTenseKey,
} from "./types";

/**
 * Generic, language-agnostic fallbacks used whenever a LanguagePack omits
 * optional `diagnostics`, `phonology`, or `morphology` hooks.
 */

export const GENERIC_ERROR_TAG_LABELS: Record<string, string> = {
  word_order: "Word order",
  vocab_recall: "Recall gap",
  gender_flip: "Grammatical gender",
  prefix_verb: "Verb conjugation",
  suffix_pronoun: "Pronoun endings",
  vowel_length: "Spelling / vowel length",
  dialect_leak: "Register / variant mix",
  other: "General slip",
};

export const GENERIC_ERROR_TAG_TIPS: Record<string, string> = {
  word_order: "Check the phrase order and rebuild the sentence step by step.",
  vocab_recall: "Pause a second before revealing — retrieving the word strengthens it.",
  gender_flip: "Check the gender of the noun or subject and match the ending.",
  prefix_verb: "Check who is doing the action and match the verb ending or prefix.",
  suffix_pronoun: "Match the pronoun form to the person you mean.",
  vowel_length: "Compare your spelling carefully with the target form.",
  dialect_leak: "Double-check you're using this track's everyday spoken phrasing.",
  other: "Compare your answer letter by letter with the spoken form.",
};

export function stripLatinDiacritics(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const TILE_EDGE_PUNCT_RE =
  /^[.,!?;:"'()[\]{}…„“”«»—–،؛؟]+|[.,!?;:"'()[\]{}…„“”«»—–،؛؟]+$/g;

export function normalizeLatinForComparison(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'()[\]{}…„“”«»—–]/g, "")
    .replace(/\s+/g, " ");
}

export function tokenizeWhitespace(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function tokenizeTiles(text: string): string[] {
  return tokenizeWhitespace(text)
    .map((t) => t.replace(TILE_EDGE_PUNCT_RE, ""))
    .filter(Boolean);
}

export function matchLatinNormalized(
  expected: string,
  userInput: string
): ScriptMatchResult {
  const normExp = normalizeLatinForComparison(expected);
  const normUser = normalizeLatinForComparison(userInput);
  if (!normExp || !normUser) {
    return { complete: false };
  }
  if (normUser === normExp) {
    return { complete: true };
  }
  if (stripLatinDiacritics(normUser) === stripLatinDiacritics(normExp)) {
    return {
      complete: true,
      softNote: `Close! Watch the exact diacritics: ${expected}`,
    };
  }
  return { complete: false };
}

export function genericClassifyAnswerError(params: {
  trackId: TrackId;
  userAnswer: string;
  expectedTarget: string;
  expectedTranslit?: string;
  scriptMode: "arabic" | "latin" | "tiles";
}): ErrorDiagnosis {
  const { userAnswer, expectedTarget, expectedTranslit, scriptMode } = params;
  const normUser = normalizeLatinForComparison(userAnswer);
  const normExp = normalizeLatinForComparison(expectedTarget);

  if (scriptMode === "tiles") {
    const uWords = normUser.split(" ").filter(Boolean).sort().join("|");
    const eWords = normExp.split(" ").filter(Boolean).sort().join("|");
    if (uWords === eWords && normUser !== normExp) {
      return {
        tag: "word_order",
        title: "Right words, wrong order",
        explanation: "You picked the right tiles — check the sentence order.",
      };
    }
  }

  return {
    tag: "vocab_recall",
    title: "Not quite — lock this one in",
    explanation: expectedTranslit
      ? `Target form: ${expectedTarget} (${expectedTranslit}). We'll bring it back sooner.`
      : `Target form: ${expectedTarget}. We'll bring it back sooner.`,
  };
}

export function genericErrorTagsForGrammarTag(
  grammarTag: string | null | undefined
): string[] {
  if (!grammarTag) return [];
  const key = grammarTag.trim().toLowerCase();
  if (key.includes("verb") || key.includes("present") || key.includes("past")) {
    return ["prefix_verb"];
  }
  if (key.includes("suffix") || key.includes("poss") || key.includes("pron")) {
    return ["suffix_pronoun", "gender_flip"];
  }
  if (key.includes("gend")) return ["gender_flip"];
  if (key.includes("order")) return ["word_order"];
  return [];
}

export function genericAllowedVerbTensesForUnit(unitNumber: number): VerbTenseKey[] {
  const u = Number.isFinite(unitNumber) ? Math.max(0, Math.floor(unitNumber)) : 0;
  if (u <= 2) return ["present"];
  if (u <= 9) return ["present", "negatedPresent"];
  return ["present", "negatedPresent", "past", "negatedPast"];
}

export function createGenericDiagnosticsAdapter(): DiagnosticsAdapter {
  return {
    classifyAnswerError: genericClassifyAnswerError,
    errorTagsForGrammarTag: genericErrorTagsForGrammarTag,
    errorTagLabels: GENERIC_ERROR_TAG_LABELS,
    errorTagTips: GENERIC_ERROR_TAG_TIPS,
  };
}

export function createGenericScriptAdapter(
  script: ScriptKind,
  dir: TextDirection
): ScriptAdapter {
  const wordCharRegex =
    script === "cyrillic"
      ? /[\u0400-\u04FF]/
      : script === "arabic"
        ? /[\u0600-\u06FF]/
        : /[\p{L}\p{M}]/u;

  return {
    script,
    dir,
    hasNonLatinScript: (text: string) =>
      script === "cyrillic"
        ? /[\u0400-\u04FF]/.test(text)
        : /[\u0600-\u06FF]/.test(text),
    stripDiacritics: stripLatinDiacritics,
    normalizeForComparison: normalizeLatinForComparison,
    tokenizeSentence: tokenizeWhitespace,
    tokenizeTiles,
    wordCharRegex,
  };
}
