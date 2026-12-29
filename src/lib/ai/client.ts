export const BYOK_HEADER_NAME = "x-speaq-gemini-key";
export const BYOK_CHANGED_EVENT = "speaq:byok-changed";
const BYOK_STORAGE_KEY = "speaq_byok_gemini_key";

export function dispatchByokChanged(): void {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
  try {
    if (typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent(BYOK_CHANGED_EVENT));
    }
  } catch {
    // Ignore event dispatch failures in restricted environments.
  }
}

export function getStoredByokKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    const trimmed = raw?.trim() ?? "";
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export function setStoredByokKey(key: string): void {
  if (typeof window === "undefined") return;
  const trimmed = key.trim();
  try {
    if (!trimmed) {
      window.localStorage.removeItem(BYOK_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BYOK_STORAGE_KEY, trimmed);
    }
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
  dispatchByokChanged();
}

export function clearStoredByokKey(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(BYOK_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
  dispatchByokChanged();
}

export function maskApiKey(key: string | null | undefined): string | null {
  if (!key) return null;
  const trimmed = key.trim();
  if (trimmed.length < 4) return null;
  return trimmed.slice(-4);
}

/**
 * Fetch wrapper for Speaq AI endpoints that attaches the optional browser-stored
 * BYOK Gemini key via header without mutating non-AI requests or persisting it server-side.
 */
export function aiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const byokKey = getStoredByokKey();
  if (!byokKey) {
    return fetch(input, init);
  }
  const headers = new Headers(init?.headers);
  if (!headers.has(BYOK_HEADER_NAME)) {
    headers.set(BYOK_HEADER_NAME, byokKey);
  }
  return fetch(input, { ...init, headers });
}
