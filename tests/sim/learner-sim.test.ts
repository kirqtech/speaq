import { afterEach, describe, expect, it, vi } from "vitest";
import type { DialectId } from "@/db/schema";
import { SHAMI_LEXEMES } from "@/data/shami/lexemes";
import { SHAMI_SKILLS, SHAMI_UNITS } from "@/data/shami/structure";
import { SHAMI_VERBS } from "@/data/shami/verbs";
import { ALGERIAN_LEXEMES } from "@/data/algerian/lexemes";
import { ALGERIAN_EXPANSION } from "@/data/algerian/expansion";
import { ALGERIAN_SKILLS, ALGERIAN_UNITS } from "@/data/algerian/structure";
import { ALGERIAN_VERBS } from "@/data/algerian/verbs";
import { MORPHOLOGY_DRILLS } from "@/data/morphology";
import { GERMAN_LEXEMES } from "@/data/german/lexemes";
import { GERMAN_SKILLS, GERMAN_UNITS } from "@/data/german/structure";
import { BULGARIAN_LEXEMES } from "@/data/bulgarian/lexemes";
import { BULGARIAN_SKILLS, BULGARIAN_UNITS } from "@/data/bulgarian/structure";
import { LITHUANIAN_LEXEMES } from "@/data/lithuanian/lexemes";
import { LITHUANIAN_SKILLS, LITHUANIAN_UNITS } from "@/data/lithuanian/structure";
import type { TrackId } from "@/lib/languages/types";
import {
  computeAdaptivePriority,
  getLexemeTrackStatus,
  isTrueMastered,
  type FsrsSnapshot,
} from "@/lib/engine/adaptive-policy";
import {
  allowedVerbTensesForUnit,
  buildGuidedZeroStage1Sequence,
  buildLexemeExercise,
  buildMorphologyExercise,
  buildVerbDrillExercise,
  normalizePromptText,
} from "@/lib/engine/exercise-generator";
import type { ExerciseItem, LexemeRow, MorphologyRow, VerbRow } from "@/lib/engine/types";
import {
  Rating,
  estimateRetrievability,
  ratingFromOutcome,
  scheduleFsrsReview,
} from "@/lib/fsrs/scheduler";
import { classifyAnswerError } from "@/lib/arabic/diagnostics";
import { matchArabiziInput, stripArabicDiacritics } from "@/lib/arabic/translit";

// ---------------------------------------------------------------------------
// Deterministic seeded PRNG (Mulberry32) — zero external dependencies
// ---------------------------------------------------------------------------

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Curriculum seed -> engine row adapters (strictly typed, no `any`)
// ---------------------------------------------------------------------------

type LexemeSeed = (typeof SHAMI_LEXEMES)[number] | (typeof ALGERIAN_LEXEMES)[number] | (typeof ALGERIAN_EXPANSION)[number];
type VerbSeed = (typeof SHAMI_VERBS)[number] | (typeof ALGERIAN_VERBS)[number];
type MorphSeed = (typeof MORPHOLOGY_DRILLS)[number];

function toLexemeRow(seed: LexemeSeed): LexemeRow {
  const s = seed as Partial<LexemeRow> & Pick<LexemeSeed, "id" | "dialectId" | "arabicVoweled" | "arabicPlain" | "translationEn">;
  return {
    id: s.id,
    dialectId: s.dialectId,
    unitId: s.unitId ?? null,
    skillId: s.skillId ?? null,
    kind: s.kind ?? "word",
    arabicVoweled: s.arabicVoweled,
    arabicPlain: s.arabicPlain,
    translit: Array.isArray(s.translit) ? s.translit : [],
    translationEn: s.translationEn,
    translationDe: s.translationDe ?? null,
    pos: s.pos ?? "noun",
    root: s.root ?? null,
    gender: s.gender ?? null,
    register: s.register ?? "spoken",
    regionNote: s.regionNote ?? null,
    grammarTag: s.grammarTag ?? null,
    exampleAr: s.exampleAr ?? null,
    examplePlain: s.examplePlain ?? null,
    exampleTr: s.exampleTr ?? null,
    exampleEn: s.exampleEn ?? null,
    literalGloss: s.literalGloss ?? null,
    notes: s.notes ?? null,
    frequencyRank: s.frequencyRank ?? 500,
    a1Tier: s.a1Tier ?? 1,
    source: s.source ?? "speaq",
    nateqKey: s.nateqKey ?? null,
  };
}

function toVerbRow(seed: VerbSeed): VerbRow {
  return {
    id: seed.id,
    dialectId: seed.dialectId,
    unitId: seed.unitId ?? null,
    lexemeId: seed.lexemeId ?? null,
    lemmaAr: seed.lemmaAr,
    lemmaPlain: seed.lemmaPlain,
    root: seed.root ?? null,
    meaningEn: seed.meaningEn,
    meaningDe: seed.meaningDe ?? null,
    verbClass: seed.verbClass ?? "sound",
    conjugations: seed.conjugations,
    notes: seed.notes ?? null,
  };
}

function toMorphRow(seed: MorphSeed): MorphologyRow {
  const s = seed as MorphSeed & { memoryTip?: string | null };
  return {
    id: s.id,
    dialectId: s.dialectId,
    unitId: s.unitId ?? null,
    skillId: s.skillId ?? null,
    drillKind: s.drillKind as MorphologyRow["drillKind"],
    root: s.root ?? null,
    promptEn: s.promptEn,
    germanTip: s.germanTip ?? null,
    memoryTip: s.memoryTip ?? null,
    stemAr: s.stemAr,
    morphemes: s.morphemes,
    distractors: s.distractors ?? [],
    resultAr: s.resultAr,
    resultPlain: s.resultPlain,
    resultTr: s.resultTr,
    explanation: s.explanation,
    errorTagTarget: s.errorTagTarget ?? null,
  };
}

const SHAMI_ROWS = SHAMI_LEXEMES.map(toLexemeRow);
const ALGERIAN_ROWS = [...ALGERIAN_LEXEMES, ...ALGERIAN_EXPANSION].map(toLexemeRow);
const SHAMI_VERB_ROWS = SHAMI_VERBS.map(toVerbRow);
const ALGERIAN_VERB_ROWS = ALGERIAN_VERBS.map(toVerbRow);
const MORPH_ROWS = MORPHOLOGY_DRILLS.map(toMorphRow);

interface DialectFixture {
  dialectId: DialectId;
  units: Array<{ id: string; unitNumber: number }>;
  skills: Array<{ id: string; unitId: string }>;
  lexemes: LexemeRow[];
  verbs: VerbRow[];
  morphDrills: MorphologyRow[];
}

const DIALECTS: DialectFixture[] = [
  {
    dialectId: "shami",
    units: SHAMI_UNITS,
    skills: SHAMI_SKILLS,
    lexemes: SHAMI_ROWS,
    verbs: SHAMI_VERB_ROWS,
    morphDrills: MORPH_ROWS.filter((d) => d.dialectId === "shami"),
  },
  {
    dialectId: "algerian",
    units: ALGERIAN_UNITS,
    skills: ALGERIAN_SKILLS,
    lexemes: ALGERIAN_ROWS,
    verbs: ALGERIAN_VERB_ROWS,
    morphDrills: MORPH_ROWS.filter((d) => d.dialectId === "algerian"),
  },
];

function extractLexemeIdFromOptionId(optionId: string): string | null {
  const parts = optionId.split(":");
  const optIdx = parts.indexOf("opt");
  if (optIdx === -1) return null;
  const tail = parts[parts.length - 1];
  return tail && tail.length > 0 ? tail : null;
}

function assertExerciseInvariants(
  ex: ExerciseItem,
  futureIds: Set<string> | null,
  violations: {
    futureDistractors: string[];
    dupLabels: string[];
    dupArabicPlain: string[];
    emptyTranslit: string[];
  }
): void {
  if (ex.kind === "type_arabizi" || ex.kind === "type_arabic" || ex.kind === "cloze") {
    if (
      ex.expectedTranslit.length === 0 ||
      ex.expectedTranslit.some((t) => typeof t !== "string" || t.trim().length === 0)
    ) {
      violations.emptyTranslit.push(`${ex.dialectId}/${ex.kind}/${ex.lexemeId}`);
    }
  }

  if (!ex.options || ex.options.length === 0) return;

  if (futureIds) {
    for (const opt of ex.options) {
      const sourceId = extractLexemeIdFromOptionId(opt.id);
      if (sourceId && futureIds.has(sourceId)) {
        violations.futureDistractors.push(`${ex.dialectId}/${ex.kind}/${ex.lexemeId}<-${sourceId}`);
      }
    }
  }

  const seenLabels = new Set<string>();
  const seenArabic = new Set<string>();
  for (const opt of ex.options) {
    const labelKey = opt.label.trim().toLowerCase();
    if (ex.kind === "meaning_choice" || ex.kind === "verb_drill") {
      if (seenLabels.has(labelKey)) {
        violations.dupLabels.push(`${ex.dialectId}/${ex.kind}/${ex.lexemeId}:"${labelKey}"`);
      }
      seenLabels.add(labelKey);
    }

    if (opt.arabicPlain) {
      const plainKey = stripArabicDiacritics(opt.arabicPlain).trim().toLowerCase();
      if (seenArabic.has(plainKey)) {
        violations.dupArabicPlain.push(`${ex.dialectId}/${ex.kind}/${ex.lexemeId}:"${plainKey}"`);
      }
      seenArabic.add(plainKey);
    }
  }
}

describe("Synthetic learner Monte Carlo simulation (real curriculum)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. zero_beginner: walks Unit 0 -> 23 sequentially across Skills & Stages 1-4 with zero leaks", () => {
    vi.spyOn(Math, "random").mockImplementation(createSeededRandom(20261226));

    const violations = {
      untaughtQuizBeforeTeach: [] as string[],
      futureDistractors: [] as string[],
      dupLabels: [] as string[],
      dupArabicPlain: [] as string[],
      emptyTranslit: [] as string[],
      waveSizeExceeded: [] as string[],
      uncoveredTier1: [] as string[],
    };

    let stage1Exercises = 0;
    let stage2To4Exercises = 0;
    let verbExercises = 0;
    let morphExercises = 0;

    for (const fixture of DIALECTS) {
      const sortedUnits = [...fixture.units].sort((a, b) => a.unitNumber - b.unitNumber);
      const unitNumberById = new Map(sortedUnits.map((u) => [u.id, u.unitNumber]));
      const seenLexemeIds = new Set<string>();
      const knownPool: LexemeRow[] = [];

      for (const unit of sortedUnits) {
        const unitSkills = fixture.skills.filter((s) => s.unitId === unit.id);
        const futureIds = new Set(
          fixture.lexemes
            .filter((l) => {
              const uNum = l.unitId ? unitNumberById.get(l.unitId) : undefined;
              return uNum !== undefined && uNum > unit.unitNumber;
            })
            .map((l) => l.id)
        );

        for (const skill of unitSkills) {
          const skillItems = fixture.lexemes.filter((l) => l.skillId === skill.id);
          if (skillItems.length === 0) continue;

          const tier1Items = skillItems.filter((l) => l.a1Tier === 1);
          const stage1Queue = tier1Items.length > 0 ? tier1Items : skillItems;
          const tier1Ids = new Set(tier1Items.map((l) => l.id));
          const skillSeen = new Set<string>();
          const introducedTier1 = new Set<string>();

          // Pool available to Stage 1: previously seen + current skill items only
          const stage1Pool = [...knownPool];
          for (const item of skillItems) {
            if (!stage1Pool.some((p) => p.id === item.id)) {
              stage1Pool.push(item);
            }
          }

          const maxBatches = Math.ceil(stage1Queue.length / 5) + 1;
          for (let b = 0; b < maxBatches; b += 1) {
            const unseenCount = stage1Queue.filter((it) => !skillSeen.has(it.id)).length;
            if (unseenCount === 0) break;

            const wave = buildGuidedZeroStage1Sequence({
              items: stage1Queue,
              pool: stage1Pool,
              dialectId: fixture.dialectId,
              alreadySeenIds: skillSeen,
              harakatMode: "adaptive",
              unitNumber: unit.unitNumber,
              waveSize: 5,
            });

            let newTier1InBatch = 0;
            for (const ex of wave.exercises) {
              stage1Exercises += 1;
              if (ex.kind === "teach_card") {
                if (tier1Ids.has(ex.lexemeId) && !introducedTier1.has(ex.lexemeId)) {
                  newTier1InBatch += 1;
                  introducedTier1.add(ex.lexemeId);
                }
                skillSeen.add(ex.lexemeId);
                seenLexemeIds.add(ex.lexemeId);
              } else {
                if (!skillSeen.has(ex.lexemeId)) {
                  violations.untaughtQuizBeforeTeach.push(
                    `${fixture.dialectId}/${skill.id}/${ex.kind}/${ex.lexemeId}`
                  );
                }
              }

              assertExerciseInvariants(ex, futureIds, violations);
            }

            if (newTier1InBatch > 5) {
              violations.waveSizeExceeded.push(`${fixture.dialectId}/${skill.id}/batch=${b + 1}:${newTier1InBatch}`);
            }
          }

          for (const t1 of tier1Items) {
            if (!introducedTier1.has(t1.id)) {
              violations.uncoveredTier1.push(`${fixture.dialectId}/${skill.id}/${t1.id}`);
            }
          }

          // Mark all skill items known as learner advances through Stages 2-4
          for (const item of skillItems) {
            if (!seenLexemeIds.has(item.id)) {
              seenLexemeIds.add(item.id);
            }
            if (!knownPool.some((p) => p.id === item.id)) {
              knownPool.push(item);
            }
          }

          // Walk Stages 2, 3, and 4 across this skill
          for (const stageNumber of [2, 3, 4] as const) {
            for (let idx = 0; idx < skillItems.length; idx += 1) {
              const ex = buildLexemeExercise({
                item: skillItems[idx]!,
                pool: knownPool,
                dialectId: fixture.dialectId,
                stageNumber,
                harakatStage: stageNumber >= 4 ? 2 : stageNumber - 1,
                harakatMode: "adaptive",
                index: idx,
              });
              stage2To4Exercises += 1;
              assertExerciseInvariants(ex, futureIds, violations);
            }
          }
        }

        // Unit-matched verbs with allowed tenses for this unit
        const allowedTenses = allowedVerbTensesForUnit(unit.unitNumber);
        const unitVerbs = fixture.verbs.filter((v) => v.unitId === unit.id);
        for (const [vIdx, verb] of unitVerbs.entries()) {
          const vEx = buildVerbDrillExercise({
            verb,
            allVerbs: fixture.verbs,
            dialectId: fixture.dialectId,
            index: vIdx,
            harakatMode: "adaptive",
            allowedTenses,
          });
          if (vEx) {
            verbExercises += 1;
            assertExerciseInvariants(vEx, null, violations);
          }
        }

        // Unit-matched morphology drills
        const unitMorph = fixture.morphDrills.filter((d) => d.unitId === unit.id);
        for (const [mIdx, drill] of unitMorph.entries()) {
          const mEx = buildMorphologyExercise({
            drill,
            dialectId: fixture.dialectId,
            index: mIdx,
            includeRuleIntro: mIdx === 0,
          });
          morphExercises += 1;
          expect(mEx.expectedPlain.length).toBeGreaterThan(0);
          expect(mEx.expectedTranslit[0]?.trim().length).toBeGreaterThan(0);
        }
      }
    }

    expect(stage1Exercises).toBeGreaterThan(0);
    expect(stage2To4Exercises).toBeGreaterThan(0);
    expect(verbExercises).toBeGreaterThan(0);
    expect(morphExercises).toBeGreaterThan(0);

    expect(violations.untaughtQuizBeforeTeach).toEqual([]);
    expect(violations.futureDistractors).toEqual([]);
    expect(violations.dupLabels).toEqual([]);
    expect(violations.dupArabicPlain).toEqual([]);
    expect(violations.emptyTranslit).toEqual([]);
    expect(violations.waveSizeExceeded).toEqual([]);
    expect(violations.uncoveredTier1).toEqual([]);
  });

  it("2. dialect_switcher: flags cross-dialect leaks in both directions", () => {
    const shamiLeaks = ["بدي", "هلق", "شو", "ليش", "كتير"];
    const darjaLeaks = ["راني", "بزاف", "واش", "علاش", "شحال", "دروك"];

    for (const leak of shamiLeaks) {
      const target = ALGERIAN_ROWS.find((l) => !l.arabicPlain.includes(leak));
      expect(target).toBeDefined();
      const diag = classifyAnswerError({
        dialectId: "algerian",
        userAnswer: leak,
        expectedArabic: target!.arabicVoweled,
        expectedTranslit: target!.translit[0],
        scriptMode: "arabic",
      });
      expect.soft(diag.tag, `Expected dialect_leak for Shami "${leak}" inside Darja`).toBe("dialect_leak");
    }

    for (const leak of darjaLeaks) {
      const target = SHAMI_ROWS.find((l) => !l.arabicPlain.includes(leak));
      expect(target).toBeDefined();
      const diag = classifyAnswerError({
        dialectId: "shami",
        userAnswer: leak,
        expectedArabic: target!.arabicVoweled,
        expectedTranslit: target!.translit[0],
        scriptMode: "arabic",
      });
      expect.soft(diag.tag, `Expected dialect_leak for Darja "${leak}" inside Shami`).toBe("dialect_leak");
    }
  });

  it("3. gender_flipper: detects -ak vs -ik swaps and boosts adaptive priority", () => {
    const flipCases: Array<{ dialectId: DialectId; expectedAr: string; expectedTr: string; wrongTr: string }> = [
      { dialectId: "shami", expectedAr: "بِدِّك", expectedTr: "biddik", wrongTr: "biddak" },
      { dialectId: "shami", expectedAr: "عِنْدِك", expectedTr: "3indik", wrongTr: "3indak" },
      { dialectId: "shami", expectedAr: "كِيفِك", expectedTr: "keefik", wrongTr: "keefak" },
      { dialectId: "algerian", expectedAr: "عَنْدِك", expectedTr: "3andik", wrongTr: "3andak" },
    ];

    for (const tc of flipCases) {
      const diag = classifyAnswerError({
        dialectId: tc.dialectId,
        userAnswer: tc.wrongTr,
        expectedArabic: tc.expectedAr,
        expectedTranslit: tc.expectedTr,
        scriptMode: "latin",
      });
      expect.soft(diag.tag, `Expected gender_flip for "${tc.wrongTr}" vs "${tc.expectedTr}"`).toBe("gender_flip");
    }

    const now = new Date("2026-12-26T12:00:00Z");
    const sharedCards: FsrsSnapshot[] = [
      {
        lexemeId: "g-item",
        skill: "production",
        stability: 4,
        lapses: 0,
        reps: 2,
        lastReviewAt: new Date(now.getTime() - 86400000),
        harakatStage: 1,
        totalCorrect: 2,
        totalWrong: 0,
      },
    ];

    const baselinePriority = computeAdaptivePriority({
      item: { id: "g-item", pos: "noun", grammarTag: "daily", a1Tier: 1, frequencyRank: 50 },
      cards: sharedCards,
      activeErrorTags: new Set(["gender_flip"]),
      now,
    });

    const suffixGenderPriority = computeAdaptivePriority({
      item: { id: "g-item", pos: "pseudo_verb", grammarTag: "pseudo-verb", a1Tier: 1, frequencyRank: 50 },
      cards: sharedCards,
      activeErrorTags: new Set(["gender_flip"]),
      now,
    });

    const genderTagPriority = computeAdaptivePriority({
      item: { id: "g-item", pos: "adjective", grammarTag: "gender", a1Tier: 1, frequencyRank: 50 },
      cards: sharedCards,
      activeErrorTags: new Set(["gender_flip"]),
      now,
    });

    expect(suffixGenderPriority).toBeGreaterThan(baselinePriority);
    expect(genderTagPriority).toBeGreaterThan(baselinePriority);
  });

  it("4. shadda_dropper: accepts dropped shadda & lowercase emphatics with a gentle softNote", () => {
    const allWithDialect: Array<{ dialectId: DialectId; row: LexemeRow }> = [
      ...SHAMI_ROWS.map((row) => ({ dialectId: "shami" as const, row })),
      ...ALGERIAN_ROWS.map((row) => ({ dialectId: "algerian" as const, row })),
    ];

    const shaddaSamples = allWithDialect
      .filter(({ row }) => {
        const canonical = row.translit[0] ?? "";
        const collapsed = canonical.replace(/([bcdfghjklmnpqrstvwxz])\1+/g, "$1");
        return (
          row.arabicVoweled.includes("\u0651") &&
          canonical.length > 0 &&
          collapsed !== canonical &&
          !/[SDTZ]/.test(canonical)
        );
      })
      .slice(0, 12);

    const emphaticSamples = allWithDialect
      .filter(({ row }) => {
        const canonical = row.translit[0] ?? "";
        return /[SDTZ]/.test(canonical) && canonical.toLowerCase() !== canonical;
      })
      .slice(0, 12);

    expect(shaddaSamples.length).toBeGreaterThan(0);
    expect(emphaticSamples.length).toBeGreaterThan(0);

    for (const { dialectId, row } of shaddaSamples) {
      const canonical = row.translit[0]!;
      const collapsed = canonical.replace(/([bcdfghjklmnpqrstvwxz])\1+/g, "$1");
      const res = matchArabiziInput(row.arabicVoweled, row.translit, collapsed, dialectId);
      expect(res.complete, `Expected dropped shadda "${collapsed}" accepted for ${row.id} (${canonical})`).toBe(true);
      expect(res.softNote, `Expected softNote for dropped shadda "${collapsed}" on ${row.id}`).toBeTruthy();
    }

    for (const { dialectId, row } of emphaticSamples) {
      const canonical = row.translit[0]!;
      const lowered = canonical.toLowerCase();
      const res = matchArabiziInput(row.arabicVoweled, row.translit, lowered, dialectId);
      expect(res.complete, `Expected lowercase emphatic "${lowered}" accepted for ${row.id} (${canonical})`).toBe(true);
      expect(res.softNote, `Expected softNote for lowercase emphatic "${lowered}" on ${row.id}`).toBeTruthy();
    }
  });

  it("5. mc_spammer: caps fast recognition MC at Rating.Good and blocks true mastery", async () => {
    let now = new Date("2026-12-01T09:00:00Z");
    let rawCard: Record<string, unknown> | null = null;
    let prevStage = 0;
    const grades: number[] = [];
    let lastResult: Awaited<ReturnType<typeof scheduleFsrsReview>> | null = null;

    for (let review = 0; review < 20; review += 1) {
      const grade = ratingFromOutcome({
        wasCorrect: true,
        usedHint: false,
        responseMs: 800,
        isRecognitionMc: true,
      });
      grades.push(grade);
      expect(grade).toBe(Rating.Good);
      expect(grade).not.toBe(Rating.Easy);

      lastResult = await scheduleFsrsReview({
        existingRawCard: rawCard,
        previousHarakatStage: prevStage,
        grade,
        now,
      });
      rawCard = lastResult.rawCard;
      prevStage = lastResult.harakatStage;
      now = new Date(Math.max(now.getTime() + 86400000, lastResult.dueAt.getTime()));
    }

    expect(grades).toHaveLength(20);
    expect(lastResult).not.toBeNull();

    const cards: FsrsSnapshot[] = [
      {
        lexemeId: SHAMI_ROWS[0]!.id,
        skill: "recognition",
        stability: lastResult!.stability,
        lapses: lastResult!.lapses,
        reps: lastResult!.reps,
        lastReviewAt: lastResult!.lastReviewAt,
        harakatStage: lastResult!.harakatStage,
        totalCorrect: 20,
        totalWrong: 0,
      },
    ];

    const status = getLexemeTrackStatus(cards);
    expect(status.recognition).toBe(true);
    expect(status.production).toBe(false);
    expect(status.reading_plain).toBe(false);
    expect(isTrueMastered(cards)).toBe(false);
  });

  it("6. lapsed_returner: sharply drops retrievability after 30 days and outranks fresh items", async () => {
    let clock = new Date("2026-10-01T10:00:00Z");
    let rawCard: Record<string, unknown> | null = null;
    let prevStage = 0;
    let result: Awaited<ReturnType<typeof scheduleFsrsReview>> | null = null;

    for (let i = 0; i < 5; i += 1) {
      result = await scheduleFsrsReview({
        existingRawCard: rawCard,
        previousHarakatStage: prevStage,
        grade: Rating.Good,
        now: clock,
      });
      rawCard = result.rawCard;
      prevStage = result.harakatStage;
      // Same-day practice burst builds initial stability (~2.3 days) before a 30-day lapse
      clock = new Date(clock.getTime() + 3600000);
    }

    expect(result).not.toBeNull();
    const review5Time = result!.lastReviewAt!;
    const after30Days = new Date(review5Time.getTime() + 30 * 86400000);

    const rFresh = estimateRetrievability({
      stability: result!.stability,
      lastReviewAt: review5Time,
      now: new Date(review5Time.getTime() + 3600000),
    });
    const rLapsed = estimateRetrievability({
      stability: result!.stability,
      lastReviewAt: review5Time,
      now: after30Days,
    });

    expect(rFresh).toBeGreaterThan(0.95);
    // FSRS-6 w20=0.1542 decay curve gives ~0.668 after 30d (vs ~0.58 under FSRS-5).
    expect(rLapsed).toBeLessThan(0.7);
    expect(rLapsed).toBeLessThan(rFresh - 0.3);

    const candidate = {
      id: ALGERIAN_ROWS[0]!.id,
      pos: ALGERIAN_ROWS[0]!.pos,
      grammarTag: ALGERIAN_ROWS[0]!.grammarTag,
      a1Tier: ALGERIAN_ROWS[0]!.a1Tier,
      frequencyRank: ALGERIAN_ROWS[0]!.frequencyRank,
    };

    const lapsedPriority = computeAdaptivePriority({
      item: candidate,
      cards: [
        {
          lexemeId: candidate.id,
          skill: "production",
          stability: result!.stability,
          lapses: result!.lapses,
          reps: result!.reps,
          lastReviewAt: review5Time,
          harakatStage: result!.harakatStage,
          totalCorrect: 5,
          totalWrong: 0,
        },
      ],
      activeErrorTags: new Set(),
      now: after30Days,
    });

    const freshPriority = computeAdaptivePriority({
      item: candidate,
      cards: [
        {
          lexemeId: candidate.id,
          skill: "production",
          stability: result!.stability,
          lapses: result!.lapses,
          reps: result!.reps,
          lastReviewAt: after30Days,
          harakatStage: result!.harakatStage,
          totalCorrect: 5,
          totalWrong: 0,
        },
      ],
      activeErrorTags: new Set(),
      now: after30Days,
    });

    expect(lapsedPriority).toBeGreaterThan(freshPriority);
  });

  it("full-corpus sweep: generates valid exercises for all curated lexemes across Stages 1-4, all verbs, and all morphology drills", () => {
    vi.spyOn(Math, "random").mockImplementation(createSeededRandom(42));

    let totalLexemes = 0;
    let totalGenerated = 0;
    let totalVerbs = 0;

    for (const fixture of DIALECTS) {
      for (const [idx, item] of fixture.lexemes.entries()) {
        totalLexemes += 1;
        for (const stageNumber of [1, 2, 3, 4] as const) {
          const ex = buildLexemeExercise({
            item,
            pool: fixture.lexemes,
            dialectId: fixture.dialectId,
            stageNumber,
            harakatStage: stageNumber >= 4 ? 2 : stageNumber - 1,
            harakatMode: "adaptive",
            index: idx + stageNumber,
          });
          totalGenerated += 1;
          expect(ex.expectedArabic.trim().length).toBeGreaterThan(0);
          expect(ex.expectedPlain.trim().length).toBeGreaterThan(0);
          expect(ex.expectedEn.trim().length).toBeGreaterThan(0);
          expect(ex.expectedTranslit.length).toBeGreaterThan(0);
          expect(ex.expectedTranslit.every((t) => t.trim().length > 0)).toBe(true);
        }
      }

      for (const [vIdx, verb] of fixture.verbs.entries()) {
        totalVerbs += 1;
        const vEx = buildVerbDrillExercise({
          verb,
          allVerbs: fixture.verbs,
          dialectId: fixture.dialectId,
          index: vIdx,
          harakatMode: "adaptive",
        });
        expect(vEx).not.toBeNull();
        expect(vEx!.expectedArabic.trim().length).toBeGreaterThan(0);
        expect(vEx!.expectedTranslit[0]?.trim().length).toBeGreaterThan(0);
      }
    }

    for (const [mIdx, drill] of MORPH_ROWS.entries()) {
      const mEx = buildMorphologyExercise({
        drill,
        dialectId: drill.dialectId as DialectId,
        index: mIdx,
        includeRuleIntro: mIdx % 5 === 0,
      });
      expect(mEx.expectedArabic.trim().length).toBeGreaterThan(0);
      expect(mEx.expectedPlain.trim().length).toBeGreaterThan(0);
      expect(mEx.expectedTranslit[0]?.trim().length).toBeGreaterThan(0);
    }

    expect(totalLexemes).toBe(SHAMI_LEXEMES.length + ALGERIAN_LEXEMES.length + ALGERIAN_EXPANSION.length);
    expect(totalGenerated).toBe(totalLexemes * 4);
    expect(totalVerbs).toBe(SHAMI_VERBS.length + ALGERIAN_VERBS.length);
  });

  it("starter packs (DE/BG/LT) Unit 00 cold-start Stage 1 teaches before testing with no duplicate prompts", () => {
    vi.spyOn(Math, "random").mockImplementation(createSeededRandom(20261227));

    type StarterLexemeSeed =
      | (typeof GERMAN_LEXEMES)[number]
      | (typeof BULGARIAN_LEXEMES)[number]
      | (typeof LITHUANIAN_LEXEMES)[number];

    const toStarterRow = (seed: StarterLexemeSeed): LexemeRow => ({
      id: seed.id,
      dialectId: seed.dialectId,
      unitId: seed.unitId ?? null,
      skillId: seed.skillId ?? null,
      kind: seed.kind ?? "word",
      arabicVoweled: seed.arabicVoweled,
      arabicPlain: seed.arabicPlain,
      translit: Array.isArray(seed.translit) ? seed.translit : [],
      translationEn: seed.translationEn,
      translationDe: seed.translationDe ?? null,
      pos: seed.pos ?? "noun",
      root: seed.root ?? null,
      gender: seed.gender ?? null,
      register: seed.register ?? "spoken",
      regionNote: seed.regionNote ?? null,
      grammarTag: seed.grammarTag ?? null,
      exampleAr: seed.exampleAr ?? null,
      examplePlain: seed.examplePlain ?? null,
      exampleTr: seed.exampleTr ?? null,
      exampleEn: seed.exampleEn ?? null,
      literalGloss: seed.literalGloss ?? null,
      notes: seed.notes ?? null,
      frequencyRank: seed.frequencyRank ?? 100,
      a1Tier: seed.a1Tier ?? 1,
      source: seed.source ?? "speaq",
      nateqKey: seed.nateqKey ?? null,
    });

    const starterTracks: Array<{
      trackId: TrackId;
      units: Array<{ id: string; unitNumber: number }>;
      skills: Array<{ id: string; unitId: string }>;
      lexemes: LexemeRow[];
    }> = [
      {
        trackId: "german",
        units: GERMAN_UNITS,
        skills: GERMAN_SKILLS,
        lexemes: GERMAN_LEXEMES.map(toStarterRow),
      },
      {
        trackId: "bulgarian",
        units: BULGARIAN_UNITS,
        skills: BULGARIAN_SKILLS,
        lexemes: BULGARIAN_LEXEMES.map(toStarterRow),
      },
      {
        trackId: "lithuanian",
        units: LITHUANIAN_UNITS,
        skills: LITHUANIAN_SKILLS,
        lexemes: LITHUANIAN_LEXEMES.map(toStarterRow),
      },
    ];

    const violations = {
      untaughtQuizBeforeTeach: [] as string[],
      waveSizeExceeded: [] as string[],
      uncoveredTier1: [] as string[],
      duplicatePromptQuestion: [] as string[],
    };

    let checkedExercises = 0;

    for (const track of starterTracks) {
      const unit00 = track.units.find((u) => u.unitNumber === 0);
      expect(unit00, `Expected Unit 00 for ${track.trackId}`).toBeDefined();
      const unit00Skills = track.skills.filter((s) => s.unitId === unit00!.id);
      expect(unit00Skills.length).toBeGreaterThan(0);

      for (const skill of unit00Skills) {
        const skillItems = track.lexemes.filter((l) => l.skillId === skill.id);
        expect(skillItems.length).toBeGreaterThan(0);

        const skillSeen = new Set<string>();
        const introduced = new Set<string>();
        const maxBatches = Math.ceil(skillItems.length / 5) + 1;

        for (let b = 0; b < maxBatches; b += 1) {
          const remaining = skillItems.filter((it) => !skillSeen.has(it.id));
          if (remaining.length === 0) break;

          const wave = buildGuidedZeroStage1Sequence({
            items: skillItems,
            pool: skillItems,
            dialectId: track.trackId,
            alreadySeenIds: skillSeen,
            harakatMode: "full",
            unitNumber: 0,
            waveSize: 5,
          });

          let newInBatch = 0;
          for (const ex of wave.exercises) {
            checkedExercises += 1;
            if (ex.kind === "teach_card") {
              if (!introduced.has(ex.lexemeId)) {
                introduced.add(ex.lexemeId);
                newInBatch += 1;
              }
              skillSeen.add(ex.lexemeId);
            } else if (!skillSeen.has(ex.lexemeId)) {
              violations.untaughtQuizBeforeTeach.push(
                `${track.trackId}/${skill.id}/${ex.kind}/${ex.lexemeId}`
              );
            }

            if (
              ex.promptQuestion &&
              ex.promptEn &&
              normalizePromptText(ex.promptQuestion) === normalizePromptText(ex.promptEn)
            ) {
              violations.duplicatePromptQuestion.push(
                `${track.trackId}/${skill.id}/${ex.kind}/${ex.lexemeId}:"${ex.promptQuestion}"`
              );
            }
          }

          if (newInBatch > 5) {
            violations.waveSizeExceeded.push(`${track.trackId}/${skill.id}/batch=${b + 1}:${newInBatch}`);
          }
        }

        for (const item of skillItems) {
          if (!introduced.has(item.id)) {
            violations.uncoveredTier1.push(`${track.trackId}/${skill.id}/${item.id}`);
          }
        }
      }
    }

    expect(checkedExercises).toBeGreaterThan(0);
    expect(violations.untaughtQuizBeforeTeach).toEqual([]);
    expect(violations.waveSizeExceeded).toEqual([]);
    expect(violations.uncoveredTier1).toEqual([]);
    expect(violations.duplicatePromptQuestion).toEqual([]);
  });
});
