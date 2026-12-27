"use client";

import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ReviewEntry, WaveInfoDTO } from "./helpers";

function MetricRing({
  pct,
  colorVar,
  label,
  valueText,
  celebrate = false,
}: {
  pct: number;
  colorVar: string;
  label: string;
  valueText: string;
  celebrate?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative h-[6.25rem] w-[6.25rem] rounded-full sm:h-[7.25rem] sm:w-[7.25rem]"
        style={
          celebrate
            ? { boxShadow: `0 0 28px -8px var(${colorVar})` }
            : undefined
        }
      >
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
  dialectId,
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
  reducedMotion = false,
  onChangeReviewTab,
  onPracticeMissed,
  onExit,
}: {
  dialectId?: TrackId;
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
  reducedMotion?: boolean;
  onChangeReviewTab: (tab: "mistakes" | "all") => void;
  onPracticeMissed: (mistakes: ReviewEntry[]) => void;
  onExit: () => void;
}) {
  const firstTryMistakes = reviewLog.filter((r) => !r.isRetry && !r.wasCorrect);
  const list = reviewTab === "mistakes" ? firstTryMistakes : reviewLog;
  const pack = dialectId ? getPackForTrack(dialectId) : null;
  const meta = dialectId ? getTrackMeta(dialectId) : null;
  const dir = pack?.dir ?? "rtl";
  const htmlLang = meta?.tts.htmlLang ?? "ar";
  const showTranslit = pack ? Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode) : true;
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

  const celebrateMastery = Boolean(
    skillUnlocked || passedGate?.passed || accuracyPct >= 85
  );

  return (
    <div
      className={`mx-auto w-full max-w-[44rem] pb-36 pt-3 sm:py-4 ${
        reducedMotion ? "" : "animate-fade-up"
      }`}
    >
      <div className="lesson-stage px-4 py-6 text-center sm:p-9">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          {celebrateMastery && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--correct)] ${
                reducedMotion ? "" : "animate-check-pop"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {skillUnlocked ? "Stage unlocked" : accuracyPct >= 95 ? "Sharp round" : "Goal met"}
            </span>
          )}
          <p className="m-0 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent-strong)] sm:tracking-[0.15em]">
            {statusLine}
          </p>
        </div>

        {/* Distinct --correct vs --note (warm brass) rings in both dialects */}
        <div className="my-4 flex flex-wrap items-center justify-center gap-6 sm:gap-12">
          <MetricRing
            pct={accuracyPct}
            colorVar="--correct"
            label="First-try"
            valueText={`${accuracyPct}%`}
            celebrate={celebrateMastery && !reducedMotion}
          />
          <MetricRing
            pct={secondRingPct}
            colorVar="--note"
            label={secondRingLabel}
            valueText={secondRingValue}
          />
        </div>

        <div className="my-5 grid grid-cols-2 gap-y-4 border-y border-[var(--border)] py-4 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-[var(--border)]">
          {[
            ["first-try", `${firstTryCorrect} / ${firstTryCount || quizTotalCount}`],
            ["best streak", `${bestStreak}`],
            ["pace", `${wpm} wpm`],
            ["time", `${elapsedSec}s`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-col items-center gap-1 px-3 max-sm:odd:border-r max-sm:odd:border-[var(--border)]"
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                {label}
              </span>
              <strong className="font-mono text-[1.25rem] font-medium tabular-nums text-[var(--text)]">
                {value}
              </strong>
            </div>
          ))}
        </div>

        {/* Flat review section directly inside .lesson-stage (no redundant nested card border) */}
        <div className="mx-auto mb-4 max-w-[36rem] pt-1 text-left sm:mb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-2.5">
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
              {list.map((entry, idx) => {
                const tr = entry.exercise.expectedTranslit[0];
                const showEntryTr = Boolean(
                  tr &&
                    showTranslit &&
                    (!pack ||
                      pack.scriptAdapter.normalizeForComparison(tr) !==
                        pack.scriptAdapter.normalizeForComparison(entry.exercise.expectedArabic))
                );
                return (
                  <li
                    key={idx}
                    className={`rounded-[10px] border border-white/5 bg-white/[0.02] px-3 py-2.5 border-l-[3px] ${
                      entry.wasCorrect ? "border-l-[var(--correct)]" : "border-l-[var(--error)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`${dir === "rtl" ? "arabic-inline text-[1.2rem]" : "target-inline text-[1.05rem]"} font-semibold`}
                        lang={htmlLang}
                        dir={dir}
                      >
                        {entry.exercise.expectedArabic}
                      </span>
                      {showEntryTr && (
                        <span className="font-mono text-[11px] text-[var(--text-soft)]">
                          {tr}
                        </span>
                      )}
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
                );
              })}
            </ul>
          )}
        </div>

        {/* Sticky mobile thumb-dock (positioning owned by globals.css) */}
        <div className="thumb-dock">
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
