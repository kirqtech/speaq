"use client";

import { aiFetch } from "@/lib/ai/client";
import { getTrackMeta } from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";
import {
  classifyTtsFailure,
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

export function getClientDefaultVoice(dialectId: TrackId): string {
  return getTrackMeta(dialectId).tts.geminiVoice;
}

export function buildClientAudioCacheKey(
  dialectId: TrackId,
  text: string,
  voiceName?: string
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
  maxSize = MAX_CLIENT_AUDIO_CACHE_SIZE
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

export function getActivePlayId(): number {
  return activePlayId;
}

export function isActivePlayOwner(onStop: () => void): boolean {
  return activeStopCallback === onStop;
}

export function claimWebSpeechSlot(onStop: () => void): number {
  activeStopCallback = onStop;
  return activePlayId;
}

export function releasePlaySlot(onStop: () => void): void {
  if (activeStopCallback === onStop) {
    activeStopCallback = null;
  }
}

/**
 * Stops any in-flight TTS fetch, active HTMLAudioElement playback, and Web Speech
 * utterance across the entire app, notifying the previous owner to reset its UI state.
 */
export function stopAllAppAudio(): void {
  activePlayId += 1;
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause/reset errors on detached audio elements.
    }
    activeAudio = null;
  }
  stopWebSpeech();
  if (activeStopCallback) {
    const cb = activeStopCallback;
    activeStopCallback = null;
    cb();
  }
}

export type PlayTtsResult =
  | { status: "playing"; playId: number }
  | { status: "stale"; playId: number }
  | {
      status: "fallback";
      playId: number;
      reason: TtsFallbackReason;
      serverError?: string;
      autoplayBlocked?: boolean;
    };

export interface PlayTtsOptions {
  text: string;
  dialectId: TrackId;
  voiceName?: string;
  slow?: boolean;
  onLoading?: () => void;
  onPlaying?: () => void;
  onEnded?: () => void;
  onStop: () => void;
  onAudioError?: () => void;
  isMounted?: () => boolean;
}

/**
 * Unified single-owner TTS playback coordinator:
 * - cancels previous audio & aborts previous fetch
 * - creates `new Audio()` synchronously inside the user gesture with `playsinline` (iOS Safari safe)
 * - shares a bounded 60-entry LRU Blob URL cache
 * - always passes explicit `voiceName` to `/api/ai/tts` so Service Worker keys stay deterministic
 */
export async function playTtsAudio(options: PlayTtsOptions): Promise<PlayTtsResult> {
  const clean = options.text.trim();
  if (!clean) {
    return { status: "stale", playId: activePlayId };
  }

  stopAllAppAudio();

  const myPlayId = activePlayId;
  const resolvedVoice = options.voiceName?.trim() || getClientDefaultVoice(options.dialectId);
  const cacheKey = buildClientAudioCacheKey(options.dialectId, clean, resolvedVoice);
  let url = getCachedAudioUrl(cacheKey);

  // Create the audio element synchronously inside the user gesture so iOS Safari
  // keeps the element eligible for playback after an async fetch.
  const audio = new Audio();
  audio.setAttribute("playsinline", "");
  audio.playbackRate = options.slow ? 0.78 : 1.0;
  audio.preservesPitch = true;
  activeAudio = audio;
  activeStopCallback = options.onStop;

  const isStale = () => (options.isMounted ? !options.isMounted() : false) || activePlayId !== myPlayId;

  const releaseIfCurrent = () => {
    if (activeAudio === audio) {
      activeAudio = null;
      if (activeStopCallback === options.onStop) {
        activeStopCallback = null;
      }
    }
  };

  try {
    if (!url) {
      options.onLoading?.();
      const controller = new AbortController();
      activeAbortController = controller;

      const res = await aiFetch("/api/ai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textArabic: clean,
          dialectId: options.dialectId,
          voiceName: resolvedVoice,
        }),
        signal: controller.signal,
      });

      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      if (isStale()) {
        return { status: "stale", playId: myPlayId };
      }

      if (!res.ok) {
        releaseIfCurrent();
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
          quotaBlocked?: boolean;
        };
        const reason = classifyTtsFailure(res.status, errData.quotaBlocked);
        return {
          status: "fallback",
          playId: myPlayId,
          reason,
          serverError: errData.error,
        };
      }

      const blob = await res.blob();
      if (isStale()) {
        return { status: "stale", playId: myPlayId };
      }

      url = URL.createObjectURL(blob);
      setCachedAudioUrl(cacheKey, url);
    }

    if (isStale()) {
      return { status: "stale", playId: myPlayId };
    }

    audio.src = url;
    audio.onended = () => {
      releaseIfCurrent();
      if (!isStale()) {
        options.onEnded?.();
      }
    };
    audio.onerror = () => {
      releaseIfCurrent();
      if (!isStale()) {
        options.onAudioError?.();
      }
    };

    await audio.play();
    if (isStale()) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore pause errors.
      }
      releaseIfCurrent();
      return { status: "stale", playId: myPlayId };
    }

    options.onPlaying?.();
    return { status: "playing", playId: myPlayId };
  } catch (err) {
    if (isStale()) {
      return { status: "stale", playId: myPlayId };
    }
    if (
      err &&
      typeof err === "object" &&
      "name" in err &&
      (err as { name?: string }).name === "AbortError"
    ) {
      return { status: "stale", playId: myPlayId };
    }
    releaseIfCurrent();
    const autoplayBlocked =
      typeof DOMException !== "undefined" &&
      err instanceof DOMException &&
      err.name === "NotAllowedError";
    return {
      status: "fallback",
      playId: myPlayId,
      reason: "error",
      autoplayBlocked,
    };
  }
}

export function resetAudioPlayerForTests(): void {
  stopAllAppAudio();
  clearClientAudioCache();
  activePlayId = 0;
}
