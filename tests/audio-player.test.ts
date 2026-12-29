import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_CLIENT_AUDIO_CACHE_SIZE,
  buildClientAudioCacheKey,
  clearClientAudioCache,
  getCachedAudioUrl,
  playTtsAudio,
  resetAudioPlayerForTests,
  setCachedAudioUrl,
  stopAllAppAudio,
} from "../src/lib/audio/player";

const mockStopWebSpeech = vi.fn();

vi.mock("../src/lib/audio/web-speech", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/lib/audio/web-speech")>();
  return {
    ...actual,
    stopWebSpeech: () => mockStopWebSpeech(),
  };
});

class FakeAudio {
  src = "";
  playbackRate = 1;
  preservesPitch = true;
  currentTime = 0;
  attrs = new Map<string, string>();
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  paused = true;
  playCount = 0;
  pauseCount = 0;

  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }
  play = vi.fn(async () => {
    this.paused = false;
    this.playCount += 1;
  });
  pause = vi.fn(() => {
    this.paused = true;
    this.pauseCount += 1;
  });
}

afterEach(() => {
  resetAudioPlayerForTests();
  mockStopWebSpeech.mockClear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("unified audio player (src/lib/audio/player.ts)", () => {
  it("enforces bounded 60-entry LRU cache size and revokes evicted Blob URLs", () => {
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    expect(MAX_CLIENT_AUDIO_CACHE_SIZE).toBe(60);

    for (let i = 1; i <= 60; i += 1) {
      setCachedAudioUrl(`k${i}`, `blob:${i}`);
    }
    // Promote k1 so k2 is now LRU.
    expect(getCachedAudioUrl("k1")).toBe("blob:1");

    setCachedAudioUrl("k61", "blob:61");
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith("blob:2");
    expect(getCachedAudioUrl("k2")).toBeUndefined();
    expect(getCachedAudioUrl("k1")).toBe("blob:1");
    expect(getCachedAudioUrl("k61")).toBe("blob:61");

    clearClientAudioCache();
    expect(revokeSpy).toHaveBeenCalledTimes(61);
  });

  it("creates Audio synchronously with playsinline, sends explicit voiceName, and aborts previous fetch", async () => {
    const createdAudios: FakeAudio[] = [];
    vi.stubGlobal(
      "Audio",
      class extends FakeAudio {
        constructor() {
          super();
          createdAudios.push(this);
        }
      }
    );

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:clip-1");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const fetchSignals: AbortSignal[] = [];
    const fetchBodies: Array<{ dialectId: string; voiceName?: string; textArabic: string }> = [];
    let resolveFirstFetch!: (res: Response) => void;

    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) fetchSignals.push(init.signal);
        if (typeof init?.body === "string") {
          fetchBodies.push(JSON.parse(init.body));
        }
        if (fetchBodies.length === 1) {
          return new Promise<Response>((resolve) => {
            resolveFirstFetch = resolve;
          });
        }
        return Promise.resolve(
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { "Content-Type": "audio/wav" },
          })
        );
      })
    );

    const onStopFirst = vi.fn();
    const onStopSecond = vi.fn();
    const p1 = playTtsAudio({
      text: "سلام",
      dialectId: "algerian",
      onStop: onStopFirst,
    });

    // Audio element MUST be created synchronously before fetch resolves (iOS gesture preservation).
    expect(createdAudios).toHaveLength(1);
    expect(createdAudios[0]?.attrs.get("playsinline")).toBe("");
    expect(fetchBodies[0]).toEqual({
      textArabic: "سلام",
      dialectId: "algerian",
      voiceName: "Puck",
    });

    // Starting a second playback cancels the first fetch & notifies first owner.
    const p2 = playTtsAudio({
      text: "مرحبا",
      dialectId: "shami",
      onStop: onStopSecond,
    });

    expect(fetchSignals[0]?.aborted).toBe(true);
    expect(onStopFirst).toHaveBeenCalledTimes(1);
    expect(fetchBodies[1]).toEqual({
      textArabic: "مرحبا",
      dialectId: "shami",
      voiceName: "Kore",
    });

    resolveFirstFetch(
      new Response(new Uint8Array([9, 9]), {
        status: 200,
        headers: { "Content-Type": "audio/wav" },
      })
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.status).toBe("stale");
    expect(r2.status).toBe("playing");
    expect(createdAudios[1]?.src).toBe("blob:clip-1");
    expect(getCachedAudioUrl(buildClientAudioCacheKey("shami", "مرحبا", "Kore"))).toBe("blob:clip-1");

    // stopAllAppAudio pauses active element, cancels Web Speech, and notifies owner.
    stopAllAppAudio();
    expect(createdAudios[1]?.pauseCount).toBeGreaterThanOrEqual(1);
    expect(mockStopWebSpeech).toHaveBeenCalled();
    expect(onStopSecond).toHaveBeenCalledTimes(1);
  });
});
