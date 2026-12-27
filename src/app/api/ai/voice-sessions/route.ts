import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { isValidTrackId, resolveTrackId } from "@/lib/languages/registry";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const dialectParam = searchParams.get("dialect");
    let dialectId;
    if (isValidTrackId(dialectParam)) {
      dialectId = dialectParam;
    } else {
      const prefs = await ensureUserPreferences(user.id);
      dialectId = resolveTrackId(null, prefs.activeDialect);
    }

    const rawLimit = Number(searchParams.get("limit") ?? "20");
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(50, Math.floor(rawLimit)))
      : 20;

    const db = getDb();
    const sessions = await db
      .select({
        id: schema.voiceSessions.id,
        userId: schema.voiceSessions.userId,
        dialectId: schema.voiceSessions.dialectId,
        unitId: schema.voiceSessions.unitId,
        scenarioSlug: schema.voiceSessions.scenarioSlug,
        scenarioTitle: schema.voiceSessions.scenarioTitle,
        mode: schema.voiceSessions.mode,
        durationSec: schema.voiceSessions.durationSec,
        transcriptJson: schema.voiceSessions.transcriptJson,
        scorecardJson: schema.voiceSessions.scorecardJson,
        fluencyScore: schema.voiceSessions.fluencyScore,
        purityScore: schema.voiceSessions.purityScore,
        vocabReuseScore: schema.voiceSessions.vocabReuseScore,
        savedVocabCount: schema.voiceSessions.savedVocabCount,
        completedAt: schema.voiceSessions.completedAt,
        createdAt: schema.voiceSessions.createdAt,
      })
      .from(schema.voiceSessions)
      .where(
        and(
          eq(schema.voiceSessions.userId, user.id),
          eq(schema.voiceSessions.dialectId, dialectId)
        )
      )
      .orderBy(desc(schema.voiceSessions.completedAt), desc(schema.voiceSessions.createdAt))
      .limit(limit);

    return NextResponse.json({ dialectId, sessions });
  } catch (err) {
    console.error("ai/voice-sessions error:", err);
    return NextResponse.json({ error: "Could not load voice sessions." }, { status: 500 });
  }
}
