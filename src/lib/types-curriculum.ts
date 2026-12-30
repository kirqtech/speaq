import type { ForgivingStreakResult } from "@/lib/date";
import type { TrackId } from "@/lib/languages/types";
import type { UserPrefsDTO } from "@/lib/types-client";

export type TabId = "today" | "path" | "converse" | "lab" | "progress";
export type LabToolId = "typing" | "scenarios" | "passages" | "verbs" | "roots" | "contrast";
export type PassageStrand = "input" | "fluency";

export interface ContrastGroupMeta {
  contrastGroupId?: string;
}

export interface ContrastInterleavingDTO {
  active: boolean;
  groups: string[];
}

export interface GrammarNoteDTO {
  id: string;
  unitId: string | null;
  title: string;
  summary: string;
  englishHook: string;
  rules: Array<{
    label: string;
    pattern: string;
    exampleAr: string;
    examplePlain: string;
    exampleTr: string;
    exampleEn: string;
    note?: string;
  }>;
  pitfalls: string[];
}

export interface SkillDTO {
  id: string;
  unitId: string;
  title: string;
  description: string;
  skillType: string;
  stageCount: number;
  targetLexemeCount: number;
  stageCompleted: number;
  bestAccuracy: number;
  crownLevel: number;
  testedOut: boolean;
  introducedCount?: number;
  tier1Count?: number;
  grammarNote: GrammarNoteDTO | null;
}

export interface UnitDTO {
  id: string;
  unitNumber: number;
  title: string;
  subtitle: string;
  cefrBand: string;
  goalSummary: string;
  progressPct: number;
  unlocked: boolean;
  grammarNote: GrammarNoteDTO | null;
  skills: SkillDTO[];
}

export interface ScenarioSummaryDTO {
  id: string;
  unitId?: string | null;
  title: string;
  setting: string;
  difficulty: number;
  objective: string;
  turnCount: number;
}

export interface CurriculumPayload {
  dialectId: TrackId;
  prefs: UserPrefsDTO;
  units: UnitDTO[];
  grammarNotes: GrammarNoteDTO[];
  scenarios: ScenarioSummaryDTO[];
  summary: {
    totalUnits: number;
    totalSkills: number;
    totalStages: number;
    completedStages: number;
    tier1Lexemes: number;
    tier1Count?: number;
    totalLexemes: number;
    nateqPoolTotal: number;
    verbCount: number;
    morphCount?: number;
    passageCount?: number;
    contrastCount: number;
    dueCount: number;
    dueLexemeCount?: number;
    dueNonLexemeCount?: number;
    dueCardCount?: number;
    recentMistakesCount: number;
    activeErrorTagsCount?: number;
    seenCount: number;
    masteredCount: number;
    plainReadyCount: number;
    trackMastery?: {
      recognition: number;
      production: number;
      reading_plain: number;
      listening: number;
    };
    a1ReadinessPct: number;
    a1MasteredCount?: number;
    a1Tier1Count?: number;
    a2ReadinessPct?: number;
    todayCards: number;
    todayGoal: number;
    streak?: number;
    streakMeta?: ForgivingStreakResult;
  };
  activeErrors?: Array<{ errorTag: string; totalMisses: number; recoveryStreak: number }>;
}

export interface StartSessionParams {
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
    | "listening"
    | "ear_pairs"
    | "dialogue_sprint";
  skillId?: string;
  unitId?: string;
  stageNumber?: number;
  count?: number;
}
