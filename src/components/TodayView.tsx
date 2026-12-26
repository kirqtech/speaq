"use client";

import {
  ArrowLeftRight,
  Clock,
  Flame,
  Headphones,
  Keyboard,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Target,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import { STAGE_LABELS } from "@/lib/engine/adaptive-policy";
import { DIALECT_META } from "@/lib/types-client";
import { DailyRing } from "./DailyRing";
import {
  BidiText,
  type CurriculumPayload,
  type StartSessionParams,
  type UnitDTO,
} from "./PathView";

interface HeroRecommendation {
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  progressLabel: string;
  progressPct: number;
  loadingKey: string;
  isComplete?: boolean;
  onStart: () => void;
  secondary?: {
    label: string;
    onClick: () => void;
  };
}

function getActiveUnit(curriculum: CurriculumPayload, expandedUnitId: string | null): UnitDTO | null {
  if (expandedUnitId) {
    const found = curriculum.units.find((u) => u.id === expandedUnitId);
    if (found) return found;
  }
  return (
    curriculum.units.find((u) => u.unlocked && u.progressPct < 100) ??
    curriculum.units.find((u) => u.progressPct < 100) ??
    curriculum.units[0] ??
    null
  );
}

export function TodayView({
  curriculum,
  activeDialect,
  expandedUnitId,
  targetCefr,
  startingMode,
  onStartSession,
  onStartBossCall,
  onOpenTabPath,
  onOpenTabProgress,
  onSwitchDialect,
}: {
  curriculum: CurriculumPayload;
  activeDialect: DialectId;
  expandedUnitId: string | null;
  targetCefr: "A1" | "A2";
  startingMode: string | null;
  onStartSession: (params: StartSessionParams) => void;
  onStartBossCall: (unitId?: string) => void;
  onOpenTabPath: () => void;
  onOpenTabProgress: () => void;
  onSwitchDialect: (dialect: DialectId) => void;
}) {
  const summary = curriculum.summary;
  const activeUnit = getActiveUnit(curriculum, expandedUnitId);
  const dialectMeta = DIALECT_META[activeDialect];
  const otherDialect: DialectId = activeDialect === "algerian" ? "shami" : "algerian";
  const otherMeta = DIALECT_META[otherDialect];
  const activeErrorCount = summary.activeErrorTagsCount ?? curriculum.activeErrors?.length ?? 0;

  const firstUnit = curriculum.units[0];
  const nextIncompleteSkill =
    activeUnit?.unlocked
      ? activeUnit.skills.find((s) => s.stageCompleted < s.stageCount) ?? activeUnit.skills[0]
      : curriculum.units
          .filter((u) => u.unlocked)
          .flatMap((u) => u.skills)
          .find((s) => s.stageCompleted < s.stageCount);

  let hero: HeroRecommendation;

  if (summary.dueCount >= 5) {
    const waveSize = Math.min(20, summary.dueCount);
    hero = {
      eyebrow: "FSRS review wave · ~5 min",
      title: `Clear ${summary.dueCount} due cards before new words`,
      description:
        "Timed retrieval locks fragile phrases into long-term memory and advances harakat fading.",
      ctaLabel: "Review Due Cards",
      progressLabel: `${summary.todayCards} / ${summary.todayGoal} cards today`,
      progressPct: Math.min(100, Math.round((summary.todayCards / Math.max(1, summary.todayGoal)) * 100)),
      loadingKey: "review",
      onStart: () => onStartSession({ mode: "review", count: waveSize }),
      secondary: nextIncompleteSkill
        ? {
            label: "Jump to lesson instead",
            onClick: () =>
              onStartSession({
                mode: "lesson",
                skillId: nextIncompleteSkill.id,
                stageNumber: Math.min(nextIncompleteSkill.stageCount, nextIncompleteSkill.stageCompleted + 1),
                count: 10,
              }),
          }
        : undefined,
    };
  } else if (summary.seenCount < 25 && firstUnit?.skills[0]) {
    const firstSkill = firstUnit.skills[0];
    hero = {
      eyebrow: "Start here · ~3 min",
      title: `Your first ${dialectMeta.shortName} conversation`,
      description:
        "Every phrase is taught first with audio and meaning — zero alphabet drills, zero cold quizzing.",
      ctaLabel: "Continue Lesson",
      progressLabel: `${Math.min(summary.seenCount, 10)} / 10 survival phrases`,
      progressPct: Math.min(100, Math.round((summary.seenCount / 10) * 100)),
      loadingKey: firstSkill.id,
      onStart: () =>
        onStartSession({
          mode: "lesson",
          skillId: firstSkill.id,
          stageNumber: 1,
          count: 10,
        }),
      secondary: {
        label: "I know basics — test out",
        onClick: () => onStartSession({ mode: "placement", unitId: firstUnit.id, count: 14 }),
      },
    };
  } else if (nextIncompleteSkill) {
    const nextStage = Math.min(nextIncompleteSkill.stageCount, nextIncompleteSkill.stageCompleted + 1);
    const stageInfo = STAGE_LABELS[nextStage];
    const ownerUnit = curriculum.units.find((u) => u.id === nextIncompleteSkill.unitId) ?? activeUnit;
    const isWave =
      nextStage === 1 &&
      (nextIncompleteSkill.tier1Count ?? 0) > 0 &&
      (nextIncompleteSkill.introducedCount ?? 0) < (nextIncompleteSkill.tier1Count ?? 0);

    hero = {
      eyebrow: `Unit ${String(ownerUnit?.unitNumber ?? 1).padStart(2, "0")} · ${stageInfo?.short ?? `Stage ${nextStage}`} · ~6 min`,
      title: nextIncompleteSkill.title,
      description: stageInfo?.focus ?? nextIncompleteSkill.description,
      ctaLabel: "Continue Lesson",
      progressLabel: isWave
        ? `${nextIncompleteSkill.introducedCount ?? 0} / ${nextIncompleteSkill.tier1Count} words introduced`
        : `${nextIncompleteSkill.stageCompleted} / ${nextIncompleteSkill.stageCount} stages cleared`,
      progressPct: isWave
        ? Math.round(
            ((nextIncompleteSkill.introducedCount ?? 0) / Math.max(1, nextIncompleteSkill.tier1Count ?? 1)) * 100
          )
        : Math.round((nextIncompleteSkill.stageCompleted / Math.max(1, nextIncompleteSkill.stageCount)) * 100),
      loadingKey: nextIncompleteSkill.id,
      onStart: () =>
        onStartSession({
          mode: "lesson",
          skillId: nextIncompleteSkill.id,
          stageNumber: nextStage,
          count: nextStage === 5 ? 6 : 10,
        }),
      secondary: {
        label: "Browse all units",
        onClick: onOpenTabPath,
      },
    };
  } else {
    hero = {
      eyebrow: `${targetCefr} path complete`,
      title: "Train unvoweled street speed",
      description:
        "Every curriculum stage is cleared. Sharpen real-time fluency with plain-script reading and live calls.",
      ctaLabel: "Continue Lesson",
      progressLabel: `${summary.masteredCount} / ${summary.tier1Lexemes} core words mastered`,
      progressPct: 100,
      loadingKey: "reading_plain",
      isComplete: true,
      onStart: () => onStartSession({ mode: "reading_plain", count: 15 }),
      secondary: {
        label: "Open Live Boss Call",
        onClick: () => onStartBossCall(activeUnit?.id),
      },
    };
  }

  const isHeroLoading = startingMode === hero.loadingKey;
  const unitComplete = (activeUnit?.progressPct ?? 0) === 100;

  return (
    <div className="animate-fade-up flex flex-col gap-4 sm:gap-5">
      {/* Serene Single-Focus Hero Card */}
      <section className="hero-surface nateq-stage relative overflow-hidden p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[36rem]">
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-strong)]">
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5">
                <Clock className="h-3 w-3 shrink-0" />
                Next 6 min
              </span>
              <span className="whitespace-nowrap text-[var(--muted)]">{hero.eyebrow}</span>
            </div>

            <h1 className="m-0 text-balance text-[1.45rem] font-semibold leading-[1.2] tracking-tight text-[var(--text)] sm:text-[1.8rem]">
              {hero.title}
            </h1>

            <p className="m-0 mt-2 text-[0.86rem] leading-relaxed text-[var(--text-soft)]/85">
              <BidiText text={hero.description} />
            </p>

            <div className="mt-4 flex max-w-[22rem] flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-[10.5px] text-[var(--muted)]">
                <span>{hero.progressLabel}</span>
                <span
                  className="tabular-nums"
                  style={{ color: hero.isComplete ? "var(--correct)" : "var(--accent-strong)" }}
                >
                  {hero.progressPct}%
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${hero.progressPct}%`,
                    background: hero.isComplete
                      ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                      : undefined,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:min-w-[13.5rem] sm:items-end">
            <button
              type="button"
              disabled={Boolean(startingMode)}
              onClick={hero.onStart}
              className="button button--primary min-h-[52px] w-full rounded-[14px] px-6 text-[0.94rem] font-semibold sm:w-auto"
            >
              {isHeroLoading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <>
                  {hero.loadingKey === "review" ? (
                    <RefreshCw className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  {hero.ctaLabel}
                </>
              )}
            </button>

            {hero.secondary && (
              <button
                type="button"
                onClick={hero.secondary.onClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-transparent px-3 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--text-soft)]"
              >
                <Target className="h-3 w-3 text-[var(--accent)]" />
                {hero.secondary.label}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick-Start 2x2 Grid on Android / 4-across on Desktop */}
      <section aria-label="Quick practice modes" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Live Boss Call */}
        <button
          type="button"
          onClick={() => onStartBossCall(activeUnit?.id)}
          className="nateq-card flex min-h-[132px] flex-col justify-between gap-3 rounded-[18px] p-4 text-left transition-transform active:scale-[0.985]"
          style={{
            borderColor: "color-mix(in srgb, var(--voice, #2dd4bf) 34%, transparent)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--voice, #2dd4bf) 11%, transparent) 0%, rgba(12, 14, 18, 0.72) 100%)",
          }}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border"
              style={{
                borderColor: "color-mix(in srgb, var(--voice, #2dd4bf) 38%, transparent)",
                background: "color-mix(in srgb, var(--voice, #2dd4bf) 14%, transparent)",
                color: "var(--voice, #2dd4bf)",
              }}
            >
              <Mic className="h-4.5 w-4.5" />
            </span>
          </div>
          <div>
            <span
              className="mb-1.5 inline-block rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium"
              style={{
                borderColor: "color-mix(in srgb, var(--voice, #2dd4bf) 32%, transparent)",
                background: "rgba(0, 0, 0, 0.35)",
                color: "var(--voice, #2dd4bf)",
              }}
            >
              Unlimited · Live
            </span>
            <h2 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">Live Boss Call</h2>
            <p className="m-0 mt-0.5 text-[0.73rem] text-[var(--muted)]">
              {activeUnit ? `Unit ${String(activeUnit.unitNumber).padStart(2, "0")} check` : "Real-time voice"}
            </p>
          </div>
        </button>

        {/* Mistake Repair */}
        <button
          type="button"
          disabled={Boolean(startingMode)}
          onClick={() => onStartSession({ mode: "mistakes", count: 12 })}
          className="nateq-card nateq-card-hover flex min-h-[132px] flex-col justify-between gap-3 rounded-[18px] p-4 text-left transition-transform active:scale-[0.985]"
          style={
            activeErrorCount > 0
              ? {
                  borderColor: "var(--warn-line)",
                  background:
                    "linear-gradient(180deg, rgba(245, 158, 11, 0.085) 0%, rgba(16, 12, 10, 0.7) 100%)",
                }
              : undefined
          }
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border"
              style={
                activeErrorCount > 0
                  ? {
                      borderColor: "var(--error-line)",
                      background: "var(--error-soft)",
                      color: "var(--warn)",
                    }
                  : {
                      borderColor: "var(--border)",
                      background: "rgba(255,255,255,0.03)",
                      color: "var(--muted)",
                    }
              }
            >
              {startingMode === "mistakes" ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Flame className="h-4.5 w-4.5" />
              )}
            </span>
            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
              style={
                activeErrorCount > 0
                  ? {
                      borderColor: "var(--warn-line)",
                      background: "rgba(0,0,0,0.4)",
                      color: "var(--warn)",
                    }
                  : {
                      borderColor: "var(--border)",
                      background: "rgba(0,0,0,0.35)",
                      color: "var(--muted)",
                    }
              }
            >
              {activeErrorCount > 0 ? `${activeErrorCount} gaps` : "Clear"}
            </span>
          </div>
          <div>
            <h2 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">Mistake Repair</h2>
            <p className="m-0 mt-0.5 text-[0.73rem] text-[var(--muted)]">
              Targeted rule &amp; word fixes
            </p>
          </div>
        </button>

        {/* Ear & Pairs */}
        <button
          type="button"
          disabled={Boolean(startingMode)}
          onClick={() =>
            summary.dueCount > 0
              ? onStartSession({ mode: "review", count: 12 })
              : onStartSession({ mode: "contrast", count: 12 })
          }
          className="nateq-card nateq-card-hover flex min-h-[132px] flex-col justify-between gap-3 rounded-[18px] p-4 text-left transition-transform active:scale-[0.985]"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border border-[var(--border)] bg-white/[0.03] text-[var(--text-soft)]">
              {startingMode === "review" || startingMode === "contrast" ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Headphones className="h-4.5 w-4.5" />
              )}
            </span>
            <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)] tabular-nums">
              {summary.dueCount > 0 ? `${summary.dueCount} due` : `${summary.contrastCount} pairs`}
            </span>
          </div>
          <div>
            <h2 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">Ear &amp; Pairs</h2>
            <p className="m-0 mt-0.5 text-[0.73rem] text-[var(--muted)]">
              {summary.dueCount > 0 ? "Audio-first quick review" : "Darja ↔ Shami contrast"}
            </p>
          </div>
        </button>

        {/* Speed Typing */}
        <button
          type="button"
          disabled={Boolean(startingMode)}
          onClick={() => onStartSession({ mode: "nateq_drill", count: 16 })}
          className="nateq-card nateq-card-hover flex min-h-[132px] flex-col justify-between gap-3 rounded-[18px] p-4 text-left transition-transform active:scale-[0.985]"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
              {startingMode === "nateq_drill" ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Keyboard className="h-4.5 w-4.5" />
              )}
            </span>
            <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
              Nateq
            </span>
          </div>
          <div>
            <h2 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">Speed Typing</h2>
            <p className="m-0 mt-0.5 text-[0.73rem] text-[var(--muted)]">
              Arabizi &amp; plain script
            </p>
          </div>
        </button>
      </section>

      {/* Unit & Streak Snapshot Strip */}
      <section className="nateq-card grid grid-cols-1 divide-y divide-[var(--border)] overflow-hidden rounded-[18px] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {/* Active Unit Progress */}
        <button
          type="button"
          onClick={onOpenTabPath}
          className="flex min-h-[76px] flex-col justify-center gap-2 p-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {activeUnit
                ? `Unit ${String(activeUnit.unitNumber).padStart(2, "0")} · ${activeUnit.cefrBand}`
                : "Active Unit"}
            </span>
            <span
              className="font-mono text-[11px] tabular-nums"
              style={{ color: unitComplete ? "var(--correct)" : "var(--accent-strong)" }}
            >
              {activeUnit?.progressPct ?? 0}%
            </span>
          </div>
          <div className="truncate text-[0.88rem] font-semibold text-[var(--text)]">
            {activeUnit ? <BidiText text={activeUnit.title} /> : "Open Path"}
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${activeUnit?.progressPct ?? 0}%`,
                background: unitComplete
                  ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                  : undefined,
              }}
            />
          </div>
        </button>

        {/* Daily Goal Ring Progress */}
        <div className="flex min-h-[76px] items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <DailyRing
              count={summary.todayCards}
              goal={summary.todayGoal}
              size={28}
              onClick={onOpenTabProgress}
            />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Daily goal
              </div>
              <div className="mt-0.5 text-[0.94rem] font-semibold tabular-nums text-[var(--text)]">
                {summary.todayCards} <span className="font-normal text-[var(--muted)]">/ {summary.todayGoal}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenTabProgress}
            className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] text-[var(--muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
          >
            {targetCefr} · {summary.a1ReadinessPct}%
          </button>
        </div>

        {/* Dialect Switch Teaser */}
        <button
          type="button"
          onClick={() => onSwitchDialect(otherDialect)}
          className="flex min-h-[76px] items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: dialectMeta.accent }}
              />
              <span>{dialectMeta.shortName}</span>
              <ArrowLeftRight className="h-3 w-3 opacity-60" />
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: otherMeta.accent }}
              />
              <span>{otherMeta.shortName}</span>
            </div>
            <div className="mt-1 truncate text-[0.88rem] font-semibold text-[var(--text)]">
              Bridge to {otherMeta.shortName}{" "}
              <span className="arabic-inline ml-1 text-[0.95rem] font-normal text-[var(--muted)]" lang="ar" dir="rtl">
                {otherMeta.nativeName}
              </span>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold"
            style={{
              borderColor: `color-mix(in srgb, ${otherMeta.accent} 40%, transparent)`,
              background: `color-mix(in srgb, ${otherMeta.accent} 12%, transparent)`,
              color: otherMeta.accent,
            }}
          >
            Switch
          </span>
        </button>
      </section>
    </div>
  );
}
