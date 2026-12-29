import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { PROFILE_SEARCH_LIMIT_MAX } from "@/lib/profile";
import { searchPublicProfiles } from "@/lib/profile-server";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`profile:search:${user.id}`, { max: 40, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many searches. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 64);
  if (!q) {
    return NextResponse.json({ profiles: [] });
  }

  const rawLimit = Number(url.searchParams.get("limit") ?? "12");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(1, Math.trunc(rawLimit)), PROFILE_SEARCH_LIMIT_MAX)
    : 12;

  const profiles = await searchPublicProfiles(q, user.id, limit);
  return NextResponse.json({ profiles });
}
