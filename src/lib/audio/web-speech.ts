import { getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";

export type TtsFallbackReason = "quota" | "unconfigured" | "error";

const announcedReasons = new Set<TtsFallbackReason>();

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

export function stopWebSpeech(): void {
  if (!canUseWebSpeech()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancellation edge errors.
  }
}

export function pickArabicSpeechVoice(dialectId: TrackId): SpeechSynthesisVoice | null {
  if (!canUseWebSpeech()) return null;
  const voices = window.speechSynthesis.getVoices();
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

/**
 * Plays spoken text using the browser's built-in Web Speech API with track-aware
 * voice selection. Returns true when playback was started successfully.
 */
export function speakWithWebSpeech(options: WebSpeechPlayOptions): {
  started: boolean;
  voiceLang: string | null;
} {
  const clean = options.text.trim();
  if (!clean || !canUseWebSpeech()) {
    return { started: false, voiceLang: null };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(clean);
    const voice = pickArabicSpeechVoice(options.dialectId);
    const fallbackLang = getTrackMeta(options.dialectId).tts.fallbackLang;
    utterance.lang = voice?.lang ?? fallbackLang;
    if (voice) utterance.voice = voice;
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
    return { started: false, voiceLang: null };
  }
}
