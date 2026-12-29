import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { trackIdSchema } from "@/lib/languages/registry";
import { generateDeepExplanation } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/rate-limit";

const coachSchema = z.object({
  dialectId: trackIdSchema,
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

    const rl = checkRateLimit(`ai:coach:${user.id}`, { max: 30, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many coach requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = coachSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coach request." }, { status: 400 });
    }

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        { error: BYOK_REQUIRED_MESSAGE, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }
    const explanation = await generateDeepExplanation({
      userId: user.id,
      ...parsed.data,
      apiKey: resolvedKey.apiKey,
      keySource: "byok",
    });

    if (explanation.configError) {
      return NextResponse.json(
        { explanation, error: explanation.whyWrong, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }

    if (explanation.quotaBlocked) {
      return NextResponse.json({ explanation, quotaBlocked: true }, { status: 429 });
    }
    return NextResponse.json({ explanation });
  } catch (err) {
    console.error("ai/coach error:", err);
    return NextResponse.json({ error: "Deep explanation failed." }, { status: 500 });
  }
}
