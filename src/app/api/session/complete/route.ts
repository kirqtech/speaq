import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { getPackForTrack, trackIdSchema } from "@/lib/languages/registry";
import { resolveRequestIsoDate } from "@/lib/date";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  evaluatePlacementSkillResults,
  getStagePassThreshold,
  type PlacementAttempt,
} from "@/lib/engine/adaptive-policy";
import {
  computeEffectiveFsrsRating,
  extractHintLevelFromLog,
  extractSessionIdFromLog,
  fsrsCardKeySchema,
  fsrsCardKindSchema,
  isRetryLog,
  Rating,
  resolveCardRef,
  scheduleFsrsReview,
  toPolymorphicCardColumns,
  type FsrsCardRef,
  type FSRSCardSkill,
} from "@/lib/fsrs/scheduler";

const completeSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  dialectId: trackIdSchema,
  mode: z.string().min(1).max(40),
  skillId: z.string().max(141).nullable().optional(),
  unitId: z.string().max(141).nullable().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  cardsSeen: z.number().int().min(0).max(500),
  cardsCorrect: z.number().int().min(0).max(500),
  avgResponseMs: z.number().int().min(0).max(300000).default(0),
  wpm: z.number().min(0).max(400).nullable().optional(),
  /** False when a Stage 1 micro-wave finished but more waves remain in the skill */
  waveCompletesStage1: z.boolean().optional(),
  /** Optional explicit per-item attempts for placement / test-out grading */
  attempts: z
    .array(
      z.object({
        skillId: z.string().max(141).nullable().optional(),
        lexemeId: z.string().max(141).nullable().optional(),
        cardKind: fsrsCardKindSchema.optional(),
        cardSubtype: z.string().min(1).max(40).optional(),
        cardKey: fsrsCardKeySchema.optional(),
        fsrsSkill: z.enum(["recognition", "production", "reading_plain", "listening"]).optional(),
        hintLevelUsed: z.number().int().min(0).max(3).optional(),
        wasCorrect: z.boolean(),
      })
    )
    .max(100)
    .optional(),
  /** Optional non-lexeme drill/pattern/scenario results to schedule atomically in FSRS (standalone ScenarioPlayer). */
  drillResults: z
    .array(
      z.object({
        cardKind: z.enum(["drill", "pattern", "scenario"]).optional(),
        cardSubtype: z.string().min(1).max(40).optional(),
        cardKey: fsrsCardKeySchema.optional(),
        refId: z.string().min(1).max(140).optional(),
        exerciseKind: z.string().min(1).max(40).optional(),
        fsrsSkill: z.enum(["recognition", "production", "reading_plain", "listening"]).optional(),
        hintLevelUsed: z.number().int().min(0).max(3).optional(),
        responseMs: z.number().int().min(0).max(300000).optional(),
        wasCorrect: z.boolean(),
      })
    )
    .max(100)
    .optional(),
  /** Optional metadata persisted into learning_sessions.summary (e.g. scenario take 1/2 replay metrics). */
  summary: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`session:complete:${user.id}`, { max: 40, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many session completions. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid completion payload." }, { status: 400 });
    }

    const p = parsed.data;

    // Require a valid unclaimed sessionId for lesson and placement completions.
    if ((p.mode === "lesson" || p.mode === "placement") && !p.sessionId) {
      return NextResponse.json(
        { error: "A valid sessionId is required to complete a lesson or placement session." },
        { status: 400 }
      );
    }

    // Validate any explicit non-lexeme drillResults up front before touching the DB.
    const resolvedDrills: Array<{
      cardRef: FsrsCardRef;
      skill: FSRSCardSkill;
      wasCorrect: boolean;
      hintLevelUsed: number;
      responseMs: number;
    }> = [];
    if (p.drillResults && p.drillResults.length > 0) {
      for (const item of p.drillResults) {
        const refRes = resolveCardRef({
          exerciseKind: item.exerciseKind,
          lexemeId: item.refId ?? null,
          cardKind: item.cardKind,
          cardSubtype: item.cardSubtype,
          cardKey: item.cardKey,
          hasLexemeRow: false,
        });
        if (!refRes.ok) {
          return NextResponse.json(
            { error: `Invalid drillResults entry: ${refRes.message}` },
            { status: 400 }
          );
        }
        if (refRes.cardRef.cardKind === "lexeme") {
          return NextResponse.json(
            { error: "drillResults entries must reference non-lexeme cards (drill, pattern, or scenario)." },
            { status: 400 }
          );
        }
        resolvedDrills.push({
          cardRef: refRes.cardRef,
          skill: item.fsrsSkill ?? "production",
          wasCorrect: item.wasCorrect,
          hintLevelUsed: item.hintLevelUsed ?? 0,
          responseMs: item.responseMs ?? 4000,
        });
      }
    }

    const db = getDb();

    let existingSession: {
      id: string;
      dialectId: string;
      mode: string;
      skillId: string | null;
      stageNumber: number | null;
      startedAt: Date;
      completedAt: Date | null;
      accuracyPct: number;
      summary: Record<string, unknown> | null;
    } | null = null;

    if (p.sessionId) {
      const [found] = await db
        .select({
          id: schema.learningSessions.id,
          dialectId: schema.learningSessions.dialectId,
          mode: schema.learningSessions.mode,
          skillId: schema.learningSessions.skillId,
          stageNumber: schema.learningSessions.stageNumber,
          startedAt: schema.learningSessions.startedAt,
          completedAt: schema.learningSessions.completedAt,
          accuracyPct: schema.learningSessions.accuracyPct,
          summary: schema.learningSessions.summary,
        })
        .from(schema.learningSessions)
        .where(
          and(
            eq(schema.learningSessions.id, p.sessionId),
            eq(schema.learningSessions.userId, user.id)
          )
        )
        .limit(1);

      if (!found) {
        return NextResponse.json({ error: "Session not found." }, { status: 404 });
      }
      if (found.completedAt) {
        const savedAccuracyPct = Math.round(found.accuracyPct ?? 0);
        const savedRequired = getStagePassThreshold(
          found.stageNumber ?? p.stageNumber ?? 1,
          found.mode ?? p.mode
        );
        return NextResponse.json({
          ok: true,
          alreadyCompleted: true,
          accuracyPct: savedAccuracyPct,
          requiredAccuracyPct: savedRequired,
          passed: savedAccuracyPct >= savedRequired,
          skillUnlocked: false,
          waveSavedOnly: false,
        });
      }
      existingSession = found;
    }

    // Derive authoritative session metadata from learning_sessions when available
    // instead of blindly trusting client-supplied mode/skillId/stageNumber/unitId.
    const effectiveMode = existingSession?.mode ?? p.mode;
    const effectiveDialectId = (existingSession?.dialectId ?? p.dialectId) as typeof p.dialectId;
    const effectiveSkillId = existingSession ? existingSession.skillId : (p.skillId ?? null);
    const effectiveStageNumber = existingSession?.stageNumber ?? p.stageNumber ?? 1;
    const planUnitId = (
      existingSession?.summary as
        | { placementPlan?: { unitId?: string } }
        | null
        | undefined
    )?.placementPlan?.unitId;
    const effectiveUnitId = planUnitId ?? p.unitId ?? null;
    const requiredAccuracyPct = getStagePassThreshold(effectiveStageNumber, effectiveMode);

    let effectiveCardsSeen = p.cardsSeen;
    let effectiveCardsCorrect = Math.min(p.cardsCorrect, p.cardsSeen);

    // For lesson sessions, derive/bound counts against server reviewLogs when present
    // so clients cannot arbitrarily forge completion accuracy.
    if (effectiveMode === "lesson" && existingSession) {
      const lessonLogs = await db
        .select({
          wasCorrect: schema.reviewLogs.wasCorrect,
          fsrsLog: schema.reviewLogs.fsrsLog,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, effectiveDialectId),
            gte(schema.reviewLogs.createdAt, existingSession.startedAt)
          )
        );
      const bySessionId = lessonLogs.filter(
        (log) => extractSessionIdFromLog(log.fsrsLog) === existingSession.id
      );
      const sourceLogs = bySessionId.length > 0 ? bySessionId : lessonLogs;
      const filteredLogs = sourceLogs.filter((log) => !isRetryLog(log.fsrsLog));

      if (filteredLogs.length > 0) {
        effectiveCardsSeen = filteredLogs.length;
        effectiveCardsCorrect = filteredLogs.filter(
          (log) => log.wasCorrect && extractHintLevelFromLog(log.fsrsLog) < 3
        ).length;
      }
    }

    const boundedCorrect = Math.min(effectiveCardsCorrect, effectiveCardsSeen);
    const accuracyPct =
      effectiveCardsSeen > 0 ? Math.round((boundedCorrect / effectiveCardsSeen) * 100) : 0;
    const passed = accuracyPct >= requiredAccuracyPct;

    // Atomically claim the session before mutating skill progress or dailyActivity.
    // Prevents concurrent completion calls from double-incrementing lessonsCompleted.
    if (p.sessionId && existingSession) {
      const mergedSummary =
        p.summary && typeof p.summary === "object"
          ? { ...(existingSession.summary ?? {}), ...p.summary }
          : existingSession.summary;

      const claimed = await db
        .update(schema.learningSessions)
        .set({
          completedAt: new Date(),
          cardsSeen: effectiveCardsSeen,
          cardsCorrect: boundedCorrect,
          accuracyPct,
          avgResponseMs: p.avgResponseMs,
          wpm: p.wpm ?? null,
          ...(mergedSummary ? { summary: mergedSummary } : {}),
        })
        .where(
          and(
            eq(schema.learningSessions.id, p.sessionId),
            eq(schema.learningSessions.userId, user.id),
            isNull(schema.learningSessions.completedAt)
          )
        )
        .returning({ id: schema.learningSessions.id });

      if (!claimed[0]) {
        const [reloaded] = await db
          .select({ accuracyPct: schema.learningSessions.accuracyPct })
          .from(schema.learningSessions)
          .where(
            and(
              eq(schema.learningSessions.id, p.sessionId),
              eq(schema.learningSessions.userId, user.id)
            )
          )
          .limit(1);
        const savedAccuracyPct = Math.round(reloaded?.accuracyPct ?? 0);
        return NextResponse.json({
          ok: true,
          alreadyCompleted: true,
          accuracyPct: savedAccuracyPct,
          requiredAccuracyPct,
          passed: savedAccuracyPct >= requiredAccuracyPct,
          skillUnlocked: false,
          waveSavedOnly: false,
        });
      }
    }

    let skillUnlocked = false;
    let waveSavedOnly = false;
    let finalPassed = passed;
    let placementResult: {
      allSkillsPassed: boolean;
      passedSkillIds: string[];
      failedSkillIds: string[];
      untestedSkillIds: string[];
      skillOutcomes: Array<{
        skillId: string;
        testedCount: number;
        correctCount: number;
        accuracyPct: number;
        passed: boolean;
        reason: "passed" | "untested" | "low_coverage" | "low_accuracy";
      }>;
      seededLexemeCount: number;
    } | null = null;

    if (effectiveMode === "lesson" && effectiveSkillId && passed) {
      const completedStage = effectiveStageNumber;
      // Multi-wave Stage 1: don't unlock Stage 2 until ALL words in the skill have been introduced!
      if (completedStage === 1 && p.waveCompletesStage1 === false) {
        waveSavedOnly = true;
      } else {
        const [skill] = await db
          .select()
          .from(schema.skills)
          .where(eq(schema.skills.id, effectiveSkillId))
          .limit(1);

        if (skill) {
          const effectiveStageCount = Math.max(1, skill.stageCount);
          const [existing] = await db
            .select({ stageCompleted: schema.userSkillProgress.stageCompleted })
            .from(schema.userSkillProgress)
            .where(
              and(
                eq(schema.userSkillProgress.userId, user.id),
                eq(schema.userSkillProgress.skillId, effectiveSkillId)
              )
            )
            .limit(1);

          const currentCompleted = existing?.stageCompleted ?? 0;
          const initialStage = completedStage <= 1 ? Math.min(effectiveStageCount, completedStage) : 0;
          const initialCrown =
            initialStage >= effectiveStageCount
              ? 3
              : initialStage >= 3
                ? 2
                : initialStage >= 1
                  ? 1
                  : 0;
          const nextStageExpr = sql<number>`CASE WHEN ${completedStage} <= ${schema.userSkillProgress.stageCompleted} + 1 OR ${schema.userSkillProgress.testedOut} THEN LEAST(${effectiveStageCount}, GREATEST(${schema.userSkillProgress.stageCompleted}, ${completedStage})) ELSE ${schema.userSkillProgress.stageCompleted} END`;

          // Atomic upsert eliminates 23505 races on concurrent lesson completions.
          const [upserted] = await db
            .insert(schema.userSkillProgress)
            .values({
              userId: user.id,
              skillId: effectiveSkillId,
              dialectId: effectiveDialectId,
              stageCompleted: initialStage,
              bestAccuracy: accuracyPct,
              crownLevel: initialCrown,
              lastPracticedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: [schema.userSkillProgress.userId, schema.userSkillProgress.skillId],
              set: {
                stageCompleted: nextStageExpr,
                bestAccuracy: sql`GREATEST(${schema.userSkillProgress.bestAccuracy}, ${accuracyPct})`,
                crownLevel: sql`CASE WHEN (${nextStageExpr}) >= ${effectiveStageCount} THEN 3 WHEN (${nextStageExpr}) >= 3 THEN 2 WHEN (${nextStageExpr}) >= 1 THEN 1 ELSE 0 END`,
                lastPracticedAt: new Date(),
              },
            })
            .returning({ stageCompleted: schema.userSkillProgress.stageCompleted });

          const persistedStage = upserted?.stageCompleted ?? currentCompleted;
          skillUnlocked = persistedStage > currentCompleted;
        }
      }
    }

    // Per-skill Test-Out credit & honest FSRS seeding (never mark untested/failed skills done!)
    if (effectiveMode === "placement" && effectiveUnitId) {
      const [unitSkills, unitLexemes] = await Promise.all([
        db.select().from(schema.skills).where(eq(schema.skills.unitId, effectiveUnitId)),
        db
          .select({ id: schema.lexemes.id, skillId: schema.lexemes.skillId })
          .from(schema.lexemes)
          .where(eq(schema.lexemes.unitId, effectiveUnitId)),
      ]);

      const unitLexemeIds = new Set(unitLexemes.map((l) => l.id));
      const lexemeToSkillId = new Map(unitLexemes.map((l) => [l.id, l.skillId]));

      const sessionRow = existingSession;
      const rawPlan = (
        sessionRow?.summary as
          | {
              placementPlan?: {
                unitId?: string;
                items?: Array<{ lexemeId?: string; skillId?: string | null }>;
              };
            }
          | null
          | undefined
      )?.placementPlan;
      const planLexemeToSkill = new Map<string, string | null>();
      if (rawPlan?.items && (!rawPlan.unitId || rawPlan.unitId === effectiveUnitId)) {
        for (const item of rawPlan.items) {
          if (item.lexemeId && !planLexemeToSkill.has(item.lexemeId)) {
            planLexemeToSkill.set(item.lexemeId, item.skillId ?? null);
          }
        }
      }

      let attempts: PlacementAttempt[] = [];
      const testedSkillsByLexeme = new Map<string, Set<FSRSCardSkill>>();
      const pack = getPackForTrack(effectiveDialectId);
      const allowReadingPlain = pack.features.hasHarakatFading;

      const recordTestedSkill = (lexemeId: string | null | undefined, fsrsSkill: string | null | undefined) => {
        if (!lexemeId || !fsrsSkill) return;
        if (fsrsSkill === "reading_plain" && !allowReadingPlain) return;
        if (
          fsrsSkill !== "recognition" &&
          fsrsSkill !== "production" &&
          fsrsSkill !== "reading_plain" &&
          fsrsSkill !== "listening"
        ) {
          return;
        }
        const bucket = testedSkillsByLexeme.get(lexemeId) ?? new Set<FSRSCardSkill>();
        bucket.add(fsrsSkill);
        testedSkillsByLexeme.set(lexemeId, bucket);
      };

      // Prefer authoritative server-side reviewLogs whenever sessionId is present and matching logs exist
      let usedServerLogs = false;
      if (p.sessionId) {
        const logs = await db
          .select({
            lexemeId: schema.reviewLogs.lexemeId,
            skill: schema.reviewLogs.skill,
            wasCorrect: schema.reviewLogs.wasCorrect,
            fsrsLog: schema.reviewLogs.fsrsLog,
          })
          .from(schema.reviewLogs)
          .where(
            sessionRow?.startedAt
              ? and(
                  eq(schema.reviewLogs.userId, user.id),
                  eq(schema.reviewLogs.dialectId, effectiveDialectId),
                  gte(schema.reviewLogs.createdAt, sessionRow.startedAt)
                )
              : and(
                  eq(schema.reviewLogs.userId, user.id),
                  eq(schema.reviewLogs.dialectId, effectiveDialectId)
                )
          );

        const bySessionId = logs.filter(
          (log) => extractSessionIdFromLog(log.fsrsLog) === p.sessionId
        );
        const sourceLogs = bySessionId.length > 0 ? bySessionId : sessionRow?.startedAt ? logs : [];
        const filteredLogs = sourceLogs.filter(
          (log): log is typeof log & { lexemeId: string } =>
            typeof log.lexemeId === "string" &&
            log.lexemeId.length > 0 &&
            !isRetryLog(log.fsrsLog) &&
            extractHintLevelFromLog(log.fsrsLog) < 2 &&
            (planLexemeToSkill.size === 0
              ? unitLexemeIds.has(log.lexemeId)
              : planLexemeToSkill.has(log.lexemeId))
        );

        if (filteredLogs.length > 0) {
          usedServerLogs = true;
          attempts = filteredLogs.map((log) => {
            if (log.wasCorrect) recordTestedSkill(log.lexemeId, log.skill);
            return {
              lexemeId: log.lexemeId,
              skillId:
                planLexemeToSkill.get(log.lexemeId) ?? lexemeToSkillId.get(log.lexemeId) ?? null,
              wasCorrect: log.wasCorrect,
              hintLevelUsed: extractHintLevelFromLog(log.fsrsLog),
            };
          });
        }
      }

      if (!usedServerLogs && p.attempts && p.attempts.length > 0) {
        attempts = p.attempts
          .filter((a) => (a.hintLevelUsed ?? 0) < 2)
          .map((a) => {
            if (a.wasCorrect) recordTestedSkill(a.lexemeId, a.fsrsSkill ?? "recognition");
            return {
              lexemeId: a.lexemeId ?? null,
              skillId:
                a.skillId ??
                (a.lexemeId
                  ? (planLexemeToSkill.get(a.lexemeId) ?? lexemeToSkillId.get(a.lexemeId) ?? null)
                  : null),
              wasCorrect: a.wasCorrect,
              hintLevelUsed: a.hintLevelUsed ?? 0,
            };
          });
      }

      const evaluation = evaluatePlacementSkillResults({
        unitSkills: unitSkills.map((s) => ({ id: s.id, stageCount: s.stageCount })),
        attempts,
        overallAccuracyPct: usedServerLogs ? undefined : accuracyPct,
        requiredOverallPct: requiredAccuracyPct,
      });

      const passedSkillSet = new Set(evaluation.passedSkillIds);
      const passedSkills = unitSkills.filter((s) => passedSkillSet.has(s.id));
      for (const s of passedSkills) {
        const skillOutcome = evaluation.skillOutcomes.find((o) => o.skillId === s.id);
        const skillAccuracy = skillOutcome?.accuracyPct ?? accuracyPct;
        const effectiveStageCount = Math.max(1, s.stageCount);
        await db
          .insert(schema.userSkillProgress)
          .values({
            userId: user.id,
            skillId: s.id,
            dialectId: p.dialectId,
            stageCompleted: effectiveStageCount,
            bestAccuracy: skillAccuracy,
            crownLevel: 3,
            testedOut: true,
            lastPracticedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [schema.userSkillProgress.userId, schema.userSkillProgress.skillId],
            set: {
              stageCompleted: effectiveStageCount,
              bestAccuracy: sql`greatest(${schema.userSkillProgress.bestAccuracy}, ${skillAccuracy})`,
              crownLevel: 3,
              testedOut: true,
              lastPracticedAt: new Date(),
            },
          });
      }

      const seedLexemeIds = evaluation.correctLexemeIds.filter((id) => unitLexemeIds.has(id));
      if (seedLexemeIds.length > 0) {
        const validSeedIds = await db
          .select({ id: schema.lexemes.id })
          .from(schema.lexemes)
          .where(inArray(schema.lexemes.id, seedLexemeIds));

        if (validSeedIds.length > 0) {
          const now = new Date();
          const seeded = await scheduleFsrsReview({ grade: Rating.Good, now, skill: "recognition" });
          const seedRows = validSeedIds.flatMap((lex) => {
            const tested = testedSkillsByLexeme.get(lex.id);
            const skillsToSeed: FSRSCardSkill[] =
              tested && tested.size > 0 ? Array.from(tested) : ["recognition"];
            return skillsToSeed
              .filter((skill) => skill !== "reading_plain" || allowReadingPlain)
              .map((skill) => ({
                userId: user.id,
                dialectId: p.dialectId,
                lexemeId: lex.id,
                cardKind: "lexeme" as const,
                cardKey: lex.id,
                skill,
                state: seeded.state,
                dueAt: seeded.dueAt,
                stability: seeded.stability,
                difficulty: seeded.difficulty,
                elapsedDays: seeded.elapsedDays,
                scheduledDays: seeded.scheduledDays,
                learningSteps: seeded.learningSteps,
                reps: seeded.reps,
                lapses: seeded.lapses,
                lastReviewAt: seeded.lastReviewAt,
                harakatStage: seeded.harakatStage,
                correctStreak: 1,
                totalCorrect: 1,
                totalWrong: 0,
                rawCard: seeded.rawCard,
              }));
          });
          if (seedRows.length > 0) {
            await db.insert(schema.userFsrsCards).values(seedRows).onConflictDoNothing();
          }
        }
      }

      finalPassed = evaluation.overallPassed;
      skillUnlocked = evaluation.passedSkillIds.length > 0;
      placementResult = {
        allSkillsPassed: evaluation.allSkillsPassed,
        passedSkillIds: evaluation.passedSkillIds,
        failedSkillIds: evaluation.failedSkillIds,
        untestedSkillIds: evaluation.untestedSkillIds,
        skillOutcomes: evaluation.skillOutcomes,
        seededLexemeCount: seedLexemeIds.length,
      };
    }

    let drillsScheduled = 0;
    if (resolvedDrills.length > 0) {
      const now = new Date();
      // Deduplicate by (cardKey, skill) so a single bulk ON CONFLICT upsert never hits row twice (21000).
      const dedupedByKeySkill = new Map<string, (typeof resolvedDrills)[number]>();
      for (const drill of resolvedDrills) {
        const cardCols = toPolymorphicCardColumns(drill.cardRef);
        dedupedByKeySkill.set(`${cardCols.cardKey}:${drill.skill}`, drill);
      }
      const dedupedDrills = Array.from(dedupedByKeySkill.values());
      const uniqueCardKeys = Array.from(
        new Set(dedupedDrills.map((d) => toPolymorphicCardColumns(d.cardRef).cardKey))
      );

      // Batched read via inArray eliminates per-drill N+1 SELECTs.
      const existingRows = await db
        .select({
          id: schema.userFsrsCards.id,
          cardKey: schema.userFsrsCards.cardKey,
          skill: schema.userFsrsCards.skill,
          reps: schema.userFsrsCards.reps,
          rawCard: schema.userFsrsCards.rawCard,
          harakatStage: schema.userFsrsCards.harakatStage,
          correctStreak: schema.userFsrsCards.correctStreak,
          totalCorrect: schema.userFsrsCards.totalCorrect,
          totalWrong: schema.userFsrsCards.totalWrong,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, effectiveDialectId),
            inArray(schema.userFsrsCards.cardKey, uniqueCardKeys)
          )
        );
      const existingByKeySkill = new Map(
        existingRows.map((row) => [`${row.cardKey}:${row.skill}`, row])
      );

      const upsertRows = await Promise.all(
        dedupedDrills.map(async (drill) => {
          const cardCols = toPolymorphicCardColumns(drill.cardRef);
          const existing = existingByKeySkill.get(`${cardCols.cardKey}:${drill.skill}`);
          const grade = computeEffectiveFsrsRating({
            wasCorrect: drill.wasCorrect,
            hintLevel: drill.hintLevelUsed,
            responseMs: drill.responseMs,
            reps: existing?.reps ?? 0,
          });
          const cleanCorrect = drill.wasCorrect && drill.hintLevelUsed < 3;
          const fsrsResult = await scheduleFsrsReview({
            existingRawCard: existing?.reps ? existing.rawCard ?? null : null,
            previousHarakatStage: existing?.harakatStage ?? 0,
            grade,
            now,
            skill: drill.skill,
          });

          return {
            userId: user.id,
            dialectId: effectiveDialectId,
            lexemeId: null,
            cardKind: cardCols.cardKind,
            cardKey: cardCols.cardKey,
            skill: drill.skill,
            state: fsrsResult.state,
            dueAt: fsrsResult.dueAt,
            stability: fsrsResult.stability,
            difficulty: fsrsResult.difficulty,
            elapsedDays: fsrsResult.elapsedDays,
            scheduledDays: fsrsResult.scheduledDays,
            learningSteps: fsrsResult.learningSteps,
            reps: fsrsResult.reps,
            lapses: fsrsResult.lapses,
            lastReviewAt: fsrsResult.lastReviewAt,
            harakatStage: fsrsResult.harakatStage,
            correctStreak: cleanCorrect ? (existing?.correctStreak ?? 0) + 1 : 0,
            totalCorrect: (existing?.totalCorrect ?? 0) + (cleanCorrect ? 1 : 0),
            totalWrong: (existing?.totalWrong ?? 0) + (cleanCorrect ? 0 : 1),
            rawCard: fsrsResult.rawCard,
          };
        })
      );

      if (upsertRows.length > 0) {
        await db
          .insert(schema.userFsrsCards)
          .values(upsertRows)
          .onConflictDoUpdate({
            target: [
              schema.userFsrsCards.userId,
              schema.userFsrsCards.dialectId,
              schema.userFsrsCards.cardKey,
              schema.userFsrsCards.skill,
            ],
            set: {
              cardKind: sql`excluded.card_kind`,
              state: sql`excluded.state`,
              dueAt: sql`excluded.due_at`,
              stability: sql`excluded.stability`,
              difficulty: sql`excluded.difficulty`,
              elapsedDays: sql`excluded.elapsed_days`,
              scheduledDays: sql`excluded.scheduled_days`,
              learningSteps: sql`excluded.learning_steps`,
              reps: sql`excluded.reps`,
              lapses: sql`excluded.lapses`,
              lastReviewAt: sql`excluded.last_review_at`,
              harakatStage: sql`excluded.harakat_stage`,
              correctStreak: sql`excluded.correct_streak`,
              totalCorrect: sql`excluded.total_correct`,
              totalWrong: sql`excluded.total_wrong`,
              rawCard: sql`excluded.raw_card`,
            },
          });
        drillsScheduled = upsertRows.length;
      }
    }

    // Persist standalone session metadata (e.g. scenario take=1|2 replay summary) when no sessionId was created up front.
    if (!p.sessionId && p.summary && typeof p.summary === "object") {
      await db.insert(schema.learningSessions).values({
        userId: user.id,
        dialectId: effectiveDialectId,
        mode: effectiveMode,
        skillId: effectiveSkillId,
        stageNumber: p.stageNumber ?? null,
        completedAt: new Date(),
        cardsSeen: effectiveCardsSeen,
        cardsCorrect: boundedCorrect,
        accuracyPct,
        avgResponseMs: p.avgResponseMs,
        wpm: p.wpm ?? null,
        summary: p.summary,
      });
    }

    const countsAsLesson = finalPassed && effectiveMode !== "eit_checkpoint";
    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId: effectiveDialectId,
        date: resolveRequestIsoDate(req),
        lessonsCompleted: countsAsLesson ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [
          schema.dailyActivity.userId,
          schema.dailyActivity.dialectId,
          schema.dailyActivity.date,
        ],
        set: {
          lessonsCompleted: sql`${schema.dailyActivity.lessonsCompleted} + ${countsAsLesson ? 1 : 0}`,
        },
      });

    return NextResponse.json({
      ok: true,
      accuracyPct,
      requiredAccuracyPct,
      passed: finalPassed,
      skillUnlocked,
      waveSavedOnly,
      ...(drillsScheduled > 0 ? { drillsScheduled } : {}),
      ...(placementResult ? { placementResult } : {}),
    });
  } catch (err) {
    console.error("session/complete error:", err);
    return NextResponse.json({ error: "Failed to save session." }, { status: 500 });
  }
}
