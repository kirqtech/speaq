"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { DialectId, ScenarioTurn, ScenarioTurnChoice } from "@/db/schema";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";

interface ScenarioData {
  id: string;
  title: string;
  setting: string;
  objective: string;
  turns: ScenarioTurn[];
}

export function ScenarioPlayer({
  scenarioId,
  dialectId,
  onExit,
  onInspectWord,
}: {
  scenarioId: string;
  dialectId: DialectId;
  onExit: () => void;
  onInspectWord?: (word: string) => void;
}) {
  const [scenario, setScenario] = useState<ScenarioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [turnIdx, setTurnIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<ScenarioTurnChoice | null>(null);
  const [showTranslations, setShowTranslations] = useState(true);
  const [history, setHistory] = useState<
    Array<{ speaker: string; ar: string; plain: string; tr: string; en: string; isUser: boolean }>
  >([]);
  const [showPlain, setShowPlain] = useState(false);

  useEffect(() => {
    setLoading(true);
    setTurnIdx(0);
    setSelectedChoice(null);
    setHistory([]);
    fetch(`/api/scenarios/${scenarioId}`)
      .then((r) => r.json())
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
        }
      })
      .finally(() => setLoading(false));
  }, [scenarioId]);

  if (loading) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="nateq-stage p-8 text-center">
        <p className="text-[var(--muted)]">Scenario unavailable.</p>
        <button type="button" onClick={onExit} className="button button--primary mt-4">
          Back
        </button>
      </div>
    );
  }

  const currentTurn = scenario.turns[turnIdx];
  const done = turnIdx >= scenario.turns.length;

  const advance = (chosen?: ScenarioTurnChoice) => {
    // Honor real nextTurnId branching when defined!
    let nextIdx = turnIdx + 1;
    if (chosen?.nextTurnId) {
      const targetIdx = scenario.turns.findIndex((t) => t.id === chosen.nextTurnId);
      if (targetIdx >= 0) nextIdx = targetIdx;
    }

    const nextHistory = [...history];
    if (chosen) {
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

  const restart = () => {
    const first = scenario.turns[0];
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

  return (
    <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-4 pb-24 sm:pb-6 animate-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onExit} className="glass-pill">
          <ArrowLeft className="h-3.5 w-3.5" /> Scenarios
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslations((v) => !v)}
            className="glass-pill"
          >
            {showTranslations ? "Hide EN" : "Show EN"}
          </button>
          <button
            type="button"
            onClick={() => setShowPlain((v) => !v)}
            className={`glass-pill ${showPlain ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""}`}
          >
            {showPlain ? "Plain" : "Voweled"}
          </button>
        </div>
      </div>

      <div className="nateq-stage p-5 sm:p-7">
        <div className="mb-4 border-b border-[var(--border)] pb-3.5">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <MessageSquare className="h-3.5 w-3.5" /> {scenario.setting}
          </div>
          <h2 className="m-0 mt-1 text-[1.35rem] font-semibold tracking-tight">{scenario.title}</h2>
          <p className="m-0 mt-1 text-[0.8rem] text-[var(--muted)]">{scenario.objective}</p>
        </div>

        {/* Conversation transcript (respects showPlain consistently!) */}
        <div className="mb-5 flex flex-col gap-3">
          {history.map((msg, i) => {
            const display = showPlain ? msg.plain : msg.ar;
            return (
              <div
                key={i}
                className={`max-w-[88%] rounded-[14px] border px-4 py-3 ${
                  msg.isUser
                    ? "ml-auto border-[var(--accent-line)] bg-[var(--accent-soft)]"
                    : "mr-auto border-[var(--border-glass)] bg-white/[0.03]"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {msg.speaker}
                  </span>
                  <SpeakButton text={msg.ar} dialectId={dialectId} variant="icon" />
                </div>
                <div className="arabic-reading text-[1.35rem] font-semibold text-[var(--text)]">
                  {onInspectWord ? (
                    <ClickableArabic text={display} onInspect={onInspectWord} />
                  ) : (
                    <span className="arabic-inline" lang="ar">
                      {display}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[var(--text-soft)]">{msg.tr}</div>
                {showTranslations && (
                  <div className="mt-0.5 text-[0.76rem] text-[var(--muted)]">{msg.en}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Turn control */}
        {done ? (
          <div className="feedback-panel-ok rounded-[14px] border p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-[var(--correct)]" />
            <h3 className="m-0 text-[1.05rem] font-semibold text-[var(--text)]">
              Dialogue complete
            </h3>
            <p className="m-0 mt-1 text-[0.8rem] text-[var(--muted)]">
              You finished {scenario.title} in natural dialect.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button type="button" onClick={restart} className="button button--ghost">
                <RotateCcw className="h-4 w-4" /> Replay
              </button>
              <button type="button" onClick={onExit} className="button button--primary">
                Done
              </button>
            </div>
          </div>
        ) : currentTurn?.speaker === "npc" ? (
          <div className="flex justify-end">
            <button type="button" onClick={() => advance()} className="button button--primary">
              Reply <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="text-[0.76rem] font-medium text-[var(--muted)]">
              Pick the most natural reply
              {currentTurn?.hint ? ` — ${currentTurn.hint}` : ""}
            </div>
            {currentTurn?.choices?.map((ch) => {
              const picked = selectedChoice?.id === ch.id;
              return (
                <div
                  key={ch.id}
                  className={`nateq-card flex flex-col gap-1 p-3.5 text-left ${
                    !selectedChoice
                      ? "nateq-card-hover cursor-pointer"
                      : ch.isBest
                        ? "border-[var(--correct-line)] bg-[var(--correct-soft)]"
                        : picked
                          ? "border-[var(--error)] bg-[var(--error-soft)]"
                          : "opacity-45"
                  }`}
                  onClick={() => {
                    if (!selectedChoice) setSelectedChoice(ch);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (!selectedChoice && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      setSelectedChoice(ch);
                    }
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="arabic-reading text-[1.25rem] font-semibold text-[var(--text)]"
                      lang="ar"
                    >
                      {showPlain ? ch.plain : ch.ar}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <SpeakButton text={ch.ar} dialectId={dialectId} variant="icon" />
                      {selectedChoice && ch.isBest && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--correct)]" />
                      )}
                      {picked && !ch.isBest && (
                        <XCircle className="h-4 w-4 text-[var(--error-strong)]" />
                      )}
                    </div>
                  </div>
                  {(selectedChoice || showTranslations) && (
                    <span className="text-[0.76rem] text-[var(--muted)]">{ch.en}</span>
                  )}
                  {selectedChoice && (
                    <span className="font-mono text-[11px] text-[var(--text-soft)]">{ch.tr}</span>
                  )}
                  {selectedChoice && (picked || ch.isBest) && (
                    <p className="m-0 mt-1 text-[0.76rem] text-[var(--text-soft)]">{ch.feedback}</p>
                  )}
                </div>
              );
            })}

            {selectedChoice && (
              <div className="mt-2 flex items-center justify-end gap-2">
                {!selectedChoice.isBest && !selectedChoice.nextTurnId && (
                  <button
                    type="button"
                    onClick={() => setSelectedChoice(null)}
                    className="button button--ghost"
                  >
                    Try again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => advance(selectedChoice)}
                  className="button button--primary"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
