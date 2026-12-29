import { describe, expect, it } from "vitest";
import { ALLOWED_GEMINI_MODELS, assertAllowedModel, isTtsModel } from "../src/lib/ai/models";
import {
  ALLOWED_TTS_VOICES,
  TTS_VOICES,
  audioExtForMimeType,
  buildTtsCacheKey,
  defaultVoiceForDialect,
  isRateLimitOrTransientTtsError,
  isValidStaticManifest,
  normalizeTtsText,
} from "../src/lib/ai/tts";
import { classifyTtsFailure, ttsFallbackMessage } from "../src/lib/audio/web-speech";

describe("Gemini 3.8 TTS allowlist & helpers", () => {
  it("allowlists both flash-lite and flash TTS fallback models", () => {
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_LITE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_FLASH)).not.toThrow();
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.TTS_LITE)).toBe(true);
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.TTS_FLASH)).toBe(true);
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.FLASH_LITE)).toBe(false);
    expect(() => assertAllowedModel("gemini-2.5-pro")).toThrow();
  });

  it("maps each dialect/track to an allowlisted default voice matching TTS_VOICES", () => {
    for (const track of ["shami", "algerian", "german", "bulgarian", "lithuanian"] as const) {
      const voice = defaultVoiceForDialect(track);
      expect(ALLOWED_TTS_VOICES.has(voice)).toBe(true);
      expect(TTS_VOICES[track]).toBe(voice);
    }
  });

  it("normalizes BiDi marks and whitespace and separates dialect cache keys", () => {
    const cleaned = normalizeTtsText("\u200F مَرْحَبًا   كِيفَك؟ \u202B");
    expect(cleaned).toBe("مَرْحَبًا كِيفَك؟");
    const shamiKey = buildTtsCacheKey("shami", defaultVoiceForDialect("shami"), cleaned);
    const darjaKey = buildTtsCacheKey("algerian", defaultVoiceForDialect("algerian"), cleaned);
    expect(shamiKey).not.toBe(darjaKey);
    expect(shamiKey).toHaveLength(64);
  });

  it("detects 429 / RESOURCE_EXHAUSTED / transient TTS errors for fallback", () => {
    expect(isRateLimitOrTransientTtsError({ status: 429, message: "Too many requests" })).toBe(true);
    expect(isRateLimitOrTransientTtsError({ message: "RESOURCE_EXHAUSTED quota" })).toBe(true);
    expect(isRateLimitOrTransientTtsError({ status: 503, message: "Service unavailable" })).toBe(true);
    expect(isRateLimitOrTransientTtsError({ status: 400, message: "INVALID_ARGUMENT" })).toBe(false);
    expect(isRateLimitOrTransientTtsError(null)).toBe(false);
  });

  it("maps TTS mime types and validates static audio pack manifests", () => {
    expect(audioExtForMimeType("audio/wav")).toBe("wav");
    expect(audioExtForMimeType("audio/mpeg")).toBe("mp3");
    expect(audioExtForMimeType("audio/ogg; codecs=opus")).toBe("ogg");
    expect(isValidStaticManifest({ version: 1, generatedAt: "now", entries: {} })).toBe(true);
    expect(isValidStaticManifest(null)).toBe(false);
    expect(isValidStaticManifest({})).toBe(false);
  });

  it("classifies TTS failures cleanly for automatic Web Speech fallback messaging", () => {
    expect(classifyTtsFailure(429, false)).toBe("quota");
    expect(classifyTtsFailure(500, true)).toBe("quota");
    expect(classifyTtsFailure(403, false)).toBe("unconfigured");
    expect(classifyTtsFailure(503, false)).toBe("unconfigured");
    expect(classifyTtsFailure(502, false)).toBe("error");
    expect(ttsFallbackMessage("quota")).toMatch(/device voice/i);
    expect(ttsFallbackMessage("unconfigured")).toMatch(/Gemini key/i);
  });
});
