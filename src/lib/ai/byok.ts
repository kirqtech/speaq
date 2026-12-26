import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const BYOK_HEADER_NAME = "x-speaq-gemini-key";
const ENVELOPE_VERSION = "v1";
const HKDF_SALT = "speaq-byok-v1";
const HKDF_INFO = "gemini-api-key";

export type AiKeySource = "server" | "byok";
export type ResolvedKeyOrigin = "header" | "db" | "env" | "none";

export interface ResolvedGeminiKey {
  apiKey: string | null;
  source: AiKeySource | "none";
  origin: ResolvedKeyOrigin;
  keyLast4: string | null;
}

export interface UserSavedKeyMeta {
  hasSavedKey: boolean;
  keyLast4: string | null;
  updatedAt: string | null;
}

function getEncryptionSecret(): string | null {
  const raw = process.env.SPEAQ_KEY_ENCRYPTION_SECRET?.trim() ?? "";
  return raw.length >= 16 ? raw : null;
}

export function canPersistEncryptedKeys(): boolean {
  return getEncryptionSecret() !== null;
}

export function deriveEncryptionKey(secret: string): Buffer {
  return Buffer.from(crypto.hkdfSync("sha256", Buffer.from(secret, "utf8"), HKDF_SALT, HKDF_INFO, 32));
}

export function maskKeyLast4(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length < 4) return null;
  return trimmed.slice(-4);
}

export function validateGeminiKeyFormat(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > 256) return null;
  if (/[\s\u0000-\u001f\u007f]/.test(trimmed)) return null;
  return trimmed;
}

export function encryptGeminiKey(plaintext: string, secretOverride?: string): string {
  const secret = secretOverride?.trim() || getEncryptionSecret();
  if (!secret || secret.length < 16) {
    throw new Error("SPEAQ_KEY_ENCRYPTION_SECRET (min 16 chars) is not configured.");
  }
  const key = deriveEncryptionKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    ENVELOPE_VERSION,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ct.toString("base64url"),
  ].join(":");
}

export function decryptGeminiKey(envelope: string, secretOverride?: string): string {
  const secret = secretOverride?.trim() || getEncryptionSecret();
  if (!secret || secret.length < 16) {
    throw new Error("SPEAQ_KEY_ENCRYPTION_SECRET (min 16 chars) is not configured.");
  }
  const parts = envelope.split(":");
  if (parts.length !== 4 || parts[0] !== ENVELOPE_VERSION) {
    throw new Error("Unsupported encrypted key format.");
  }
  const [, ivB64, tagB64, ctB64] = parts;
  if (!ivB64 || !tagB64 || !ctB64) {
    throw new Error("Malformed encrypted key envelope.");
  }
  const key = deriveEncryptionKey(secret);
  const iv = Buffer.from(ivB64, "base64url");
  const tag = Buffer.from(tagB64, "base64url");
  const ct = Buffer.from(ctB64, "base64url");
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("Invalid encrypted key parameters.");
  }
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

export function extractHeaderGeminiKey(req?: Request | null): string | null {
  if (!req) return null;
  return validateGeminiKeyFormat(req.headers.get(BYOK_HEADER_NAME));
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  const causeCode = (err as { cause?: { code?: unknown } }).cause?.code;
  return code === "42P01" || causeCode === "42P01";
}

export async function getUserSavedKeyMeta(userId: string): Promise<UserSavedKeyMeta> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        keyLast4: schema.userAiKeys.keyLast4,
        updatedAt: schema.userAiKeys.updatedAt,
      })
      .from(schema.userAiKeys)
      .where(eq(schema.userAiKeys.userId, userId))
      .limit(1);
    const row = rows[0];
    if (!row) return { hasSavedKey: false, keyLast4: null, updatedAt: null };
    return {
      hasSavedKey: true,
      keyLast4: row.keyLast4,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch (err) {
    if (isMissingTableError(err)) {
      return { hasSavedKey: false, keyLast4: null, updatedAt: null };
    }
    throw err;
  }
}

export async function saveUserGeminiKey(userId: string, apiKey: string): Promise<UserSavedKeyMeta> {
  const valid = validateGeminiKeyFormat(apiKey);
  if (!valid) {
    throw new Error("Invalid Gemini API key format.");
  }
  const encryptedKey = encryptGeminiKey(valid);
  const keyLast4 = maskKeyLast4(valid) ?? "****";
  const now = new Date();
  const db = getDb();

  await db
    .insert(schema.userAiKeys)
    .values({
      userId,
      provider: "gemini",
      encryptedKey,
      keyLast4,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: schema.userAiKeys.userId,
      set: {
        provider: "gemini",
        encryptedKey,
        keyLast4,
        updatedAt: now,
      },
    });

  return { hasSavedKey: true, keyLast4, updatedAt: now.toISOString() };
}

export async function deleteUserGeminiKey(userId: string): Promise<void> {
  try {
    const db = getDb();
    await db.delete(schema.userAiKeys).where(eq(schema.userAiKeys.userId, userId));
  } catch (err) {
    if (!isMissingTableError(err)) throw err;
  }
}

/**
 * Resolves the Gemini API key for a request with strict precedence:
 * 1) Ephemeral `x-speaq-gemini-key` header (browser-only BYOK)
 * 2) Envelope-encrypted `user_ai_keys` row (persistent BYOK when SPEAQ_KEY_ENCRYPTION_SECRET is set)
 * 3) Server `process.env.GEMINI_API_KEY` (self-host / shared pool)
 */
export async function resolveGeminiKey(params: {
  userId?: string | null;
  req?: Request | null;
}): Promise<ResolvedGeminiKey> {
  const headerKey = extractHeaderGeminiKey(params.req);
  if (headerKey) {
    return {
      apiKey: headerKey,
      source: "byok",
      origin: "header",
      keyLast4: maskKeyLast4(headerKey),
    };
  }

  if (params.userId && canPersistEncryptedKeys()) {
    try {
      const db = getDb();
      const rows = await db
        .select({
          encryptedKey: schema.userAiKeys.encryptedKey,
          keyLast4: schema.userAiKeys.keyLast4,
        })
        .from(schema.userAiKeys)
        .where(eq(schema.userAiKeys.userId, params.userId))
        .limit(1);
      const row = rows[0];
      if (row) {
        const decrypted = decryptGeminiKey(row.encryptedKey);
        const valid = validateGeminiKeyFormat(decrypted);
        if (valid) {
          return {
            apiKey: valid,
            source: "byok",
            origin: "db",
            keyLast4: row.keyLast4,
          };
        }
      }
    } catch (err) {
      if (!isMissingTableError(err)) {
        // Never leak ciphertext or key material in logs.
        console.error("Failed to decrypt saved user Gemini key; falling back.");
      }
    }
  }

  const serverKey = validateGeminiKeyFormat(process.env.GEMINI_API_KEY);
  if (serverKey) {
    return {
      apiKey: serverKey,
      source: "server",
      origin: "env",
      keyLast4: maskKeyLast4(serverKey),
    };
  }

  return {
    apiKey: null,
    source: "none",
    origin: "none",
    keyLast4: null,
  };
}
