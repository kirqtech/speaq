import { NextResponse } from "next/server";
import { z } from "zod";
import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  getDiagnosticsForTrack,
  getPackForTrack,
  trackIdSchema,
} from "@/lib/languages/registry";
import {
  computeEffectiveFsrsRating,
  createIntroducedCardSnapshot,
  extractHintLevelFromLog,
  fsrsCardKeySchema,
  fsrsCardKindSchema,
  isNonLexemeCardKey,
  resolveCardRef,
  scheduleFsrsReview,
  toPolymorphicCardColumns,
  Rating,
} from "@/lib/fsrs/scheduler";
import { computeLexemeReinforcement } from "@/lib/engine/adaptive-policy";
import {
  ERROR_MASTERY_MIN_DISTINCT_DAYS,
  ERROR_MASTERY_MIN_PRODUCTIVE,
  ERROR_MASTERY_MIN_STREAK,
  isProductiveExerciseKind,
} from "@/lib/engine/error-mastery";
import { resolveGeminiKey } from "@/lib/ai/byok";
import { evaluateFreeTranslation, judgeAnswerWithDecisionModel } from "@/lib/ai/gemini";
import { resolveRequestIsoDate } from "@/lib/date";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildMorphologyExercise } from "@/lib/engine/exercise-generator";
import { gradeDeterministicAnswer } from "@/lib/engine/grading";
import type { MorphologyRow } from "@/lib/engine/types";

const answerSchema = z.object({
  dialectId: trackIdSchema,
  lexemeId: z.string().min(1).max(141),
  /** Optional polymorphic card metadata for non-lexeme drills, patterns, and scenarios. */
  cardKind: fsrsCardKindSchema.optional(),
  cardSubtype: z.string().min(1).max(40).optional(),
  cardKey: fsrsCardKeySchema.optional(),
  exerciseKind: z.enum([
    "teach_card",
    "meaning_choice",
    "arabic_choice",
    "type_arabizi",
    "type_arabic",
    "type_target",
    "tile_build",
    "cloze",
    "verb_drill",
    "contrast_pick",
    "morphology_snap",
    "free_translate",
    "audio_first_pick",
    "minimal_pair_snipe",
    "dictation_arabizi",
    "dictation",
    "clitic_surgery",
    "dialogue_sprint",
    "register_swap",
  ]),
  skill: z.enum(["recognition", "production", "reading_plain", "listening"]),
  userInput: z.string().max(2000),
  selectedOptionCorrect: z.boolean().optional(),
  selectedTrapReason: z.string().max(1000).optional(),
  expectedArabic: z.string().max(2000),
  expectedPlain: z.string().max(2000),
  expectedTranslit: z.array(z.string().max(500)).max(20),
  expectedEn: z.string().max(1000),
  expectedTileOrder: z.array(z.string().max(200)).max(40).optional(),
  usedHint: z.boolean().default(false),
  hintLevelUsed: z.number().int().min(0).max(3).optional(),
  responseMs: z.number().int().min(0).max(300000).default(4000),
  allowAiJudge: z.boolean().default(false),
  errorTagTarget: z.string().max(60).nullable().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  alreadyKnown: z.boolean().optional(),
  sessionId: z.string().uuid().nullable().optional(),
  isRetry: z.boolean().optional(),
  usedVowelPeek: z.boolean().optional(),
  maxUnitNumber: z.number().int().min(1).max(100).optional(),
  practiceOnly: z.boolean().optional(),
  /** Set true when overriding a previously misgraded fuzzy answer ("My answer also works?") */
  isOverride: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`session:answer:${user.id}`, { max: 120, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many answers submitted. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid answer submission." }, { status: 400 });
    }

    const p = parsed.data;
    const prefs = await ensureUserPreferences(user.id);
    const pack = getPackForTrack(p.dialectId);

    let wasCorrect = false;
    let verdict: "correct" | "almost" | "wrong" | "fusha_leak" | "dialect_leak" = "wrong";
    let aiJudged = false;
    let coachingQuotaBlocked = false;
    let aiExplanation: string | null = null;
    let softNote: string | null = null;
    let scriptMode: "arabic" | "latin" | "tiles" = "latin";

    const isMcKind =
      p.exerciseKind === "meaning_choice" ||
      p.exerciseKind === "arabic_choice" ||
      p.exerciseKind === "cloze" ||
      p.exerciseKind === "verb_drill" ||
      p.exerciseKind === "contrast_pick" ||
      p.exerciseKind === "audio_first_pick" ||
      p.exerciseKind === "minimal_pair_snipe" ||
      p.exerciseKind === "dialogue_sprint" ||
      p.exerciseKind === "register_swap";
    const safeSelectedOptionCorrect = isMcKind ? p.selectedOptionCorrect : undefined;

    if (p.exerciseKind === "free_translate") {
      const graded = pack.matcher.gradeTextInput({
        trackId: p.dialectId,
        expectedTarget: p.expectedArabic,
        expectedTranslit: p.expectedTranslit,
        userInput: p.userInput,
        arabiziSettings: prefs.arabiziSettings,
        fuzzy: true,
      });
      wasCorrect = graded.complete;
      verdict = wasCorrect ? "correct" : "wrong";
      softNote = graded.softNote ?? null;
      if (!wasCorrect) {
        const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
        if (resolvedKey.apiKey && resolvedKey.source === "byok") {
          const evalRes = await evaluateFreeTranslation({
            userId: user.id,
            dialectId: p.dialectId,
            promptEn: p.expectedEn,
            referenceAr: p.expectedArabic,
            referenceTr: p.expectedTranslit[0] ?? "",
            userAnswer: p.userInput,
            apiKey: resolvedKey.apiKey,
            keySource: "byok",
          });
          const maybeRes = evalRes as typeof evalRes & {
            coachingQuotaBlocked?: boolean;
            error?: boolean;
          };
          aiJudged = !maybeRes.quotaBlocked && !maybeRes.error;
          coachingQuotaBlocked = Boolean(maybeRes.coachingQuotaBlocked);
          verdict = evalRes.verdict;
          wasCorrect = evalRes.verdict === "correct";
          aiExplanation = evalRes.explanation;
        }
      }
    } else {
      const graded = gradeDeterministicAnswer({
        dialectId: p.dialectId,
        exerciseKind: p.exerciseKind,
        userInput: p.userInput,
        selectedOptionCorrect: safeSelectedOptionCorrect,
        selectedTrapReason: p.selectedTrapReason,
        expectedArabic: p.expectedArabic,
        expectedTranslit: p.expectedTranslit,
        expectedTileOrder: p.expectedTileOrder,
        errorTagTarget: p.errorTagTarget,
        arabiziSettings: prefs.arabiziSettings,
      });
      wasCorrect = graded.wasCorrect;
      verdict = graded.verdict;
      scriptMode = graded.scriptMode;
      softNote = graded.softNote;
    }

    // Optional Decision-2 second opinion on free-text misses
    if (
      !wasCorrect &&
      !aiJudged &&
      p.allowAiJudge &&
      (p.exerciseKind === "type_arabizi" ||
        p.exerciseKind === "type_arabic" ||
        p.exerciseKind === "type_target" ||
        p.exerciseKind === "tile_build" ||
        p.exerciseKind === "dictation_arabizi" ||
        p.exerciseKind === "dictation" ||
        (p.exerciseKind === "register_swap" && p.selectedOptionCorrect === undefined)) &&
      p.userInput.trim().length >= 2
    ) {
      const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
      if (resolvedKey.apiKey && resolvedKey.source === "byok") {
        const judge = await judgeAnswerWithDecisionModel({
          userId: user.id,
          dialectId: p.dialectId,
          promptEn: p.expectedEn,
          expectedArabic: p.expectedArabic,
          userAnswer: p.userInput,
          apiKey: resolvedKey.apiKey,
          keySource: "byok",
        });
        const maybeJudge = judge as typeof judge & { error?: boolean };
        if (!judge.quotaBlocked && !maybeJudge.error && judge.confidence >= 0.72) {
          aiJudged = true;
          verdict = judge.verdict;
          if (judge.verdict === "correct") wasCorrect = true;
        }
      }
    }

    const rawDiagnosis = wasCorrect
      ? null
      : p.selectedTrapReason
        ? {
            tag: (p.errorTagTarget ||
              (p.exerciseKind === "dialogue_sprint" ? "pragmatics" : "dialect_leak")) as string,
            title:
              p.exerciseKind === "minimal_pair_snipe"
                ? "Minimal pair mixup"
                : p.exerciseKind === "register_swap"
                  ? "Register trap"
                  : p.exerciseKind === "dialogue_sprint"
                    ? "Conversational choice"
                    : "Dialect trap",
            explanation: p.selectedTrapReason,
          }
        : aiExplanation
          ? {
              tag: (verdict === "fusha_leak" || verdict === "dialect_leak"
                ? verdict
                : "vocab_recall") as "fusha_leak" | "dialect_leak" | "vocab_recall",
              title:
                verdict === "almost"
                  ? "Very close — minor tweak"
                  : verdict === "fusha_leak"
                    ? pack.features.hasDialectContrast
                      ? "Fusha leak detected"
                      : "Stiff / textbook phrasing"
                    : verdict === "dialect_leak"
                      ? pack.features.hasDialectContrast
                        ? "Cross-dialect leak"
                        : "Register / phrasing mismatch"
                      : "Coach feedback",
              explanation: aiExplanation,
            }
          : getDiagnosticsForTrack(p.dialectId).classifyAnswerError({
              trackId: p.dialectId,
              userAnswer: p.userInput,
              expectedTarget: p.expectedArabic,
              expectedTranslit: p.expectedTranslit[0],
              scriptMode,
            });

    // Preserve targeted error tags on minimal_pair_snipe, clitic_surgery, register_swap & morphology_snap misses
    const diagnosis =
      rawDiagnosis &&
      p.errorTagTarget &&
      rawDiagnosis.tag === "vocab_recall" &&
      (p.exerciseKind === "minimal_pair_snipe" ||
        p.exerciseKind === "clitic_surgery" ||
        p.exerciseKind === "register_swap" ||
        p.exerciseKind === "morphology_snap")
        ? { ...rawDiagnosis, tag: p.errorTagTarget }
        : rawDiagnosis;

    // Only honor isOverride when the server's AI judge actually overturned the answer.
    const isOverrideEligible =
      p.exerciseKind === "free_translate" ||
      p.exerciseKind === "type_arabizi" ||
      p.exerciseKind === "type_arabic" ||
      p.exerciseKind === "type_target" ||
      p.exerciseKind === "tile_build" ||
      p.exerciseKind === "dictation_arabizi" ||
      p.exerciseKind === "dictation" ||
      (p.exerciseKind === "register_swap" && safeSelectedOptionCorrect === undefined);
    const effectiveOverride =
      Boolean(p.isOverride) &&
      Boolean(p.allowAiJudge) &&
      isOverrideEligible &&
      aiJudged &&
      wasCorrect;

    let effectiveHintLevel = p.hintLevelUsed ?? (p.usedHint ? 2 : 0);
    if (p.usedVowelPeek && p.skill === "reading_plain") {
      effectiveHintLevel = Math.max(effectiveHintLevel, 2);
    }
    const cleanCorrect = wasCorrect && effectiveHintLevel < 3;
    const skipPersistence = Boolean(p.isRetry || p.practiceOnly);

    if (skipPersistence) {
      return NextResponse.json({
        wasCorrect,
        verdict,
        aiJudged,
        coachingQuotaBlocked,
        softNote,
        diagnosis,
        remedialDrill: null,
        nextDueDays: 0,
        nextHarakatStage: 0,
        grade: 0,
      });
    }

    const db = getDb();

    // Skip lexeme FK lookup when caller explicitly marks the item as non-lexeme.
    const explicitlyNonLexeme =
      (p.cardKind !== undefined && p.cardKind !== "lexeme") ||
      (p.cardKey !== undefined && isNonLexemeCardKey(p.cardKey));

    const [lexRow] = explicitlyNonLexeme
      ? [undefined]
      : await db
          .select({ id: schema.lexemes.id, grammarTag: schema.lexemes.grammarTag })
          .from(schema.lexemes)
          .where(eq(schema.lexemes.id, p.lexemeId))
          .limit(1);

    const cardRefResult = resolveCardRef({
      exerciseKind: p.exerciseKind,
      lexemeId: p.lexemeId,
      cardKind: p.cardKind,
      cardSubtype: p.cardSubtype,
      cardKey: p.cardKey,
      hasLexemeRow: Boolean(lexRow),
    });

    if (!cardRefResult.ok && cardRefResult.reason !== "not_schedulable") {
      return NextResponse.json({ error: cardRefResult.message }, { status: 400 });
    }

    const cardRef = cardRefResult.ok ? cardRefResult.cardRef : null;
    const isLexemeCard = cardRef?.cardKind === "lexeme";

    const isTeachIntro = p.exerciseKind === "teach_card" && !p.alreadyKnown;
    const isIntroStage = p.exerciseKind === "teach_card" || (p.stageNumber ?? 2) <= 1;

    // RL Error Mastery Tracking (cures only after >=3 unhinted hits across >=2 distinct days
    // including >=1 productive/build item, matching spaced-learning & lexeme rules).
    const todayIso = resolveRequestIsoDate(req);
    if (!wasCorrect && diagnosis && !isIntroStage) {
      await db
        .insert(schema.userErrorMastery)
        .values({
          userId: user.id,
          dialectId: p.dialectId,
          errorTag: diagnosis.tag,
          totalMisses: 1,
          recoveryStreak: 0,
          distinctDaysCorrect: 0,
          lastCorrectDate: null,
          productiveCorrectCount: 0,
          cured: false,
          lastSeenAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [
            schema.userErrorMastery.userId,
            schema.userErrorMastery.dialectId,
            schema.userErrorMastery.errorTag,
          ],
          set: {
            totalMisses: sql`${schema.userErrorMastery.totalMisses} + 1`,
            recoveryStreak: 0,
            distinctDaysCorrect: 0,
            lastCorrectDate: null,
            productiveCorrectCount: 0,
            cured: false,
            lastSeenAt: new Date(),
          },
        });
    } else if (wasCorrect && effectiveHintLevel === 0 && p.exerciseKind !== "teach_card") {
      const cureTags = new Set<string>();
      if (p.errorTagTarget) cureTags.add(p.errorTagTarget);
      for (const t of getDiagnosticsForTrack(p.dialectId).errorTagsForGrammarTag(lexRow?.grammarTag)) cureTags.add(t);
      if (cureTags.size > 0) {
        const productiveInc = isProductiveExerciseKind(p.exerciseKind) ? 1 : 0;
        const nextStreakExpr = sql`(${schema.userErrorMastery.recoveryStreak} + 1)`;
        const nextDistinctDaysExpr = sql`(${schema.userErrorMastery.distinctDaysCorrect} + CASE WHEN ${schema.userErrorMastery.lastCorrectDate} IS DISTINCT FROM ${todayIso} THEN 1 ELSE 0 END)`;
        const nextProductiveExpr = sql`(${schema.userErrorMastery.productiveCorrectCount} + ${productiveInc})`;
        await db
          .update(schema.userErrorMastery)
          .set({
            recoveryStreak: nextStreakExpr,
            distinctDaysCorrect: nextDistinctDaysExpr,
            lastCorrectDate: todayIso,
            productiveCorrectCount: nextProductiveExpr,
            cured: sql`(${nextStreakExpr} >= ${ERROR_MASTERY_MIN_STREAK} AND ${nextDistinctDaysExpr} >= ${ERROR_MASTERY_MIN_DISTINCT_DAYS} AND ${nextProductiveExpr} >= ${ERROR_MASTERY_MIN_PRODUCTIVE})`,
            lastSeenAt: new Date(),
          })
          .where(
            and(
              eq(schema.userErrorMastery.userId, user.id),
              eq(schema.userErrorMastery.dialectId, p.dialectId),
              inArray(schema.userErrorMastery.errorTag, Array.from(cureTags))
            )
          );
      }
    }

    // Live remedial rule-repair burst (Stage 2+ only so beginners aren't overwhelmed!)
    let remedialDrill = null;
    if (!wasCorrect && diagnosis && !isIntroStage && diagnosis.tag !== "other") {
      const repairRows = (p.maxUnitNumber != null
        ? await db
            .select({ drill: schema.morphologyDrills })
            .from(schema.morphologyDrills)
            .innerJoin(schema.units, eq(schema.morphologyDrills.unitId, schema.units.id))
            .where(
              and(
                eq(schema.morphologyDrills.dialectId, p.dialectId),
                eq(schema.morphologyDrills.errorTagTarget, diagnosis.tag),
                sql`${schema.morphologyDrills.id} != ${p.lexemeId}`,
                lte(schema.units.unitNumber, p.maxUnitNumber)
              )
            )
            .orderBy(sql`random()`)
            .limit(1)
            .then((rows) => rows.map((r) => r.drill))
        : await db
            .select()
            .from(schema.morphologyDrills)
            .where(
              and(
                eq(schema.morphologyDrills.dialectId, p.dialectId),
                eq(schema.morphologyDrills.errorTagTarget, diagnosis.tag),
                sql`${schema.morphologyDrills.id} != ${p.lexemeId}`
              )
            )
            .orderBy(sql`random()`)
            .limit(1)) as MorphologyRow[];

      if (repairRows[0]) {
        remedialDrill = buildMorphologyExercise({
          drill: repairRows[0],
          dialectId: p.dialectId,
          index: 99,
          reinforcementSource: "remedial_burst",
        });
      }
    }

    const isRecognitionMc =
      p.exerciseKind === "meaning_choice" ||
      p.exerciseKind === "arabic_choice" ||
      p.exerciseKind === "cloze" ||
      p.exerciseKind === "verb_drill" ||
      p.exerciseKind === "contrast_pick" ||
      p.exerciseKind === "audio_first_pick" ||
      p.exerciseKind === "minimal_pair_snipe" ||
      p.exerciseKind === "dialogue_sprint" ||
      (p.exerciseKind === "register_swap" && p.selectedOptionCorrect !== undefined);

    let nextDueDays = 0;
    let nextHarakatStage = 0;
    let cardId: string | null = null;
    let isNewCard = false;
    let gradeNum = 0;
    let scheduledCardKind: string | null = null;
    let scheduledCardKey: string | null = null;

    if (cardRef) {
      const cardCols = toPolymorphicCardColumns(cardRef);
      scheduledCardKind = cardCols.cardKind;
      scheduledCardKey = cardCols.cardKey;

      const cardLookupWhere = isLexemeCard
        ? and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, p.dialectId),
            eq(schema.userFsrsCards.lexemeId, cardRef.lexemeId!),
            eq(schema.userFsrsCards.skill, p.skill)
          )
        : and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, p.dialectId),
            eq(schema.userFsrsCards.cardKey, cardCols.cardKey),
            eq(schema.userFsrsCards.skill, p.skill)
          );

      const [existing] = await db
        .select()
        .from(schema.userFsrsCards)
        .where(cardLookupWhere)
        .limit(1);

      if (isTeachIntro && isLexemeCard) {
        // CRITICAL PEDAGOGY FIX: teach_card introduces the card with neutral state=0, reps=0!
        // It does NOT poison FSRS difficulty or stability with a fake Rating.Hard!
        if (!existing) {
          const intro = await createIntroducedCardSnapshot(new Date(), p.skill);
          const [inserted] = await db
            .insert(schema.userFsrsCards)
            .values({
              userId: user.id,
              dialectId: p.dialectId,
              lexemeId: cardCols.lexemeId,
              cardKind: cardCols.cardKind,
              cardKey: cardCols.cardKey,
              skill: p.skill,
              state: intro.state,
              dueAt: intro.dueAt,
              stability: intro.stability,
              difficulty: intro.difficulty,
              elapsedDays: intro.elapsedDays,
              scheduledDays: intro.scheduledDays,
              learningSteps: intro.learningSteps,
              reps: 0,
              lapses: 0,
              lastReviewAt: null,
              harakatStage: 0,
              correctStreak: 0,
              totalCorrect: 0,
              totalWrong: 0,
              rawCard: intro.rawCard,
            })
            .onConflictDoNothing({
              target: [
                schema.userFsrsCards.userId,
                schema.userFsrsCards.lexemeId,
                schema.userFsrsCards.skill,
              ],
            })
            .returning({ id: schema.userFsrsCards.id });
          cardId = inserted?.id ?? null;
          isNewCard = Boolean(inserted);
        }
      } else if (!isTeachIntro) {
        const hintLevelUsed = effectiveHintLevel;

        // Query by cardKey so both lexemes (backfilled in 0001_polymorphic_fsrs_cards.sql)
        // and non-lexeme drills hit revlogs_user_dialect_card_key_idx directly.
        const priorLogsWhere = and(
          eq(schema.reviewLogs.userId, user.id),
          eq(schema.reviewLogs.dialectId, p.dialectId),
          eq(schema.reviewLogs.cardKey, cardCols.cardKey)
        );

        const priorLogs = await db
          .select({
            lexemeId: schema.reviewLogs.lexemeId,
            cardKey: schema.reviewLogs.cardKey,
            wasCorrect: schema.reviewLogs.wasCorrect,
            responseMs: schema.reviewLogs.responseMs,
            fsrsLog: schema.reviewLogs.fsrsLog,
            createdAt: schema.reviewLogs.createdAt,
          })
          .from(schema.reviewLogs)
          .where(priorLogsWhere)
          .orderBy(desc(schema.reviewLogs.createdAt))
          .limit(30);

        const priorReinforcement = computeLexemeReinforcement(
          priorLogs.map((l) => ({
            lexemeId: l.cardKey ?? l.lexemeId ?? cardCols.cardKey,
            wasCorrect: l.wasCorrect,
            responseMs: l.responseMs,
            hintLevelUsed: extractHintLevelFromLog(l.fsrsLog),
            createdAt: l.createdAt,
          }))
        );

        const grade =
          p.exerciseKind === "teach_card" && p.alreadyKnown
            ? Rating.Good
            : verdict === "almost"
              ? Rating.Hard
              : computeEffectiveFsrsRating({
                  wasCorrect,
                  hintLevel: hintLevelUsed,
                  usedHint: p.usedHint,
                  responseMs: p.responseMs,
                  isRecognitionMc,
                  recentHintRate: priorReinforcement.recentHintRate,
                  reps: existing?.reps ?? 0,
                  distinctDays: priorReinforcement.distinctDays,
                });
        gradeNum = Number(grade);
        isNewCard = !existing || existing.reps === 0;

        const fsrsResult = await scheduleFsrsReview({
          existingRawCard: existing?.reps ? existing.rawCard ?? null : null,
          previousHarakatStage: existing?.harakatStage ?? 0,
          grade,
          skill: p.skill,
        });

        nextDueDays = fsrsResult.scheduledDays;
        nextHarakatStage =
          isLexemeCard &&
          p.usedVowelPeek &&
          p.skill === "reading_plain" &&
          fsrsResult.harakatStage >= 2
            ? Math.min(1, existing?.harakatStage ?? 0)
            : fsrsResult.harakatStage;

        // Atomic upsert eliminates HTTP 500 unique-violation races on rapid double-taps.
        // Lexeme rows keep the legacy unique index target; non-lexeme rows use the
        // dialect-scoped polymorphic unique index so tracks can never bleed.
        const conflictTarget = isLexemeCard
          ? [
              schema.userFsrsCards.userId,
              schema.userFsrsCards.lexemeId,
              schema.userFsrsCards.skill,
            ]
          : [
              schema.userFsrsCards.userId,
              schema.userFsrsCards.dialectId,
              schema.userFsrsCards.cardKey,
              schema.userFsrsCards.skill,
            ];

        const [upserted] = await db
          .insert(schema.userFsrsCards)
          .values({
            userId: user.id,
            dialectId: p.dialectId,
            lexemeId: cardCols.lexemeId,
            cardKind: cardCols.cardKind,
            cardKey: cardCols.cardKey,
            skill: p.skill,
            state: fsrsResult.state,
            dueAt: fsrsResult.dueAt,
            stability: fsrsResult.stability,
            difficulty: fsrsResult.difficulty,
            elapsedDays: fsrsResult.elapsedDays,
            scheduledDays: fsrsResult.scheduledDays,
            learningSteps: fsrsResult.learningSteps,
            reps: fsrsResult.reps,
            lapses: effectiveOverride ? (existing?.lapses ?? 0) : fsrsResult.lapses,
            lastReviewAt: fsrsResult.lastReviewAt,
            harakatStage: nextHarakatStage,
            correctStreak: cleanCorrect ? (existing?.correctStreak ?? 0) + 1 : 0,
            totalCorrect: (existing?.totalCorrect ?? 0) + (cleanCorrect ? 1 : 0),
            totalWrong:
              (existing?.totalWrong ?? 0) + (effectiveOverride ? 0 : cleanCorrect ? 0 : 1),
            rawCard: fsrsResult.rawCard,
          })
          .onConflictDoUpdate({
            target: conflictTarget,
            set: {
              cardKind: cardCols.cardKind,
              cardKey: cardCols.cardKey,
              state: fsrsResult.state,
              dueAt: fsrsResult.dueAt,
              stability: fsrsResult.stability,
              difficulty: fsrsResult.difficulty,
              elapsedDays: fsrsResult.elapsedDays,
              scheduledDays: fsrsResult.scheduledDays,
              learningSteps: fsrsResult.learningSteps,
              reps: fsrsResult.reps,
              lapses: effectiveOverride ? sql`${schema.userFsrsCards.lapses}` : fsrsResult.lapses,
              lastReviewAt: fsrsResult.lastReviewAt,
              harakatStage: nextHarakatStage,
              correctStreak: cleanCorrect
                ? sql`${schema.userFsrsCards.correctStreak} + 1`
                : 0,
              totalCorrect: sql`${schema.userFsrsCards.totalCorrect} + ${cleanCorrect ? 1 : 0}`,
              totalWrong: sql`${schema.userFsrsCards.totalWrong} + ${effectiveOverride || cleanCorrect ? 0 : 1}`,
              rawCard: fsrsResult.rawCard,
            },
          })
          .returning({ id: schema.userFsrsCards.id });
        cardId = upserted?.id ?? existing?.id ?? null;

        await db.insert(schema.reviewLogs).values({
          userId: user.id,
          dialectId: p.dialectId,
          cardId,
          lexemeId: cardCols.lexemeId,
          cardKind: cardCols.cardKind,
          cardKey: cardCols.cardKey,
          skill: p.skill,
          exerciseType: p.exerciseKind,
          rating: gradeNum,
          wasCorrect,
          userInput: p.userInput.slice(0, 200),
          expected: p.expectedArabic.slice(0, 200),
          responseMs: p.responseMs,
          errorTag: diagnosis?.tag ?? null,
          fsrsLog: {
            ...fsrsResult.fsrsLog,
            hintLevelUsed,
            sessionId: p.sessionId ?? null,
            usedVowelPeek: Boolean(p.usedVowelPeek),
            isRetry: Boolean(p.isRetry),
            ...(effectiveOverride ? { isOverride: true } : {}),
          },
        });
      }
    }

    if (!wasCorrect && diagnosis && !isIntroStage && !effectiveOverride) {
      await db.insert(schema.errorEvents).values({
        userId: user.id,
        dialectId: p.dialectId,
        lexemeId: lexRow ? p.lexemeId : null,
        errorTag: diagnosis.tag,
        userAnswer: p.userInput.slice(0, 200),
        expectedAnswer: p.expectedArabic.slice(0, 200),
        explanation: diagnosis.explanation,
      });
    }

    // Only count real recall attempts toward dailyActivity reviewed/newCardsLearned/correct/wrong
    if (!isTeachIntro && !effectiveOverride) {
      await db
        .insert(schema.dailyActivity)
        .values({
          userId: user.id,
          dialectId: p.dialectId,
          date: todayIso,
          cardsReviewed: isNewCard ? 0 : 1,
          newCardsLearned: isNewCard ? 1 : 0,
          minutesStudied: Math.min(2, p.responseMs / 60000),
          correctCount: cleanCorrect ? 1 : 0,
          wrongCount: cleanCorrect ? 0 : 1,
        })
        .onConflictDoUpdate({
          target: [
            schema.dailyActivity.userId,
            schema.dailyActivity.dialectId,
            schema.dailyActivity.date,
          ],
          set: {
            cardsReviewed: sql`${schema.dailyActivity.cardsReviewed} + ${isNewCard ? 0 : 1}`,
            newCardsLearned: sql`${schema.dailyActivity.newCardsLearned} + ${isNewCard ? 1 : 0}`,
            minutesStudied: sql`${schema.dailyActivity.minutesStudied} + ${Math.min(2, p.responseMs / 60000)}`,
            correctCount: sql`${schema.dailyActivity.correctCount} + ${cleanCorrect ? 1 : 0}`,
            wrongCount: sql`${schema.dailyActivity.wrongCount} + ${cleanCorrect ? 0 : 1}`,
          },
        });
    }

    return NextResponse.json({
      wasCorrect,
      verdict,
      aiJudged,
      coachingQuotaBlocked,
      softNote,
      diagnosis,
      remedialDrill,
      nextDueDays,
      nextHarakatStage,
      grade: gradeNum,
      cardKind: scheduledCardKind,
      cardKey: scheduledCardKey,
    });
  } catch (err) {
    console.error("session/answer error:", err);
    return NextResponse.json({ error: "Failed to record answer." }, { status: 500 });
  }
}
