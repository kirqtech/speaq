"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import type { ReviewEntry, WaveInfoDTO } from "./helpers";

function MetricRing({
  pct,
  colorVar,
  label,
  valueText,
}: {
  pct: number;
  colorVar: string;
  label: string;
  valueText: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-[6.5rem] w-[6.5rem] sm:h-[7.25rem] sm:w-[7.25rem]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="7"
          />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={`var(${colorVar})`}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono text-[1.35rem] font-medium leading-none tracking-[-0.04em] sm:text-[1.5rem]"
            style={{ color: `var(${colorVar})` }}
          >
            {valueText}
          </span>
        </div>
      </div>
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </span>
    </div>
  );
}

export function SessionSummaryView({
  accuracyPct,
  firstTryCorrect,
  firstTryCount,
  quizTotalCount,
  bestStreak,
  elapsedSec,
  reviewLog,
  reviewTab,
  skillUnlocked,
  passedGate,
  waveInfo,
  onChangeReviewTab,
  onPracticeMissed,
  onExit,
}: {
  accuracyPct: number;
  firstTryCorrect: number;
  firstTryCount: number;
  quizTotalCount: number;
  bestStreak: number;
  elapsedSec: number;
  reviewLog: ReviewEntry[];
  reviewTab: "mistakes" | "all";
  skillUnlocked: boolean;
  passedGate: {
    passed: boolean;
    required: number;
    waveSavedOnly?: boolean;
  } | null;
  waveInfo?: WaveInfoDTO | null;
  onChangeReviewTab: (tab: "mistakes" | "all") => void;
  onPracticeMissed: (mistakes: ReviewEntry[]) => void;
  onExit: () => void;
}) {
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

  const secondRingPct = waveInfo
    ? Math.round((waveInfo.introducedCount / Math.max(1, waveInfo.totalInSkill)) * 100)
    : quizTotalCount > 0
      ? Math.round((Math.min(quizTotalCount, firstTryCorrect) / quizTotalCount) * 100)
      : accuracyPct;

  const secondRingLabel = waveInfo
    ? `Wave ${waveInfo.batch}/${waveInfo.totalBatches}`
    : passedGate
      ? `Gate ${passedGate.required}%`
      : "Mastered";

  const secondRingValue = waveInfo
    ? `${waveInfo.introducedCount}/${waveInfo.totalInSkill}`
    : `${Math.min(quizTotalCount, firstTryCorrect)}/${Math.max(1, quizTotalCount)}`;

  return (
    <div className="mx-auto w-full max-w-[44rem] pb-28 pt-3 animate-fade-up sm:py-4">
      <div className="hero-surface nateq-stage px-5 py-6 text-center sm:p-9">
        <p className="m-0 mb-4 text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-[var(--accent-strong)]">
          {statusLine}
        </p>

        {/* Distinct --correct vs --accent calm editorial rings */}
        <div className="my-4 flex flex-wrap items-center justify-center gap-8 sm:gap-12">
          <MetricRing
            pct={accuracyPct}
            colorVar="--correct"
            label="First-try"
            valueText={`${accuracyPct}%`}
          />
          <MetricRing
            pct={secondRingPct}
            colorVar="--accent"
            label={secondRingLabel}
            valueText={secondRingValue}
          />
        </div>

        <div className="my-5 grid grid-cols-2 gap-2.5 border-y border-[var(--border)] py-4 sm:grid-cols-4">
          {[
            ["first-try", `${firstTryCorrect} / ${firstTryCount || quizTotalCount}`],
            ["best streak", `${bestStreak}`],
            ["pace", `${wpm} wpm`],
            ["time", `${elapsedSec}s`],
          ].map(([label, value]) => (
            <div key={label} className="surface-card nateq-card flex flex-col gap-1 p-3">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                {label}
              </span>
              <strong className="font-mono text-[1.1rem] font-medium text-[var(--text-soft)]">
                {value}
              </strong>
            </div>
          ))}
        </div>

        <div className="surface-card nateq-card mx-auto mb-4 max-w-[36rem] p-4 text-left sm:mb-6">
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--border)] pb-2.5">
            <button
              type="button"
              onClick={() => onChangeReviewTab("mistakes")}
              className={`min-h-[2.75rem] rounded-full px-3.5 py-1 text-[0.76rem] font-medium sm:min-h-[2rem] sm:px-3 sm:text-[0.72rem] ${
                reviewTab === "mistakes"
                  ? "bg-white/10 text-white"
                  : "text-[var(--muted)] hover:text-white"
              }`}
            >
              Missed ({firstTryMistakes.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeReviewTab("all")}
              className={`min-h-[2.75rem] rounded-full px-3.5 py-1 text-[0.76rem] font-medium sm:min-h-[2rem] sm:px-3 sm:text-[0.72rem] ${
                reviewTab === "all"
                  ? "bg-white/10 text-white"
                  : "text-[var(--muted)] hover:text-white"
              }`}
            >
              All ({reviewLog.length})
            </button>
          </div>
          {list.length === 0 ? (
            <p className="py-4 text-center text-[0.82rem] text-[var(--muted)]">
              Clean first-try round — zero misses.
            </p>
          ) : (
            <ul className="m-0 flex max-h-[16rem] list-none flex-col gap-2 overflow-y-auto p-0">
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
                  <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                    {entry.exercise.expectedEn}
                  </div>
                  {!entry.wasCorrect && entry.explanation && (
                    <div className="mt-1 text-[0.74rem] text-[var(--error-strong)]">
                      {entry.explanation}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sticky mobile thumb-dock */}
        <div className="thumb-dock fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 px-4 py-3 pb-[max(0.8rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="mx-auto flex w-full max-w-[36rem] flex-col gap-2 sm:flex-row sm:items-center sm:justify-center sm:gap-2.5">
            {firstTryMistakes.length > 0 && (
              <button
                type="button"
                onClick={() => onPracticeMissed(firstTryMistakes)}
                className="button button--accent min-h-[3rem] w-full sm:w-auto sm:min-w-[11rem]"
              >
                <RotateCcw className="h-4 w-4" /> Practice missed
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="button button--primary min-h-[3rem] w-full sm:w-auto sm:min-w-[11rem]"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
