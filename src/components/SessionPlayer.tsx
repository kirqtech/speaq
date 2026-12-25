"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import { matchArabiziInput, matchArabicScript } from "@/lib/arabic/translit";
import type { ExerciseItem, ExerciseOption } from "@/lib/engine/types";
import type { UserPrefsDTO } from "@/lib/types-client";
import { InvisibleInk } from "./InvisibleInk";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";

interface DeepCoachState {
  ruleTitle: string;
  whyWrong: string;
  memoryHook: string;
  contrastPair: { wrong: string; right: string; gloss: string };
}

interface AnswerFeedbackState {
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

interface ReviewEntry {
  exercise: ExerciseItem;
  userAnswer: string;
  wasCorrect: boolean;
  explanation?: string;
  isRetry?: boolean;
}

interface WaveInfoDTO {
  batch: number;
  totalBatches: number;
  introducedCount: number;
  totalInSkill: number;
  completesSkillStage1: boolean;
}

function cleanTileDisplay(raw: string, isMorph: boolean): string {
  if (!isMorph) return raw;
  // Strip leading/trailing hyphen spoilers so morpheme chips don't give away slot order
  return raw.replace(/^-+|-+$/g, "").trim() || raw;
}

export function SessionPlayer({
  sessionId: initialSessionId,
  title,
  dialectId,
  mode,
  skillId,
  unitId,
  stageNumber,
  exercises: initialExercises,
  grammarNote,
  waveInfo,
  prefs,
  onExit,
  onCompleted,
  onInspectWord,
}: {
  sessionId: string | null;
  title: string;
  dialectId: DialectId;
  mode: string;
  skillId?: string | null;
  unitId?: string | null;
  stageNumber?: number;
  exercises: ExerciseItem[];
  grammarNote?: {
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
  } | null;
  waveInfo?: WaveInfoDTO | null;
  prefs: UserPrefsDTO;
  onExit: () => void;
  onCompleted: () => void;
  onInspectWord?: (word: string) => void;
}) {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(initialSessionId);
  const [baseExercises, setBaseExercises] = useState<ExerciseItem[]>(initialExercises);
  const [queue, setQueue] = useState<ExerciseItem[]>(initialExercises);
  const [currentIndex, setCurrentIndex] = useState(0);
  const isIntroStage = (stageNumber ?? 2) <= 1;
  const [showGrammarDrawer, setShowGrammarDrawer] = useState(false);

  const [inkEnabled, setInkEnabled] = useState(prefs.invisibleInkDefault);
  const [inkRevealed, setInkRevealed] = useState(false);
  const [showFullHarakatPeek, setShowFullHarakatPeek] = useState(false);
  // Progressive 3-level hint ladder: 0 = hidden, 1 = gentle nudge (free!), 2 = skeleton (free), 3 = full answer (Hard)
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);

  const [typedInput, setTypedInput] = useState("");
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [pickedTileIds, setPickedTileIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [aiChecking, setAiChecking] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedbackState | null>(null);
  const [deepCoach, setDeepCoach] = useState<DeepCoachState | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [remedialAdded, setRemedialAdded] = useState(false);
  const [passedGate, setPassedGate] = useState<{
    passed: boolean;
    required: number;
    waveSavedOnly?: boolean;
  } | null>(null);

  // First-attempt map guarantees retries/remedials NEVER inflate the mastery gate!
  const [firstAttempts, setFirstAttempts] = useState<Map<string, boolean>>(() => new Map());
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [responseTimes, setResponseTimes] = useState<number[]>([]);
  const [reviewLog, setReviewLog] = useState<ReviewEntry[]>([]);
  const [reviewTab, setReviewTab] = useState<"mistakes" | "all">("mistakes");
  const [finished, setFinished] = useState(false);
  const [skillUnlocked, setSkillUnlocked] = useState(false);
  const [sessionStartMs, setSessionStartMs] = useState(() => Date.now());
  const [cardStartTime, setCardStartTime] = useState(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const current = queue[currentIndex];
  const baseKey = (id: string) => id.replace(/:retry$/, "");

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!finished) setElapsedSec(Math.floor((Date.now() - sessionStartMs) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionStartMs, finished]);

  useEffect(() => {
    setCardStartTime(Date.now());
    setTypedInput("");
    setSelectedOptionId(null);
    setPickedTileIds([]);
    setHintLevel(0);
    setInkRevealed(false);
    setShowFullHarakatPeek(false);
    setFeedback(null);
    setDeepCoach(null);
    setCoachError(null);
    setRemedialAdded(false);
    if (
      current &&
      (current.kind === "type_arabizi" ||
        current.kind === "type_arabic" ||
        current.kind === "free_translate")
    ) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [currentIndex, current?.id]);

  const liveMatch = useMemo(() => {
    if (
      !current ||
      (current.kind !== "type_arabizi" &&
        current.kind !== "type_arabic" &&
        current.kind !== "free_translate")
    ) {
      return null;
    }
    if (current.kind === "type_arabic" || /[\u0600-\u06FF]/.test(typedInput)) {
      return matchArabicScript(current.expectedArabic, typedInput);
    }
    return matchArabiziInput(
      current.expectedArabic,
      current.expectedTranslit,
      typedInput,
      dialectId,
      prefs.arabiziSettings,
      true
    );
  }, [current, typedInput, dialectId, prefs.arabiziSettings]);

  const quizTotalCount = useMemo(
    () => baseExercises.filter((e) => e.kind !== "teach_card").length,
    [baseExercises]
  );

  const firstTryCorrect = useMemo(() => {
    let ok = 0;
    for (const v of firstAttempts.values()) if (v) ok += 1;
    return ok;
  }, [firstAttempts]);

  const firstTryCount = firstAttempts.size;
  const accuracyPct = firstTryCount > 0 ? Math.round((firstTryCorrect / firstTryCount) * 100) : 100;

  const advanceHint = useCallback(() => {
    setInkRevealed(true);
    setHintLevel((prev) => (prev >= 3 ? 3 : ((prev + 1) as 0 | 1 | 2 | 3)));
  }, []);

  const finishSession = useCallback(async () => {
    setFinished(true);
    const avgMs = responseTimes.length
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;
    const totalChars = reviewLog
      .filter((r) => r.wasCorrect)
      .reduce((acc, r) => acc + r.exercise.expectedPlain.length, 0);
    const mins = Math.max(0.15, (Date.now() - sessionStartMs) / 60000);
    const wpm = totalChars > 0 ? Math.round(totalChars / 5 / mins) : null;
    const denominator = Math.max(1, quizTotalCount);

    const res = await fetch("/api/session/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: activeSessionId,
        dialectId,
        mode: activeSessionId ? mode : "practice",
        skillId: activeSessionId ? (skillId ?? null) : null,
        unitId: activeSessionId ? (unitId ?? null) : null,
        stageNumber,
        cardsSeen: denominator,
        cardsCorrect: Math.min(denominator, firstTryCorrect),
        avgResponseMs: avgMs,
        wpm,
        waveCompletesStage1: waveInfo ? waveInfo.completesSkillStage1 : true,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSkillUnlocked(Boolean(data.skillUnlocked));
      setPassedGate({
        passed: Boolean(data.passed),
        required: Number(data.requiredAccuracyPct ?? 75),
        waveSavedOnly: Boolean(data.waveSavedOnly),
      });
      onCompleted();
    }
  }, [
    responseTimes,
    reviewLog,
    sessionStartMs,
    activeSessionId,
    dialectId,
    mode,
    skillId,
    unitId,
    stageNumber,
    quizTotalCount,
    firstTryCorrect,
    waveInfo,
    onCompleted,
  ]);

  const submitAnswer = useCallback(
    async (override?: {
      userInput?: string;
      option?: ExerciseOption;
      allowAiJudge?: boolean;
      alreadyKnown?: boolean;
    }) => {
      if (!current || submitting) return;
      const allowAiJudge = Boolean(override?.allowAiJudge);
      if (feedback && !allowAiJudge) return;

      let userInput = override?.userInput ?? "";
      let selectedOptionCorrect: boolean | undefined;
      let selectedTrapReason: string | undefined;

      if (current.kind === "teach_card") {
        userInput = override?.alreadyKnown ? "already_known" : "learned";
        selectedOptionCorrect = true;
      } else if (override?.option) {
        userInput = override.option.arabic ?? override.option.label;
        selectedOptionCorrect = override.option.isCorrect;
        selectedTrapReason = override.option.trapReason;
        setSelectedOptionId(override.option.id);
      } else if (current.kind === "tile_build") {
        const chosen = pickedTileIds
          .map((id) => current.tiles?.find((t) => t.id === id)?.text)
          .filter((t): t is string => Boolean(t));
        userInput = chosen.join(" ");
        if (!userInput) return;
      } else if (current.kind === "morphology_snap") {
        const chosen = pickedTileIds
          .map((id) => current.tiles?.find((t) => t.id === id)?.text)
          .filter((t): t is string => Boolean(t));
        userInput = chosen.join("|");
        if (!chosen.length) return;
      } else if (
        current.kind === "type_arabizi" ||
        current.kind === "type_arabic" ||
        current.kind === "free_translate"
      ) {
        userInput = typedInput.trim();
        if (!userInput) return;
      }

      if (allowAiJudge) setAiChecking(true);
      setSubmitting(true);
      const responseMs = Math.max(250, Date.now() - cardStartTime);
      const isRetryCard =
        current.id.endsWith(":retry") || current.reinforcementSource === "remedial_burst";

      try {
        const res = await fetch("/api/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId,
            lexemeId: current.lexemeId,
            exerciseKind: current.kind,
            skill: current.skill,
            userInput,
            selectedOptionCorrect,
            selectedTrapReason,
            expectedArabic: current.expectedArabic,
            expectedPlain: current.expectedPlain,
            expectedTranslit: current.expectedTranslit,
            expectedEn: current.expectedEn,
            expectedTileOrder: current.expectedTileOrder,
            errorTagTarget: current.morphMeta?.errorTagTarget ?? null,
            stageNumber,
            alreadyKnown: override?.alreadyKnown,
            // Only full answer reveal (level 3) grades as Hard! Gentle nudge/skeleton stays guilt-free!
            usedHint: hintLevel >= 3,
            responseMs,
            allowAiJudge,
            isOverride: allowAiJudge,
          }),
        });
        const data = await res.json();
        if (!res.ok) return;

        if (current.kind === "teach_card") {
          if (currentIndex + 1 >= queue.length) void finishSession();
          else setCurrentIndex((i) => i + 1);
          return;
        }

        setInkRevealed(true);
        setFeedback({
          wasCorrect: data.wasCorrect,
          verdict: data.verdict,
          aiJudged: data.aiJudged,
          softNote: data.softNote ?? null,
          coachingQuotaBlocked: Boolean(data.coachingQuotaBlocked),
          diagnosis: data.diagnosis,
          nextDueDays: data.nextDueDays ?? 0,
          nextHarakatStage: data.nextHarakatStage ?? 0,
          userAnswer: userInput,
        });

        const key = baseKey(current.id);
        if (!allowAiJudge) {
          setResponseTimes((prev) => [...prev, responseMs]);
          setReviewLog((prev) => [
            ...prev,
            {
              exercise: current,
              userAnswer: userInput,
              wasCorrect: data.wasCorrect,
              explanation: data.diagnosis?.explanation,
              isRetry: isRetryCard,
            },
          ]);
          // Record first attempt ONLY on original base quiz items (never retries or remedial drills)
          if (!isRetryCard) {
            setFirstAttempts((prev) => {
              if (prev.has(key)) return prev;
              const next = new Map(prev);
              next.set(key, Boolean(data.wasCorrect));
              return next;
            });
          }
          if (data.wasCorrect) {
            setStreak((s) => {
              const next = s + 1;
              setBestStreak((b) => Math.max(b, next));
              return next;
            });
          } else {
            setStreak(0);
            if (data.remedialDrill && queue.length < baseExercises.length + 6) {
              setQueue((prev) => {
                const copy = [...prev];
                copy.splice(currentIndex + 1, 0, data.remedialDrill as ExerciseItem);
                return copy;
              });
              setRemedialAdded(true);
            } else if (!isRetryCard && queue.length < baseExercises.length + 6) {
              setQueue((prev) => [...prev, { ...current, id: `${current.id}:retry` }]);
            }
          }
        } else if (data.wasCorrect) {
          // Cleanly flip first-attempt score and cancel any queued retry for this item
          setFirstAttempts((prev) => {
            const next = new Map(prev);
            next.set(key, true);
            return next;
          });
          setReviewLog((prev) =>
            prev.map((entry) =>
              entry.exercise.id === current.id ? { ...entry, wasCorrect: true, explanation: undefined } : entry
            )
          );
          setQueue((prev) => prev.filter((item) => item.id !== `${current.id}:retry`));
        }
      } finally {
        setSubmitting(false);
        setAiChecking(false);
      }
    },
    [
      current,
      submitting,
      feedback,
      pickedTileIds,
      typedInput,
      cardStartTime,
      dialectId,
      stageNumber,
      hintLevel,
      currentIndex,
      queue.length,
      baseExercises.length,
      finishSession,
    ]
  );

  const goNext = useCallback(() => {
    setFeedback(null);
    setSelectedOptionId(null);
    setTypedInput("");
    setPickedTileIds([]);
    setHintLevel(0);
    setInkRevealed(false);
    setShowFullHarakatPeek(false);
    setDeepCoach(null);
    setCoachError(null);
    setRemedialAdded(false);
    if (currentIndex + 1 >= queue.length) {
      void finishSession();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, queue.length, finishSession]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === "Escape") {
        onExit();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setInkEnabled((v) => !v);
        return;
      }
      if (e.key === "F1" && grammarNote) {
        e.preventDefault();
        setShowGrammarDrawer((v) => !v);
        return;
      }
      if (e.key === "?" && current && current.kind !== "teach_card" && !feedback) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          advanceHint();
          return;
        }
      }
      if (current?.kind === "teach_card") {
        if (e.repeat || submitting) return;
        const targetTag = (e.target as HTMLElement | null)?.tagName;
        const inField = targetTag === "INPUT" || targetTag === "TEXTAREA";
        if ((e.key === "Enter" || e.key === " ") && !inField && targetTag !== "BUTTON") {
          e.preventDefault();
          void submitAnswer({ alreadyKnown: false });
          return;
        }
        if (
          !e.metaKey &&
          !e.ctrlKey &&
          !e.altKey &&
          e.key.toLowerCase() === "k" &&
          !inField
        ) {
          e.preventDefault();
          void submitAnswer({ alreadyKnown: true });
          return;
        }
      }
      if (
        feedback &&
        (e.key === "Enter" || (e.key === " " && document.activeElement?.tagName !== "INPUT"))
      ) {
        e.preventDefault();
        goNext();
        return;
      }
      if (!feedback && current?.options && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = current.options[idx];
        if (opt && document.activeElement?.tagName !== "INPUT") {
          e.preventDefault();
          void submitAnswer({ option: opt });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, feedback, current, grammarNote, submitting, onExit, goNext, submitAnswer, advanceHint]);

  const progressPct = queue.length
    ? Math.min(100, Math.round(((currentIndex + (feedback ? 1 : 0)) / queue.length) * 100))
    : 0;
  const teachTotal = useMemo(() => queue.filter((e) => e.kind === "teach_card").length, [queue]);
  const quizQueueTotal = queue.length - teachTotal;
  const teachPosition =
    current?.kind === "teach_card"
      ? queue.slice(0, currentIndex + 1).filter((e) => e.kind === "teach_card").length
      : 0;
  const quizPosition =
    current && current.kind !== "teach_card"
      ? queue.slice(0, currentIndex + 1).filter((e) => e.kind !== "teach_card").length
      : 0;
  const completedQuizCount = queue
    .slice(0, currentIndex)
    .filter((e) => e.kind !== "teach_card").length;

  const displayedArabic = showFullHarakatPeek
    ? current?.promptArabicFull ?? current?.promptArabic
    : current?.promptArabic;

  const matchedInlineRule = useMemo(() => {
    if (!grammarNote || !current || current.kind !== "teach_card") return null;
    const plain = current.expectedPlain.replace(/[\u064B-\u065F\u0670\u0640]/g, "").trim();
    if (!plain || plain.length < 2) return null;
    const firstWord = plain.split(/\s+/)[0] ?? plain;
    return (
      grammarNote.rules.find((r) => {
        const ex = r.exampleAr.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
        return ex.includes(plain) || (firstWord.length >= 3 && ex.includes(firstWord));
      }) ?? null
    );
  }, [grammarNote, current]);

  // Results Screen
  if (finished) {
    const firstTryMistakes = reviewLog.filter((r) => !r.isRetry && !r.wasCorrect);
    const list = reviewTab === "mistakes" ? firstTryMistakes : reviewLog;
    const mins = Math.max(0.1, elapsedSec / 60);
    const chars = reviewLog
      .filter((r) => r.wasCorrect)
      .reduce((acc, r) => acc + r.exercise.expectedPlain.length, 0);
    const wpm = chars > 0 ? Math.round(chars / 5 / mins) : 0;

    const statusLine = skillUnlocked
      ? "Mastery gate passed — next stage unlocked"
      : passedGate?.waveSavedOnly && passedGate.passed && waveInfo
        ? `Wave ${waveInfo.batch}/${waveInfo.totalBatches} complete — ${waveInfo.introducedCount}/${waveInfo.totalInSkill} words learned`
        : passedGate && !passedGate.passed
          ? `First-try accuracy ${accuracyPct}% — need ${passedGate.required}% to unlock`
          : "Round complete";

    return (
      <div className="mx-auto w-full max-w-[44rem] py-4 animate-fade-up">
        <div className="nateq-stage p-6 text-center sm:p-9">
          <p className="m-0 mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            {statusLine}
          </p>
          <div className="mb-3 flex items-baseline justify-center gap-2.5">
            <span className="font-mono text-[4rem] font-normal leading-none tracking-[-0.06em] text-[var(--accent)] sm:text-[5rem]">
              {accuracyPct}%
            </span>
            <span className="text-[0.9rem] font-medium text-[var(--muted)]">first-try</span>
          </div>

          <div className="my-5 grid grid-cols-2 gap-2.5 border-y border-[var(--border)] py-4 sm:grid-cols-4">
            {[
              ["first-try", `${firstTryCorrect} / ${firstTryCount || quizTotalCount}`],
              ["best streak", `${bestStreak}`],
              ["pace", `${wpm} wpm`],
              ["time", `${elapsedSec}s`],
            ].map(([label, value]) => (
              <div key={label} className="nateq-card flex flex-col gap-1 p-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  {label}
                </span>
                <strong className="font-mono text-[1.1rem] font-medium text-[var(--text-soft)]">
                  {value}
                </strong>
              </div>
            ))}
          </div>

          <div className="nateq-card mx-auto mb-6 max-w-[36rem] p-4 text-left">
            <div className="mb-3 flex items-center gap-2 border-b border-[var(--border)] pb-2.5">
              <button
                type="button"
                onClick={() => setReviewTab("mistakes")}
                className={`rounded-full px-3 py-1 text-[0.72rem] font-medium ${
                  reviewTab === "mistakes"
                    ? "bg-white/10 text-white"
                    : "text-[var(--muted)] hover:text-white"
                }`}
              >
                Missed ({firstTryMistakes.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewTab("all")}
                className={`rounded-full px-3 py-1 text-[0.72rem] font-medium ${
                  reviewTab === "all"
                    ? "bg-white/10 text-white"
                    : "text-[var(--muted)] hover:text-white"
                }`}
              >
                All ({reviewLog.length})
              </button>
            </div>
            {list.length === 0 ? (
              <p className="py-4 text-center text-[0.8rem] text-[var(--muted)]">
                Clean first-try round — zero misses.
              </p>
            ) : (
              <ul className="m-0 flex max-h-[15rem] list-none flex-col gap-2 overflow-y-auto p-0">
                {list.map((entry, idx) => (
                  <li
                    key={idx}
                    className={`rounded-[10px] border border-white/5 bg-white/[0.02] px-3 py-2.5 border-l-[3px] ${
                      entry.wasCorrect ? "border-l-[var(--correct)]" : "border-l-[var(--error)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="arabic-inline text-[1.2rem] font-semibold" lang="ar">
                        {entry.exercise.expectedArabic}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-soft)]">
                        {entry.exercise.expectedTranslit[0]}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[0.76rem] text-[var(--muted)]">
                      {entry.exercise.expectedEn}
                    </div>
                    {!entry.wasCorrect && entry.explanation && (
                      <div className="mt-1 text-[0.72rem] text-[var(--error-strong)]">
                        {entry.explanation}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {firstTryMistakes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const retryItems = firstTryMistakes.map((m, i) => ({
                    ...m.exercise,
                    id: `${m.exercise.id}:mr:${i}`,
                  }));
                  // Fresh practice state so we NEVER overwrite the completed lesson session!
                  setActiveSessionId(null);
                  setBaseExercises(retryItems);
                  setQueue(retryItems);
                  setCurrentIndex(0);
                  setReviewLog([]);
                  setFirstAttempts(new Map());
                  setResponseTimes([]);
                  setStreak(0);
                  setBestStreak(0);
                  setSessionStartMs(Date.now());
                  setElapsedSec(0);
                  setFinished(false);
                }}
                className="button button--accent"
              >
                <RotateCcw className="h-4 w-4" /> Practice missed
              </button>
            )}
            <button type="button" onClick={onExit} className="button button--primary">
              Back to Path <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="nateq-stage mx-auto max-w-[36rem] p-8 text-center">
        <p className="text-[var(--muted)]">No exercises found for this mode yet.</p>
        <button type="button" onClick={onExit} className="button button--primary mt-4">
          Back
        </button>
      </div>
    );
  }

  const remainingTiles = current.tiles?.filter((t) => !pickedTileIds.includes(t.id)) ?? [];
  const statusTag =
    current.reinforcementSource && current.reinforcementSource !== "current"
      ? current.reinforcementSource === "remedial_burst"
        ? "repair"
        : current.reinforcementSource === "spiral_weak"
          ? "review"
          : current.reinforcementSource === "ai_custom"
            ? "targeted"
            : "extra"
      : current.harakatStage >= 2
        ? "plain"
        : null;

  const hintText =
    hintLevel === 1
      ? current.hintLevels?.nudge ?? current.expectedTranslit[0]
      : hintLevel === 2
        ? current.hintLevels?.skeleton ?? current.expectedTranslit[0]
        : hintLevel === 3
          ? current.hintLevels?.full ?? current.expectedTranslit[0]
          : null;

  return (
    <div className="mx-auto flex w-full max-w-[54rem] flex-col gap-3 pb-24 sm:pb-6">
      {/* Calm top bar */}
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onExit} className="glass-pill">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="max-w-[11rem] truncate sm:max-w-[18rem]">{title}</span>
        </button>
        <div className="flex items-center gap-1.5">
          {grammarNote && (
            <button
              type="button"
              onClick={() => setShowGrammarDrawer((v) => !v)}
              className="glass-pill"
              title="Grammar rule (F1)"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Rule</span>
            </button>
          )}
          {current.invisibleInkEligible && (
            <button
              type="button"
              onClick={() => setInkEnabled((v) => !v)}
              className={`glass-pill ${inkEnabled ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""}`}
              title="Invisible Ink veil (Alt+F)"
            >
              {inkEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">Ink</span>
            </button>
          )}
        </div>
      </div>

      {/* Slim stats & progress */}
      <div className="stats-pill-bar relative flex items-center justify-between gap-4 overflow-hidden px-5 py-2.5">
        <div className="flex items-center gap-5 sm:gap-7">
          <div className="flex flex-col">
            <span className="font-mono text-[1rem] font-medium tabular-nums text-[var(--accent)]">
              {firstTryCount > 0 ? `${accuracyPct}%` : "—"}
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              first-try
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-[1rem] font-medium tabular-nums text-[var(--text-soft)]">
              {streak}
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              streak
            </span>
          </div>
          <div className="hidden flex-col sm:flex">
            <span className="font-mono text-[1rem] font-medium tabular-nums text-[var(--text-soft)]">
              {elapsedSec}s
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              time
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[0.72rem] tabular-nums text-[var(--muted)]">
          {current.kind === "teach_card" ? (
            <>
              <span className="text-[var(--accent-strong)]">
                Learn {teachPosition}/{teachTotal}
              </span>
              {waveInfo && waveInfo.totalBatches > 1 && (
                <span className="hidden sm:inline">
                  · Wave {waveInfo.batch}/{waveInfo.totalBatches}
                </span>
              )}
            </>
          ) : teachTotal > 0 ? (
            <span>
              {quizPosition} / {quizQueueTotal} quiz
            </span>
          ) : (
            <span>
              {currentIndex + 1} / {queue.length}
            </span>
          )}
        </div>
        <div className="progress-track absolute right-0 bottom-0 left-0 h-[2px] rounded-none bg-white/[0.04]">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Collapsible grammar reference drawer — shows ALL rules & pitfalls */}
      {showGrammarDrawer && grammarNote && (
        <div className="nateq-card border-[var(--accent-line)] p-4 text-[0.8rem] animate-fade-up">
          <div className="mb-1 font-semibold text-[var(--accent-strong)]">{grammarNote.title}</div>
          <p className="m-0 text-[var(--text-soft)]">{grammarNote.summary}</p>
          {grammarNote.englishHook && (
            <p className="m-0 mt-1.5 text-[0.75rem] text-[var(--muted)]">{grammarNote.englishHook}</p>
          )}
          {grammarNote.rules.length > 0 && (
            <div className="mt-3 flex flex-col divide-y divide-[var(--border)] border-t border-[var(--border)]">
              {grammarNote.rules.map((r, i) => (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.78rem] font-semibold text-[var(--text)]">{r.label}</div>
                    <div className="font-mono text-[10.5px] text-[var(--muted)]">
                      {r.pattern} · {r.exampleTr}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="arabic-inline text-[1.15rem] font-semibold text-[var(--text)]" lang="ar">
                      {r.exampleAr}
                    </span>
                    <SpeakButton text={r.exampleAr} dialectId={dialectId} variant="icon" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {grammarNote.pitfalls?.length > 0 && (
            <ul className="m-0 mt-2.5 list-disc space-y-1 border-t border-[var(--border)] pl-4 pt-2.5 text-[0.75rem] text-[var(--muted)]">
              {grammarNote.pitfalls.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Calm Main Stage */}
      <div className="nateq-stage flex min-h-[22rem] flex-col items-center justify-center px-5 py-8 transition-opacity sm:min-h-[25rem] sm:px-9 sm:py-10">
        {/* De-badged meta row: 1 modality label + max 1 subtle status text */}
        <div className="mb-5 flex w-full max-w-[44rem] items-center justify-between gap-2 font-mono text-[0.68rem] text-[var(--muted)]">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-strong)]">
              {current.promptBadge}
            </span>
            {statusTag && (
              <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                {statusTag}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {current.promptArabicFull && current.promptArabicFull !== displayedArabic && (
              <button
                type="button"
                onClick={() => setShowFullHarakatPeek((v) => !v)}
                className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--text-soft)] hover:border-[var(--border-hover)]"
              >
                {showFullHarakatPeek ? "hide vowels" : "vowels"}
              </button>
            )}
            {current.kind !== "teach_card" && !feedback && (
              <button
                type="button"
                onClick={advanceHint}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-white"
              >
                <HelpCircle className="h-3 w-3" />
                {hintLevel === 0 ? "hint" : hintLevel === 1 ? "more" : hintLevel === 2 ? "reveal" : "shown"}
              </button>
            )}
          </div>
        </div>

        {/* Inline morphology rule intro (first time seeing a drillKind) */}
        {current.grammarRuleIntro && !feedback && (
          <div className="mb-4 flex w-full max-w-[38rem] flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3 text-[0.78rem]">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                {current.grammarRuleIntro.title}
              </div>
              <div className="mt-0.5 text-[var(--text-soft)]">{current.grammarRuleIntro.summary}</div>
            </div>
            <div className="text-right">
              <div className="arabic-inline text-[1.05rem] font-semibold" lang="ar">
                {current.grammarRuleIntro.exampleAr}
              </div>
              <div className="font-mono text-[10px] text-[var(--muted)]">
                {current.grammarRuleIntro.exampleTr}
              </div>
            </div>
          </div>
        )}

        <p className="m-0 mb-3 text-center text-[0.88rem] text-[var(--muted)]">
          {current.promptQuestion}
        </p>

        {/* FLATTENED, CALM TEACH CARD (no nested glowing boxes, 2 SpeakButtons total!) */}
        {current.kind === "teach_card" && (
          <div
            key={current.id}
            className="my-2 flex w-full max-w-[34rem] flex-col items-center gap-4 text-center animate-fade-up"
          >
            <div className="arabic-display font-semibold text-[var(--text)]" lang="ar" dir="rtl">
              {current.promptArabic}
            </div>

            <div className="flex items-center justify-center gap-2">
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} hotkey="s" label="Listen" />
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} slow label="Slow" />
            </div>

            {current.promptTranslit && (
              <div className="font-mono text-[1.05rem] tracking-[0.04em] text-[var(--accent-strong)]">
                {current.promptTranslit}
              </div>
            )}

            <div>
              <div className="text-[1.45rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.7rem]">
                {current.promptEn}
              </div>
              {current.literalGloss && (
                <div className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                  Literal: {current.literalGloss}
                </div>
              )}
            </div>

            {/* Targeted Arabizi symbol legend (shown ONLY for special letters inside this word!) */}
            {current.arabiziLegend && current.arabiziLegend.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[var(--border)] pt-3 text-[0.74rem] text-[var(--muted)]">
                {current.arabiziLegend.map((entry) => (
                  <span key={entry.symbol} className="inline-flex items-center gap-1.5">
                    <code className="font-mono font-semibold text-[var(--text-soft)]">{entry.symbol}</code>
                    <span className="arabic-inline text-[0.95rem]" lang="ar">{entry.arabic}</span>
                    <span>({entry.sound})</span>
                  </span>
                ))}
              </div>
            )}

            {(current.grammarNote || current.regionNote) && (
              <div className="w-full border-t border-[var(--border)] pt-3 text-left text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                {current.grammarNote && <div>{current.grammarNote}</div>}
                {current.regionNote && (
                  <div className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                    Region: {current.regionNote}
                  </div>
                )}
              </div>
            )}

            {matchedInlineRule && (
              <div className="flex w-full items-center justify-between gap-3 border-t border-[var(--border)] pt-3 text-left text-[0.78rem]">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                    Pattern · {matchedInlineRule.label}:
                  </span>{" "}
                  <code className="font-mono text-[11px] text-[var(--text-soft)]">
                    {matchedInlineRule.pattern}
                  </code>
                </div>
                <span className="shrink-0 text-[var(--muted)]">{matchedInlineRule.exampleEn}</span>
              </div>
            )}

            {current.exampleAr && (
              <div className="w-full border-t border-[var(--border)] pt-3.5 text-center">
                <div className="mb-1 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  <span>Example</span>
                </div>
                <div className="arabic-reading text-[1.35rem] font-medium" dir="rtl">
                  {onInspectWord ? (
                    <ClickableArabic text={current.exampleAr} onInspect={onInspectWord} />
                  ) : (
                    <span className="arabic-inline" lang="ar">{current.exampleAr}</span>
                  )}
                </div>
                {current.exampleTr && (
                  <div className="mt-0.5 font-mono text-[11px] text-[var(--text-soft)]">
                    {current.exampleTr}
                  </div>
                )}
                {current.exampleEn && (
                  <div className="mt-0.5 text-[0.8rem] text-[var(--muted)]">
                    {current.exampleEn}
                  </div>
                )}
              </div>
            )}

            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitAnswer({ alreadyKnown: false })}
                className="button button--primary min-h-[2.85rem] flex-1 sm:flex-initial sm:min-w-[14rem]"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Got it — practice"}
                <kbd className="hidden border-black/20 bg-black/15 text-[10px] leading-none text-black/80 sm:inline">
                  enter
                </kbd>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitAnswer({ alreadyKnown: true })}
                className="button button--ghost min-h-[2.85rem]"
              >
                Already know this
                <kbd className="hidden text-[10px] leading-none sm:inline">k</kbd>
              </button>
            </div>
          </div>
        )}

        {/* Arabic display prompt with Invisible Ink */}
        {current.promptArabic && current.kind !== "cloze" && current.kind !== "teach_card" && (
          <div key={current.id} className="my-2 flex w-full max-w-[40rem] flex-col items-center gap-2.5 animate-fade-up">
            <InvisibleInk
              text={displayedArabic ?? ""}
              enabled={current.invisibleInkEligible && inkEnabled}
              concealed={!inkRevealed && !feedback}
              dialect={dialectId}
            >
              {displayedArabic}
            </InvisibleInk>
            <div className="flex items-center gap-1.5">
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} hotkey="s" label="Listen" />
              <SpeakButton text={current.expectedArabic} dialectId={dialectId} slow variant="icon" />
            </div>
          </div>
        )}

        {/* Cloze sentence (now with SpeakButton & ClickableArabic & peek vowels!) */}
        {current.kind === "cloze" && current.sentenceParts && (
          <div className="my-4 flex flex-col items-center gap-2.5 animate-fade-up">
            <div
              dir="rtl"
              lang="ar"
              className="arabic-reading flex flex-wrap items-center justify-center gap-2 text-[1.75rem] font-semibold text-[var(--text)] sm:text-[2.15rem]"
            >
              {onInspectWord ? (
                <ClickableArabic text={current.sentenceParts.before} onInspect={onInspectWord} />
              ) : (
                <span>{current.sentenceParts.before}</span>
              )}
              <span className="inline-block min-w-[4.5rem] rounded-[10px] border border-dashed border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-0.5 text-center text-[var(--accent-strong)]">
                {feedback ? current.sentenceParts.blank : "___"}
              </span>
              {onInspectWord ? (
                <ClickableArabic text={current.sentenceParts.after} onInspect={onInspectWord} />
              ) : (
                <span>{current.sentenceParts.after}</span>
              )}
            </div>
            {current.exampleAr && (
              <SpeakButton text={current.exampleAr} dialectId={dialectId} label="Hear sentence" />
            )}
          </div>
        )}

        {/* English prompt for production modes */}
        {(current.kind === "arabic_choice" ||
          current.kind === "tile_build" ||
          current.kind === "morphology_snap" ||
          current.kind === "free_translate" ||
          current.kind === "type_arabic" ||
          current.kind === "contrast_pick") && (
          <div className="my-2 text-center">
            <div className="text-[1.45rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.8rem]">
              {current.promptEn}
            </div>
            {current.kind === "free_translate" && current.grammarNote && (
              <div className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                {current.grammarNote}
              </div>
            )}
            {current.morphMeta?.root && (
              <div className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                Root: <span className="arabic-inline text-[1.05rem] text-[var(--text-soft)]" lang="ar">{current.morphMeta.root}</span>
              </div>
            )}
          </div>
        )}

        {/* Progressive Hint Ladder display */}
        {hintLevel > 0 && hintText && !feedback && (
          <div className="mb-3 flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--bg-elevated)] px-3.5 py-1 font-mono text-[0.78rem] text-[var(--text-soft)] animate-fade-up">
            <span className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
              {hintLevel === 1 ? "nudge" : hintLevel === 2 ? "shape" : "answer"}
            </span>
            <span className={hintLevel === 3 ? "text-[var(--accent-strong)]" : ""}>{hintText}</span>
          </div>
        )}

        {/* Multiple-choice options */}
        {current.options && (
          <div
            key={`opts:${current.id}`}
            className="mt-5 grid w-full max-w-[42rem] grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {current.options.map((opt, idx) => {
              const chosen = selectedOptionId === opt.id;
              let stateCls = "nateq-card-hover";
              if (feedback) {
                if (opt.isCorrect) {
                  stateCls = "border-[var(--correct-line)] bg-[var(--correct-soft)]";
                } else if (chosen) {
                  stateCls = "border-[var(--error)] bg-[var(--error-soft)] animate-word-nudge";
                } else {
                  stateCls = "opacity-45";
                }
              }
              return (
                <button
                  key={`${current.id}:${opt.id}:${idx}`}
                  type="button"
                  disabled={Boolean(feedback) || submitting}
                  onClick={() => void submitAnswer({ option: opt })}
                  className={`nateq-card flex min-h-[3.5rem] items-center justify-between gap-3 px-4 py-3 text-left ${stateCls}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/40 font-mono text-[11px] text-[var(--muted)]">
                    {idx + 1}
                  </span>
                  <div className="flex flex-1 flex-col items-end text-right sm:items-start sm:text-left">
                    {opt.arabic ? (
                      <span className="arabic-inline w-full text-right text-[1.4rem] font-semibold text-[var(--text)]" lang="ar">
                        {opt.arabic}
                      </span>
                    ) : (
                      <span className="w-full text-left text-[0.9rem] font-medium text-[var(--text)]">
                        {opt.label}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* RTL Word-Tile Builder & Morphology Surgery (clean unhyphenated chip labels!) */}
        {(current.kind === "tile_build" || current.kind === "morphology_snap") && current.tiles && (
          <div className="mt-5 flex w-full max-w-[42rem] flex-col gap-4">
            <div
              dir="rtl"
              className="flex min-h-[4rem] flex-wrap items-center justify-center gap-2 rounded-[14px] border border-[var(--border-strong)] bg-black/50 p-3"
            >
              {pickedTileIds.length === 0 ? (
                <span className="font-mono text-[0.75rem] text-[var(--muted)]/65" dir="ltr">
                  Tap Arabic pieces below right-to-left…
                </span>
              ) : (
                pickedTileIds.map((id) => {
                  const tile = current.tiles!.find((t) => t.id === id);
                  if (!tile) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setPickedTileIds((prev) => prev.filter((x) => x !== id))}
                      className="arabic-inline rounded-[10px] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-2 text-[1.25rem] font-semibold text-[var(--text)]"
                      lang="ar"
                    >
                      {cleanTileDisplay(tile.text, current.kind === "morphology_snap")}
                    </button>
                  );
                })
              )}
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              {remainingTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => setPickedTileIds((prev) => [...prev, tile.id])}
                  className="arabic-inline nateq-card nateq-card-hover px-3.5 py-2 text-[1.25rem] font-medium text-[var(--text)]"
                  lang="ar"
                >
                  {cleanTileDisplay(tile.text, current.kind === "morphology_snap")}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Free Typing */}
        {(current.kind === "type_arabizi" ||
          current.kind === "type_arabic" ||
          current.kind === "free_translate") && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitAnswer();
            }}
            className="mt-5 flex w-full max-w-[30rem] flex-col items-center gap-3"
          >
            <input
              ref={inputRef}
              type="text"
              dir={current.kind === "type_arabic" ? "rtl" : "ltr"}
              lang={current.kind === "type_arabic" ? "ar" : "en"}
              value={typedInput}
              disabled={Boolean(feedback)}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                current.kind === "type_arabic"
                  ? "اكتب هنا..."
                  : current.kind === "free_translate"
                    ? "Arabic or Arabizi..."
                    : "Type Arabizi (hint: ?)..."
              }
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`w-full rounded-[14px] border bg-black/70 px-4 py-3 text-center text-[1.25rem] focus:outline-none ${
                current.kind === "type_arabic"
                  ? "font-[var(--font-arabic)]"
                  : "font-mono tracking-[0.06em]"
              } ${
                !typedInput
                  ? "border-[var(--border-strong)] text-[var(--text)] focus:border-[var(--accent)]"
                  : liveMatch?.complete
                    ? "border-[var(--correct)] text-[var(--text)]"
                    : !liveMatch || liveMatch.validPrefix || current.kind === "free_translate"
                      ? "border-[var(--accent-line)] text-[var(--text)]"
                      : "border-[var(--error-line)] text-[var(--error-strong)]"
              }`}
            />
            {liveMatch?.complete && !feedback && (
              <span className="font-mono text-[11px] text-[var(--text-soft)]">
                Exact match — hit Enter
              </span>
            )}
          </form>
        )}

        {/* Friendly nudge button during Stage 1 */}
        {!feedback && current.kind !== "teach_card" && isIntroStage && hintLevel < 3 && (
          <button
            type="button"
            onClick={advanceHint}
            className="mt-4 rounded-full border border-white/10 bg-white/[0.02] px-3.5 py-1 text-[0.74rem] text-[var(--muted)] hover:border-[var(--accent-line)] hover:text-[var(--text)]"
          >
            {hintLevel === 0 ? "Need a nudge?" : hintLevel === 1 ? "Show letter shape" : "Reveal sound"}
          </button>
        )}

        {/* Harmonized feedback panel (zero Darja blue/green clash!) */}
        {feedback && (
          <div
            className={`mt-6 w-full max-w-[42rem] rounded-[14px] border p-4 animate-fade-up ${
              feedback.wasCorrect
                ? "feedback-panel-ok"
                : isIntroStage
                  ? "feedback-panel-warn"
                  : "feedback-panel-err"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {feedback.wasCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--correct)]" />
                ) : isIntroStage ? (
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warn)]" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--error-strong)]" />
                )}
                <div>
                  <div className="text-[0.9rem] font-semibold text-[var(--text)]">
                    {feedback.wasCorrect
                      ? feedback.aiJudged
                        ? "Accepted — natural paraphrase"
                        : "Clean!"
                      : isIntroStage
                        ? "Missed on first look — we'll retry it cleanly"
                        : feedback.diagnosis?.title ?? "Review this one"}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.84rem]">
                    <span className="arabic-inline text-[1.2rem] font-semibold text-[var(--text)]" lang="ar">
                      {current.expectedArabic}
                    </span>
                    <SpeakButton text={current.expectedArabic} dialectId={dialectId} variant="icon" />
                    <span className="font-mono text-[12px] text-[var(--text-soft)]">
                      {current.expectedTranslit[0]}
                    </span>
                    <span className="text-[var(--muted)]">— {current.expectedEn}</span>
                  </div>
                  {feedback.wasCorrect && feedback.softNote && (
                    <p className="m-0 mt-1.5 font-mono text-[11px] text-[var(--warn)]">
                      {feedback.softNote}
                    </p>
                  )}
                  {!feedback.wasCorrect && feedback.diagnosis?.explanation && (
                    <p className="m-0 mt-1.5 text-[0.8rem] text-[var(--text-soft)]">
                      {feedback.diagnosis.explanation}
                    </p>
                  )}
                  {feedback.coachingQuotaBlocked && (
                    <p className="m-0 mt-1.5 font-mono text-[11px] text-[var(--muted)]">
                      Daily Flash-Lite coaching limit reached — showing deterministic rule feedback.
                    </p>
                  )}
                  {current.exampleAr && (
                    <div className="mt-2.5 border-t border-white/[0.07] pt-2 text-[0.76rem]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="arabic-reading text-[1.05rem] text-[var(--text)]">
                          {onInspectWord ? (
                            <ClickableArabic text={current.exampleAr} onInspect={onInspectWord} />
                          ) : (
                            <span className="arabic-inline" lang="ar">{current.exampleAr}</span>
                          )}
                        </div>
                        <SpeakButton text={current.exampleAr} dialectId={dialectId} variant="icon" />
                      </div>
                      <div className="text-[var(--muted)]">{current.exampleEn}</div>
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
              <div className="mt-3 rounded-[10px] border border-[var(--accent-line)] bg-black/40 p-3 text-[0.78rem] animate-fade-up">
                <div className="font-semibold text-[var(--text)]">{deepCoach.ruleTitle}</div>
                <p className="m-0 mt-1 text-[var(--text-soft)]">{deepCoach.whyWrong}</p>
                {deepCoach.memoryHook && (
                  <p className="m-0 mt-1 font-mono text-[11px] text-[var(--accent-strong)]">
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
                    onClick={async () => {
                      setCoachLoading(true);
                      setCoachError(null);
                      try {
                        const res = await fetch("/api/ai/coach", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            dialectId,
                            userAnswer: feedback.userAnswer || "(blank)",
                            expectedArabic: current.expectedArabic,
                            expectedTranslit: current.expectedTranslit[0] ?? "",
                            meaningEn: current.expectedEn,
                            errorTag: feedback.diagnosis?.tag ?? null,
                          }),
                        });
                        const data = await res.json();
                        if (res.ok && data.explanation) {
                          setDeepCoach(data.explanation);
                        } else if (res.status === 429) {
                          setCoachError(data.error ?? "Daily AI explanation limit reached.");
                        } else {
                          setCoachError(data.error ?? "Could not fetch explanation right now.");
                        }
                      } finally {
                        setCoachLoading(false);
                      }
                    }}
                    className="button button--accent button--small"
                  >
                    {coachLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5" />
                    )}
                    Explain rule
                  </button>
                )}
                {!feedback.aiJudged &&
                  (current.kind === "type_arabizi" ||
                    current.kind === "type_arabic" ||
                    current.kind === "tile_build") && (
                    <button
                      type="button"
                      disabled={aiChecking}
                      onClick={() =>
                        void submitAnswer({ userInput: feedback.userAnswer, allowAiJudge: true })
                      }
                      className="button button--ghost button--small"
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

      {/* Sticky mobile/desktop thumb-zone action bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)]/92 px-4 py-3 pb-[max(0.8rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="mx-auto flex w-full max-w-[42rem] items-center justify-end gap-2.5">
          {feedback ? (
            <button
              type="button"
              onClick={goNext}
              className="button button--primary min-h-[2.8rem] w-full sm:w-auto sm:min-w-[10rem]"
            >
              {currentIndex + 1 >= queue.length ? "Finish round" : "Continue"}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            (current.kind === "tile_build" ||
              current.kind === "morphology_snap" ||
              current.kind === "type_arabizi" ||
              current.kind === "type_arabic" ||
              current.kind === "free_translate") && (
              <button
                type="button"
                disabled={
                  submitting ||
                  (current.kind === "tile_build" || current.kind === "morphology_snap"
                    ? pickedTileIds.length === 0
                    : !typedInput.trim())
                }
                onClick={() => void submitAnswer()}
                className="button button--primary min-h-[2.8rem] w-full sm:w-auto sm:min-w-[10rem]"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
