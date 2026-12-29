import { and, desc, eq, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { computeCurrentStreak, resolveLocalIsoDate } from "@/lib/date";
import { escapeLikePattern } from "@/lib/sql";
import {
  canViewFullProfile,
  computeActivityXp,
  normalizeHandle,
  PROFILE_SEARCH_LIMIT_MAX,
  type ActiveDialectSummaryDTO,
  type LearnerStatsSummaryDTO,
  type OwnProfileDTO,
  type ProfileSearchItemDTO,
  type PublicProfileDTO,
} from "@/lib/profile";

export async function ensureUserProfile(userId: string) {
  const db = getDb();
  const existing = await db
    .select()
    .from(schema.userProfiles)
    .where(eq(schema.userProfiles.userId, userId))
    .limit(1);
  if (existing[0]) return existing[0];

  const inserted = await db
    .insert(schema.userProfiles)
    .values({ userId, isPublic: false })
    .onConflictDoNothing()
    .returning();
  if (inserted[0]) return inserted[0];

  const retry = await db
    .select()
    .from(schema.userProfiles)
    .where(eq(schema.userProfiles.userId, userId))
    .limit(1);
  return retry[0]!;
}

export async function getFollowCounts(
  userId: string
): Promise<{ followersCount: number; followingCount: number }> {
  const db = getDb();
  const [followersRow, followingRow] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.userFollows)
      .where(eq(schema.userFollows.followingId, userId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.userFollows)
      .where(eq(schema.userFollows.followerId, userId)),
  ]);
  return {
    followersCount: Number(followersRow[0]?.count ?? 0),
    followingCount: Number(followingRow[0]?.count ?? 0),
  };
}

export async function getLearnerStatsSummary(
  userId: string,
  tzParam?: string | null
): Promise<LearnerStatsSummaryDTO> {
  const db = getDb();
  const todayIso = resolveLocalIsoDate(new Date(), tzParam);

  const [activityByDialect, activeDateRows, cardRows] = await Promise.all([
    db
      .select({
        dialectId: schema.dailyActivity.dialectId,
        cardsReviewed: sql<number>`coalesce(sum(${schema.dailyActivity.cardsReviewed}), 0)::int`,
        lessonsCompleted: sql<number>`coalesce(sum(${schema.dailyActivity.lessonsCompleted}), 0)::int`,
        minutesStudied: sql<number>`coalesce(sum(${schema.dailyActivity.minutesStudied}), 0)::float8`,
        aiTurns: sql<number>`coalesce(sum(${schema.dailyActivity.aiTurns}), 0)::int`,
        lastActiveDate: sql<string | null>`max(${schema.dailyActivity.date})`,
      })
      .from(schema.dailyActivity)
      .where(eq(schema.dailyActivity.userId, userId))
      .groupBy(schema.dailyActivity.dialectId),
    db
      .selectDistinct({
        date: schema.dailyActivity.date,
      })
      .from(schema.dailyActivity)
      .where(
        and(
          eq(schema.dailyActivity.userId, userId),
          sql`(${schema.dailyActivity.cardsReviewed} > 0 OR ${schema.dailyActivity.lessonsCompleted} > 0 OR ${schema.dailyActivity.minutesStudied} > 0 OR ${schema.dailyActivity.aiTurns} > 0)`
        )
      )
      .orderBy(desc(schema.dailyActivity.date)),
    db
      .select({
        dialectId: schema.userFsrsCards.dialectId,
        cardsCount: sql<number>`count(*)::int`,
      })
      .from(schema.userFsrsCards)
      .where(eq(schema.userFsrsCards.userId, userId))
      .groupBy(schema.userFsrsCards.dialectId),
  ]);

  const activeDates = new Set<string>(activeDateRows.map((row) => row.date));
  let totalCardsReviewed = 0;
  let totalLessonsCompleted = 0;
  let totalMinutesStudied = 0;
  let totalAiTurns = 0;

  const dialectMap = new Map<string, ActiveDialectSummaryDTO>();
  for (const row of cardRows) {
    dialectMap.set(row.dialectId, {
      dialectId: row.dialectId,
      cardsCount: Number(row.cardsCount ?? 0),
      cardsReviewed: 0,
      lastActiveDate: null,
    });
  }

  for (const row of activityByDialect) {
    const reviewed = Number(row.cardsReviewed ?? 0);
    const lessons = Number(row.lessonsCompleted ?? 0);
    const minutes = Number(row.minutesStudied ?? 0);
    const aiTurns = Number(row.aiTurns ?? 0);

    totalCardsReviewed += reviewed;
    totalLessonsCompleted += lessons;
    totalMinutesStudied += minutes;
    totalAiTurns += aiTurns;

    const existing = dialectMap.get(row.dialectId) ?? {
      dialectId: row.dialectId,
      cardsCount: 0,
      cardsReviewed: 0,
      lastActiveDate: null,
    };
    existing.cardsReviewed += reviewed;
    if (row.lastActiveDate && (!existing.lastActiveDate || row.lastActiveDate > existing.lastActiveDate)) {
      existing.lastActiveDate = row.lastActiveDate;
    }
    dialectMap.set(row.dialectId, existing);
  }

  const activeDialects = Array.from(dialectMap.values()).sort((a, b) => {
    if (a.lastActiveDate !== b.lastActiveDate) {
      return (b.lastActiveDate ?? "").localeCompare(a.lastActiveDate ?? "");
    }
    return b.cardsReviewed + b.cardsCount - (a.cardsReviewed + a.cardsCount);
  });

  return {
    streak: computeCurrentStreak(activeDates, todayIso),
    activityXp: computeActivityXp({
      cardsReviewed: totalCardsReviewed,
      lessonsCompleted: totalLessonsCompleted,
      aiTurns: totalAiTurns,
    }),
    cardsReviewed: totalCardsReviewed,
    lessonsCompleted: totalLessonsCompleted,
    minutesStudied: Math.round(totalMinutesStudied),
    activeDialects,
  };
}

export async function getOwnProfileDTO(
  user: { id: string; username: string; displayName: string },
  tzParam?: string | null
): Promise<OwnProfileDTO> {
  const [profile, counts, stats] = await Promise.all([
    ensureUserProfile(user.id),
    getFollowCounts(user.id),
    getLearnerStatsSummary(user.id, tzParam),
  ]);

  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    handle: profile.handle,
    bio: profile.bio,
    isPublic: profile.isPublic,
    followersCount: counts.followersCount,
    followingCount: counts.followingCount,
    stats,
    updatedAt: profile.updatedAt ? profile.updatedAt.toISOString() : null,
  };
}

export async function findProfileByHandle(rawHandle: string) {
  const normalized = normalizeHandle(rawHandle);
  if (!normalized) return null;
  const db = getDb();
  const rows = await db
    .select({
      userId: schema.userProfiles.userId,
      handle: schema.userProfiles.handle,
      bio: schema.userProfiles.bio,
      isPublic: schema.userProfiles.isPublic,
      displayName: schema.users.displayName,
    })
    .from(schema.userProfiles)
    .innerJoin(schema.users, eq(schema.userProfiles.userId, schema.users.id))
    .where(eq(schema.userProfiles.handle, normalized))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPublicProfileByHandle(
  rawHandle: string,
  viewerId: string | null,
  tzParam?: string | null
): Promise<PublicProfileDTO | null> {
  const row = await findProfileByHandle(rawHandle);
  if (!row || !row.handle) return null;
  if (!canViewFullProfile({ userId: row.userId, isPublic: row.isPublic }, viewerId)) {
    return null;
  }

  const db = getDb();
  const [counts, stats, followEdge] = await Promise.all([
    getFollowCounts(row.userId),
    getLearnerStatsSummary(row.userId, tzParam),
    viewerId && viewerId !== row.userId
      ? db
          .select({ followerId: schema.userFollows.followerId })
          .from(schema.userFollows)
          .where(
            and(
              eq(schema.userFollows.followerId, viewerId),
              eq(schema.userFollows.followingId, row.userId)
            )
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  return {
    handle: row.handle,
    displayName: row.displayName,
    bio: row.bio,
    isPublic: row.isPublic,
    isOwner: viewerId === row.userId,
    isFollowing: followEdge.length > 0,
    followersCount: counts.followersCount,
    followingCount: counts.followingCount,
    stats,
  };
}

async function hydrateProfileListItems(
  rows: Array<{ userId: string; handle: string; displayName: string; bio: string | null }>,
  viewerId: string | null
): Promise<ProfileSearchItemDTO[]> {
  if (rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((r) => r.userId);

  const [followerCounts, activeDialectRows, followingRows] = await Promise.all([
    db
      .select({
        followingId: schema.userFollows.followingId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.userFollows)
      .where(inArray(schema.userFollows.followingId, ids))
      .groupBy(schema.userFollows.followingId),
    db
      .select({
        userId: schema.userFsrsCards.userId,
        dialectId: schema.userFsrsCards.dialectId,
      })
      .from(schema.userFsrsCards)
      .where(inArray(schema.userFsrsCards.userId, ids))
      .groupBy(schema.userFsrsCards.userId, schema.userFsrsCards.dialectId),
    viewerId
      ? db
          .select({ followingId: schema.userFollows.followingId })
          .from(schema.userFollows)
          .where(
            and(
              eq(schema.userFollows.followerId, viewerId),
              inArray(schema.userFollows.followingId, ids)
            )
          )
      : Promise.resolve([]),
  ]);

  const countMap = new Map<string, number>();
  for (const row of followerCounts) {
    countMap.set(row.followingId, Number(row.count ?? 0));
  }
  const dialectMap = new Map<string, string[]>();
  for (const row of activeDialectRows) {
    const list = dialectMap.get(row.userId) ?? [];
    list.push(row.dialectId);
    dialectMap.set(row.userId, list);
  }
  const followingSet = new Set(followingRows.map((r) => r.followingId));

  return rows.map((row) => ({
    handle: row.handle,
    displayName: row.displayName,
    bio: row.bio,
    isFollowing: followingSet.has(row.userId),
    followersCount: countMap.get(row.userId) ?? 0,
    activeDialectIds: dialectMap.get(row.userId) ?? [],
  }));
}

export async function searchPublicProfiles(
  rawQuery: string,
  viewerId: string,
  requestedLimit = 12
): Promise<ProfileSearchItemDTO[]> {
  const cleaned = rawQuery.trim().replace(/^@+/, "");
  if (cleaned.length < 2) return [];
  const limit = Math.min(Math.max(1, Math.trunc(requestedLimit)), PROFILE_SEARCH_LIMIT_MAX);
  const pattern = `%${escapeLikePattern(cleaned)}%`;
  const db = getDb();

  const rows = await db
    .select({
      userId: schema.userProfiles.userId,
      handle: schema.userProfiles.handle,
      displayName: schema.users.displayName,
      bio: schema.userProfiles.bio,
    })
    .from(schema.userProfiles)
    .innerJoin(schema.users, eq(schema.userProfiles.userId, schema.users.id))
    .where(
      and(
        eq(schema.userProfiles.isPublic, true),
        isNotNull(schema.userProfiles.handle),
        ne(schema.userProfiles.userId, viewerId),
        or(
          sql`${schema.userProfiles.handle} ILIKE ${pattern} ESCAPE '\\'`,
          sql`${schema.users.displayName} ILIKE ${pattern} ESCAPE '\\'`
        )
      )
    )
    .orderBy(desc(schema.userProfiles.updatedAt))
    .limit(limit);

  const valid = rows.filter(
    (r): r is { userId: string; handle: string; displayName: string; bio: string | null } =>
      typeof r.handle === "string" && r.handle.length > 0
  );
  return hydrateProfileListItems(valid, viewerId);
}

export async function listFollowConnections(
  targetUserId: string,
  kind: "followers" | "following",
  viewerId: string | null,
  limit = 40
): Promise<ProfileSearchItemDTO[]> {
  const db = getDb();
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 50);

  const joinCondition =
    kind === "followers"
      ? eq(schema.userFollows.followerId, schema.userProfiles.userId)
      : eq(schema.userFollows.followingId, schema.userProfiles.userId);
  const filterCondition =
    kind === "followers"
      ? eq(schema.userFollows.followingId, targetUserId)
      : eq(schema.userFollows.followerId, targetUserId);

  const rows = await db
    .select({
      userId: schema.userProfiles.userId,
      handle: schema.userProfiles.handle,
      displayName: schema.users.displayName,
      bio: schema.userProfiles.bio,
    })
    .from(schema.userFollows)
    .innerJoin(schema.userProfiles, joinCondition)
    .innerJoin(schema.users, eq(schema.userProfiles.userId, schema.users.id))
    .where(
      and(
        filterCondition,
        eq(schema.userProfiles.isPublic, true),
        isNotNull(schema.userProfiles.handle)
      )
    )
    .orderBy(desc(schema.userFollows.createdAt))
    .limit(safeLimit);

  const valid = rows.filter(
    (r): r is { userId: string; handle: string; displayName: string; bio: string | null } =>
      typeof r.handle === "string" && r.handle.length > 0
  );
  return hydrateProfileListItems(valid, viewerId);
}
