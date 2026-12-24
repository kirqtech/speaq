import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { GoogleGenAI } from "@google/genai";
import { getDb, schema } from "@/db";
import type { DialectId } from "@/db/schema";
import {
  ALLOWED_GEMINI_MODELS,
  checkQuotaAvailable,
  logAiUsage,
  type AllowedGeminiModel,
} from "./models";

export const TTS_VOICES = {
  shami: "Kore",
  algerian: "Puck",
} as const;

export const ALLOWED_TTS_VOICES = new Set([
  "Kore",
  "Puck",
  "Charon",
  "Fenrir",
  "Aoede",
  "Zephyr",
  "Orus",
  "Leda",
]);

export function defaultVoiceForDialect(dialectId: DialectId): string {
  return TTS_VOICES[dialectId];
}

export function normalizeTtsText(raw: string): string {
  return raw
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

export function buildTtsCacheKey(
  dialectId: DialectId,
  voiceName: string,
  normalizedArabic: string
): string {
  return crypto
    .createHash("sha256")
    .update(`tts:v1|${dialectId}|${voiceName}|${normalizedArabic}`)
    .digest("hex");
}

export function isRateLimitOrTransientTtsError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = Number((err as { status?: unknown }).status ?? 0);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String((err as { message?: unknown }).message ?? "");
  return /429|RESOURCE_EXHAUSTED|quota|rate[- ]?limit|overloaded|unavailable|UNAVAILABLE/i.test(
    msg
  );
}

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
}

export type TtsResult =
  | {
      ok: true;
      audioBuffer: Buffer;
      mimeType: string;
      modelUsed: AllowedGeminiModel;
      voiceName: string;
      cached: boolean;
    }
  | {
      ok: false;
      quotaBlocked: boolean;
      status: number;
      error: string;
    };

async function callSingleTtsModel(
  ai: GoogleGenAI,
  model: AllowedGeminiModel,
  textArabic: string,
  voiceName: string
): Promise<{
  audioBuffer: Buffer;
  audioBase64: string;
  mimeType: string;
  inTokens: number;
  outTokens: number;
}> {
  // Bare Arabic text ONLY — Gemini 3.8 TTS rejects developer/system instructions (400)
  // and speaks English prompt wrappers aloud. Harakat drive authentic pronunciation.
  const res = await ai.models.generateContent({
    model,
    contents: textArabic,
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  const inline = part?.inlineData;
  if (!inline?.data) {
    throw new Error(`No audio data returned by ${model}.`);
  }

  return {
    audioBuffer: Buffer.from(inline.data, "base64"),
    audioBase64: inline.data,
    mimeType: inline.mimeType || "audio/wav",
    inTokens: Number(res.usageMetadata?.promptTokenCount ?? 0),
    outTokens: Number(res.usageMetadata?.candidatesTokenCount ?? 0),
  };
}

/**
 * Synthesizes spoken Arabic audio using gemini-3.8-flash-lite-tts first and
 * automatically falling back to gemini-3.8-flash-tts on 429/rate-limit/transient errors.
 * Every clip is cached permanently in Neon Postgres `tts_audio_cache`.
 */
export async function synthesizeArabicSpeech(params: {
  userId: string;
  dialectId: DialectId;
  textArabic: string;
  voiceName?: string;
}): Promise<TtsResult> {
  const cleaned = normalizeTtsText(params.textArabic);
  if (!cleaned) {
    return { ok: false, quotaBlocked: false, status: 400, error: "Empty Arabic text." };
  }

  const voiceName =
    params.voiceName && ALLOWED_TTS_VOICES.has(params.voiceName)
      ? params.voiceName
      : defaultVoiceForDialect(params.dialectId);
  const cacheKey = buildTtsCacheKey(params.dialectId, voiceName, cleaned);
  const db = getDb();

  // 1. Permanent cache lookup — zero AI Studio quota ever spent twice on the same phrase.
  const cachedRows = await db
    .select()
    .from(schema.ttsAudioCache)
    .where(eq(schema.ttsAudioCache.cacheKey, cacheKey))
    .limit(1);
  const hit = cachedRows[0];
  if (hit) {
    await db
      .update(schema.ttsAudioCache)
      .set({ hits: sql`${schema.ttsAudioCache.hits} + 1` })
      .where(eq(schema.ttsAudioCache.cacheKey, cacheKey));
    const loggedModel: AllowedGeminiModel =
      hit.modelUsed === ALLOWED_GEMINI_MODELS.TTS_FLASH
        ? ALLOWED_GEMINI_MODELS.TTS_FLASH
        : ALLOWED_GEMINI_MODELS.TTS_LITE;
    await logAiUsage({
      userId: params.userId,
      model: loggedModel,
      task: "tts",
      cached: true,
      status: "ok",
    });
    return {
      ok: true,
      audioBuffer: Buffer.from(hit.audioBase64, "base64"),
      mimeType: hit.mimeType,
      modelUsed: loggedModel,
      voiceName: hit.voiceName,
      cached: true,
    };
  }

  // 2. Soft daily quota check before hitting AI Studio
  const quota = await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_LITE);
  if (!quota.allowed) {
    await logAiUsage({
      userId: params.userId,
      model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      task: "tts",
      status: "quota_blocked",
    });
    return {
      ok: false,
      quotaBlocked: true,
      status: 429,
      error: quota.reason ?? "Daily TTS limit reached.",
    };
  }

  const ai = getTtsClient();
  const candidates: AllowedGeminiModel[] = [
    ALLOWED_GEMINI_MODELS.TTS_LITE,
    ALLOWED_GEMINI_MODELS.TTS_FLASH,
  ];

  let lastErr: unknown = null;
  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i]!;
    const start = Date.now();
    try {
      const synth = await callSingleTtsModel(ai, model, cleaned, voiceName);

      await db
        .insert(schema.ttsAudioCache)
        .values({
          cacheKey,
          dialectId: params.dialectId,
          textArabic: cleaned,
          voiceName,
          modelUsed: model,
          mimeType: synth.mimeType,
          audioBase64: synth.audioBase64,
          byteLength: synth.audioBuffer.byteLength,
          hits: 0,
        })
        .onConflictDoNothing({ target: schema.ttsAudioCache.cacheKey });

      await logAiUsage({
        userId: params.userId,
        model,
        task: i === 0 ? "tts" : "tts_fallback",
        inputTokens: synth.inTokens,
        outputTokens: synth.outTokens,
        latencyMs: Date.now() - start,
        status: "ok",
      });

      return {
        ok: true,
        audioBuffer: synth.audioBuffer,
        mimeType: synth.mimeType,
        modelUsed: model,
        voiceName,
        cached: false,
      };
    } catch (err) {
      lastErr = err;
      await logAiUsage({
        userId: params.userId,
        model,
        task: i === 0 ? "tts" : "tts_fallback",
        latencyMs: Date.now() - start,
        status: isRateLimitOrTransientTtsError(err) ? "quota_blocked" : "error",
      });
      // Automatically fall back to gemini-3.8-flash-tts on rate limit / transient errors
      if (i === 0 && isRateLimitOrTransientTtsError(err)) {
        continue;
      }
      break;
    }
  }

  const rateLimited = isRateLimitOrTransientTtsError(lastErr);
  return {
    ok: false,
    quotaBlocked: rateLimited,
    status: rateLimited ? 429 : 502,
    error: rateLimited
      ? "Both TTS models are temporarily rate-limited. Try again in a moment."
      : "Could not synthesize Arabic audio.",
  };
}
