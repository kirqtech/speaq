import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { GoogleGenAI } from "@google/genai";
import { getDb, schema } from "@/db";
import { getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import {
  ALLOWED_GEMINI_MODELS,
  finalizeQuotaSlot,
  getTtsDailyCap,
  logAiUsage,
  reserveTtsQuotaSlot,
  type AiUsageKeySource,
  type AllowedGeminiModel,
} from "./models";
import {
  encodePcm16ToWav,
  parsePcmSampleRate,
  synthesizeWithLiveTts,
} from "./live-tts";

export type TtsSource = "static" | "cache" | "tts" | "live-fallback";

function normalizeLoggedTtsModel(raw?: string | null): AllowedGeminiModel {
  if (raw === ALLOWED_GEMINI_MODELS.TTS_FLASH) return ALLOWED_GEMINI_MODELS.TTS_FLASH;
  if (raw === ALLOWED_GEMINI_MODELS.LIVE) return ALLOWED_GEMINI_MODELS.LIVE;
  return ALLOWED_GEMINI_MODELS.TTS_LITE;
}

export const TTS_VOICES = {
  shami: "Kore",
  algerian: "Puck",
  german: "Charon",
  bulgarian: "Aoede",
  lithuanian: "Leda",
} as const satisfies Record<TrackId, string>;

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

export function defaultVoiceForDialect(dialectId: TrackId): string {
  return getTrackMeta(dialectId).tts.geminiVoice;
}

export function normalizeTtsText(raw: string): string {
  return raw
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

export function buildTtsCacheKey(
  dialectId: TrackId,
  voiceName: string,
  normalizedArabic: string
): string {
  return crypto
    .createHash("sha256")
    .update(`tts:v1|${dialectId}|${voiceName}|${normalizedArabic}`)
    .digest("hex");
}

export interface StaticTtsManifestEntry {
  file: string;
  mimeType: string;
  voiceName: string;
  modelUsed?: string;
}

export interface StaticTtsManifest {
  version: number;
  generatedAt: string;
  entries: Record<string, StaticTtsManifestEntry>;
}

export function audioExtForMimeType(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("opus")) return "opus";
  if (lower.includes("webm")) return "webm";
  if (lower.includes("flac")) return "flac";
  return "wav";
}

export function isValidStaticManifest(raw: unknown): raw is StaticTtsManifest {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return typeof obj.entries === "object" && obj.entries !== null;
}

const STATIC_MANIFEST_TTL_MS = 5 * 60 * 1000;
let cachedRemoteManifest: { baseUrl: string; expiresAt: number; manifest: StaticTtsManifest | null } | null = null;
let cachedLocalManifest: { expiresAt: number; manifest: StaticTtsManifest | null } | null = null;

export function resetStaticTtsManifestCache(): void {
  cachedRemoteManifest = null;
  cachedLocalManifest = null;
}

async function loadRemoteStaticManifest(baseUrl: string): Promise<StaticTtsManifest | null> {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const now = Date.now();
  if (
    cachedRemoteManifest &&
    cachedRemoteManifest.baseUrl === normalizedBase &&
    cachedRemoteManifest.expiresAt > now
  ) {
    return cachedRemoteManifest.manifest;
  }
  try {
    const res = await fetch(`${normalizedBase}/manifest.json`, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) {
      cachedRemoteManifest = { baseUrl: normalizedBase, expiresAt: now + 60_000, manifest: null };
      return null;
    }
    const raw = (await res.json()) as unknown;
    const manifest = isValidStaticManifest(raw) ? raw : null;
    cachedRemoteManifest = {
      baseUrl: normalizedBase,
      expiresAt: now + STATIC_MANIFEST_TTL_MS,
      manifest,
    };
    return manifest;
  } catch {
    cachedRemoteManifest = { baseUrl: normalizedBase, expiresAt: now + 60_000, manifest: null };
    return null;
  }
}

async function loadLocalStaticManifest(): Promise<StaticTtsManifest | null> {
  const now = Date.now();
  if (cachedLocalManifest && cachedLocalManifest.expiresAt > now) {
    return cachedLocalManifest.manifest;
  }
  try {
    const manifestPath = path.resolve(process.cwd(), "public/audio/tts/manifest.json");
    const rawText = await fs.readFile(manifestPath, "utf8");
    const raw = JSON.parse(rawText) as unknown;
    const manifest = isValidStaticManifest(raw) ? raw : null;
    cachedLocalManifest = { expiresAt: now + STATIC_MANIFEST_TTL_MS, manifest };
    return manifest;
  } catch {
    cachedLocalManifest = { expiresAt: now + STATIC_MANIFEST_TTL_MS, manifest: null };
    return null;
  }
}

async function readFromStaticTtsPack(cacheKey: string): Promise<TtsResult | null> {
  // Guard against path traversal if a manifest file is ever malformed.
  const isSafeRelPath = (file: string) =>
    typeof file === "string" && file.length > 0 && !file.includes("..") && !file.startsWith("/");

  const staticBase = process.env.TTS_STATIC_BASE_URL?.trim();
  if (staticBase) {
    const manifest = await loadRemoteStaticManifest(staticBase);
    const entry = manifest?.entries[cacheKey];
    if (entry && isSafeRelPath(entry.file)) {
      try {
        const normalizedBase = staticBase.replace(/\/+$/, "");
        const res = await fetch(`${normalizedBase}/${entry.file}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const audioBuffer = Buffer.from(await res.arrayBuffer());
          if (audioBuffer.byteLength > 0) {
            return {
              ok: true,
              audioBuffer,
              mimeType: entry.mimeType || "audio/wav",
              modelUsed: normalizeLoggedTtsModel(entry.modelUsed),
              voiceName: entry.voiceName,
              cached: true,
              source: "static",
            };
          }
        }
      } catch {
        // Fall through gracefully to Postgres cache / live synthesis.
      }
    }
  }

  const localManifest = await loadLocalStaticManifest();
  const localEntry = localManifest?.entries[cacheKey];
  if (localEntry && isSafeRelPath(localEntry.file)) {
    try {
      const rootDir = path.resolve(process.cwd(), "public/audio/tts");
      const fullPath = path.resolve(rootDir, localEntry.file);
      if (fullPath.startsWith(rootDir + path.sep)) {
        const audioBuffer = await fs.readFile(fullPath);
        if (audioBuffer.byteLength > 0) {
          return {
            ok: true,
            audioBuffer,
            mimeType: localEntry.mimeType || "audio/wav",
            modelUsed: normalizeLoggedTtsModel(localEntry.modelUsed),
            voiceName: localEntry.voiceName,
            cached: true,
            source: "static",
          };
        }
      }
    } catch {
      // Fall through gracefully to Postgres cache / live synthesis.
    }
  }

  return null;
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

import { BYOK_REQUIRED_CODE, BYOK_REQUIRED_MESSAGE } from "./byok";

function getTtsClient(apiKeyOverride?: string | null): GoogleGenAI {
  const apiKey = apiKeyOverride?.trim();
  if (!apiKey) {
    throw new Error(BYOK_REQUIRED_MESSAGE);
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
      source: TtsSource;
    }
  | {
      ok: false;
      quotaBlocked: boolean;
      status: number;
      error: string;
      code?: string;
    };

export function isInvalidByokError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const status = Number((err as { status?: unknown }).status ?? 0);
  if (status === 401 || status === 403) return true;
  const msg = String((err as { message?: unknown }).message ?? "");
  return /API_KEY_INVALID|invalid api key|PERMISSION_DENIED|UNAUTHENTICATED/i.test(msg);
}

export function sanitizeLiveTtsErrorMessage(raw: unknown): string {
  const msg =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : "";
  if (!msg) return "Voice fallback failed. Please try again in a moment.";
  // Strip any secret-like tokens, API keys, or upstream URLs before returning/logging.
  const redacted = msg
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/((?:api[_-]?key|key|access_token|token|authorization)\s*[=:]\s*)[^\s&"']+/gi, "$1[REDACTED]")
    .replace(/wss?:\/\/\S+/gi, "[REDACTED_WS_URL]");
  if (isRateLimitOrTransientTtsError(raw)) {
    return "TTS and Live fallback are temporarily rate-limited. Try again in a moment.";
  }
  if (isInvalidByokError(raw)) {
    return "Google AI Studio rejected your Gemini API key. Check that it is valid and active in Settings.";
  }
  if (redacted !== msg || /socket|websocket|econn|enotfound|etimedout|stack|\n/i.test(msg)) {
    return "Voice fallback failed. Please try again in a moment.";
  }
  return "Voice fallback failed. Please try again in a moment.";
}

export const MAX_CONCURRENT_LIVE_TTS_PER_USER = 2;
const activeLiveTtsByUser = new Map<string, number>();

export function getActiveLiveTtsCount(userId: string | null): number {
  return activeLiveTtsByUser.get(userId ?? "cli") ?? 0;
}

const inFlightTts = new Map<string, Promise<TtsResult>>();

export function normalizeRawAudioToWavIfPcm(
  audioBuffer: Buffer,
  audioBase64: string,
  rawMimeType?: string
): { audioBuffer: Buffer; audioBase64: string; mimeType: string } {
  const mime = rawMimeType?.trim() || "audio/wav";
  if (/^audio\/(?:pcm|l16)/i.test(mime)) {
    const sampleRate = parsePcmSampleRate(mime);
    const wavBuffer = encodePcm16ToWav(audioBuffer, sampleRate, 1);
    return {
      audioBuffer: wavBuffer,
      audioBase64: wavBuffer.toString("base64"),
      mimeType: "audio/wav",
    };
  }
  return { audioBuffer, audioBase64, mimeType: mime };
}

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

  const rawBuffer = Buffer.from(inline.data, "base64");
  const normalized = normalizeRawAudioToWavIfPcm(rawBuffer, inline.data, inline.mimeType);

  return {
    audioBuffer: normalized.audioBuffer,
    audioBase64: normalized.audioBase64,
    mimeType: normalized.mimeType,
    inTokens: Number(res.usageMetadata?.promptTokenCount ?? 0),
    outTokens: Number(res.usageMetadata?.candidatesTokenCount ?? 0),
  };
}

async function synthesizeAndCacheWithSlot(params: {
  ai: GoogleGenAI;
  model: AllowedGeminiModel;
  slotId: string | null;
  dialectId: TrackId;
  cleaned: string;
  voiceName: string;
  cacheKey: string;
}): Promise<{ ok: true; result: TtsResult } | { ok: false; err: unknown }> {
  const db = getDb();
  const start = Date.now();
  try {
    const synth = await callSingleTtsModel(params.ai, params.model, params.cleaned, params.voiceName);

    await db
      .insert(schema.ttsAudioCache)
      .values({
        cacheKey: params.cacheKey,
        dialectId: params.dialectId,
        textArabic: params.cleaned,
        voiceName: params.voiceName,
        modelUsed: params.model,
        mimeType: synth.mimeType,
        audioBase64: synth.audioBase64,
        byteLength: synth.audioBuffer.byteLength,
        hits: 0,
      })
      .onConflictDoNothing({ target: schema.ttsAudioCache.cacheKey });

    await finalizeQuotaSlot(params.slotId, {
      status: "ok",
      inputTokens: synth.inTokens,
      outputTokens: synth.outTokens,
      latencyMs: Date.now() - start,
    });

    return {
      ok: true,
      result: {
        ok: true,
        audioBuffer: synth.audioBuffer,
        mimeType: synth.mimeType,
        modelUsed: params.model,
        voiceName: params.voiceName,
        cached: false,
        source: "tts",
      },
    };
  } catch (err) {
    await finalizeQuotaSlot(params.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    return { ok: false, err };
  }
}

async function synthesizeUncachedTts(params: {
  userId: string | null;
  dialectId: TrackId;
  cleaned: string;
  voiceName: string;
  cacheKey: string;
  apiKey?: string | null;
  keySource: AiUsageKeySource | "none";
}): Promise<TtsResult> {
  // 0. Optional pre-warmed static audio pack (R2/CDN via TTS_STATIC_BASE_URL or public/audio/tts).
  const staticHit = await readFromStaticTtsPack(params.cacheKey);
  if (staticHit) {
    return staticHit;
  }

  const db = getDb();

  // 1. Permanent cache lookup — zero AI Studio quota ever spent twice on the same phrase.
  const cachedRows = await db
    .select()
    .from(schema.ttsAudioCache)
    .where(eq(schema.ttsAudioCache.cacheKey, params.cacheKey))
    .limit(1);
  const hit = cachedRows[0];
  if (hit) {
    await db
      .update(schema.ttsAudioCache)
      .set({ hits: sql`${schema.ttsAudioCache.hits} + 1` })
      .where(eq(schema.ttsAudioCache.cacheKey, params.cacheKey));
    const loggedModel = normalizeLoggedTtsModel(hit.modelUsed);
    if (params.keySource === "byok" || params.keySource === "server") {
      await logAiUsage({
        userId: params.userId,
        model: loggedModel,
        task: "tts",
        keySource: params.keySource,
        cached: true,
        status: "ok",
      });
    }
    return {
      ok: true,
      audioBuffer: Buffer.from(hit.audioBase64, "base64"),
      mimeType: hit.mimeType,
      modelUsed: loggedModel,
      voiceName: hit.voiceName,
      cached: true,
      source: "cache",
    };
  }

  if (!params.apiKey?.trim() || params.keySource !== "byok") {
    return {
      ok: false,
      quotaBlocked: false,
      status: 403,
      code: BYOK_REQUIRED_CODE,
      error: BYOK_REQUIRED_MESSAGE,
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getTtsClient(params.apiKey);
  } catch (err) {
    return {
      ok: false,
      quotaBlocked: false,
      status: 403,
      code: BYOK_REQUIRED_CODE,
      error: err instanceof Error ? err.message : BYOK_REQUIRED_MESSAGE,
    };
  }

  // 2. Atomic per-user daily RPD reservation (default 10 RPD) for TTS_LITE.
  //    Serialized with pg_advisory_xact_lock scoped by (date, model, userId ?? 'cli').
  const liteCap = getTtsDailyCap(ALLOWED_GEMINI_MODELS.TTS_LITE);
  const liteSlot = await reserveTtsQuotaSlot({
    model: ALLOWED_GEMINI_MODELS.TTS_LITE,
    task: "tts",
    userId: params.userId,
    keySource: params.keySource,
    cap: liteCap,
  });
  if (!liteSlot.allowed && liteSlot.configError) {
    return {
      ok: false,
      quotaBlocked: false,
      status: 403,
      code: BYOK_REQUIRED_CODE,
      error: liteSlot.reason ?? BYOK_REQUIRED_MESSAGE,
    };
  }

  if (liteSlot.allowed) {
    const liteOutcome = await synthesizeAndCacheWithSlot({
      ai,
      model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      slotId: liteSlot.slotId,
      dialectId: params.dialectId,
      cleaned: params.cleaned,
      voiceName: params.voiceName,
      cacheKey: params.cacheKey,
    });
    if (liteOutcome.ok) return liteOutcome.result;

    if (isInvalidByokError(liteOutcome.err)) {
      return {
        ok: false,
        quotaBlocked: false,
        status: 403,
        code: "BYOK_INVALID",
        error:
          "Google AI Studio rejected your Gemini API key. Check that it is valid and active in Settings.",
      };
    }

    // Only fall back on rate-limit/transient TTS_LITE error.
    if (!isRateLimitOrTransientTtsError(liteOutcome.err)) {
      return {
        ok: false,
        quotaBlocked: false,
        status: 502,
        error: "Could not synthesize audio.",
      };
    }
  }

  // 3. Atomic per-user daily RPD reservation (default 10 RPD) for TTS_FLASH fallback.
  const flashCap = getTtsDailyCap(ALLOWED_GEMINI_MODELS.TTS_FLASH);
  const flashSlot = await reserveTtsQuotaSlot({
    model: ALLOWED_GEMINI_MODELS.TTS_FLASH,
    task: "tts_fallback",
    userId: params.userId,
    keySource: params.keySource,
    cap: flashCap,
  });
  if (!flashSlot.allowed && flashSlot.configError) {
    return {
      ok: false,
      quotaBlocked: false,
      status: 403,
      code: BYOK_REQUIRED_CODE,
      error: flashSlot.reason ?? BYOK_REQUIRED_MESSAGE,
    };
  }

  if (flashSlot.allowed) {
    const flashOutcome = await synthesizeAndCacheWithSlot({
      ai,
      model: ALLOWED_GEMINI_MODELS.TTS_FLASH,
      slotId: flashSlot.slotId,
      dialectId: params.dialectId,
      cleaned: params.cleaned,
      voiceName: params.voiceName,
      cacheKey: params.cacheKey,
    });
    if (flashOutcome.ok) return flashOutcome.result;

    if (isInvalidByokError(flashOutcome.err)) {
      return {
        ok: false,
        quotaBlocked: false,
        status: 403,
        code: "BYOK_INVALID",
        error:
          "Google AI Studio rejected your Gemini API key. Check that it is valid and active in Settings.",
      };
    }

    if (!isRateLimitOrTransientTtsError(flashOutcome.err)) {
      return {
        ok: false,
        quotaBlocked: false,
        status: 502,
        error: "Could not synthesize audio.",
      };
    }
  }

  // 4. Automatic one-shot gemini-4-live read-aloud fallback when both TTS models hit
  //    their 10 RPD cap or return 429/transient errors. Guarded per user for concurrency,
  //    cached identically in ttsAudioCache, and logged under model="gemini-4-live".
  const userSlotKey = params.userId ?? "cli";
  const currentConcurrent = activeLiveTtsByUser.get(userSlotKey) ?? 0;
  if (currentConcurrent >= MAX_CONCURRENT_LIVE_TTS_PER_USER) {
    return {
      ok: false,
      quotaBlocked: true,
      status: 429,
      error: "Too many voice clips synthesizing at once. Please wait a moment and try again.",
    };
  }
  activeLiveTtsByUser.set(userSlotKey, currentConcurrent + 1);

  const liveStart = Date.now();
  try {
    const live = await synthesizeWithLiveTts({
      apiKey: params.apiKey,
      dialectId: params.dialectId,
      text: params.cleaned,
      voiceName: params.voiceName,
    });

    try {
      await db
        .insert(schema.ttsAudioCache)
        .values({
          cacheKey: params.cacheKey,
          dialectId: params.dialectId,
          textArabic: params.cleaned,
          voiceName: params.voiceName,
          modelUsed: ALLOWED_GEMINI_MODELS.LIVE,
          mimeType: live.mimeType,
          audioBase64: live.audioBase64,
          byteLength: live.audioBuffer.byteLength,
          hits: 0,
        })
        .onConflictDoNothing({ target: schema.ttsAudioCache.cacheKey });
    } catch (cacheErr) {
      // Cache persistence is best-effort; do not discard valid live-synthesized audio.
      console.warn("ttsAudioCache live-fallback insert failed:", cacheErr);
    }

    await logAiUsage({
      userId: params.userId,
      model: ALLOWED_GEMINI_MODELS.LIVE,
      task: "tts_live_fallback",
      keySource: params.keySource,
      cached: false,
      latencyMs: live.latencyMs,
      status: "ok",
    });

    return {
      ok: true,
      audioBuffer: live.audioBuffer,
      mimeType: live.mimeType,
      modelUsed: ALLOWED_GEMINI_MODELS.LIVE,
      voiceName: params.voiceName,
      cached: false,
      source: "live-fallback",
    };
  } catch (err) {
    await logAiUsage({
      userId: params.userId,
      model: ALLOWED_GEMINI_MODELS.LIVE,
      task: "tts_live_fallback",
      keySource: params.keySource,
      cached: false,
      latencyMs: Date.now() - liveStart,
      status: "error",
    });
    if (isInvalidByokError(err)) {
      return {
        ok: false,
        quotaBlocked: false,
        status: 403,
        code: "BYOK_INVALID",
        error:
          "Google AI Studio rejected your Gemini API key. Check that it is valid and active in Settings.",
      };
    }
    const rateLimited = isRateLimitOrTransientTtsError(err);
    return {
      ok: false,
      quotaBlocked: rateLimited,
      status: rateLimited ? 429 : 502,
      error: sanitizeLiveTtsErrorMessage(err),
    };
  } finally {
    const remaining = (activeLiveTtsByUser.get(userSlotKey) ?? 1) - 1;
    if (remaining <= 0) {
      activeLiveTtsByUser.delete(userSlotKey);
    } else {
      activeLiveTtsByUser.set(userSlotKey, remaining);
    }
  }
}

/**
 * Synthesizes spoken Arabic audio using gemini-3.8-flash-lite-tts first and
 * automatically falling back to gemini-3.8-flash-tts on 429/rate-limit/transient errors
 * (when TTS-Flash still has its own isolated daily budget). Concurrent misses for the
 * same cache key share a single in-flight synthesis call.
 */
export async function synthesizeArabicSpeech(params: {
  userId: string | null;
  dialectId: TrackId;
  textArabic: string;
  voiceName?: string;
  apiKey?: string | null;
  keySource?: AiUsageKeySource | "none";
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
  const keySource: AiUsageKeySource | "none" =
    params.keySource ?? (params.apiKey?.trim() ? "byok" : "none");
  const flightKey =
    keySource === "byok"
      ? `${cacheKey}:byok:${params.userId ?? "anon"}`
      : `${cacheKey}:cache-only`;

  const existing = inFlightTts.get(flightKey);
  if (existing) {
    return existing;
  }

  const promise = synthesizeUncachedTts({
    userId: params.userId,
    dialectId: params.dialectId,
    cleaned,
    voiceName,
    cacheKey,
    apiKey: params.apiKey,
    keySource,
  }).finally(() => {
    inFlightTts.delete(flightKey);
  });

  inFlightTts.set(flightKey, promise);
  return promise;
}
