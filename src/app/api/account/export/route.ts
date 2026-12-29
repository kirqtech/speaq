import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { computeCurrentStreak, resolveLocalIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    ]);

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
