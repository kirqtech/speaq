"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  Flame,
  Headphones,
  Keyboard,
  Loader2,
  Mic,
  Play,
  RefreshCw,
} from "lucide-react";
import {
  getLanguageMetaForTrack,
  getSiblingTrackMeta,
  getTrackMeta,
} from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";
import { getStageLabel } from "@/lib/engine/adaptive-policy";
import {
  formatGreetingName,
  getLocalizedGreetingForHour,
  resolveReadinessMilestone,
} from "@/lib/types-client";
import { DailyRing } from "./DailyRing";
import { getScriptBootcampMetaForTrack } from "@/lib/script-trainer/meta";
import { Badge } from "@/components/ui/Badge";
import {
  BidiText,
  type CurriculumPayload,
  type StartSessionParams,
  type UnitDTO,
} from "./PathView";

const ScriptBootcampModal = dynamic(
  () => import("./ScriptBootcampModal").then((m) => m.ScriptBootcampModal),
  { ssr: false }
);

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
  displayName,
  username,
  startingMode,
  onStartSession,
  onStartBossCall,
  onOpenTabPath,
  onOpenTabProgress,
  onSwitchDialect,
}: {
  curriculum: CurriculumPayload;
  activeDialect: TrackId;
  expandedUnitId: string | null;
  targetCefr: "A1" | "A2";
  displayName?: string | null;
  username?: string;
  startingMode: string | null;
  onStartSession: (params: StartSessionParams) => void;
  onStartBossCall: (unitId?: string) => void;
  onOpenTabPath: () => void;
  onOpenTabProgress: () => void;
  onSwitchDialect: (dialect: TrackId) => void;
}) {
  const greetingName = formatGreetingName(displayName, username);

  const summary = curriculum.summary;
  const activeUnit = getActiveUnit(curriculum, expandedUnitId);
  const activePack = getLanguageMetaForTrack(activeDialect);
  const dialectMeta = getTrackMeta(activeDialect);
  const siblingTrack = getSiblingTrackMeta(activeDialect);
  const siblingDialect: TrackId | null = siblingTrack?.id ?? null;
  const siblingMeta = siblingTrack;
  const heroGreetingDefault =
    activePack.id === "arabic" ? "Marhaba" : dialectMeta.nativeName;
  const [heroGreeting, setHeroGreeting] = useState(heroGreetingDefault);
  const [scriptBootcampOpen, setScriptBootcampOpen] = useState(false);
  const [hasOpenedScriptBootcamp, setHasOpenedScriptBootcamp] = useState(false);
  const scriptBootcamp = getScriptBootcampMetaForTrack(activeDialect, activePack.script);

  useEffect(() => {
    setHeroGreeting(getLocalizedGreetingForHour(activeDialect, new Date().getHours()));
  }, [activeDialect]);
  const activeErrorCount = summary.activeErrorTagsCount ?? curriculum.activeErrors?.length ?? 0;
  const milestone = resolveReadinessMilestone(targetCefr, summary);
  const coreWordTotal = milestone.coreWordTotal;
  const readinessPct = milestone.pct;

  const firstUnit = curriculum.units[0];
  const nextIncompleteSkill =
    activeUnit?.unlocked
      ? activeUnit.skills.find((s) => s.stageCompleted < s.stageCount) ?? activeUnit.skills[0]
      : curriculum.units
          .filter((u) => u.unlocked)
          .flatMap((u) => u.skills)
          .find((s) => s.stageCompleted < s.stageCount);

  let hero: HeroRecommendation;
  const backlogThreshold = summary.todayGoal * 2;
  const backlogPaused = summary.dueCount > backlogThreshold;

  if (summary.dueCount >= 5) {
    const waveSize = Math.min(20, summary.dueCount);
    hero = {
      eyebrow: backlogPaused
        ? "Catch-up mode · new words paused"
        : "Smart review · 5 min",
      title: backlogPaused
        ? `Catch up on ${summary.dueCount} due reviews`
        : `Review ${summary.dueCount} cards before new words`,
      description: backlogPaused
        ? "New words are quietly paused while you clear the backlog — lowest-memory items come first."
        : activePack.features.hasHarakatFading
          ? "A quick round locks fragile phrases into memory and gradually fades vowel marks."
          : "A quick round locks fragile phrases into active memory.",
      ctaLabel: backlogPaused ? `Catch up (${waveSize})` : `Review ${waveSize} Cards`,
      progressLabel: `${summary.todayCards} / ${summary.todayGoal} cards today`,
      progressPct: Math.min(100, Math.round((summary.todayCards * 100) / Math.max(1, summary.todayGoal))),
      loadingKey: "review",
      onStart: () => onStartSession({ mode: "review", count: waveSize }),
      secondary: nextIncompleteSkill
        ? (() => {
            const nextStage = Math.min(
              nextIncompleteSkill.stageCount,
              nextIncompleteSkill.stageCompleted + 1
            );
            return {
              label: "Jump to lesson instead",
              onClick: () =>
                onStartSession({
                  mode: "lesson",
                  skillId: nextIncompleteSkill.id,
                  stageNumber: nextStage,
                  count: nextStage === 5 ? 6 : 10,
                }),
            };
          })()
        : undefined,
    };
  } else if (summary.seenCount < 25 && (nextIncompleteSkill ?? firstUnit?.skills[0])) {
    const targetSkill = nextIncompleteSkill ?? firstUnit!.skills[0]!;
    const targetStage = Math.min(targetSkill.stageCount, targetSkill.stageCompleted + 1);
    const ownerUnit =
      curriculum.units.find((u) => u.id === targetSkill.unitId) ?? firstUnit ?? activeUnit;
    const isVeryFirst = summary.seenCount === 0 && targetStage === 1;
    hero = {
      eyebrow: `Unit ${String(ownerUnit?.unitNumber ?? 0).padStart(2, "0")} · ${ownerUnit?.cefrBand ?? "A0"} · ${isVeryFirst ? "3 min" : `Stage ${targetStage}`}`,
      title: isVeryFirst
        ? `Your first ${dialectMeta.shortName} conversation`
        : targetSkill.title,
      description:
        "Sounds, audio, and meaning first — gentle guided steps from your first word.",
      ctaLabel: isVeryFirst ? "Start First Lesson" : "Continue Lesson",
      progressLabel:
        targetStage === 1
          ? `${Math.min(summary.seenCount, 10)} / 10 survival phrases`
          : `${targetSkill.stageCompleted} / ${targetSkill.stageCount} stages cleared`,
      progressPct:
        targetStage === 1
          ? Math.min(100, Math.round((summary.seenCount / 10) * 100))
          : Math.round((targetSkill.stageCompleted / Math.max(1, targetSkill.stageCount)) * 100),
      loadingKey: targetSkill.id,
      onStart: () =>
        onStartSession({
          mode: "lesson",
          skillId: targetSkill.id,
          stageNumber: targetStage,
          count: targetStage === 5 ? 6 : 10,
        }),
      secondary: ownerUnit
        ? {
            label: "I know basics — test out",
            onClick: () => onStartSession({ mode: "placement", unitId: ownerUnit.id, count: 14 }),
          }
        : undefined,
    };
  } else if (nextIncompleteSkill) {
    const nextStage = Math.min(nextIncompleteSkill.stageCount, nextIncompleteSkill.stageCompleted + 1);
    const stageInfo = getStageLabel(nextStage, activePack.features);
    const ownerUnit = curriculum.units.find((u) => u.id === nextIncompleteSkill.unitId) ?? activeUnit;
    const isWave =
      nextStage === 1 &&
      (nextIncompleteSkill.tier1Count ?? 0) > 0 &&
      (nextIncompleteSkill.introducedCount ?? 0) < (nextIncompleteSkill.tier1Count ?? 0);

    hero = {
      eyebrow: `Unit ${String(ownerUnit?.unitNumber ?? 1).padStart(2, "0")} · ${stageInfo?.short ?? `Stage ${nextStage}`} · 6 min`,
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
  } else if (activePack.features.hasHarakatFading) {
    hero = {
      eyebrow: `${targetCefr} path complete`,
      title: "Train unvoweled street speed",
      description:
        "Every stage is cleared. Sharpen real-time fluency with plain-script reading and live calls.",
      ctaLabel: "Practice Street Reading",
      progressLabel: `${summary.masteredCount} / ${coreWordTotal} core words mastered`,
      progressPct: 100,
      loadingKey: "reading_plain",
      isComplete: true,
      onStart: () => onStartSession({ mode: "reading_plain", count: 15 }),
      secondary: {
        label: "Open Live Boss Call",
        onClick: () => onStartBossCall(activeUnit?.id),
      },
    };
  } else {
    hero = {
      eyebrow: `${targetCefr} path complete`,
      title: `Keep your ${dialectMeta.shortName} sharp`,
      description:
        "Every stage is cleared. Stay sharp with smart review, listening, and live voice calls.",
      ctaLabel: "Practice Smart Review",
      progressLabel: `${summary.masteredCount} / ${coreWordTotal} core words mastered`,
      progressPct: 100,
      loadingKey: "review",
      isComplete: true,
      onStart: () => onStartSession({ mode: "review", count: 15 }),
      secondary: {
        label: "Open Live Boss Call",
        onClick: () => onStartBossCall(activeUnit?.id),
      },
    };
  }

  const isHeroLoading = startingMode === hero.loadingKey;
  const unitComplete = (activeUnit?.progressPct ?? 0) === 100;
  const goalReached = summary.todayGoal > 0 && summary.todayCards >= summary.todayGoal;

  const handleKeepGoing = () => {
    if (summary.dueCount > 0) {
      onStartSession({ mode: "review", count: Math.min(10, summary.dueCount) });
      return;
    }
    if (nextIncompleteSkill) {
      const nextStage = Math.min(
        nextIncompleteSkill.stageCount,
        nextIncompleteSkill.stageCompleted + 1
      );
      onStartSession({
        mode: "lesson",
        skillId: nextIncompleteSkill.id,
        stageNumber: nextStage,
        count: nextStage === 5 ? 6 : 10,
      });
      return;
    }
    onStartSession({
      mode: activePack.features.hasHarakatFading ? "reading_plain" : "review",
      count: 10,
    });
  };

  const quickModes = [
    {
      key: "boss_call",
      title: "Live Boss Call",
      subtitle: "Guided voice session",
      icon: Mic,
      iconColor: "var(--voice)",
      washBg: undefined,
      loading: false,
      onClick: () => onStartBossCall(activeUnit?.id),
    },
    {
      key: "mistakes",
      title: "Mistake Repair",
      subtitle:
        activeErrorCount > 0
          ? `${activeErrorCount} rule ${activeErrorCount === 1 ? "gap" : "gaps"}`
          : "All clear",
      icon: Flame,
      iconColor: activeErrorCount > 0 ? "var(--warn)" : "var(--muted)",
      washBg: activeErrorCount > 0 ? "var(--warn-soft)" : undefined,
      loading: startingMode === "mistakes",
      onClick: () => onStartSession({ mode: "mistakes", count: 12 }),
    },
    ...(activePack.features.hasMinimalPairs
      ? [
          {
            key: "ear_pairs",
            title: "Ear & Pairs",
            subtitle: summary.dueCount > 0 ? `${summary.dueCount} ready` : `${summary.contrastCount} pairs`,
            icon: Headphones,
            iconColor: "var(--accent-strong)",
            washBg: undefined,
            loading: startingMode === "ear_pairs",
            onClick: () => onStartSession({ mode: "ear_pairs", count: 12 }),
          },
        ]
      : []),
    ...(activePack.features.hasNateqSync
      ? [
          {
            key: "nateq_drill",
            title: "Speed Typing",
            subtitle: "Speed & script",
            icon: Keyboard,
            iconColor: "var(--note)",
            washBg: undefined,
            loading: startingMode === "nateq_drill",
            onClick: () => onStartSession({ mode: "nateq_drill", count: 16 }),
          },
        ]
      : []),
  ];

  return (
    <div className="animate-fade-up flex flex-col gap-4 sm:gap-6 lg:gap-7">
      {/* Open Canvas Editorial Greeting (no box) */}
      <header className="flex flex-col gap-2 px-0.5 pt-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0 sm:flex-1">
          <h1 className="font-display-serif m-0 text-balance break-words text-[clamp(1.85rem,7.5vw,2.45rem)] font-medium leading-[1.08] text-[var(--text)]">
            {greetingName ? `${heroGreeting}, ${greetingName}` : heroGreeting}
          </h1>
          {summary.streakMeta?.missedYesterdayRepaired && (
            <p className="m-0 mt-1 text-[13px] text-[var(--text-soft)]">
              Rest day covered — welcome back
            </p>
          )}
          {!summary.streakMeta?.missedYesterdayRepaired && summary.streakMeta?.freshStart && (
            <p className="m-0 mt-1 text-[13px] text-[var(--text-soft)] tabular-nums">
              {summary.dueCount > 0
                ? `Pick up where you left off — ${summary.dueCount} ${summary.dueCount === 1 ? "review" : "reviews"} ready`
                : "Pick up where you left off"}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end sm:gap-3 sm:pb-0.5">
          <button
            type="button"
            onClick={onOpenTabProgress}
            className="inline-flex min-h-[40px] items-center px-0.5 text-[12px] font-medium tabular-nums text-[var(--muted)] transition-colors hover:text-[var(--text-soft)] sm:px-1"
          >
            {milestone.level} {readinessPct}%
          </button>
          <DailyRing
            count={summary.todayCards}
            goal={summary.todayGoal}
            size={20}
            showLabel
            label="Today"
            className="lg:hidden"
            onClick={onOpenTabProgress}
          />
        </div>
      </header>

      {/* Asymmetric Desktop Bento / Serene Stacked Mobile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* ONE Elevated Hero Focus Surface */}
        <section className="hero-surface hero-lattice flex flex-col justify-between gap-6 overflow-hidden p-6 sm:p-7 lg:min-h-[328px] lg:p-8">
          <div className="relative z-[1]">
            <p className="m-0 text-[12px] font-medium tracking-[0.02em] text-[var(--accent-strong)]">
              {hero.eyebrow}
            </p>

            <h2 className="font-display-serif m-0 mt-3 text-balance text-[1.65rem] font-medium leading-[1.14] text-[var(--text)] sm:text-[2.15rem]">
              {hero.title}
            </h2>

            <p className="m-0 mt-3 max-w-[34rem] text-[0.92rem] leading-relaxed text-[var(--text-soft)]">
              <BidiText text={hero.description} dir={activePack.dir} />
            </p>
          </div>

          <div className="relative z-[1] flex flex-col gap-5">
            <div className="flex max-w-[24rem] flex-col gap-2">
              <div className="flex items-center justify-between text-[11.5px] tabular-nums text-[var(--muted)]">
                <span>{hero.progressLabel}</span>
                <span
                  className="font-medium tabular-nums"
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

            <div className="flex flex-col items-stretch gap-1.5 sm:items-start">
              <button
                type="button"
                disabled={Boolean(startingMode)}
                onClick={hero.onStart}
                className="button button--primary min-h-[50px] w-full rounded-[12px] px-7 text-[0.94rem] font-semibold sm:w-auto"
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
                  className="inline-flex min-h-[40px] items-center justify-center bg-transparent px-1 text-[13px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--text-soft)] sm:justify-start"
                >
                  {hero.secondary.label}
                </button>
              )}
            </div>

            {goalReached && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--correct-line)] pt-2.5 text-[12.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--correct-strong)] tabular-nums">
                  <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  Daily goal reached · {summary.todayCards} / {summary.todayGoal}
                </span>
                <button
                  type="button"
                  disabled={Boolean(startingMode)}
                  onClick={handleKeepGoing}
                  className="-my-2 inline-flex min-h-[44px] items-center bg-transparent px-1 text-[12.5px] font-medium text-[var(--text-soft)] underline-offset-4 transition-colors hover:text-[var(--text)] hover:underline disabled:opacity-50"
                >
                  Keep going (+1 wave)
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--border)] pt-3.5 text-[11.5px] tabular-nums text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {activeUnit && (
                  <button
                    type="button"
                    onClick={onOpenTabPath}
                    className="group -my-2.5 inline-flex min-h-[44px] items-center bg-transparent p-0 focus-visible:outline-none"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.025] px-2.5 py-0.5 font-medium text-[var(--text-soft)] transition-colors group-hover:bg-white/[0.05] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]">
                      Unit {String(activeUnit.unitNumber).padStart(2, "0")} · {activeUnit.cefrBand}
                    </span>
                  </button>
                )}
                <span>
                  {milestone.masteredCount} / {coreWordTotal} core words
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenTabProgress}
                className="-my-3 inline-flex min-h-[44px] items-center bg-transparent p-0 transition-colors hover:text-[var(--text-soft)]"
              >
                {summary.dueCount >= 5
                  ? `${milestone.level} readiness ${readinessPct}%`
                  : `${summary.todayCards} / ${summary.todayGoal} cards today`}
              </button>
            </div>
          </div>
        </section>

        {/* Right Rail: Quick Practice + 2 Hairline Footer Rows */}
        <div className="flex flex-col gap-5 lg:gap-4">
          <section
            aria-label="Quick practice modes"
            className="grid grid-cols-2 gap-2.5 lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-[var(--border)] lg:border-t lg:border-b lg:border-[var(--border)]"
          >
            {quickModes.map((item) => {
              const Icon = item.icon;
              const disabled = item.key !== "boss_call" && Boolean(startingMode);
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={disabled}
                  onClick={item.onClick}
                  className="group relative flex min-h-[112px] min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-[16px] bg-white/[0.028] p-3.5 text-left transition-colors hover:bg-white/[0.05] active:scale-[0.985] disabled:opacity-60 min-[375px]:p-4 lg:min-h-[64px] lg:flex-row lg:items-center lg:justify-start lg:gap-3.5 lg:rounded-none lg:bg-transparent lg:px-2 lg:py-3 lg:hover:bg-white/[0.028] lg:active:scale-100"
                >
                  {item.washBg && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 lg:hidden"
                      style={{ background: item.washBg }}
                    />
                  )}
                  <span
                    className="relative z-[1] inline-flex shrink-0 items-center"
                    style={{ color: item.iconColor }}
                  >
                    {item.loading ? (
                      <Loader2 className="h-[18px] w-[18px] animate-spin" />
                    ) : (
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                    )}
                  </span>
                  <div className="relative z-[1] w-full min-w-0 lg:flex-1">
                    <div className="truncate text-[0.875rem] font-semibold leading-tight text-[var(--text)] min-[375px]:text-[0.94rem]">
                      {item.title}
                    </div>
                    <div className="mt-1 truncate text-[12px] leading-snug tabular-nums text-[var(--muted)]">
                      {item.subtitle}
                    </div>
                  </div>
                  <ChevronRight className="relative z-[1] hidden h-4 w-4 shrink-0 text-[var(--faint)] transition-transform group-hover:translate-x-0.5 lg:block" />
                </button>
              );
            })}
          </section>

          {/* Active Unit & optional Sibling Dialect Bridge */}
          <section
            aria-label={siblingDialect ? "Current unit and dialect bridge" : "Current unit"}
            className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] lg:border-t-0"
          >
            <button
              type="button"
              onClick={onOpenTabPath}
              className="group flex min-h-[72px] w-full items-center justify-between gap-4 px-1 py-3.5 text-left transition-colors hover:bg-white/[0.02] lg:px-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[11.5px] tabular-nums text-[var(--muted)]">
                  <span>
                    {activeUnit
                      ? `Unit ${String(activeUnit.unitNumber).padStart(2, "0")} · ${activeUnit.cefrBand}`
                      : "Active unit"}
                  </span>
                  <span
                    className="font-medium tabular-nums"
                    style={{ color: unitComplete ? "var(--correct)" : "var(--text-soft)" }}
                  >
                    {activeUnit?.progressPct ?? 0}%
                  </span>
                </div>
                <div className="mt-1 truncate text-[0.92rem] font-semibold text-[var(--text)]">
                  {activeUnit ? (
                    <BidiText text={activeUnit.title} dir={activePack.dir} />
                  ) : (
                    "Open learning path"
                  )}
                </div>
                <div className="progress-track mt-2">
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
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--faint)] transition-transform group-hover:translate-x-0.5" />
            </button>

            {scriptBootcamp && (
              <button
                type="button"
                onClick={() => {
                  setHasOpenedScriptBootcamp(true);
                  setScriptBootcampOpen(true);
                }}
                className="group flex min-h-[64px] w-full items-center justify-between gap-4 px-1 py-3 text-left transition-colors hover:bg-white/[0.02] lg:px-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]">
                    <Badge tone="accent" size="xs">
                      Optional
                    </Badge>
                    <span>~{scriptBootcamp.estimatedMinutes} min primer</span>
                  </div>
                  <div className="mt-1 truncate text-[0.92rem] font-semibold text-[var(--text)]">
                    {scriptBootcamp.title}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--faint)] transition-transform group-hover:translate-x-0.5" />
              </button>
            )}

            {siblingDialect && siblingMeta && (
            <button
              type="button"
              onClick={() => onSwitchDialect(siblingDialect)}
              className="group flex min-h-[68px] w-full items-center justify-between gap-4 px-1 py-3.5 text-left transition-colors hover:bg-white/[0.02] lg:px-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: dialectMeta.accent }}
                  />
                  <span>{dialectMeta.shortName}</span>
                  <ArrowLeftRight className="h-3 w-3 opacity-60" />
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: siblingMeta.accent }}
                  />
                  <span>{siblingMeta.shortName}</span>
                </div>
                <div className="mt-1 truncate text-[0.92rem] font-semibold text-[var(--text)]">
                  Bridge to {siblingMeta.shortName}{" "}
                  <span
                    className={`${siblingMeta.dir === "rtl" ? "arabic-inline" : ""} ml-1 text-[0.96rem] font-normal text-[var(--muted)]`}
                    lang={siblingMeta.tts.htmlLang}
                    dir={siblingMeta.dir}
                  >
                    {siblingMeta.nativeName}
                  </span>
                </div>
              </div>
              <span
                className="shrink-0 text-[12px] font-medium transition-opacity group-hover:opacity-80"
                style={{ color: siblingMeta.accent }}
              >
                Switch
              </span>
            </button>
            )}
          </section>
        </div>
      </div>

      {scriptBootcamp && hasOpenedScriptBootcamp && (
        <ScriptBootcampModal
          open={scriptBootcampOpen}
          onClose={() => setScriptBootcampOpen(false)}
          scriptKey={scriptBootcamp.key}
          dialectId={activeDialect}
        />
      )}
    </div>
  );
}
