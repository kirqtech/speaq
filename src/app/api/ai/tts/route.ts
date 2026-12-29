import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { resolveGeminiKey } from "@/lib/ai/byok";
import { resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { synthesizeArabicSpeech } from "@/lib/ai/tts";
import { checkRateLimit } from "@/lib/rate-limit";

const ttsSchema = z.object({
  textArabic: z.string().min(1).max(320),
  dialectId: trackIdSchema.optional(),
  voiceName: z.string().max(24).optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`ai:tts:${user.id}`, { max: 60, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many audio requests. Please wait a moment.", quotaBlocked: true },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = ttsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid TTS request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    const result = await synthesizeArabicSpeech({
      userId: user.id,
      dialectId,
      textArabic: parsed.data.textArabic,
      voiceName: parsed.data.voiceName,
      apiKey: resolvedKey.apiKey,
      keySource: resolvedKey.source,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          quotaBlocked: result.quotaBlocked,
          ...(result.code ? { code: result.code } : {}),
        },
        { status: result.status }
      );
    }

    return new NextResponse(new Uint8Array(result.audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "Content-Length": String(result.audioBuffer.byteLength),
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-TTS-Source": result.source,
        "X-Speaq-TTS-Model": result.modelUsed,
        "X-Speaq-TTS-Voice": result.voiceName,
        "X-Speaq-TTS-Cache": result.cached ? "HIT" : "MISS",
      },
    });
  } catch (err) {
    console.error("ai/tts error:", err);
    return NextResponse.json({ error: "TTS synthesis failed." }, { status: 500 });
  }
}
