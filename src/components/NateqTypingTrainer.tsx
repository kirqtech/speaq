"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Eraser,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import { getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import {
  buildAcceptedArabizi,
  matchArabiziInput,
  matchArabicScript,
  normalizeArabicForComparison,
  stripArabicDiacritics,
} from "@/lib/arabic/translit";
import type { ExerciseItem } from "@/lib/engine/types";
import type { UserPrefsDTO } from "@/lib/types-client";
import { InvisibleInk } from "./InvisibleInk";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";
import { useFocusTrap } from "@/hooks/useFocusTrap";

export interface NateqTypingTrainerProps {
  sessionId: string | null;
  title: string;
  dialectId: TrackId;
  mode: string;
  exercises: ExerciseItem[];
  prefs: UserPrefsDTO;
  onExit: () => void;
  onCompleted: () => void;
  onInspectWord?: (word: string) => void;
}

type ScriptMode = "latin" | "arabic";
type HarakatToggle = "full" | "plain";

interface ArabicUnit {
  letter: string;
  key: string;
  isSpace: boolean;
  joinPrev: boolean;
  joinNext: boolean;
}

interface ReviewEntry {
  exercise: ExerciseItem;
  userAnswer: string;
  wasCorrect: boolean;
  hadError: boolean;
  responseMs: number;
  accepted: string[];
}

interface CompletedFeedbackPill {
  arabic: string;
  en: string;
  dialectId: TrackId;
  notes?: string | null;
}

const ZWJ = "\u200D";
const ARABIC_CHAR_RE = /[\u0621-\u064A\u066E-\u0674\u0679-\u06D3\u06FA-\u06FF]/;
const DIACRITIC_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF]/;
const RIGHT_ONLY_JOINERS = new Set([
  "\u0621", "\u0622", "\u0623", "\u0624", "\u0625", "\u0627", "\u0629",
  "\u062F", "\u0630", "\u0631", "\u0632", "\u0648", "\u0649", "\u0671", "\u0698",
]);
const LETTER_FOLD: Record<string, string> = {
  "\u0622": "\u0627",
  "\u0623": "\u0627",
  "\u0625": "\u0627",
  "\u0671": "\u0627",
  "\u0624": "\u0648",
  "\u0626": "\u064A",
  "\u0649": "\u064A",
  "\u0629": "\u0647",
  "\u06CC": "\u064A",
  "\u06A9": "\u0643",
};

const SEGMENTER =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("ar", { granularity: "grapheme" })
    : null;

function splitGraphemes(text: string): string[] {
  if (!SEGMENTER) return Array.from(text);
  return Array.from(SEGMENTER.segment(text), (part) => part.segment);
}

function foldArabicLetter(letter: string): string {
  return (LETTER_FOLD[letter] ?? letter).normalize("NFC");
}

function canJoinArabic(prevLetter: string, nextLetter: string): boolean {
  const prevJoinsLeft = ARABIC_CHAR_RE.test(prevLetter) && !RIGHT_ONLY_JOINERS.has(prevLetter);
  const nextJoinsRight = ARABIC_CHAR_RE.test(nextLetter) && nextLetter !== "\u0621";
  return prevJoinsLeft && nextJoinsRight;
}

/** Port of NateqTranslit.arabicLetterUnits for connected cursive span highlighting. */
function buildArabicUnits(text: string): ArabicUnit[] {
  const clusters = splitGraphemes(text || "");
  const units: ArabicUnit[] = [];
  let prevCluster = "";

  for (const cluster of clusters) {
    if (/^\s+$/.test(cluster)) {
      if (units.length > 0 && !units[units.length - 1]!.isSpace) {
        units.push({ letter: " ", key: " ", isSpace: true, joinPrev: false, joinNext: false });
      }
      prevCluster = " ";
      continue;
    }

    const letters = Array.from(cluster).filter((ch) => ARABIC_CHAR_RE.test(ch));
    if (!letters.length) {
      prevCluster = "";
      continue;
    }

    for (const letter of letters) {
      // Skip silent alif following tanween fathatan (e.g., كِتَابًا)
      if (letter === "\u0627" && prevCluster.includes("\u064B")) continue;
      units.push({ letter, key: foldArabicLetter(letter), isSpace: false, joinPrev: false, joinNext: false });
    }
    prevCluster = cluster;
  }

  for (let i = 0; i < units.length; i += 1) {
    const unit = units[i]!;
    if (unit.isSpace) continue;
    const prev = i > 0 && !units[i - 1]!.isSpace ? units[i - 1]!.letter : "";
    const next = i < units.length - 1 && !units[i + 1]!.isSpace ? units[i + 1]!.letter : "";
    unit.joinPrev = prev ? canJoinArabic(prev, unit.letter) : false;
    unit.joinNext = next ? canJoinArabic(unit.letter, next) : false;
  }

  return units;
}

function normalizeArabicKey(piece: string): string {
  if (piece === " " || piece === "\u00A0") return " ";
  const letters = Array.from(piece).filter((ch) => ARABIC_CHAR_RE.test(ch));
  if (!letters.length) return "";
  return foldArabicLetter(letters[0]!);
}

function isTypableChar(ch: string, scriptMode: ScriptMode): boolean {
  if (ch === " " || ch === "\u00A0") return true;
  if (scriptMode === "arabic") {
    return ARABIC_CHAR_RE.test(ch) || DIACRITIC_RE.test(ch);
  }
  return /^[A-Za-z0-9' -]$/.test(ch);
}

function formatLiveTime(ms: number): string {
  if (!ms || ms < 0) return "0s";
  const totalSeconds = Math.floor(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatResultTime(ms: number): string {
  if (!ms || ms < 0) return "0s";
  const seconds = ms / 1000;
  if (seconds < 60) {
    return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function computeConsistency(times: number[]): number {
  if (times.length < 3) return 100;
  const deltas: number[] = [];
  for (let i = 1; i < times.length; i += 1) {
    const delta = times[i]! - times[i - 1]!;
    if (delta > 0 && delta < 2200) deltas.push(delta);
  }
  if (deltas.length < 2) return 100;
  const mean = deltas.reduce((acc, v) => acc + v, 0) / deltas.length;
  if (mean <= 0) return 100;
  const variance = deltas.reduce((acc, v) => acc + (v - mean) ** 2, 0) / deltas.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.min(1, cv)))));
}

function getWordDisplay(item: ExerciseItem, harakat: HarakatToggle): string {
  if (harakat === "plain") {
    return item.expectedPlain || item.promptArabicPlain || stripArabicDiacritics(item.expectedArabic);
  }
  return item.promptArabicFull || item.promptArabic || item.expectedArabic;
}

export function NateqTypingTrainer({
  sessionId,
  title,
  dialectId,
  mode,
  exercises: initialExercises,
  prefs,
  onExit,
  onCompleted,
  onInspectWord,
}: NateqTypingTrainerProps) {
  const [roundExercises, setRoundExercises] = useState<ExerciseItem[]>(initialExercises);
  const [isRepeatRound, setIsRepeatRound] = useState(false);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"ready" | "running" | "finished">("ready");

  const [scriptMode, setScriptMode] = useState<ScriptMode>(prefs.scriptMode === "arabic" ? "arabic" : "latin");
  const [harakatMode, setHarakatMode] = useState<HarakatToggle>(
    mode === "reading_plain" ? "plain" : prefs.harakatMode === "plain" ? "plain" : "full"
  );
  const [teachPreviewDismissedIds, setTeachPreviewDismissedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [inkEnabled, setInkEnabled] = useState(prefs.invisibleInkDefault);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [inkPeek, setInkPeek] = useState(false);

  const [typedInput, setTypedInput] = useState("");
  const [isFocused, setIsFocused] = useState(true);
  const [errorFlashKey, setErrorFlashKey] = useState(0);
  const [hintState, setHintState] = useState<{ visible: boolean; auto: boolean }>({
    visible: false,
    auto: false,
  });
  const [reviewLine, setReviewLine] = useState<{
    arabic: string;
    target: string;
    isArabic: boolean;
    meaning: string;
  } | null>(null);
  const [feedbackPill, setFeedbackPill] = useState<CompletedFeedbackPill | null>(null);
  const [feedbackVisible, setFeedbackVisible] = useState(false);

  // Live typing stats matching Nateq
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [correctWords, setCorrectWords] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finalMetrics, setFinalMetrics] = useState<{
    wpm: number;
    accuracy: number;
    consistency: number;
    durationMs: number;
    bestStreak: number;
    correctWords: number;
    totalWords: number;
  } | null>(null);
  const [reviewLog, setReviewLog] = useState<ReviewEntry[]>([]);
  const [reviewTab, setReviewTab] = useState<"mistakes" | "all">("mistakes");
  const [gateResult, setGateResult] = useState<{ passed: boolean; required: number } | null>(null);
  const [syncWarning, setSyncWarning] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const resultsDialogRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number | null>(null);
  const endTimeRef = useRef<number | null>(null);
  const cardStartTimeRef = useRef<number>(Date.now());
  const keystrokeTimesRef = useRef<number[]>([]);
  const wordErrorCountRef = useRef<number>(0);
  const wordHadErrorRef = useRef<boolean>(false);
  const wordUsedHintRef = useRef<boolean>(false);
  const wordHintLevelRef = useRef<0 | 1 | 2 | 3>(0);
  const wordReportedRef = useRef<boolean>(false);
  const hintTimerRef = useRef<number | null>(null);
  const inkPeekTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const reviewTimerRef = useRef<number | null>(null);
  const resultsTabAtRef = useRef<number>(0);
  const autoAdvanceLockRef = useRef<boolean>(false);

  const current = roundExercises[index];
  const showingTeachPreview = Boolean(
    current && current.kind === "teach_card" && !teachPreviewDismissedIds.has(current.id)
  );
  const upcomingWords = useMemo(
    () => roundExercises.slice(index + 1, index + 7),
    [roundExercises, index]
  );

  const focusInput = useCallback(() => {
    if (status === "finished") return;
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, [status]);

  useFocusTrap(resultsDialogRef, status === "finished" && Boolean(finalMetrics));

  useEffect(() => {
    if (!optionsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setOptionsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOptionsOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [optionsOpen]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      if (inkPeekTimerRef.current) window.clearTimeout(inkPeekTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      if (reviewTimerRef.current) window.clearTimeout(reviewTimerRef.current);
    };
  }, []);

  // Auto-focus hidden input whenever round starts/restarts or word advances
  useEffect(() => {
    if (status !== "finished") {
      focusInput();
    }
  }, [status, index, focusInput]);

  // Live timer tick
  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => {
      if (startTimeRef.current != null) {
        setElapsedMs(performance.now() - startTimeRef.current);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [status]);

  // Precompute Arabic cursive units & accepted Latin solutions for active word (0ms per-keystroke!)
  const arabicUnits = useMemo(
    () => (current ? buildArabicUnits(current.expectedArabic) : []),
    [current]
  );

  const canonicalTranslit = useMemo(() => {
    if (!current) return "";
    return current.expectedTranslit[0] || current.promptTranslit || "";
  }, [current]);

  const arabicDialect: DialectId = dialectId === "shami" ? "shami" : "algerian";
  const acceptedSolutions = useMemo(() => {
    if (!current) return [];
    return buildAcceptedArabizi(
      current.expectedArabic,
      current.expectedTranslit,
      arabicDialect,
      prefs.arabiziSettings
    ).slice(0, 8);
  }, [current, arabicDialect, prefs.arabiziSettings]);

  const liveMatch = useMemo(() => {
    if (!current) return null;
    if (scriptMode === "arabic") {
      return matchArabicScript(current.expectedArabic, typedInput);
    }
    return matchArabiziInput(
      current.expectedArabic,
      current.expectedTranslit,
      typedInput,
      arabicDialect,
      prefs.arabiziSettings,
      true
    );
  }, [current, scriptMode, typedInput, arabicDialect, prefs.arabiziSettings]);

  // Arabic letter-by-letter display alignment matching Nateq's renderArabicInput
  const arabicRenderState = useMemo(() => {
    const raw = typedInput.replace(/^[ \t]+/, "").replace(/[ \t]+/g, " ");
    const typed = splitGraphemes(raw);
    const keys = typed.map(normalizeArabicKey).filter((k) => k.length > 0);
    let matched = 0;
    while (
      matched < keys.length &&
      matched < arabicUnits.length &&
      keys[matched] === arabicUnits[matched]!.key
    ) {
      matched += 1;
    }
    const extra = typed.slice(arabicUnits.length);
    return { typed, matched, extra, keys };
  }, [typedInput, arabicUnits]);

  const isMultiWordTarget = useMemo(() => {
    if (!current) return false;
    if (scriptMode === "arabic") {
      return arabicUnits.some((u) => u.isSpace);
    }
    const candidate = liveMatch?.target || canonicalTranslit;
    return /\S\s+\S/.test(candidate);
  }, [current, scriptMode, arabicUnits, liveMatch?.target, canonicalTranslit]);

  const hideHint = useCallback(() => {
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintState((prev) => (prev.visible ? { visible: false, auto: false } : prev));
  }, []);

  const showHint = useCallback(
    (auto: boolean) => {
      if (!current || status === "finished") return;
      wordUsedHintRef.current = true;
      // Keep Nateq hints at level 1 (manual nudge) or 2 (auto-hint) so they don't escalate to Rating.Again (level 3)
      const nextLevel: 1 | 2 = auto ? 2 : 1;
      if (nextLevel > wordHintLevelRef.current) {
        wordHintLevelRef.current = nextLevel;
      }
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
      setHintState({ visible: true, auto });

      if (inkEnabled) {
        setInkPeek(true);
        if (inkPeekTimerRef.current) window.clearTimeout(inkPeekTimerRef.current);
        inkPeekTimerRef.current = window.setTimeout(() => setInkPeek(false), 1600);
      }

      if (!auto) {
        hintTimerRef.current = window.setTimeout(() => {
          setHintState({ visible: false, auto: false });
          hintTimerRef.current = null;
        }, 1800);
      }
    },
    [current, status, inkEnabled]
  );

  const flashError = useCallback(() => {
    setErrorFlashKey((k) => k + 1);
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(20);
      } catch {
        // Vibration unavailable on desktop browsers
      }
    }
  }, []);

  const showWordFeedbackPill = useCallback((item: ExerciseItem) => {
    setFeedbackPill({
      arabic: item.expectedArabic,
      en: item.expectedEn || item.promptEn || "",
      dialectId: item.dialectId,
      notes: item.regionNote ?? item.grammarNote ?? null,
    });
    setFeedbackVisible(true);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackVisible(false);
    }, 2400);
  }, []);

  const showReviewBanner = useCallback(
    (item: ExerciseItem) => {
      const target =
        scriptMode === "arabic"
          ? normalizeArabicForComparison(item.expectedArabic)
          : item.expectedTranslit[0] || item.promptTranslit || "";
      setReviewLine({
        arabic: getWordDisplay(item, harakatMode),
        target,
        isArabic: scriptMode === "arabic",
        meaning: item.expectedEn || item.promptEn || "",
      });
      if (reviewTimerRef.current) window.clearTimeout(reviewTimerRef.current);
      reviewTimerRef.current = window.setTimeout(() => {
        setReviewLine(null);
        reviewTimerRef.current = null;
      }, 3400);
    },
    [scriptMode, harakatMode]
  );

  const fireAnswerInBackground = useCallback(
    (
      item: ExerciseItem,
      userInput: string,
      responseMs: number,
      usedHint: boolean,
      hintLevelUsed: 0 | 1 | 2 | 3
    ) => {
      const kind = scriptMode === "arabic" ? "type_arabic" : "type_arabizi";
      const skill =
        scriptMode === "arabic" || harakatMode === "plain" ? "reading_plain" : item.skill;

      void fetch("/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId,
          lexemeId: item.lexemeId,
          exerciseKind: kind,
          skill,
          userInput,
          expectedArabic: item.expectedArabic,
          expectedPlain: item.expectedPlain,
          expectedTranslit: item.expectedTranslit,
          expectedEn: item.expectedEn,
          usedHint,
          hintLevelUsed,
          stageNumber: item.kind === "teach_card" ? 1 : 2,
          responseMs: Math.max(150, Math.min(300000, Math.round(responseMs))),
          allowAiJudge: false,
        }),
      })
        .then((res) => {
          if (!res.ok) setSyncWarning(true);
        })
        .catch(() => {
          setSyncWarning(true);
        });
    },
    [scriptMode, harakatMode, dialectId]
  );

  const finishRound = useCallback(
    (
      nextLog: ReviewEntry[],
      nextTotalKeys: number,
      nextCorrectKeys: number,
      nextBestStreak: number,
      nextCorrectWords: number
    ) => {
      const now = performance.now();
      endTimeRef.current = now;
      const start = startTimeRef.current ?? now;
      const durationMs = Math.max(0, now - start);
      const minutes = Math.max(durationMs / 60000, 1 / 60);
      const wpm = Math.min(999, Math.round(nextCorrectKeys / 5 / minutes));
      const accuracy =
        nextTotalKeys > 0 ? Math.round((nextCorrectKeys / nextTotalKeys) * 100) : 0;
      const consistency = computeConsistency(keystrokeTimesRef.current);
      const avgResponseMs = nextLog.length
        ? Math.round(nextLog.reduce((sum, entry) => sum + entry.responseMs, 0) / nextLog.length)
        : 0;

      setElapsedMs(durationMs);
      setStatus("finished");
      setReviewLine(null);
      hideHint();
      setInkPeek(false);
      setFinalMetrics({
        wpm,
        accuracy,
        consistency,
        durationMs,
        bestStreak: nextBestStreak,
        correctWords: nextCorrectWords,
        totalWords: roundExercises.length,
      });

      const hasMistakes = nextLog.some((r) => !r.wasCorrect || r.hadError);
      setReviewTab(hasMistakes ? "mistakes" : "all");

      // Fire /api/session/complete cleanly in background
      void fetch("/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: isRepeatRound ? null : sessionId,
          dialectId,
          mode,
          cardsSeen: roundExercises.length,
          cardsCorrect: nextCorrectWords,
          avgResponseMs,
          wpm,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            setSyncWarning(true);
            return;
          }
          const data = await res.json();
          setGateResult({
            passed: Boolean(data.passed),
            required: Number(data.requiredAccuracyPct ?? 75),
          });
          onCompleted();
        })
        .catch(() => {
          setSyncWarning(true);
        });
    },
    [roundExercises.length, isRepeatRound, sessionId, dialectId, mode, hideHint, onCompleted]
  );

  const advanceWord = useCallback(
    (
      item: ExerciseItem,
      submittedInput: string,
      wasCorrect: boolean,
      totalKeysSnapshot: number,
      correctKeysSnapshot: number
    ) => {
      const responseMs = Math.max(150, Date.now() - cardStartTimeRef.current);
      const hadError = wordHadErrorRef.current || !wasCorrect;
      const usedHint = wordUsedHintRef.current;

      // Record answer asynchronously ONLY if we haven't already reported this word attempt
      if (!wordReportedRef.current) {
        wordReportedRef.current = true;
        fireAnswerInBackground(
          item,
          submittedInput,
          responseMs,
          usedHint,
          wordHintLevelRef.current
        );
      }

      const entry: ReviewEntry = {
        exercise: item,
        userAnswer: submittedInput,
        wasCorrect: wasCorrect && !wordHadErrorRef.current,
        hadError,
        responseMs,
        accepted:
          scriptMode === "arabic"
            ? [normalizeArabicForComparison(item.expectedArabic)]
            : acceptedSolutions,
      };

      const cleanFirstTry = wasCorrect && !wordHadErrorRef.current;
      const nextLog = [...reviewLog, entry];
      const nextCompleted = completedCount + 1;
      const nextCorrectWords = correctWords + (cleanFirstTry ? 1 : 0);
      const nextStreak = cleanFirstTry ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestStreak, nextStreak);

      setReviewLog(nextLog);
      setCompletedCount(nextCompleted);
      setCorrectWords(nextCorrectWords);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);

      // Floating meaning feedback pill of the word just completed
      showWordFeedbackPill(item);

      // Reset per-word refs & input immediately (0ms!)
      wordErrorCountRef.current = 0;
      wordHadErrorRef.current = false;
      wordUsedHintRef.current = false;
      wordHintLevelRef.current = 0;
      wordReportedRef.current = false;
      autoAdvanceLockRef.current = false;
      setTypedInput("");
      setInkPeek(false);
      hideHint();
      cardStartTimeRef.current = Date.now();

      if (wasCorrect) {
        if (reviewTimerRef.current) window.clearTimeout(reviewTimerRef.current);
        setReviewLine(null);
      }

      if (index + 1 >= roundExercises.length) {
        finishRound(nextLog, totalKeysSnapshot, correctKeysSnapshot, nextBestStreak, nextCorrectWords);
      } else {
        setIndex((prev) => prev + 1);
      }
    },
    [
      reviewLog,
      completedCount,
      correctWords,
      streak,
      bestStreak,
      index,
      roundExercises.length,
      scriptMode,
      acceptedSolutions,
      fireAnswerInBackground,
      showWordFeedbackPill,
      hideHint,
      finishRound,
    ]
  );

  const ensureStarted = useCallback(() => {
    if (status === "ready") {
      startTimeRef.current = performance.now();
      cardStartTimeRef.current = Date.now();
      setStatus("running");
    }
  }, [status]);

  const applyNewInput = useCallback(
    (nextRaw: string) => {
      if (!current || status === "finished") return;

      // Typing `?` directly pops the floating hint tooltip without inserting `?`
      if (nextRaw.includes("?")) {
        showHint(false);
        return;
      }

      ensureStarted();

      // Handle backspace / deletion cleanly (preserves totalKeystrokes so typos still count!)
      if (nextRaw.length < typedInput.length) {
        setTypedInput(nextRaw);
        wordErrorCountRef.current = 0;
        hideHint();
        return;
      }

      // Filter added characters so only valid characters for the active script enter
      const isAppend = nextRaw.startsWith(typedInput);
      const added = isAppend ? nextRaw.slice(typedInput.length) : nextRaw;
      const validAdded = Array.from(added)
        .filter((ch) => isTypableChar(ch, scriptMode))
        .join("");

      if (!validAdded) return;

      const candidate = isAppend ? typedInput + validAdded : validAdded;
      const addedCount = isAppend ? validAdded.length : Math.max(1, validAdded.length - typedInput.length);
      const now = performance.now();
      keystrokeTimesRef.current.push(now);

      const match =
        scriptMode === "arabic"
          ? matchArabicScript(current.expectedArabic, candidate)
          : matchArabiziInput(
              current.expectedArabic,
              current.expectedTranslit,
              candidate,
              arabicDialect,
              prefs.arabiziSettings,
              true
            );

      const nextTotal = totalKeystrokes + addedCount;
      let nextCorrect = correctKeystrokes;
      let triggerAutoHint = false;

      if (match.validPrefix) {
        nextCorrect += addedCount;
        wordErrorCountRef.current = 0;
        hideHint();
      } else {
        wordHadErrorRef.current = true;
        wordErrorCountRef.current += 1;
        setStreak(0);
        flashError();
        if (wordErrorCountRef.current >= 3) {
          triggerAutoHint = true;
        }
      }

      setTotalKeystrokes(nextTotal);
      setCorrectKeystrokes(nextCorrect);
      setTypedInput(candidate);

      if (triggerAutoHint) {
        showHint(true);
      }

      // Optional instant auto-advance on exact match
      if (autoAdvance && match.complete && !autoAdvanceLockRef.current) {
        autoAdvanceLockRef.current = true;
        advanceWord(current, candidate.trim(), true, nextTotal, nextCorrect);
      }
    },
    [
      current,
      status,
      typedInput,
      scriptMode,
      dialectId,
      prefs.arabiziSettings,
      totalKeystrokes,
      correctKeystrokes,
      autoAdvance,
      ensureStarted,
      showHint,
      hideHint,
      flashError,
      advanceWord,
    ]
  );

  const handleSubmit = useCallback(() => {
    if (!current || status === "finished") return;

    const trimmed = typedInput.trim();
    if (!trimmed) {
      flashError();
      return;
    }

    ensureStarted();

    const match =
      scriptMode === "arabic"
        ? matchArabicScript(current.expectedArabic, trimmed)
        : matchArabiziInput(
            current.expectedArabic,
            current.expectedTranslit,
            trimmed,
            arabicDialect,
            prefs.arabiziSettings,
            true
          );

    const nextTotal = totalKeystrokes + 1;
    if (match.complete) {
      const nextCorrect = correctKeystrokes + 1;
      setTotalKeystrokes(nextTotal);
      setCorrectKeystrokes(nextCorrect);
      advanceWord(current, trimmed, true, nextTotal, nextCorrect);
    } else {
      // Wrong on submit: keep typing, show .review-line, bump error count, auto-hint after 3 misses!
      setTotalKeystrokes(nextTotal);
      wordHadErrorRef.current = true;
      wordErrorCountRef.current += 1;
      setStreak(0);
      flashError();
      showReviewBanner(current);
      if (wordErrorCountRef.current >= 3) {
        showHint(true);
      }
      if (!wordReportedRef.current) {
        wordReportedRef.current = true;
        const responseMs = Math.max(150, Date.now() - cardStartTimeRef.current);
        fireAnswerInBackground(
          current,
          trimmed,
          responseMs,
          wordUsedHintRef.current,
          wordHintLevelRef.current
        );
      }
    }
  }, [
    current,
    status,
    typedInput,
    scriptMode,
    dialectId,
    prefs.arabiziSettings,
    totalKeystrokes,
    correctKeystrokes,
    ensureStarted,
    flashError,
    advanceWord,
    showReviewBanner,
    showHint,
    fireAnswerInBackground,
  ]);

  const handleSpacePress = useCallback(() => {
    if (!current || status === "finished") return;
    if (!typedInput.length) {
      flashError();
      return;
    }

    // For multi-word phrases, allow Space to insert internal word boundary until all words are entered
    if (isMultiWordTarget && liveMatch && !liveMatch.complete) {
      const targetSpaces =
        scriptMode === "arabic"
          ? arabicUnits.filter((u) => u.isSpace).length
          : ((liveMatch.target || canonicalTranslit).match(/\s+/g) || []).length;
      const currentSpaces = (typedInput.match(/\s+/g) || []).length;
      const endsWithSpace = /\s$/.test(typedInput);
      if (currentSpaces < targetSpaces) {
        if (!endsWithSpace) {
          applyNewInput(typedInput + " ");
        }
        return;
      }
    }

    handleSubmit();
  }, [
    current,
    status,
    typedInput,
    isMultiWordTarget,
    liveMatch,
    scriptMode,
    arabicUnits,
    canonicalTranslit,
    flashError,
    applyNewInput,
    handleSubmit,
  ]);

  const handleSkipWord = useCallback(() => {
    if (!current || status === "finished") return;
    ensureStarted();
    const submitted = typedInput.trim() || "(skipped)";
    advanceWord(current, submitted, false, totalKeystrokes + 1, correctKeystrokes);
    setTotalKeystrokes((t) => t + 1);
  }, [current, status, typedInput, totalKeystrokes, correctKeystrokes, ensureStarted, advanceWord]);

  const clearCurrentInput = useCallback(() => {
    if (status === "finished") return;
    setTypedInput("");
    wordErrorCountRef.current = 0;
    hideHint();
    focusInput();
  }, [status, hideHint, focusInput]);

  const restartWith = useCallback((items: ExerciseItem[], repeatMode: boolean) => {
    if (!items.length) return;
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    if (inkPeekTimerRef.current) window.clearTimeout(inkPeekTimerRef.current);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    if (reviewTimerRef.current) window.clearTimeout(reviewTimerRef.current);

    startTimeRef.current = null;
    endTimeRef.current = null;
    cardStartTimeRef.current = Date.now();
    keystrokeTimesRef.current = [];
    wordErrorCountRef.current = 0;
    wordHadErrorRef.current = false;
    wordUsedHintRef.current = false;
    wordHintLevelRef.current = 0;
    wordReportedRef.current = false;
    autoAdvanceLockRef.current = false;

    setRoundExercises(items);
    setTeachPreviewDismissedIds(new Set());
    setIsRepeatRound(repeatMode);
    setIndex(0);
    setStatus("ready");
    setTypedInput("");
    setHintState({ visible: false, auto: false });
    setReviewLine(null);
    setFeedbackPill(null);
    setFeedbackVisible(false);
    setInkPeek(false);
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setStreak(0);
    setBestStreak(0);
    setCompletedCount(0);
    setCorrectWords(0);
    setElapsedMs(0);
    setFinalMetrics(null);
    setReviewLog([]);
    setGateResult(null);
    setSyncWarning(false);
  }, []);

  const missedEntries = useMemo(
    () => reviewLog.filter((r) => !r.wasCorrect || r.hadError),
    [reviewLog]
  );

  // Global keyboard shortcuts (Esc exit, Alt+F Invisible Ink, Enter new round / Tab+Enter repeat missed in results)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (optionsOpen) {
          setOptionsOpen(false);
          return;
        }
        onExit();
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setInkEnabled((v) => !v);
        return;
      }

      if (status === "finished") {
        if (e.key === "Enter") {
          const target = e.target as HTMLElement | null;
          if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
            return;
          }
          e.preventDefault();
          const chord = Date.now() - resultsTabAtRef.current <= 1500;
          resultsTabAtRef.current = 0;
          if (chord && missedEntries.length > 0) {
            restartWith(
              missedEntries.map((m) => m.exercise),
              true
            );
          } else {
            restartWith(initialExercises, true);
          }
        }
        return;
      }

      // If user starts typing while focus wandered off the hidden input, pull focus back seamlessly
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === "?") {
          e.preventDefault();
          showHint(false);
          focusInput();
          return;
        }
        if (e.key.length === 1 && isTypableChar(e.key, scriptMode)) {
          focusInput();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [status, optionsOpen, missedEntries, initialExercises, scriptMode, onExit, restartWith, showHint, focusInput]);

  // Live stats calculations
  const liveWpm = useMemo(() => {
    if (status === "ready" || !startTimeRef.current) return null;
    const minutes = Math.max(elapsedMs / 60000, 1 / 60);
    return Math.min(999, Math.round(correctKeystrokes / 5 / minutes));
  }, [status, elapsedMs, correctKeystrokes]);

  const liveAccuracy = useMemo(() => {
    if (totalKeystrokes === 0) return null;
    return Math.round((correctKeystrokes / totalKeystrokes) * 100);
  }, [totalKeystrokes, correctKeystrokes]);

  const progressPct = roundExercises.length
    ? status === "finished"
      ? 100
      : Math.round((completedCount / roundExercises.length) * 100)
    : 0;

  if (!roundExercises.length || !current) {
    return (
      <div className="nateq-stage mx-auto flex w-full max-w-[46rem] flex-col items-center gap-4 p-10 text-center">
        <p className="text-sm text-[var(--muted)]">No typing words loaded for this drill.</p>
        <button type="button" onClick={onExit} className="button button--ghost">
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>
    );
  }

  const displayedArabic = getWordDisplay(current, harakatMode);
  const isVeiled =
    inkEnabled && typedInput.length > 0 && !liveMatch?.complete && !inkPeek && status !== "finished";
  const hintText =
    scriptMode === "arabic"
      ? normalizeArabicForComparison(current.expectedArabic)
      : `hint · ${canonicalTranslit}`;

  const latinTypedPart = liveMatch
    ? liveMatch.validPrefix
      ? typedInput
      : liveMatch.target.slice(0, liveMatch.matched)
    : "";
  const latinErrorPart = liveMatch && !liveMatch.validPrefix ? liveMatch.leftover : "";
  const latinRemaining = liveMatch?.remaining ?? "";

  const visibleReviewItems = reviewTab === "mistakes" ? missedEntries : reviewLog;
  const hasStartedTyping = status !== "ready" || typedInput.length > 0 || completedCount > 0;

  return (
    <div className="mx-auto flex w-full max-w-[54rem] flex-col gap-3.5 py-2 animate-fade-up">
      {/* Top Bar: Exit + Title + Script / collapsed mobile Options */}
      <div className="flex flex-nowrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="glass-pill min-h-[40px] shrink-0 sm:min-h-[2.3rem]"
            title="Exit (Esc)"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
          <span className="hidden truncate text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)] sm:inline">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Script toggle: abc / عربي */}
          <div
            className="inline-flex items-center gap-0.5 rounded-full border border-[var(--mid-border)] bg-[var(--mid-surface)] p-[3px]"
            role="group"
            aria-label="Typing script mode"
          >
            <button
              type="button"
              onClick={() => {
                setScriptMode("latin");
                setTypedInput("");
                hideHint();
                focusInput();
              }}
              className={`min-h-[44px] rounded-full px-3 py-1 text-[11px] font-medium transition sm:min-h-[34px] ${
                scriptMode === "latin"
                  ? "bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_3px_rgba(0,0,0,0.45),inset_0_1px_0_var(--border-strong)]"
                  : "text-[var(--faint)] hover:text-[var(--text-soft)]"
              }`}
            >
              abc
            </button>
            <button
              type="button"
              lang="ar"
              onClick={() => {
                setScriptMode("arabic");
                setTypedInput("");
                hideHint();
                focusInput();
              }}
              className={`arabic-inline min-h-[44px] rounded-full px-3 py-1 text-xs font-medium transition sm:min-h-[34px] ${
                scriptMode === "arabic"
                  ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_3px_rgba(0,0,0,0.45),inset_0_1px_0_var(--border-strong)]"
                  : "text-[var(--faint)] hover:text-[var(--text-soft)]"
              }`}
            >
              عربي
            </button>
          </div>

          {/* Mobile compact Options popover */}
          <div ref={optionsRef} className="relative sm:hidden">
            <button
              type="button"
              onClick={() => setOptionsOpen((v) => !v)}
              aria-expanded={optionsOpen}
              aria-haspopup="menu"
              className={`glass-pill min-h-[40px] px-3 text-[11px] ${
                optionsOpen || harakatMode === "plain" || inkEnabled || autoAdvance
                  ? "border-[var(--accent-line)] text-[var(--accent-strong)]"
                  : ""
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Options</span>
            </button>
            {optionsOpen && (
              <div
                role="menu"
                className="overlay-surface absolute right-0 top-[calc(100%+0.45rem)] z-40 flex w-[13.5rem] flex-col gap-1 rounded-[14px] p-2 animate-fade-up"
              >
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={harakatMode === "plain"}
                  onClick={() => {
                    setHarakatMode((m) => (m === "full" ? "plain" : "full"));
                    setOptionsOpen(false);
                    focusInput();
                  }}
                  className="flex min-h-[44px] items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-left text-[0.8rem] text-[var(--text-soft)] hover:bg-[var(--panel-raised)]"
                >
                  <span>Vowel marks</span>
                  <span className="text-[11px] font-medium text-[var(--accent-strong)]">
                    {harakatMode === "full" ? "Full" : "Plain"}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={inkEnabled}
                  onClick={() => {
                    setInkEnabled((v) => !v);
                    setOptionsOpen(false);
                    focusInput();
                  }}
                  className="flex min-h-[44px] items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-left text-[0.8rem] text-[var(--text-soft)] hover:bg-[var(--panel-raised)]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {inkEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    Flash veil
                  </span>
                  <span className="text-[11px] font-medium text-[var(--accent-strong)]">
                    {inkEnabled ? "On" : "Off"}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={autoAdvance}
                  onClick={() => {
                    setAutoAdvance((v) => !v);
                    setOptionsOpen(false);
                    focusInput();
                  }}
                  className="flex min-h-[44px] items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-left text-[0.8rem] text-[var(--text-soft)] hover:bg-[var(--panel-raised)]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" />
                    Auto-advance
                  </span>
                  <span className="text-[11px] font-medium text-[var(--accent-strong)]">
                    {autoAdvance ? "On" : "Off"}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Desktop inline toggles */}
          <div className="hidden items-center gap-1.5 sm:flex">
            {/* Full / Plain harakat toggle */}
            <button
              type="button"
              onClick={() => {
                setHarakatMode((m) => (m === "full" ? "plain" : "full"));
                focusInput();
              }}
              className={`glass-pill min-h-[2.3rem] text-[11px] ${
                harakatMode === "plain" ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
              }`}
              title="Toggle vowel marks (Full / Plain)"
            >
              {harakatMode === "full" ? "Full" : "Plain"}
            </button>

            {/* Flash / Invisible Ink toggle (Alt+F) */}
            <button
              type="button"
              onClick={() => {
                setInkEnabled((v) => !v);
                focusInput();
              }}
              aria-pressed={inkEnabled}
              className={`glass-pill min-h-[2.3rem] text-[11px] ${
                inkEnabled
                  ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  : ""
              }`}
              title="Flash / Invisible Ink (Alt+F)"
            >
              {inkEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>Flash</span>
              <span className="border-l border-[var(--border)] pl-1.5 text-[10px] opacity-75">
                Alt+F
              </span>
            </button>

            {/* Optional Auto-Advance toggle (default off so Space/Enter matches Nateq muscle memory) */}
            <button
              type="button"
              onClick={() => {
                setAutoAdvance((v) => !v);
                focusInput();
              }}
              aria-pressed={autoAdvance}
              className={`glass-pill min-h-[2.3rem] text-[11px] ${
                autoAdvance ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
              }`}
              title="Auto-advance immediately on exact match (otherwise Space / Enter)"
            >
              <Zap className="h-3 w-3" />
              <span>Auto</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Stats Pill Bar + Calm Hairline Progress Bar */}
      <div className="stats-pill-bar overflow-hidden">
        <div className="grid grid-cols-4 items-center gap-3 px-4 py-2.5 sm:grid-cols-[repeat(4,minmax(3.5rem,auto))_minmax(8rem,1fr)] sm:gap-6 sm:px-5">
          <div className={`flex flex-col transition-opacity duration-200 ${hasStartedTyping ? "" : "opacity-55"}`}>
            <span
              className={`text-lg font-medium tabular-nums leading-tight ${
                liveWpm != null ? "text-[var(--accent-strong)]" : "text-[var(--text-soft)]"
              }`}
            >
              {liveWpm == null ? "-" : liveWpm}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--faint)]">
              WPM
            </span>
          </div>

          <div className={`flex flex-col transition-opacity duration-200 ${hasStartedTyping ? "" : "opacity-55"}`}>
            <span
              className={`text-lg font-medium tabular-nums leading-tight ${
                liveAccuracy == null
                  ? "text-[var(--text-soft)]"
                  : liveAccuracy < 90
                    ? "text-[var(--error-strong)]"
                    : "text-[var(--text)]"
              }`}
            >
              {liveAccuracy == null ? "-" : `${liveAccuracy}%`}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--faint)]">
              Acc
            </span>
          </div>

          <div className={`flex flex-col transition-opacity duration-200 ${hasStartedTyping ? "" : "opacity-55"}`}>
            <span
              className={`text-lg font-medium tabular-nums leading-tight ${
                streak > 0 ? "text-[var(--text)]" : "text-[var(--text-soft)]"
              }`}
            >
              {status === "ready" ? "-" : streak}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--faint)]">
              Streak
            </span>
          </div>

          <div className={`flex flex-col transition-opacity duration-200 ${hasStartedTyping ? "" : "opacity-55"}`}>
            <span className="text-lg font-medium tabular-nums leading-tight text-[var(--text-soft)]">
              {status === "ready" ? "-" : formatLiveTime(elapsedMs)}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.13em] text-[var(--faint)]">
              Time
            </span>
          </div>

          <div className="col-span-4 flex items-center justify-between gap-2 sm:col-span-1 sm:justify-end">
            <span className="text-[11px] tabular-nums text-[var(--muted)]">
              {completedCount} / {roundExercises.length}
            </span>
            {syncWarning && (
              <span
                className="rounded-full border border-[var(--warn-line)] bg-[var(--warn-soft)] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-[var(--warn)]"
                title="Background sync failed for one item"
              >
                offline
              </span>
            )}
          </div>
        </div>

        {/* 2px calm hairline progress bar */}
        <div
          className="relative h-[2px] w-full bg-[var(--border)]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full transition-[width] duration-200 ease-out"
            style={{
              width: `${progressPct}%`,
              background: "linear-gradient(90deg, var(--accent) 0%, var(--accent-strong) 100%)",
            }}
          />
        </div>
      </div>

      {/* Main Typing Stage */}
      <div
        className="nateq-stage relative flex min-h-[22rem] cursor-text flex-col items-center justify-center px-5 py-8 transition-colors focus-within:border-[var(--accent-line)] sm:min-h-[25rem] sm:px-10"
        onClick={focusInput}
      >
        {/* Top-left/right subtle stage metadata */}
        <div className="mb-3 flex w-full items-center justify-between text-[11px] tabular-nums text-[var(--faint)]">
          <span className="uppercase tracking-[0.14em]">
            {index + 1} / {roundExercises.length} · {getTrackMeta(dialectId).shortName.toLowerCase()}
          </span>
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <SpeakButton
              text={current.expectedArabic}
              dialectId={dialectId}
              variant="icon"
              hotkey="alt+s"
              stopPropagation
            />
            <button
              type="button"
              onClick={() => {
                showHint(false);
                focusInput();
              }}
              aria-label="Show hint"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 text-[12px] text-[var(--muted)] transition hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)] sm:min-h-[36px] sm:min-w-[36px]"
              title="Show hint (or type ?)"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={clearCurrentInput}
              disabled={!typedInput.length}
              aria-label="Clear current word"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 text-[12px] text-[var(--muted)] transition hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)] disabled:opacity-35 sm:min-h-[36px] sm:min-w-[36px]"
              title="Clear current word"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            <button
              type="button"
              onClick={handleSkipWord}
              aria-label="Skip word"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 text-[12px] text-[var(--muted)] transition hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)] sm:min-h-[36px] sm:min-w-[36px]"
              title="Skip word"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Arabic Target Word with optional InvisibleInk particle veil */}
        <div className="relative my-3 flex w-full items-center justify-center sm:my-5">
          <InvisibleInk
            text={displayedArabic}
            enabled={inkEnabled && !showingTeachPreview}
            concealed={isVeiled}
            dialect={dialectId}
          >
            <span
              lang="ar"
              dir="rtl"
              className="block text-center font-semibold tracking-normal"
              style={{
                fontFamily: "var(--font-arabic)",
                fontSize:
                  "calc(var(--arabic-sample-size, clamp(2.4rem, 1.5rem + 2.8vw, 3.6rem)) * var(--arabic-scale, 1))",
                lineHeight: 1.65,
              }}
            >
              {displayedArabic}
            </span>
          </InvisibleInk>
        </div>

        {showingTeachPreview ? (
          <div
            className="mt-2 flex w-full max-w-[26rem] flex-col items-center gap-3 rounded-[16px] border border-[var(--accent-line)] bg-[var(--accent-soft)]/50 px-5 py-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-strong)]">
              New word · Preview
            </span>
            {canonicalTranslit && (
              <div className="text-[1rem] font-medium text-[var(--accent-strong)]">
                {canonicalTranslit}
              </div>
            )}
            <div className="text-[1.1rem] font-semibold text-[var(--text)]">
              {current.expectedEn || current.promptEn}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <SpeakButton
                text={current.expectedArabic}
                dialectId={dialectId}
                variant="pill"
                stopPropagation
              />
              <button
                type="button"
                onClick={() => {
                  setTeachPreviewDismissedIds((prev) => {
                    const next = new Set(prev);
                    next.add(current.id);
                    return next;
                  });
                  cardStartTimeRef.current = Date.now();
                  focusInput();
                }}
                className="button button--accent min-h-[40px] px-4"
              >
                Start typing
              </button>
            </div>
          </div>
        ) : (
        <>
        {/* Active Typing Display + Overlaid Transparent Focus Input + Floating `?` Hint Tooltip */}
        <div className="relative mt-7 flex min-h-[3.2rem] w-full items-baseline justify-center sm:mt-9">
          {/* Overlaid transparent input anchors Android/iOS keyboards right to the active prompt */}
          <input
            ref={inputRef}
            type="text"
            value={typedInput}
            onChange={(e) => applyNewInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "?") {
                e.preventDefault();
                showHint(false);
                return;
              }
              if (e.key === " ") {
                e.preventDefault();
                handleSpacePress();
                return;
              }
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
                return;
              }
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            lang={scriptMode === "arabic" ? "ar" : "en"}
            dir={scriptMode === "arabic" ? "rtl" : "ltr"}
            inputMode="text"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-label="Arabic typing input"
            className="absolute inset-0 z-[5] h-full w-full cursor-text border-0 bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-none"
          />

          {/* Floating `?` Hint Tooltip */}
          <div
            className={`prompt-hint ${hintState.visible ? "is-visible" : ""} ${
              hintState.auto ? "is-auto" : ""
            } ${scriptMode === "arabic" ? "is-arabic" : ""}`}
            dir={scriptMode === "arabic" ? "rtl" : "ltr"}
            lang={scriptMode === "arabic" ? "ar" : "en"}
            role="status"
          >
            {hintText}
          </div>

          <div
            key={errorFlashKey}
            dir={scriptMode === "arabic" ? "rtl" : "ltr"}
            lang={scriptMode === "arabic" ? "ar" : "en"}
            style={scriptMode === "arabic" ? { fontFamily: "var(--font-arabic)" } : undefined}
            className={`flex min-h-[1.7em] flex-wrap items-baseline justify-center text-center leading-relaxed ${
              errorFlashKey > 0 ? "animate-word-nudge" : ""
            } ${
              scriptMode === "arabic"
                ? "text-[clamp(1.75rem,1.35rem+1.2vw,2.3rem)] font-semibold tracking-normal"
                : "text-[clamp(1.3rem,1.05rem+0.85vw,1.7rem)] font-medium tracking-[0.06em]"
            }`}
          >
            {scriptMode === "latin" ? (
              <>
                {latinTypedPart && <span className="latin-typed">{latinTypedPart}</span>}
                {latinErrorPart && <span className="latin-error">{latinErrorPart}</span>}
                <span className="caret" aria-hidden="true" />
                {latinRemaining && (
                  <span className="latin-placeholder">
                    {latinRemaining.replace(/[^\s]/g, "_")}
                  </span>
                )}
              </>
            ) : (
              <>
                {arabicUnits.map((unit, i) => {
                  const isTyped = i < arabicRenderState.matched;
                  const isWrong = !isTyped && i < arabicRenderState.typed.length;
                  const cls = [
                    "arabic-letter",
                    unit.isSpace ? "is-space" : "",
                    isTyped ? "is-typed" : isWrong ? "is-wrong" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  const text = unit.isSpace
                    ? " "
                    : `${unit.joinPrev ? ZWJ : ""}${unit.letter}${unit.joinNext ? ZWJ : ""}`;
                  return (
                    <span key={i} className="inline">
                      {i === arabicRenderState.matched && (
                        <span className="caret" aria-hidden="true" />
                      )}
                      <span className={cls} lang="ar">
                        {text}
                      </span>
                    </span>
                  );
                })}
                {arabicRenderState.matched >= arabicUnits.length && (
                  <span className="caret" aria-hidden="true" />
                )}
                {arabicRenderState.extra.map((ch, i) => (
                  <span key={`ex-${i}`} className="arabic-letter is-extra" lang="ar">
                    {ch}
                  </span>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Review Line on wrong submit */}
        {reviewLine && (
          <div className="review-line" role="alert">
            <span className="arabic-inline text-base font-medium text-[var(--error)]" lang="ar" dir="rtl">
              {reviewLine.arabic}
            </span>
            <span>target:</span>
            <code
              className={reviewLine.isArabic ? "arabic-inline text-base text-[var(--text)]" : ""}
              dir={reviewLine.isArabic ? "rtl" : "ltr"}
              lang={reviewLine.isArabic ? "ar" : undefined}
            >
              {reviewLine.target}
            </code>
            {reviewLine.meaning && (
              <span className="text-[var(--text-soft)]">· {reviewLine.meaning}</span>
            )}
          </div>
        )}

        {/* Floating Meaning Feedback Pill (flashes Arabic + EN of word just completed!) */}
        <div className="mt-4 flex min-h-[2.45rem] w-full items-center justify-center">
          <div
            className={`word-feedback-pill ${feedbackVisible && feedbackPill ? "is-visible" : ""}`}
            aria-live="polite"
          >
            {feedbackPill && (
              <>
                <span className="arabic-inline text-sm font-semibold text-[var(--accent-strong)]" lang="ar" dir="rtl">
                  {feedbackPill.arabic}
                </span>
                <span className="text-[13px] font-medium text-[var(--text)]">
                  {feedbackPill.en}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Subtle keyboard legend & focus indicator */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[var(--faint)]">
          <span className="hidden sm:inline">
            <kbd>space</kbd> / <kbd>enter</kbd> submit
          </span>
          <span className="hidden sm:inline">
            <kbd>?</kbd> hint
          </span>
          <span className="hidden sm:inline">
            <kbd>esc</kbd> exit
          </span>
          {!isFocused && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] text-[var(--accent-strong)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              tap to focus
            </span>
          )}
        </div>
        </>
        )}

        {/* Blurred RTL "up next" Word Queue */}
        {upcomingWords.length > 0 && (
          <div className="queue-wrap" style={{ flexWrap: "nowrap", overflow: "hidden" }}>
            <span className="shrink-0 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.14em] text-[var(--faint)]">
              up next
            </span>
            <div
              className="words min-w-0 flex-1 overflow-hidden whitespace-nowrap"
              style={{
                flexWrap: "nowrap",
                overflow: "hidden",
                whiteSpace: "nowrap",
                justifyContent: "flex-start",
                maskImage: "linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)",
                WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)",
              }}
              dir="rtl"
              lang="ar"
            >
              {upcomingWords.map((item) => (
                <span key={item.id} className="queue-item shrink-0 whitespace-nowrap" lang="ar" dir="rtl">
                  {getWordDisplay(item, harakatMode)}
                </span>
              ))}
            </div>
            {roundExercises.length - (index + 1 + upcomingWords.length) > 0 && (
              <span className="shrink-0 whitespace-nowrap text-[11px] tabular-nums text-[var(--faint)]" dir="ltr">
                +{roundExercises.length - (index + 1 + upcomingWords.length)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Nateq Results Dialog */}
      {status === "finished" && finalMetrics && (
        <div
          ref={resultsDialogRef}
          tabIndex={-1}
          className="overlay-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Typing round results"
        >
          <div className="overlay-surface max-h-[92dvh] w-full max-w-[46rem] overflow-y-auto rounded-[var(--radius-lg)] p-5 text-center sm:p-8 animate-fade-up">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
              {title} · {getTrackMeta(dialectId).shortName}
            </p>

            {/* Hero WPM Figure */}
            <div className="mb-4 flex items-baseline justify-center gap-2.5">
              <span
                className="font-normal tabular-nums leading-[0.95] tracking-[-0.05em] text-[var(--accent-strong)]"
                style={{
                  fontSize: "clamp(4rem, 9vw, 6.2rem)",
                }}
              >
                {finalMetrics.wpm}
              </span>
              <span className="text-base font-medium uppercase tracking-[0.06em] text-[var(--accent)]">
                wpm
              </span>
            </div>

            {gateResult && (
              <p className="mb-4 text-xs text-[var(--muted)]">
                {gateResult.passed ? (
                  <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent-strong)]">
                    Passed · {finalMetrics.correctWords} / {finalMetrics.totalWords} clean
                  </span>
                ) : (
                  <span className="rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3 py-1 text-[var(--text-soft)]">
                    {finalMetrics.correctWords} / {finalMetrics.totalWords} clean · target {gateResult.required}%
                  </span>
                )}
              </p>
            )}

            {/* 4 Stat Badges: Accuracy / Consistency / Total Time / Best Streak */}
            <div className="mb-6 grid grid-cols-2 gap-3 border-y border-[var(--border)] py-4 sm:grid-cols-4">
              <div className="nateq-card flex flex-col gap-1 px-3 py-3 text-center">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--faint)]">
                  Accuracy
                </span>
                <strong
                  className={`text-lg font-medium tabular-nums ${
                    finalMetrics.accuracy < 90 ? "text-[var(--error-strong)]" : "text-[var(--text)]"
                  }`}
                >
                  {finalMetrics.accuracy}%
                </strong>
              </div>
              <div className="nateq-card flex flex-col gap-1 px-3 py-3 text-center">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--faint)]">
                  Consistency
                </span>
                <strong className="text-lg font-medium tabular-nums text-[var(--text)]">
                  {finalMetrics.consistency}%
                </strong>
              </div>
              <div className="nateq-card flex flex-col gap-1 px-3 py-3 text-center">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--faint)]">
                  Total Time
                </span>
                <strong className="text-lg font-medium tabular-nums text-[var(--text)]">
                  {formatResultTime(finalMetrics.durationMs)}
                </strong>
              </div>
              <div className="nateq-card flex flex-col gap-1 px-3 py-3 text-center">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--faint)]">
                  Best Streak
                </span>
                <strong className="text-lg font-medium tabular-nums text-[var(--text)]">
                  {finalMetrics.bestStreak}
                </strong>
              </div>
            </div>

            {/* Mistakes vs All Words Review Tabs */}
            <div className="mx-auto mb-6 w-full max-w-[38rem] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-4 text-left">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setReviewTab("mistakes")}
                    className={`min-h-[36px] rounded-full border px-3.5 py-1 text-[12px] font-medium transition ${
                      reviewTab === "mistakes"
                        ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)]"
                        : "border-transparent text-[var(--muted)] hover:bg-[var(--panel-raised)]/60 hover:text-[var(--text-soft)]"
                    }`}
                  >
                    Mistakes{" "}
                    <span className="ml-1 tabular-nums text-[var(--error-strong)]">
                      {missedEntries.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewTab("all")}
                    className={`min-h-[36px] rounded-full border px-3.5 py-1 text-[12px] font-medium transition ${
                      reviewTab === "all"
                        ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)]"
                        : "border-transparent text-[var(--muted)] hover:bg-[var(--panel-raised)]/60 hover:text-[var(--text-soft)]"
                    }`}
                  >
                    All Words{" "}
                    <span className="ml-1 tabular-nums text-[var(--faint)]">
                      {reviewLog.length}
                    </span>
                  </button>
                </div>
                {onInspectWord && (
                  <span className="text-[10px] text-[var(--faint)]">
                    Click Arabic word to inspect
                  </span>
                )}
              </div>

              {visibleReviewItems.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--muted)]">
                  No mistakes — clean sweep!
                </p>
              ) : (
                <ul className="flex max-h-[15rem] flex-col gap-2 overflow-y-auto pr-1">
                  {visibleReviewItems.map((entry, idx) => {
                    const isMissed = !entry.wasCorrect || entry.hadError;
                    return (
                      <li
                        key={`${entry.exercise.id}-${idx}`}
                        className={`flex flex-col gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3 py-2 border-l-[3px] ${
                          isMissed
                            ? "border-l-[var(--error)] bg-gradient-to-r from-[var(--error-soft)] to-transparent"
                            : "border-l-[var(--correct)]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            {onInspectWord ? (
                              <ClickableArabic
                                text={entry.exercise.expectedArabic}
                                onInspect={onInspectWord}
                                className="text-lg font-semibold text-[var(--text)]"
                              />
                            ) : (
                              <span
                                className="arabic-inline text-lg font-semibold text-[var(--text)]"
                                lang="ar"
                                dir="rtl"
                              >
                                {entry.exercise.expectedArabic}
                              </span>
                            )}
                            <span className="text-xs text-[var(--faint)]">→</span>
                            {isMissed && entry.userAnswer && entry.userAnswer !== entry.accepted[0] && (
                              <span className="rounded bg-[var(--error-soft)] px-1.5 py-0.5 text-xs text-[var(--error)] line-through decoration-[var(--error-line)]">
                                {entry.userAnswer}
                              </span>
                            )}
                            <code className="rounded border border-[var(--border)] bg-[var(--panel-raised)] px-1.5 py-0.5 font-sans text-xs text-[var(--text-soft)]">
                              {entry.accepted[0] || entry.exercise.expectedTranslit[0] || entry.exercise.expectedPlain}
                            </code>
                          </div>
                          <span className="text-[10px] tabular-nums text-[var(--faint)]">
                            {(entry.responseMs / 1000).toFixed(1)}s
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-soft)]">
                          <span>{entry.exercise.expectedEn}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Results Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => restartWith(initialExercises, true)}
                className="button button--primary"
              >
                <RotateCcw className="h-4 w-4" />
                <span>New Round</span>
                <kbd className="hidden sm:inline">enter</kbd>
              </button>

              {missedEntries.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    restartWith(
                      missedEntries.map((m) => m.exercise),
                      true
                    )
                  }
                  className="button button--accent"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Repeat Missed ({missedEntries.length})</span>
                </button>
              )}

              <button type="button" onClick={onExit} className="button button--ghost">
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
                <kbd className="hidden sm:inline">esc</kbd>
              </button>
            </div>

            <p className="mt-4 hidden text-[11px] text-[var(--faint)] sm:block">
              {missedEntries.length > 0 ? (
                <>
                  <kbd>enter</kbd> new round · <kbd>tab</kbd>+<kbd>enter</kbd> repeat missed · <kbd>esc</kbd> exit
                </>
              ) : (
                <>
                  <kbd>enter</kbd> new round · <kbd>esc</kbd> exit
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
