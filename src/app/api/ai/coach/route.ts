import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { generateDeepExplanation } from "@/lib/ai/gemini";

const coachSchema = z.object({
  dialectId: z.enum(["shami", "algerian"]),
  userAnswer: z.string().min(1).max(300),
  expectedArabic: z.string().min(1).max(300),
  expectedTranslit: z.string().max(200).default(""),
  meaningEn: z.string().min(1).max(200),
  errorTag: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = coachSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coach request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const explanation = await generateDeepExplanation({
      userId: user.id,
      ...parsed.data,
      showGermanHints: prefs.showGermanHints,
    });

    if (explanation.quotaBlocked) {
      return NextResponse.json({ explanation, quotaBlocked: true }, { status: 429 });
    }
    return NextResponse.json({ explanation });
  } catch (err) {
    console.error("ai/coach error:", err);
    return NextResponse.json({ error: "Deep explanation failed." }, { status: 500 });
  }
}
