import { NextResponse } from "next/server";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { VoiceTranscriptEntry } from "@/db/schema";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { BYOK_REQUIRED_CODE, resolveGeminiKey } from "@/lib/ai/byok";
import { resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import {
  buildFallbackVoiceScorecard,
  generateVoiceCallDebrief,
  type VoiceDebriefTranscriptTurn,
} from "@/lib/ai/gemini";
import { todayIsoDate } from "@/lib/ai/models";

const transcriptItemSchema = z.union([
  z.object({
    speaker: z.enum(["you", "partner"]),
    text: z.string().trim().min(1).max(1000),
    tsMs: z.number().int().min(0).optional(),
  }),
  z.object({
    role: z.enum(["user", "assistant"]),
    text: z.string().trim().min(1).max(1000),
    tsMs: z.number().int().min(0).optional(),
  }),
]);

const liveDebriefSchema = z.object({
  dialectId: trackIdSchema.optional(),
  unitId: z.string().trim().min(1).max(100).nullable().optional(),
  scenarioSlug: z.string().trim().min(1).max(120).nullable().optional(),
  scenarioTitle: z.string().trim().min(1).max(160).nullable().optional(),
  mode: z.enum(["boss", "sandbox", "rescue", "scenario", "free"]).default("boss"),
  durationSec: z.number().int().min(0).max(7200).default(0),
  transcript: z.array(transcriptItemSchema).min(1).max(120),
  targetWords: z.array(z.string().trim().min(1).max(120)).max(25).optional(),
  savedVocabCount: z.number().int().min(0).max(100).default(0),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (body === null || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const parsed = liveDebriefSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid debrief payload." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const db = getDb();

    const [unitRows, unitLexemeRows, scenarioRows, activeErrorRows] = await Promise.all([
      parsed.data.unitId
        ? db
            .select({ id: schema.units.id, title: schema.units.title })
            .from(schema.units)
            .where(
              and(eq(schema.units.id, parsed.data.unitId), eq(schema.units.dialectId, dialectId))
            )
            .limit(1)
        : Promise.resolve([]),
      parsed.data.unitId && !parsed.data.targetWords?.length
        ? db
            .select({ ar: schema.lexemes.arabicVoweled })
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
      parsed.data.scenarioSlug && !parsed.data.scenarioTitle
        ? db
            .select({ title: schema.scenarios.title })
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
        .limit(3),
    ]);

    const resolvedUnit = unitRows[0] ?? null;
    const resolvedScenarioTitle =
      parsed.data.scenarioTitle ??
      scenarioRows[0]?.title ??
      resolvedUnit?.title ??
      "Free Street Chat";
    const targetWords = parsed.data.targetWords?.length
      ? parsed.data.targetWords
      : unitLexemeRows.map((row) => row.ar);

    const normalizedTranscript: VoiceTranscriptEntry[] = parsed.data.transcript.map((item) => {
      const speaker: VoiceTranscriptEntry["speaker"] =
        "speaker" in item ? item.speaker : item.role === "user" ? "you" : "partner";
      return item.tsMs !== undefined
        ? { speaker, text: item.text, tsMs: item.tsMs }
        : { speaker, text: item.text };
    });

    const debriefTranscript: VoiceDebriefTranscriptTurn[] = normalizedTranscript.map((item) => ({
      role: item.speaker === "you" ? "user" : "assistant",
      text: item.text,
    }));

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    let debrief: Awaited<ReturnType<typeof generateVoiceCallDebrief>>;
    let mappedStatus = 200;
    let errorCode: string | undefined;

    try {
      debrief = await generateVoiceCallDebrief({
        userId: user.id,
        dialectId,
        unitTitle: resolvedUnit?.title ?? null,
        scenarioTitle: resolvedScenarioTitle,
        targetWords,
        activeErrorTags: activeErrorRows.map((row) => row.errorTag),
        transcript: debriefTranscript,
        apiKey: resolvedKey.apiKey,
        keySource: resolvedKey.source,
      });
    } catch (aiErr) {
      const status =
        aiErr && typeof aiErr === "object"
          ? Number((aiErr as { status?: unknown }).status ?? 0)
          : 0;
      const rawMsg =
        aiErr && typeof aiErr === "object"
          ? String((aiErr as { message?: unknown }).message ?? "")
          : "";

      let reason =
        "Detailed AI coaching is temporarily unavailable — your raw transcript and fallback score have been saved.";
      if (status === 429 || /429|RESOURCE_EXHAUSTED|rate[- ]?limit|quota/i.test(rawMsg)) {
        mappedStatus = 429;
        errorCode = "RATE_LIMITED";
        reason =
          "Your Gemini API key hit a temporary rate limit — your call transcript has been saved with a basic score.";
      } else if (
        status === 401 ||
        status === 403 ||
        /API_KEY_INVALID|invalid api key|expired|PERMISSION_DENIED|UNAUTHENTICATED/i.test(rawMsg)
      ) {
        mappedStatus = 403;
        errorCode = "BYOK_INVALID";
        reason =
          "Google AI Studio rejected your Gemini API key — your call transcript has been saved with a basic score.";
      }

      debrief = {
        scorecard: buildFallbackVoiceScorecard({
          dialectId,
          transcript: debriefTranscript,
          targetWords,
          reason,
        }),
        cached: false,
        quotaBlocked: mappedStatus === 429,
        configError: mappedStatus === 403,
        notice: reason,
      };
    }

    const [inserted] = await db
      .insert(schema.voiceSessions)
      .values({
        userId: user.id,
        dialectId,
        unitId: resolvedUnit?.id ?? null,
        scenarioSlug: parsed.data.scenarioSlug ?? null,
        scenarioTitle: resolvedScenarioTitle,
        mode: parsed.data.mode,
        durationSec: parsed.data.durationSec,
        transcriptJson: normalizedTranscript,
        scorecardJson: debrief.scorecard,
        fluencyScore: debrief.scorecard.fluencyScore,
        purityScore: debrief.scorecard.purityScore,
        vocabReuseScore: debrief.scorecard.vocabReuseScore,
        savedVocabCount: parsed.data.savedVocabCount,
        completedAt: new Date(),
      })
      .returning({ id: schema.voiceSessions.id });

    const minutesToAdd =
      parsed.data.durationSec >= 30
        ? Math.max(1, Math.round(parsed.data.durationSec / 60))
        : 0;
    if (minutesToAdd > 0) {
      await db
        .insert(schema.dailyActivity)
        .values({
          userId: user.id,
          dialectId,
          date: todayIsoDate(),
          minutesStudied: minutesToAdd,
        })
        .onConflictDoUpdate({
          target: [
            schema.dailyActivity.userId,
            schema.dailyActivity.dialectId,
            schema.dailyActivity.date,
          ],
          set: { minutesStudied: sql`${schema.dailyActivity.minutesStudied} + ${minutesToAdd}` },
        });
    }

    return NextResponse.json(
      {
        sessionId: inserted?.id ?? null,
        scorecard: debrief.scorecard,
        ...(debrief.quotaBlocked ? { quotaBlocked: true } : {}),
        ...(debrief.configError
          ? { configError: true, code: errorCode ?? BYOK_REQUIRED_CODE }
          : errorCode
            ? { code: errorCode }
            : {}),
        ...(debrief.notice ? { notice: debrief.notice } : {}),
      },
      { status: mappedStatus }
    );
  } catch (err) {
    console.error("ai/live-debrief error:", err);
    return NextResponse.json({ error: "Could not debrief voice session." }, { status: 500 });
  }
}
