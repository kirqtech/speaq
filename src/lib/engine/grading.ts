import type { ArabiziSettings } from "@/db/schema";
import { getDiagnosticsForTrack, getPackForTrack } from "@/lib/languages/registry";
import type { ErrorDiagnosis, TrackId } from "@/lib/languages/types";
import type { ExerciseKind } from "./types";

export type AnswerVerdict = "correct" | "almost" | "wrong" | "fusha_leak" | "dialect_leak";

export interface DeterministicGradeInput {
  dialectId: TrackId;
  exerciseKind: ExerciseKind;
  userInput: string;
  selectedOptionCorrect?: boolean;
  selectedTrapReason?: string;
  expectedArabic: string;
  expectedTranslit: string[];
  expectedTileOrder?: string[];
  errorTagTarget?: string | null;
  arabiziSettings?: ArabiziSettings;
}

export interface DeterministicGradeResult {
  wasCorrect: boolean;
  verdict: AnswerVerdict;
  scriptMode: "arabic" | "latin" | "tiles";
  softNote: string | null;
  diagnosis: ErrorDiagnosis | null;
}

/**
 * Returns true when an exercise kind can be graded deterministically client-side
 * without waiting for a server/AI round trip.
 */
export function isDeterministicExerciseKind(
  exerciseKind: ExerciseKind,
  allowAiJudge = false
): boolean {
  if (allowAiJudge) return false;
  return exerciseKind !== "free_translate";
}

/**
 * Shared deterministic grader and local error-diagnosis builder.
 * Used identically by SessionPlayer (instant optimistic grading <16ms)
 * and POST /api/session/answer (authoritative persistence).
 */
export function gradeDeterministicAnswer(
  input: DeterministicGradeInput
): DeterministicGradeResult {
  const pack = getPackForTrack(input.dialectId);
  const { exerciseKind } = input;

  let wasCorrect = false;
  let verdict: AnswerVerdict = "wrong";
  let softNote: string | null = null;
  let scriptMode: "arabic" | "latin" | "tiles" = "latin";

  if (exerciseKind === "teach_card") {
    wasCorrect = true;
    verdict = "correct";
  } else if (
    exerciseKind === "meaning_choice" ||
    exerciseKind === "arabic_choice" ||
    exerciseKind === "cloze" ||
    exerciseKind === "verb_drill" ||
    exerciseKind === "contrast_pick" ||
    exerciseKind === "audio_first_pick" ||
    exerciseKind === "minimal_pair_snipe" ||
    exerciseKind === "dialogue_sprint"
  ) {
    wasCorrect = Boolean(input.selectedOptionCorrect);
    verdict = wasCorrect ? "correct" : "wrong";
  } else if (exerciseKind === "register_swap" && input.selectedOptionCorrect !== undefined) {
    wasCorrect = Boolean(input.selectedOptionCorrect);
    verdict = wasCorrect ? "correct" : "wrong";
  } else if (exerciseKind === "morphology_snap" || exerciseKind === "clitic_surgery") {
    scriptMode = "tiles";
    const expectedSeq = (input.expectedTileOrder ?? []).join("|");
    wasCorrect = expectedSeq
      ? input.userInput === expectedSeq
      : pack.scriptAdapter.normalizeForComparison(input.userInput) ===
        pack.scriptAdapter.normalizeForComparison(input.expectedArabic);
    verdict = wasCorrect ? "correct" : "wrong";
  } else if (exerciseKind === "tile_build") {
    scriptMode = "tiles";
    wasCorrect =
      pack.scriptAdapter.normalizeForComparison(input.userInput) ===
      pack.scriptAdapter.normalizeForComparison(input.expectedArabic);
    verdict = wasCorrect ? "correct" : "wrong";
  } else if (exerciseKind === "type_arabic") {
    scriptMode = "arabic";
    wasCorrect = pack.matcher.matchNativeScript(input.expectedArabic, input.userInput).complete;
    verdict = wasCorrect ? "correct" : "wrong";
  } else {
    const graded = pack.matcher.gradeTextInput({
      trackId: input.dialectId,
      expectedTarget: input.expectedArabic,
      expectedTranslit: input.expectedTranslit,
      userInput: input.userInput,
      arabiziSettings: input.arabiziSettings,
      fuzzy: true,
    });
    scriptMode = graded.scriptMode;
    wasCorrect = graded.complete;
    softNote = graded.softNote ?? null;
    verdict = wasCorrect ? "correct" : "wrong";
  }

  const diagnosis = buildDeterministicDiagnosis({
    dialectId: input.dialectId,
    exerciseKind,
    wasCorrect,
    userInput: input.userInput,
    expectedArabic: input.expectedArabic,
    expectedTranslit: input.expectedTranslit,
    selectedTrapReason: input.selectedTrapReason,
    errorTagTarget: input.errorTagTarget,
    scriptMode,
  });

  return { wasCorrect, verdict, scriptMode, softNote, diagnosis };
}

function buildDeterministicDiagnosis(params: {
  dialectId: TrackId;
  exerciseKind: ExerciseKind;
  wasCorrect: boolean;
  userInput: string;
  expectedArabic: string;
  expectedTranslit: string[];
  selectedTrapReason?: string;
  errorTagTarget?: string | null;
  scriptMode: "arabic" | "latin" | "tiles";
}): ErrorDiagnosis | null {
  if (params.wasCorrect) return null;

  const rawDiagnosis: ErrorDiagnosis = params.selectedTrapReason
    ? {
        tag: (params.errorTagTarget || "dialect_leak") as string,
        title:
          params.exerciseKind === "minimal_pair_snipe"
            ? "Minimal pair mixup"
            : params.exerciseKind === "register_swap"
              ? "Register trap"
              : "Dialect trap",
        explanation: params.selectedTrapReason,
      }
    : getDiagnosticsForTrack(params.dialectId).classifyAnswerError({
        trackId: params.dialectId,
        userAnswer: params.userInput,
        expectedTarget: params.expectedArabic,
        expectedTranslit: params.expectedTranslit[0],
        scriptMode: params.scriptMode,
      });

  if (
    params.errorTagTarget &&
    rawDiagnosis.tag === "vocab_recall" &&
    (params.exerciseKind === "minimal_pair_snipe" ||
      params.exerciseKind === "clitic_surgery" ||
      params.exerciseKind === "register_swap" ||
      params.exerciseKind === "morphology_snap")
  ) {
    return { ...rawDiagnosis, tag: params.errorTagTarget };
  }

  return rawDiagnosis;
}
