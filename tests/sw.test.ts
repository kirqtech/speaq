import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const SW_SOURCE = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");

function loadSwSandbox() {
  const listeners = new Map<string, (event: unknown) => void>();
  const fakeCache = {
    match: async () => undefined,
    put: async () => undefined,
    keys: async () => [],
    delete: async () => true,
    addAll: async () => undefined,
  };
  const sandbox = {
    self: {
      location: { origin: "https://speaq.example" },
      addEventListener: (type: string, cb: (event: unknown) => void) => {
        listeners.set(type, cb);
      },
      skipWaiting: () => undefined,
      clients: { claim: () => undefined },
    },
    caches: {
      open: async () => fakeCache,
      match: async () => undefined,
      keys: async () => [],
      delete: async () => true,
    },
    fetch: async () => {
      throw new TypeError("Failed to fetch");
    },
    URL,
    Request,
    Response,
    Set,
    Promise,
    encodeURIComponent,
  };
  vm.createContext(sandbox);
  vm.runInContext(SW_SOURCE, sandbox);
  return { sandbox, listeners };
}

describe("public/sw.js", () => {
  it("returns a 503 Response (never undefined) on offline SWR cache miss", async () => {
    const { listeners } = loadSwSandbox();
    const fetchHandler = listeners.get("fetch");
    expect(fetchHandler).toBeDefined();

    let respondedWith: Promise<Response> | null = null;
    fetchHandler!({
      request: new Request("https://speaq.example/icons/missing.png", { method: "GET" }),
      respondWith: (p: Promise<Response>) => {
        respondedWith = p;
      },
    });

    expect(respondedWith).not.toBeNull();
    const res = await respondedWith!;
    expect(res).toBeInstanceOf(Response);
    expect(res.status).toBe(503);
  });

  it("includes default TTS voices for all 5 tracks and supports future dynamic dialectIds", () => {
    const { sandbox } = loadSwSandbox();
    const run = (expr: string) => vm.runInContext(expr, sandbox);

    expect(run("SHELL_CACHE")).toBe("speaq-shell-v5");
    expect(run("TTS_CACHE")).toBe("speaq-tts-v1");
    expect(run("PRECACHE_URLS")).toContain("/icons/apple-touch-icon-180.png");
    expect(run("PRECACHE_URLS")).toContain("/icons/maskable-512.png");
    expect(run("buildTtsCacheUrl({ dialectId: 'shami', textArabic: 'مرحبا' })")).toContain("shami%7CKore%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'algerian', textArabic: 'سلام' })")).toContain("algerian%7CPuck%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'german', textArabic: 'Hallo' })")).toContain("german%7CCharon%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'bulgarian', textArabic: 'Здрасти' })")).toContain("bulgarian%7CAoede%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'lithuanian', textArabic: 'Labas' })")).toContain("lithuanian%7CLeda%7C");
    // Dynamic future tracks inherit offline TTS caching without modifying sw.js allowlist.
    expect(run("buildTtsCacheUrl({ dialectId: 'french_paris', textArabic: 'Bonjour' })")).toContain("french_paris%7Cdefault%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'french_paris', voiceName: 'Zephyr', textArabic: 'Bonjour' })")).toContain("french_paris%7CZephyr%7C");
    // Reject malformed dialectIds.
    expect(run("buildTtsCacheUrl({ dialectId: '', textArabic: 'Hi' })")).toBeNull();
    expect(run("buildTtsCacheUrl({ dialectId: 'x', textArabic: 'Hi' })")).toBeNull();
    expect(run("buildTtsCacheUrl({ dialectId: '../etc', textArabic: 'Hi' })")).toBeNull();
    expect(run("buildTtsCacheUrl({ dialectId: 'Bad ID', textArabic: 'Hi' })")).toBeNull();
  });

  it("returns graceful 503 JSON on offline /api/ai/tts instead of rejecting", async () => {
    const { listeners } = loadSwSandbox();
    const fetchHandler = listeners.get("fetch");
    expect(fetchHandler).toBeDefined();

    let respondedWith: Promise<Response> | null = null;
    fetchHandler!({
      request: new Request("https://speaq.example/api/ai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId: "shami", textArabic: "مرحبا" }),
      }),
      respondWith: (p: Promise<Response>) => {
        respondedWith = p;
      },
    });

    expect(respondedWith).not.toBeNull();
    const res = await respondedWith!;
    expect(res.status).toBe(503);
    expect(res.headers.get("content-type")).toContain("application/json");
    const json = (await res.json()) as { error?: string };
    expect(json.error).toBe("Offline");
  });

  it("does not cache opaque responses in staleWhileRevalidate", async () => {
    const putUrls: string[] = [];
    const listeners = new Map<string, (event: unknown) => void>();
    const fakeCache = {
      match: async () => undefined,
      put: async (req: Request) => {
        putUrls.push(req.url);
      },
      keys: async () => [],
      delete: async () => true,
      addAll: async () => undefined,
    };
    const sandbox = {
      self: {
        location: { origin: "https://speaq.example" },
        addEventListener: (type: string, cb: (event: unknown) => void) => {
          listeners.set(type, cb);
        },
        skipWaiting: () => undefined,
        clients: { claim: () => undefined },
      },
      caches: {
        open: async () => fakeCache,
        match: async () => undefined,
        keys: async () => [],
        delete: async () => true,
      },
      fetch: async () => ({ ok: false, type: "opaque", status: 0, clone: () => ({}) }),
      URL,
      Request,
      Response,
      Set,
      Promise,
      encodeURIComponent,
    };
    vm.createContext(sandbox);
    vm.runInContext(SW_SOURCE, sandbox);

    let respondedWith: Promise<Response> | null = null;
    listeners.get("fetch")!({
      request: new Request("https://fonts.gstatic.com/s/test.woff2", { method: "GET" }),
      respondWith: (p: Promise<Response>) => {
        respondedWith = p;
      },
    });
    await respondedWith!;
    expect(putUrls).toEqual([]);
  });
});
