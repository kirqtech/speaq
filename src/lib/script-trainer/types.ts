import type { TextDirection, TrackId } from "@/lib/languages/types";

/**
 * Extensible key for script trainer tracks.
 * Future scripts ("greek", "hangul", "devanagari", etc.) can be added by
 * dropping a data pack into `src/lib/script-trainer/packs/` and registering it.
 */
export type ScriptTrainerKey = "arabic" | "cyrillic" | (string & {});

/** Top-level interactive stages inside the Script Trainer. */
export type ScriptStageId = "learn" | "forms" | "drill" | "decode";

/** Positional form slots for joined scripts (e.g. Arabic). */
export type ScriptFormSlot = "isolated" | "initial" | "medial" | "final";

export interface ScriptLetterForms {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

/**
 * Optional variant glyph info for scripts where print vs. italic/cursive
 * differs meaningfully (e.g. Bulgarian `locl` italic vs. Russian conventions).
 */
export interface ScriptVariantForm {
  /** Human-readable label for the variant style (e.g. "Bulgarian italic"). */
  label: string;
  /** Preview glyph rendered using the target language font/style. */
  glyph: string;
  /** Short learner-facing note explaining what changes. */
  note?: string;
}

/** Optional dialect-specific pronunciation/usage note keyed by TrackId. */
export type ScriptDialectNotes = Partial<Record<TrackId, string>>;

/** Logical family/group used to organize the Learn view and smart drill distractors. */
export interface ScriptFamily {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  callout?: string;
}

export type ScriptEntryKind = "letter" | "vowel" | "mark" | "ligature" | "special";

export interface ScriptEntry {
  id: string;
  /** Canonical display glyph (single letter for alphabet counting, or diacritic/group). */
  glyph: string;
  /** Primary short name (e.g. "Ba", "Ve", "Fatha"). */
  name: string;
  /** Concise spoken sound summary shown on cards and drills. */
  sound: string;
  /** Short drill-friendly sound label to keep quiz options balanced in length. */
  drillSound?: string;
  /** Optional transliteration / chat digit (e.g. Arabizi "7", Cyrillic "zh"). */
  translit?: string;
  /** Memory hook or formation hint. */
  hint?: string;
  /** Family ID referencing `ScriptTrainerPack.families`. */
  familyId: string;
  kind: ScriptEntryKind;
  /** Optional canonical uppercase/lowercase or alternate base character. */
  alphabetLetter?: string;
  /** Contextual joining forms for joined scripts (Arabic). */
  forms?: ScriptLetterForms;
  /** Optional italic/variant shape info (Bulgarian `locl` italic, etc.). */
  variant?: ScriptVariantForm;
  /** True for Arabic's 6 non-connectors (never join to the following letter). */
  isNonConnector?: boolean;
  /** True for Arabic's 14 sun letters (assimilate the `l` of `ال`). */
  isSunLetter?: boolean;
  /** True for look-alike false friends (e.g. Cyrillic В/Н/Р/С/У/Х). */
  isFalseFriend?: boolean;
  /** Shared key for high-confusion drill distractors (e.g. "boat", "throat-dot", "false-friend"). */
  confusionGroup?: string;
  /** Dialect-specific spoken notes (e.g. `algerian` vs `shami`). */
  dialectNotes?: ScriptDialectNotes;
  /** Example word in target script. */
  example?: string;
  exampleTr?: string;
  exampleEn?: string;
  /** Text passed to `SpeakButton` for honest TTS playback. */
  ttsText?: string;
  /** Whether to include this entry in auto-generated drills (defaults to true for letters). */
  drillable?: boolean;
  /** Optional quiet badge label shown on card (max 1 per card). */
  badge?: string;
}

/** Real Unit 00–01 word used in the progressive Decode stage. */
export interface ScriptDecodeWord {
  id: string;
  trackId: TrackId;
  word: string;
  /** Plain/unvoweled form when distinct from `word` (e.g. Arabic harakat toggle). */
  plain?: string;
  translit: string;
  meaningEn: string;
  /** Piece-by-piece letter/syllable breakdown shown as Hint 1. */
  breakdown: string;
  /** Short pronunciation or dialect note shown after reveal. */
  note?: string;
  ttsText: string;
}

export type ScriptFormMode = "contextual" | "case-italic";

export interface ScriptTrainerPack {
  key: ScriptTrainerKey;
  title: string;
  subtitle: string;
  nativeName: string;
  dir: TextDirection;
  htmlLang: string;
  defaultTrackId: TrackId;
  estimatedMinutes: number;
  translitLabel: string;
  /** Drives the Forms stage UI without hardcoding script names in components. */
  formMode: ScriptFormMode;
  formsLabel: string;
  formsIntro: string;
  /** Expected number of canonical alphabet letters (used by completeness tests). */
  alphabetCount: number;
  families: ScriptFamily[];
  entries: ScriptEntry[];
  decodeWords: ScriptDecodeWord[];
}

export type ScriptDrillMode = "glyph_to_sound" | "sound_to_glyph" | "name_to_glyph";

export interface ScriptDrillQuestion {
  id: string;
  entryId: string;
  familyId: string;
  mode: ScriptDrillMode;
  prompt: string;
  glyph?: string;
  glyphDir: TextDirection;
  glyphLang: string;
  options: string[];
  /** Whether option buttons should render in target script (glyph options). */
  optionsAreGlyph: boolean;
  answerIndex: number;
  explanation: string;
  ttsText?: string;
}

export interface ScriptProgressRecord {
  seenEntryIds: string[];
  masteredEntryIds: string[];
  missedEntryIds: string[];
  decodedWordIds: string[];
  drillAttempts: number;
  drillCorrect: number;
  lastStage: ScriptStageId;
  updatedAt: string;
}

export interface ScriptTrainerStorage {
  version: 1;
  scripts: Record<string, ScriptProgressRecord>;
}

export interface ScriptMasterySummary {
  seenCount: number;
  totalEntries: number;
  masteredCount: number;
  decodedCount: number;
  totalWords: number;
  accuracyPct: number;
  completionPct: number;
  missedCount: number;
}
