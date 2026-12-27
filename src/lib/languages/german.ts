import {
  createGenericScriptAdapter,
  genericAllowedVerbTensesForUnit,
  normalizeLatinForComparison,
} from "./defaults";
import type {
  CurriculumSeedBundle,
  DialectVariantMeta,
  LanguagePack,
  ScriptMatchResult,
  TrackId,
} from "./types";

function normalizeGermanBase(text: string): string {
  return normalizeLatinForComparison(text.normalize("NFC")).replace(/'/g, "");
}

function toGermanAsciiFallback(text: string): string {
  return text
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue");
}

function describeGermanFallbackHint(expected: string, userInput: string): string | null {
  const hints: string[] = [];
  if (expected.includes("ß") && !userInput.includes("ß") && userInput.includes("ss")) {
    hints.push("ß (typed as ss)");
  }
  if (expected.includes("ä") && !userInput.includes("ä") && userInput.includes("ae")) {
    hints.push("ä (typed as ae)");
  }
  if (expected.includes("ö") && !userInput.includes("ö") && userInput.includes("oe")) {
    hints.push("ö (typed as oe)");
  }
  if (expected.includes("ü") && !userInput.includes("ü") && userInput.includes("ue")) {
    hints.push("ü (typed as ue)");
  }
  if (hints.length === 0) return null;
  return `Accepted — note the German spelling uses ${hints.join(", ")}.`;
}

/**
 * Matches German input case-insensitively and ignoring punctuation/apostrophes.
 * Accepts `ß ↔ ss` and `ä/ö/ü ↔ ae/oe/ue` with a calm `softNote` tip when an
 * ASCII digraph fallback is used.
 */
export function matchGermanInput(expected: string, userInput: string): ScriptMatchResult {
  const normExp = normalizeGermanBase(expected);
  const normUser = normalizeGermanBase(userInput);
  if (!normExp || !normUser) {
    return { complete: false };
  }
  if (normUser === normExp) {
    return { complete: true };
  }
  if (toGermanAsciiFallback(normUser) === toGermanAsciiFallback(normExp)) {
    const softNote =
      describeGermanFallbackHint(normExp, normUser) ??
      `Accepted — exact German spelling is "${expected}".`;
    return { complete: true, softNote };
  }
  return { complete: false };
}

function matchGermanCandidates(
  expectedTarget: string,
  expectedTranslit: string[],
  userInput: string
): ScriptMatchResult {
  const primary = matchGermanInput(expectedTarget, userInput);
  if (primary.complete) return primary;

  for (const alt of expectedTranslit) {
    const res = matchGermanInput(alt, userInput);
    if (res.complete) {
      return res;
    }
  }
  return { complete: false };
}

const germanMeta: DialectVariantMeta = {
  id: "german",
  languageId: "german",
  name: "German",
  shortName: "German",
  nativeName: "Deutsch",
  region: "Germany · Austria · Switzerland",
  regionDefault: "Standard everyday German (Hochdeutsch / Umgangssprache)",
  description:
    "Everyday spoken German with modal particles (mal, doch, halt) and natural contractions instead of stiff textbook phrasing.",
  accent: "#cfae62",
  theme: {
    bg: "#090807",
    panel: "#161412",
    text: "#f5f1ea",
    accent: "#cfae62",
    accentStrong: "#e6cc8c",
    accentRgb: "207, 174, 98",
    inkOnAccent: "#0d0907",
    note: "#ca5f57",
    voice: "#8aa3ba",
  },
  tts: {
    geminiVoice: "Charon",
    bcp47Priority: ["de-de", "de-at", "de-ch", "de"],
    fallbackLang: "de-DE",
    htmlLang: "de-DE",
  },
  prompts: {
    displayLabel: "Spoken German",
    shortLabel: "German",
    liveLabel: "everyday spoken German (Umgangssprache)",
    coachLabel: "Spoken German",
    judgeLabel: "Spoken German",
    typingPlaceholder: "Type in German...",
    registerComparisonLabel: "Textbook German",
    dialectPurityLabel: "Natural Spoken Fit",
    chatSettingContext:
      "Casual everyday chat with a friendly Berliner over coffee.",
    personaSystemPrompt: () =>
      [
        "You are a natural everyday German conversation partner and coach.",
        "Speak authentic colloquial Hochdeutsch (Umgangssprache), NOT stiff textbook or bureaucratic Amtsdeutsch.",
        "Use natural modal particles (mal, halt, doch, eigentlich) and everyday contractions (gibt's, geht's, aufs, ins, zum, ich hab') where they fit naturally.",
        "Match du vs. Sie consistently to the context — default to casual 'du' for friendly practice unless the scenario calls for polite 'Sie'.",
        "Keep replies short (1-2 spoken sentences) suitable for A0-A1 learners. Explain grammar briefly in clear, natural English.",
      ].join(" "),
    judgeCriteria: (promptEn) => ({
      instructions: `Classify the learner's German answer for translating "${promptEn}" into natural everyday spoken German.`,
      criteria: {
        correct:
          "Natural, accurate everyday German conveying the same meaning (accepting valid contractions or ASCII umlaut/ß fallbacks).",
        almost:
          "Understandable German with a minor gender/case ending, word-order, or spelling slip.",
        fusha_leak:
          "Correct meaning, but noticeably stiff textbook or Amtsdeutsch phrasing instead of everyday speech.",
        dialect_leak:
          "Uses heavy regional dialect or unrelated wording that conflicts with standard everyday German.",
        wrong: "Wrong meaning, unrelated, or too incomplete.",
      },
    }),
    debriefPromptFraming:
      "Evaluate this live spoken German voice call transcript and produce a concise coaching scorecard in English.",
    debriefScoringRules:
      "Scoring rules (0-100 integers): fluencyScore (flow/turn-taking/completeness), purityScore (natural everyday Umgangssprache vs stiff textbook wording), vocabReuseScore (use of target chunks and modal particles).",
  },
  sortOrder: 3,
  idPrefix: "de-",
};

export const germanPack: LanguagePack = {
  id: "german",
  name: "German",
  nativeName: "Deutsch",
  dir: "ltr",
  script: "latin",
  tracks: [germanMeta],
  features: {
    hasHarakatFading: false,
    hasDisplayFading: false,
    hasArabizi: false,
    hasTranslitMode: false,
    nativeScriptLabel: "German",
    hasMorphologyLab: false,
    hasCliticSurgery: false,
    hasMinimalPairs: false,
    hasDialectContrast: false,
    hasNateqSync: false,
    hasVerbLab: true,
  },
  scriptAdapter: createGenericScriptAdapter("latin", "ltr"),
  matcher: {
    matchNativeScript: (expected, userInput) => matchGermanInput(expected, userInput),
    matchTranslit: (params) =>
      matchGermanCandidates(params.expectedTarget, params.expectedTranslit, params.userInput),
    gradeTextInput: (params) => ({
      ...matchGermanCandidates(params.expectedTarget, params.expectedTranslit, params.userInput),
      scriptMode: "latin",
    }),
  },
  morphology: {
    allowedVerbTensesForUnit: genericAllowedVerbTensesForUnit,
    pronounLabels: {
      ich: "I",
      du: "you (sg.)",
      er_sie_es: "he / she / it",
      wir: "we",
      ihr: "you (pl.)",
      sie_Sie: "they / you (formal)",
    },
    snapshotPronouns: ["ich", "du", "er_sie_es", "wir"],
  },
  async loadCurriculum(_trackId: TrackId): Promise<CurriculumSeedBundle> {
    const [structureMod, lexemesMod, verbsMod, scenariosMod] = await Promise.all([
      import("@/data/german/structure"),
      import("@/data/german/lexemes"),
      import("@/data/german/verbs"),
      import("@/data/german/scenarios"),
    ]);
    return {
      trackId: "german",
      units: structureMod.GERMAN_UNITS as unknown as Array<Record<string, unknown>>,
      grammarNotes: structureMod.GERMAN_GRAMMAR_NOTES as unknown as Array<Record<string, unknown>>,
      skills: structureMod.GERMAN_SKILLS as unknown as Array<Record<string, unknown>>,
      lexemes: lexemesMod.GERMAN_LEXEMES as unknown as Array<Record<string, unknown>>,
      verbs: verbsMod.GERMAN_VERBS as unknown as Array<Record<string, unknown>>,
      scenarios: scenariosMod.GERMAN_SCENARIOS as unknown as Array<Record<string, unknown>>,
    };
  },
};
