import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { getTrackMeta, resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { generateRoleplayTurn } from "@/lib/ai/gemini";
import { todayIsoDate } from "@/lib/ai/models";
import { checkRateLimit } from "@/lib/rate-limit";

const uuidSchema = z.string().uuid();

const chatSchema = z.object({
  sessionId: z.string().uuid().optional(),
  dialectId: trackIdSchema.optional(),
  scenarioId: z.string().max(128).optional(),
  message: z.string().trim().min(1).max(600),
});

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const db = getDb();

  if (sessionId) {
    const validId = uuidSchema.safeParse(sessionId);
    if (!validId.success) {
      return NextResponse.json({ error: "Invalid sessionId." }, { status: 400 });
    }

    const [ownedSession] = await db
      .select({ id: schema.aiChatSessions.id })
      .from(schema.aiChatSessions)
      .where(
        and(
          eq(schema.aiChatSessions.id, validId.data),
          eq(schema.aiChatSessions.userId, user.id)
        )
      )
      .limit(1);

    if (!ownedSession) {
      return NextResponse.json({ error: "Chat session not found." }, { status: 404 });
    }

    const messages = await db
      .select()
      .from(schema.aiChatMessages)
      .where(eq(schema.aiChatMessages.sessionId, ownedSession.id))
      .orderBy(asc(schema.aiChatMessages.createdAt));
    return NextResponse.json({ messages });
  }

  const prefs = await ensureUserPreferences(user.id);
  const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);
  const sessions = await db
    .select()
    .from(schema.aiChatSessions)
    .where(
      and(
        eq(schema.aiChatSessions.userId, user.id),
        eq(schema.aiChatSessions.dialectId, dialectId)
      )
    )
    .orderBy(sql`${schema.aiChatSessions.updatedAt} desc`)
    .limit(15);

  return NextResponse.json({ sessions });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`ai:chat:${user.id}`, { max: 30, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many chat messages. Please slow down." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid chat message." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const db = getDb();

    let sessionId = parsed.data.sessionId;
    if (sessionId) {
      const [ownedSession] = await db
        .select({ id: schema.aiChatSessions.id })
        .from(schema.aiChatSessions)
        .where(
          and(
            eq(schema.aiChatSessions.id, sessionId),
            eq(schema.aiChatSessions.userId, user.id)
          )
        )
        .limit(1);
      if (!ownedSession) {
        return NextResponse.json({ error: "Chat session not found." }, { status: 404 });
      }
    }

    const trackMeta = getTrackMeta(dialectId);
    let scenarioContext =
      trackMeta.prompts.chatSettingContext ??
      `Casual everyday chat with a friendly ${trackMeta.shortName} speaker over coffee.`;

    if (parsed.data.scenarioId) {
      const [sc] = await db
        .select()
        .from(schema.scenarios)
        .where(eq(schema.scenarios.id, parsed.data.scenarioId))
        .limit(1);
      if (sc) {
        scenarioContext = `${sc.title} (${sc.setting}): ${sc.roleplayPrompt}`;
      }
    }

    const [historyRows, seenLexemeRows, activeErrorRows, currentUnitRows] = await Promise.all([
      sessionId
        ? db
            .select()
            .from(schema.aiChatMessages)
            .where(eq(schema.aiChatMessages.sessionId, sessionId))
            .orderBy(asc(schema.aiChatMessages.createdAt))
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
        .limit(45),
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
      db
        .select({ title: schema.units.title, unitNumber: schema.units.unitNumber })
        .from(schema.units)
        .where(eq(schema.units.dialectId, dialectId))
        .orderBy(asc(schema.units.unitNumber))
        .limit(1),
    ]);

    const knownWords = seenLexemeRows.map((row) => {
      const tr = row.translit[0];
      return tr ? `${row.ar} (${tr} = ${row.en})` : `${row.ar} (${row.en})`;
    });
    const activeErrorTags = activeErrorRows.map((row) => row.errorTag);
    const unitTitle = currentUnitRows[0]
      ? `Unit ${String(currentUnitRows[0].unitNumber).padStart(2, "0")}: ${currentUnitRows[0].title}`
      : null;

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        {
          sessionId: sessionId ?? null,
          error: BYOK_REQUIRED_MESSAGE,
          code: BYOK_REQUIRED_CODE,
          configError: true,
        },
        { status: 403 }
      );
    }
    const reply = await generateRoleplayTurn({
      userId: user.id,
      dialectId,
      scenarioContext,
      unitTitle,
      knownWords,
      activeErrorTags,
      history: historyRows
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          text: m.arabicPlain || m.arabic || m.english || "",
        })),
      userMessage: parsed.data.message,
      apiKey: resolvedKey.apiKey,
      keySource: "byok",
    });

    if (reply.configError) {
      return NextResponse.json(
        { sessionId: sessionId ?? null, reply, error: reply.notice, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }

    if (reply.quotaBlocked) {
      return NextResponse.json({ sessionId: sessionId ?? null, reply, quotaBlocked: true }, { status: 429 });
    }

    // Create session row only AFTER the AI turn succeeds so quota blocks leave no orphans.
    if (!sessionId) {
      const [created] = await db
        .insert(schema.aiChatSessions)
        .values({
          userId: user.id,
          dialectId,
          scenarioId: parsed.data.scenarioId ?? null,
          mode: "text",
          title: parsed.data.message.slice(0, 48),
        })
        .returning({ id: schema.aiChatSessions.id });
      sessionId = created?.id;
    }

    if (!sessionId) {
      return NextResponse.json({ error: "Could not initialize chat session." }, { status: 500 });
    }

    await db.insert(schema.aiChatMessages).values({
      sessionId,
      role: "user",
      arabicPlain: parsed.data.message,
      english: parsed.data.message,
      feedback: reply.feedback,
    });

    const [assistantMsg] = await db
      .insert(schema.aiChatMessages)
      .values({
        sessionId,
        role: "assistant",
        arabic: reply.arabic,
        arabicPlain: reply.arabicPlain,
        translit: reply.translit,
        english: reply.english,
        feedback: null,
      })
      .returning();

    await db
      .update(schema.aiChatSessions)
      .set({ updatedAt: new Date() })
      .where(
        and(eq(schema.aiChatSessions.id, sessionId), eq(schema.aiChatSessions.userId, user.id))
      );

    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId,
        date: todayIsoDate(),
        aiTurns: 1,
      })
      .onConflictDoUpdate({
        target: [
          schema.dailyActivity.userId,
          schema.dailyActivity.dialectId,
          schema.dailyActivity.date,
        ],
        set: { aiTurns: sql`${schema.dailyActivity.aiTurns} + 1` },
      });

    return NextResponse.json({
      sessionId,
      assistantMessage: assistantMsg,
      feedback: reply.feedback,
      cached: reply.cached,
    });
  } catch (err) {
    console.error("ai/chat error:", err);
    return NextResponse.json({ error: "Chat turn failed." }, { status: 500 });
  }
}
