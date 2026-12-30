import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import {
  ALLOWED_GEMINI_MODELS,
  finalizeQuotaSlot,
  reserveQuotaSlot,
} from "@/lib/ai/models";
import { getTrackMeta, trackIdSchema } from "@/lib/languages/registry";
import { checkRateLimit } from "@/lib/rate-limit";

const ALLOWED_AUDIO_MIME_PREFIXES = [
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
  "audio/aac",
];

const evaluateSchema = z
  .object({
    dialectId: trackIdSchema,
    targetText: z.string().min(1).max(300),
    targetTranslit: z.string().max(300).default(""),
    meaningEn: z.string().min(1).max(240),
    keyWords: z.array(z.string().min(1).max(80)).max(6).default([]),
    typedResponse: z.string().max(400).optional(),
    audioBase64: z.string().max(2_800_000).optional(),
    audioMimeType: z.string().max(80).optional(),
  })
  .refine(
    (data) =>
      Boolean(data.typedResponse?.trim()) ||
      Boolean(data.audioBase64?.trim() && data.audioMimeType?.trim()),
    {
      message: "Provide either a typed response or an audio recording to evaluate.",
    }
  );

const aiResultSchema = z.object({
  verdict: z.enum(["clean", "partial", "missed"]),
  score: z
    .number()
    .finite()
    .transform((n) => Math.max(0, Math.min(100, Math.round(n)))),
  heardOrRead: z.string().max(400),
  keyWordsHit: z.array(z.string()).max(6).default([]),
  keyWordsMissed: z.array(z.string()).max(6).default([]),
  feedback: z.string().max(500),
});

function isAllowedAudioMime(mime: string): boolean {
  const normalized = mime.toLowerCase().split(";")[0]?.trim() ?? "";
  return ALLOWED_AUDIO_MIME_PREFIXES.some((prefix) => normalized === prefix);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`eit:evaluate:${user.id}`, { max: 20, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many evaluation requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = evaluateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid EIT evaluation request." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const hasAudio = Boolean(data.audioBase64?.trim() && data.audioMimeType?.trim());
    const cleanMime = data.audioMimeType?.toLowerCase().split(";")[0]?.trim() ?? "";
    const strippedAudioBase64 = data.audioBase64?.replace(/\s+/g, "") ?? "";
    if (hasAudio && !isAllowedAudioMime(cleanMime)) {
      return NextResponse.json(
        { error: "Unsupported audio format for evaluation." },
        { status: 400 }
      );
    }
    if (hasAudio && !/^[A-Za-z0-9+/=]+$/.test(strippedAudioBase64)) {
      return NextResponse.json(
        { error: "Malformed audio payload for evaluation." },
        { status: 400 }
      );
    }

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        { error: BYOK_REQUIRED_MESSAGE, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }

    const reservation = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.FLASH_LITE,
      task: "eit_evaluate",
      userId: user.id,
      keySource: "byok",
    });
    if (!reservation.allowed) {
      return NextResponse.json(
        {
          error: reservation.reason,
          ...(reservation.configError
            ? { code: BYOK_REQUIRED_CODE, configError: true }
            : { quotaBlocked: true }),
        },
        { status: reservation.configError ? 403 : 429 }
      );
    }

    const trackMeta = getTrackMeta(data.dialectId);
    const startedAt = Date.now();
    const promptText = [
      `You are a gentle, precise spoken-language assessor grading a single short Elicited Imitation (EIT) repetition in ${trackMeta.name} (${trackMeta.regionDefault}).`,
      `Target utterance: ${data.targetText}`,
      data.targetTranslit ? `Target transliteration: ${data.targetTranslit}` : null,
      `Meaning: ${data.meaningEn}`,
      data.keyWords.length > 0 ? `Key target words: ${data.keyWords.join(", ")}` : null,
      hasAudio
        ? `Listen carefully to the attached learner audio recording and transcribe/summarize what you heard.`
        : `Learner typed response: ${data.typedResponse?.trim() ?? ""}`,
      `Grading rubric:`,
      `- "clean" (score 80–100): Natural spoken meaning and all key words recalled accurately (minor accent/spelling differences are fine).`,
      `- "partial" (score 45–79): Main meaning recognizable, with a minor omission, wrong inflection, or one missing key word.`,
      `- "missed" (score 0–44): Multiple key words missing, meaning shifted, or unintelligible/blank.`,
      `Keep feedback concise (1–2 warm, specific sentences). Respond strictly as JSON.`,
    ]
      .filter(Boolean)
      .join("\n");

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [{ text: promptText }];

    if (hasAudio && strippedAudioBase64) {
      parts.push({
        inlineData: {
          mimeType: cleanMime,
          data: strippedAudioBase64,
        },
      });
    }

    try {
      const ai = new GoogleGenAI({ apiKey: resolvedKey.apiKey });
      const response = await ai.models.generateContent({
        model: ALLOWED_GEMINI_MODELS.FLASH_LITE,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING, enum: ["clean", "partial", "missed"] },
              score: { type: Type.INTEGER },
              heardOrRead: { type: Type.STRING },
              keyWordsHit: { type: Type.ARRAY, items: { type: Type.STRING } },
              keyWordsMissed: { type: Type.ARRAY, items: { type: Type.STRING } },
              feedback: { type: Type.STRING },
            },
            required: [
              "verdict",
              "score",
              "heardOrRead",
              "keyWordsHit",
              "keyWordsMissed",
              "feedback",
            ],
          },
        },
      });

      const rawText = response.text ?? "";
      const json = JSON.parse(rawText) as unknown;
      const validated = aiResultSchema.safeParse(json);
      if (!validated.success) {
        await finalizeQuotaSlot(reservation.slotId, {
          status: "error",
          latencyMs: Date.now() - startedAt,
        });
        return NextResponse.json(
          { error: "Received an unreadable evaluation from Gemini." },
          { status: 502 }
        );
      }

      const usageMeta = response.usageMetadata;
      await finalizeQuotaSlot(reservation.slotId, {
        status: "ok",
        inputTokens: usageMeta?.promptTokenCount ?? 0,
        outputTokens: usageMeta?.candidatesTokenCount ?? 0,
        latencyMs: Date.now() - startedAt,
      });

      return NextResponse.json({ evaluation: validated.data });
    } catch (aiErr) {
      await finalizeQuotaSlot(reservation.slotId, {
        status: "error",
        latencyMs: Date.now() - startedAt,
      }).catch(() => undefined);
      console.error("eit/evaluate Gemini call failed:", aiErr);
      return NextResponse.json(
        { error: "Could not reach Gemini with your BYOK key. Please try again or self-check." },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("eit/evaluate error:", err);
    return NextResponse.json({ error: "EIT evaluation failed." }, { status: 500 });
  }
}
