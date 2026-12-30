import type { PassageStrand } from "@/lib/types-curriculum";
import {
  matchKnownToken,
  tokenizeArabicForMatch,
  type KnownLexicon,
  type MorphMatchOptions,
} from "./morph-match";

export const INPUT_PASSAGE_MIN_COVERAGE_PCT = 95;
export const INPUT_PASSAGE_TARGET_MAX_COVERAGE_PCT = 98;
export const FLUENCY_PASSAGE_MIN_COVERAGE_PCT = 100;

export interface PassageCoverageInput {
  id: string;
  dialectId: string;
  unitId?: string | null;
  strand?: PassageStrand;
  lines: Array<{ plain: string }>;
}

export interface PassageCoverageEvaluation {
  id: string;
  dialectId: string;
  unitId: string | null;
  unitNumber: number | null;
  strand: PassageStrand;
  totalTokens: number;
  knownTokens: number;
  glossedTokens: number;
  unseenTokens: number;
  coveragePct: number;
  unseenPct: number;
  sampleUnseen: string[];
  /** True when the passage is tagged fluency and achieves 100% cumulative coverage. */
  fluencyEligible: boolean;
  severity: "ok" | "warning" | "error";
  rule: "fluency_coverage" | "i_plus_1_coverage" | null;
  message: string | null;
}

/** Resolves optional passage strand metadata with backward-compatible `"input"` default. */
export function resolvePassageStrand(strand?: PassageStrand | null): PassageStrand {
  return strand === "fluency" ? "fluency" : "input";
}

/**
 * Evaluates cumulative vocabulary coverage for a reading passage by reusing
 * `morph-match.ts` tokenization and morphological matching.
 *
 * - `strand: "input"` (default, i+1): targets 95-98% cumulative coverage; emits
 *   a `"warning"` if coverage falls below 95%.
 * - `strand: "fluency"`: requires 100% cumulative coverage (`unseenTokens === 0`);
 *   emits a hard `"error"` if any token is unseen.
 */
export function evaluatePassageCoverage(
  passage: PassageCoverageInput,
  lexicon: KnownLexicon,
  glossedTokens: ReadonlySet<string>,
  options: {
    unitNumber?: number | null;
    matchOptions?: MorphMatchOptions;
  } = {}
): PassageCoverageEvaluation {
  const strand = resolvePassageStrand(passage.strand);
  const unitNumber = options.unitNumber ?? null;
  const matchOptions: MorphMatchOptions = options.matchOptions ?? {
    dialect:
      passage.dialectId === "shami"
        ? "shami"
        : passage.dialectId === "algerian"
          ? "algerian"
          : "generic",
  };

  let totalTokens = 0;
  let knownTokens = 0;
  let glossedCount = 0;
  const unseenSet = new Set<string>();

  for (const line of passage.lines) {
    for (const tok of tokenizeArabicForMatch(line.plain)) {
      totalTokens += 1;
      if (matchKnownToken(tok, lexicon, matchOptions).matched) {
        knownTokens += 1;
      } else if (glossedTokens.has(tok)) {
        glossedCount += 1;
      } else {
        unseenSet.add(tok);
      }
    }
  }

  const unseenTokens = totalTokens - knownTokens - glossedCount;
  const coveragePct =
    totalTokens > 0
      ? Number((((knownTokens + glossedCount) / totalTokens) * 100).toFixed(1))
      : 0;
  const unseenPct =
    totalTokens > 0 ? Number(((unseenTokens / totalTokens) * 100).toFixed(1)) : 0;
  const sampleUnseen = [...unseenSet].slice(0, 8);

  let severity: "ok" | "warning" | "error" = "ok";
  let rule: "fluency_coverage" | "i_plus_1_coverage" | null = null;
  let message: string | null = null;

  if (strand === "fluency") {
    if (unseenTokens > 0) {
      severity = "error";
      rule = "fluency_coverage";
      message = `Unit ${unitNumber ?? "?"} fluency passage has ${unseenTokens} unseen token(s) (${coveragePct}% covered, requires ${FLUENCY_PASSAGE_MIN_COVERAGE_PCT}%). Sample: ${sampleUnseen.slice(0, 5).join(", ")}`;
    }
  } else if (coveragePct < INPUT_PASSAGE_MIN_COVERAGE_PCT) {
    severity = "warning";
    rule = "i_plus_1_coverage";
    message = `Unit ${unitNumber ?? "?"} input passage has ${coveragePct}% cumulative coverage (target ${INPUT_PASSAGE_MIN_COVERAGE_PCT}-${INPUT_PASSAGE_TARGET_MAX_COVERAGE_PCT}%; ${knownTokens} known + ${glossedCount} glossed / ${totalTokens} total). Sample: ${sampleUnseen.slice(0, 5).join(", ")}`;
  }

  return {
    id: passage.id,
    dialectId: passage.dialectId,
    unitId: passage.unitId ?? null,
    unitNumber,
    strand,
    totalTokens,
    knownTokens,
    glossedTokens: glossedCount,
    unseenTokens,
    coveragePct,
    unseenPct,
    sampleUnseen,
    fluencyEligible: strand === "fluency" && unseenTokens === 0,
    severity,
    rule,
    message,
  };
}

/**
 * Returns true when a passage is tagged `"fluency"` and its unit's lexemes
 * have been introduced by the learner.
 */
export function isPassageFluencyEligible(
  passage: { strand?: PassageStrand | null; unitId?: string | null },
  introducedUnitIds: ReadonlySet<string>
): boolean {
  if (resolvePassageStrand(passage.strand) !== "fluency") return false;
  if (!passage.unitId) return false;
  return introducedUnitIds.has(passage.unitId);
}
