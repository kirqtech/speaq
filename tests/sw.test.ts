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

  it("includes default TTS voices for all 5 tracks and keeps TTS cache key intact", () => {
    const { sandbox } = loadSwSandbox();
    const run = (expr: string) => vm.runInContext(expr, sandbox);

    expect(run("SHELL_CACHE")).toBe("speaq-shell-v3");
    expect(run("TTS_CACHE")).toBe("speaq-tts-v1");
    expect(run("buildTtsCacheUrl({ dialectId: 'shami', textArabic: 'مرحبا' })")).toContain("shami%7CKore%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'algerian', textArabic: 'سلام' })")).toContain("algerian%7CPuck%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'german', textArabic: 'Hallo' })")).toContain("german%7CCharon%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'bulgarian', textArabic: 'Здрасти' })")).toContain("bulgarian%7CAoede%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'lithuanian', textArabic: 'Labas' })")).toContain("lithuanian%7CLeda%7C");
    expect(run("buildTtsCacheUrl({ dialectId: 'unknown', textArabic: 'Hi' })")).toBeNull();
  });
});
