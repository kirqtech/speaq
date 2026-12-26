"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Snail,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import type { ExerciseItem, ExerciseKind } from "@/lib/engine/types";
import { friendlyErrorTag } from "@/lib/copy";
import { splitBidiSegments } from "@/lib/bidi";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";

export function BidiText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const cleaned = text.replace(/`([^`]+)`/g, "$1");
  return (
    <span dir="ltr" className={className} style={{ unicodeBidi: "isolate" }}>
      {splitBidiSegments(cleaned).map((seg, idx) =>
        seg.isArabic ? (
          <bdi key={idx} dir="rtl" lang="ar" className="arabic-inline font-semibold">
            {seg.text}
          </bdi>
        ) : (
          <bdi key={idx} dir="ltr">
            {seg.text}
          </bdi>
        )
      )}
    </span>
  );
}

export interface DeepCoachState {
  ruleTitle: string;
  whyWrong: string;
  memoryHook: string;
  contrastPair: { wrong: string; right: string; gloss: string };
}

export interface AnswerFeedbackState {
  wasCorrect: boolean;
  verdict: string;
  aiJudged?: boolean;
  softNote?: string | null;
  coachingQuotaBlocked?: boolean;
  diagnosis?: {
    tag: string;
    title: string;
    explanation: string;
  } | null;
  nextDueDays: number;
  nextHarakatStage: number;
  userAnswer: string;
}

export interface ReviewEntry {
  exercise: ExerciseItem;
  userAnswer: string;
  wasCorrect: boolean;
  explanation?: string;
  isRetry?: boolean;
}

export interface WaveInfoDTO {
  batch: number;
  totalBatches: number;
  introducedCount: number;
  totalInSkill: number;
  completesSkillStage1: boolean;
}

export interface GrammarNoteDTO {
  title: string;
  summary: string;
  englishHook: string;
  rules: Array<{
    label: string;
    pattern: string;
    exampleAr: string;
    exampleTr: string;
    exampleEn: string;
    note?: string;
  }>;
  pitfalls: string[];
}

export interface AudioCueController {
  status: "idle" | "loading" | "playing" | "blocked" | "error";
  error: string | null;
  hasSpeechFallback: boolean;
  play: (slow?: boolean, isAutoPlay?: boolean) => Promise<void>;
  playSpeechFallback: (slow?: boolean) => boolean;
  stop: () => void;
}

export const CLITIC_ROLE_ORDER = [
  "neg_open",
  "prefix",
  "stem",
  "object",
  "indirect",
  "neg_close",
] as const;

export type CliticSlotRole = (typeof CLITIC_ROLE_ORDER)[number];

export const CLITIC_ROLE_LABELS: Record<CliticSlotRole, string> = {
  neg_open: "neg open",
  prefix: "prefix",
  stem: "stem",
  object: "object",
  indirect: "indirect",
  neg_close: "neg close",
};

export function cleanTileDisplay(raw: string, isMorph: boolean): string {
  if (!isMorph) return raw;
  // Strip leading/trailing hyphen spoilers so morpheme chips don't give away slot order
  return raw.replace(/^-+|-+$/g, "").trim() || raw;
}

export function isTypingKind(item: ExerciseItem): boolean {
  if (
    item.kind === "type_arabizi" ||
    item.kind === "type_arabic" ||
    item.kind === "free_translate" ||
    item.kind === "dictation_arabizi"
  ) {
    return true;
  }
  return item.kind === "register_swap" && !item.options?.length;
}

export function isChoiceViewKind(kind: ExerciseKind): boolean {
  return (
    kind === "meaning_choice" ||
    kind === "arabic_choice" ||
    kind === "contrast_pick" ||
    kind === "cloze" ||
    kind === "verb_drill" ||
    kind === "audio_first_pick" ||
    kind === "minimal_pair_snipe" ||
    kind === "register_swap"
  );
}

export function isEarFirstKind(kind: ExerciseKind): boolean {
  return (
    kind === "audio_first_pick" ||
    kind === "minimal_pair_snipe" ||
    kind === "dictation_arabizi"
  );
}

export function hasManualSubmit(item: ExerciseItem): boolean {
  return (
    item.kind === "tile_build" ||
    item.kind === "morphology_snap" ||
    item.kind === "clitic_surgery" ||
    isTypingKind(item)
  );
}

export function resolveCliticExpectedTexts(item: ExerciseItem): string[] {
  const slots = item.cliticSlots ?? [];
  if (item.expectedCliticOrder && item.expectedCliticOrder.length > 0) {
    const byId = new Map(slots.map((s) => [s.id, s.text]));
    return item.expectedCliticOrder.map((entry) => byId.get(entry) ?? entry);
  }
  return item.expectedTileOrder ?? [];
}

export function maskClozeVoweled(item: ExerciseItem): string | null {
  if (!item.promptArabicFull) return null;
  if (!item.sentenceParts?.blank) return null;
  const blankPlain = item.sentenceParts.blank.replace(/[\u064B-\u065F\u0670\u0640]/g, "").trim();
  if (!blankPlain) return null;
  if (item.promptArabicFull.includes(item.sentenceParts.blank)) {
    return item.promptArabicFull.replace(item.sentenceParts.blank, "___");
  }
  // Strip diacritics per token to locate and mask the blank without leaking the answer
  const tokens = item.promptArabicFull.split(/(\s+)/);
  let masked = false;
  const out = tokens.map((tok) => {
    if (masked || !tok.trim()) return tok;
    const tokPlain = tok.replace(/[\u064B-\u065F\u0670\u0640،؛؟,.!?()«»"':—–]/g, "");
    if (tokPlain === blankPlain) {
      masked = true;
      return "___";
    }
    return tok;
  });
  return masked ? out.join("") : null;
}

// Shared blob cache for audio cue playback across cards
const audioCueCache = new Map<string, string>();
let sharedAudioEl: HTMLAudioElement | null = null;
let sharedStopCb: (() => void) | null = null;

function stopSharedCue() {
  if (sharedAudioEl) {
    sharedAudioEl.pause();
    sharedAudioEl.currentTime = 0;
    sharedAudioEl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore synthesis cancel errors
    }
  }
  if (sharedStopCb) {
    sharedStopCb();
    sharedStopCb = null;
  }
}

export function useAudioCue(text: string | undefined, dialectId: DialectId): AudioCueController {
  const [status, setStatus] = useState<AudioCueController["status"]>("idle");
  const [error, setError] = useState<string | null>(null);
  const [hasSpeechFallback, setHasSpeechFallback] = useState(false);
  const mountedRef = useRef(true);
  const normalizedText = (text ?? "").trim();
  const currentTextRef = useRef(normalizedText);
  const playTokenRef = useRef(0);
  currentTextRef.current = normalizedText;

  useEffect(() => {
    mountedRef.current = true;
    setHasSpeechFallback(
      typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance === "function"
    );
    return () => {
      mountedRef.current = false;
      playTokenRef.current += 1;
      stopSharedCue();
    };
  }, []);

  useEffect(() => {
    playTokenRef.current += 1;
    stopSharedCue();
    setStatus("idle");
    setError(null);
  }, [normalizedText, dialectId]);

  const stop = useCallback(() => {
    playTokenRef.current += 1;
    stopSharedCue();
    if (mountedRef.current) setStatus("idle");
  }, []);

  const playSpeechFallback = useCallback(
    (slow = false): boolean => {
      const clean = currentTextRef.current;
      if (
        !clean ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        typeof window.SpeechSynthesisUtterance !== "function"
      ) {
        return false;
      }

      stopSharedCue();
      const token = ++playTokenRef.current;

      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        const voices = window.speechSynthesis.getVoices();
        const preferredLang = dialectId === "algerian" ? "ar-DZ" : "ar-LB";
        const matchVoice =
          voices.find((v) => v.lang.toLowerCase() === preferredLang.toLowerCase()) ??
          voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
        utterance.lang = matchVoice?.lang ?? "ar";
        if (matchVoice) utterance.voice = matchVoice;
        utterance.rate = slow ? 0.78 : 0.96;

        sharedStopCb = () => {
          if (mountedRef.current) setStatus("idle");
        };
        utterance.onend = () => {
          if (playTokenRef.current !== token) return;
          sharedStopCb = null;
          if (mountedRef.current) setStatus("idle");
        };
        utterance.onerror = () => {
          if (playTokenRef.current !== token) return;
          sharedStopCb = null;
          if (mountedRef.current) {
            setError("Audio couldn't play on this device.");
            setStatus("error");
          }
        };

        if (mountedRef.current) {
          setError(null);
          setStatus("playing");
        }
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        if (mountedRef.current) {
          setError("Audio couldn't play on this device.");
          setStatus("error");
        }
        return false;
      }
    },
    [dialectId]
  );

  const play = useCallback(
    async (slow = false, isAutoPlay = false) => {
      const clean = currentTextRef.current.trim();
      if (!clean) return;
      currentTextRef.current = clean;
      const token = ++playTokenRef.current;

      stopSharedCue();
      if (mountedRef.current) setError(null);

      const cacheKey = `${dialectId}|${clean}`;
      let url = audioCueCache.get(cacheKey);

      try {
        if (!url) {
          if (mountedRef.current) setStatus("loading");
          const res = await fetch("/api/ai/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ textArabic: clean, dialectId }),
          });
          if (!mountedRef.current || currentTextRef.current !== clean || playTokenRef.current !== token) {
            return;
          }
          if (!res.ok) {
            if (mountedRef.current) {
              setError("Audio is unavailable right now.");
              setStatus("error");
            }
            return;
          }
          const blob = await res.blob();
          url = URL.createObjectURL(blob);
          audioCueCache.set(cacheKey, url);
          if (!mountedRef.current || currentTextRef.current !== clean || playTokenRef.current !== token) {
            return;
          }
        }

        if (!mountedRef.current || currentTextRef.current !== clean || playTokenRef.current !== token) {
          return;
        }

        const audio = new Audio(url);
        audio.playbackRate = slow ? 0.78 : 1.0;
        audio.preservesPitch = true;
        sharedAudioEl = audio;
        sharedStopCb = () => {
          if (mountedRef.current) setStatus("idle");
        };

        audio.onended = () => {
          if (sharedAudioEl === audio) {
            sharedAudioEl = null;
            sharedStopCb = null;
          }
          if (mountedRef.current) setStatus("idle");
        };
        audio.onerror = () => {
          if (sharedAudioEl === audio) {
            sharedAudioEl = null;
            sharedStopCb = null;
          }
          if (mountedRef.current) {
            setError("Audio is unavailable right now.");
            setStatus("error");
          }
        };

        await audio.play();
        if (mountedRef.current && currentTextRef.current === clean && playTokenRef.current === token) {
          setStatus("playing");
        } else {
          audio.pause();
          audio.currentTime = 0;
        }
      } catch (err) {
        if (!mountedRef.current || currentTextRef.current !== clean || playTokenRef.current !== token) {
          return;
        }
        const isAutoplayBlock =
          isAutoPlay ||
          (err instanceof DOMException && err.name === "NotAllowedError");
        if (isAutoplayBlock) {
          setStatus("blocked");
          setError(null);
        } else {
          setStatus("error");
          setError("Audio is unavailable right now.");
        }
      }
    },
    [dialectId]
  );

  return { status, error, hasSpeechFallback, play, playSpeechFallback, stop };
}

export function VoiceOrbControls({
  audioCue,
  onTapCue,
  promptLabel,
  subLabel,
}: {
  audioCue: AudioCueController;
  onTapCue?: () => void;
  promptLabel?: string;
  subLabel?: string;
}) {
  const isPlaying = audioCue.status === "playing";
  const isLoading = audioCue.status === "loading";
  const isBlocked = audioCue.status === "blocked";
  const isError = audioCue.status === "error";

  return (
    <div className="flex w-full max-w-[28rem] flex-col items-center gap-3 py-3 text-center">
      <div className="flex items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={() => {
            onTapCue?.();
            void audioCue.play(false, false);
          }}
          aria-label={isPlaying ? "Replay audio" : "Play audio"}
          data-active={isPlaying}
          className={`voice-orb h-[4.5rem] w-[4.5rem] cursor-pointer transition active:scale-95 ${
            isPlaying
              ? "is-playing"
              : isBlocked
                ? "is-active ring-2 ring-[var(--voice)] ring-offset-2 ring-offset-[var(--panel)]"
                : isError
                  ? "is-idle border-[var(--error-line)] text-[var(--error-strong)]"
                  : isLoading
                    ? "is-active"
                    : "is-idle hover:border-[var(--voice)]"
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : isError ? (
            <VolumeX className="h-6 w-6 text-[var(--error-strong)]" />
          ) : (
            <Volume2 className="h-7 w-7" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onTapCue?.();
            void audioCue.play(true, false);
          }}
          aria-label="Play slowly at 0.78x"
          className="voice-pill inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-[var(--voice-line)] bg-[var(--panel-raised)] px-4 py-2 font-mono text-[0.78rem] font-medium text-[var(--text-soft)] transition hover:border-[var(--voice)] hover:text-[var(--voice)] active:scale-95"
        >
          <Snail className="h-4 w-4 text-[var(--voice)]" />
          <span>Slow</span>
        </button>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-[0.82rem] font-medium text-[var(--text)]">
          {isBlocked
            ? "Tap the speaker to play"
            : isError
              ? audioCue.error ?? "Audio is unavailable right now."
              : isPlaying
                ? "Listening…"
                : promptLabel ?? "Listen carefully"}
        </span>
        <span className="font-mono text-[10.5px] text-[var(--muted)]">
          {subLabel ?? "Space replay · Shift+Space slow"}
        </span>
      </div>

      {isError && audioCue.hasSpeechFallback && (
        <button
          type="button"
          onClick={() => {
            onTapCue?.();
            audioCue.playSpeechFallback(false);
          }}
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel-raised)] px-4 py-1.5 font-mono text-[0.74rem] text-[var(--text-soft)] transition hover:border-[var(--voice-line)] hover:text-[var(--voice)]"
        >
          <Volume2 className="h-3.5 w-3.5 text-[var(--voice)]" />
          <span>Try device voice</span>
        </button>
      )}
    </div>
  );
}

export function ArabiziLegendStrip({
  entries,
  compact = false,
}: {
  entries: NonNullable<ExerciseItem["arabiziLegend"]>;
  compact?: boolean;
}) {
  if (!entries.length) return null;
  return (
    <div
      dir="ltr"
      className={`flex w-full flex-wrap items-center justify-center ${
        compact ? "gap-x-3 gap-y-1" : "gap-2 border-t border-[var(--border)] pt-3"
      }`}
    >
      {entries.map((entry) => (
        <span
          key={entry.symbol}
          dir="ltr"
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full text-[0.72rem] text-[var(--text-soft)] ${
            compact
              ? "border border-[var(--border)] bg-white/[0.025] px-2 py-0.5"
              : "note-pill border border-[var(--note-line)] bg-[var(--note-soft)] px-2.5 py-1"
          }`}
        >
          <span className="font-mono font-semibold text-[var(--note)]">{entry.symbol}</span>
          <span className="text-[var(--faint)]">=</span>
          <bdi className="arabic-inline text-[0.95rem] text-[var(--text)]" dir="rtl" lang="ar">
            {entry.arabic}
          </bdi>
          {!compact && <span className="text-[var(--muted)]">({entry.sound})</span>}
        </span>
      ))}
    </div>
  );
}

export function HintLadderBar({
  hintLevel,
  hintText,
}: {
  hintLevel: 0 | 1 | 2 | 3;
  hintText: string | null;
}) {
  if (hintLevel <= 0 || !hintText) return null;
  const isReveal = hintLevel === 3;
  return (
    <div
      className={`mb-3 flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[0.78rem] animate-fade-up ${
        isReveal
          ? "border-[var(--warn-line)] bg-[var(--warn-soft)] text-[var(--text)]"
          : "border-[var(--note-line)] bg-[var(--note-soft)] text-[var(--text-soft)]"
      }`}
    >
      <span
        className={`text-[10px] font-semibold uppercase tracking-wider ${
          isReveal ? "text-[var(--warn)]" : "text-[var(--note)]"
        }`}
      >
        {hintLevel === 1 ? "nudge · free" : hintLevel === 2 ? "shape · free" : "reveal · hard"}
      </span>
      <span className="break-words text-center text-[var(--text)]">{hintText}</span>
    </div>
  );
}

export function RuleIntroBanner({
  intro,
}: {
  intro: NonNullable<ExerciseItem["grammarRuleIntro"]>;
}) {
  return (
    <div className="note-card mb-4 flex w-full max-w-[38rem] flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--note-line)] bg-[var(--note-soft)] px-4 py-3 text-[0.8rem]">
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--note)]">
          New pattern · {intro.title}
        </div>
        <div className="mt-0.5 text-[var(--text-soft)]">
          <BidiText text={intro.summary} />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="arabic-inline text-[1.1rem] font-semibold text-[var(--text)]" lang="ar">
          {intro.exampleAr}
        </div>
        <div className="font-mono text-[10.5px] text-[var(--muted)]">{intro.exampleTr}</div>
      </div>
    </div>
  );
}

export function StageMetaHeader({
  promptBadge,
  statusTag,
  hideBadge = false,
  canToggleVowels,
  showFullHarakatPeek,
  onToggleVowels,
  canHint,
  hintLevel,
  onAdvanceHint,
}: {
  promptBadge: string;
  statusTag: string | null;
  hideBadge?: boolean;
  canToggleVowels: boolean;
  showFullHarakatPeek: boolean;
  onToggleVowels: () => void;
  canHint: boolean;
  hintLevel: 0 | 1 | 2 | 3;
  onAdvanceHint: () => void;
}) {
  const showStatusTag = Boolean(
    statusTag && !promptBadge.toLowerCase().includes(statusTag.toLowerCase())
  );
  if (hideBadge && !showStatusTag && !canToggleVowels && !canHint) {
    return null;
  }

  return (
    <div className="mb-4 flex w-full max-w-[44rem] flex-wrap items-center justify-between gap-2 font-mono text-[0.68rem] text-[var(--muted)]">
      <div className="flex min-w-0 items-center gap-2">
        {!hideBadge && (
          <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-strong)]">
            {promptBadge}
          </span>
        )}
        {showStatusTag && (
          <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
            {statusTag}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {canToggleVowels && (
          <button
            type="button"
            onClick={onToggleVowels}
            className="inline-flex min-h-[2.75rem] items-center rounded-full border border-[var(--border)] px-3 py-1 text-[10.5px] uppercase tracking-wider text-[var(--text-soft)] hover:border-[var(--border-hover)] sm:min-h-[1.85rem] sm:px-2.5 sm:text-[10px]"
            title="Toggle vowel marks (V)"
          >
            {showFullHarakatPeek ? "hide vowels" : "vowels"}
          </button>
        )}
        {canHint && (
          <button
            type="button"
            onClick={onAdvanceHint}
            className="inline-flex min-h-[2.75rem] items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-[10.5px] uppercase tracking-wider text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-white sm:min-h-[1.85rem] sm:px-2.5 sm:text-[10px]"
            title="Progressive hint (Tab)"
          >
            <HelpCircle className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            {hintLevel === 0 ? "hint" : hintLevel === 1 ? "more" : hintLevel === 2 ? "reveal" : "shown"}
          </button>
        )}
      </div>
    </div>
  );
}

export function AnswerFeedbackBanner({
  current,
  dialectId,
  feedback,
  isIntroStage,
  remedialAdded,
  deepCoach,
  coachLoading,
  coachError,
  aiChecking,
  onExplainRule,
  onOverride,
  onInspectWord,
}: {
  current: ExerciseItem;
  dialectId: DialectId;
  feedback: AnswerFeedbackState;
  isIntroStage: boolean;
  remedialAdded: boolean;
  deepCoach: DeepCoachState | null;
  coachLoading: boolean;
  coachError: string | null;
  aiChecking: boolean;
  onExplainRule: () => void;
  onOverride: () => void;
  onInspectWord?: (word: string) => void;
}) {
  const canOfferOverride =
    !feedback.aiJudged &&
    (current.kind === "type_arabizi" ||
      current.kind === "type_arabic" ||
      current.kind === "tile_build" ||
      current.kind === "dictation_arabizi" ||
      (current.kind === "register_swap" && !current.options?.length));

  return (
    <div
      className={`mt-6 w-full max-w-[42rem] rounded-[14px] p-4 animate-fade-up ${
        feedback.wasCorrect
          ? "feedback-panel-ok"
          : isIntroStage
            ? "feedback-panel-warn"
            : "feedback-panel-err"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          {feedback.wasCorrect ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--correct)] animate-check-pop" />
          ) : isIntroStage ? (
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warn)]" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--error-strong)]" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[0.92rem] font-semibold text-[var(--text)]">
              <span>
                {feedback.wasCorrect
                  ? feedback.aiJudged
                    ? "Accepted — natural phrasing"
                    : "Clean!"
                  : isIntroStage
                    ? "First look — we'll bring it back shortly"
                    : feedback.diagnosis?.title ?? "Review this one"}
              </span>
              {!feedback.wasCorrect && feedback.diagnosis?.tag && (
                <span className="rounded-full border border-[var(--border-strong)] bg-black/25 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-soft)]">
                  {friendlyErrorTag(feedback.diagnosis.tag)}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.84rem]">
              <span className="arabic-inline text-[1.2rem] font-semibold text-[var(--text)]" lang="ar">
                {current.expectedArabic}
              </span>
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} variant="icon" />
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} slow variant="icon" />
              <span className="font-mono text-[12px] text-[var(--text-soft)]">
                {current.expectedTranslit[0]}
              </span>
              <span className="text-[var(--muted)]">— {current.expectedEn}</span>
            </div>
            {feedback.wasCorrect && feedback.softNote && (
              <p className="m-0 mt-1.5 font-mono text-[11px] text-[var(--warn)]">
                <BidiText text={feedback.softNote} />
              </p>
            )}
            {!feedback.wasCorrect && feedback.diagnosis?.explanation && (
              <p className="m-0 mt-1.5 text-[0.82rem] text-[var(--text-soft)]">
                <BidiText text={feedback.diagnosis.explanation} />
              </p>
            )}
            {current.memoryTip && !feedback.wasCorrect && (
              <p className="m-0 mt-1.5 font-mono text-[11px] text-[var(--note)]">
                Tip: <BidiText text={current.memoryTip} />
              </p>
            )}
            {feedback.coachingQuotaBlocked && (
              <p className="m-0 mt-1.5 font-mono text-[11px] text-[var(--muted)]">
                Extra coaching is paused for today — here&apos;s the quick rule note instead.
              </p>
            )}
            {current.exampleAr && (
              <div className="mt-2.5 border-t border-white/[0.07] pt-2 text-[0.78rem]">
                <div className="flex items-start justify-between gap-2">
                  <div className="arabic-reading min-w-0 text-[1.08rem] text-[var(--text)]">
                    {onInspectWord ? (
                      <ClickableArabic text={current.exampleAr} onInspect={onInspectWord} />
                    ) : (
                      <span className="arabic-inline" lang="ar">
                        {current.exampleAr}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <SpeakButton text={current.exampleAr} dialectId={dialectId} variant="icon" />
                    <SpeakButton text={current.exampleAr} dialectId={dialectId} slow variant="icon" />
                  </div>
                </div>
                {current.exampleEn && (
                  <div className="text-[var(--muted)]">{current.exampleEn}</div>
                )}
              </div>
            )}
            {remedialAdded && (
              <div className="mt-2 font-mono text-[11px] text-[var(--warn)]">
                ↳ Queued a quick rule-repair drill next.
              </div>
            )}
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 bg-black/35 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
          {feedback.nextDueDays > 0
            ? `+${feedback.nextDueDays}d`
            : !feedback.wasCorrect
              ? "retry"
              : "soon"}
        </span>
      </div>

      {deepCoach && (
        <div className="mt-3 rounded-[10px] border border-[var(--accent-line)] bg-[var(--bg)]/60 p-3 text-[0.8rem] animate-fade-up">
          <div className="font-semibold text-[var(--text)]">{deepCoach.ruleTitle}</div>
          <p className="m-0 mt-1 text-[var(--text-soft)]">{deepCoach.whyWrong}</p>
          {deepCoach.memoryHook && (
            <p className="m-0 mt-1 font-mono text-[11px] text-[var(--note)]">
              Hook: {deepCoach.memoryHook}
            </p>
          )}
        </div>
      )}

      {coachError && (
        <p className="m-0 mt-2 font-mono text-[11px] text-[var(--warn)]">{coachError}</p>
      )}

      {!feedback.wasCorrect && (
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          {!deepCoach && (
            <button
              type="button"
              disabled={coachLoading}
              onClick={onExplainRule}
              className="button button--accent button--small min-h-[2.75rem] sm:min-h-[2.05rem]"
            >
              {coachLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookOpen className="h-3.5 w-3.5" />
              )}
              Explain rule
            </button>
          )}
          {canOfferOverride && (
            <button
              type="button"
              disabled={aiChecking}
              onClick={onOverride}
              className="button button--ghost button--small min-h-[2.75rem] sm:min-h-[2.05rem]"
            >
              {aiChecking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              )}
              My answer also works?
            </button>
          )}
        </div>
      )}
    </div>
  );
}
