import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { validateHandle } from "@/lib/profile";
import {
  findProfileByHandle,
  getPublicProfileByHandle,
  listFollowConnections,
} from "@/lib/profile-server";

export async function GET(
  req: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle: rawHandle } = await context.params;
  const validated = validateHandle(rawHandle);
  if (!validated.ok) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const viewer = await getSessionUser();
  const viewerId = viewer?.id ?? null;
  const url = new URL(req.url);
  const tzParam = url.searchParams.get("tz");
  const listParam = url.searchParams.get("list");

  const profile = await getPublicProfileByHandle(validated.handle, viewerId, tzParam);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  if (listParam === "followers" || listParam === "following") {
    const row = await findProfileByHandle(validated.handle);
    if (!row) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }
    const connections = await listFollowConnections(row.userId, listParam, viewerId);
    return NextResponse.json({ profile, connections, list: listParam });
  }

  return NextResponse.json({ profile });
}
