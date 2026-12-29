import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canUseWebSpeech,
  pickArabicSpeechVoice,
  resetWebSpeechStateForTests,
  speakWithWebSpeech,
  stopWebSpeech,
  waitForSpeechVoices,
} from "../src/lib/audio/web-speech";

interface FakeUtterance {
  text: string;
  lang: string;
  voice: SpeechSynthesisVoice | null;
  rate: number;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

function installFakeSpeech(voices: Array<{ lang: string; name: string }> = []) {
  let currentVoices = voices as SpeechSynthesisVoice[];
  const speak = vi.fn<(utterance: FakeUtterance) => void>();
  const cancel = vi.fn();
  const getVoices = vi.fn(() => currentVoices);
  const listeners = new Map<string, Set<() => void>>();

  const addEventListener = vi.fn((type: string, cb: () => void) => {
    let set = listeners.get(type);
    if (!set) {
      set = new Set();
      listeners.set(type, set);
    }
    set.add(cb);
  });
  const removeEventListener = vi.fn((type: string, cb: () => void) => {
    listeners.get(type)?.delete(cb);
  });
  const emitVoicesChanged = (nextVoices: Array<{ lang: string; name: string }>) => {
    currentVoices = nextVoices as SpeechSynthesisVoice[];
    for (const cb of listeners.get("voiceschanged") ?? []) cb();
  };

  class FakeSpeechSynthesisUtterance implements FakeUtterance {
    text: string;
    lang = "";
    voice: SpeechSynthesisVoice | null = null;
    rate = 1;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(text: string) {
      this.text = text;
    }
  }

  vi.stubGlobal("window", {
    speechSynthesis: { speak, cancel, getVoices, addEventListener, removeEventListener },
    SpeechSynthesisUtterance: FakeSpeechSynthesisUtterance,
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
  vi.stubGlobal("SpeechSynthesisUtterance", FakeSpeechSynthesisUtterance);

  return { speak, cancel, getVoices, addEventListener, emitVoicesChanged };
}

afterEach(() => {
  resetWebSpeechStateForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Web Speech preview helpers", () => {
  it("reports unavailable when speechSynthesis is absent and degrades cleanly", () => {
    expect(canUseWebSpeech()).toBe(false);
    expect(pickArabicSpeechVoice("algerian")).toBeNull();
    expect(() => stopWebSpeech()).not.toThrow();

    const result = speakWithWebSpeech({ text: "وَاشْ رَاكْ؟", dialectId: "algerian" });
    expect(result).toEqual({ started: false, voiceLang: null, reason: "unavailable" });
  });

  it("selects dialect-matching Arabic voices in priority order", () => {
    installFakeSpeech([
      { lang: "ar-SA", name: "Saudi" },
      { lang: "ar-LB", name: "Lebanese" },
      { lang: "ar-TN", name: "Tunisian" },
      { lang: "ar-DZ", name: "Algerian" },
    ]);

    expect(canUseWebSpeech()).toBe(true);
    expect(pickArabicSpeechVoice("algerian")?.lang).toBe("ar-DZ");
    expect(pickArabicSpeechVoice("shami")?.lang).toBe("ar-LB");

    resetWebSpeechStateForTests();
    installFakeSpeech([
      { lang: "ar-EG", name: "Egyptian" },
      { lang: "ar-MA", name: "Moroccan" },
      { lang: "ar-SY", name: "Syrian" },
    ]);
    expect(pickArabicSpeechVoice("algerian")?.lang).toBe("ar-MA");
    expect(pickArabicSpeechVoice("shami")?.lang).toBe("ar-SY");
  });

  it("honestly reports no-voice when browser lacks a matching ar/bg/lt voice", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { speak } = installFakeSpeech([{ lang: "en-US", name: "English" }]);

    const onStart = vi.fn();
    for (const [track, sample] of [
      ["algerian", "وَاشْ رَاكْ؟"],
      ["shami", "كِيفَكْ؟"],
      ["bulgarian", "Здравей"],
      ["lithuanian", "Labas"],
    ] as const) {
      const res = speakWithWebSpeech({ text: sample, dialectId: track, onStart });
      expect(res).toEqual({ started: false, voiceLang: null, reason: "no-voice" });
    }
    expect(onStart).not.toHaveBeenCalled();
    expect(speak).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("speaks when a matching voice is installed and wires onStart/onEnd/onError", () => {
    const { speak, cancel } = installFakeSpeech([
      { lang: "ar-DZ", name: "Algerian" },
      { lang: "ar-LB", name: "Lebanese" },
    ]);

    const onStart = vi.fn();
    const onEnd = vi.fn();
    const algerian = speakWithWebSpeech({
      text: "وَاشْ رَاكْ اليُوم؟",
      dialectId: "algerian",
      onStart,
      onEnd,
    });
    expect(algerian).toEqual({ started: true, voiceLang: "ar-DZ" });
    expect(onStart).toHaveBeenCalledTimes(1);
    const dzUtterance = speak.mock.calls[0]?.[0];
    expect(dzUtterance?.lang).toBe("ar-DZ");
    dzUtterance?.onend?.();
    expect(onEnd).toHaveBeenCalledTimes(1);

    const onError = vi.fn();
    const shami = speakWithWebSpeech({
      text: "كِيفَكْ اليَوْم؟",
      dialectId: "shami",
      onError,
    });
    expect(shami).toEqual({ started: true, voiceLang: "ar-LB" });
    const lbUtterance = speak.mock.calls[1]?.[0];
    expect(lbUtterance?.lang).toBe("ar-LB");
    lbUtterance?.onerror?.();
    expect(onError).toHaveBeenCalledTimes(1);

    expect(speakWithWebSpeech({ text: "   ", dialectId: "shami" })).toEqual({
      started: false,
      voiceLang: null,
      reason: "empty",
    });

    stopWebSpeech();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("waits for voiceschanged and picks up async-loaded voices", async () => {
    const { emitVoicesChanged } = installFakeSpeech([]);
    const promise = waitForSpeechVoices(500);
    setTimeout(() => {
      emitVoicesChanged([{ lang: "de-DE", name: "Anna" }]);
    }, 10);

    const voices = await promise;
    expect(voices).toHaveLength(1);
    expect(pickArabicSpeechVoice("german")?.lang).toBe("de-DE");
  });
});
