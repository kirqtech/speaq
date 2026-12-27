import type { DialectId } from "@/db/schema";

const DIALECT_LANG_PRIORITY: Record<DialectId, readonly string[]> = {
  algerian: ["ar-dz", "ar-tn", "ar-ma", "ar"],
  shami: ["ar-lb", "ar-sy", "ar-jo", "ar-ps", "ar"],
};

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

export function pickArabicSpeechVoice(dialectId: DialectId): SpeechSynthesisVoice | null {
  if (!canUseWebSpeech()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const priorities = DIALECT_LANG_PRIORITY[dialectId];
  for (const target of priorities) {
    const exact = voices.find((v) => v.lang.toLowerCase() === target);
    if (exact) return exact;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith("ar")) ?? null;
}

export interface WebSpeechPlayOptions {
  text: string;
  dialectId: DialectId;
  slow?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Plays Arabic text using the browser's built-in Web Speech API with dialect-aware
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
    const fallbackLang = options.dialectId === "algerian" ? "ar-DZ" : "ar-LB";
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
