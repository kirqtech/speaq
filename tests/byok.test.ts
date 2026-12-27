import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({
  mockGetDb: vi.fn(),
}));

vi.mock("@/db", async () => {
  const schema = await import("../src/db/schema");
  return {
    getDb: mockGetDb,
    schema,
  };
});

import {
  BYOK_HEADER_NAME,
  canPersistEncryptedKeys,
  decryptGeminiKey,
  encryptGeminiKey,
  extractHeaderGeminiKey,
  maskKeyLast4,
  resolveGeminiKey,
  validateGeminiKeyFormat,
} from "../src/lib/ai/byok";

const ENV_KEYS = ["GEMINI_API_KEY", "SPEAQ_KEY_ENCRYPTION_SECRET"] as const;

describe("BYOK Gemini key encryption & resolution", () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of ENV_KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    vi.clearAllMocks();
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("validates and masks API key format without leaking secrets", () => {
    expect(validateGeminiKeyFormat("AIzaSyFakeKeyValue1234")).toBe("AIzaSyFakeKeyValue1234");
    expect(validateGeminiKeyFormat("  AIzaSyFakeKeyValue1234  ")).toBe("AIzaSyFakeKeyValue1234");
    expect(validateGeminiKeyFormat("short")).toBeNull();
    expect(validateGeminiKeyFormat("has space inside key")).toBeNull();
    expect(validateGeminiKeyFormat("has\nnewline123456")).toBeNull();
    expect(maskKeyLast4("AIzaSyFakeKeyValue1234")).toBe("1234");
    expect(maskKeyLast4("ab")).toBeNull();
  });

  it("round-trips AES-256-GCM envelope encryption and rejects tampered ciphertext or wrong secret", () => {
    const secret = "a-very-strong-test-secret-32-bytes!!";
    process.env.SPEAQ_KEY_ENCRYPTION_SECRET = secret;
    expect(canPersistEncryptedKeys()).toBe(true);

    const plaintext = "AIzaSyTestSecretKey987654";
    const env1 = encryptGeminiKey(plaintext);
    const env2 = encryptGeminiKey(plaintext);
    expect(env1).not.toBe(env2); // random 12-byte IV every time
    expect(env1.startsWith("v1:")).toBe(true);
    expect(env1).not.toContain(plaintext);
    expect(decryptGeminiKey(env1)).toBe(plaintext);

    // Wrong secret fails authentication
    expect(() => decryptGeminiKey(env1, "different-secret-value-32-bytes!!")).toThrow();

    // Tampered ciphertext fails GCM tag verification
    const parts = env1.split(":");
    parts[3] = `${parts[3]!.slice(0, -2)}AA`;
    expect(() => decryptGeminiKey(parts.join(":"))).toThrow();
  });

  it("disables DB encryption when SPEAQ_KEY_ENCRYPTION_SECRET is unset or too short", () => {
    expect(canPersistEncryptedKeys()).toBe(false);
    process.env.SPEAQ_KEY_ENCRYPTION_SECRET = "too-short";
    expect(canPersistEncryptedKeys()).toBe(false);
    expect(() => encryptGeminiKey("AIzaSyTestSecretKey987654")).toThrow(/SPEAQ_KEY_ENCRYPTION_SECRET/);
  });

  it("resolves keys with strict pure-BYOK precedence: header > encrypted DB > none (never server env)", async () => {
    const secret = "a-very-strong-test-secret-32-bytes!!";
    process.env.SPEAQ_KEY_ENCRYPTION_SECRET = secret;
    // Server GEMINI_API_KEY MUST be ignored at runtime.
    process.env.GEMINI_API_KEY = "AIzaSyServerEnvKey0001";

    const dbEncrypted = encryptGeminiKey("AIzaSySavedDbKey0002");
    mockGetDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ encryptedKey: dbEncrypted, keyLast4: "0002" }],
          }),
        }),
      }),
    });

    // 1. Header beats DB
    const reqWithHeader = new Request("http://localhost/api/ai/tts", {
      headers: { [BYOK_HEADER_NAME]: "AIzaSyHeaderKey0003" },
    });
    expect(extractHeaderGeminiKey(reqWithHeader)).toBe("AIzaSyHeaderKey0003");
    const rHeader = await resolveGeminiKey({ userId: "user-1", req: reqWithHeader });
    expect(rHeader).toMatchObject({
      apiKey: "AIzaSyHeaderKey0003",
      source: "byok",
      origin: "header",
      keyLast4: "0003",
    });

    // 2. DB used when no header
    const rDb = await resolveGeminiKey({ userId: "user-1", req: new Request("http://localhost") });
    expect(rDb).toMatchObject({
      apiKey: "AIzaSySavedDbKey0002",
      source: "byok",
      origin: "db",
      keyLast4: "0002",
    });

    // 3. None when no user key exists, EVEN IF process.env.GEMINI_API_KEY is set
    mockGetDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    });
    const rEnvIgnored = await resolveGeminiKey({
      userId: "user-2",
      req: new Request("http://localhost"),
    });
    expect(rEnvIgnored).toEqual({
      apiKey: null,
      source: "none",
      origin: "none",
      keyLast4: null,
    });

    // 4. None when neither user nor env configured
    delete process.env.GEMINI_API_KEY;
    const rNone = await resolveGeminiKey({ userId: "user-2", req: new Request("http://localhost") });
    expect(rNone).toEqual({
      apiKey: null,
      source: "none",
      origin: "none",
      keyLast4: null,
    });
  });
});
