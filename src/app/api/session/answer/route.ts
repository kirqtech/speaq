import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  matchArabiziInput,
  matchArabicScript,
  normalizeArabicForComparison,
} from "@/lib/arabic/translit";
import { classifyAnswerError } from "@/lib/arabic/diagnostics";
import { ratingFromOutcome, scheduleFsrsReview, Rating } from "@/lib/fsrs/scheduler";
import { evaluateFreeTranslation, judgeAnswerWithDecisionModel } from "@/lib/ai/gemini";
import { todayIsoDate } from "@/lib/ai/models";
import { buildMorphologyExercise } from "@/lib/engine/exercise-generator";
import type { MorphologyRow } from "@/lib/engine/types";

const answerSchema = z.object({
  dialectId: z.enum(["shami", "algerian"]),
  lexemeId: z.string(),
  exerciseKind: z.enum([
    "teach_card",
    "meaning_choice",
    "arabic_choice",
    "type_arabizi",
    "type_arabic",
    "tile_build",
    "cloze",
    "verb_drill",
    "contrast_pick",
    "morphology_snap",
    "free_translate",
  ]),
  skill: z.enum(["recognition", "production", "reading_plain"]),
  userInput: z.string(),
  selectedOptionCorrect: z.boolean().optional(),
  selectedTrapReason: z.string().optional(),
  expectedArabic: z.string(),
  expectedPlain: z.string(),
  expectedTranslit: z.array(z.string()),
  expectedEn: z.string(),
  expectedTileOrder: z.array(z.string()).optional(),
  usedHint: z.boolean().default(false),
  responseMs: z.number().int().min(0).max(300000).default(4000),
  allowAiJudge: z.boolean().default(false),
  errorTagTarget: z.string().nullable().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  alreadyKnown: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid answer submission." }, { status: 400 });
    }

    const p = parsed.data;
    const prefs = await ensureUserPreferences(user.id);

    let wasCorrect = false;
    let verdict: "correct" | "almost" | "wrong" | "fusha_leak" | "dialect_leak" = "wrong";
    let aiJudged = false;
    let aiExplanation: string | null = null;
    let aiGermanTip: string | null = null;
    let scriptMode: "arabic" | "latin" | "tiles" = "latin";

    if (p.exerciseKind === "teach_card") {
      // Zero-friendly teach card: marks word as introduced (or Easy if user already knows it!)
      wasCorrect = true;
      verdict = "correct";
    } else if (
      p.exerciseKind === "meaning_choice" ||
      p.exerciseKind === "arabic_choice" ||
      p.exerciseKind === "cloze" ||
      p.exerciseKind === "verb_drill" ||
      p.exerciseKind === "contrast_pick"
    ) {
      wasCorrect = Boolean(p.selectedOptionCorrect);
      verdict = wasCorrect ? "correct" : "wrong";
    } else if (p.exerciseKind === "morphology_snap") {
      scriptMode = "tiles";
      const expectedSeq = (p.expectedTileOrder ?? []).join("|");
      wasCorrect = expectedSeq
        ? p.userInput === expectedSeq
        : normalizeArabicForComparison(p.userInput) === normalizeArabicForComparison(p.expectedArabic);
      verdict = wasCorrect ? "correct" : "wrong";
    } else if (p.exerciseKind === "tile_build") {
      scriptMode = "tiles";
      wasCorrect =
        normalizeArabicForComparison(p.userInput) === normalizeArabicForComparison(p.expectedArabic);
      verdict = wasCorrect ? "correct" : "wrong";
    } else if (p.exerciseKind === "free_translate") {
      // Deterministic exact check first so we save AI quota when spot-on!
      const hasArabic = /[\u0600-\u06FF]/.test(p.userInput);
      const exactHit = hasArabic
        ? matchArabicScript(p.expectedArabic, p.userInput).complete
        : matchArabiziInput(
            p.expectedArabic,
            p.expectedTranslit,
            p.userInput,
            p.dialectId,
            prefs.arabiziSettings,
            true
          ).complete;
      if (exactHit) {
        wasCorrect = true;
        verdict = "correct";
      } else {
        const evalRes = await evaluateFreeTranslation({
          userId: user.id,
          dialectId: p.dialectId,
          promptEn: p.expectedEn,
          referenceAr: p.expectedArabic,
          referenceTr: p.expectedTranslit[0] ?? "",
          userAnswer: p.userInput,
          showGermanHints: prefs.showGermanHints,
        });
        aiJudged = !evalRes.quotaBlocked;
        verdict = evalRes.verdict;
        wasCorrect = evalRes.verdict === "correct";
        aiExplanation = evalRes.explanation;
        aiGermanTip = evalRes.germanTip ?? null;
      }
    } else if (p.exerciseKind === "type_arabic") {
      scriptMode = "arabic";
      wasCorrect = matchArabicScript(p.expectedArabic, p.userInput).complete;
      verdict = wasCorrect ? "correct" : "wrong";
    } else {
      const hasArabicChars = /[\u0600-\u06FF]/.test(p.userInput);
      if (hasArabicChars) {
        scriptMode = "arabic";
        wasCorrect = matchArabicScript(p.expectedArabic, p.userInput).complete;
      } else {
        scriptMode = "latin";
        wasCorrect = matchArabiziInput(
          p.expectedArabic,
          p.expectedTranslit,
          p.userInput,
          p.dialectId,
          prefs.arabiziSettings,
          true
        ).complete;
      }
      verdict = wasCorrect ? "correct" : "wrong";
    }

    // Optional Decision-2 second opinion on free-text misses
    if (
      !wasCorrect &&
      !aiJudged &&
      p.allowAiJudge &&
      (p.exerciseKind === "type_arabizi" || p.exerciseKind === "type_arabic" || p.exerciseKind === "tile_build") &&
      p.userInput.trim().length >= 2
    ) {
      const judge = await judgeAnswerWithDecisionModel({
        userId: user.id,
        dialectId: p.dialectId,
        promptEn: p.expectedEn,
        expectedArabic: p.expectedArabic,
        userAnswer: p.userInput,
      });
      if (!judge.quotaBlocked && judge.confidence >= 0.72) {
        aiJudged = true;
        verdict = judge.verdict;
        if (judge.verdict === "correct") wasCorrect = true;
      }
    }

    const diagnosis = wasCorrect
      ? null
      : p.selectedTrapReason
        ? {
            tag: "dialect_leak" as const,
            title: "Dialect trap!",
            explanation: p.selectedTrapReason,
          }
        : aiExplanation
          ? {
              tag: (verdict === "fusha_leak" || verdict === "dialect_leak" ? verdict : "vocab_recall") as
                | "fusha_leak"
                | "dialect_leak"
                | "vocab_recall",
              title:
                verdict === "almost"
                  ? "Very close — minor tweak"
                  : verdict === "fusha_leak"
                    ? "Fusha leak detected"
                    : verdict === "dialect_leak"
                      ? "Cross-dialect leak"
                      : "Coach feedback",
              explanation: aiExplanation,
              germanTip: aiGermanTip ?? undefined,
            }
          : classifyAnswerError({
              dialectId: p.dialectId,
              userAnswer: p.userInput,
              expectedArabic: p.expectedArabic,
              expectedTranslit: p.expectedTranslit[0],
              scriptMode,
            });

    const db = getDb();

    // RL Error Mastery Tracking: skip harsh penalty on Stage 1 first exposure!
    const isIntroStage = p.exerciseKind === "teach_card" || (p.stageNumber ?? 2) <= 1;
    if (!wasCorrect && diagnosis && !isIntroStage) {
      await db
        .insert(schema.userErrorMastery)
        .values({
          userId: user.id,
          dialectId: p.dialectId,
          errorTag: diagnosis.tag,
          totalMisses: 1,
          recoveryStreak: 0,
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
            cured: false,
            lastSeenAt: new Date(),
          },
        });
    } else if (wasCorrect && p.errorTagTarget) {
      await db
        .update(schema.userErrorMastery)
        .set({
          recoveryStreak: sql`${schema.userErrorMastery.recoveryStreak} + 1`,
          cured: sql`(${schema.userErrorMastery.recoveryStreak} + 1) >= 3`,
          lastSeenAt: new Date(),
        })
        .where(
          and(
            eq(schema.userErrorMastery.userId, user.id),
            eq(schema.userErrorMastery.dialectId, p.dialectId),
            eq(schema.userErrorMastery.errorTag, p.errorTagTarget)
          )
        );
    }

    // LIVE REMEDIAL RULE-REPAIR BURST: only fire from Stage 2+ so Day-1 beginners aren't slammed!
    let remedialDrill = null;
    if (!wasCorrect && diagnosis && !isIntroStage && diagnosis.tag !== "other") {
      const repairRows = (await db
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

    // FSRS card update
    const lexExists = await db
      .select({ id: schema.lexemes.id })
      .from(schema.lexemes)
      .where(eq(schema.lexemes.id, p.lexemeId))
      .limit(1);

    let nextDueDays = 0;
    let nextHarakatStage = 0;
    let cardId: string | null = null;
    let isNewCard = false;

    const grade =
      p.exerciseKind === "teach_card"
        ? p.alreadyKnown
          ? Rating.Easy
          : Rating.Hard
        : verdict === "almost"
          ? Rating.Hard
          : ratingFromOutcome({
              wasCorrect,
              usedHint: p.usedHint,
              responseMs: p.responseMs,
            });

    if (lexExists[0]) {
      const [existing] = await db
        .select()
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.lexemeId, p.lexemeId),
            eq(schema.userFsrsCards.skill, p.skill)
          )
        )
        .limit(1);

      isNewCard = !existing;
      const fsrsResult = await scheduleFsrsReview({
        existingRawCard: existing?.rawCard ?? null,
        previousHarakatStage: existing?.harakatStage ?? 0,
        grade,
      });

      nextDueDays = fsrsResult.scheduledDays;
      nextHarakatStage = fsrsResult.harakatStage;

      if (existing) {
        const [updated] = await db
          .update(schema.userFsrsCards)
          .set({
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
            correctStreak: wasCorrect ? existing.correctStreak + 1 : 0,
            totalCorrect: existing.totalCorrect + (wasCorrect ? 1 : 0),
            totalWrong: existing.totalWrong + (wasCorrect ? 0 : 1),
            rawCard: fsrsResult.rawCard,
          })
          .where(eq(schema.userFsrsCards.id, existing.id))
          .returning({ id: schema.userFsrsCards.id });
        cardId = updated?.id ?? existing.id;
      } else {
        const [inserted] = await db
          .insert(schema.userFsrsCards)
          .values({
            userId: user.id,
            dialectId: p.dialectId,
            lexemeId: p.lexemeId,
            skill: p.skill,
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
            correctStreak: wasCorrect ? 1 : 0,
            totalCorrect: wasCorrect ? 1 : 0,
            totalWrong: wasCorrect ? 0 : 1,
            rawCard: fsrsResult.rawCard,
          })
          .returning({ id: schema.userFsrsCards.id });
        cardId = inserted?.id ?? null;
      }

      await db.insert(schema.reviewLogs).values({
        userId: user.id,
        dialectId: p.dialectId,
        cardId,
        lexemeId: p.lexemeId,
        skill: p.skill,
        exerciseType: p.exerciseKind,
        rating: Number(grade),
        wasCorrect,
        userInput: p.userInput.slice(0, 200),
        expected: p.expectedArabic.slice(0, 200),
        responseMs: p.responseMs,
        errorTag: diagnosis?.tag ?? null,
        fsrsLog: fsrsResult.fsrsLog,
      });
    }

    if (!wasCorrect && diagnosis) {
      await db.insert(schema.errorEvents).values({
        userId: user.id,
        dialectId: p.dialectId,
        lexemeId: lexExists[0] ? p.lexemeId : null,
        errorTag: diagnosis.tag,
        userAnswer: p.userInput.slice(0, 200),
        expectedAnswer: p.expectedArabic.slice(0, 200),
        explanation: diagnosis.explanation,
      });
    }

    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId: p.dialectId,
        date: todayIsoDate(),
        cardsReviewed: isNewCard ? 0 : 1,
        newCardsLearned: isNewCard ? 1 : 0,
        minutesStudied: Math.min(2, p.responseMs / 60000),
        correctCount: wasCorrect ? 1 : 0,
        wrongCount: wasCorrect ? 0 : 1,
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
          correctCount: sql`${schema.dailyActivity.correctCount} + ${wasCorrect ? 1 : 0}`,
          wrongCount: sql`${schema.dailyActivity.wrongCount} + ${wasCorrect ? 0 : 1}`,
        },
      });

    return NextResponse.json({
      wasCorrect,
      verdict,
      aiJudged,
      diagnosis,
      remedialDrill,
      nextDueDays,
      nextHarakatStage,
      grade: Number(grade),
    });
  } catch (err) {
    console.error("session/answer error:", err);
    return NextResponse.json({ error: "Failed to record answer." }, { status: 500 });
  }
}
