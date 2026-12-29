"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  HelpCircle,
  Lightbulb,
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
import { BidiText } from "@/components/BidiText";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";

export { BidiText };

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
  // Strip leading/trailing hyphen spoilers and Arabic kashida/tatweel joiners
  // so morpheme chips don't give away slot order.
  return raw.replace(/\u0640+/g, "").replace(/^-+|-+$/g, "").trim() || raw;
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
  return (item.kind === "register_swap" || item.kind === "verb_drill") && !item.options?.length;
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
  const stripForMatch = (s: string) =>
    s.replace(/[\u064B-\u065F\u0670\u0640،؛؟,.!?()«»"':—–]/g, "").trim();
  const blankWords = item.sentenceParts.blank
    .trim()
    .split(/\s+/)
    .map(stripForMatch)
    .filter(Boolean);
  if (blankWords.length === 0) return null;
  if (item.promptArabicFull.includes(item.sentenceParts.blank)) {
    return item.promptArabicFull.replace(item.sentenceParts.blank, "___");
  }
  // Strip diacritics per token to locate and mask single- or multi-word blanks without leaking the answer
  const parts = item.promptArabicFull.split(/(\s+)/);
  const wordPartIndices: number[] = [];
  const wordPartPlains: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    if (!parts[i]!.trim()) continue;
    wordPartIndices.push(i);
    wordPartPlains.push(stripForMatch(parts[i]!));
  }
  for (let i = 0; i <= wordPartPlains.length - blankWords.length; i += 1) {
    let matches = true;
    for (let j = 0; j < blankWords.length; j += 1) {
      if (wordPartPlains[i + j] !== blankWords[j]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      const startPart = wordPartIndices[i]!;
      const endPart = wordPartIndices[i + blankWords.length - 1]!;
      return [...parts.slice(0, startPart), "___", ...parts.slice(endPart + 1)].join("");
    }
  }
  return null;
}

import {
  claimWebSpeechSlot,
  getActivePlayId,
  isActivePlayOwner,
  playTtsAudio,
  releasePlaySlot,
  stopAllAppAudio,
} from "@/lib/audio/player";
import {
  canUseWebSpeech,
  notifyTtsFallbackOnce,
  speakWithWebSpeech,
  stopWebSpeech,
  waitForSpeechVoices,
  type TtsFallbackReason,
} from "@/lib/audio/web-speech";

export function useAudioCue(text: string | undefined, dialectId: TrackId): AudioCueController {
  const [status, setStatus] = useState<AudioCueController["status"]>("idle");
  const [error, setError] = useState<string | null>(null);
  const [hasSpeechFallback, setHasSpeechFallback] = useState(false);
  const mountedRef = useRef(true);
  const normalizedText = (text ?? "").trim();
  const currentTextRef = useRef(normalizedText);
  const playTokenRef = useRef(0);
  currentTextRef.current = normalizedText;

  const stopSelfRef = useRef<() => void>(() => {
    if (mountedRef.current) setStatus("idle");
  });

  useEffect(() => {
    mountedRef.current = true;
    const supported = canUseWebSpeech();
    setHasSpeechFallback(supported);
    if (supported) {
      void waitForSpeechVoices(350);
    }
    return () => {
      mountedRef.current = false;
      playTokenRef.current += 1;
      if (isActivePlayOwner(stopSelfRef.current)) {
        stopAllAppAudio();
      }
    };
  }, []);

  useEffect(() => {
    playTokenRef.current += 1;
    if (isActivePlayOwner(stopSelfRef.current)) {
      stopAllAppAudio();
    }
    setStatus("idle");
    setError(null);
  }, [normalizedText, dialectId]);

  const stop = useCallback(() => {
    playTokenRef.current += 1;
    if (isActivePlayOwner(stopSelfRef.current)) {
      stopAllAppAudio();
    } else if (mountedRef.current) {
      setStatus("idle");
    }
  }, []);

  const playSpeechFallbackInternal = useCallback(
    async (slow = false, reason?: TtsFallbackReason, expectedToken?: number): Promise<boolean> => {
      const clean = currentTextRef.current;
      if (!clean || !canUseWebSpeech()) {
        return false;
      }

      const token = expectedToken ?? ++playTokenRef.current;
      if (expectedToken === undefined) {
        stopAllAppAudio();
      }
      const notice = reason ? notifyTtsFallbackOnce(reason) : null;

      const attemptSpeak = () =>
        speakWithWebSpeech({
          text: clean,
          dialectId,
          slow,
          onStart: () => {
            if (!mountedRef.current || playTokenRef.current !== token) {
              stopWebSpeech();
              return;
            }
            claimWebSpeechSlot(stopSelfRef.current);
            setError(notice);
            setStatus("playing");
          },
          onEnd: () => {
            releasePlaySlot(stopSelfRef.current);
            if (playTokenRef.current !== token) return;
            if (mountedRef.current) setStatus("idle");
          },
          onError: () => {
            releasePlaySlot(stopSelfRef.current);
            if (playTokenRef.current !== token) return;
            if (mountedRef.current) {
              setError("Audio couldn't play on this device.");
              setStatus("error");
            }
          },
        });

      let result = attemptSpeak();
      if (!result.started && result.reason === "no-voice") {
        await waitForSpeechVoices(350);
        if (!mountedRef.current || playTokenRef.current !== token) {
          return false;
        }
        result = attemptSpeak();
      }
      return result.started;
    },
    [dialectId]
  );

  const playSpeechFallback = useCallback(
    (slow = false, reason?: TtsFallbackReason): boolean => {
      const clean = currentTextRef.current;
      if (!clean || !canUseWebSpeech()) return false;
      stopAllAppAudio();
      const token = ++playTokenRef.current;
      const notice = reason ? notifyTtsFallbackOnce(reason) : null;
      const { started, reason: wsReason } = speakWithWebSpeech({
        text: clean,
        dialectId,
        slow,
        onStart: () => {
          claimWebSpeechSlot(stopSelfRef.current);
          if (mountedRef.current) {
            setError(notice);
            setStatus("playing");
          }
        },
        onEnd: () => {
          releasePlaySlot(stopSelfRef.current);
          if (playTokenRef.current !== token) return;
          if (mountedRef.current) setStatus("idle");
        },
        onError: () => {
          releasePlaySlot(stopSelfRef.current);
          if (playTokenRef.current !== token) return;
          if (mountedRef.current) {
            setError("Audio couldn't play on this device.");
            setStatus("error");
          }
        },
      });
      if (!started && wsReason === "no-voice") {
        void playSpeechFallbackInternal(slow, reason, token);
      }
      return started;
    },
    [dialectId, playSpeechFallbackInternal]
  );

  const play = useCallback(
    async (slow = false, isAutoPlay = false) => {
      const clean = currentTextRef.current.trim();
      if (!clean) return;
      currentTextRef.current = clean;
      const token = ++playTokenRef.current;

      if (mountedRef.current) setError(null);

      const outcome = await playTtsAudio({
        text: clean,
        dialectId,
        slow,
        isMounted: () =>
          mountedRef.current && currentTextRef.current === clean && playTokenRef.current === token,
        onLoading: () => {
          if (mountedRef.current) setStatus("loading");
        },
        onPlaying: () => {
          if (mountedRef.current) setStatus("playing");
        },
        onEnded: () => {
          if (mountedRef.current) setStatus("idle");
        },
        onStop: stopSelfRef.current,
        onAudioError: () => {
          void playSpeechFallbackInternal(slow, "error", token).then((started) => {
            if (!started && mountedRef.current && playTokenRef.current === token) {
              setError("Audio is unavailable right now.");
              setStatus("error");
            }
          });
        },
      });

      if (outcome.status === "stale" || playTokenRef.current !== token) {
        return;
      }

      if (outcome.status === "fallback") {
        if (outcome.autoplayBlocked) {
          if (mountedRef.current) {
            setStatus("blocked");
            setError(null);
          }
          return;
        }
        const activeIdBefore = getActivePlayId();
        const fallbackStarted = await playSpeechFallbackInternal(slow, outcome.reason, token);
        if (
          !fallbackStarted &&
          mountedRef.current &&
          playTokenRef.current === token &&
          getActivePlayId() === activeIdBefore
        ) {
          if (isAutoPlay) {
            setStatus("blocked");
            setError(null);
          } else {
            setError(outcome.serverError ?? notifyTtsFallbackOnce(outcome.reason));
            setStatus("error");
          }
        }
      }
    },
    [dialectId, playSpeechFallbackInternal]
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
    <div className="kb-compact-orb flex w-full max-w-[28rem] flex-col items-center gap-3 py-2 text-center">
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
          className="voice-pill inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-[var(--voice-line)] bg-[var(--panel-raised)] px-4 py-2 text-[0.8rem] font-medium text-[var(--text-soft)] transition hover:border-[var(--voice)] hover:text-[var(--voice)] active:scale-95"
        >
          <Snail className="h-4 w-4 text-[var(--voice)]" />
          <span>Slow</span>
        </button>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-[0.86rem] font-medium text-[var(--text)]">
          {isBlocked
            ? "Tap the speaker to play"
            : isError
              ? audioCue.error ?? "Audio is unavailable right now."
              : isPlaying
                ? "Listening…"
                : promptLabel ?? "Listen carefully"}
        </span>
        <span className="hidden text-[11px] text-[var(--muted)] sm:inline">
          {subLabel ?? "Space to replay · Shift+Space for slow"}
        </span>
      </div>

      {isError && audioCue.hasSpeechFallback && (
        <button
          type="button"
          onClick={() => {
            onTapCue?.();
            audioCue.playSpeechFallback(false);
          }}
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel-raised)] px-4 py-1.5 text-[0.78rem] font-medium text-[var(--text-soft)] transition hover:border-[var(--voice-line)] hover:text-[var(--voice)]"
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
          <span className="font-semibold text-[var(--note)]">{entry.symbol}</span>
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
  dir = "rtl",
}: {
  hintLevel: 0 | 1 | 2 | 3;
  hintText: string | null;
  dir?: TextDirection;
}) {
  if (hintLevel <= 0 || !hintText) return null;
  const isReveal = hintLevel === 3;
  const formatted = hintText
    .replace(/\s*·\s*/g, ", ")
    .replace(/\.\.\./g, "…")
    .trim();

  return (
    <div
      role="status"
      className={`mb-3 flex w-full max-w-[32rem] items-start gap-2.5 rounded-[12px] border border-white/[0.07] border-l-2 bg-white/[0.03] px-3.5 py-2.5 text-left text-[0.86rem] leading-snug animate-fade-up ${
        isReveal
          ? "border-l-[var(--warn)] text-[var(--text)]"
          : "border-l-[var(--accent)] text-[var(--text-soft)]"
      }`}
    >
      {isReveal ? (
        <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
      ) : (
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-strong)]" />
      )}
      <span className="min-w-0 flex-1 break-words">
        <BidiText text={formatted} dir={dir} />
      </span>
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
    <div className="mb-3 flex w-full max-w-[38rem] flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-white/[0.07] border-l-2 border-l-[var(--note)] bg-white/[0.03] px-3.5 py-2.5 text-[0.82rem] sm:mb-4 sm:gap-3 sm:px-4 sm:py-3">
      <div className="min-w-0 flex-1 basis-[11rem]">
        <div className="break-words text-[0.76rem] font-semibold text-[var(--note)]">
          {intro.title}
        </div>
        <div className="mt-0.5 break-words text-[var(--text-soft)]">
          <BidiText text={intro.summary} dir={dir} />
        </div>
      </div>
      <div className="min-w-0 max-w-full shrink-0 text-right">
        <div
          className={`${dir === "rtl" ? "arabic-inline text-[1.05rem] sm:text-[1.1rem]" : "target-inline text-[0.95rem] sm:text-[1rem]"} break-words font-semibold text-[var(--text)]`}
          lang={htmlLang}
          dir={dir}
        >
          {intro.exampleAr}
        </div>
        {showTr && (
          <div className="break-words text-[0.76rem] text-[var(--muted)]">{intro.exampleTr}</div>
        )}
      </div>
    </div>
  );
}

export function StageMetaHeader({
  statusTag,
  canToggleVowels,
  showFullHarakatPeek,
  onToggleVowels,
  canHint,
  hintLevel,
  onAdvanceHint,
}: {
  promptBadge?: string;
  statusTag: string | null;
  hideBadge?: boolean;
  canToggleVowels: boolean;
  showFullHarakatPeek: boolean;
  onToggleVowels: () => void;
  canHint: boolean;
  hintLevel: 0 | 1 | 2 | 3;
  onAdvanceHint: () => void;
}) {
  if (!statusTag && !canToggleVowels && !canHint) {
    return null;
  }

  return (
    <div className="mb-2 flex w-full max-w-[44rem] flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[0.76rem] text-[var(--muted)] sm:mb-3">
      <div className="flex min-w-0 flex-1 items-center">
        {statusTag && (
          <span className="text-[0.74rem] font-medium capitalize text-[var(--accent-strong)]">
            {statusTag}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {canToggleVowels && (
          <button
            type="button"
            onClick={onToggleVowels}
            className={`inline-flex min-h-[34px] items-center rounded-[10px] border px-3 text-[0.76rem] font-medium transition-colors sm:min-h-[32px] ${
              showFullHarakatPeek
                ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                : "border-white/[0.08] bg-white/[0.03] text-[var(--text-soft)] hover:border-white/[0.15] hover:bg-white/[0.06] hover:text-[var(--text)]"
            }`}
            title="Toggle vowel marks (V)"
          >
            {showFullHarakatPeek ? "Hide vowels" : "Vowels"}
          </button>
        )}
        {canHint && (
          <button
            type="button"
            onClick={onAdvanceHint}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[10px] border px-3 text-[0.76rem] font-medium transition-colors sm:min-h-[32px] ${
              hintLevel > 0
                ? "border-white/[0.14] bg-white/[0.06] text-[var(--text)]"
                : "border-white/[0.08] bg-white/[0.03] text-[var(--muted)] hover:border-white/[0.15] hover:bg-white/[0.06] hover:text-[var(--text-soft)]"
            }`}
            title="Show hint (?)"
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {hintLevel === 0 ? "Hint" : hintLevel === 1 ? "More" : hintLevel === 2 ? "Reveal" : "Shown"}
            </span>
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
      ((current.kind === "register_swap" || current.kind === "verb_drill") &&
        !current.options?.length));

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

  const scheduleLabel = feedback.syncing
    ? "Saving…"
    : feedback.nextDueDays > 0
      ? `Next in ${feedback.nextDueDays}d`
      : !feedback.wasCorrect
        ? "Retry queued"
        : "Due soon";

  return (
    <div
      className={`w-full max-w-[44rem] rounded-[18px] px-4 py-3.5 sm:px-5 sm:py-4 ${
        reducedMotion ? "" : "animate-fade-up"
      } max-h-[68dvh] overflow-y-auto ${
        feedback.wasCorrect
          ? "feedback-panel-ok"
          : isIntroStage
            ? "feedback-panel-warn"
            : "feedback-panel-err"
      }`}
    >
      {/* Clean primary row: verdict + target + audio + matched Details / Continue */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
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
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-[0.98rem] font-semibold leading-tight text-[var(--text)]">
                {shortTitle}
              </span>
              <span className="text-[0.76rem] font-medium tabular-nums text-[var(--muted)]">
                {scheduleLabel}
              </span>
              {remedialAdded && (
                <span className="text-[0.74rem] font-medium text-[var(--warn)]">
                  · repair next
                </span>
              )}
            </div>

            {/* Target word + 1-tap audio + translit/meaning on one crisp line */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.86rem]">
              <span
                className={`${
                  dir === "rtl" ? "arabic-inline text-[1.16rem]" : "target-inline text-[1.02rem]"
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
                    <span className="font-medium text-[var(--text-soft)]">
                      {current.expectedTranslit[0]}
                    </span>
                    {" · "}
                  </>
                ) : null}
                {current.expectedEn}
              </span>
            </div>

            {/* Un-collapsed critical miss feedback: error tag title + concise explanation + tip visible immediately */}
            {!feedback.wasCorrect && feedback.diagnosis?.tag && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.78rem]">
                <span className="font-semibold text-[var(--error-strong)]">
                  <BidiText
                    text={friendlyErrorTag(feedback.diagnosis.tag, dialectId)}
                    dir={dir}
                  />
                </span>
                {feedback.diagnosis.title && (
                  <span className="text-[var(--muted)]">
                    · <BidiText text={feedback.diagnosis.title} dir={dir} />
                  </span>
                )}
              </div>
            )}

            {/* At most 1 concise explanation line on misses / soft notes */}
            {oneLineExplanation && (
              <p className="m-0 mt-1 line-clamp-2 text-[0.82rem] leading-snug text-[var(--text-soft)]">
                <BidiText text={oneLineExplanation} dir={dir} />
              </p>
            )}

            {!feedback.wasCorrect && current.memoryTip && (
              <p className="m-0 mt-1 line-clamp-2 text-[0.78rem] leading-snug text-[var(--note)]">
                Tip: <BidiText text={current.memoryTip} dir={dir} />
              </p>
            )}
          </div>
        </div>

        {/* Actions: Details matched to Continue height, radius, and polish */}
        <div className="flex shrink-0 items-center gap-2.5">
          {hasSecondaryDetails && (
            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-[12px] border border-[var(--border-strong)] bg-[rgba(245,241,234,0.045)] px-4 text-[0.88rem] font-medium text-[var(--text-soft)] shadow-[inset_0_1px_0_rgba(245,241,234,0.08)] transition-colors hover:border-[var(--border-hover)] hover:bg-[rgba(245,241,234,0.08)] hover:text-[var(--text)] active:scale-[0.985]"
            >
              <span>Details</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  detailsOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
          {onContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="button button--primary min-h-[48px] flex-1 rounded-[12px] px-5 text-[0.9rem] font-semibold sm:flex-none sm:min-w-[9.5rem]"
            >
              {continueLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable secondary details drawer */}
      {detailsOpen && hasSecondaryDetails && (
        <div className="mt-3.5 space-y-2.5 border-t border-white/[0.08] pt-3 text-[0.82rem]">
          {!feedback.wasCorrect && feedback.diagnosis?.tag && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-medium text-[var(--text-soft)]">
                <BidiText
                  text={friendlyErrorTag(feedback.diagnosis.tag, dialectId)}
                  dir={dir}
                />
              </span>
              {feedback.diagnosis.title && (
                <span className="text-[var(--muted)]">
                  <BidiText text={feedback.diagnosis.title} dir={dir} />
                </span>
              )}
            </div>
          )}

          {current.memoryTip && !feedback.wasCorrect && (
            <p className="m-0 text-[0.8rem] text-[var(--note)]">
              Tip: <BidiText text={current.memoryTip} dir={dir} />
            </p>
          )}

          {feedback.coachingQuotaBlocked && (
            <p className="m-0 text-[0.78rem] text-[var(--muted)]">
              Extra coaching is paused for today — here&apos;s the quick rule note instead.
            </p>
          )}

          {current.exampleAr && (
            <div className="rounded-[12px] border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`${
                    dir === "rtl" ? "arabic-reading text-[1.08rem]" : "target-reading text-[0.98rem]"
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
            <div className="rounded-[12px] border border-white/[0.07] border-l-2 border-l-[var(--accent)] bg-white/[0.03] p-3.5 text-[0.82rem]">
              <div className="font-semibold text-[var(--text)]">
                <BidiText text={deepCoach.ruleTitle} dir={dir} />
              </div>
              <p className="m-0 mt-1 text-[var(--text-soft)]">
                <BidiText text={deepCoach.whyWrong} dir={dir} />
              </p>
              {deepCoach.memoryHook && (
                <p className="m-0 mt-1 text-[0.78rem] text-[var(--note)]">
                  Hook: <BidiText text={deepCoach.memoryHook} dir={dir} />
                </p>
              )}
            </div>
          )}

          {coachError && (
            <p className="m-0 text-[0.78rem] text-[var(--warn)]">{coachError}</p>
          )}

          {!feedback.wasCorrect && (
            <div className="flex flex-wrap justify-end gap-2">
              {!deepCoach && (
                <button
                  type="button"
                  disabled={coachLoading}
                  onClick={onExplainRule}
                  className="button button--accent button--small min-h-[2.5rem] rounded-[10px] sm:min-h-[2.15rem]"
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
                  className="button button--ghost button--small min-h-[2.5rem] rounded-[10px] sm:min-h-[2.15rem]"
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
