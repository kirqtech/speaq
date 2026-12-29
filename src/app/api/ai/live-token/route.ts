import { NextResponse } from "next/server";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { getTrackMeta, resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { createLiveVoiceToken } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`ai:live-token:${user.id}`, { max: 20, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many voice call requests. Please wait a moment.", code: "RATE_LIMITED" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);
    const unitIdParam = searchParams.get("unitId")?.trim() || null;
    const db = getDb();

    const [seenCountRows, unitProgressRows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            sql`${schema.userFsrsCards.reps} >= 1`
          )
        ),
      unitIdParam
        ? db
            .select({
              total: sql<number>`count(distinct ${schema.lexemes.id})::int`,
              seen: sql<number>`count(distinct case when ${schema.userFsrsCards.reps} >= 1 then ${schema.lexemes.id} end)::int`,
            })
            .from(schema.lexemes)
            .leftJoin(
              schema.userFsrsCards,
              and(
                eq(schema.userFsrsCards.lexemeId, schema.lexemes.id),
                eq(schema.userFsrsCards.userId, user.id),
                eq(schema.userFsrsCards.dialectId, dialectId)
              )
            )
            .where(
              and(
                eq(schema.lexemes.unitId, unitIdParam),
                eq(schema.lexemes.dialectId, dialectId)
              )
            )
        : Promise.resolve([]),
    ]);

    const seenWordsCount = Number(seenCountRows[0]?.count ?? 0);
    const unitTotal = Number(unitProgressRows[0]?.total ?? 0);
    const unitSeen = Number(unitProgressRows[0]?.seen ?? 0);
    const unitProgressPct =
      unitTotal > 0 ? Math.min(100, Math.round((unitSeen / unitTotal) * 100)) : 0;

    return NextResponse.json({
      dialectId,
      seenWordsCount,
      unitProgressPct,
    });
  } catch (err) {
    console.error("ai/live-token GET error:", err);
    return NextResponse.json({ error: "Could not load voice readiness." }, { status: 500 });
  }
}

const liveSchema = z.object({
  dialectId: trackIdSchema.optional(),
  unitId: z.string().trim().min(1).max(100).optional(),
  scenarioSlug: z.string().trim().min(1).max(120).optional(),
  scenarioContext: z.string().trim().max(400).optional(),
  mode: z.enum(["boss", "scenario", "free"]).optional(),
  pace: z.enum(["slow", "natural", "brisk"]).optional(),
  registerMode: z.enum(["street", "polite", "natural"]).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`ai:live-token:${user.id}`, { max: 20, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many voice call requests. Please wait a moment.", code: "RATE_LIMITED" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (body === null || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const parsed = liveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const db = getDb();

    const [unitRows, unitLexemeRows, scenarioRows, seenLexemeRows, seenCountRows, activeErrorRows] =
      await Promise.all([
        parsed.data.unitId
          ? db
              .select({
                id: schema.units.id,
                title: schema.units.title,
                goalSummary: schema.units.goalSummary,
              })
              .from(schema.units)
              .where(
                and(eq(schema.units.id, parsed.data.unitId), eq(schema.units.dialectId, dialectId))
              )
              .limit(1)
          : Promise.resolve([]),
        parsed.data.unitId
          ? db
              .select({
                ar: schema.lexemes.arabicVoweled,
                plain: schema.lexemes.arabicPlain,
                translit: schema.lexemes.translit,
                en: schema.lexemes.translationEn,
              })
              .from(schema.lexemes)
              .where(
                and(
                  eq(schema.lexemes.unitId, parsed.data.unitId),
                  eq(schema.lexemes.dialectId, dialectId)
                )
              )
              .orderBy(asc(schema.lexemes.frequencyRank), asc(schema.lexemes.id))
              .limit(12)
          : Promise.resolve([]),
        parsed.data.scenarioSlug
          ? db
              .select({
                title: schema.scenarios.title,
                setting: schema.scenarios.setting,
                objective: schema.scenarios.objective,
                roleplayPrompt: schema.scenarios.roleplayPrompt,
              })
              .from(schema.scenarios)
              .where(
                and(
                  eq(schema.scenarios.slug, parsed.data.scenarioSlug),
                  eq(schema.scenarios.dialectId, dialectId)
                )
              )
              .limit(1)
          : Promise.resolve([]),
        db
          .select({
            ar: schema.lexemes.arabicVoweled,
            translit: schema.lexemes.translit,
            en: schema.lexemes.translationEn,
          })
          .from(schema.userFsrsCards)
          .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
          .where(
            and(
              eq(schema.userFsrsCards.userId, user.id),
              eq(schema.userFsrsCards.dialectId, dialectId),
              sql`${schema.userFsrsCards.reps} >= 1`
            )
          )
          .orderBy(desc(schema.userFsrsCards.stability), asc(schema.lexemes.id))
          .limit(30),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(schema.userFsrsCards)
          .where(
            and(
              eq(schema.userFsrsCards.userId, user.id),
              eq(schema.userFsrsCards.dialectId, dialectId),
              sql`${schema.userFsrsCards.reps} >= 1`
            )
          ),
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
          .orderBy(
            desc(schema.userErrorMastery.totalMisses),
            desc(schema.userErrorMastery.lastSeenAt)
          )
          .limit(3),
      ]);

    const unit = unitRows[0] ?? null;
    const scenario = scenarioRows[0] ?? null;
    const unitTitle = unit?.title ?? null;
    const unitGoal = unit?.goalSummary ?? null;
    const scenarioTitle = scenario?.title ?? null;
    const activeErrorTags = activeErrorRows.map((row) => row.errorTag);
    const knownWordsCount = Number(seenCountRows[0]?.count ?? seenLexemeRows.length);
    const targetWords = unitLexemeRows.map((row) => ({
      ar: row.ar,
      plain: row.plain,
      tr: row.translit[0] ?? "",
      en: row.en,
    }));
    const targetWordStrings = targetWords.map((w) =>
      w.tr ? `${w.ar} (${w.tr} = ${w.en})` : `${w.ar} (${w.en})`
    );
    const knownWords = Array.from(
      new Set(seenLexemeRows.map((row) => row.ar.trim()).filter(Boolean))
    ).slice(0, 30);

    const trackMeta = getTrackMeta(dialectId);
    const defaultContext =
      trackMeta.prompts.chatSettingContext ??
      `Ordering coffee and chatting casually with a friendly ${trackMeta.shortName} speaker.`;

    let scenarioContext = defaultContext;
    if (scenario && parsed.data.scenarioContext) {
      scenarioContext = `${scenario.title} (${scenario.setting}): ${parsed.data.scenarioContext}`;
    } else if (scenario) {
      scenarioContext = `${scenario.title} (${scenario.setting}): ${scenario.roleplayPrompt} Objective: ${scenario.objective}`;
    } else if (parsed.data.scenarioContext) {
      scenarioContext = parsed.data.scenarioContext;
    } else if (unit) {
      scenarioContext = `Unit Boss Call — ${unit.title}. Goal: ${unit.goalSummary}. Hold a realistic everyday spoken conversation where the learner accomplishes this goal.`;
    }

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        {
          error: BYOK_REQUIRED_MESSAGE,
          code: BYOK_REQUIRED_CODE,
          configError: true,
          notice: BYOK_REQUIRED_MESSAGE,
          unitTitle,
          targetWords,
          activeErrorTags,
          scenarioTitle,
        },
        { status: 403 }
      );
    }
    const tokenData = await createLiveVoiceToken({
      userId: user.id,
      dialectId,
      scenarioContext,
      unitTitle,
      unitGoal,
      targetWords: targetWordStrings,
      knownWords,
      knownWordsCount,
      activeErrorTags,
      mode: parsed.data.mode,
      registerMode: parsed.data.registerMode,
      pace: parsed.data.pace,
      apiKey: resolvedKey.apiKey,
      keySource: "byok",
    });

    const payload = {
      ...tokenData,
      unitTitle,
      targetWords,
      activeErrorTags,
      scenarioTitle,
      knownWordsCount,
    };

    if (tokenData.configError) {
      return NextResponse.json({ ...payload, code: BYOK_REQUIRED_CODE }, { status: 403 });
    }

    return NextResponse.json(payload);
  } catch (err) {
    console.error("ai/live-token error:", err);
    const status =
      err && typeof err === "object" ? Number((err as { status?: unknown }).status ?? 0) : 0;
    const rawMsg =
      err && typeof err === "object" ? String((err as { message?: unknown }).message ?? "") : "";

    if (status === 429 || /429|RESOURCE_EXHAUSTED|rate[- ]?limit|quota/i.test(rawMsg)) {
      return NextResponse.json(
        {
          error:
            "Your Gemini API key is temporarily rate-limited. Wait a moment and try starting the call again.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    if (
      status === 400 ||
      status === 401 ||
      status === 403 ||
      /API_KEY_INVALID|invalid api key|expired|PERMISSION_DENIED|UNAUTHENTICATED/i.test(rawMsg)
    ) {
      return NextResponse.json(
        {
          error:
            "Google AI Studio rejected your Gemini API key. Check that it is valid and active in Settings.",
          code: "BYOK_INVALID",
          configError: true,
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: "Could not start live voice session. Please try again in a moment." },
      { status: 500 }
    );
  }
}
