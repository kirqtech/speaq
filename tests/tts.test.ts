import { describe, expect, it } from "vitest";
import { ALLOWED_GEMINI_MODELS, assertAllowedModel, isTtsModel } from "../src/lib/ai/models";
import {
  ALLOWED_TTS_VOICES,
  buildTtsCacheKey,
  defaultVoiceForDialect,
  isRateLimitOrTransientTtsError,
  normalizeTtsText,
} from "../src/lib/ai/tts";

describe("Gemini 3.8 TTS allowlist & helpers", () => {
  it("allowlists both flash-lite and flash TTS fallback models", () => {
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_LITE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_FLASH)).not.toThrow();
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.TTS_LITE)).toBe(true);
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.TTS_FLASH)).toBe(true);
    expect(isTtsModel(ALLOWED_GEMINI_MODELS.FLASH_LITE)).toBe(false);
    expect(() => assertAllowedModel("gemini-2.5-pro")).toThrow();
  });

  it("maps each dialect to an allowlisted default voice", () => {
    expect(ALLOWED_TTS_VOICES.has(defaultVoiceForDialect("shami"))).toBe(true);
    expect(ALLOWED_TTS_VOICES.has(defaultVoiceForDialect("algerian"))).toBe(true);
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
});
