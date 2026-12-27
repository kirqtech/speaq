import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { VoiceTranscriptEntry } from "@/db/schema";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { BYOK_REQUIRED_CODE, resolveGeminiKey } from "@/lib/ai/byok";
import { resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { generateVoiceCallDebrief, type VoiceDebriefTranscriptTurn } from "@/lib/ai/gemini";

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
    const debrief = await generateVoiceCallDebrief({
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

    return NextResponse.json({
      sessionId: inserted?.id ?? null,
      scorecard: debrief.scorecard,
      ...(debrief.quotaBlocked ? { quotaBlocked: true } : {}),
      ...(debrief.configError ? { configError: true, code: BYOK_REQUIRED_CODE } : {}),
      ...(debrief.notice ? { notice: debrief.notice } : {}),
    });
  } catch (err) {
    console.error("ai/live-debrief error:", err);
    return NextResponse.json({ error: "Could not debrief voice session." }, { status: 500 });
  }
}
