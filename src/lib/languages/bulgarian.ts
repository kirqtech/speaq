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

const CYRILLIC_RE = /[\u0400-\u04FF]/;
const COMBINING_ACUTE_RE = /\u0301/g;

/**
 * Strips combining acute stress marks (`\u0301`) while preserving NFC Cyrillic.
 */
export function stripBulgarianStress(text: string): string {
  return text.normalize("NFC").replace(COMBINING_ACUTE_RE, "");
}

function normalizeBulgarianCyrillic(text: string): string {
  return normalizeLatinForComparison(stripBulgarianStress(text));
}

const BG_2009_MAP: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sht",
  ъ: "a",
  ь: "y",
  ю: "yu",
  я: "ya",
};

/**
 * Official 2009 Bulgarian streamlined transliteration (lowercased, stress-stripped).
 */
export function transliterateBulgarian(text: string): string {
  const clean = stripBulgarianStress(text).toLowerCase();
  let out = "";
  for (const ch of clean) {
    out += BG_2009_MAP[ch] ?? ch;
  }
  return out;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BG_TRANSLIT_VARIANT_PARTS: Record<string, string> = {
  щ: "(?:sht|shch)",
  ж: "(?:zh|j)",
  й: "(?:y|i)",
  ъ: "(?:a|u|ă)",
};

/**
 * Builds a strict regex anchored to the actual Cyrillic `expectedTarget` so
 * learner variants (`ъ: a/u/ă`, `й: y/i`, `щ: sht/shch`, `ж: zh/j`) are only
 * accepted at positions where those exact Cyrillic letters occur — never
 * collapsing unrelated vowels/consonants (e.g. `bat` must not match `but`).
 */
function buildBulgarianTranslitVariantRegex(expectedTarget: string): RegExp | null {
  const clean = stripBulgarianStress(expectedTarget).toLowerCase();
  if (!clean) return null;

  let pattern = "";
  for (const ch of clean) {
    const variantPart = BG_TRANSLIT_VARIANT_PARTS[ch];
    const mapped = BG_2009_MAP[ch];
    if (variantPart !== undefined) {
      pattern += variantPart;
    } else if (mapped !== undefined) {
      pattern += escapeRegExp(mapped);
    } else if (/[.,!?;:"'()[\]{}…„“”«»—–]/.test(ch)) {
      continue;
    } else if (/\s/.test(ch)) {
      pattern += "\\s+";
    } else {
      pattern += escapeRegExp(ch);
    }
  }

  return pattern ? new RegExp(`^${pattern.trim()}$`) : null;
}

function matchBulgarianCyrillic(expected: string, userInput: string): ScriptMatchResult {
  const normExp = normalizeBulgarianCyrillic(expected);
  const normUser = normalizeBulgarianCyrillic(userInput);
  if (!normExp || !normUser) return { complete: false };
  return { complete: normExp === normUser };
}

function matchBulgarianTranslit(
  expectedTarget: string,
  expectedTranslit: string[],
  userInput: string
): ScriptMatchResult {
  const normUser = normalizeLatinForComparison(userInput);
  if (!normUser) return { complete: false };

  const canonical = normalizeLatinForComparison(transliterateBulgarian(expectedTarget));
  const candidates = [
    canonical,
    ...expectedTranslit.map((t) => normalizeLatinForComparison(t)),
  ].filter(Boolean);

  if (candidates.includes(normUser)) {
    if (normUser === canonical) {
      return { complete: true };
    }
    return {
      complete: true,
      softNote: `Accepted — standard 2009 transliteration is "${canonical}".`,
    };
  }

  const variantRe = buildBulgarianTranslitVariantRegex(expectedTarget);
  if (variantRe && variantRe.test(normUser)) {
    return {
      complete: true,
      softNote: `Accepted — standard 2009 transliteration is "${canonical}" (ъ→a, й→y, щ→sht, ж→zh).`,
    };
  }

  return { complete: false };
}

const bulgarianMeta: DialectVariantMeta = {
  id: "bulgarian",
  languageId: "bulgarian",
  name: "Bulgarian",
  shortName: "Bulgarian",
  nativeName: "Български",
  region: "Sofia · Plovdiv · Varna",
  regionDefault: "Urban Sofia / standard spoken Bulgarian",
  description:
    "Everyday spoken Bulgarian with Cyrillic + 2009 Latin transliteration, postposed definite articles, and да-clauses.",
  accent: "#5ca37e",
  theme: {
    bg: "#070908",
    panel: "#111613",
    text: "#f5f1ea",
    accent: "#5ca37e",
    accentStrong: "#8ec7a8",
    accentRgb: "92, 163, 126",
    inkOnAccent: "#0d0907",
    note: "#cb5f64",
    voice: "#b8c2c7",
  },
  tts: {
    geminiVoice: "Aoede",
    bcp47Priority: ["bg-bg", "bg"],
    fallbackLang: "bg-BG",
    htmlLang: "bg-BG",
  },
  prompts: {
    displayLabel: "Spoken Bulgarian",
    shortLabel: "Bulgarian",
    liveLabel: "everyday urban Bulgarian (Sofia / standard spoken)",
    coachLabel: "Spoken Bulgarian",
    judgeLabel: "Spoken Bulgarian",
    typingPlaceholder: "Type in Bulgarian (Cyrillic or Latin)...",
    registerComparisonLabel: "Stiff / Bookish Bulgarian",
    dialectPurityLabel: "Natural Spoken Fit",
    chatSettingContext:
      "Casual everyday chat with a friendly Sofia local at a neighborhood café.",
    personaSystemPrompt: () =>
      [
        "You are a natural everyday Bulgarian conversation partner and coach (Sofia / standard urban speech).",
        "Use natural spoken Bulgarian: postposed definite articles (-ът/-та/-то/-те), да-clauses instead of infinitives, and everyday particles (май, нали, всъщност).",
        "Match polite 'вие' vs. casual 'ти' cleanly to the context.",
        "Keep replies short (1-2 spoken sentences) suitable for A0-A1 learners. Pair Cyrillic with 2009 streamlined Latin transliteration (ш→sh, щ→sht, ч→ch, ж→zh, ц→ts, ю→yu, я→ya, ъ→a, ь→y) and concise English explanations.",
      ].join(" "),
    judgeCriteria: (promptEn) => ({
      instructions: `Classify the learner's Bulgarian answer (Cyrillic or Latin transliteration) for translating "${promptEn}" into natural spoken Bulgarian.`,
      criteria: {
        correct:
          "Natural, accurate spoken Bulgarian conveying the same meaning (Cyrillic with/without stress marks, or accepted Latin transliteration variants).",
        almost:
          "Understandable Bulgarian with a minor article ending, gender, register (ти vs вие), or spelling slip.",
        fusha_leak:
          "Unnaturally stiff, archaic, or overly bureaucratic wording instead of everyday spoken Bulgarian.",
        dialect_leak:
          "Uses another Slavic language's phrasing (e.g. Russian infinitives or vocabulary) instead of Bulgarian.",
        wrong: "Wrong meaning, unrelated, or too incomplete.",
      },
    }),
    debriefPromptFraming:
      "Evaluate this live spoken Bulgarian voice call transcript and produce a concise coaching scorecard in English.",
    debriefScoringRules:
      "Scoring rules (0-100 integers): fluencyScore (flow/turn-taking/completeness), purityScore (natural spoken Bulgarian without Russianisms/stiff wording), vocabReuseScore (use of target phrases, articles, and да-clauses).",
  },
  sortOrder: 4,
  idPrefix: "bg-",
};

const baseScriptAdapter = createGenericScriptAdapter("cyrillic", "ltr");

export const bulgarianPack: LanguagePack = {
  id: "bulgarian",
  name: "Bulgarian",
  nativeName: "Български",
  dir: "ltr",
  script: "cyrillic",
  tracks: [bulgarianMeta],
  features: {
    hasHarakatFading: false,
    hasDisplayFading: false,
    hasArabizi: false,
    hasTranslitMode: true,
    nativeScriptLabel: "Cyrillic",
    translitLabel: "Latin",
    hasMorphologyLab: false,
    hasCliticSurgery: false,
    hasMinimalPairs: false,
    hasDialectContrast: false,
    hasNateqSync: false,
    hasVerbLab: true,
  },
  scriptAdapter: {
    ...baseScriptAdapter,
    hasNonLatinScript: (text) => CYRILLIC_RE.test(text),
    stripDiacritics: stripBulgarianStress,
    normalizeForComparison: normalizeBulgarianCyrillic,
  },
  matcher: {
    matchNativeScript: (expected, userInput) => matchBulgarianCyrillic(expected, userInput),
    matchTranslit: (params) =>
      matchBulgarianTranslit(params.expectedTarget, params.expectedTranslit, params.userInput),
    gradeTextInput: (params) => {
      const isCyrillic = CYRILLIC_RE.test(params.userInput);
      if (isCyrillic) {
        return {
          ...matchBulgarianCyrillic(params.expectedTarget, params.userInput),
          scriptMode: "arabic",
        };
      }
      return {
        ...matchBulgarianTranslit(params.expectedTarget, params.expectedTranslit, params.userInput),
        scriptMode: "latin",
      };
    },
  },
  morphology: {
    allowedVerbTensesForUnit: genericAllowedVerbTensesForUnit,
    pronounLabels: {
      az: "I (аз)",
      ti: "you sg. (ти)",
      toy_tya_to: "he/she/it (той/тя/то)",
      nie: "we (ние)",
      vie: "you pl./polite (вие)",
      te: "they (те)",
    },
    snapshotPronouns: ["az", "ti", "toy_tya_to", "nie"],
  },
  async loadCurriculum(_trackId: TrackId): Promise<CurriculumSeedBundle> {
    const [structureMod, lexemesMod, verbsMod, scenariosMod] = await Promise.all([
      import("@/data/bulgarian/structure"),
      import("@/data/bulgarian/lexemes"),
      import("@/data/bulgarian/verbs"),
      import("@/data/bulgarian/scenarios"),
    ]);
    return {
      trackId: "bulgarian",
      units: structureMod.BULGARIAN_UNITS as unknown as Array<Record<string, unknown>>,
      grammarNotes: structureMod.BULGARIAN_GRAMMAR_NOTES as unknown as Array<Record<string, unknown>>,
      skills: structureMod.BULGARIAN_SKILLS as unknown as Array<Record<string, unknown>>,
      lexemes: lexemesMod.BULGARIAN_LEXEMES as unknown as Array<Record<string, unknown>>,
      verbs: verbsMod.BULGARIAN_VERBS as unknown as Array<Record<string, unknown>>,
      scenarios: scenariosMod.BULGARIAN_SCENARIOS as unknown as Array<Record<string, unknown>>,
    };
  },
};
