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
  morphExplanation?: string | null;
  arabiziSettings?: ArabiziSettings;
}

export interface DeterministicGradeResult {
  wasCorrect: boolean;
  verdict: AnswerVerdict;
  scriptMode: "arabic" | "latin" | "tiles";
  softNote: string | null;
  diagnosis: ErrorDiagnosis | null;
}

const OPTIONAL_LATIN_PARTICLES = new Set(["ya", "wallah", "wellah", "yalla", "please"]);

function normalizeFreeTranslateSurface(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[؟،؛.,!?;:"'«»()—–\-]+/g, " ")
    .replace(/\b(el|il|al)\s+/g, "$1")
    .replace(/\bfi\b/g, "f")
    .replace(/\bwa\b/g, "w")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Paraphrase-friendly non-BYOK matcher for `free_translate` prompts.
 * Accepts any normalized variant in `expectedTranslit` (plus minor particle /
 * article / spacing variations like `fi`/`f`, `wa`/`w`, `el-`/`il-`/`al-`)
 * without needing an LLM round trip.
 */
export function gradeFreeTranslateVariants(params: {
  dialectId: TrackId;
  userInput: string;
  expectedArabic: string;
  expectedTranslit: string[];
  arabiziSettings?: ArabiziSettings;
}): {
  complete: boolean;
  scriptMode: "arabic" | "latin";
  softNote: string | null;
} {
  const pack = getPackForTrack(params.dialectId);
  const direct = pack.matcher.gradeTextInput({
    trackId: params.dialectId,
    expectedTarget: params.expectedArabic,
    expectedTranslit: params.expectedTranslit,
    userInput: params.userInput,
    arabiziSettings: params.arabiziSettings,
    fuzzy: true,
  });
  if (direct.complete) {
    return {
      complete: true,
      scriptMode: direct.scriptMode,
      softNote: direct.softNote ?? null,
    };
  }

  const userNorm = normalizeFreeTranslateSurface(params.userInput);
  if (!userNorm) {
    return { complete: false, scriptMode: direct.scriptMode, softNote: null };
  }

  const stripOptionalParticles = (s: string) =>
    s
      .split(" ")
      .filter((tok) => tok && !OPTIONAL_LATIN_PARTICLES.has(tok))
      .join(" ");

  const userStripped = stripOptionalParticles(userNorm);
  const userTargetNorm = pack.scriptAdapter.normalizeForComparison(params.userInput);
  const expectedTargetNorm = pack.scriptAdapter.normalizeForComparison(params.expectedArabic);

  if (userTargetNorm && expectedTargetNorm && userTargetNorm === expectedTargetNorm) {
    return { complete: true, scriptMode: "arabic", softNote: null };
  }

  for (const variant of params.expectedTranslit) {
    const varNorm = normalizeFreeTranslateSurface(variant);
    if (!varNorm) continue;
    if (userNorm === varNorm) {
      return {
        complete: true,
        scriptMode: "latin",
        softNote: "Accepted minor spelling/particle variation.",
      };
    }
    const varStripped = stripOptionalParticles(varNorm);
    if (userStripped && varStripped && userStripped === varStripped) {
      return {
        complete: true,
        scriptMode: "latin",
        softNote: "Accepted minor particle variation.",
      };
    }
  }

  return { complete: false, scriptMode: direct.scriptMode, softNote: null };
}

/**
 * Diagnoses the exact mistake made in a `morphology_snap` or `clitic_surgery`
 * drill instead of merely repeating the target form.
 */
function buildMorphologyMissDiagnosis(params: {
  userInput: string;
  expectedTileOrder?: string[];
  expectedArabic: string;
  expectedTranslit?: string;
  errorTagTarget?: string | null;
  morphExplanation?: string | null;
  isRtl: boolean;
  normalize: (text: string) => string;
}): ErrorDiagnosis {
  const tag = params.errorTagTarget || "vocab_recall";
  const actualPieces = params.userInput
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);
  const expectedPieces = (params.expectedTileOrder ?? []).map((p) => p.trim()).filter(Boolean);

  const actualNorm = actualPieces.map((p) => params.normalize(p.replace(/^-+|-+$/g, "")));
  const expectedNorm = expectedPieces.map((p) => params.normalize(p.replace(/^-+|-+$/g, "")));

  if (
    expectedNorm.length >= 2 &&
    actualNorm.length === expectedNorm.length &&
    actualNorm.every((v, idx) => v === expectedNorm[expectedNorm.length - 1 - idx])
  ) {
    return {
      tag,
      title: "Reversed order",
      explanation: params.isRtl
        ? "Right pieces, backwards order — build Arabic morphemes right to left (←)."
        : "Right pieces, backwards order — arrange the morphemes left to right (→).",
    };
  }

  if (expectedNorm.length > 0 && actualNorm.length !== expectedNorm.length) {
    return {
      tag,
      title: "Piece count mismatch",
      explanation: `You placed ${actualNorm.length} piece${actualNorm.length === 1 ? "" : "s"}, expected ${expectedNorm.length}.${params.morphExplanation ? ` ${params.morphExplanation}` : ""}`,
    };
  }

  if (params.morphExplanation) {
    const mentionsHollow = /hollow|glide|و\s*(?:→|->|for)\s*ي/i.test(params.morphExplanation);
    return {
      tag,
      title: mentionsHollow ? "Hollow root vowel shift" : "Morpheme pattern mismatch",
      explanation: params.morphExplanation,
    };
  }

  return {
    tag,
    title: "Morpheme order mismatch",
    explanation: `Expected ${params.expectedArabic}${params.expectedTranslit ? ` (${params.expectedTranslit})` : ""} built ${params.isRtl ? "right to left (←)" : "left to right (→)"}.`,
  };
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
    exerciseKind === "contrast_pick" ||
    exerciseKind === "audio_first_pick" ||
    exerciseKind === "minimal_pair_snipe" ||
    exerciseKind === "dialogue_sprint"
  ) {
    wasCorrect = Boolean(input.selectedOptionCorrect);
    verdict = wasCorrect ? "correct" : "wrong";
  } else if (exerciseKind === "verb_drill") {
    if (input.selectedOptionCorrect !== undefined) {
      wasCorrect = Boolean(input.selectedOptionCorrect);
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
  } else if (exerciseKind === "free_translate") {
    const graded = gradeFreeTranslateVariants({
      dialectId: input.dialectId,
      userInput: input.userInput,
      expectedArabic: input.expectedArabic,
      expectedTranslit: input.expectedTranslit,
      arabiziSettings: input.arabiziSettings,
    });
    scriptMode = graded.scriptMode;
    wasCorrect = graded.complete;
    softNote = graded.softNote;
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
    expectedTileOrder: input.expectedTileOrder,
    selectedTrapReason: input.selectedTrapReason,
    errorTagTarget: input.errorTagTarget,
    morphExplanation: input.morphExplanation,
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
  expectedTileOrder?: string[];
  selectedTrapReason?: string;
  errorTagTarget?: string | null;
  morphExplanation?: string | null;
  scriptMode: "arabic" | "latin" | "tiles";
}): ErrorDiagnosis | null {
  if (params.wasCorrect) return null;

  if (
    !params.selectedTrapReason &&
    (params.exerciseKind === "morphology_snap" || params.exerciseKind === "clitic_surgery")
  ) {
    const pack = getPackForTrack(params.dialectId);
    return buildMorphologyMissDiagnosis({
      userInput: params.userInput,
      expectedTileOrder: params.expectedTileOrder,
      expectedArabic: params.expectedArabic,
      expectedTranslit: params.expectedTranslit[0],
      errorTagTarget: params.errorTagTarget,
      morphExplanation: params.morphExplanation,
      isRtl: pack.dir === "rtl",
      normalize: (txt) => pack.scriptAdapter.normalizeForComparison(txt),
    });
  }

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
