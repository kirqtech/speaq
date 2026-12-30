"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  Mic,
} from "lucide-react";
import { withClientTzHeaders } from "@/lib/date";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { friendlyErrorTag, friendlyErrorTip } from "@/lib/copy";
import { BidiText } from "./BidiText";
import { Badge, Eyebrow, GroupedList, ListRow, MetricValue, SurfaceCard, TonalCell } from "@/components/ui";
import type { EitTrendPointDTO } from "@/lib/types-curriculum";

export interface SkillBreakdownItem {
  skill: "recognition" | "production" | "reading_plain" | "listening";
  total: number;
  correct: number;
  accuracyPct: number;
  avgResponseMs: number;
}

export interface FocusRecommendation {
  id: string;
  kind: "skill" | "reviews" | "rule" | "reading" | "voice" | "next_unit";
  title: string;
  detail: string;
  actionLabel: string;
  target: "mistakes" | "today" | "path" | "talk";
}

export interface TimeByLanguageItem {
  dialectId: string;
  totalMinutes: number;
  studyMinutes: number;
  voiceMinutes: number;
  lastActiveDate: string | null;
}

export interface DailyTimePoint {
  date: string;
  minutes: number;
  cards: number;
}

interface StatsPayload {
  dialectId: TrackId;
  streak: number;
  streakMeta?: {
    streak: number;
    gracePasses: number;
    maxGracePasses: number;
    missedYesterdayRepaired: boolean;
    freshStart: boolean;
    daysSinceLastActive: number | null;
    activeDaysTotal: number;
    recoveryMessage: string | null;
  };
  retentionPct: number;
  cards: {
    totalCards: number;
    uniqueLexemes: number;
    mastered: number;
    fullFourMastered?: number;
    tier1Mastered?: number;
    learning: number;
    plainStage: number;
    partialStage: number;
    fullStage: number;
    totalCorrect: number;
    totalWrong: number;
    avgStability: number;
    trackMastery?: {
      recognition: number;
      production: number;
      reading_plain: number;
      listening: number;
    };
    trackSeen?: {
      recognition: number;
      production: number;
      reading_plain: number;
      listening: number;
    };
  };
  lexTotals: { tier1: number; total: number };
  axisReadiness?: {
    listening: number;
    reading: number;
    recall: number;
    grammar: number;
    speaking: number;
  };
  unitBands?: Array<{
    band: "A0" | "A1" | "A2";
    totalUnits: number;
    totalTier1: number;
    mastered: number;
    fullFourMastered: number;
    pct: number;
  }>;
  cefrForecast?: {
    activeDaysLast14: number;
    avgCardsPerActiveDay: number;
    masteredPerDay: number;
    remainingA1: number;
    remainingA2: number;
    etaDaysA1: number | null;
    etaDaysA2: number | null;
  };
  ruleMatrix?: Array<{
    errorTag: string;
    label: string;
    totalMisses: number;
    recoveryStreak: number;
    distinctDaysCorrect?: number;
    lastCorrectDate?: string | null;
    productiveCorrectCount?: number;
    cured: boolean;
    status: "cured" | "shaky" | "active";
    statusLabel?: string;
    lastSeenAt: string | null;
    sampleExplanation: string;
  }>;
  plainScriptTrend?: Array<{
    weekStart: string;
    label: string;
    plainCount: number;
    totalReviews: number;
    plainPct: number;
  }>;
  voiceStats?: {
    count: number;
    totalMinutes?: number;
    avgFluencyScore: number | null;
    avgPurityScore: number | null;
    avgVocabReuseScore: number | null;
    recent: Array<{
      id: string;
      scenarioTitle: string;
      scenarioSlug: string | null;
      mode: string;
      durationSec: number;
      fluencyScore: number | null;
      purityScore: number | null;
      vocabReuseScore: number | null;
      savedVocabCount: number;
      completedAt: string;
    }>;
  };
  skillBreakdown?: SkillBreakdownItem[];
  focusRecommendations?: FocusRecommendation[];
  timeByLanguage?: TimeByLanguageItem[];
  passageStats?: {
    completedPlain: number;
    totalReads: number;
    totalPassages: number;
  };
  forecast: Array<{ day: string; count: number }>;
  heatmap: Array<{ date: string; cards: number; lessons: number; minutes: number }>;
  errorBreakdown: Array<{ errorTag: string; count: number; sampleExplanation: string }>;
  recentSessions: Array<{
    id: string;
    mode: string;
    accuracyPct: number;
    cardsSeen: number;
    wpm: number | null;
    startedAt: string;
  }>;
  eitTrend?: EitTrendPointDTO[];
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatMinutesCompact(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0m";
  if (minutes < 1) return "<1m";
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const rem = rounded % 60;
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

export function formatResponseSpeed(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function buildTimePerDaySeries(
  heatmap: Array<{ date: string; cards: number; minutes: number }>,
  days = 14,
  now = new Date()
): {
  series: DailyTimePoint[];
  total7: number;
  total14: number;
  avgPerDay: number;
} {
  const byDate = new Map<string, { minutes: number; cards: number }>();
  for (const row of heatmap) {
    const prev = byDate.get(row.date);
    byDate.set(row.date, {
      minutes: (prev?.minutes ?? 0) + Math.max(0, Number(row.minutes) || 0),
      cards: (prev?.cards ?? 0) + Math.max(0, Number(row.cards) || 0),
    });
  }

  const series: DailyTimePoint[] = Array.from({ length: days }, (_, idx) => {
    const d = new Date(now.getTime() - (days - 1 - idx) * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const entry = byDate.get(d);
    return {
      date: d,
      minutes: Math.round((entry?.minutes ?? 0) * 10) / 10,
      cards: entry?.cards ?? 0,
    };
  });

  const total14 = Math.round(series.reduce((sum, pt) => sum + pt.minutes, 0) * 10) / 10;
  const last7 = series.slice(-7);
  const total7 = Math.round(last7.reduce((sum, pt) => sum + pt.minutes, 0) * 10) / 10;
  const avgPerDay = days > 0 ? Math.round((total14 / days) * 10) / 10 : 0;

  return { series, total7, total14, avgPerDay };
}

function formatEtaSummary(days: number | null | undefined, paceText: string): string {
  if (days === 0) return "Goal reached";
  if (days == null) return "Study a few more days to estimate";
  return paceText;
}

function ReadinessRadar({
  axes,
  trackName,
}: {
  axes: { listening: number; reading: number; recall: number; grammar: number; speaking: number };
  trackName: string;
}) {
  const cx = 200;
  const cy = 164;
  const maxR = 88;
  const labelR = 114;

  const items: Array<{
    key: keyof typeof axes;
    label: string;
    value: number;
    color: string;
    angleDeg: number;
    anchor: "middle" | "start" | "end";
    dy: number;
  }> = [
    { key: "listening", label: "Listening", value: axes.listening, color: "var(--accent-strong)", angleDeg: -90, anchor: "middle", dy: -8 },
    { key: "reading", label: "Reading", value: axes.reading, color: "var(--correct)", angleDeg: -18, anchor: "start", dy: 0 },
    { key: "recall", label: "Recall", value: axes.recall, color: "var(--accent)", angleDeg: 54, anchor: "start", dy: 8 },
    { key: "grammar", label: "Grammar", value: axes.grammar, color: "var(--note)", angleDeg: 126, anchor: "end", dy: 8 },
    { key: "speaking", label: "Speaking", value: axes.speaking, color: "var(--voice)", angleDeg: 198, anchor: "end", dy: 0 },
  ];

  const pointAt = (angleDeg: number, radius: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * radius,
      y: cy + Math.sin(rad) * radius,
    };
  };

  const ringPoints = (fraction: number) =>
    items
      .map((item) => {
        const pt = pointAt(item.angleDeg, maxR * fraction);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(" ");

  const dataCoords = items.map((item) => {
    const r = maxR * Math.max(0.05, clampPct(item.value) / 100);
    return { ...item, ...pointAt(item.angleDeg, r) };
  });

  const dataPolygon = dataCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="mx-auto w-full max-w-[25rem]">
      <svg
        viewBox="0 0 400 320"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={`5-axis ${trackName} skill readiness chart`}
      >
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <polygon
            key={fraction}
            points={ringPoints(fraction)}
            fill={fraction === 1 ? "rgba(244,242,236,0.018)" : "none"}
            stroke={fraction === 1 ? "rgba(244,242,236,0.12)" : "rgba(244,242,236,0.065)"}
            strokeWidth={fraction === 1 ? 1.15 : 0.85}
          />
        ))}

        {items.map((item) => {
          const outer = pointAt(item.angleDeg, maxR);
          return (
            <line
              key={item.key}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(244,242,236,0.065)"
              strokeWidth={1}
            />
          );
        })}

        <polygon
          points={dataPolygon}
          fill="rgba(var(--accent-rgb), 0.16)"
          stroke="var(--accent)"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {dataCoords.map((p) => (
          <g key={p.key}>
            <circle cx={p.x} cy={p.y} r={5.2} fill="var(--bg-elevated)" stroke={p.color} strokeWidth={2.1} />
            <circle cx={p.x} cy={p.y} r={1.8} fill={p.color} />
          </g>
        ))}

        {items.map((item) => {
          const lp = pointAt(item.angleDeg, labelR);
          const lx =
            item.anchor === "start" ? lp.x + 4 : item.anchor === "end" ? lp.x - 4 : lp.x;
          const ly = lp.y + item.dy;
          return (
            <g key={`label-${item.key}`}>
              <text
                x={lx}
                y={ly - 7}
                textAnchor={item.anchor}
                fill="var(--text-soft)"
                fontSize="12"
                fontWeight="500"
              >
                {item.label}
              </text>
              <text
                x={lx}
                y={ly + 10}
                textAnchor={item.anchor}
                fill={item.color}
                fontSize="12"
                fontWeight="600"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {clampPct(item.value)}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PlainScriptSparkline({
  points,
}: {
  points: Array<{ weekStart: string; label: string; plainCount: number; totalReviews: number; plainPct: number }>;
}) {
  const hasData = points.some((p) => p.totalReviews > 0);
  if (!hasData) {
    return (
      <div className="flex min-h-[7rem] items-center justify-center py-4 text-center text-[0.82rem] text-[var(--muted)]">
        Read a few unvoweled passages or cards to chart your 8-week trend.
      </div>
    );
  }

  const w = 360;
  const h = 132;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const coords = points.map((pt, i) => ({
    ...pt,
    x: padL + i * stepX,
    y: padT + plotH - (clampPct(pt.plainPct) / 100) * plotH,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0]!.x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-auto w-full"
      role="img"
      aria-label="8-week plain script reading trend"
    >
      <defs>
        <linearGradient id="plainTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--correct)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--correct)" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 50, 100].map((tick) => {
        const y = padT + plotH - (tick / 100) * plotH;
        return (
          <g key={tick}>
            <line
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="rgba(244,242,236,0.08)"
              strokeDasharray={tick === 50 ? "3 3" : undefined}
              strokeWidth={1}
            />
            <text
              x={padL - 7}
              y={y + 4}
              textAnchor="end"
              fill="var(--faint)"
              fontSize="11"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {tick}%
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#plainTrendFill)" />
      <path d={linePath} fill="none" stroke="var(--correct)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

      {coords.map((c, idx) => (
        <g key={c.weekStart}>
          <circle
            cx={c.x}
            cy={c.y}
            r={c.totalReviews > 0 ? 3.4 : 2.1}
            fill={c.totalReviews > 0 ? "var(--correct-strong)" : "var(--bg-elevated)"}
            stroke="var(--correct)"
            strokeWidth={1.3}
          >
            <title>{`Week of ${c.weekStart}: ${c.plainPct}% plain (${c.plainCount}/${c.totalReviews})`}</title>
          </circle>
          {(idx % 2 === 0 || idx === coords.length - 1) && (
            <text
              x={c.x}
              y={h - 6}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {c.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function formatForecastShortDate(isoDay: string): string {
  const date = new Date(`${isoDay}T12:00:00Z`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

function UpcomingReviewsChart({
  days,
  overdueCount,
  totalDue14,
  maxForecast,
}: {
  days: Array<{ day: string; count: number }>;
  overdueCount: number;
  totalDue14: number;
  maxForecast: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const activeIdx = hoveredIdx ?? selectedIdx;
  const peakIdx = days.reduce(
    (best, curr, idx) => (curr.count > (days[best]?.count ?? 0) ? idx : best),
    0
  );

  const inspected = activeIdx != null ? days[activeIdx] : null;
  const inspectedReadout = (() => {
    if (!inspected || activeIdx == null) return null;
    if (activeIdx === 0) {
      if (overdueCount > 0 && inspected.count > 0) {
        return `Today · ${inspected.count} due (${overdueCount} overdue)`;
      }
      if (overdueCount > 0) {
        return `Today · ${overdueCount} overdue`;
      }
      return `Today · ${inspected.count} due`;
    }
    if (activeIdx === 1) {
      return `Tomorrow · ${inspected.count} due`;
    }
    return `${formatForecastShortDate(inspected.day)} · ${inspected.count} due`;
  })();

  // Evenly spaced, collision-free labels across 320px–430px mobile widths
  const tickIndices = [0, 4, 9, days.length - 1];

  return (
    <div className="md:border-l md:border-[var(--border)] md:pl-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h4 className="m-0 text-[1rem] font-semibold text-[var(--text)]">
          Upcoming Reviews
        </h4>
        <span
          className={`text-[12px] tabular-nums transition-colors ${
            inspectedReadout
              ? "font-medium text-[var(--accent-strong)]"
              : "text-[var(--muted)]"
          }`}
          aria-live="polite"
        >
          {inspectedReadout ??
            `${totalDue14} due${overdueCount > 0 ? ` · ${overdueCount} overdue` : ""}`}
        </span>
      </div>

      {totalDue14 === 0 ? (
        <p className="m-0 py-6 text-[0.84rem] text-[var(--muted)]">
          Nothing scheduled yet. Finish a lesson to build your next two weeks of reviews.
        </p>
      ) : (
        <div
          className="select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Count micro-labels + full-height recessed tracks + baseline */}
          <div className="relative pt-5">
            <div className="grid h-[7.25rem] grid-cols-[repeat(14,minmax(0,1fr))] gap-[5px] border-b border-[rgba(244,242,236,0.12)] pb-0 sm:gap-1.5">
              {days.map((f, idx) => {
                const isToday = idx === 0;
                const isActive = activeIdx === idx;
                const isSelected = selectedIdx === idx;
                const isDimmed = activeIdx != null && !isActive;
                const hasCount = f.count > 0;
                const isPeak = idx === peakIdx && hasCount;

                const showMicroLabel =
                  isActive ||
                  (activeIdx == null &&
                    hasCount &&
                    (isPeak || (isToday && peakIdx >= 2)));

                const barHeightPct = hasCount
                  ? Math.max(8, Math.round((f.count / maxForecast) * 100))
                  : 0;

                const fillBackground = !hasCount
                  ? undefined
                  : isToday
                    ? "linear-gradient(to top, var(--accent) 0%, var(--accent-strong) 100%)"
                    : isActive
                      ? "linear-gradient(to top, rgba(var(--accent-rgb), 0.48) 0%, rgba(var(--accent-rgb), 0.8) 100%)"
                      : "linear-gradient(to top, rgba(var(--accent-rgb), 0.22) 0%, rgba(var(--accent-rgb), 0.42) 100%)";

                const fillShadow = !hasCount
                  ? undefined
                  : isToday
                    ? "inset 0 1px 0 rgba(255,255,255,0.22)"
                    : isActive
                      ? "inset 0 1px 0 rgba(255,255,255,0.16)"
                      : "inset 0 1px 0 rgba(var(--accent-rgb), 0.2)";

                const dayLabel =
                  idx === 0
                    ? "Today"
                    : idx === 1
                      ? "Tomorrow"
                      : formatForecastShortDate(f.day);

                return (
                  <button
                    key={f.day}
                    type="button"
                    aria-label={`${dayLabel}: ${f.count} ${f.count === 1 ? "review" : "reviews"} due${isToday && overdueCount > 0 ? ` (${overdueCount} overdue)` : ""}`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    onClick={() =>
                      setSelectedIdx((prev) => (prev === idx ? null : idx))
                    }
                    className={`group relative flex h-full w-full min-w-0 cursor-pointer items-end rounded-t-[5px] rounded-b-[2px] border-0 p-0 transition-[background-color,opacity,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-strong)]/70 ${
                      isActive ? "bg-white/[0.06]" : "bg-white/[0.03]"
                    } ${isDimmed ? "opacity-55" : "opacity-100"}`}
                  >
                    {showMicroLabel && (
                      <span
                        className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] leading-none tabular-nums transition-colors ${
                          isActive || isToday
                            ? "font-semibold text-[var(--accent-strong)]"
                            : "font-medium text-[var(--text-soft)]"
                        }`}
                      >
                        {f.count}
                      </span>
                    )}

                    {hasCount ? (
                      <span
                        className="block w-full rounded-t-[5px] rounded-b-[2px] transition-all duration-200"
                        style={{
                          height: `${barHeightPct}%`,
                          background: fillBackground,
                          boxShadow: fillShadow,
                        }}
                      />
                    ) : isActive ? (
                      <span className="block h-[2px] w-full rounded-full bg-[rgba(244,242,236,0.22)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean, non-clipping date axis */}
          <div className="relative mt-2 h-4 text-[11px] leading-none text-[var(--muted)] tabular-nums">
            {tickIndices.map((idx) => {
              const f = days[idx];
              if (!f) return null;
              const isFirst = idx === 0;
              const isLast = idx === days.length - 1;
              const isActive = activeIdx === idx;
              const label = isFirst ? "Today" : formatForecastShortDate(f.day);
              const pct = days.length > 1 ? (idx / (days.length - 1)) * 100 : 0;

              return (
                <span
                  key={f.day}
                  className={`absolute top-0 whitespace-nowrap transition-colors ${
                    isFirst
                      ? "left-0"
                      : isLast
                        ? "right-0"
                        : "-translate-x-1/2"
                  } ${
                    isActive
                      ? "font-medium text-[var(--accent-strong)]"
                      : isFirst
                        ? "font-medium text-[var(--text-soft)]"
                        : "text-[var(--muted)]"
                  }`}
                  style={!isFirst && !isLast ? { left: `${pct}%` } : undefined}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function DailyPracticeTimeChart({
  days,
  total7,
  total14,
  avgPerDay,
}: {
  days: DailyTimePoint[];
  total7: number;
  total14: number;
  avgPerDay: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const activeIdx = hoveredIdx ?? selectedIdx;
  const maxMinutes = Math.max(1, ...days.map((d) => d.minutes));
  const peakIdx = days.reduce(
    (best, curr, idx) => (curr.minutes > (days[best]?.minutes ?? 0) ? idx : best),
    0
  );

  const inspected = activeIdx != null ? days[activeIdx] : null;
  const inspectedReadout = (() => {
    if (!inspected || activeIdx == null) return null;
    const isToday = activeIdx === days.length - 1;
    const isYesterday = activeIdx === days.length - 2;
    const dateLabel = isToday
      ? "Today"
      : isYesterday
        ? "Yesterday"
        : formatForecastShortDate(inspected.date);
    return `${dateLabel} · ${formatMinutesCompact(inspected.minutes)} · ${inspected.cards} ${inspected.cards === 1 ? "card" : "cards"}`;
  })();

  const tickIndices = [0, 4, 9, days.length - 1];

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h3 className="font-display-serif m-0 text-[1.35rem] font-medium text-[var(--text)]">
            Daily Practice Time
          </h3>
          <p className="m-0 mt-0.5 text-[0.82rem] text-[var(--muted)]">
            Last 14 days of study and review minutes
          </p>
        </div>
        <span
          className={`text-[12px] tabular-nums transition-colors ${
            inspectedReadout
              ? "font-medium text-[var(--accent-strong)]"
              : "text-[var(--muted)]"
          }`}
          aria-live="polite"
        >
          {inspectedReadout ?? `${formatMinutesCompact(total14)} total`}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: "7-day total", value: formatMinutesCompact(total7) },
          { label: "14-day total", value: formatMinutesCompact(total14) },
          { label: "Daily avg", value: formatMinutesCompact(avgPerDay) },
        ].map((stat) => (
          <TonalCell key={stat.label} className="px-3 py-2.5">
            <div className="text-[11px] text-[var(--muted)]">{stat.label}</div>
            <div className="mt-0.5 text-[1.05rem] font-semibold text-[var(--text)] tabular-nums sm:text-[1.15rem]">
              {stat.value}
            </div>
          </TonalCell>
        ))}
      </div>

      {total14 === 0 ? (
        <p className="m-0 py-6 text-center text-[0.84rem] text-[var(--muted)]">
          No practice minutes logged in the last 14 days yet. Complete a quick session to start charting time.
        </p>
      ) : (
        <div
          className="select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <div className="relative pt-5">
            <div className="grid h-[7.25rem] grid-cols-[repeat(14,minmax(0,1fr))] gap-[5px] border-b border-[rgba(244,242,236,0.12)] pb-0 sm:gap-1.5">
              {days.map((d, idx) => {
                const isToday = idx === days.length - 1;
                const isActive = activeIdx === idx;
                const isSelected = selectedIdx === idx;
                const isDimmed = activeIdx != null && !isActive;
                const hasTime = d.minutes > 0;
                const isPeak = idx === peakIdx && hasTime;

                const showMicroLabel =
                  isActive ||
                  (activeIdx == null &&
                    hasTime &&
                    (isPeak || (isToday && peakIdx < days.length - 2)));

                const barHeightPct = hasTime
                  ? Math.max(8, Math.round((d.minutes / maxMinutes) * 100))
                  : 0;

                const fillBackground = !hasTime
                  ? undefined
                  : isToday
                    ? "linear-gradient(to top, var(--accent) 0%, var(--accent-strong) 100%)"
                    : isActive
                      ? "linear-gradient(to top, rgba(var(--accent-rgb), 0.48) 0%, rgba(var(--accent-rgb), 0.8) 100%)"
                      : "linear-gradient(to top, rgba(var(--accent-rgb), 0.22) 0%, rgba(var(--accent-rgb), 0.42) 100%)";

                const fillShadow = !hasTime
                  ? undefined
                  : isToday
                    ? "inset 0 1px 0 rgba(255,255,255,0.22)"
                    : isActive
                      ? "inset 0 1px 0 rgba(255,255,255,0.16)"
                      : "inset 0 1px 0 rgba(var(--accent-rgb), 0.2)";

                const dayLabel = isToday
                  ? "Today"
                  : idx === days.length - 2
                    ? "Yesterday"
                    : formatForecastShortDate(d.date);

                return (
                  <button
                    key={d.date}
                    type="button"
                    aria-label={`${dayLabel}: ${formatMinutesCompact(d.minutes)}, ${d.cards} ${d.cards === 1 ? "card" : "cards"}`}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    onClick={() =>
                      setSelectedIdx((prev) => (prev === idx ? null : idx))
                    }
                    className={`group relative flex h-full w-full min-w-0 cursor-pointer items-end rounded-t-[5px] rounded-b-[2px] border-0 p-0 transition-[background-color,opacity,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-strong)]/70 ${
                      isActive ? "bg-white/[0.06]" : "bg-white/[0.03]"
                    } ${isDimmed ? "opacity-55" : "opacity-100"}`}
                  >
                    {showMicroLabel && (
                      <span
                        className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] leading-none tabular-nums transition-colors ${
                          isActive || isToday
                            ? "font-semibold text-[var(--accent-strong)]"
                            : "font-medium text-[var(--text-soft)]"
                        }`}
                      >
                        {formatMinutesCompact(d.minutes)}
                      </span>
                    )}

                    {hasTime ? (
                      <span
                        className="block w-full rounded-t-[5px] rounded-b-[2px] transition-all duration-200"
                        style={{
                          height: `${barHeightPct}%`,
                          background: fillBackground,
                          boxShadow: fillShadow,
                        }}
                      />
                    ) : isActive ? (
                      <span className="block h-[2px] w-full rounded-full bg-[rgba(244,242,236,0.22)]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-2 h-4 text-[11px] leading-none text-[var(--muted)] tabular-nums">
            {tickIndices.map((idx) => {
              const d = days[idx];
              if (!d) return null;
              const isFirst = idx === 0;
              const isLast = idx === days.length - 1;
              const isActive = activeIdx === idx;
              const label = isLast ? "Today" : formatForecastShortDate(d.date);
              const pct = days.length > 1 ? (idx / (days.length - 1)) * 100 : 0;

              return (
                <span
                  key={d.date}
                  className={`absolute top-0 whitespace-nowrap transition-colors ${
                    isFirst
                      ? "left-0"
                      : isLast
                        ? "right-0"
                        : "-translate-x-1/2"
                  } ${
                    isActive
                      ? "font-medium text-[var(--accent-strong)]"
                      : isLast
                        ? "font-medium text-[var(--text-soft)]"
                        : "text-[var(--muted)]"
                  }`}
                  style={!isFirst && !isLast ? { left: `${pct}%` } : undefined}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export function StatsView({
  dialectId,
  refreshNonce = 0,
  onStartMistakes,
}: {
  dialectId: TrackId;
  refreshNonce?: number;
  onStartMistakes: () => void;
}) {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasStatsRef = useRef(false);

  useEffect(() => {
    hasStatsRef.current = stats !== null;
  }, [stats]);

  useEffect(() => {
    const controller = new AbortController();
    if (!hasStatsRef.current) {
      setLoading(true);
    }
    setError(null);
    fetch(`/api/stats?dialect=${dialectId}`, {
      headers: withClientTzHeaders(),
      signal: controller.signal,
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          throw new Error(data?.error ?? "Failed to load progress.");
        }
        return data as StatsPayload;
      })
      .then((d) => setStats(d))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load progress.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [dialectId, refreshNonce]);

  if (loading) {
    return (
      <div className="flex min-h-[20rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="surface-card mx-auto max-w-[36rem] p-6 text-center">
        <p className="m-0 text-[0.9rem] text-[var(--error-strong)]">
          {error ?? "Could not load your progress journal."}
        </p>
      </div>
    );
  }

  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const hasHarakatFading = activePack.features.hasHarakatFading;
  const purityLabel = activeMeta.prompts.dialectPurityLabel ?? "Natural Spoken Fit";
  const shortPurityLabel = activePack.features.hasDialectContrast ? "Purity" : "Natural";

  const axes = stats.axisReadiness ?? {
    listening: 0,
    reading: 0,
    recall: 0,
    grammar: 0,
    speaking: 0,
  };
  const overallReadiness = Math.round(
    (axes.listening + axes.reading + axes.recall + axes.grammar + axes.speaking) / 5
  );

  const trackMastery = stats.cards.trackMastery ?? {
    recognition: 0,
    production: 0,
    reading_plain: 0,
    listening: 0,
  };
  const totalReviews = stats.cards.totalCorrect + stats.cards.totalWrong;

  const totalFade = Math.max(
    1,
    stats.cards.fullStage + stats.cards.partialStage + stats.cards.plainStage
  );
  const tier1Mastered = stats.cards.tier1Mastered ?? stats.cards.mastered;
  const tier1Pct =
    stats.lexTotals.tier1 > 0
      ? Math.min(100, Math.round((tier1Mastered / stats.lexTotals.tier1) * 100))
      : 0;

  const unitBands = stats.unitBands ?? [];
  const cefrForecast = stats.cefrForecast;
  const plainTrend = stats.plainScriptTrend ?? [];
  const ruleMatrix = stats.ruleMatrix ?? [];
  const hasWeakSpots = ruleMatrix.some((r) => !r.cured) || stats.errorBreakdown.length > 0;
  const voiceStats = stats.voiceStats ?? {
    count: 0,
    totalMinutes: 0,
    avgFluencyScore: null,
    avgPurityScore: null,
    avgVocabReuseScore: null,
    recent: [],
  };
  const skillMeta: Record<
    SkillBreakdownItem["skill"],
    { label: string; color: string }
  > = {
    recognition: { label: "Recognition", color: "var(--accent)" },
    production: { label: "Recall", color: "var(--note)" },
    reading_plain: { label: "Plain reading", color: "var(--correct)" },
    listening: { label: "Listening", color: "var(--accent-strong)" },
  };
  const rawSkills = stats.skillBreakdown ?? [];
  const visibleSkills = rawSkills.filter(
    (s) => hasHarakatFading || s.skill !== "reading_plain" || s.total > 0
  );
  const focusRecommendations = stats.focusRecommendations ?? [];
  const timeByLanguage = stats.timeByLanguage ?? [];
  const maxLanguageMinutes = Math.max(
    1,
    ...timeByLanguage.map((row) => row.totalMinutes)
  );
  const totalCrossLangMinutes = timeByLanguage.reduce(
    (sum, row) => sum + row.totalMinutes,
    0
  );
  const timePerDay = buildTimePerDaySeries(stats.heatmap, 14);
  const passageStats = stats.passageStats ?? {
    completedPlain: 0,
    totalReads: 0,
    totalPassages: 0,
  };

  // Build full 14-day calendar for upcoming reviews (rolling overdue items into today)
  const todayIso = new Date().toISOString().slice(0, 10);
  const forecastLookup = new Map<string, number>();
  let overdueCount = 0;
  for (const f of stats.forecast) {
    if (f.day <= todayIso) {
      if (f.day < todayIso) overdueCount += f.count;
      forecastLookup.set(todayIso, (forecastLookup.get(todayIso) ?? 0) + f.count);
    } else {
      forecastLookup.set(f.day, (forecastLookup.get(f.day) ?? 0) + f.count);
    }
  }
  const forecastDays = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { day, count: forecastLookup.get(day) ?? 0 };
  });
  const maxForecast = Math.max(1, ...forecastDays.map((f) => f.count));
  const totalDue14 = forecastDays.reduce((a, b) => a + b.count, 0);

  // 84-day consistency heatmap aligned to Monday–Sunday calendar weeks
  const heatMapLookup = new Map(stats.heatmap.map((h) => [h.date, h.cards]));
  const heatDays = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(Date.now() - (83 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { date: d, count: heatMapLookup.get(d) ?? 0 };
  });
  const firstHeatWeekday = (new Date(`${heatDays[0]!.date}T12:00:00Z`).getUTCDay() + 6) % 7; // Mon=0..Sun=6
  const heatCells: Array<{ date: string; count: number; isToday: boolean } | null> = [
    ...Array.from({ length: firstHeatWeekday }, () => null),
    ...heatDays.map((d, i) => ({ ...d, isToday: i === heatDays.length - 1 })),
  ];
  const heatWeekCount = Math.ceil(heatCells.length / 7);
  const heatRemainder = heatWeekCount * 7 - heatCells.length;
  const paddedHeatCells = [
    ...heatCells,
    ...Array.from({ length: heatRemainder }, () => null),
  ];

  // Latest plain percentage for sparkline badge
  const activeTrendWeeks = plainTrend.filter((w) => w.totalReviews > 0);
  const latestPlainPct =
    activeTrendWeeks.length > 0 ? activeTrendWeeks[activeTrendWeeks.length - 1]!.plainPct : null;

  const trackRows = [
    { label: "Recognition", count: trackMastery.recognition, color: "var(--accent)" },
    { label: "Recall", count: trackMastery.production, color: "var(--note)" },
    ...(hasHarakatFading
      ? [{ label: "Plain reading", count: trackMastery.reading_plain, color: "var(--correct)" }]
      : []),
    { label: "Listening", count: trackMastery.listening, color: "var(--accent-strong)" },
  ];
  const trackDenominator = Math.max(
    1,
    stats.lexTotals.tier1,
    ...trackRows.map((t) => t.count)
  );

  const kpis = [
    {
      label: "Streak",
      val: `${stats.streak}d`,
      sub: stats.streakMeta?.missedYesterdayRepaired
        ? "rest day covered"
        : stats.streakMeta && stats.streakMeta.gracePasses > 0
          ? `${stats.streakMeta.gracePasses} rest ${stats.streakMeta.gracePasses === 1 ? "pass" : "passes"}`
          : "active days",
      valClass: "text-[var(--text)]",
    },
    {
      label: "Accuracy",
      val: `${stats.retentionPct}%`,
      sub: `${totalReviews.toLocaleString()} reviews`,
      valClass: "text-[var(--text)]",
    },
    {
      label: "Mastered",
      val: `${tier1Mastered}`,
      sub: `of ${stats.lexTotals.tier1} core words`,
      valClass: "text-[var(--correct-strong)]",
    },
    {
      label: "Avg Memory",
      val: `${stats.cards.avgStability.toFixed(1)}d`,
      sub: "average recall",
      valClass: "text-[var(--text)]",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[58rem] flex-col gap-7 pb-10 animate-fade-up sm:gap-9">
      {/* 1. Hero Readiness */}
      <section className="hero-surface hero-lattice overflow-hidden p-5 sm:p-7">
        <div className="relative z-10 grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] md:gap-8">
          <ReadinessRadar axes={axes} trackName={activeMeta.name} />

          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-strong)]">
                  Progress Journal
                </span>
                <h2 className="font-display-serif m-0 mt-1 text-[1.7rem] font-medium leading-[1.12] text-[var(--text)] sm:text-[1.95rem]">
                  {activeMeta.name}
                </h2>
                <p className="m-0 mt-1.5 text-[0.84rem] leading-relaxed text-[var(--muted)]">
                  Weighted across active words, grammar, and calls.
                </p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display-serif text-[2.4rem] font-medium leading-none text-[var(--text)] tabular-nums sm:text-[2.75rem]">
                  {overallReadiness}%
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
                  Skill Score
                </div>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {trackRows.map((t) => {
                const barPct = t.count > 0 ? Math.max(2, Math.min(100, (t.count * 100) / trackDenominator)) : 0;
                return (
                  <div key={t.label} className="flex flex-col gap-1.5 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2.5 text-[0.86rem] text-[var(--text-soft)]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ background: t.color }}
                        />
                        <span className="truncate">{t.label}</span>
                      </span>
                      <span className="shrink-0 text-[0.84rem] font-medium text-[var(--text)] tabular-nums">
                        {t.count.toLocaleString()}{" "}
                        <span className="text-[11.5px] font-normal text-[var(--muted)]">
                          {t.count === 1 ? "word" : "words"}
                        </span>
                      </span>
                    </div>
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.065)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${barPct}%`,
                          background: t.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.78rem] text-[var(--muted)]">
              {hasHarakatFading && passageStats.totalPassages > 0 && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--correct)]" />
                  {passageStats.completedPlain}/{passageStats.totalPassages} plain passages
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Mic className="h-3.5 w-3.5 text-[var(--voice)]" />
                {voiceStats.count} live call{voiceStats.count === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Typographic Display KPI Row (open on canvas) */}
      <section
        aria-label="Key progress metrics"
        className="grid grid-cols-2 border-y border-[var(--border)] sm:grid-cols-4"
      >
        {kpis.map((k, idx) => (
          <div
            key={k.label}
            className={`flex flex-col gap-1 px-4 py-5 sm:px-5 ${
              idx % 2 === 0 ? "border-r border-[var(--border)]" : ""
            } ${
              idx >= 2 ? "border-t border-[var(--border)] sm:border-t-0" : ""
            } ${
              idx < 3 ? "sm:border-r sm:border-[var(--border)]" : "sm:border-r-0"
            }`}
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              {k.label}
            </span>
            <strong
              className={`font-display-serif text-[2rem] font-medium leading-[1.08] tabular-nums sm:text-[2.25rem] ${k.valClass}`}
            >
              {k.val}
            </strong>
            <span className="text-[12px] text-[var(--muted)] tabular-nums">{k.sub}</span>
          </div>
        ))}
      </section>

      {/* 3. Focus Next */}
      {focusRecommendations.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <h3 className="font-display-serif m-0 text-[1.35rem] font-medium text-[var(--text)]">
                Focus Next
              </h3>
            </div>
            <span className="text-[12px] text-[var(--muted)]">
              Based on your recent sessions
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {focusRecommendations.map((rec) => {
              const canTriggerMistakes = rec.target === "mistakes" && hasWeakSpots;
              return (
                <div
                  key={rec.id}
                  className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4"
                >
                  <div className="min-w-0">
                    <div className="text-[0.94rem] font-medium leading-snug text-[var(--text)]">
                      {rec.title}
                    </div>
                    <p className="m-0 mt-1.5 text-[0.8rem] leading-relaxed text-[var(--muted)]">
                      {rec.detail}
                    </p>
                  </div>

                  {canTriggerMistakes ? (
                    <button
                      type="button"
                      onClick={onStartMistakes}
                      className="inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-[0.78rem] font-medium text-[var(--accent-strong)] transition-colors hover:bg-white/[0.08]"
                    >
                      <span>{rec.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ) : (
                    <span className="text-[12px] font-medium text-[var(--text-soft)]">
                      {rec.actionLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Daily Practice Time (14 days) */}
      <DailyPracticeTimeChart
        days={timePerDay.series}
        total7={timePerDay.total7}
        total14={timePerDay.total14}
        avgPerDay={timePerDay.avgPerDay}
      />

      {/* 5. Skills Breakdown + Time by Language */}
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        <section className="surface-card flex min-w-0 flex-col p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display-serif m-0 text-[1.3rem] font-medium text-[var(--text)]">
                Skills Breakdown
              </h3>
              <p className="m-0 mt-0.5 text-[0.82rem] text-[var(--muted)]">
                Accuracy and average recall speed
              </p>
            </div>
          </div>

          {visibleSkills.every((s) => s.total === 0) ? (
            <p className="m-0 py-6 text-[0.84rem] text-[var(--muted)]">
              Complete a few review cards to break down your accuracy and speed by skill.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibleSkills.map((s) => {
                const meta = skillMeta[s.skill];
                const barWidth = s.total > 0 ? Math.max(4, clampPct(s.accuracyPct)) : 0;
                return (
                  <div
                    key={s.skill}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 text-[0.88rem] font-medium text-[var(--text)]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ background: meta.color }}
                        />
                        <span className="truncate">{meta.label}</span>
                      </span>
                      <span className="shrink-0 text-[0.9rem] font-semibold text-[var(--text)] tabular-nums">
                        {s.total > 0 ? `${clampPct(s.accuracyPct)}%` : "—"}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.08)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${barWidth}%`,
                          background: meta.color,
                        }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11.5px] text-[var(--muted)] tabular-nums">
                      <span>
                        {s.correct.toLocaleString()}/{s.total.toLocaleString()} correct
                      </span>
                      <span>
                        {s.total > 0 ? `${formatResponseSpeed(s.avgResponseMs)} avg` : "No reviews yet"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="surface-card flex min-w-0 flex-col p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display-serif m-0 text-[1.3rem] font-medium text-[var(--text)]">
                Time by Language
              </h3>
              <p className="m-0 mt-0.5 text-[0.82rem] text-[var(--muted)]">
                Study and voice minutes across all tracks
              </p>
            </div>
            {totalCrossLangMinutes > 0 && (
              <span className="shrink-0 text-[12px] font-medium text-[var(--text-soft)] tabular-nums">
                {formatMinutesCompact(totalCrossLangMinutes)}
              </span>
            )}
          </div>

          {timeByLanguage.length === 0 ? (
            <p className="m-0 py-6 text-[0.84rem] text-[var(--muted)]">
              Time spent studying and speaking will appear here across every language you practice.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {timeByLanguage.map((row) => {
                const trackMeta = getTrackMeta(row.dialectId);
                const isActive = row.dialectId === dialectId;
                const barWidth =
                  row.totalMinutes > 0
                    ? Math.max(4, Math.round((row.totalMinutes / maxLanguageMinutes) * 100))
                    : 0;
                return (
                  <div
                    key={row.dialectId}
                    className={`rounded-xl border px-3.5 py-3 ${
                      isActive
                        ? "border-[var(--accent)]/35 bg-white/[0.045]"
                        : "border-white/[0.07] bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-baseline gap-2">
                        <span className="truncate text-[0.88rem] font-medium text-[var(--text)]">
                          {trackMeta.name}
                        </span>
                        {isActive && (
                          <span className="shrink-0 text-[11px] font-medium text-[var(--accent-strong)]">
                            Active
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-[0.9rem] font-semibold text-[var(--text)] tabular-nums">
                        {formatMinutesCompact(row.totalMinutes)}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.08)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${barWidth}%`,
                          background: isActive
                            ? "var(--accent)"
                            : "rgba(244,242,236,0.34)",
                        }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11.5px] text-[var(--muted)] tabular-nums">
                      <span>
                        {formatMinutesCompact(row.studyMinutes)} study
                        {row.voiceMinutes > 0
                          ? ` · ${formatMinutesCompact(row.voiceMinutes)} voice`
                          : ""}
                      </span>
                      {row.lastActiveDate && (
                        <span>{formatForecastShortDate(row.lastActiveDate)}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 6. Language Progress */}
      {(() => {
        const visibleUnitBands = unitBands.filter((b) => b.totalUnits > 0 && b.totalTier1 > 0);
        const hasA1Band = visibleUnitBands.some((b) => b.band === "A1");
        const hasA2Band = visibleUnitBands.some((b) => b.band === "A2");
        return (
      <section className="surface-card p-5 sm:p-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-4">
          <div>
            <h3 className="font-display-serif m-0 text-[1.35rem] font-medium text-[var(--text)]">
              Your {activeMeta.name} Progress
            </h3>
            <p className="m-0 mt-1 text-[0.82rem] text-[var(--muted)]">
              Core words mastered across recall tracks (reading, writing &amp; speaking).
            </p>
          </div>
          <span className="text-[0.82rem] font-medium text-[var(--correct-strong)] tabular-nums">
            {tier1Mastered}/{stats.lexTotals.tier1} core ({tier1Pct}%)
          </span>
        </div>

        <div className={`grid grid-cols-1 gap-8 ${hasHarakatFading ? "md:grid-cols-2 md:gap-9" : ""}`}>
          {/* Left: Level band bars + honest ETA */}
          <div className="flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              {visibleUnitBands.length === 0 ? (
                <p className="m-0 text-[0.84rem] text-[var(--muted)]">
                  No level bands available for {activeMeta.name} yet.
                </p>
              ) : (
                visibleUnitBands.map((b) => (
                  <div key={b.band} className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-3 text-[0.84rem]">
                      <span className="flex items-baseline gap-2.5">
                        <span className="font-semibold text-[var(--text)]">{b.band}</span>
                        <span className="text-[12px] text-[var(--muted)]">
                          {b.totalUnits} unit{b.totalUnits === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="text-[12px] text-[var(--text-soft)] tabular-nums">
                        {b.mastered}/{b.totalTier1}{" "}
                        <span className="font-medium text-[var(--correct-strong)]">
                          {b.pct}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.075)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${b.pct}%`,
                          background: b.pct >= 100 ? "var(--correct)" : "var(--accent)",
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {cefrForecast && (hasA1Band || hasA2Band) && (
              <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] pt-2">
                {hasA1Band && (
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[0.84rem] font-medium text-[var(--text-soft)]">
                      A1 pace{" "}
                      <span className="text-[12px] font-normal text-[var(--muted)]">
                        · {cefrForecast.remainingA1} words left
                      </span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--muted)]">
                      {formatEtaSummary(
                        cefrForecast.etaDaysA1,
                        `${cefrForecast.masteredPerDay.toFixed(1)} words/day · ${cefrForecast.activeDaysLast14}/14 active days`
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-[0.95rem] font-semibold text-[var(--correct-strong)] tabular-nums">
                    {cefrForecast.etaDaysA1 === 0
                      ? "Done"
                      : cefrForecast.etaDaysA1 != null
                        ? `~${cefrForecast.etaDaysA1}d`
                        : "—"}
                  </span>
                </div>
                )}

                {hasA2Band && (
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[0.84rem] font-medium text-[var(--text-soft)]">
                      A2 pace{" "}
                      <span className="text-[12px] font-normal text-[var(--muted)]">
                        · {cefrForecast.remainingA2} words left
                      </span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--muted)]">
                      {formatEtaSummary(
                        cefrForecast.etaDaysA2,
                        `${cefrForecast.avgCardsPerActiveDay.toFixed(1)} cards per active day`
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-[0.95rem] font-semibold text-[var(--accent-strong)] tabular-nums">
                    {cefrForecast.etaDaysA2 === 0
                      ? "Done"
                      : cefrForecast.etaDaysA2 != null
                        ? `~${cefrForecast.etaDaysA2}d`
                        : "—"}
                  </span>
                </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Harakat Fade bar + 8-week Plain-Script sparkline (Arabic only) */}
          {hasHarakatFading && (
          <div className="flex flex-col gap-6 md:border-l md:border-[var(--border)] md:pl-8">
            <div className="flex flex-col gap-3">
              <div>
                <h4 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">
                  Vowel Fade
                </h4>
                <p className="m-0 mt-0.5 text-[12px] text-[var(--muted)]">
                  Short vowels drop away automatically as words grow familiar.
                </p>
              </div>

              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.075)]">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${(stats.cards.plainStage / totalFade) * 100}%`,
                    background: "var(--correct)",
                  }}
                  title={`Plain unvoweled: ${stats.cards.plainStage}`}
                />
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${(stats.cards.partialStage / totalFade) * 100}%`,
                    background: "rgba(var(--accent-rgb), 0.7)",
                  }}
                  title={`Partial vowels: ${stats.cards.partialStage}`}
                />
                <div
                  className="h-full bg-[rgba(244,242,236,0.24)] transition-all"
                  style={{ width: `${(stats.cards.fullStage / totalFade) * 100}%` }}
                  title={`Full vowels: ${stats.cards.fullStage}`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-0.5 sm:gap-3">
                {[
                  { label: "Plain", count: stats.cards.plainStage, color: "var(--correct)" },
                  { label: "Partial", count: stats.cards.partialStage, color: "var(--accent)" },
                  { label: "Full", count: stats.cards.fullStage, color: "rgba(244,242,236,0.34)" },
                ].map((stage) => {
                  const totalFadeCards =
                    stats.cards.plainStage + stats.cards.partialStage + stats.cards.fullStage;
                  const sharePct =
                    totalFadeCards > 0 ? Math.round((stage.count * 100) / totalFade) : 0;
                  return (
                    <div key={stage.label} className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ background: stage.color }}
                        />
                        <span className="truncate">{stage.label}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                        <span className="text-[1.1rem] font-medium leading-none text-[var(--text)] sm:text-[1.15rem]">
                          {stage.count.toLocaleString()}
                        </span>
                        <span className="text-[11px] text-[var(--muted)]">{sharePct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-5">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <div>
                  <h4 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">
                    Plain-Script Reading
                  </h4>
                  <p className="m-0 mt-0.5 text-[12px] text-[var(--muted)]">
                    Unvoweled share over the last 8 weeks
                  </p>
                </div>
                {latestPlainPct != null && (
                  <span className="shrink-0 text-[0.84rem] font-semibold text-[var(--correct-strong)] tabular-nums">
                    {latestPlainPct}% plain
                  </span>
                )}
              </div>
              <PlainScriptSparkline points={plainTrend} />
            </div>
          </div>
          )}
        </div>
      </section>
        );
      })()}

      {/* Optional EIT Checkpoint Trend */}
      {stats.eitTrend && stats.eitTrend.length > 0 && (() => {
        const trend = stats.eitTrend;
        const latestScored = [...trend].reverse().find((pt) => pt.scoredCount > 0) ?? null;
        return (
          <SurfaceCard className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <Eyebrow tone="accent">Elicited imitation</Eyebrow>
                <h3 className="font-display-serif m-0 mt-1 text-[1.3rem] font-medium text-[var(--text)]">
                  Speaking Checkpoints
                </h3>
                <p className="m-0 mt-0.5 text-[0.82rem] text-[var(--muted)]">
                  Optional 6-item recall checks every 4 units. Self-checked unless AI review was opted into.
                </p>
              </div>
              <div className="text-right">
                <MetricValue
                  size="lg"
                  tone={latestScored && latestScored.scorePct >= 80 ? "correct" : "default"}
                >
                  {latestScored ? `${latestScored.scorePct}%` : "—"}
                </MetricValue>
                <div className="mt-0.5 text-[11.5px] tabular-nums text-[var(--muted)]">
                  {latestScored ? "Latest · " : ""}
                  {trend.length} {trend.length === 1 ? "check" : "checks"}
                </div>
              </div>
            </div>

            <GroupedList>
              {[...trend].reverse().slice(0, 6).map((pt) => {
                const label = pt.milestoneNumber
                  ? `Checkpoint ${String(pt.milestoneNumber).padStart(2, "0")}${pt.cefrBand ? ` · ${pt.cefrBand}` : ""}`
                  : "EIT Checkpoint";
                const reviewNote =
                  pt.aiReviewedCount > 0
                    ? `${pt.aiReviewedCount} AI reviewed`
                    : "Self-checked";
                const isSkippedOnly = pt.scoredCount === 0;
                return (
                  <ListRow
                    key={pt.sessionId}
                    title={label}
                    subtitle={
                      isSkippedOnly
                        ? "All items skipped · no score recorded"
                        : `${pt.cleanCount} clean · ${pt.partialCount} partial · ${pt.missedCount} missed · ${reviewNote}`
                    }
                    trailing={
                      isSkippedOnly ? (
                        <Badge tone="neutral" size="sm">
                          Skipped
                        </Badge>
                      ) : (
                        <Badge
                          tone={pt.scorePct >= 80 ? "correct" : pt.scorePct >= 50 ? "warn" : "neutral"}
                          size="sm"
                        >
                          <span className="tabular-nums">{pt.scorePct}%</span>
                        </Badge>
                      )
                    }
                  />
                );
              })}
            </GroupedList>
          </SurfaceCard>
        );
      })()}

      {/* 4. Patterns & Recent Activity */}
      <section className="surface-card divide-y divide-[var(--border)] overflow-hidden">
        <div className="px-5 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display-serif m-0 text-[1.35rem] font-medium text-[var(--text)]">
                Patterns &amp; Live Calls
              </h3>
              <p className="m-0 mt-1 text-[0.82rem] text-[var(--muted)]">
                Three clean checks clear a grammar or sound pattern.
              </p>
            </div>
            {hasWeakSpots && (
              <button
                type="button"
                onClick={onStartMistakes}
                className="button button--accent min-h-[44px] px-4 text-[0.82rem]"
              >
                Practice weak spots
              </button>
            )}
          </div>

          {ruleMatrix.length === 0 ? (
            <p className="m-0 py-4 text-[0.84rem] text-[var(--muted)]">
              {hasHarakatFading
                ? "No patterns logged yet — negation, formal slips, gender agreement, and throat sounds are tracked as you practice."
                : `No patterns logged yet — grammar, word order, and spoken phrasing in ${activeMeta.shortName} are tracked as you practice.`}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-x-8 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-y-0">
              {ruleMatrix.map((rule) => {
                const isCured = rule.status === "cured";
                const isShaky = rule.status === "shaky";
                const statusColor = isCured
                  ? "text-[var(--correct-strong)]"
                  : isShaky
                    ? "text-[var(--note)]"
                    : "text-[var(--error-strong)]";
                const dotColor = isCured
                  ? "var(--correct)"
                  : isShaky
                    ? "var(--note)"
                    : "var(--error)";
                const noteText =
                  rule.sampleExplanation?.trim() || friendlyErrorTip(rule.errorTag, dialectId);

                return (
                  <div
                    key={rule.errorTag}
                    className="flex flex-col gap-1.5 py-3.5 sm:border-t sm:border-[var(--border)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className={`inline-flex items-center gap-1.5 text-[0.88rem] font-medium ${statusColor}`}>
                          {isCured ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">
                            <BidiText text={friendlyErrorTag(rule.errorTag, dialectId)} dir={activePack.dir} />
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)] tabular-nums">
                          {rule.totalMisses} {rule.totalMisses === 1 ? "miss" : "misses"} ·{" "}
                          {rule.statusLabel ?? (isCured ? "Cleared" : isShaky ? "Recovering" : "Needs practice")}
                        </div>
                      </div>

                      <div
                        className="mt-1 flex shrink-0 items-center gap-1"
                        title={`Recovery streak: ${Math.min(3, rule.recoveryStreak)} of 3`}
                      >
                        {[0, 1, 2].map((step) => (
                          <span
                            key={step}
                            className="h-1.5 w-3 rounded-full"
                            style={{
                              background:
                                step < Math.min(3, rule.recoveryStreak) || isCured
                                  ? dotColor
                                  : "rgba(244,242,236,0.12)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="m-0 line-clamp-2 text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                      <BidiText text={noteText} dir={activePack.dir} />
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Boss Calls — Aggregate Summary */}
        <div className="px-5 py-5 sm:px-6">
          <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h4 className="m-0 text-[1rem] font-semibold text-[var(--text)]">
                Live Boss Calls
              </h4>
              <p className="m-0 mt-0.5 text-[12px] text-[var(--muted)]">
                Aggregate averages scored on Fluency, {purityLabel}, and Vocabulary Reuse.
              </p>
            </div>
            {voiceStats.count > 0 && (
              <span className="text-[12px] font-medium text-[var(--text-soft)] tabular-nums">
                {voiceStats.count} {voiceStats.count === 1 ? "call" : "calls"} ·{" "}
                {formatMinutesCompact(voiceStats.totalMinutes ?? 0)}
              </span>
            )}
          </div>

          {voiceStats.count === 0 ? (
            <p className="m-0 py-3 text-[0.84rem] leading-relaxed text-[var(--muted)]">
              No live calls recorded yet. Start a voice session in Talk to unlock Fluency, {shortPurityLabel} &amp; Reuse scorecards.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Avg Fluency", val: voiceStats.avgFluencyScore, color: "var(--voice)" },
                { label: `Avg ${shortPurityLabel}`, val: voiceStats.avgPurityScore, color: "var(--accent)" },
                { label: "Avg Vocab Reuse", val: voiceStats.avgVocabReuseScore, color: "var(--correct)" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] text-[var(--muted)]">{metric.label}</span>
                    <span className="text-[1.05rem] font-semibold text-[var(--text)] tabular-nums">
                      {metric.val != null ? Math.round(metric.val) : "—"}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[rgba(244,242,236,0.08)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${metric.val != null ? clampPct(metric.val) : 0}%`,
                        background: metric.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 12-Week Heatmap + Upcoming Reviews */}
        <div className="grid grid-cols-1 gap-8 px-5 py-5 md:grid-cols-2 md:gap-9 sm:px-6">
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h4 className="m-0 text-[1rem] font-semibold text-[var(--text)]">
                12-Week Consistency
              </h4>
              <span className="text-[12px] text-[var(--muted)] tabular-nums">
                {stats.streak}d streak
              </span>
            </div>
            <div className="overflow-x-auto">
              <div className="flex items-stretch gap-1.5">
                <div
                  aria-hidden="true"
                  className="grid shrink-0 grid-rows-7 gap-1 pr-0.5 text-[9.5px] font-medium leading-none text-[var(--faint)] sm:gap-[5px]"
                >
                  {["M", "", "W", "", "F", "", ""].map((label, i) => (
                    <span key={i} className="flex items-center justify-end">
                      {label}
                    </span>
                  ))}
                </div>
                <div
                  className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-1 sm:gap-[5px]"
                  style={{
                    gridTemplateColumns: `repeat(${heatWeekCount}, minmax(0, 1fr))`,
                  }}
                >
                  {paddedHeatCells.map((d, idx) => {
                    if (!d) {
                      return <div key={`pad-${idx}`} aria-hidden="true" className="aspect-square" />;
                    }
                    const level =
                      d.count === 0
                        ? "bg-white/[0.035] ring-1 ring-inset ring-white/[0.03]"
                        : d.count < 10
                          ? "bg-[var(--accent)]/30"
                          : d.count < 30
                            ? "bg-[var(--accent)]/60"
                            : "bg-[var(--accent)]";
                    return (
                      <div
                        key={d.date}
                        title={`${d.date}: ${d.count} cards${d.isToday ? " (Today)" : ""}`}
                        className={`aspect-square rounded-[3px] transition-colors sm:rounded-[4px] ${level} ${
                          d.isToday ? "ring-1 ring-[var(--accent-strong)]/50" : ""
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <UpcomingReviewsChart
            days={forecastDays}
            overdueCount={overdueCount}
            totalDue14={totalDue14}
            maxForecast={maxForecast}
          />
        </div>
      </section>
    </div>
  );
}
