import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { validateFollowAttempt, validateHandle } from "@/lib/profile";
import { findProfileByHandle, getFollowCounts } from "@/lib/profile-server";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(
  _req: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:follow:${user.id}`, { max: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many follow requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { handle: rawHandle } = await context.params;
  const validated = validateHandle(rawHandle);
  if (!validated.ok) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const target = await findProfileByHandle(validated.handle);
  const guard = validateFollowAttempt(
    user.id,
    target ? { userId: target.userId, isPublic: target.isPublic } : null
  );
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const db = getDb();
  await db
    .insert(schema.userFollows)
    .values({ followerId: user.id, followingId: target!.userId })
    .onConflictDoNothing();

  const counts = await getFollowCounts(target!.userId);
  return NextResponse.json({
    ok: true,
    handle: target!.handle,
    isFollowing: true,
    followersCount: counts.followersCount,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:follow:${user.id}`, { max: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { handle: rawHandle } = await context.params;
  const validated = validateHandle(rawHandle);
  if (!validated.ok) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const target = await findProfileByHandle(validated.handle);
  if (!target) {
    return NextResponse.json({ ok: true, isFollowing: false });
  }
  if (target.userId === user.id) {
    return NextResponse.json({ error: "You cannot unfollow your own profile." }, { status: 400 });
  }

  const db = getDb();
  await db
    .delete(schema.userFollows)
    .where(
      and(
        eq(schema.userFollows.followerId, user.id),
        eq(schema.userFollows.followingId, target.userId)
      )
    );

  // Never leak handle existence or follower counts for private profiles.
  if (!target.isPublic) {
    return NextResponse.json({ ok: true, isFollowing: false });
  }

  const counts = await getFollowCounts(target.userId);
  return NextResponse.json({
    ok: true,
    handle: target.handle,
    isFollowing: false,
    followersCount: counts.followersCount,
  });
}
