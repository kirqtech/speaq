import { NextResponse } from "next/server";
import { asc, desc, eq, inArray, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { computeCurrentStreak, resolveLocalIsoDate } from "@/lib/date";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`account:export:${user.id}`, { max: 10, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many export requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const db = getDb();
    const url = new URL(req.url);
    const now = new Date();
    const exportDate = resolveLocalIsoDate(now, url.searchParams.get("tz"));

    const [
      userRows,
      preferencesRows,
      fsrsCards,
      reviewLogs,
      skillProgress,
      learningSessions,
      dailyActivity,
      errorMastery,
      passageProgress,
      voiceSessions,
      aiChatSessions,
      profileRows,
      userFollows,
      scriptTrainerProgress,
      errorEvents,
      nateqSyncLog,
    ] = await Promise.all([
      db
        .select({
          id: schema.users.id,
          username: schema.users.username,
          displayName: schema.users.displayName,
          createdAt: schema.users.createdAt,
          lastLoginAt: schema.users.lastLoginAt,
        })
        .from(schema.users)
        .where(eq(schema.users.id, user.id))
        .limit(1),
      db
        .select()
        .from(schema.userPreferences)
        .where(eq(schema.userPreferences.userId, user.id))
        .limit(1),
      db
        .select()
        .from(schema.userFsrsCards)
        .where(eq(schema.userFsrsCards.userId, user.id))
        .orderBy(desc(schema.userFsrsCards.dueAt)),
      db
        .select()
        .from(schema.reviewLogs)
        .where(eq(schema.reviewLogs.userId, user.id))
        .orderBy(desc(schema.reviewLogs.createdAt)),
      db
        .select()
        .from(schema.userSkillProgress)
        .where(eq(schema.userSkillProgress.userId, user.id)),
      db
        .select()
        .from(schema.learningSessions)
        .where(eq(schema.learningSessions.userId, user.id))
        .orderBy(desc(schema.learningSessions.startedAt)),
      db
        .select()
        .from(schema.dailyActivity)
        .where(eq(schema.dailyActivity.userId, user.id))
        .orderBy(desc(schema.dailyActivity.date)),
      db
        .select()
        .from(schema.userErrorMastery)
        .where(eq(schema.userErrorMastery.userId, user.id)),
      db
        .select()
        .from(schema.userPassageProgress)
        .where(eq(schema.userPassageProgress.userId, user.id)),
      db
        .select()
        .from(schema.voiceSessions)
        .where(eq(schema.voiceSessions.userId, user.id))
        .orderBy(desc(schema.voiceSessions.completedAt)),
      db
        .select()
        .from(schema.aiChatSessions)
        .where(eq(schema.aiChatSessions.userId, user.id))
        .orderBy(desc(schema.aiChatSessions.updatedAt)),
      db
        .select()
        .from(schema.userProfiles)
        .where(eq(schema.userProfiles.userId, user.id))
        .limit(1),
      db
        .select()
        .from(schema.userFollows)
        .where(
          or(
            eq(schema.userFollows.followerId, user.id),
            eq(schema.userFollows.followingId, user.id)
          )
        )
        .orderBy(desc(schema.userFollows.createdAt)),
      db
        .select()
        .from(schema.userScriptTrainerProgress)
        .where(eq(schema.userScriptTrainerProgress.userId, user.id)),
      db
        .select()
        .from(schema.errorEvents)
        .where(eq(schema.errorEvents.userId, user.id))
        .orderBy(desc(schema.errorEvents.createdAt)),
      db
        .select()
        .from(schema.nateqSyncLog)
        .where(eq(schema.nateqSyncLog.userId, user.id))
        .orderBy(desc(schema.nateqSyncLog.createdAt)),
    ]);

    const chatSessionIds = aiChatSessions.map((s) => s.id);
    const aiChatMessages =
      chatSessionIds.length > 0
        ? await db
            .select()
            .from(schema.aiChatMessages)
            .where(inArray(schema.aiChatMessages.sessionId, chatSessionIds))
            .orderBy(asc(schema.aiChatMessages.createdAt))
        : [];

    const account = userRows[0] ?? {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      createdAt: null,
      lastLoginAt: null,
    };

    const activeDates = new Set<string>();
    for (const row of dailyActivity) {
      if (row.cardsReviewed > 0 || row.lessonsCompleted > 0 || row.aiTurns > 0) {
        activeDates.add(row.date);
      }
    }
    const sortedActiveDates = Array.from(activeDates).sort();
    const currentStreakDays = computeCurrentStreak(activeDates, exportDate);

    const payload = {
      exportVersion: 1,
      exportedAt: now.toISOString(),
      exportDate,
      account: {
        id: account.id,
        username: account.username,
        displayName: account.displayName,
        createdAt: account.createdAt,
        lastLoginAt: account.lastLoginAt,
      },
      preferences: preferencesRows[0] ?? null,
      streak: {
        currentStreakDays,
        activeDaysCount: activeDates.size,
        lastActiveDate:
          sortedActiveDates.length > 0
            ? sortedActiveDates[sortedActiveDates.length - 1]
            : null,
        asOfDate: exportDate,
      },
      fsrsCards,
      reviewLogs,
      skillProgress,
      learningSessions,
      dailyActivity,
      errorMastery,
      passageProgress,
      voiceSessions,
      aiChatSessions,
      aiChatMessages,
      profile: profileRows[0] ?? null,
      userFollows,
      scriptTrainerProgress,
      errorEvents,
      nateqSyncLog,
    };

    const filename = `speaq-export-${exportDate}.json`;
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("account export error:", err);
    return NextResponse.json({ error: "Failed to export account data." }, { status: 500 });
  }
}
