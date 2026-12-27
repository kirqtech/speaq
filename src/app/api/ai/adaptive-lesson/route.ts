import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { getTrackMeta, resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { generateAdaptiveReinforcementLesson } from "@/lib/ai/gemini";
import type { ExerciseItem } from "@/lib/engine/types";

const reqSchema = z.object({
  dialectId: trackIdSchema.optional(),
});

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const parsed = reqSchema.safeParse(body);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(
      parsed.success ? parsed.data.dialectId : undefined,
      prefs.activeDialect
    );

    const db = getDb();

    // Pull weakest words + unrecovered error patterns straight from Neon!
    const [weakCards, activeErrors] = await Promise.all([
      db
        .select({
          arabic: schema.lexemes.arabicVoweled,
          en: schema.lexemes.translationEn,
          stability: schema.userFsrsCards.stability,
          lapses: schema.userFsrsCards.lapses,
        })
        .from(schema.userFsrsCards)
        .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId)
          )
        )
        .orderBy(desc(schema.userFsrsCards.lapses), asc(schema.userFsrsCards.stability))
        .limit(8),
      db
        .select({ errorTag: schema.userErrorMastery.errorTag })
        .from(schema.userErrorMastery)
        .where(
          and(
            eq(schema.userErrorMastery.userId, user.id),
            eq(schema.userErrorMastery.dialectId, dialectId),
            eq(schema.userErrorMastery.cured, false)
          )
        )
        .orderBy(desc(schema.userErrorMastery.totalMisses))
        .limit(4),
    ]);

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        { error: BYOK_REQUIRED_MESSAGE, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }
    const result = await generateAdaptiveReinforcementLesson({
      userId: user.id,
      dialectId,
      weakWords: weakCards.map((w) => `${w.arabic} (${w.en})`),
      activeErrorTags: activeErrors.map((e) => e.errorTag),
      apiKey: resolvedKey.apiKey,
      keySource: "byok",
    });

    if (result.configError) {
      return NextResponse.json(
        {
          error: result.notice ?? BYOK_REQUIRED_MESSAGE,
          code: BYOK_REQUIRED_CODE,
          configError: true,
        },
        { status: 403 }
      );
    }

    if (result.quotaBlocked) {
      return NextResponse.json({ error: result.notice ?? "Quota reached.", quotaBlocked: true }, { status: 429 });
    }

    const exercises: ExerciseItem[] = result.drills.map((d, idx) => {
      const useFree = idx >= 4; // First 4 build tiles, final 2 real free sentence translations!
      if (useFree) {
        return {
          id: `ai-custom:${dialectId}:${idx}`,
          kind: "free_translate",
          skill: "production",
          dialectId,
          lexemeId: `ai-custom-${idx}`,
          promptBadge: "AI Targeted · Synthesis",
          promptQuestion: `Translate into natural ${getTrackMeta(dialectId).prompts.displayLabel}:`,
          promptEn: d.englishPrompt,
          grammarNote: d.grammarNote,
          harakatStage: 0,
          expectedArabic: d.expectedArabic,
          expectedPlain: d.expectedPlain,
          expectedTranslit: [d.expectedTranslit],
          expectedEn: d.englishPrompt,
          reinforcementSource: "ai_custom",
          invisibleInkEligible: false,
          source: "ai_saved",
        };
      }
      const tiles = shuffle([
        ...d.tiles.map((text, ti) => ({ id: `t-${idx}-${ti}`, text, isDistractor: false })),
        ...d.distractors.slice(0, 2).map((text, di) => ({ id: `d-${idx}-${di}`, text, isDistractor: true })),
      ]);
      return {
        id: `ai-custom:${dialectId}:${idx}`,
        kind: "tile_build",
        skill: "production",
        dialectId,
        lexemeId: `ai-custom-${idx}`,
        promptBadge: "AI Targeted · Repair",
        promptQuestion: d.englishPrompt,
        promptEn: d.englishPrompt,
        grammarNote: d.grammarNote,
        harakatStage: 0,
        expectedArabic: d.expectedArabic,
        expectedPlain: d.expectedPlain,
        expectedTranslit: [d.expectedTranslit],
        expectedEn: d.englishPrompt,
        tiles,
        expectedTileOrder: d.tiles,
        reinforcementSource: "ai_custom",
        invisibleInkEligible: false,
        source: "ai_saved",
      };
    });

    const [sessionRow] = await db
      .insert(schema.learningSessions)
      .values({
        userId: user.id,
        dialectId,
        mode: "ai_custom",
      })
      .returning({ id: schema.learningSessions.id });

    return NextResponse.json({
      sessionId: sessionRow?.id ?? null,
      title: result.title || "AI Adaptive Repair Session",
      coachNote: result.coachNote,
      cached: result.cached,
      dialectId,
      mode: "ai_custom",
      exercises,
    });
  } catch (err) {
    console.error("ai/adaptive-lesson error:", err);
    return NextResponse.json({ error: "Could not synthesize adaptive lesson." }, { status: 500 });
  }
}
