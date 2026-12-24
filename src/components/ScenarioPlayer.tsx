"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, MessageSquare, XCircle } from "lucide-react";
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
  const [history, setHistory] = useState<Array<{ speaker: string; ar: string; tr: string; en: string; isUser: boolean }>>([]);
  const [showPlain, setShowPlain] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/scenarios/${scenarioId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.scenario) {
          setScenario(d.scenario);
          const first = d.scenario.turns?.[0];
          if (first && first.speaker === "npc") {
            setHistory([{ speaker: first.speakerName, ar: first.ar, tr: first.tr, en: first.en, isUser: false }]);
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
    const nextIdx = turnIdx + 1;
    const nextHistory = [...history];
    if (chosen) {
      nextHistory.push({ speaker: "You", ar: chosen.ar, tr: chosen.tr, en: chosen.en, isUser: true });
    }
    const nextTurn = scenario.turns[nextIdx];
    if (nextTurn && nextTurn.speaker === "npc") {
      nextHistory.push({
        speaker: nextTurn.speakerName,
        ar: nextTurn.ar,
        tr: nextTurn.tr,
        en: nextTurn.en,
        isUser: false,
      });
    }
    setHistory(nextHistory);
    setSelectedChoice(null);
    setTurnIdx(nextIdx);
  };

  return (
    <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-4 pb-24 sm:pb-6 animate-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onExit} className="glass-pill">
          <ArrowLeft className="h-3.5 w-3.5" /> Scenarios
        </button>
        <button
          type="button"
          onClick={() => setShowPlain((v) => !v)}
          className={`glass-pill ${showPlain ? "border-[var(--accent-line)] text-[var(--accent-strong)]" : ""}`}
        >
          {showPlain ? "Unvoweled" : "Voweled"}
        </button>
      </div>

      <div className="nateq-stage p-5 sm:p-7">
        <div className="mb-4 border-b border-[var(--border)] pb-3.5">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            <MessageSquare className="h-3.5 w-3.5" /> {scenario.setting}
          </div>
          <h2 className="m-0 mt-1 text-[1.35rem] font-semibold tracking-tight">{scenario.title}</h2>
          <p className="m-0 mt-1 text-[0.8rem] text-[var(--muted)]">{scenario.objective}</p>
        </div>

        {/* Conversation transcript */}
        <div className="mb-5 flex flex-col gap-3">
          {history.map((msg, i) => (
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
              <div className="text-[1.35rem] font-semibold text-[var(--text)]">
                {onInspectWord ? (
                  <ClickableArabic text={msg.ar} onInspect={onInspectWord} />
                ) : (
                  <span className="arabic-inline" lang="ar">{msg.ar}</span>
                )}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--accent-strong)]">{msg.tr}</div>
              <div className="mt-0.5 text-[0.76rem] text-[var(--text-soft)]/85">{msg.en}</div>
            </div>
          ))}
        </div>

        {/* Turn control */}
        {done ? (
          <div className="nateq-card border-[var(--accent-line)] p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-[var(--correct)]" />
            <h3 className="m-0 text-[1.05rem] font-semibold">Dialogue complete!</h3>
            <p className="m-0 mt-1 text-[0.8rem] text-[var(--muted)]">
              You completed all {scenario.turns.length} turns in natural dialect.
            </p>
            <button type="button" onClick={onExit} className="button button--primary mt-4">
              Done
            </button>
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
              Choose the most natural reply {currentTurn?.hint ? `— Hint: ${currentTurn.hint}` : ""}
            </div>
            {currentTurn?.choices?.map((ch) => {
              const picked = selectedChoice?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={Boolean(selectedChoice)}
                  onClick={() => setSelectedChoice(ch)}
                  className={`nateq-card flex flex-col gap-1 p-3.5 text-left ${
                    !selectedChoice
                      ? "nateq-card-hover"
                      : ch.isBest
                        ? "border-[var(--correct)] bg-[rgba(16,185,129,0.12)]"
                        : picked
                          ? "border-[var(--error)] bg-[var(--error-soft)]"
                          : "opacity-45"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="arabic-inline text-[1.25rem] font-semibold text-[var(--text)]" lang="ar">
                      {showPlain ? ch.plain : ch.ar}
                    </span>
                    {selectedChoice && ch.isBest && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--correct)]" />}
                    {picked && !ch.isBest && <XCircle className="h-4 w-4 shrink-0 text-[var(--error-strong)]" />}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--muted)]">{ch.tr}</span>
                  {selectedChoice && (picked || ch.isBest) && (
                    <p className="m-0 mt-1 text-[0.76rem] text-[var(--text-soft)]">{ch.feedback}</p>
                  )}
                </button>
              );
            })}

            {selectedChoice && (
              <div className="mt-2 flex justify-end">
                <button type="button" onClick={() => advance(selectedChoice)} className="button button--primary">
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
