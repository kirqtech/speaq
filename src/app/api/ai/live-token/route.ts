import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { createLiveVoiceToken } from "@/lib/ai/gemini";

const liveSchema = z.object({
  dialectId: z.enum(["shami", "algerian"]).optional(),
  scenarioContext: z.string().max(400).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = liveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = parsed.data.dialectId ?? (prefs.activeDialect === "algerian" ? "algerian" : "shami");
    const defaultContext =
      dialectId === "shami"
        ? "Ordering coffee and making casual plans with a friend in Amman or Beirut."
        : "Ordering coffee and chatting casually with a friend in Algiers.";

    const tokenData = await createLiveVoiceToken({
      userId: user.id,
      dialectId,
      scenarioContext: parsed.data.scenarioContext || defaultContext,
      showGermanHints: prefs.showGermanHints,
    });

    if (tokenData.quotaBlocked) {
      return NextResponse.json(tokenData, { status: 429 });
    }

    return NextResponse.json(tokenData);
  } catch (err) {
    console.error("ai/live-token error:", err);
    return NextResponse.json({ error: "Could not start live voice session." }, { status: 500 });
  }
}
