import { getTrackMeta } from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";

export type TtsFallbackReason = "quota" | "unconfigured" | "error";

const announcedReasons = new Set<TtsFallbackReason>();
let voicesListenerAttached = false;
let cachedVoices: SpeechSynthesisVoice[] = [];

export interface TtsFallbackNoticeDetail {
  reason: TtsFallbackReason;
  message: string;
}

export const TTS_FALLBACK_EVENT = "speaq:tts-fallback";

export function ttsFallbackMessage(reason: TtsFallbackReason): string {
  switch (reason) {
    case "quota":
      return "Daily AI voice limit reached — using your device voice for uncached clips. Cached clips still play in HD.";
    case "unconfigured":
      return "Using device voice for now. Add your free Gemini key in Settings for native-sounding HD audio.";
    case "error":
      return "AI voice is temporarily unavailable — using your device voice instead.";
  }
}

export function classifyTtsFailure(status: number, quotaBlocked?: boolean): TtsFallbackReason {
  if (quotaBlocked || status === 429) return "quota";
  if (status === 403 || status === 503) return "unconfigured";
  return "error";
}

/**
 * Emits a toast-style notification once per session per fallback reason so
 * learners get clear feedback without spamming on every card tap.
 */
export function notifyTtsFallbackOnce(reason: TtsFallbackReason): string {
  const message = ttsFallbackMessage(reason);
  if (typeof window !== "undefined" && !announcedReasons.has(reason)) {
    announcedReasons.add(reason);
    window.dispatchEvent(
      new CustomEvent<TtsFallbackNoticeDetail>(TTS_FALLBACK_EVENT, {
        detail: { reason, message },
      }),
    );
  }
  return message;
}

export function canUseWebSpeech(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function readAvailableVoices(): SpeechSynthesisVoice[] {
  if (!canUseWebSpeech()) return [];
  const synth = window.speechSynthesis;
  if (!voicesListenerAttached && typeof synth.addEventListener === "function") {
    voicesListenerAttached = true;
    synth.addEventListener("voiceschanged", () => {
      try {
        cachedVoices = synth.getVoices();
      } catch {
        // Ignore browser voice enumeration edge errors.
      }
    });
  }
  try {
    const live = synth.getVoices();
    if (live.length > 0) {
      cachedVoices = live;
      return live;
    }
    return cachedVoices;
  } catch {
    return cachedVoices;
  }
}

/**
 * Ensures the browser's async voice list has had a chance to populate via `voiceschanged`.
 * Resolves immediately when voices are already available or after `timeoutMs`.
 */
export function waitForSpeechVoices(timeoutMs = 350): Promise<SpeechSynthesisVoice[]> {
  if (!canUseWebSpeech()) return Promise.resolve([]);
  const existing = readAvailableVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  const synth = window.speechSynthesis;
  if (typeof synth.addEventListener !== "function") {
    return Promise.resolve([]);
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", onChange);
      }
      resolve(readAvailableVoices());
    };
    const onChange = () => finish();
    const timer = window.setTimeout(finish, timeoutMs);
    synth.addEventListener("voiceschanged", onChange);
  });
}

export function resetWebSpeechStateForTests(): void {
  voicesListenerAttached = false;
  cachedVoices = [];
  announcedReasons.clear();
}

export function stopWebSpeech(): void {
  if (!canUseWebSpeech()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancellation edge errors.
  }
}

export function pickArabicSpeechVoice(dialectId: TrackId): SpeechSynthesisVoice | null {
  const voices = readAvailableVoices();
  if (!voices.length) return null;

  const priorities = getTrackMeta(dialectId).tts.bcp47Priority;
  for (const target of priorities) {
    const exact = voices.find((v) => v.lang.toLowerCase() === target);
    if (exact) return exact;
  }
  const baseLang = getTrackMeta(dialectId).tts.fallbackLang.split("-")[0]!.toLowerCase();
  return voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ?? null;
}

export interface WebSpeechPlayOptions {
  text: string;
  dialectId: TrackId;
  slow?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export type WebSpeechPlayFailureReason = "unavailable" | "empty" | "no-voice" | "error";

export interface WebSpeechPlayResult {
  started: boolean;
  voiceLang: string | null;
  reason?: WebSpeechPlayFailureReason;
}

/**
 * Plays spoken text using the browser's built-in Web Speech API with track-aware
 * voice selection. Only returns `{ started: true }` when a matching voice for the
 * target language is actually installed; never fakes playback when `voice === null`.
 */
export function speakWithWebSpeech(options: WebSpeechPlayOptions): WebSpeechPlayResult {
  const clean = options.text.trim();
  if (!clean) {
    return { started: false, voiceLang: null, reason: "empty" };
  }
  if (!canUseWebSpeech()) {
    return { started: false, voiceLang: null, reason: "unavailable" };
  }

  const voice = pickArabicSpeechVoice(options.dialectId);
  if (!voice) {
    return { started: false, voiceLang: null, reason: "no-voice" };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = options.slow ? 0.72 : 0.94;

    utterance.onend = () => {
      options.onEnd?.();
    };
    utterance.onerror = () => {
      options.onError?.();
    };

    options.onStart?.();
    window.speechSynthesis.speak(utterance);
    return { started: true, voiceLang: utterance.lang };
  } catch {
    return { started: false, voiceLang: null, reason: "error" };
  }
}
