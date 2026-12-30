"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { ScenarioTurn, ScenarioTurnChoice } from "@/db/schema";
import { withClientTzHeaders } from "@/lib/date";
import { shouldFadeTranslit } from "@/lib/engine/adaptive-policy";
import { extractDialoguePreviewWords } from "@/lib/engine/exercise-generator";
import { buildDrillResultPayload } from "@/lib/fsrs/card-key";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { BidiText } from "./BidiText";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";
import { Badge, MetricValue, SurfaceCard } from "@/components/ui";

export type ScenarioMode = "standard" | "fluency_replay";

export interface TakeSnapshot {
  take: 1 | 2;
  durationMs: number;
  hintCount: number;
  cleanTurns: number;
  totalTurns: number;
}

export function formatElapsedSeconds(ms: number): string {
  const safeSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
}

export function computeTakeDelta(take1: TakeSnapshot, take2: TakeSnapshot) {
  return {
    durationDeltaMs: take2.durationMs - take1.durationMs,
    hintDelta: take2.hintCount - take1.hintCount,
    cleanTurnsDelta: take2.cleanTurns - take1.cleanTurns,
  };
}

interface ScenarioData {
  id: string;
  title: string;
  setting: string;
  objective: string;
  turns: ScenarioTurn[];
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function shuffleChoicesDeterministically(
  choices: ScenarioTurnChoice[],
  seed: string
): ScenarioTurnChoice[] {
  const result = choices.slice();
  let state = hashSeed(seed) || 1;
  for (let i = result.length - 1; i > 0; i--) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    const tmp = result[i];
    const swap = result[j];
    if (tmp !== undefined && swap !== undefined) {
      result[i] = swap;
      result[j] = tmp;
    }
  }
  return result;
}

export function ScenarioPlayer({
  scenarioId,
  dialectId,
  harakatMode = "full",
  fadeTranslit: fadeTranslitProp,
  onExit,
  onInspectWord,
}: {
  scenarioId: string;
  dialectId: TrackId;
  harakatMode?: "adaptive" | "full" | "plain";
  fadeTranslit?: boolean;
  onExit: () => void;
  onInspectWord?: (word: string) => void;
}) {
  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const textDir = activePack.dir;
  const htmlLang = activeMeta.tts.htmlLang;
  const wordCharRegex = activePack.scriptAdapter.wordCharRegex;
  const hasHarakatFading = activePack.features.hasHarakatFading;
  const showTranslit =
    activePack.features.hasArabizi || Boolean(activePack.features.hasTranslitMode);
  const defaultFadeTr =
    fadeTranslitProp ?? shouldFadeTranslit({ mode: harakatMode });
  const [scenario, setScenario] = useState<ScenarioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [turnIdx, setTurnIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ScenarioTurnChoice | null>(null);
  const [showTranslations, setShowTranslations] = useState(false);
  const [showTr, setShowTr] = useState(!defaultFadeTr);
  const [previewDismissed, setPreviewDismissed] = useState(false);
  const [history, setHistory] = useState<
    Array<{ speaker: string; ar: string; plain: string; tr: string; en: string; isUser: boolean }>
  >([]);
  const [showPlain, setShowPlain] = useState(harakatMode === "plain");
  const [mode, setMode] = useState<ScenarioMode>("standard");
  const [take1Snapshot, setTake1Snapshot] = useState<TakeSnapshot | null>(null);
  const [take2Snapshot, setTake2Snapshot] = useState<TakeSnapshot | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const userChoicesRef = useRef<{ total: number; best: number }>({ total: 0, best: 0 });
  const runStartMsRef = useRef<number>(Date.now());
  const hintCountRef = useRef<number>(0);
  const runCountRef = useRef(0);
  const completedRunRef = useRef<string | null>(null);

  useEffect(() => {
    setShowPlain(harakatMode === "plain");
    setShowTr(!(fadeTranslitProp ?? shouldFadeTranslit({ mode: harakatMode })));
  }, [harakatMode, fadeTranslitProp]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setScenario(null);
    setTurnIdx(0);
    setSelectedChoice(null);
    setHistory([]);
    setPreviewDismissed(false);
    setMode("standard");
    setTake1Snapshot(null);
    setTake2Snapshot(null);
    setElapsedMs(0);
    userChoicesRef.current = { total: 0, best: 0 };
    hintCountRef.current = 0;
    runStartMsRef.current = Date.now();
    runCountRef.current = 0;
    completedRunRef.current = null;

    fetch(`/api/scenarios/${scenarioId}`, { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d?.error ?? "Scenario unavailable.");
        }
        return d;
      })
      .then((d) => {
        if (d.scenario) {
          setScenario(d.scenario);
          const first = d.scenario.turns?.[0];
          if (first && first.speaker === "npc") {
            setHistory([
              {
                speaker: first.speakerName,
                ar: first.ar,
                plain: first.plain,
                tr: first.tr,
                en: first.en,
                isUser: false,
              },
            ]);
          }
        } else {
          setLoadError("Scenario unavailable.");
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(err instanceof Error ? err.message : "Scenario unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [scenarioId]);

  useEffect(() => {
    if (history.length > 1) {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [history.length]);

  // Light, non-stressful elapsed timer while in fluency_replay mode (no countdown punishment).
  useEffect(() => {
    if (!scenario || mode !== "fluency_replay" || turnIdx >= scenario.turns.length) return;
    const id = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - runStartMsRef.current));
    }, 1000);
    return () => window.clearInterval(id);
  }, [scenario, mode, turnIdx]);

  // Persist standalone scenario completion into polymorphic FSRS once per run.
  useEffect(() => {
    if (!scenario || turnIdx < scenario.turns.length) return;
    const runKey = `${scenario.id}:${runCountRef.current}`;
    if (completedRunRef.current === runKey) return;
    completedRunRef.current = runKey;

    const total = userChoicesRef.current.total;
    const best = userChoicesRef.current.best;
    const durationMs = Math.max(0, Date.now() - runStartMsRef.current);
    const hintCount = hintCountRef.current;
    const take: 1 | 2 = mode === "fluency_replay" ? 2 : 1;
    const snapshot: TakeSnapshot = {
      take,
      durationMs,
      hintCount,
      cleanTurns: best,
      totalTurns: total,
    };
    if (take === 1) {
      setTake1Snapshot(snapshot);
      setTake2Snapshot(null);
    } else {
      setTake2Snapshot(snapshot);
    }
    setElapsedMs(durationMs);

    const passedScenario = total === 0 || best / total >= 0.75;
    const drillEntry = buildDrillResultPayload({
      exerciseKind: "dialogue_sprint",
      refId: scenario.id,
      cardKind: "scenario",
      cardSubtype: "dialogue_sprint",
      fsrsSkill: "production",
      wasCorrect: passedScenario,
      hintLevelUsed: hintCount > 0 ? 1 : 0,
    });

    void fetch("/api/session/complete", {
      method: "POST",
      headers: withClientTzHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        dialectId,
        mode: "dialogue_sprint",
        cardsSeen: Math.max(1, total),
        cardsCorrect: total > 0 ? best : 1,
        avgResponseMs: total > 0 ? Math.round(durationMs / total) : durationMs,
        summary: {
          scenarioId: scenario.id,
          take,
          durationMs,
          hintCount,
          cleanTurns: best,
          totalTurns: total,
        },
        ...(drillEntry ? { drillResults: [drillEntry] } : {}),
      }),
    }).catch(() => {
      // Non-blocking: completion screen remains usable if offline.
    });
  }, [scenario, turnIdx, dialectId, mode]);

  if (loading) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (loadError || !scenario) {
    return (
      <div className="surface-card mx-auto max-w-[36rem] p-8 text-center">
        <p className="m-0 text-[0.92rem] text-[var(--muted)]">
          {loadError ?? "Scenario unavailable."}
        </p>
        <button type="button" onClick={onExit} className="button button--primary mt-4 min-h-[44px]">
          Back
        </button>
      </div>
    );
  }

  const currentTurn = scenario.turns[turnIdx];
  const done = turnIdx >= scenario.turns.length;
  const previewWords = extractDialoguePreviewWords(scenario.turns, 4);
  const showPreview = previewWords.length > 0 && !previewDismissed && turnIdx === 0 && !selectedChoice;

  const advance = (chosen?: ScenarioTurnChoice) => {
    let nextIdx = turnIdx + 1;
    if (chosen?.nextTurnId) {
      const targetIdx = scenario.turns.findIndex((t) => t.id === chosen.nextTurnId);
      if (targetIdx >= 0) nextIdx = targetIdx;
    }

    const nextHistory = [...history];
    if (chosen) {
      userChoicesRef.current.total += 1;
      if (chosen.isBest) userChoicesRef.current.best += 1;
      nextHistory.push({
        speaker: "You",
        ar: chosen.ar,
        plain: chosen.plain,
        tr: chosen.tr,
        en: chosen.en,
        isUser: true,
      });
    }
    const nextTurn = scenario.turns[nextIdx];
    if (nextTurn && nextTurn.speaker === "npc") {
      nextHistory.push({
        speaker: nextTurn.speakerName,
        ar: nextTurn.ar,
        plain: nextTurn.plain,
        tr: nextTurn.tr,
        en: nextTurn.en,
        isUser: false,
      });
    }
    setHistory(nextHistory);
    setSelectedChoice(null);
    setTurnIdx(nextIdx);
  };

  const restart = (nextMode: ScenarioMode = "standard") => {
    const first = scenario.turns[0];
    userChoicesRef.current = { total: 0, best: 0 };
    hintCountRef.current = 0;
    runStartMsRef.current = Date.now();
    runCountRef.current += 1;
    setElapsedMs(0);
    setMode(nextMode);
    if (nextMode === "fluency_replay") {
      setPreviewDismissed(true);
      setShowTranslations(false);
      setShowTr(false);
      if (hasHarakatFading) setShowPlain(true);
    } else {
      setTake1Snapshot(null);
      setTake2Snapshot(null);
      setShowPlain(harakatMode === "plain");
      setShowTr(!(fadeTranslitProp ?? shouldFadeTranslit({ mode: harakatMode })));
    }
    setTurnIdx(0);
    setSelectedChoice(null);
    setHistory(
      first && first.speaker === "npc"
        ? [
            {
              speaker: first.speakerName,
              ar: first.ar,
              plain: first.plain,
              tr: first.tr,
              en: first.en,
              isUser: false,
            },
          ]
        : []
    );
  };

  const toggleTr = () => {
    setShowTr((v) => {
      const next = !v;
      if (next) hintCountRef.current += 1;
      return next;
    });
  };

  const toggleTranslations = () => {
    setShowTranslations((v) => {
      const next = !v;
      if (next) hintCountRef.current += 1;
      return next;
    });
  };

  const togglePlain = () => {
    setShowPlain((v) => {
      const next = !v;
      if (!next) hintCountRef.current += 1;
      return next;
    });
  };

  const showReplayComparison = Boolean(mode === "fluency_replay" && take1Snapshot && take2Snapshot);
  const takeDelta =
    take1Snapshot && take2Snapshot ? computeTakeDelta(take1Snapshot, take2Snapshot) : null;

  return (
    <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-5 pb-[max(6rem,calc(5rem+env(safe-area-inset-bottom,0px)))] sm:pb-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onExit} className="glass-pill min-h-[44px] sm:min-h-[40px]">
          <ArrowLeft className="h-3.5 w-3.5" /> Scenarios
        </button>
        <div className="flex flex-wrap items-center gap-1.5">
          {mode === "fluency_replay" && !done && (
            <Badge tone="accent" size="sm" className="tabular-nums">
              Take 2 · {formatElapsedSeconds(elapsedMs)}
            </Badge>
          )}
          {showTranslit && (
            <button
              type="button"
              onClick={toggleTr}
              aria-pressed={showTr}
              className={`glass-pill min-h-[44px] sm:min-h-[40px] ${
                showTr ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
              }`}
            >
              {showTr ? "Hide tr" : "Show tr"}
            </button>
          )}
          <button
            type="button"
            onClick={toggleTranslations}
            aria-pressed={showTranslations}
            className={`glass-pill min-h-[44px] sm:min-h-[40px] ${
              showTranslations ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
            }`}
          >
            {showTranslations ? "Hide EN" : "Show EN"}
          </button>
          {hasHarakatFading && (
            <button
              type="button"
              onClick={togglePlain}
              aria-pressed={showPlain}
              className={`glass-pill min-h-[44px] sm:min-h-[40px] ${
                showPlain ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""
              }`}
            >
              {showPlain ? "Plain" : "Voweled"}
            </button>
          )}
        </div>
      </div>

      <section className="flex flex-col gap-6 px-1 sm:px-2">
        <header className="border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="tabular-nums">Dialogue · {scenario.turns.length} turns</span>
          </div>
          <h2 className="font-display-serif m-0 mt-1.5 text-balance text-[1.6rem] font-medium leading-[1.15] text-[var(--text)] sm:text-[1.9rem]">
            {scenario.title}
          </h2>
          <p className="m-0 mt-1.5 text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
            <BidiText text={scenario.setting} dir={textDir} />
          </p>
          <p className="m-0 mt-1 text-[0.82rem] leading-relaxed text-[var(--muted)]">
            <BidiText text={scenario.objective} dir={textDir} />
          </p>
        </header>

        {/* Pre-dialogue vocabulary micro-intro */}
        {showPreview ? (
          <div className="animate-fade-up flex flex-col gap-4 border-t border-[var(--border)] pt-5">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                Before you start
              </div>
              <h3 className="font-display-serif m-0 mt-1 text-[1.2rem] font-medium text-[var(--text)]">
                Key words you&apos;ll hear
              </h3>
            </div>
            <div className="surface-card flex flex-col divide-y divide-[var(--border)] rounded-[18px] border border-[var(--border)] bg-[var(--panel)]/70 px-4 py-1">
              {previewWords.map((w, idx) => (
                <div
                  key={`${w.ar}:${idx}`}
                  className="flex min-h-[3.5rem] items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[0.9rem] font-medium text-[var(--text)]">{w.en}</div>
                    {showTranslit && showTr && w.tr && (
                      <div className="mt-0.5 text-[12px] text-[var(--muted)]">{w.tr}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`${
                        textDir === "rtl" ? "arabic-inline text-[1.25rem]" : "text-[1.04rem]"
                      } font-semibold text-[var(--text)]`}
                      dir={textDir}
                      lang={htmlLang}
                    >
                      {w.ar}
                    </span>
                    <SpeakButton text={w.ar} dialectId={dialectId} variant="icon" />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  runStartMsRef.current = Date.now();
                  setPreviewDismissed(true);
                }}
                className="button button--primary min-h-[44px] px-5"
              >
                Start conversation <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
        <>
        {/* Calm tonal chat bubbles */}
        <div className="flex flex-col gap-3.5">
          {history.map((msg, i) => {
            const display = hasHarakatFading && showPlain ? msg.plain : msg.ar;
            return (
              <div
                key={`${i}-${msg.isUser ? "u" : "n"}`}
                className={`animate-fade-up max-w-[88%] px-4 py-3 ${
                  msg.isUser
                    ? "ml-auto rounded-[20px] rounded-br-[6px] bg-[var(--accent-soft)] text-[var(--text)]"
                    : "mr-auto rounded-[20px] rounded-bl-[6px] bg-[var(--panel-raised)] text-[var(--text)]"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span
                    className={`text-[11px] font-medium uppercase tracking-[0.08em] ${
                      msg.isUser ? "text-[var(--accent-strong)]" : "text-[var(--muted)]"
                    }`}
                  >
                    {msg.speaker}
                  </span>
                  <SpeakButton text={msg.ar} dialectId={dialectId} variant="icon" />
                </div>
                <div
                  className={`${
                    textDir === "rtl"
                      ? "arabic-reading text-[1.42rem] leading-[1.82]"
                      : "text-[1.08rem] leading-[1.55]"
                  } font-semibold text-[var(--text)]`}
                  dir={textDir}
                  lang={htmlLang}
                >
                  {onInspectWord ? (
                    <ClickableArabic
                      text={display}
                      dir={textDir}
                      lang={htmlLang}
                      wordCharRegex={wordCharRegex}
                      onInspect={onInspectWord}
                    />
                  ) : (
                    <span className={textDir === "rtl" ? "arabic-inline" : ""} lang={htmlLang} dir={textDir}>
                      <bdi dir={textDir}>{display}</bdi>
                    </span>
                  )}
                </div>
                {showTranslit && showTr && msg.tr && msg.tr !== msg.ar && (
                  <div className="mt-1 text-[12px] text-[var(--text-soft)]">{msg.tr}</div>
                )}
                {showTranslations && (
                  <div className="mt-0.5 text-[0.84rem] leading-relaxed text-[var(--muted)]">
                    <BidiText text={msg.en} dir={textDir} />
                  </div>
                )}
              </div>
            );
          })}
          <div ref={transcriptEndRef} />
        </div>

        {/* Turn control */}
        {done ? (
          <div className="feedback-panel-ok animate-fade-up rounded-[20px] p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2.5 h-7 w-7 text-[var(--correct)]" />
            <h3 className="font-display-serif m-0 text-[1.3rem] font-medium text-[var(--text)]">
              {mode === "fluency_replay" ? "Second Take complete" : "Dialogue complete"}
            </h3>
            <p className="m-0 mt-1.5 text-[0.86rem] text-[var(--muted)]">
              You finished <BidiText text={scenario.title} dir={textDir} /> in natural {activeMeta.name}.
            </p>

            {showReplayComparison && take1Snapshot && take2Snapshot && takeDelta && (
              <SurfaceCard as="div" className="mt-5 p-4 text-left sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                    Take 1 vs. Take 2
                  </span>
                  <Badge tone="correct" size="xs">
                    Fluency replay
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Time</div>
                    <MetricValue size="sm" as="div" className="mt-1">
                      {formatElapsedSeconds(take2Snapshot.durationMs)}
                    </MetricValue>
                    <div className="mt-0.5 text-[11px] tabular-nums text-[var(--text-soft)]">
                      vs {formatElapsedSeconds(take1Snapshot.durationMs)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Hints</div>
                    <MetricValue size="sm" as="div" className="mt-1">
                      {take2Snapshot.hintCount}
                    </MetricValue>
                    <div className="mt-0.5 text-[11px] tabular-nums text-[var(--text-soft)]">
                      vs {take1Snapshot.hintCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Clean turns</div>
                    <MetricValue size="sm" as="div" className="mt-1">
                      {take2Snapshot.cleanTurns}/{take2Snapshot.totalTurns}
                    </MetricValue>
                    <div className="mt-0.5 text-[11px] tabular-nums text-[var(--text-soft)]">
                      vs {take1Snapshot.cleanTurns}/{take1Snapshot.totalTurns}
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {mode === "standard" && (
                <button
                  type="button"
                  onClick={() => restart("fluency_replay")}
                  className="button button--primary min-h-[44px]"
                >
                  <RotateCcw className="h-4 w-4" /> Second Take (no hints)
                </button>
              )}
              <button
                type="button"
                onClick={() => restart("standard")}
                className="button button--ghost min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" /> Replay
              </button>
              <button
                type="button"
                onClick={onExit}
                className={
                  mode === "standard"
                    ? "button button--ghost min-h-[44px]"
                    : "button button--primary min-h-[44px]"
                }
              >
                Done
              </button>
            </div>
          </div>
        ) : currentTurn?.speaker === "npc" ? (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => advance()}
              className="button button--primary min-h-[44px] px-5"
            >
              Reply <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="animate-fade-up flex flex-col gap-2.5 border-t border-[var(--border)] pt-5">
            <div className="text-[0.84rem] font-medium text-[var(--muted)]">
              Pick the most natural reply
              {currentTurn?.hint && mode !== "fluency_replay" ? (
                <>
                  {" — "}
                  <BidiText text={currentTurn.hint} dir={textDir} className="text-[var(--text-soft)]" />
                </>
              ) : null}
            </div>

            {(currentTurn?.choices
              ? shuffleChoicesDeterministically(
                  currentTurn.choices,
                  `${scenario.id}:${currentTurn.id}`
                )
              : []
            ).map((ch) => {
              const picked = selectedChoice?.id === ch.id;
              const choiceDisplay = hasHarakatFading && showPlain ? ch.plain : ch.ar;
              const rowClass = !selectedChoice
                ? "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)]"
                : ch.isBest
                  ? "border-[var(--correct-line)] bg-[var(--correct-soft)]"
                  : picked
                    ? "border-[var(--error-line)] bg-[var(--error-soft)]"
                    : "border-transparent bg-[var(--panel-soft)] opacity-50";

              return (
                <div
                  key={ch.id}
                  className={`flex items-start gap-2 rounded-[16px] border px-3.5 py-3 transition-colors ${rowClass}`}
                >
                  <div
                    role="button"
                    tabIndex={selectedChoice ? -1 : 0}
                    aria-disabled={Boolean(selectedChoice)}
                    onClick={() => {
                      if (!selectedChoice) setSelectedChoice(ch);
                    }}
                    onKeyDown={(e) => {
                      if (selectedChoice) return;
                      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setSelectedChoice(ch);
                      }
                    }}
                    className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-start gap-1 text-left ${
                      selectedChoice ? "cursor-default" : "cursor-pointer"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`${
                          textDir === "rtl" ? "arabic-reading text-[1.28rem]" : "text-[1.05rem]"
                        } font-semibold text-[var(--text)]`}
                        dir={textDir}
                        lang={htmlLang}
                      >
                        {onInspectWord ? (
                          <ClickableArabic
                            text={choiceDisplay}
                            dir={textDir}
                            lang={htmlLang}
                            wordCharRegex={wordCharRegex}
                            onInspect={onInspectWord}
                          />
                        ) : (
                          <bdi dir={textDir}>{choiceDisplay}</bdi>
                        )}
                      </span>
                      {selectedChoice && ch.isBest && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--correct)]" />
                      )}
                      {picked && !ch.isBest && (
                        <XCircle className="h-4 w-4 shrink-0 text-[var(--error-strong)]" />
                      )}
                    </div>
                    {showTranslit && showTr && ch.tr && ch.tr !== ch.ar && (
                      <span className="text-[12px] text-[var(--text-soft)]">{ch.tr}</span>
                    )}
                    {(selectedChoice || showTranslations) && (
                      <span className="text-[0.82rem] leading-snug text-[var(--muted)]">
                        <BidiText text={ch.en} dir={textDir} />
                      </span>
                    )}
                    {selectedChoice && (picked || ch.isBest) && (
                      <span className="mt-1 text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                        <BidiText text={ch.feedback} dir={textDir} />
                      </span>
                    )}
                  </div>
                  <SpeakButton
                    text={ch.ar}
                    dialectId={dialectId}
                    variant="icon"
                    className="mt-0.5 shrink-0"
                  />
                </div>
              );
            })}

            {selectedChoice && (
              <div className="mt-2 flex items-center justify-end gap-2.5">
                {!selectedChoice.isBest && !selectedChoice.nextTurnId && (
                  <button
                    type="button"
                    onClick={() => setSelectedChoice(null)}
                    className="button button--ghost min-h-[44px]"
                  >
                    Try again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => advance(selectedChoice)}
                  className="button button--primary min-h-[44px] px-5"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
        </>
        )}
      </section>
    </div>
  );
}
