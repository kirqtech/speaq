"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Snail, Volume2, VolumeX } from "lucide-react";
import type { TrackId } from "@/lib/languages/types";
import { aiFetch } from "@/lib/ai/client";
import {
  classifyTtsFailure,
  notifyTtsFallbackOnce,
  speakWithWebSpeech,
  stopWebSpeech,
  type TtsFallbackReason,
} from "@/lib/audio/web-speech";

// Global in-memory blob URL cache + single active audio player so voices never overlap
const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeStopCallback: (() => void) | null = null;

function stopCurrentAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  stopWebSpeech();
  if (activeStopCallback) {
    activeStopCallback();
    activeStopCallback = null;
  }
}

export interface SpeakButtonProps {
  text: string;
  dialectId: TrackId;
  slow?: boolean;
  variant?: "pill" | "icon";
  label?: string;
  hotkey?: string;
  className?: string;
  stopPropagation?: boolean;
}

export function SpeakButton({
  text,
  dialectId,
  slow = false,
  variant = "pill",
  label,
  hotkey,
  className = "",
  stopPropagation = false,
}: SpeakButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const scheduleIdle = useCallback(
    (delayMs: number) => {
      clearResetTimer();
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        setStatus("idle");
      }, delayMs);
    },
    [clearResetTimer],
  );

  useEffect(() => {
    return () => clearResetTimer();
  }, [clearResetTimer]);

  const playFallback = useCallback(
    (clean: string, reason: TtsFallbackReason, serverError?: string): boolean => {
      const notice = notifyTtsFallbackOnce(reason);
      const { started } = speakWithWebSpeech({
        text: clean,
        dialectId,
        slow,
        onStart: () => {
          activeStopCallback = () => setStatus("idle");
          setErrorMsg(notice);
          setStatus("playing");
        },
        onEnd: () => {
          activeStopCallback = null;
          setStatus("idle");
        },
        onError: () => {
          activeStopCallback = null;
          setErrorMsg(serverError ?? "Audio unavailable");
          setStatus("error");
          scheduleIdle(2600);
        },
      });
      if (!started) {
        setErrorMsg(serverError ?? notice);
        setStatus("error");
        scheduleIdle(2600);
      }
      return started;
    },
    [dialectId, slow, scheduleIdle],
  );

  const play = useCallback(async () => {
    const clean = text.trim();
    if (!clean) return;

    if (status === "playing") {
      stopCurrentAudio();
      return;
    }

    stopCurrentAudio();
    clearResetTimer();
    setErrorMsg(null);

    const cacheKey = `${dialectId}|${clean}`;
    let url = clientAudioCache.get(cacheKey);

    try {
      if (!url) {
        setStatus("loading");
        const res = await aiFetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ textArabic: clean, dialectId }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as {
            error?: string;
            quotaBlocked?: boolean;
          };
          const reason = classifyTtsFailure(res.status, errData.quotaBlocked);
          playFallback(clean, reason, errData.error);
          return;
        }
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        clientAudioCache.set(cacheKey, url);
      }

      const audio = new Audio(url);
      audio.playbackRate = slow ? 0.78 : 1.0;
      audio.preservesPitch = true;

      activeAudio = audio;
      activeStopCallback = () => setStatus("idle");
      setStatus("playing");

      audio.onended = () => {
        if (activeAudio === audio) {
          activeAudio = null;
          activeStopCallback = null;
        }
        setStatus("idle");
      };
      audio.onerror = () => {
        if (activeAudio === audio) {
          activeAudio = null;
          activeStopCallback = null;
        }
        playFallback(clean, "error");
      };

      await audio.play();
    } catch {
      playFallback(clean, "error");
    }
  }, [text, dialectId, slow, status, clearResetTimer, playFallback]);

  useEffect(() => {
    if (!hotkey) return;
    const normalized = hotkey.toLowerCase();
    const needsAlt = normalized.includes("alt+");
    const key = normalized.replace("alt+", "");

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      if (needsAlt && !e.altKey) return;
      if (!needsAlt && e.altKey) return;
      if (!needsAlt) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      }
      if (e.key.toLowerCase() === key) {
        e.preventDefault();
        void play();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, play]);

  const Icon =
    status === "loading"
      ? Loader2
      : status === "error"
        ? VolumeX
        : slow
          ? Snail
          : Volume2;

  const titleText =
    errorMsg ??
    (status === "playing"
      ? "Stop audio"
      : slow
        ? "Play slowly (0.78x)"
        : hotkey
          ? `Listen (${hotkey.toUpperCase()})`
          : "Listen");

  const stateClasses =
    status === "playing"
      ? "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)] shadow-[0_0_0_3px_var(--voice-soft)]"
      : status === "error"
        ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
        : status === "loading"
          ? "border-[var(--voice-line)] bg-[var(--panel-raised)] text-[var(--voice)]"
          : "border-[var(--border)] bg-[var(--panel)] text-[var(--text-soft)] hover:border-[var(--voice-line)] hover:bg-[var(--panel-raised)] hover:text-[var(--voice)]";

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={(e) => {
          if (stopPropagation) e.stopPropagation();
          void play();
        }}
        title={titleText}
        aria-label={titleText}
        aria-pressed={status === "playing"}
        data-state={status}
        className={`relative inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full border transition-all duration-150 active:scale-95 sm:h-10 sm:w-10 ${stateClasses} ${className}`}
      >
        {status === "playing" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-[var(--voice)] opacity-45 animate-ping"
          />
        )}
        <Icon className={`h-4 w-4 ${status === "loading" ? "animate-spin" : ""}`} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
        void play();
      }}
      title={titleText}
      aria-label={titleText}
      aria-pressed={status === "playing"}
      data-state={status}
      className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-full border px-4 py-2 font-mono text-[12px] font-medium transition-all duration-150 active:scale-[0.98] sm:min-h-[40px] sm:px-3.5 sm:text-[11.5px] ${stateClasses} ${className}`}
    >
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <Icon className={`h-4 w-4 ${status === "loading" ? "animate-spin" : ""}`} />
        {status === "playing" && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--voice)] animate-pulse"
          />
        )}
      </span>
      <span>{label ?? (slow ? "Slow" : "Listen")}</span>
      {hotkey && (
        <kbd className="hidden border-white/10 bg-white/5 text-[9.5px] text-[var(--muted)] sm:inline">
          {hotkey.replace("alt+", "Alt+").toUpperCase()}
        </kbd>
      )}
    </button>
  );
}
