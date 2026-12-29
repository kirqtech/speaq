import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildClientAudioCacheKey,
  clearClientAudioCache,
  getCachedAudioUrl,
  registerSpeakHotkey,
  setCachedAudioUrl,
} from "../src/components/SpeakButton";

afterEach(() => {
  clearClientAudioCache();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SpeakButton cache key, LRU blob cache, and hotkey ownership", () => {
  it("includes dialect, voiceName, and trimmed text in the client audio cache key", () => {
    const defaultKey = buildClientAudioCacheKey("shami", "  كِيفَك؟  ");
    const koreKey = buildClientAudioCacheKey("shami", "كِيفَك؟", "Kore");
    const puckKey = buildClientAudioCacheKey("shami", "كِيفَك؟", "Puck");
    const darjaKey = buildClientAudioCacheKey("algerian", "كِيفَك؟", "Kore");

    expect(defaultKey).not.toBe(koreKey);
    expect(koreKey).not.toBe(puckKey);
    expect(koreKey).not.toBe(darjaKey);
    expect(buildClientAudioCacheKey("shami", " كِيفَك؟ ", "Kore")).toBe(koreKey);
  });

  it("evicts least-recently-used blob URLs and calls URL.revokeObjectURL", () => {
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    setCachedAudioUrl("k1", "blob:1", 2);
    setCachedAudioUrl("k2", "blob:2", 2);
    // Touch k1 so k2 becomes oldest.
    expect(getCachedAudioUrl("k1")).toBe("blob:1");

    setCachedAudioUrl("k3", "blob:3", 2);
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith("blob:2");
    expect(getCachedAudioUrl("k2")).toBeUndefined();
    expect(getCachedAudioUrl("k1")).toBe("blob:1");
    expect(getCachedAudioUrl("k3")).toBe("blob:3");

    // Replacing a key revokes its previous blob URL.
    setCachedAudioUrl("k1", "blob:1-new", 2);
    expect(revokeSpy).toHaveBeenCalledWith("blob:1");
    expect(getCachedAudioUrl("k1")).toBe("blob:1-new");

    clearClientAudioCache();
    expect(revokeSpy).toHaveBeenCalledWith("blob:1-new");
    expect(revokeSpy).toHaveBeenCalledWith("blob:3");
  });

  it("dispatches shared hotkeys only to the most recently registered SpeakButton", () => {
    const listeners = new Map<string, (e: KeyboardEvent) => void>();
    const addEventListener = vi.fn((type: string, cb: (e: KeyboardEvent) => void) => {
      listeners.set(type, cb);
    });
    const removeEventListener = vi.fn((type: string) => {
      listeners.delete(type);
    });
    vi.stubGlobal("window", { addEventListener, removeEventListener });
    vi.stubGlobal("document", { activeElement: null });

    const first = vi.fn();
    const second = vi.fn();
    const unregisterFirst = registerSpeakHotkey("alt+s", first);
    const unregisterSecond = registerSpeakHotkey("Alt+S", second);

    const preventDefault = vi.fn();
    listeners.get("keydown")?.({
      key: "s",
      altKey: true,
      metaKey: false,
      ctrlKey: false,
      preventDefault,
    } as unknown as KeyboardEvent);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();

    // Unregistering the top button restores ownership to the previous one.
    unregisterSecond();
    listeners.get("keydown")?.({
      key: "S",
      altKey: true,
      metaKey: false,
      ctrlKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent);
    expect(first).toHaveBeenCalledTimes(1);

    unregisterFirst();
    expect(removeEventListener).toHaveBeenCalledWith("keydown", expect.any(Function));
  });
});
