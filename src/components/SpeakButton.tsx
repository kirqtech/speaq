"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Snail, Volume2, VolumeX } from "lucide-react";
import type { DialectId } from "@/db/schema";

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
  if (activeStopCallback) {
    activeStopCallback();
    activeStopCallback = null;
  }
}

export interface SpeakButtonProps {
  text: string;
  dialectId: DialectId;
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

  const play = useCallback(async () => {
    const clean = text.trim();
    if (!clean) return;

    if (status === "playing") {
      stopCurrentAudio();
      return;
    }

    stopCurrentAudio();
    setErrorMsg(null);

    const cacheKey = `${dialectId}|${clean}`;
    let url = clientAudioCache.get(cacheKey);

    try {
      if (!url) {
        setStatus("loading");
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ textArabic: clean, dialectId }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          setErrorMsg(errData.error ?? "Audio unavailable");
          setStatus("error");
          window.setTimeout(() => setStatus("idle"), 2600);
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
        setStatus("error");
        window.setTimeout(() => setStatus("idle"), 2200);
      };

      await audio.play();
    } catch {
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 2200);
    }
  }, [text, dialectId, slow, status]);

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
    (slow
      ? "Play slowly (0.78x)"
      : hotkey
        ? `Listen (${hotkey.toUpperCase()})`
        : "Listen");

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
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
          status === "playing"
            ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_10px_-3px_var(--accent-glow)]"
            : status === "error"
              ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
              : "border-[var(--border-glass)] bg-white/[0.03] text-[var(--muted)] hover:border-[var(--accent-line)] hover:text-[var(--accent-strong)]"
        } ${className}`}
      >
        <Icon className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`} />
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition ${
        status === "playing"
          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)] shadow-[0_0_12px_-4px_var(--accent-glow)]"
          : status === "error"
            ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
            : "border-[var(--border-glass)] bg-white/[0.04] text-[var(--text-soft)] hover:border-[var(--accent-line)] hover:text-[var(--accent-strong)]"
      } ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`} />
      <span>{label ?? (slow ? "Slow" : "Listen")}</span>
      {hotkey && (
        <kbd className="hidden border-white/10 bg-white/5 text-[9px] text-[var(--muted)] sm:inline">
          {hotkey.replace("alt+", "Alt+").toUpperCase()}
        </kbd>
      )}
    </button>
  );
}
