import type { TrackId } from "@/lib/languages/types";
import type { FSRSCardSkill } from "@/lib/fsrs/scheduler";

export type { FSRSCardSkill };

export type ExerciseKind =
  | "teach_card"        // Zero-to-hero introduction: show target + sound + EN + example BEFORE quizzing!
  | "meaning_choice"    // Target script (adaptive display) -> pick English meaning
  | "arabic_choice"     // English -> pick target language form
  | "type_arabizi"      // Arabic -> type Arabizi transliteration (Nateq engine)
  | "type_arabic"       // English/Arabizi -> type Arabic letters (harakat optional)
  | "type_target"       // Non-Arabic tracks -> type target language (or Latin translit when supported)
  | "tile_build"        // English prompt -> build sentence with word tiles (RTL or LTR per pack)
  | "cloze"             // Target sentence with blank -> pick/type missing word
  | "verb_drill"        // Pronoun + tense + verb -> pick/type conjugated form
  | "contrast_pick"     // Target dialect vs distractor (other dialect / Fusha / gender trap)
  | "morphology_snap"   // Snap stem + suffix/prefix/circumfix morphemes in order!
  | "free_translate"    // Real full-sentence translation graded by Decision-2 + Flash-Lite coach!
  | "audio_first_pick"  // Audio-only prompt -> pick meaning without peeking text first
  | "minimal_pair_snipe" // Discriminate dialect sound/vowel/stress minimal pair by ear
  | "dictation_arabizi" // Listen to spoken audio -> transcribe in Arabizi
  | "dictation"         // Non-Arabic tracks -> listen to spoken audio -> type target text
  | "clitic_surgery"    // Slot-based morpheme/clitic ordering (neg_open / prefix / stem / object / indirect / neg_close)
  | "dialogue_sprint"   // Rapid multi-turn street exchange choosing natural replies
  | "register_swap";    // Rewrite or pick natural spoken dialect version of Fusha / other-dialect / formal input

export interface ExerciseOption {
  id: string;
  label: string;
  arabic?: string;
  arabicPlain?: string;
  sublabel?: string;
  isCorrect: boolean;
  trapReason?: string;
}

export interface ExerciseItem {
  id: string;
  kind: ExerciseKind;
  skill: FSRSCardSkill;
  dialectId: TrackId;
  lexemeId: string;
  /** Optional explicit polymorphic FSRS identity (used so verb_drill never splits from lexemeId). */
  cardKind?: "lexeme" | "drill" | "pattern" | "scenario";
  cardSubtype?: string;
  cardKey?: string;
  cardRefId?: string;
  promptBadge: string;
  promptQuestion: string;
  promptArabic?: string;
  promptArabicPlain?: string;
  promptArabicFull?: string;
  promptTranslit?: string;
  promptEn?: string;
  promptDe?: string;
  grammarNote?: string;
  harakatStage: number;
  expectedArabic: string;
  expectedPlain: string;
  expectedTranslit: string[];
  expectedEn: string;
  options?: ExerciseOption[];
  tiles?: Array<{ id: string; text: string; isDistractor?: boolean }>;
  expectedTileOrder?: string[];
  cliticSlots?: Array<{
    id: string;
    label: string;
    slotRole: "neg_open" | "prefix" | "stem" | "object" | "indirect" | "neg_close";
    text: string;
    isDistractor?: boolean;
  }>;
  expectedCliticOrder?: string[];
  audioOnly?: boolean;
  minimalPairMeta?: {
    contrastTag: string;
    focusRule: string;
    pairHint?: string;
  };
  registerMeta?: {
    sourceRegister: "fusha" | "other_dialect" | "formal";
    sourceLabel: string;
    targetLabel: string;
  };
  dialogueTurns?: Array<{
    speaker: "npc" | "user";
    speakerName: string;
    ar: string;
    plain: string;
    tr: string;
    en: string;
    options?: ExerciseOption[];
  }>;
  /** Compact pre-dialogue vocabulary preview shown before starting a sprint */
  dialoguePreviewVocab?: Array<{
    ar: string;
    tr: string;
    en: string;
  }>;
  memoryTip?: string | null;
  sentenceParts?: { before: string; blank: string; after: string };
  verbMeta?: {
    lemmaAr: string;
    meaningEn: string;
    pronounLabel: string;
    tenseLabel: string;
  };
  morphMeta?: {
    drillKind: string;
    stemAr: string;
    root?: string | null;
    explanation: string;
    errorTagTarget?: string | null;
  };
  /** Optional contrast group identifier for interleaving confusable grammar forms */
  contrastGroupId?: string;
  /** Flags whether this card was injected by spiral review or a remedial rule burst */
  reinforcementSource?: "current" | "spiral_weak" | "tier2_explore" | "remedial_burst" | "ai_custom";
  literalGloss?: string | null;
  arabiziLegend?: Array<{ symbol: string; arabic: string; sound: string }>;
  hintLevels?: { nudge: string; skeleton: string; full: string };
  grammarRuleIntro?: {
    kind: string;
    title: string;
    summary: string;
    exampleAr: string;
    exampleTr: string;
  };
  /** Optional wave metadata for multi-part Stage 1 micro-lessons */
  waveInfo?: {
    batch: number;
    totalBatches: number;
    introducedCount: number;
    totalInSkill: number;
  };
  invisibleInkEligible: boolean;
  source: "speaq" | "nateq" | "ai_saved";
  regionNote?: string | null;
  exampleAr?: string | null;
  exampleTr?: string | null;
  exampleEn?: string | null;
}

export interface SessionConfig {
  mode:
    | "lesson"
    | "review"
    | "practice"
    | "verbs"
    | "contrast"
    | "nateq_drill"
    | "reading_plain"
    | "placement"
    | "mistakes"
    | "morphology"
    | "ai_custom";
  dialectId: TrackId;
  skillId?: string;
  unitId?: string;
  stageNumber?: number;
  count?: number;
  harakatMode?: "adaptive" | "full" | "plain";
}

export interface LexemeRow {
  id: string;
  dialectId: string;
  unitId: string | null;
  skillId: string | null;
  kind: string;
  arabicVoweled: string;
  arabicPlain: string;
  translit: string[];
  translationEn: string;
  translationDe: string | null;
  pos: string;
  root: string | null;
  gender: string | null;
  register: string;
  regionNote: string | null;
  grammarTag: string | null;
  contrastGroupId?: string;
  exampleAr: string | null;
  examplePlain: string | null;
  exampleTr: string | null;
  exampleEn: string | null;
  literalGloss?: string | null;
  notes: string | null;
  frequencyRank: number;
  a1Tier: number;
  source: string;
  nateqKey: string | null;
}

export interface VerbRow {
  id: string;
  dialectId: string;
  unitId: string | null;
  lexemeId: string | null;
  lemmaAr: string;
  lemmaPlain: string;
  root: string | null;
  meaningEn: string;
  meaningDe: string | null;
  verbClass: string;
  conjugations: {
    present: Record<string, { ar: string; plain: string; tr: string }>;
    past: Record<string, { ar: string; plain: string; tr: string }>;
    negatedPresent?: Record<string, { ar: string; plain: string; tr: string }>;
    negatedPast?: Record<string, { ar: string; plain: string; tr: string }>;
    imperative?: Record<string, { ar: string; plain: string; tr: string }>;
    participle?: Record<string, { ar: string; plain: string; tr: string }>;
  };
  notes: string | null;
}

export interface MorphologyRow {
  id: string;
  dialectId: string;
  unitId: string | null;
  skillId: string | null;
  drillKind: string;
  root: string | null;
  promptEn: string;
  memoryTip?: string | null;
  stemAr: string;
  morphemes: string[];
  distractors: string[];
  resultAr: string;
  resultPlain: string;
  resultTr: string;
  explanation: string;
  errorTagTarget: string | null;
}
