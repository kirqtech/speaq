import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { resolveGeminiKey, validateGeminiKeyFormat } from "@/lib/ai/byok";
import { testGeminiApiKey } from "@/lib/ai/gemini";

const testKeySchema = z.object({
  apiKey: z.string().trim().max(256).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const parsed = testKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid test request." }, { status: 400 });
    }

    let apiKey: string | null = null;
    let source: "byok" | "server" | "none" = "none";

    if (parsed.data.apiKey && parsed.data.apiKey.length > 0) {
      apiKey = validateGeminiKeyFormat(parsed.data.apiKey);
      if (!apiKey) {
        return NextResponse.json(
          { ok: false, error: "Invalid Gemini API key format." },
          { status: 400 }
        );
      }
      source = "byok";
    } else {
      const resolved = await resolveGeminiKey({ userId: user.id, req });
      apiKey = resolved.apiKey;
      source = resolved.source;
    }

    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          source: "none",
          error: "No Gemini API key provided or configured.",
        },
        { status: 400 }
      );
    }

    const result = await testGeminiApiKey(apiKey);
    return NextResponse.json({
      ...result,
      source,
    });
  } catch (err) {
    console.error("ai/key/test error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not verify Gemini API key." },
      { status: 500 }
    );
  }
}
