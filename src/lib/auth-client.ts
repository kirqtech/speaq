import { getPackForTrack, parseTrackId } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";

export type AuthMode = "login" | "register";

export const DIALECT_STORAGE_KEY = "speaq_dialect";
export const HAS_SIGNED_IN_STORAGE_KEY = "speaq_has_signed_in";
export const DIALECT_COOKIE_MAX_AGE_SECONDS = 31536000;

export function parseDialectId(value: string | null | undefined): TrackId | null {
  return parseTrackId(value);
}

export function resolveInitialAuthMode(hasSignedInValue: string | null | undefined): AuthMode {
  return hasSignedInValue === "1" ? "login" : "register";
}

export function buildDialectCookieHeader(dialect: TrackId): string {
  return `${DIALECT_STORAGE_KEY}=${dialect}; max-age=${DIALECT_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`;
}

export interface PersistDialectTargets {
  storage?: Pick<Storage, "setItem"> | null;
  writeCookie?: (cookie: string) => void;
  setDocumentDialect?: (dialect: TrackId) => void;
}

export function persistDialectPreference(
  dialect: TrackId,
  targets?: PersistDialectTargets
): void {
  const hasWindow = typeof window !== "undefined";
  const hasDocument = typeof document !== "undefined";

  const setDocumentDialect =
    targets?.setDocumentDialect ??
    (hasDocument
      ? (value: TrackId) => {
          document.documentElement.setAttribute("data-dialect", value);
          document.documentElement.setAttribute("data-dir", getPackForTrack(value).dir);
        }
      : undefined);

  setDocumentDialect?.(dialect);

  const storage =
    targets && "storage" in targets
      ? targets.storage
      : hasWindow
        ? window.localStorage
        : null;

  if (storage) {
    try {
      storage.setItem(DIALECT_STORAGE_KEY, dialect);
    } catch {
      // Ignore storage quota or private-mode access errors.
    }
  }

  const writeCookie =
    targets?.writeCookie ??
    (hasDocument
      ? (cookie: string) => {
          document.cookie = cookie;
        }
      : undefined);

  if (writeCookie) {
    try {
      writeCookie(buildDialectCookieHeader(dialect));
    } catch {
      // Ignore cookie write errors in restricted browsing contexts.
    }
  }
}

export function readHasSignedIn(
  storage?: Pick<Storage, "getItem"> | null
): boolean {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  if (!target) return false;
  try {
    return resolveInitialAuthMode(target.getItem(HAS_SIGNED_IN_STORAGE_KEY)) === "login";
  } catch {
    return false;
  }
}

export function markHasSignedIn(
  storage?: Pick<Storage, "setItem"> | null
): void {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  if (!target) return;
  try {
    target.setItem(HAS_SIGNED_IN_STORAGE_KEY, "1");
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
}
