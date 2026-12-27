import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canUseWebSpeech,
  pickArabicSpeechVoice,
  speakWithWebSpeech,
  stopWebSpeech,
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
  const speak = vi.fn<(utterance: FakeUtterance) => void>();
  const cancel = vi.fn();
  const getVoices = vi.fn(() => voices as SpeechSynthesisVoice[]);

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
    speechSynthesis: { speak, cancel, getVoices },
    SpeechSynthesisUtterance: FakeSpeechSynthesisUtterance,
  });
  vi.stubGlobal("SpeechSynthesisUtterance", FakeSpeechSynthesisUtterance);

  return { speak, cancel, getVoices };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Web Speech preview helpers", () => {
  it("reports unavailable when speechSynthesis is absent and degrades cleanly", () => {
    expect(canUseWebSpeech()).toBe(false);
    expect(pickArabicSpeechVoice("algerian")).toBeNull();
    expect(() => stopWebSpeech()).not.toThrow();

    const result = speakWithWebSpeech({ text: "وَاشْ رَاكْ؟", dialectId: "algerian" });
    expect(result).toEqual({ started: false, voiceLang: null });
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

    installFakeSpeech([
      { lang: "ar-EG", name: "Egyptian" },
      { lang: "ar-MA", name: "Moroccan" },
      { lang: "ar-SY", name: "Syrian" },
    ]);
    expect(pickArabicSpeechVoice("algerian")?.lang).toBe("ar-MA");
    expect(pickArabicSpeechVoice("shami")?.lang).toBe("ar-SY");
  });

  it("speaks with ar-DZ / ar-LB fallback tags and makes zero network requests", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { speak, cancel } = installFakeSpeech([]);

    const onStart = vi.fn();
    const onEnd = vi.fn();
    const algerian = speakWithWebSpeech({
      text: "وَاشْ رَاكْ اليُوم؟ كُلْشِي لَابَاسْ؟",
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
      text: "كِيفَكْ اليَوْم؟ كِلّو تَمَام؟",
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
    });

    stopWebSpeech();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
