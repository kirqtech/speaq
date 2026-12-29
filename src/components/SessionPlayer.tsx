"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Flame, Loader2 } from "lucide-react";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { aiFetch } from "@/lib/ai/client";
import { playTactile } from "@/lib/audio/tactile";
import {
  getVisiblePromptQuestion,
  isMorphologyDrillAllowedForUnit,
  resolveUnitNumberFromId,
} from "@/lib/engine/exercise-generator";
import {
  gradeDeterministicAnswer,
  isDeterministicExerciseKind,
} from "@/lib/engine/grading";
import {
  buildDrillResultPayload,
  type DrillResultPayloadItem,
} from "@/lib/fsrs/card-key";
import type { ExerciseItem, ExerciseOption } from "@/lib/engine/types";
import type { UserPrefsDTO } from "@/lib/types-client";
import { SpeakButton } from "./SpeakButton";
import { ChoiceAndListenViews } from "./exercises/ChoiceAndListenViews";
import { ProductionAndMorphViews } from "./exercises/ProductionAndMorphViews";
import { SessionSummaryView } from "./exercises/SessionSummaryView";
import { TeachCardView } from "./exercises/TeachCardView";
import {
  AnswerFeedbackBanner,
  BidiText,
  CLITIC_ROLE_ORDER,
  HintLadderBar,
  RuleIntroBanner,
  StageMetaHeader,
  hasManualSubmit,
  isChoiceViewKind,
  isEarFirstKind,
  isTypingKind,
  maskClozeVoweled,
  resolveCliticExpectedTexts,
  useAudioCue,
  type AnswerFeedbackState,
  type CliticSlotRole,
  type DeepCoachState,
  type GrammarNoteDTO,
  type ReviewEntry,
  type WaveInfoDTO,
} from "./exercises/helpers";

export function SessionPlayer({
  sessionId: initialSessionId,
  title,
  dialectId,
  mode,
  skillId,
  unitId,
  stageNumber,
  maxUnitNumber,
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
  dialectId: TrackId;
  mode: string;
  skillId?: string | null;
  unitId?: string | null;
  stageNumber?: number;
  maxUnitNumber?: number;
  exercises: ExerciseItem[];
  grammarNote?: GrammarNoteDTO | null;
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
  // Progressive 3-level hint ladder: 0 = hidden, 1 = nudge (penalty), 2 = shape (penalty), 3 = full reveal (Hard / not first-try clean)
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [activeDialogueHint, setActiveDialogueHint] = useState<string | null>(null);
  const isPlacement = mode === "placement";

  const [typedInput, setTypedInput] = useState("");
  const [arabicInputScript, setArabicInputScript] = useState<"arabic" | "arabizi">("arabic");
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [pickedTileIds, setPickedTileIds] = useState<string[]>([]);
  const [cliticAssignments, setCliticAssignments] = useState<Record<number, string>>({});
  const [dialogueAudioText, setDialogueAudioText] = useState<string | undefined>(undefined);
  const [mobileViewportStyle, setMobileViewportStyle] = useState<React.CSSProperties | undefined>(
    undefined
  );
  const [submitting, setSubmitting] = useState(false);
  const [aiChecking, setAiChecking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [savingFinish, setSavingFinish] = useState(false);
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

  // First-attempt map guarantees retries/remedials NEVER inflate the mastery gate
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
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeCardIdRef = useRef<string | null>(null);
  const activeCardIndexRef = useRef<number>(0);
  const answerTokenRef = useRef<number>(0);
  // Tracks first-attempt non-lexeme drill/scenario outcomes using canonical card keys.
  const drillResultsRef = useRef<Map<string, DrillResultPayloadItem>>(new Map());
  const current = queue[currentIndex];
  activeCardIdRef.current = current?.id ?? null;
  activeCardIndexRef.current = currentIndex;
  const baseKey = (id: string) => id.replace(/:retry$/, "");
  const sfx = prefs.soundEffects;
  const reducedMotion = Boolean(prefs.reducedMotion);
  const pack = useMemo(() => getPackForTrack(dialectId), [dialectId]);
  const meta = useMemo(() => getTrackMeta(dialectId), [dialectId]);
  const showTranslit = Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode);
  const effectiveMaxUnitNumber = useMemo(() => {
    const parsedUnit =
      resolveUnitNumberFromId(unitId) ?? resolveUnitNumberFromId(skillId);
    if (mode === "lesson" && parsedUnit !== null) {
      return Math.max(1, parsedUnit);
    }
    if (typeof maxUnitNumber === "number" && Number.isFinite(maxUnitNumber)) {
      return Math.max(1, Math.round(maxUnitNumber));
    }
    if (parsedUnit !== null) return Math.max(1, parsedUnit);
    return mode === "lesson" ? 1 : undefined;
  }, [maxUnitNumber, unitId, skillId, mode]);

  const activeAudioText = useMemo(() => {
    if (!current) return undefined;
    if (current.kind === "dialogue_sprint") return dialogueAudioText ?? current.expectedArabic;
    if (current.kind === "cloze") return current.exampleAr ?? current.expectedArabic;
    if (current.kind === "register_swap" && !feedback) {
      return current.promptArabic ?? current.expectedArabic;
    }
    return current.expectedArabic || current.promptArabic;
  }, [current, dialogueAudioText, feedback]);

  const audioCue = useAudioCue(activeAudioText, dialectId);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!finished) setElapsedSec(Math.floor((Date.now() - sessionStartMs) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionStartMs, finished]);

  // Keep typing input centered AND Check button fully visible above soft keyboard on mobile
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isMobile = () => window.innerWidth < 640;

    const syncViewportAndScroll = () => {
      const el = inputRef.current;
      const scroller = scrollContainerRef.current;
      const vv = window.visualViewport;
      const focusedEditable = Boolean(
        el && document.activeElement === el && isMobile()
      );

      if (focusedEditable && vv) {
        const safeHeight = Math.max(240, Math.min(vv.height, window.innerHeight));
        const kbDelta = window.innerHeight - safeHeight - vv.offsetTop;
        if (kbDelta > 60) {
          setMobileViewportStyle({
            height: `${Math.round(safeHeight)}px`,
            maxHeight: `${Math.round(safeHeight)}px`,
            top: `${Math.max(0, Math.round(vv.offsetTop))}px`,
          });
        } else {
          setMobileViewportStyle(undefined);
        }
      } else {
        setMobileViewportStyle(undefined);
      }

      if (!el || !scroller || document.activeElement !== el) return;
      const cRect = scroller.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      const margin = 16;
      if (eRect.bottom > cRect.bottom - margin || eRect.top < cRect.top + margin) {
        const delta = eRect.top + eRect.height / 2 - (cRect.top + cRect.height / 2);
        scroller.scrollBy({
          top: delta,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    };

    const vv = window.visualViewport;
    let timer1: number | null = null;
    let timer2: number | null = null;
    const schedule = () => {
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      timer1 = window.setTimeout(syncViewportAndScroll, 80);
      timer2 = window.setTimeout(syncViewportAndScroll, 300);
    };

    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    vv?.addEventListener("resize", schedule);
    vv?.addEventListener("scroll", schedule);
    return () => {
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      vv?.removeEventListener("resize", schedule);
      vv?.removeEventListener("scroll", schedule);
      setMobileViewportStyle(undefined);
    };
  }, [reducedMotion]);

  useEffect(() => {
    setCardStartTime(Date.now());
    setTypedInput("");
    setSelectedOptionId(null);
    setPickedTileIds([]);
    setCliticAssignments({});
    setDialogueAudioText(undefined);
    setActiveDialogueHint(null);
    setHintLevel(0);
    setInkRevealed(false);
    setShowFullHarakatPeek(false);
    setFeedback(null);
    setActionError(null);
    setDeepCoach(null);
    setCoachError(null);
    setRemedialAdded(false);
    if (current && isTypingKind(current)) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, current?.id]);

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
    playTactile("hint", sfx);
    setInkRevealed(true);
    setHintLevel((prev) => (prev >= 3 ? 3 : ((prev + 1) as 0 | 1 | 2 | 3)));
  }, [sfx]);

  const saveSessionCompletion = useCallback(async () => {
    setSavingFinish(true);
    setFinishError(null);
    try {
      const avgMs = responseTimes.length
        ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
        : 0;
      const totalChars = reviewLog
        .filter((r) => r.wasCorrect)
        .reduce((acc, r) => acc + r.exercise.expectedPlain.length, 0);
      const mins = Math.max(0.15, (Date.now() - sessionStartMs) / 60000);
      const wpm = totalChars > 0 ? Math.round(totalChars / 5 / mins) : null;
      const denominator = Math.max(1, quizTotalCount);
      const drillResults = Array.from(drillResultsRef.current.values());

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
          ...(drillResults.length > 0 ? { drillResults } : {}),
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setFinishError(
          errData.error ?? "Couldn't save this session yet. Retry to record your progress."
        );
        return;
      }
      const data = await res.json();
      setSkillUnlocked(Boolean(data.skillUnlocked));
      setPassedGate({
        passed: Boolean(data.passed),
        required: Number(data.requiredAccuracyPct ?? 75),
        waveSavedOnly: Boolean(data.waveSavedOnly),
      });
      onCompleted();
    } catch {
      setFinishError("Connection issue — couldn't save this session yet. Please retry.");
    } finally {
      setSavingFinish(false);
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

  const finishSession = useCallback(async () => {
    playTactile("complete", sfx);
    setFinished(true);
    await saveSessionCompletion();
  }, [sfx, saveSessionCompletion]);

  const postAnswerWithRetry = useCallback(
    async (payload: Record<string, unknown>): Promise<Response | null> => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const res = await aiFetch("/api/session/answer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (res.ok || (res.status >= 400 && res.status < 500)) {
            return res;
          }
          // 5xx — retry once quietly after a brief pause
          if (attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 450));
          } else {
            return res;
          }
        } catch {
          if (attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 450));
          } else {
            return null;
          }
        }
      }
      return null;
    },
    []
  );

  const submitAnswer = useCallback(
    async (override?: {
      userInput?: string;
      option?: ExerciseOption;
      selectedOptionCorrect?: boolean;
      selectedTrapReason?: string;
      allowAiJudge?: boolean;
      alreadyKnown?: boolean;
    }) => {
      if (!current || submitting) return;
      const allowAiJudge = Boolean(override?.allowAiJudge);
      if (feedback && !allowAiJudge) return;

      let userInput = override?.userInput ?? "";
      let selectedOptionCorrect = override?.selectedOptionCorrect;
      let selectedTrapReason = override?.selectedTrapReason;
      let expectedTileOrder = current.expectedTileOrder;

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
      } else if (current.kind === "clitic_surgery") {
        const targetCount = (current.cliticSlots ?? []).filter((c) => !c.isDistractor).length;
        const slotCount = Math.max(targetCount, CLITIC_ROLE_ORDER.length);
        const chosen: string[] = [];
        for (let i = 0; i < slotCount; i++) {
          const cid = cliticAssignments[i];
          if (!cid) continue;
          const chip = current.cliticSlots?.find((c) => c.id === cid);
          if (chip) chosen.push(chip.text);
        }
        if (!chosen.length) return;
        userInput = chosen.join("|");
        const resolved = resolveCliticExpectedTexts(current);
        if (resolved.length > 0) expectedTileOrder = resolved;
        else {
          expectedTileOrder = [...(current.cliticSlots ?? [])]
            .filter((c) => !c.isDistractor)
            .sort(
              (a, b) =>
                CLITIC_ROLE_ORDER.indexOf(a.slotRole as CliticSlotRole) -
                CLITIC_ROLE_ORDER.indexOf(b.slotRole as CliticSlotRole)
            )
            .map((c) => c.text);
        }
      } else if (isTypingKind(current) && !allowAiJudge) {
        userInput = typedInput.trim();
        if (!userInput) return;
      }

      const responseMs = Math.max(250, Date.now() - cardStartTime);
      const isRetryCard =
        current.id.endsWith(":retry") || current.reinforcementSource === "remedial_burst";
      const submittedCard = current;
      const submittedCardId = submittedCard.id;
      const submittedIndex = currentIndex;
      const token = ++answerTokenRef.current;

      const effectiveExerciseKind =
        submittedCard.kind === "type_arabic" &&
        pack.features.hasArabizi &&
        arabicInputScript === "arabizi"
          ? "type_arabizi"
          : submittedCard.kind;

      const payload = {
        dialectId,
        lexemeId: submittedCard.lexemeId,
        exerciseKind: effectiveExerciseKind,
        skill: submittedCard.skill,
        userInput,
        selectedOptionCorrect,
        selectedTrapReason,
        expectedArabic: submittedCard.expectedArabic,
        expectedPlain: submittedCard.expectedPlain,
        expectedTranslit: submittedCard.expectedTranslit,
        expectedEn: submittedCard.expectedEn,
        expectedTileOrder,
        errorTagTarget: submittedCard.morphMeta?.errorTagTarget ?? null,
        stageNumber,
        alreadyKnown: override?.alreadyKnown,
        isRetry: isRetryCard,
        usedVowelPeek: showFullHarakatPeek,
        maxUnitNumber: effectiveMaxUnitNumber,
        // Only full reveal (level 3) sets legacy usedHint; exact hintLevelUsed (0..3) is always persisted
        usedHint: hintLevel >= 3,
        hintLevelUsed: hintLevel,
        responseMs,
        allowAiJudge,
        isOverride: allowAiJudge,
      };

      setActionError(null);

      // Fast path: teach_card advances on the same tick and persists silently in background
      if (submittedCard.kind === "teach_card") {
        playTactile("tap", sfx);
        if (currentIndex + 1 >= queue.length) void finishSession();
        else setCurrentIndex((i) => i + 1);

        void postAnswerWithRetry(payload).then((res) => {
          if (!res || !res.ok) {
            setSaveNotice("Sync delayed — your next card is safe.");
          } else {
            setSaveNotice(null);
          }
        });
        return;
      }

      // Fast path: instant optimistic grading (<16ms) for all deterministic exercises
      if (isDeterministicExerciseKind(effectiveExerciseKind, allowAiJudge)) {
        const local = gradeDeterministicAnswer({
          dialectId,
          exerciseKind: effectiveExerciseKind,
          userInput,
          selectedOptionCorrect,
          selectedTrapReason,
          expectedArabic: submittedCard.expectedArabic,
          expectedTranslit: submittedCard.expectedTranslit,
          expectedTileOrder,
          errorTagTarget: submittedCard.morphMeta?.errorTagTarget ?? null,
          morphExplanation: submittedCard.morphMeta?.explanation ?? null,
          arabiziSettings: prefs.arabiziSettings,
        });

        const wasCorrect = local.wasCorrect;
        const firstTryClean = wasCorrect && hintLevel < 3;
        const nextStreak = firstTryClean ? streak + 1 : 0;
        if (isTypingKind(submittedCard)) {
          inputRef.current?.blur();
        }
        playTactile(
          wasCorrect ? "correct" : "wrong",
          sfx,
          firstTryClean ? { streak: nextStreak } : undefined
        );
        setInkRevealed(true);
        setFeedback({
          wasCorrect,
          verdict: local.verdict,
          aiJudged: false,
          softNote: local.softNote,
          coachingQuotaBlocked: false,
          diagnosis: local.diagnosis,
          nextDueDays: 0,
          nextHarakatStage: submittedCard.harakatStage,
          userAnswer: userInput,
          syncing: true,
        });

        const key = baseKey(submittedCardId);
        setResponseTimes((prev) => [...prev, responseMs]);
        setReviewLog((prev) => [
          ...prev,
          {
            exercise: submittedCard,
            userAnswer: userInput,
            wasCorrect,
            explanation: local.diagnosis?.explanation,
            isRetry: isRetryCard,
          },
        ]);
        if (!isRetryCard) {
          const drillPayload = buildDrillResultPayload({
            exerciseKind: effectiveExerciseKind,
            refId: submittedCard.lexemeId,
            fsrsSkill: submittedCard.skill,
            hintLevelUsed: hintLevel,
            responseMs,
            wasCorrect,
          });
          if (drillPayload && !drillResultsRef.current.has(drillPayload.cardKey)) {
            drillResultsRef.current.set(drillPayload.cardKey, drillPayload);
          }
          setFirstAttempts((prev) => {
            if (prev.has(key)) return prev;
            const next = new Map(prev);
            // Full hint reveal (hintLevel >= 3) is NOT first-try clean.
            next.set(key, firstTryClean);
            return next;
          });
        }
        if (firstTryClean) {
          setStreak((s) => {
            const next = s + 1;
            setBestStreak((b) => Math.max(b, next));
            return next;
          });
        } else {
          setStreak(0);
          if (!isRetryCard && queue.length < baseExercises.length + 6) {
            setQueue((prev) => [...prev, { ...submittedCard, id: `${submittedCardId}:retry` }]);
          }
        }

        // Persist asynchronously in the background without blocking UI or Continue
        void postAnswerWithRetry(payload).then(async (res) => {
          if (!res || !res.ok) {
            setSaveNotice("Couldn't sync last answer — lesson keeps going.");
            if (activeCardIdRef.current === submittedCardId && answerTokenRef.current === token) {
              setFeedback((prev) => (prev ? { ...prev, syncing: false } : prev));
            }
            return;
          }
          setSaveNotice(null);
          const data = (await res.json().catch(() => null)) as {
            wasCorrect?: boolean;
            verdict?: string;
            softNote?: string | null;
            coachingQuotaBlocked?: boolean;
            diagnosis?: AnswerFeedbackState["diagnosis"];
            nextDueDays?: number;
            nextHarakatStage?: number;
            remedialDrill?: ExerciseItem | null;
          } | null;
          if (!data) return;

          const stillOnCard =
            activeCardIdRef.current === submittedCardId && answerTokenRef.current === token;

          if (stillOnCard) {
            setFeedback((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                syncing: false,
                nextDueDays: data.nextDueDays ?? prev.nextDueDays,
                nextHarakatStage: data.nextHarakatStage ?? prev.nextHarakatStage,
                diagnosis: data.diagnosis !== undefined ? data.diagnosis : prev.diagnosis,
                softNote: data.softNote !== undefined ? data.softNote : prev.softNote,
                coachingQuotaBlocked: Boolean(data.coachingQuotaBlocked),
              };
            });
          }

          if (data.remedialDrill && !wasCorrect) {
            const incoming = data.remedialDrill as ExerciseItem;
            const remedialAllowed =
              !isIntroStage &&
              (effectiveMaxUnitNumber === undefined ||
                incoming.kind !== "morphology_snap" ||
                isMorphologyDrillAllowedForUnit(
                  {
                    drillKind: incoming.morphMeta?.drillKind ?? "suffix_snap",
                    promptEn: incoming.promptEn ?? "",
                    stemAr: incoming.morphMeta?.stemAr ?? "",
                    memoryTip: incoming.memoryTip ?? null,
                  },
                  effectiveMaxUnitNumber
                ));
            if (remedialAllowed) {
              setQueue((prev) => {
                // Avoid adding duplicate remedial drill or exceeding queue cap
                const withoutRetry = prev.filter((item) => item.id !== `${submittedCardId}:retry`);
                if (withoutRetry.length >= baseExercises.length + 6) return prev;
                const insertAt = Math.min(
                  withoutRetry.length,
                  Math.max(activeCardIndexRef.current, submittedIndex) + 1
                );
                const copy = [...withoutRetry];
                copy.splice(insertAt, 0, incoming);
                return copy;
              });
              if (stillOnCard) setRemedialAdded(true);
            }
          }
        });
        return;
      }

      // Server/AI path: free_translate or explicit "My answer also works?" override
      if (allowAiJudge) setAiChecking(true);
      setSubmitting(true);

      try {
        const res = await aiFetch("/api/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          wasCorrect?: boolean;
          verdict?: string;
          aiJudged?: boolean;
          softNote?: string | null;
          coachingQuotaBlocked?: boolean;
          diagnosis?: AnswerFeedbackState["diagnosis"];
          nextDueDays?: number;
          nextHarakatStage?: number;
          remedialDrill?: ExerciseItem | null;
        };
        if (!res.ok) {
          setActionError(
            typeof data.error === "string" && data.error
              ? data.error
              : "Couldn't check your answer right now. Please try again."
          );
          return;
        }

        const wasCorrect = Boolean(data.wasCorrect);
        const firstTryClean = wasCorrect && hintLevel < 3;
        const nextStreak = firstTryClean ? streak + 1 : 0;
        if (isTypingKind(submittedCard)) {
          inputRef.current?.blur();
        }
        playTactile(
          wasCorrect ? "correct" : "wrong",
          sfx,
          wasCorrect ? { streak: nextStreak } : undefined
        );
        setInkRevealed(true);
        setFeedback({
          wasCorrect,
          verdict: data.verdict ?? (wasCorrect ? "correct" : "wrong"),
          aiJudged: data.aiJudged,
          softNote: data.softNote ?? null,
          coachingQuotaBlocked: Boolean(data.coachingQuotaBlocked),
          diagnosis: data.diagnosis,
          nextDueDays: data.nextDueDays ?? 0,
          nextHarakatStage: data.nextHarakatStage ?? 0,
          userAnswer: userInput,
        });

        const key = baseKey(submittedCardId);
        if (!allowAiJudge) {
          setResponseTimes((prev) => [...prev, responseMs]);
          setReviewLog((prev) => [
            ...prev,
            {
              exercise: submittedCard,
              userAnswer: userInput,
              wasCorrect,
              explanation: data.diagnosis?.explanation,
              isRetry: isRetryCard,
            },
          ]);
          if (!isRetryCard) {
            const drillPayload = buildDrillResultPayload({
              exerciseKind: effectiveExerciseKind,
              refId: submittedCard.lexemeId,
              fsrsSkill: submittedCard.skill,
              hintLevelUsed: hintLevel,
              responseMs,
              wasCorrect,
            });
            if (drillPayload && !drillResultsRef.current.has(drillPayload.cardKey)) {
              drillResultsRef.current.set(drillPayload.cardKey, drillPayload);
            }
            setFirstAttempts((prev) => {
              if (prev.has(key)) return prev;
              const next = new Map(prev);
              next.set(key, firstTryClean);
              return next;
            });
          }
          if (firstTryClean) {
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
              setQueue((prev) => [...prev, { ...submittedCard, id: `${submittedCardId}:retry` }]);
            }
          }
        } else if (wasCorrect) {
          const drillPayload = buildDrillResultPayload({
            exerciseKind: effectiveExerciseKind,
            refId: submittedCard.lexemeId,
            fsrsSkill: submittedCard.skill,
            hintLevelUsed: hintLevel,
            responseMs,
            wasCorrect: true,
          });
          if (drillPayload) {
            drillResultsRef.current.set(drillPayload.cardKey, drillPayload);
          }
          // Semantic override flips first-attempt score and cancels queued retry
          setFirstAttempts((prev) => {
            const next = new Map(prev);
            next.set(key, true);
            return next;
          });
          setReviewLog((prev) =>
            prev.map((entry) =>
              entry.exercise.id === submittedCardId
                ? { ...entry, wasCorrect: true, explanation: undefined }
                : entry
            )
          );
          setQueue((prev) => prev.filter((item) => item.id !== `${submittedCardId}:retry`));
        }
      } catch {
        setActionError("Connection issue — couldn't reach the server. Please try again.");
      } finally {
        setSubmitting(false);
        setAiChecking(false);
      }
    },
    [
      current,
      submitting,
      feedback,
      sfx,
      pickedTileIds,
      cliticAssignments,
      typedInput,
      cardStartTime,
      dialectId,
      pack.features.hasArabizi,
      arabicInputScript,
      prefs.arabiziSettings,
      stageNumber,
      isIntroStage,
      effectiveMaxUnitNumber,
      showFullHarakatPeek,
      hintLevel,
      streak,
      currentIndex,
      queue.length,
      baseExercises.length,
      finishSession,
      postAnswerWithRetry,
    ]
  );

  const goNext = useCallback(() => {
    playTactile("tap", sfx);
    audioCue.stop();
    setFeedback(null);
    setActionError(null);
    setSelectedOptionId(null);
    setTypedInput("");
    setPickedTileIds([]);
    setCliticAssignments({});
    setHintLevel(0);
    setInkRevealed(false);
    setShowFullHarakatPeek(false);
    setDeepCoach(null);
    setCoachError(null);
    setRemedialAdded(false);
    if (currentIndex + 1 >= queue.length) void finishSession();
    else setCurrentIndex((i) => i + 1);
  }, [sfx, audioCue, currentIndex, queue.length, finishSession]);

  const explainRule = useCallback(async () => {
    if (!current || !feedback) return;
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await aiFetch("/api/ai/coach", {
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
      if (res.ok && data.explanation) setDeepCoach(data.explanation);
      else if (res.status === 429)
        setCoachError("Extra explanations are paused for today — try again tomorrow.");
      else setCoachError(data.error ?? "Could not fetch explanation right now.");
    } catch {
      setCoachError("Connection issue — could not fetch explanation right now.");
    } finally {
      setCoachLoading(false);
    }
  }, [current, feedback, dialectId]);

  const displayedArabic =
    pack.features.hasHarakatFading && showFullHarakatPeek
      ? current?.promptArabicFull ?? current?.promptArabic
      : current?.promptArabic;
  const canToggleVowels = Boolean(
    pack.features.hasHarakatFading &&
      current?.promptArabicFull &&
      current.promptArabicFull !== current.promptArabic &&
      (current.kind !== "cloze" || maskClozeVoweled(current))
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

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
      if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === " ") {
          e.preventDefault();
          playTactile("tap", sfx);
          void audioCue.play(e.shiftKey, false);
          return;
        }
        if (e.key.toLowerCase() === "v" && canToggleVowels) {
          e.preventDefault();
          playTactile("tap", sfx);
          setShowFullHarakatPeek((v) => !v);
          return;
        }
        if (e.key === "?" && !isPlacement && current && current.kind !== "teach_card" && !feedback) {
          e.preventDefault();
          advanceHint();
          return;
        }
      }
      if (current?.kind === "teach_card") {
        if (e.repeat || submitting) return;
        if (e.key === "Enter" && !inField && tag !== "BUTTON") {
          e.preventDefault();
          void submitAnswer({ alreadyKnown: false });
          return;
        }
        if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "k" && !inField) {
          e.preventDefault();
          void submitAnswer({ alreadyKnown: true });
          return;
        }
      }
      if (feedback && e.key === "Enter") {
        e.preventDefault();
        goNext();
        return;
      }
      if (
        !feedback &&
        current &&
        current.kind !== "dialogue_sprint" &&
        current.options &&
        ["1", "2", "3", "4"].includes(e.key) &&
        !inField
      ) {
        const opt = current.options[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          void submitAnswer({ option: opt });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    finished,
    feedback,
    current,
    grammarNote,
    submitting,
    canToggleVowels,
    sfx,
    audioCue,
    onExit,
    goNext,
    submitAnswer,
    advanceHint,
  ]);

  const teachTotal = useMemo(() => queue.filter((e) => e.kind === "teach_card").length, [queue]);
  const baseTeachTotal = useMemo(
    () => baseExercises.filter((e) => e.kind === "teach_card").length,
    [baseExercises]
  );
  const coreQuizTotal = Math.max(0, baseExercises.length - baseTeachTotal);
  const extraRetryCount = Math.max(0, queue.length - baseExercises.length);
  const isCurrentRetry = Boolean(
    current?.id.endsWith(":retry") || current?.reinforcementSource === "remedial_burst"
  );
  const teachPosition =
    current?.kind === "teach_card"
      ? queue.slice(0, currentIndex + 1).filter((e) => e.kind === "teach_card").length
      : 0;
  const quizPosition =
    current && current.kind !== "teach_card"
      ? Math.min(
          coreQuizTotal || 1,
          queue
            .slice(0, currentIndex + 1)
            .filter(
              (e) =>
                e.kind !== "teach_card" &&
                !e.id.endsWith(":retry") &&
                e.reinforcementSource !== "remedial_burst"
            ).length
        )
      : 0;
  const coreCompletedCount =
    queue
      .slice(0, currentIndex + (feedback ? 1 : 0))
      .filter((e) => !e.id.endsWith(":retry") && e.reinforcementSource !== "remedial_burst")
      .length;
  const progressPct = baseExercises.length
    ? Math.min(100, Math.round((coreCompletedCount / baseExercises.length) * 100))
    : 0;

  const matchedInlineRule = useMemo(() => {
    if (!grammarNote || !current || current.kind !== "teach_card") return null;
    const plain = pack.scriptAdapter.stripDiacritics(current.expectedPlain).trim();
    if (!plain || plain.length < 2) return null;
    const firstWord = plain.split(/\s+/)[0] ?? plain;
    return (
      grammarNote.rules.find((r) => {
        const ex = pack.scriptAdapter.stripDiacritics(r.exampleAr);
        return ex.includes(plain) || (firstWord.length >= 3 && ex.includes(firstWord));
      }) ?? null
    );
  }, [grammarNote, current, pack]);

  if (finished) {
    return (
      <div className="flex w-full flex-col gap-3">
        {finishError && (
          <div
            role="alert"
            className="feedback-panel-warn mx-auto flex w-full max-w-[44rem] flex-wrap items-center justify-between gap-2.5 rounded-[14px] px-4 py-3 text-[0.82rem]"
          >
            <span className="text-[var(--text-soft)]">{finishError}</span>
            <button
              type="button"
              disabled={savingFinish}
              onClick={() => void saveSessionCompletion()}
              className="button button--accent button--small min-h-[2.4rem]"
            >
              {savingFinish ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Retry save"}
            </button>
          </div>
        )}
        <SessionSummaryView
          dialectId={dialectId}
          accuracyPct={accuracyPct}
          firstTryCorrect={firstTryCorrect}
          firstTryCount={firstTryCount}
          quizTotalCount={quizTotalCount}
          bestStreak={bestStreak}
          elapsedSec={elapsedSec}
          reviewLog={reviewLog}
          reviewTab={reviewTab}
          skillUnlocked={skillUnlocked}
          passedGate={passedGate}
          waveInfo={waveInfo}
          reducedMotion={reducedMotion}
          onChangeReviewTab={setReviewTab}
          onPracticeMissed={(mistakes) => {
            const retryItems = mistakes.map((m, i) => ({
              ...m.exercise,
              id: `${m.exercise.id}:mr:${i}`,
            }));
            // Fresh practice state so we NEVER overwrite the completed lesson session
            setActiveSessionId(null);
            setBaseExercises(retryItems);
            setQueue(retryItems);
            setCurrentIndex(0);
            setReviewLog([]);
            setFirstAttempts(new Map());
            setResponseTimes([]);
            setStreak(0);
            setBestStreak(0);
            setFinishError(null);
            setSessionStartMs(Date.now());
            setElapsedSec(0);
            setFinished(false);
          }}
          onExit={onExit}
        />
      </div>
    );
  }

  if (!current) {
    return (
      <div className="lesson-stage mx-auto max-w-[36rem] p-8 text-center">
        <p className="text-[var(--muted)]">No exercises found for this mode yet.</p>
        <button type="button" onClick={onExit} className="button button--primary mt-4 min-h-[3rem]">
          Back
        </button>
      </div>
    );
  }

  const statusTag =
    current.reinforcementSource && current.reinforcementSource !== "current"
      ? current.reinforcementSource === "remedial_burst"
        ? "repair"
        : current.reinforcementSource === "spiral_weak"
          ? "review"
          : current.reinforcementSource === "ai_custom"
            ? "targeted"
            : null
      : null;

  // Strip redundant instruction sentences where the prompt/options already explain the task
  const visiblePromptQuestion = getVisiblePromptQuestion(current);

  const hintText =
    current.kind === "dialogue_sprint" && activeDialogueHint && hintLevel === 1
      ? activeDialogueHint
      : hintLevel === 1
        ? current.hintLevels?.nudge ?? current.expectedTranslit[0] ?? null
        : hintLevel === 2
          ? current.hintLevels?.skeleton ?? current.expectedTranslit[0] ?? null
          : hintLevel === 3
            ? current.hintLevels?.full ?? current.expectedTranslit[0] ?? null
            : null;

  const manualSubmitDisabled =
    submitting ||
    (current.kind === "tile_build" || current.kind === "morphology_snap"
      ? pickedTileIds.length === 0
      : current.kind === "clitic_surgery"
        ? Object.keys(cliticAssignments).length === 0
        : !typedInput.trim());

  const showChoiceOrListen = isChoiceViewKind(current.kind);

  return (
    <div
      style={mobileViewportStyle}
      className="session-player-shell mx-auto flex w-full max-w-[54rem] flex-col gap-3 overflow-x-hidden pb-44 sm:pb-6"
    >
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="glass-pill min-h-[2.5rem] sm:min-h-[2.15rem]"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span className="max-w-[9.5rem] truncate sm:max-w-[18rem]">{title}</span>
        </button>
        <div className="flex items-center gap-1.5">
          {grammarNote && (
            <button
              type="button"
              onClick={() => setShowGrammarDrawer((v) => !v)}
              className={`glass-pill min-h-[2.5rem] text-[var(--text-soft)] hover:text-[var(--text)] sm:min-h-[2.15rem] ${
                showGrammarDrawer ? "border-[var(--note-line)] bg-[var(--note-soft)] text-[var(--note)]" : ""
              }`}
              title="Grammar rule (F1)"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--note)]" />
              <span className="hidden sm:inline">Rule</span>
            </button>
          )}
          {current.invisibleInkEligible && !isEarFirstKind(current.kind) && (
            <button
              type="button"
              onClick={() => setInkEnabled((v) => !v)}
              className={`glass-pill min-h-[2.5rem] sm:min-h-[2.15rem] ${
                inkEnabled ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
              }`}
              title="Invisible Ink veil (Alt+F)"
            >
              {inkEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">Ink</span>
            </button>
          )}
        </div>
      </div>

      {/* Slim hairline progress shown only on mobile when soft keyboard is open */}
      <div className="kb-slim-progress progress-track hidden h-[2px] shrink-0 bg-white/[0.06]">
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Scrollable session body — keeps prompt & typing input cleanly above .thumb-dock */}
      <div ref={scrollContainerRef} className="session-player-scroll flex flex-col gap-3">
      {/* Serene hairline progress on teach_card; full stats pill only when quizzing */}
      {current.kind === "teach_card" ? (
        <div className="kb-hide flex flex-col gap-2 px-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[12px] text-[var(--muted)] tabular-nums">
            <span className="min-w-0 font-medium text-[var(--text-soft)]">
              New word {teachPosition} of {teachTotal}
            </span>
            {waveInfo && waveInfo.totalBatches > 1 && (
              <span className="min-w-0 truncate text-[11px] sm:text-[12px]">
                Wave {waveInfo.batch}/{waveInfo.totalBatches} · {waveInfo.introducedCount}/{waveInfo.totalInSkill}
              </span>
            )}
          </div>
          <div className="progress-track h-[2px] bg-white/[0.06]">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      ) : (
        <div className="kb-hide flex flex-col gap-2">
          <div className="stats-pill-bar relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 overflow-hidden px-3.5 py-2 sm:px-5 sm:py-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 sm:gap-7">
              <div className="flex flex-col">
                <span className="text-[0.95rem] font-semibold tabular-nums text-[var(--accent)] sm:text-[1rem]">
                  {firstTryCount > 0 ? `${accuracyPct}%` : "—"}
                </span>
                <span className="text-[10px] font-medium text-[var(--muted)]">
                  First-try
                </span>
              </div>
              <div className="flex flex-col">
                <span
                  className={`inline-flex items-center gap-1 text-[0.95rem] font-semibold tabular-nums sm:text-[1rem] ${
                    streak >= 3 ? "text-[var(--correct)]" : "text-[var(--text-soft)]"
                  }`}
                >
                  {streak}
                  {streak >= 3 && (
                    <Flame
                      className={`h-3.5 w-3.5 text-[var(--correct)] ${
                        reducedMotion ? "" : "animate-check-pop"
                      }`}
                    />
                  )}
                </span>
                <span className="text-[10px] font-medium text-[var(--muted)]">
                  Streak
                </span>
              </div>
              <div className="hidden flex-col sm:flex">
                <span className="text-[1rem] font-semibold tabular-nums text-[var(--text-soft)]">
                  {elapsedSec}s
                </span>
                <span className="text-[10px] font-medium text-[var(--muted)]">
                  Time
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[0.76rem] font-medium tabular-nums text-[var(--muted)]">
              {waveInfo && waveInfo.totalBatches > 1 && (
                <span className="hidden text-[var(--note)] sm:inline">
                  Wave {waveInfo.batch}/{waveInfo.totalBatches} ·
                </span>
              )}
              {teachTotal > 0 ? (
                <span>
                  {isCurrentRetry ? "Retry" : `${quizPosition}/${coreQuizTotal}`}
                  {extraRetryCount > 0 ? ` · +${extraRetryCount} ${extraRetryCount === 1 ? "retry" : "retries"}` : ""}
                </span>
              ) : (
                <span>
                  {isCurrentRetry
                    ? "Retry"
                    : `${Math.min(baseExercises.length, currentIndex + 1)}/${baseExercises.length}`}
                  {extraRetryCount > 0 ? ` · +${extraRetryCount} ${extraRetryCount === 1 ? "retry" : "retries"}` : ""}
                </span>
              )}
            </div>
            <div className="progress-track absolute right-0 bottom-0 left-0 h-[2px] rounded-none bg-white/[0.04]">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          {waveInfo && waveInfo.totalBatches > 1 && (
            <div className="flex items-center justify-between px-1 text-[0.74rem] text-[var(--muted)] tabular-nums sm:hidden">
              <span className="font-medium text-[var(--note)]">
                Wave {waveInfo.batch} of {waveInfo.totalBatches}
              </span>
              <span>
                {waveInfo.introducedCount}/{waveInfo.totalInSkill} words
              </span>
            </div>
          )}
        </div>
      )}

      {saveNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--warn-line)] bg-[var(--warn-soft)] px-3 py-1.5 text-[0.78rem] text-[var(--text-soft)]"
        >
          <span>{saveNotice}</span>
          <button
            type="button"
            onClick={() => setSaveNotice(null)}
            className="text-[0.74rem] font-medium text-[var(--warn)] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible grammar reference drawer */}
      {showGrammarDrawer && grammarNote && (
        <div className="surface-card nateq-card border-[var(--accent-line)] p-4 text-[0.82rem] animate-fade-up">
          <div className="mb-1 font-semibold text-[var(--accent-strong)]">{grammarNote.title}</div>
          <p className="m-0 text-[var(--text-soft)]">
            <BidiText text={grammarNote.summary} dir={pack.dir} />
          </p>
          {grammarNote.englishHook && (
            <p className="m-0 mt-1.5 text-[0.78rem] text-[var(--muted)]">
              <BidiText text={grammarNote.englishHook} dir={pack.dir} />
            </p>
          )}
          {grammarNote.rules.length > 0 && (
            <div className="mt-3 flex flex-col divide-y divide-[var(--border)] border-t border-[var(--border)]">
              {grammarNote.rules.map((r, i) => {
                const showRuleTr = Boolean(
                  r.exampleTr &&
                    showTranslit &&
                    pack.scriptAdapter.normalizeForComparison(r.exampleTr) !==
                      pack.scriptAdapter.normalizeForComparison(r.exampleAr)
                );
                return (
                  <div key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.8rem] font-semibold text-[var(--text)]">{r.label}</div>
                      <div className="text-[0.75rem] text-[var(--muted)]">
                        <BidiText
                          text={showRuleTr ? `${r.pattern} · ${r.exampleTr}` : r.pattern}
                          dir={pack.dir}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`${pack.dir === "rtl" ? "arabic-inline text-[1.15rem]" : "target-inline text-[1.02rem]"} font-semibold text-[var(--text)]`}
                        lang={meta.tts.htmlLang}
                        dir={pack.dir}
                      >
                        {r.exampleAr}
                      </span>
                      <SpeakButton text={r.exampleAr} dialectId={dialectId} variant="icon" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {grammarNote.pitfalls?.length > 0 && (
            <ul className="m-0 mt-2.5 list-disc space-y-1 border-t border-[var(--border)] pl-4 pt-2.5 text-[0.78rem] text-[var(--muted)]">
              {grammarNote.pitfalls.map((p, i) => (
                <li key={i}>
                  <BidiText text={p} dir={pack.dir} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Main Exercise Stage */}
      <div className="lesson-stage flex min-h-[19rem] w-full flex-col items-center justify-center overflow-x-hidden px-4 py-4 sm:min-h-[20rem] sm:px-8 sm:py-6">
        <div className="lesson-stage-inner flex w-full flex-col items-center">
        <StageMetaHeader
          statusTag={statusTag}
          canToggleVowels={canToggleVowels}
          showFullHarakatPeek={showFullHarakatPeek}
          onToggleVowels={() => {
            playTactile("tap", sfx);
            setShowFullHarakatPeek((v) => !v);
          }}
          canHint={!isPlacement && current.kind !== "teach_card" && !feedback}
          hintLevel={hintLevel}
          onAdvanceHint={advanceHint}
        />

        {current.grammarRuleIntro && !feedback && (
          <RuleIntroBanner intro={current.grammarRuleIntro} dialectId={dialectId} />
        )}

        {visiblePromptQuestion && (
          <p className="m-0 mb-2.5 text-center text-[0.9rem] text-[var(--muted)]">
            <BidiText text={visiblePromptQuestion} dir={pack.dir} />
          </p>
        )}

        {hintLevel > 0 && !feedback && (
          <HintLadderBar hintLevel={hintLevel} hintText={hintText} dir={pack.dir} />
        )}

        {current.kind === "teach_card" ? (
          <TeachCardView
            current={current}
            dialectId={dialectId}
            stageNumber={stageNumber}
            displayedArabic={displayedArabic}
            matchedInlineRule={matchedInlineRule}
            onInspectWord={onInspectWord}
            onPeekTranslit={() => setHintLevel((prev) => (prev >= 1 ? prev : 1))}
          />
        ) : showChoiceOrListen ? (
          <ChoiceAndListenViews
            current={current}
            dialectId={dialectId}
            arabiziSettings={prefs.arabiziSettings}
            displayedArabic={displayedArabic}
            showFullHarakatPeek={showFullHarakatPeek}
            inkEnabled={inkEnabled}
            inkRevealed={inkRevealed}
            feedback={Boolean(feedback)}
            submitting={submitting}
            selectedOptionId={selectedOptionId}
            typedInput={typedInput}
            inputRef={inputRef}
            audioCue={audioCue}
            onSelectOption={(opt) => void submitAnswer({ option: opt })}
            onChangeTypedInput={setTypedInput}
            onSubmitTyped={() => void submitAnswer()}
            onInspectWord={onInspectWord}
            onTapCue={() => playTactile("tap", sfx)}
            onSkipCard={goNext}
            onPeekScript={() => setHintLevel((prev) => (prev >= 2 ? prev : 2))}
            onPeekTranslit={() => setHintLevel((prev) => (prev >= 1 ? prev : 1))}
            stageNumber={stageNumber}
          />
        ) : (
          <ProductionAndMorphViews
            current={current}
            dialectId={dialectId}
            arabiziSettings={prefs.arabiziSettings}
            displayedArabic={displayedArabic}
            inkEnabled={inkEnabled}
            inkRevealed={inkRevealed}
            feedback={Boolean(feedback)}
            submitting={submitting}
            typedInput={typedInput}
            pickedTileIds={pickedTileIds}
            cliticAssignments={cliticAssignments}
            hintLevel={hintLevel}
            inputRef={inputRef}
            audioCue={audioCue}
            onChangeTypedInput={setTypedInput}
            onSubmitTyped={() => void submitAnswer()}
            onPickTile={(id) => setPickedTileIds((prev) => [...prev, id])}
            onRemoveTile={(id) => setPickedTileIds((prev) => prev.filter((x) => x !== id))}
            onChangeCliticAssignments={setCliticAssignments}
            onFinishDialogue={(userInput, allCorrect, trapReason) =>
              void submitAnswer({
                userInput,
                selectedOptionCorrect: allCorrect,
                selectedTrapReason: trapReason,
              })
            }
            onSetDialogueAudioText={setDialogueAudioText}
            onTapCue={() => playTactile("tap", sfx)}
            onTileCue={() => playTactile("tile", sfx)}
            onOutcomeCue={(ok) =>
              playTactile(
                ok ? "correct" : "wrong",
                sfx,
                ok ? { streak: streak + 1 } : undefined
              )
            }
            onSkipCard={goNext}
            onPeekScript={() => setHintLevel((prev) => (prev >= 2 ? prev : 2))}
            onPeekTranslit={() => setHintLevel((prev) => (prev >= 1 ? prev : 1))}
            onActiveDialogueHintChange={setActiveDialogueHint}
            onToggleArabicInputScript={(next) => {
              setArabicInputScript(next);
              setTypedInput("");
            }}
            arabicInputScript={arabicInputScript}
            stageNumber={stageNumber}
            soundEffects={sfx}
            reducedMotion={Boolean(prefs.reducedMotion)}
          />
        )}

        {actionError && !feedback && (
          <div
            role="alert"
            className="feedback-panel-warn mt-4 flex w-full max-w-[38rem] flex-wrap items-center justify-between gap-2 rounded-[12px] px-4 py-2.5 text-[0.82rem]"
          >
            <span className="text-[var(--text-soft)]">{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-[0.78rem] font-medium text-[var(--warn)] hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}
        </div>
      </div>
      </div>

      {/* Sleek mobile-docked bottom answer sheet / thumb-zone action dock */}
      <div className="thumb-dock pb-[max(0.65rem,env(safe-area-inset-bottom,0px))] sm:pb-0">
        <div className="mx-auto flex w-full max-w-[44rem] items-center justify-end gap-2.5">
          {current.kind === "teach_card" ? (
            <div className="flex w-full flex-col-reverse items-center gap-1.5 sm:flex-row sm:justify-center sm:gap-5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitAnswer({ alreadyKnown: true })}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border-0 bg-transparent px-3 text-[0.88rem] font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] disabled:opacity-50"
              >
                Already know this
                <kbd className="hidden text-[10px] leading-none sm:inline">k</kbd>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitAnswer({ alreadyKnown: false })}
                className="button button--primary min-h-[3.1rem] w-full rounded-[12px] sm:w-auto sm:min-w-[14rem]"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Got it — practice"}
                <kbd
                  className="hidden text-[10px] leading-none sm:inline"
                  style={{
                    background: "rgba(0, 0, 0, 0.2)",
                    borderColor: "rgba(0, 0, 0, 0.25)",
                    color: "#0d0907",
                  }}
                >
                  enter
                </kbd>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : feedback ? (
            <AnswerFeedbackBanner
              current={current}
              dialectId={dialectId}
              feedback={feedback}
              isIntroStage={isIntroStage}
              remedialAdded={remedialAdded}
              deepCoach={deepCoach}
              coachLoading={coachLoading}
              coachError={coachError}
              aiChecking={aiChecking}
              onExplainRule={() => void explainRule()}
              onOverride={() =>
                void submitAnswer({ userInput: feedback.userAnswer, allowAiJudge: true })
              }
              onInspectWord={onInspectWord}
              onContinue={goNext}
              continueLabel={currentIndex + 1 >= queue.length ? "Finish round" : "Continue"}
              reducedMotion={reducedMotion}
            />
          ) : hasManualSubmit(current) ? (
            <button
              type="button"
              disabled={manualSubmitDisabled}
              onClick={() => void submitAnswer()}
              className="button button--primary min-h-[48px] w-full rounded-[12px] text-[0.92rem] font-semibold sm:w-auto sm:min-w-[11rem]"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
