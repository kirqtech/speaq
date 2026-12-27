"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Snail,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId, TextDirection } from "@/lib/languages/types";
import type { ExerciseItem, ExerciseKind } from "@/lib/engine/types";
import { friendlyErrorTag } from "@/lib/copy";
import { splitScriptSegments } from "@/lib/bidi";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";

export function BidiText({
  text,
  className = "",
  dir = "rtl",
}: {
  text: string;
  className?: string;
  dir?: TextDirection;
}) {
  const cleaned = text.replace(/`([^`]+)`/g, "$1");
  return (
    <span dir="ltr" className={className} style={{ unicodeBidi: "isolate" }}>
      {splitScriptSegments(cleaned, dir).map((seg, idx) =>
        seg.isRtl ? (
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
  /** True while background save is still in flight for optimistic grading */
  syncing?: boolean;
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
    item.kind === "type_target" ||
    item.kind === "free_translate" ||
    item.kind === "dictation_arabizi" ||
    item.kind === "dictation"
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
    kind === "dictation_arabizi" ||
    kind === "dictation"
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

import { aiFetch } from "@/lib/ai/client";
import {
  canUseWebSpeech,
  classifyTtsFailure,
  notifyTtsFallbackOnce,
  speakWithWebSpeech,
  stopWebSpeech,
  type TtsFallbackReason,
} from "@/lib/audio/web-speech";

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
  stopWebSpeech();
  if (sharedStopCb) {
    sharedStopCb();
    sharedStopCb = null;
  }
}

export function useAudioCue(text: string | undefined, dialectId: TrackId): AudioCueController {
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
    setHasSpeechFallback(canUseWebSpeech());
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
    (slow = false, reason?: TtsFallbackReason): boolean => {
      const clean = currentTextRef.current;
      if (!clean || !canUseWebSpeech()) {
        return false;
      }

      stopSharedCue();
      const token = ++playTokenRef.current;
      const notice = reason ? notifyTtsFallbackOnce(reason) : null;

      const { started } = speakWithWebSpeech({
        text: clean,
        dialectId,
        slow,
        onStart: () => {
          sharedStopCb = () => {
            if (mountedRef.current) setStatus("idle");
          };
          if (mountedRef.current) {
            setError(notice);
            setStatus("playing");
          }
        },
        onEnd: () => {
          if (playTokenRef.current !== token) return;
          sharedStopCb = null;
          if (mountedRef.current) setStatus("idle");
        },
        onError: () => {
          if (playTokenRef.current !== token) return;
          sharedStopCb = null;
          if (mountedRef.current) {
            setError("Audio couldn't play on this device.");
            setStatus("error");
          }
        },
      });
      return started;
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
          const res = await aiFetch("/api/ai/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ textArabic: clean, dialectId }),
          });
          if (!mountedRef.current || currentTextRef.current !== clean || playTokenRef.current !== token) {
            return;
          }
          if (!res.ok) {
            const errData = (await res.json().catch(() => ({}))) as {
              error?: string;
              quotaBlocked?: boolean;
            };
            const reason = classifyTtsFailure(res.status, errData.quotaBlocked);
            const fallbackStarted = playSpeechFallback(slow, reason);
            if (!fallbackStarted && mountedRef.current) {
              setError(errData.error ?? notifyTtsFallbackOnce(reason));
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
          const fallbackStarted = playSpeechFallback(slow, "error");
          if (!fallbackStarted && mountedRef.current) {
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
          err instanceof DOMException && err.name === "NotAllowedError";
        if (isAutoplayBlock) {
          setStatus("blocked");
          setError(null);
        } else {
          const fallbackStarted = playSpeechFallback(slow, "error");
          if (!fallbackStarted) {
            if (isAutoPlay) {
              setStatus("blocked");
              setError(null);
            } else {
              setStatus("error");
              setError("Audio is unavailable right now.");
            }
          }
        }
      }
    },
    [dialectId, playSpeechFallback]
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
  dialectId,
}: {
  intro: NonNullable<ExerciseItem["grammarRuleIntro"]>;
  dialectId?: TrackId;
}) {
  const pack = dialectId ? getPackForTrack(dialectId) : null;
  const meta = dialectId ? getTrackMeta(dialectId) : null;
  const dir = pack?.dir ?? "rtl";
  const htmlLang = meta?.tts.htmlLang ?? "ar";
  const showTr = pack
    ? Boolean(
        intro.exampleTr &&
          (pack.features.hasArabizi || pack.features.hasTranslitMode) &&
          pack.scriptAdapter.normalizeForComparison(intro.exampleTr) !==
            pack.scriptAdapter.normalizeForComparison(intro.exampleAr)
      )
    : Boolean(intro.exampleTr);

  return (
    <div className="note-card mb-3 flex w-full max-w-[38rem] flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[var(--note-line)] bg-[var(--note-soft)] px-3.5 py-2.5 text-[0.78rem] sm:mb-4 sm:gap-3 sm:px-4 sm:py-3 sm:text-[0.8rem]">
      <div className="min-w-0 flex-1 basis-[11rem]">
        <div className="break-words font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--note)] sm:tracking-[0.12em]">
          New · {intro.title}
        </div>
        <div className="mt-0.5 break-words text-[var(--text-soft)]">
          <BidiText text={intro.summary} dir={dir} />
        </div>
      </div>
      <div className="min-w-0 shrink-0 text-right max-w-full">
        <div
          className={`${dir === "rtl" ? "arabic-inline text-[1.05rem] sm:text-[1.1rem]" : "target-inline text-[0.95rem] sm:text-[1rem]"} break-words font-semibold text-[var(--text)]`}
          lang={htmlLang}
          dir={dir}
        >
          {intro.exampleAr}
        </div>
        {showTr && (
          <div className="break-words font-mono text-[10.5px] text-[var(--muted)]">{intro.exampleTr}</div>
        )}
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
    <div className="mb-3 flex w-full max-w-[44rem] flex-wrap items-center justify-between gap-x-2 gap-y-1.5 font-mono text-[0.68rem] text-[var(--muted)] sm:mb-4 sm:gap-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">
        {!hideBadge && (
          <span className="max-w-full truncate rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-strong)] sm:tracking-[0.1em]">
            {promptBadge}
          </span>
        )}
        {showStatusTag && (
          <span className="shrink-0 text-[10px] uppercase tracking-[0.08em] text-[var(--muted)] sm:tracking-[0.1em]">
            {statusTag}
          </span>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        {canToggleVowels && (
          <button
            type="button"
            onClick={onToggleVowels}
            className="inline-flex min-h-[2.5rem] items-center rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--text-soft)] hover:border-[var(--border-hover)] sm:min-h-[1.85rem]"
            title="Toggle vowel marks (V)"
          >
            {showFullHarakatPeek ? "hide" : "vowels"}
          </button>
        )}
        {canHint && (
          <button
            type="button"
            onClick={onAdvanceHint}
            className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-white sm:min-h-[1.85rem]"
            title="Progressive hint (Tab)"
          >
            <HelpCircle className="h-3 w-3 shrink-0" />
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
  onContinue,
  continueLabel = "Continue",
  reducedMotion = false,
}: {
  current: ExerciseItem;
  dialectId: TrackId;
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
  onContinue?: () => void;
  continueLabel?: string;
  reducedMotion?: boolean;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    setDetailsOpen(false);
  }, [current.id]);

  // Auto-open details if the learner requested deep coaching or hit a coach error
  useEffect(() => {
    if (deepCoach || coachError) setDetailsOpen(true);
  }, [deepCoach, coachError]);

  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const dir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const showTranslit = Boolean(
    current.expectedTranslit[0] &&
      (pack.features.hasArabizi || pack.features.hasTranslitMode) &&
      pack.scriptAdapter.normalizeForComparison(current.expectedTranslit[0]) !==
        pack.scriptAdapter.normalizeForComparison(current.expectedArabic)
  );

  const canOfferOverride =
    !feedback.aiJudged &&
    (current.kind === "type_arabizi" ||
      current.kind === "type_arabic" ||
      current.kind === "type_target" ||
      current.kind === "tile_build" ||
      current.kind === "dictation_arabizi" ||
      current.kind === "dictation" ||
      (current.kind === "register_swap" && !current.options?.length));

  const shortTitle = feedback.wasCorrect
    ? feedback.aiJudged
      ? "Accepted"
      : "Clean!"
    : feedback.verdict === "almost"
      ? "Almost"
      : isIntroStage
        ? "First look"
        : "Not quite";

  const oneLineExplanation = feedback.wasCorrect
    ? feedback.softNote
    : feedback.diagnosis?.explanation ?? null;

  const hasSecondaryDetails = Boolean(
    current.exampleAr ||
      (current.memoryTip && !feedback.wasCorrect) ||
      (!feedback.wasCorrect && feedback.diagnosis?.tag) ||
      !feedback.wasCorrect ||
      remedialAdded ||
      feedback.coachingQuotaBlocked ||
      deepCoach ||
      coachError
  );

  const scheduleBadge = feedback.syncing
    ? "…"
    : feedback.nextDueDays > 0
      ? `+${feedback.nextDueDays}d`
      : !feedback.wasCorrect
        ? "retry"
        : "soon";

  return (
    <div
      className={`w-full max-w-[44rem] rounded-[16px] px-3.5 py-3 sm:px-4 sm:py-3.5 ${
        reducedMotion ? "" : "animate-fade-up"
      } max-h-[70dvh] overflow-y-auto ${
        feedback.wasCorrect
          ? "feedback-panel-ok"
          : isIntroStage
            ? "feedback-panel-warn"
            : "feedback-panel-err"
      }`}
    >
      {/* Clean primary row: verdict + target + audio + Continue */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          {feedback.wasCorrect ? (
            <CheckCircle2
              className={`mt-0.5 h-5 w-5 shrink-0 text-[var(--correct)] ${
                reducedMotion ? "" : "animate-check-pop"
              }`}
            />
          ) : isIntroStage ? (
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warn)]" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--error-strong)]" />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[0.94rem] font-semibold leading-tight text-[var(--text)]">
                {shortTitle}
              </span>
              <span className="rounded-full border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[10px] leading-none text-[var(--muted)]">
                {scheduleBadge}
              </span>
              {remedialAdded && (
                <span className="font-mono text-[10px] text-[var(--warn)]">
                  ↳ repair next
                </span>
              )}
            </div>

            {/* Target word + 1-tap audio + translit/meaning on one crisp line */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.82rem]">
              <span
                className={`${
                  dir === "rtl" ? "arabic-inline text-[1.12rem]" : "target-inline text-[1rem]"
                } font-semibold leading-tight text-[var(--text)]`}
                lang={htmlLang}
                dir={dir}
              >
                {current.expectedArabic}
              </span>
              <SpeakButton
                text={current.expectedArabic}
                dialectId={dialectId}
                variant="icon"
                className="h-7 w-7"
              />
              <span className="min-w-0 truncate text-[var(--muted)]">
                {showTranslit ? (
                  <>
                    <span className="font-mono text-[11.5px] text-[var(--text-soft)]">
                      {current.expectedTranslit[0]}
                    </span>
                    {" · "}
                  </>
                ) : null}
                {current.expectedEn}
              </span>
            </div>

            {/* At most 1 concise explanation line on misses / soft notes */}
            {oneLineExplanation && (
              <p className="m-0 mt-1 line-clamp-2 text-[0.78rem] leading-snug text-[var(--text-soft)]">
                <BidiText text={oneLineExplanation} dir={dir} />
              </p>
            )}
          </div>
        </div>

        {/* Right/bottom actions: compact Details toggle + integrated Continue */}
        <div className="flex shrink-0 items-center justify-end gap-2">
          {hasSecondaryDetails && (
            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
              className="inline-flex min-h-[2.6rem] items-center gap-1 rounded-[10px] border border-white/10 bg-black/20 px-2.5 font-mono text-[11px] font-medium text-[var(--text-soft)] transition hover:border-white/20 hover:text-[var(--text)] sm:min-h-[2.5rem]"
            >
              <span>Details</span>
              {detailsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {onContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="button button--primary min-h-[2.85rem] flex-1 sm:min-h-[2.55rem] sm:flex-none sm:min-w-[8.75rem]"
            >
              {continueLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable secondary details drawer */}
      {detailsOpen && hasSecondaryDetails && (
        <div className="mt-3 space-y-2.5 border-t border-white/[0.08] pt-2.5 text-[0.78rem]">
          {!feedback.wasCorrect && feedback.diagnosis?.tag && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--border-strong)] bg-black/25 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-soft)]">
                {friendlyErrorTag(feedback.diagnosis.tag, dialectId)}
              </span>
              {feedback.diagnosis.title && (
                <span className="text-[var(--muted)]">{feedback.diagnosis.title}</span>
              )}
            </div>
          )}

          {current.memoryTip && !feedback.wasCorrect && (
            <p className="m-0 font-mono text-[11px] text-[var(--note)]">
              Tip: <BidiText text={current.memoryTip} dir={dir} />
            </p>
          )}

          {feedback.coachingQuotaBlocked && (
            <p className="m-0 font-mono text-[11px] text-[var(--muted)]">
              Extra coaching is paused for today — here&apos;s the quick rule note instead.
            </p>
          )}

          {current.exampleAr && (
            <div className="rounded-[10px] border border-white/[0.06] bg-black/20 px-3 py-2">
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`${
                    dir === "rtl" ? "arabic-reading text-[1.05rem]" : "target-reading text-[0.95rem]"
                  } min-w-0 text-[var(--text)]`}
                  dir={dir}
                >
                  {onInspectWord ? (
                    <ClickableArabic
                      text={current.exampleAr}
                      onInspect={onInspectWord}
                      dir={dir}
                      lang={htmlLang}
                      wordCharRegex={pack.scriptAdapter.wordCharRegex}
                    />
                  ) : (
                    <span
                      className={dir === "rtl" ? "arabic-inline" : "target-inline"}
                      lang={htmlLang}
                      dir={dir}
                    >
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
                <div className="mt-0.5 text-[var(--muted)]">{current.exampleEn}</div>
              )}
            </div>
          )}

          {deepCoach && (
            <div className="rounded-[10px] border border-[var(--accent-line)] bg-[var(--bg)]/60 p-3 text-[0.8rem]">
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
            <p className="m-0 font-mono text-[11px] text-[var(--warn)]">{coachError}</p>
          )}

          {!feedback.wasCorrect && (
            <div className="flex flex-wrap justify-end gap-2">
              {!deepCoach && (
                <button
                  type="button"
                  disabled={coachLoading}
                  onClick={onExplainRule}
                  className="button button--accent button--small min-h-[2.5rem] sm:min-h-[2.05rem]"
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
                  className="button button--ghost button--small min-h-[2.5rem] sm:min-h-[2.05rem]"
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
      )}
    </div>
  );
}
