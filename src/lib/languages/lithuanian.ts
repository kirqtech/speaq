import {
  createGenericScriptAdapter,
  genericAllowedVerbTensesForUnit,
  normalizeLatinForComparison,
  stripLatinDiacritics,
} from "./defaults";
import { getLanguageMeta, getTrackMeta } from "./meta-registry";
import type {
  CurriculumSeedBundle,
  DialectVariantMeta,
  LanguagePack,
  ScriptMatchResult,
  TrackId,
} from "./types";

const LITHUANIAN_DIACRITICS = ["ą", "č", "ę", "ė", "į", "š", "ų", "ū", "ž"] as const;

const DIACRITIC_QUALITY_HINTS: Record<string, string> = {
  ą: "ą (long nasal-origin a)",
  č: "č (ch)",
  ę: "ę (long open e)",
  ė: "ė (long tight e)",
  į: "į (long i)",
  š: "š (sh)",
  ų: "ų (long u)",
  ū: "ū (long u)",
  ž: "ž (soft zh)",
};

function describeMissingLithuanianDiacritics(expected: string, userInput: string): string | null {
  const expNfc = expected.normalize("NFC").toLowerCase();
  const userNfc = userInput.normalize("NFC").toLowerCase();
  const missing: string[] = [];
  for (const ch of LITHUANIAN_DIACRITICS) {
    if (expNfc.includes(ch) && !userNfc.includes(ch)) {
      missing.push(DIACRITIC_QUALITY_HINTS[ch] ?? ch);
    }
  }
  if (missing.length === 0) return null;
  return `Accepted — watch the diacritics (they mark length/sound): ${missing.join(", ")}.`;
}

/**
 * Matches Lithuanian input with canonical NFC lowercase diacritics
 * (`ą č ę ė į š ų ū ž`). Accepts stripped-diacritic ASCII fallback with a
 * calm `softNote` reminding the learner which diacritics are expected.
 */
export function matchLithuanianInput(expected: string, userInput: string): ScriptMatchResult {
  const normExp = normalizeLatinForComparison(expected.normalize("NFC"));
  const normUser = normalizeLatinForComparison(userInput.normalize("NFC"));
  if (!normExp || !normUser) {
    return { complete: false };
  }
  if (normUser === normExp) {
    return { complete: true };
  }
  if (stripLatinDiacritics(normUser) === stripLatinDiacritics(normExp)) {
    const softNote =
      describeMissingLithuanianDiacritics(normExp, normUser) ??
      `Accepted — exact Lithuanian spelling is "${expected}".`;
    return { complete: true, softNote };
  }
  return { complete: false };
}

function matchLithuanianCandidates(
  expectedTarget: string,
  expectedTranslit: string[],
  userInput: string
): ScriptMatchResult {
  const primary = matchLithuanianInput(expectedTarget, userInput);
  if (primary.complete) return primary;

  for (const alt of expectedTranslit) {
    const res = matchLithuanianInput(alt, userInput);
    if (res.complete) return res;
  }
  return { complete: false };
}

const { dir: _ltDir, script: _ltScript, features: _ltFeatures, ...lithuanianMetaBase } = getTrackMeta("lithuanian");

const lithuanianMeta: DialectVariantMeta = {
  ...lithuanianMetaBase,
  prompts: {
    displayLabel: "Spoken Lithuanian",
    shortLabel: "Lithuanian",
    liveLabel: "everyday spoken Lithuanian (Vilnius neutral)",
    coachLabel: "Spoken Lithuanian",
    judgeLabel: "Spoken Lithuanian",
    typingPlaceholder: "Type in Lithuanian...",
    registerComparisonLabel: "Formal Written Lithuanian",
    dialectPurityLabel: "Natural Spoken Fit",
    chatSettingContext:
      "Casual everyday chat with a friendly Vilnius local over coffee.",
    personaSystemPrompt: () =>
      [
        "You are a natural everyday Lithuanian conversation partner and coach (Vilnius / standard spoken Lithuanian).",
        "Use natural spoken phrasing with accurate case endings (e.g. genitive 'Galima kavos?'), natural tu vs. jūs register, and everyday particles (tai, šiaip, gi) instead of stiff written participial style.",
        "Always write full, accurate Lithuanian diacritics (ą č ę ė į š ų ū ž).",
        "Keep replies short (1-2 spoken sentences) suitable for A0-A1 learners. Explain case endings and diacritics briefly in clear, natural English.",
      ].join(" "),
    judgeCriteria: (promptEn) => ({
      instructions: `Classify the learner's Lithuanian answer for translating "${promptEn}" into natural everyday spoken Lithuanian.`,
      criteria: {
        correct:
          "Natural, accurate Lithuanian conveying the same meaning (exact diacritics preferred; ASCII fallback accepted with gentle reminder).",
        almost:
          "Understandable Lithuanian with a minor case ending, register (tu vs jūs), or diacritic slip.",
        fusha_leak:
          "Correct meaning, but overly stiff written or participial style instead of everyday spoken Lithuanian.",
        dialect_leak:
          "Uses another Baltic/Slavic language's wording or non-standard calque instead of natural Lithuanian.",
        wrong: "Wrong meaning, unrelated, or too incomplete.",
      },
    }),
    debriefPromptFraming:
      "Evaluate this live spoken Lithuanian voice call transcript and produce a concise coaching scorecard in English.",
    debriefScoringRules:
      "Scoring rules (0-100 integers): fluencyScore (flow/turn-taking/completeness), purityScore (natural spoken Lithuanian with accurate cases and diacritics), vocabReuseScore (use of target phrases and everyday particles).",
  },
};

export const lithuanianPack: LanguagePack = {
  id: "lithuanian",
  name: "Lithuanian",
  nativeName: "Lietuvių",
  dir: "ltr",
  script: "latin",
  tracks: [lithuanianMeta],
  features: getLanguageMeta("lithuanian").features,
  scriptAdapter: createGenericScriptAdapter("latin", "ltr"),
  matcher: {
    matchNativeScript: (expected, userInput) => matchLithuanianInput(expected, userInput),
    matchTranslit: (params) =>
      matchLithuanianCandidates(params.expectedTarget, params.expectedTranslit, params.userInput),
    gradeTextInput: (params) => ({
      ...matchLithuanianCandidates(params.expectedTarget, params.expectedTranslit, params.userInput),
      scriptMode: "latin",
    }),
  },
  morphology: {
    allowedVerbTensesForUnit: genericAllowedVerbTensesForUnit,
    pronounLabels: {
      as: "I",
      tu: "you (sg.)",
      jis_ji: "he / she",
      mes: "we",
      jus: "you (pl. / polite)",
      jie_jos: "they",
    },
    snapshotPronouns: ["as", "tu", "jis_ji", "mes"],
  },
  async loadCurriculum(_trackId: TrackId): Promise<CurriculumSeedBundle> {
    const [structureMod, lexemesMod, verbsMod, scenariosMod] = await Promise.all([
      import("@/data/lithuanian/structure"),
      import("@/data/lithuanian/lexemes"),
      import("@/data/lithuanian/verbs"),
      import("@/data/lithuanian/scenarios"),
    ]);
    return {
      trackId: "lithuanian",
      units: structureMod.LITHUANIAN_UNITS as unknown as Array<Record<string, unknown>>,
      grammarNotes: structureMod.LITHUANIAN_GRAMMAR_NOTES as unknown as Array<Record<string, unknown>>,
      skills: structureMod.LITHUANIAN_SKILLS as unknown as Array<Record<string, unknown>>,
      lexemes: lexemesMod.LITHUANIAN_LEXEMES as unknown as Array<Record<string, unknown>>,
      verbs: verbsMod.LITHUANIAN_VERBS as unknown as Array<Record<string, unknown>>,
      scenarios: scenariosMod.LITHUANIAN_SCENARIOS as unknown as Array<Record<string, unknown>>,
    };
  },
};
