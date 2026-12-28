import type { ArabiziSettings } from "@/db/schema";

export type LanguageId = "arabic" | "german" | "bulgarian" | "lithuanian";

export type DialectId = "shami" | "algerian";

/**
 * Flat track identifier stored in `dialects.id` and `user_preferences.active_dialect`.
 * Arabic tracks use their dialect IDs; single-variant languages use their language ID.
 */
export type TrackId = DialectId | Exclude<LanguageId, "arabic">;

export type TextDirection = "rtl" | "ltr";

export type ScriptKind = "arabic" | "latin" | "cyrillic";

export type VerbTenseKey =
  | "present"
  | "past"
  | "negatedPresent"
  | "negatedPast"
  | "imperative"
  | "participle";

export interface LanguageSelection {
  languageId: LanguageId;
  dialectId?: DialectId;
}

export interface LanguageThemeTokens {
  bg: string;
  panel: string;
  text: string;
  accent: string;
  accentStrong: string;
  accentRgb: string;
  inkOnAccent: string;
  note: string;
  voice: string;
}

export interface ScriptMatchResult {
  complete: boolean;
  validPrefix?: boolean;
  matchedCount?: number;
  totalCount?: number;
  softNote?: string | null;
}

export interface ErrorDiagnosis {
  tag: string;
  title: string;
  explanation: string;
}

export interface ScriptAdapter {
  script: ScriptKind;
  dir: TextDirection;
  hasNonLatinScript(text: string): boolean;
  stripDiacritics(text: string): string;
  normalizeForComparison(text: string): string;
  tokenizeSentence(text: string): string[];
  tokenizeTiles?(text: string): string[];
  wordCharRegex?: RegExp;
  applyDisplayFade?(
    voweled: string,
    plain: string,
    stage: number,
    mode: "adaptive" | "full" | "plain"
  ): string;
}

export interface GradeTextInputParams {
  trackId: TrackId;
  userInput: string;
  expectedTarget: string;
  expectedTranslit: string[];
  arabiziSettings?: ArabiziSettings;
  fuzzy?: boolean;
}

export interface AnswerMatcher {
  gradeTextInput(
    params: GradeTextInputParams
  ): ScriptMatchResult & { scriptMode: "arabic" | "latin" };
  matchNativeScript(expected: string, userInput: string): ScriptMatchResult;
  matchTranslit(params: GradeTextInputParams): ScriptMatchResult;
}

export interface TtsConfig {
  geminiVoice: string;
  bcp47Priority: readonly string[];
  fallbackLang: string;
  htmlLang: string;
}

export interface JudgeCriteria {
  instructions: string;
  criteria: {
    correct: string;
    almost: string;
    fusha_leak: string;
    dialect_leak: string;
    wrong: string;
  };
}

export interface PromptConfig {
  displayLabel: string;
  shortLabel: string;
  liveLabel: string;
  coachLabel: string;
  judgeLabel: string;
  judgeOtherLabel?: string;
  typingPlaceholder?: string;
  registerComparisonLabel?: string;
  dialectPurityLabel?: string;
  chatSettingContext?: string;
  personaSystemPrompt(showGermanHints?: boolean): string;
  /** Optional spoken-only system prompt for Live Voice (no JSON schema instructions). */
  livePersonaPrompt?(): string;
  judgeCriteria(promptEn: string): JudgeCriteria;
  debriefPromptFraming: string;
  debriefScoringRules: string;
  errorTagElicitationHints?: Record<string, string>;
}

export interface DialectVariantMeta {
  id: TrackId;
  languageId: LanguageId;
  dialectId?: DialectId;
  name: string;
  shortName: string;
  nativeName: string;
  region: string;
  regionDefault: string;
  description: string;
  accent: string;
  theme: LanguageThemeTokens;
  tts: TtsConfig;
  prompts: PromptConfig;
  sortOrder: number;
  idPrefix: string;
}

export interface PackFeatures {
  hasHarakatFading: boolean;
  hasDisplayFading?: boolean;
  hasArabizi: boolean;
  hasTranslitMode?: boolean;
  nativeScriptLabel?: string;
  translitLabel?: string;
  hasMorphologyLab: boolean;
  hasCliticSurgery: boolean;
  hasMinimalPairs: boolean;
  hasDialectContrast: boolean;
  hasNateqSync: boolean;
  hasVerbLab: boolean;
}

export interface DiagnosticsAdapter {
  classifyAnswerError(params: {
    trackId: TrackId;
    userAnswer: string;
    expectedTarget: string;
    expectedTranslit?: string;
    scriptMode: "arabic" | "latin" | "tiles";
  }): ErrorDiagnosis;
  errorTagsForGrammarTag(grammarTag: string | null | undefined): string[];
  errorTagLabels: Record<string, string>;
  errorTagTips: Record<string, string>;
  errorTagElicitationHints?: Record<string, string>;
}

export interface PhonologyAdapter {
  fushaMarkers?: Record<string, string>;
  dialectExclusive?: Record<string, readonly string[]>;
  hasWholePhrase?(normalizedText: string, phrase: string): boolean;
}

export interface MorphRuleIntro {
  title: string;
  summary: string;
  examples: Record<string, [string, string]>;
}

export interface MorphologyAdapter {
  allowedVerbTensesForUnit(unitNumber: number): VerbTenseKey[];
  morphRuleIntros?: Record<string, MorphRuleIntro>;
  pronounLabels?: Record<string, string>;
  snapshotPronouns?: readonly string[];
}

export interface CurriculumSeedBundle {
  trackId: TrackId;
  units: Array<Record<string, unknown>>;
  grammarNotes: Array<Record<string, unknown>>;
  skills: Array<Record<string, unknown>>;
  lexemes: Array<Record<string, unknown>>;
  verbs: Array<Record<string, unknown>>;
  scenarios: Array<Record<string, unknown>>;
  contrastPairs?: Array<Record<string, unknown>>;
  morphologyDrills?: Array<Record<string, unknown>>;
  readingPassages?: Array<Record<string, unknown>>;
}

export interface LanguagePack {
  id: LanguageId;
  name: string;
  nativeName: string;
  dir: TextDirection;
  script: ScriptKind;
  tracks: readonly DialectVariantMeta[];
  features: PackFeatures;
  scriptAdapter: ScriptAdapter;
  matcher: AnswerMatcher;
  diagnostics?: DiagnosticsAdapter;
  phonology?: PhonologyAdapter;
  morphology?: MorphologyAdapter;
  loadCurriculum(trackId: TrackId): Promise<CurriculumSeedBundle>;
}
