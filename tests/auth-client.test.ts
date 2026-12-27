import { describe, expect, it, vi } from "vitest";
import {
  buildDialectCookieHeader,
  DIALECT_COOKIE_MAX_AGE_SECONDS,
  DIALECT_STORAGE_KEY,
  HAS_SIGNED_IN_STORAGE_KEY,
  markHasSignedIn,
  parseDialectId,
  persistDialectPreference,
  readHasSignedIn,
  resolveInitialAuthMode,
} from "../src/lib/auth-client";

describe("AuthGate client helpers", () => {
  it("defaults new visitors to register and returning browsers to login", () => {
    expect(resolveInitialAuthMode(null)).toBe("register");
    expect(resolveInitialAuthMode(undefined)).toBe("register");
    expect(resolveInitialAuthMode("")).toBe("register");
    expect(resolveInitialAuthMode("0")).toBe("register");
    expect(resolveInitialAuthMode("1")).toBe("login");
  });

  it("validates dialect identifiers strictly", () => {
    expect(parseDialectId("shami")).toBe("shami");
    expect(parseDialectId("algerian")).toBe("algerian");
    expect(parseDialectId("msa")).toBeNull();
    expect(parseDialectId(null)).toBeNull();
    expect(parseDialectId(undefined)).toBeNull();
  });

  it("builds a consistent speaq_dialect cookie compatible with /api/auth/register", () => {
    expect(buildDialectCookieHeader("shami")).toBe(
      `${DIALECT_STORAGE_KEY}=shami; max-age=${DIALECT_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`
    );
    expect(buildDialectCookieHeader("algerian")).toBe(
      `${DIALECT_STORAGE_KEY}=algerian; max-age=${DIALECT_COOKIE_MAX_AGE_SECONDS}; path=/; samesite=lax`
    );
  });

  it("persists dialect to document, storage, and cookie together", () => {
    const setItem = vi.fn();
    const writeCookie = vi.fn();
    const setDocumentDialect = vi.fn();

    persistDialectPreference("shami", {
      storage: { setItem },
      writeCookie,
      setDocumentDialect,
    });

    expect(setDocumentDialect).toHaveBeenCalledWith("shami");
    expect(setItem).toHaveBeenCalledWith(DIALECT_STORAGE_KEY, "shami");
    expect(writeCookie).toHaveBeenCalledWith(buildDialectCookieHeader("shami"));
  });

  it("still updates document and cookie when storage throws", () => {
    const writeCookie = vi.fn();
    const setDocumentDialect = vi.fn();
    const throwingStorage = {
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(() =>
      persistDialectPreference("algerian", {
        storage: throwingStorage,
        writeCookie,
        setDocumentDialect,
      })
    ).not.toThrow();
    expect(setDocumentDialect).toHaveBeenCalledWith("algerian");
    expect(writeCookie).toHaveBeenCalledWith(buildDialectCookieHeader("algerian"));
  });

  it("reads and writes the returning-user flag safely", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    };

    expect(readHasSignedIn(storage)).toBe(false);
    markHasSignedIn(storage);
    expect(map.get(HAS_SIGNED_IN_STORAGE_KEY)).toBe("1");
    expect(readHasSignedIn(storage)).toBe(true);

    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(readHasSignedIn(throwingStorage)).toBe(false);
    expect(() => markHasSignedIn(throwingStorage)).not.toThrow();
  });
});
