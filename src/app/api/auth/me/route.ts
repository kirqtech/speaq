import { NextResponse } from "next/server";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null, prefs: null });
    }
    const prefs = await ensureUserPreferences(user.id);
    return NextResponse.json({ user, prefs });
  } catch (err) {
    console.error("auth/me error:", err);
    return NextResponse.json({ user: null, prefs: null }, { status: 500 });
  }
}
