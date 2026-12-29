import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { isUniqueViolation, profileUpdateSchema } from "@/lib/profile";
import {
  ensureUserProfile,
  getOwnProfileDTO,
  listFollowConnections,
} from "@/lib/profile-server";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const tzParam = url.searchParams.get("tz");
  const listParam = url.searchParams.get("list");

  const profile = await getOwnProfileDTO(user, tzParam);

  if (listParam === "followers" || listParam === "following") {
    const connections = await listFollowConnections(user.id, listParam, user.id);
    return NextResponse.json({ profile, connections, list: listParam });
  }

  return NextResponse.json({ profile });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:patch:${user.id}`, { max: 30, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many profile updates. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile payload." },
      { status: 400 }
    );
  }

  const db = getDb();
  const { handle, displayName, bio, isPublic } = parsed.data;
  await ensureUserProfile(user.id);

  let nextDisplayName = user.displayName;
  if (displayName !== undefined) {
    nextDisplayName = displayName && displayName.length > 0 ? displayName : user.username;
    await db
      .update(schema.users)
      .set({ displayName: nextDisplayName })
      .where(eq(schema.users.id, user.id));
  }

  const profilePatch: {
    handle?: string | null;
    bio?: string | null;
    isPublic?: boolean;
    updatedAt?: Date;
  } = {};

  if (handle !== undefined) {
    profilePatch.handle = handle === null || handle === "" ? null : handle;
  }
  if (bio !== undefined) {
    profilePatch.bio = bio === null || bio === "" ? null : bio;
  }
  if (isPublic !== undefined) {
    profilePatch.isPublic = isPublic;
  }

  if (Object.keys(profilePatch).length > 0) {
    profilePatch.updatedAt = new Date();
    try {
      await db
        .update(schema.userProfiles)
        .set(profilePatch)
        .where(eq(schema.userProfiles.userId, user.id));
    } catch (err) {
      if (isUniqueViolation(err)) {
        return NextResponse.json(
          { error: "That handle is already taken. Try another one." },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  const profile = await getOwnProfileDTO({
    id: user.id,
    username: user.username,
    displayName: nextDisplayName,
  });

  return NextResponse.json({
    profile,
    ...(displayName !== undefined ? { displayName: nextDisplayName } : {}),
  });
}
