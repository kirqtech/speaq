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

export const MAX_CLIENT_AUDIO_CACHE_SIZE = 60;

// Bounded LRU in-memory blob URL cache + single active audio player / fetch controller
const clientAudioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activeAbortController: AbortController | null = null;
let activeStopCallback: (() => void) | null = null;
let activePlayId = 0;

// Single-owner hotkey registry so multiple mounted SpeakButtons sharing a hotkey
// never fire simultaneously (most recently registered handler wins).
let nextHotkeyEntryId = 1;
const hotkeyStacks = new Map<string, Array<{ id: number; trigger: () => void }>>();
let hotkeyListenerAttached = false;

export function buildClientAudioCacheKey(
  dialectId: TrackId,
  text: string,
  voiceName?: string,
): string {
  const normalizedVoice = voiceName?.trim() || "default";
  return `${dialectId}|${normalizedVoice}|${text.trim()}`;
}

export function getCachedAudioUrl(key: string): string | undefined {
  const existing = clientAudioCache.get(key);
  if (!existing) return undefined;
  // Promote to MRU.
  clientAudioCache.delete(key);
  clientAudioCache.set(key, existing);
  return existing;
}

export function setCachedAudioUrl(
  key: string,
  url: string,
  maxSize = MAX_CLIENT_AUDIO_CACHE_SIZE,
): void {
  const prev = clientAudioCache.get(key);
  if (prev && prev !== url) {
    clientAudioCache.delete(key);
    try {
      URL.revokeObjectURL(prev);
    } catch {
      // Ignore revoke errors in edge environments.
    }
  } else if (prev === url) {
    clientAudioCache.delete(key);
  }
  clientAudioCache.set(key, url);

  while (clientAudioCache.size > Math.max(1, maxSize)) {
    const oldestKey = clientAudioCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = clientAudioCache.get(oldestKey);
    clientAudioCache.delete(oldestKey);
    if (oldestUrl) {
      try {
        URL.revokeObjectURL(oldestUrl);
      } catch {
        // Ignore revoke errors in edge environments.
      }
    }
  }
}

export function clearClientAudioCache(): void {
  for (const url of clientAudioCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore revoke errors in edge environments.
    }
  }
  clientAudioCache.clear();
}

export function normalizeSpeakHotkey(hotkey: string): string {
  const normalized = hotkey.trim().toLowerCase();
  const needsAlt = normalized.includes("alt+");
  const key = normalized.replace("alt+", "");
  return needsAlt ? `alt+${key}` : key;
}

function handleGlobalSpeakHotkey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey) return;
  const key = e.key.toLowerCase();
  const normalized = e.altKey ? `alt+${key}` : key;
  const stack = hotkeyStacks.get(normalized);
  if (!stack || stack.length === 0) return;

  if (!e.altKey) {
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  }

  const owner = stack[stack.length - 1];
  if (!owner) return;
  e.preventDefault();
  owner.trigger();
}

export function registerSpeakHotkey(hotkey: string, trigger: () => void): () => void {
  const normalized = normalizeSpeakHotkey(hotkey);
  const id = nextHotkeyEntryId++;
  let stack = hotkeyStacks.get(normalized);
  if (!stack) {
    stack = [];
    hotkeyStacks.set(normalized, stack);
  }
  stack.push({ id, trigger });

  if (typeof window !== "undefined" && !hotkeyListenerAttached) {
    hotkeyListenerAttached = true;
    window.addEventListener("keydown", handleGlobalSpeakHotkey);
  }

  return () => {
    const current = hotkeyStacks.get(normalized);
    if (!current) return;
    const idx = current.findIndex((entry) => entry.id === id);
    if (idx !== -1) current.splice(idx, 1);
    if (current.length === 0) {
      hotkeyStacks.delete(normalized);
    }
    if (
      hotkeyStacks.size === 0 &&
      typeof window !== "undefined" &&
      hotkeyListenerAttached
    ) {
      hotkeyListenerAttached = false;
      window.removeEventListener("keydown", handleGlobalSpeakHotkey);
    }
  };
}

function stopCurrentAudio() {
  activePlayId += 1;
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  stopWebSpeech();
  if (activeStopCallback) {
    const cb = activeStopCallback;
    activeStopCallback = null;
    cb();
  }
}

export interface SpeakButtonProps {
  text: string;
  dialectId: TrackId;
  voiceName?: string;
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
  voiceName,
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
  const mountedRef = useRef(true);
  const playCallbackRef = useRef<() => Promise<void>>(async () => {});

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
        if (mountedRef.current) setStatus("idle");
      }, delayMs);
    },
    [clearResetTimer],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResetTimer();
      // Abort/stop if this button owns the active playback.
      if (activeStopCallback === stopSelfRef.current) {
        stopCurrentAudio();
      }
    };
  }, [clearResetTimer]);

  const stopSelfRef = useRef<() => void>(() => {
    if (mountedRef.current) setStatus("idle");
  });

  const playFallback = useCallback(
    (clean: string, reason: TtsFallbackReason, serverError?: string): boolean => {
      if (!mountedRef.current) return false;
      const notice = notifyTtsFallbackOnce(reason);
      const { started, reason: wsReason } = speakWithWebSpeech({
        text: clean,
        dialectId,
        slow,
        onStart: () => {
          if (!mountedRef.current) {
            stopWebSpeech();
            return;
          }
          activeStopCallback = stopSelfRef.current;
          setErrorMsg(notice);
          setStatus("playing");
        },
        onEnd: () => {
          if (activeStopCallback === stopSelfRef.current) {
            activeStopCallback = null;
          }
          if (mountedRef.current) setStatus("idle");
        },
        onError: () => {
          if (activeStopCallback === stopSelfRef.current) {
            activeStopCallback = null;
          }
          if (mountedRef.current) {
            setErrorMsg(serverError ?? "Audio unavailable");
            setStatus("error");
            scheduleIdle(2600);
          }
        },
      });
      if (!started && mountedRef.current) {
        const honestMsg =
          serverError ??
          (wsReason === "no-voice"
            ? "No device voice installed for this language."
            : notice);
        setErrorMsg(honestMsg);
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

    const myPlayId = activePlayId;
    const cacheKey = buildClientAudioCacheKey(dialectId, clean, voiceName);
    let url = getCachedAudioUrl(cacheKey);

    // Create the audio element synchronously inside the user gesture so iOS Safari
    // keeps the element eligible for playback after an async fetch.
    const audio = new Audio();
    audio.setAttribute("playsinline", "");
    audio.playbackRate = slow ? 0.78 : 1.0;
    audio.preservesPitch = true;
    activeAudio = audio;
    activeStopCallback = stopSelfRef.current;

    const isStale = () => !mountedRef.current || activePlayId !== myPlayId;

    try {
      if (!url) {
        setStatus("loading");
        const controller = new AbortController();
        activeAbortController = controller;
        const body: { textArabic: string; dialectId: TrackId; voiceName?: string } = {
          textArabic: clean,
          dialectId,
        };
        if (voiceName?.trim()) body.voiceName = voiceName.trim();

        const res = await aiFetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (activeAbortController === controller) {
          activeAbortController = null;
        }
        if (isStale()) return;

        if (!res.ok) {
          if (activeAudio === audio) {
            activeAudio = null;
            activeStopCallback = null;
          }
          const errData = (await res.json().catch(() => ({}))) as {
            error?: string;
            quotaBlocked?: boolean;
          };
          const reason = classifyTtsFailure(res.status, errData.quotaBlocked);
          playFallback(clean, reason, errData.error);
          return;
        }
        const blob = await res.blob();
        if (isStale()) return;

        url = URL.createObjectURL(blob);
        setCachedAudioUrl(cacheKey, url);
      }

      if (isStale()) return;

      audio.src = url;
      setStatus("playing");

      audio.onended = () => {
        if (activeAudio === audio) {
          activeAudio = null;
          activeStopCallback = null;
        }
        if (mountedRef.current && activePlayId === myPlayId) {
          setStatus("idle");
        }
      };
      audio.onerror = () => {
        if (activeAudio === audio) {
          activeAudio = null;
          activeStopCallback = null;
        }
        if (!isStale()) {
          playFallback(clean, "error");
        }
      };

      await audio.play();
    } catch (err) {
      if (isStale()) return;
      if (err && typeof err === "object" && "name" in err && (err as { name?: string }).name === "AbortError") {
        return;
      }
      if (activeAudio === audio) {
        activeAudio = null;
        activeStopCallback = null;
      }
      playFallback(clean, "error");
    }
  }, [text, dialectId, voiceName, slow, status, clearResetTimer, playFallback]);

  useEffect(() => {
    playCallbackRef.current = play;
  }, [play]);

  useEffect(() => {
    if (!hotkey) return;
    return registerSpeakHotkey(hotkey, () => {
      void playCallbackRef.current();
    });
  }, [hotkey]);

  const Icon =
    status === "loading"
      ? Loader2
      : status === "error"
        ? VolumeX
        : slow
          ? Snail
          : Volume2;

  const baseActionLabel = label?.trim()
    ? label.trim()
    : slow
      ? "Play slowly (0.78x)"
      : "Listen";

  const titleText =
    errorMsg ??
    (status === "playing"
      ? "Stop audio"
      : hotkey
        ? `${baseActionLabel} (${hotkey.toUpperCase()})`
        : baseActionLabel);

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
            className="pointer-events-none absolute inset-0 rounded-full border border-[var(--voice)] opacity-45 motion-safe:animate-ping"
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
      className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-medium transition-all duration-150 active:scale-[0.98] sm:min-h-[40px] sm:px-3.5 sm:text-[11.5px] ${stateClasses} ${className}`}
    >
      <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <Icon className={`h-4 w-4 ${status === "loading" ? "animate-spin" : ""}`} />
        {status === "playing" && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--voice)] motion-safe:animate-pulse"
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
