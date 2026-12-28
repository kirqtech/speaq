"use client";

import { ArrowRight, RotateCcw } from "lucide-react";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ReviewEntry, WaveInfoDTO } from "./helpers";
import { BidiText } from "../BidiText";

const ACTIVE_TAB_STYLE = {
  background: "var(--raised-surface)",
  boxShadow: "var(--raised-shadow)",
} as const;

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
  const showTranslit = pack
    ? Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode)
    : true;
  const mins = Math.max(0.1, elapsedSec / 60);
  const chars = reviewLog
    .filter((r) => r.wasCorrect)
    .reduce((acc, r) => acc + r.exercise.expectedPlain.length, 0);
  const wpm = chars > 0 ? Math.round(chars / 5 / mins) : 0;

  const isSuccess = Boolean(skillUnlocked || passedGate?.passed || accuracyPct >= 80);
  const totalTested = firstTryCount || Math.max(1, quizTotalCount);
  const clampedPct = Math.max(0, Math.min(100, accuracyPct));

  const eyebrow = skillUnlocked
    ? "Stage unlocked"
    : passedGate?.waveSavedOnly && passedGate.passed && waveInfo
      ? `Wave ${waveInfo.batch} of ${waveInfo.totalBatches} complete`
      : passedGate && !passedGate.passed
        ? `Need ${passedGate.required}% to unlock`
        : "Round complete";

  const headline = skillUnlocked
    ? "Ready for what’s next."
    : accuracyPct === 100
      ? "Flawless round."
      : isSuccess
        ? "Strong recall."
        : "Good reps.";

  const subline = skillUnlocked
    ? `${firstTryCorrect} of ${totalTested} right on the first try — next stage is open.`
    : passedGate?.waveSavedOnly && passedGate.passed && waveInfo
      ? `${waveInfo.introducedCount} of ${waveInfo.totalInSkill} words learned in this stage.`
      : passedGate && !passedGate.passed
        ? `${firstTryCorrect} of ${totalTested} right on the first try. Review the misses and run it again.`
        : `${firstTryCorrect} of ${totalTested} right on the first try.`;

  const progressLabel = waveInfo
    ? `Stage words learned`
    : passedGate
      ? `Mastery gate (${passedGate.required}%)`
      : `First-try accuracy`;

  const progressPct = waveInfo
    ? Math.max(0, Math.min(100, Math.round((waveInfo.introducedCount / Math.max(1, waveInfo.totalInSkill)) * 100)))
    : clampedPct;

  const stats: Array<{ label: string; value: string; unit?: string }> = [
    { label: "First-try", value: `${firstTryCorrect}/${totalTested}` },
    { label: "Best streak", value: `${bestStreak}` },
    { label: "Pace", value: `${wpm}`, unit: "wpm" },
    { label: "Time", value: `${elapsedSec}`, unit: "s" },
  ];

  return (
    <div
      className={`mx-auto flex w-full max-w-[44rem] flex-col gap-3 pb-24 pt-1 sm:gap-4 sm:py-4 sm:pb-28 ${
        reducedMotion ? "" : "animate-fade-up"
      }`}
    >
      {/* Hero Summary Card — recycled from Today / Path / Lab */}
      <section className="hero-surface hero-lattice overflow-hidden p-4 sm:p-6">
        <div className="relative z-[1] flex flex-col gap-3.5 sm:gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <p
                className="m-0 text-[12px] font-medium tracking-[0.02em]"
                style={{
                  color: isSuccess ? "var(--correct)" : "var(--accent-strong)",
                }}
              >
                {eyebrow}
              </p>
              <h2 className="font-display-serif m-0 mt-1 text-balance text-[1.6rem] font-medium leading-[1.1] text-[var(--text)] sm:mt-2 sm:text-[2.25rem]">
                {headline}
              </h2>
              <p className="m-0 mt-1.5 max-w-[30rem] text-[0.84rem] leading-snug text-[var(--text-soft)] sm:mt-2 sm:text-[0.9rem] sm:leading-relaxed">
                {subline}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <div
                className="font-display-serif text-[2.25rem] font-medium leading-none tabular-nums sm:text-[3rem]"
                style={{
                  color: isSuccess ? "var(--text)" : "var(--accent-strong)",
                }}
              >
                {clampedPct}%
              </div>
              <div className="mt-1 text-[11px] font-medium text-[var(--muted)] sm:mt-1.5">
                First-try
              </div>
            </div>
          </div>

          {/* Calm hairline progress bar */}
          <div className="flex flex-col gap-1.5 sm:gap-2">
            <div className="flex items-center justify-between text-[11.5px] text-[var(--muted)]">
              <span>{progressLabel}</span>
              <span
                className="font-medium tabular-nums"
                style={{
                  color: isSuccess ? "var(--correct)" : "var(--accent-strong)",
                }}
              >
                {waveInfo
                  ? `${waveInfo.introducedCount}/${waveInfo.totalInSkill}`
                  : `${progressPct}%`}
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${progressPct}%`,
                  background: isSuccess
                    ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                    : undefined,
                }}
              />
            </div>
          </div>

          {/* Clean tonal stat cells */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-[12px] border border-white/[0.06] bg-white/[0.03] px-2 py-2 text-left sm:rounded-[14px] sm:px-3.5 sm:py-2.5"
              >
                <div className="truncate text-[10px] font-medium text-[var(--muted)] sm:text-[11px]">
                  {stat.label}
                </div>
                <div className="mt-0.5 flex items-baseline gap-0.5 font-display-serif text-[1.15rem] font-medium leading-none tabular-nums text-[var(--text)] sm:mt-1 sm:gap-1 sm:text-[1.4rem]">
                  <span>{stat.value}</span>
                  {stat.unit && (
                    <span className="text-[10px] font-normal text-[var(--muted)] sm:text-[11.5px]" style={{ fontFamily: "var(--font-ui)" }}>
                      {stat.unit}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Round Review Card */}
      <section className="surface-card flex flex-col gap-2.5 rounded-[18px] p-3 sm:gap-3.5 sm:p-5">
        <div
          role="tablist"
          aria-label="Round review filter"
          className="grid w-full grid-cols-2 gap-1 rounded-[12px] bg-white/[0.035] p-1 sm:inline-grid sm:w-auto sm:self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={reviewTab === "mistakes"}
            onClick={() => onChangeReviewTab("mistakes")}
            style={reviewTab === "mistakes" ? ACTIVE_TAB_STYLE : undefined}
            className={`inline-flex min-h-[36px] items-center justify-center rounded-[9px] px-4 text-[0.82rem] font-medium transition-colors sm:min-h-[40px] ${
              reviewTab === "mistakes"
                ? "text-[var(--text)]"
                : "text-[var(--muted)] hover:text-[var(--text-soft)]"
            }`}
          >
            Missed ({firstTryMistakes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reviewTab === "all"}
            onClick={() => onChangeReviewTab("all")}
            style={reviewTab === "all" ? ACTIVE_TAB_STYLE : undefined}
            className={`inline-flex min-h-[36px] items-center justify-center rounded-[9px] px-4 text-[0.82rem] font-medium transition-colors sm:min-h-[40px] ${
              reviewTab === "all"
                ? "text-[var(--text)]"
                : "text-[var(--muted)] hover:text-[var(--text-soft)]"
            }`}
          >
            All ({reviewLog.length})
          </button>
        </div>

        {list.length === 0 ? (
          <p className="m-0 py-4 text-center text-[0.86rem] text-[var(--muted)] sm:py-6">
            Clean round — nothing missed on the first try.
          </p>
        ) : (
          <ul className="m-0 flex max-h-[11rem] list-none flex-col gap-1.5 overflow-y-auto p-0 sm:max-h-[16rem] sm:gap-2">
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
                  className={`rounded-[12px] border border-white/[0.06] border-l-2 bg-white/[0.025] px-3 py-2 sm:px-3.5 sm:py-2.5 ${
                    entry.wasCorrect
                      ? "border-l-[var(--correct)]"
                      : "border-l-[var(--error)]"
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`${
                        dir === "rtl"
                          ? "arabic-inline text-[1.2rem]"
                          : "target-inline text-[1.04rem]"
                      } font-semibold text-[var(--text)]`}
                      lang={htmlLang}
                      dir={dir}
                    >
                      {entry.exercise.expectedArabic}
                    </span>
                    {showEntryTr && (
                      <span className="text-[0.8rem] text-[var(--text-soft)]">
                        {tr}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[0.8rem] text-[var(--muted)]">
                    {entry.exercise.expectedEn}
                  </div>
                  {!entry.wasCorrect && entry.explanation && (
                    <div className="mt-1 text-[0.76rem] text-[var(--error-strong)]">
                      <BidiText text={entry.explanation} dir={dir} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Sticky mobile thumb-dock / clean desktop row */}
      <div className="thumb-dock">
        <div className="mx-auto flex w-full max-w-[44rem] flex-row items-center justify-end gap-2.5">
          {firstTryMistakes.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeMissed(firstTryMistakes)}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[12px] border border-[var(--border-strong)] bg-[rgba(245,241,234,0.045)] px-3.5 text-[0.88rem] font-medium text-[var(--text-soft)] shadow-[inset_0_1px_0_rgba(245,241,234,0.08)] transition-colors hover:border-[var(--border-hover)] hover:bg-[rgba(245,241,234,0.08)] hover:text-[var(--text)] active:scale-[0.985] sm:flex-none sm:min-w-[11.5rem] sm:px-4"
            >
              <RotateCcw className="h-4 w-4 shrink-0" /> Retry missed
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="button button--primary min-h-[48px] flex-1 whitespace-nowrap rounded-[12px] px-5 text-[0.9rem] font-semibold sm:flex-none sm:min-w-[11.5rem]"
          >
            Continue <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
