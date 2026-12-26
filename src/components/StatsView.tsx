"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cpu,
  Flame,
  Loader2,
  Mic,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { DialectId } from "@/db/schema";

interface StatsPayload {
  dialectId: DialectId;
  streak: number;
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
    cured: boolean;
    status: "cured" | "shaky" | "active";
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
  aiQuota?: {
    date?: string;
    cacheHitRatePct?: number;
    limits: {
      flashCalls: number;
      flashTokens?: number;
      decisionCalls: number;
      ttsLiteCalls?: number;
      ttsFlashCalls?: number;
      liveSessions: number | null;
      liveGuardEnabled?: boolean;
      ttsCalls?: number;
      totalTokens: number;
    };
    usage: {
      flashCalls: number;
      flashTokens?: number;
      decisionCalls: number;
      liveSessions: number;
      flashCached: number;
      decisionCached: number;
      ttsLiteCalls?: number;
      ttsLiteCached?: number;
      ttsFlashCalls?: number;
      ttsFlashCached?: number;
      ttsCalls?: number;
      ttsCached?: number;
      ttsFlashFallbacks?: number;
      cachedHits?: number;
      totalTokens: number;
    };
    configured?: boolean;
  };
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${String(rem).padStart(2, "0")}s` : `${rem}s`;
}

function formatEta(days: number | null | undefined): string {
  if (days === 0) return "Complete";
  if (days == null) return "Study a few sessions to calibrate ETA";
  return `~${days}d`;
}

function ReadinessRadar({
  axes,
}: {
  axes: { listening: number; reading: number; recall: number; grammar: number; speaking: number };
}) {
  const cx = 180;
  const cy = 166;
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
    { key: "listening", label: "Listening", value: axes.listening, color: "var(--voice)", angleDeg: -90, anchor: "middle", dy: -6 },
    { key: "reading", label: "Reading", value: axes.reading, color: "var(--correct)", angleDeg: -18, anchor: "start", dy: 0 },
    { key: "recall", label: "Recall", value: axes.recall, color: "var(--accent)", angleDeg: 54, anchor: "start", dy: 6 },
    { key: "grammar", label: "Grammar", value: axes.grammar, color: "var(--note)", angleDeg: 126, anchor: "end", dy: 6 },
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
    const r = maxR * Math.max(0.04, clampPct(item.value) / 100);
    return { ...item, ...pointAt(item.angleDeg, r) };
  });

  const dataPolygon = dataCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="mx-auto w-full max-w-[23rem]">
      <svg
        viewBox="0 0 360 320"
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="5-axis dialect readiness radar chart"
      >
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <polygon
            key={fraction}
            points={ringPoints(fraction)}
            fill={fraction === 1 ? "rgba(255,255,255,0.02)" : "none"}
            stroke="rgba(255,255,255,0.085)"
            strokeWidth={fraction === 1 ? 1.2 : 0.85}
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
              stroke="rgba(255,255,255,0.075)"
              strokeWidth={1}
            />
          );
        })}

        <polygon
          points={dataPolygon}
          fill="rgba(var(--accent-rgb), 0.18)"
          stroke="var(--accent)"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {dataCoords.map((p) => (
          <g key={p.key}>
            <circle cx={p.x} cy={p.y} r={5.5} fill="var(--bg-elevated)" stroke={p.color} strokeWidth={2.2} />
            <circle cx={p.x} cy={p.y} r={2} fill={p.color} />
          </g>
        ))}

        {items.map((item) => {
          const lp = pointAt(item.angleDeg, labelR);
          const lx =
            item.anchor === "start" ? lp.x + 2 : item.anchor === "end" ? lp.x - 2 : lp.x;
          const ly = lp.y + item.dy;
          return (
            <g key={`label-${item.key}`}>
              <text
                x={lx}
                y={ly - 7}
                textAnchor={item.anchor}
                fill="var(--text-soft)"
                fontSize="11.5"
                fontWeight="600"
              >
                {item.label}
              </text>
              <text
                x={lx}
                y={ly + 9}
                textAnchor={item.anchor}
                fill={item.color}
                fontSize="11.5"
                fontFamily="var(--font-mono)"
                fontWeight="500"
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
      <div className="flex min-h-[8.5rem] items-center justify-center rounded-[var(--radius-sm)] border border-white/[0.06] bg-white/[0.02] px-4 text-center text-[0.78rem] text-[var(--muted)]">
        Complete a few plain-reading reviews to plot your 8-week trend.
      </div>
    );
  }

  const w = 320;
  const h = 122;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 26;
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
      aria-label="8-week plain script review percentage sparkline"
    >
      <defs>
        <linearGradient id="plainTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--correct)" stopOpacity="0.32" />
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
              stroke="rgba(255,255,255,0.07)"
              strokeDasharray={tick === 50 ? "3 3" : undefined}
              strokeWidth={1}
            />
            <text
              x={padL - 5}
              y={y + 3}
              textAnchor="end"
              fill="var(--faint)"
              fontSize="8.5"
              fontFamily="var(--font-mono)"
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
            r={c.totalReviews > 0 ? 3.2 : 2}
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
              fontSize="8.5"
              fontFamily="var(--font-mono)"
            >
              {c.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function StatsView({
  dialectId,
  onStartMistakes,
}: {
  dialectId: DialectId;
  onStartMistakes: () => void;
}) {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/stats?dialect=${dialectId}`, { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          throw new Error(data?.error ?? "Failed to load stats.");
        }
        return data as StatsPayload;
      })
      .then((d) => setStats(d))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load stats.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [dialectId]);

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
          {error ?? "Could not load progress stats."}
        </p>
      </div>
    );
  }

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
  const fullFourMastered = stats.cards.fullFourMastered ?? 0;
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
    avgFluencyScore: null,
    avgPurityScore: null,
    avgVocabReuseScore: null,
    recent: [],
  };
  const passageStats = stats.passageStats ?? {
    completedPlain: 0,
    totalReads: 0,
    totalPassages: 0,
  };

  // Build full 14-day calendar for review load bars (rolling overdue cards into today)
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

  // 84-day consistency heatmap
  const heatMapLookup = new Map(stats.heatmap.map((h) => [h.date, h.cards]));
  const heatDays = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(Date.now() - (83 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { date: d, count: heatMapLookup.get(d) ?? 0 };
  });

  // Latest plain percentage for sparkline badge
  const activeTrendWeeks = plainTrend.filter((w) => w.totalReviews > 0);
  const latestPlainPct =
    activeTrendWeeks.length > 0 ? activeTrendWeeks[activeTrendWeeks.length - 1]!.plainPct : null;

  // AI headroom metrics
  const ai = stats.aiQuota;
  const flashCallsLimit = ai?.limits.flashCalls ?? 250;
  const flashTokensLimit = ai?.limits.flashTokens ?? ai?.limits.totalTokens ?? 250000;
  const decisionLimit = ai?.limits.decisionCalls ?? 500;
  const ttsLiteLimit = ai?.limits.ttsLiteCalls ?? ai?.limits.ttsCalls ?? 400;
  const ttsFlashLimit = ai?.limits.ttsFlashCalls ?? 60;
  const flashCallsUsed = ai?.usage.flashCalls ?? 0;
  const flashTokensUsed = ai?.usage.flashTokens ?? ai?.usage.totalTokens ?? 0;
  const decisionUsed = ai?.usage.decisionCalls ?? 0;
  const ttsLiteUsed = ai?.usage.ttsLiteCalls ?? ai?.usage.ttsCalls ?? 0;
  const ttsFlashUsed = ai?.usage.ttsFlashCalls ?? ai?.usage.ttsFlashFallbacks ?? 0;
  const liveSessionsUsed = ai?.usage.liveSessions ?? 0;
  const cacheHitRatePct = ai?.cacheHitRatePct ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-[58rem] flex-col gap-4 pb-8 animate-fade-up sm:gap-5">
      {/* Hero 5-Axis Dialect Readiness Radar */}
      <section className="hero-surface p-4 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <ReadinessRadar axes={axes} />

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-strong)]">
                  CEFR Progress Cockpit
                </span>
                <h2 className="m-0 mt-1 text-[1.25rem] font-semibold tracking-tight text-[var(--text)]">
                  {dialectId === "algerian" ? "Algerian Darja" : "Shami Arabic"} Readiness
                </h2>
                <p className="m-0 mt-1 text-[0.8rem] text-[var(--muted)]">
                  Unified multi-track truth across FSRS memory, plain reading, grammar &amp; live calls.
                </p>
              </div>
              <div className="flex flex-col items-end rounded-[var(--radius-sm)] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-2">
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                  Index
                </span>
                <strong className="font-mono text-[1.35rem] leading-none text-[var(--text)] tabular-nums">
                  {overallReadiness}%
                </strong>
              </div>
            </div>

            {/* Solid per-track counts */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Recognition", count: trackMastery.recognition, color: "var(--accent)" },
                { label: "Production", count: trackMastery.production, color: "var(--note)" },
                { label: "Plain Read", count: trackMastery.reading_plain, color: "var(--correct)" },
                { label: "Listening", count: trackMastery.listening, color: "var(--voice)" },
              ].map((t) => (
                <div
                  key={t.label}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-white/[0.06] bg-white/[0.025] px-3 py-2"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-[0.74rem] text-[var(--text-soft)]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: t.color }}
                    />
                    <span className="truncate">{t.label}</span>
                  </span>
                  <span className="font-mono text-[0.82rem] font-medium text-[var(--text)] tabular-nums">
                    {t.count}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[0.74rem] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--correct-strong)] tabular-nums">
                <BookOpen className="h-3.5 w-3.5" />
                {passageStats.completedPlain}/{passageStats.totalPassages} plain passages
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--voice)] tabular-nums">
                <Mic className="h-3.5 w-3.5" />
                {voiceStats.count} live call{voiceStats.count === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Top 4 Honest KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Streak",
            val: `${stats.streak}d`,
            sub: "active days",
            icon: Flame,
            valClass: "text-[var(--text)]",
            iconClass: "text-[var(--note)]",
          },
          {
            label: "Retention",
            val: `${stats.retentionPct}%`,
            sub: `${totalReviews} reviews`,
            icon: TrendingUp,
            valClass: "text-[var(--text)]",
            iconClass: "text-[var(--accent-strong)]",
          },
          {
            label: "True Mastered",
            val: `${stats.cards.mastered}`,
            sub: `3-track · ${fullFourMastered} full 4-track`,
            icon: ShieldCheck,
            valClass: "text-[var(--correct-strong)]",
            iconClass: "text-[var(--correct)]",
          },
          {
            label: "Avg Stability",
            val: `${stats.cards.avgStability.toFixed(1)}d`,
            sub: `${stats.lexTotals.total.toLocaleString()} total pool`,
            icon: Sparkles,
            valClass: "text-[var(--text)]",
            iconClass: "text-[var(--voice)]",
          },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="surface-card flex flex-col gap-1.5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                  {k.label}
                </span>
                <Icon className={`h-3.5 w-3.5 shrink-0 ${k.iconClass}`} />
              </div>
              <strong className={`font-mono text-[1.55rem] font-medium leading-tight tabular-nums ${k.valClass}`}>
                {k.val}
              </strong>
              <span className="font-mono text-[10.5px] leading-snug text-[var(--muted)] tabular-nums">
                {k.sub}
              </span>
            </div>
          );
        })}
      </section>

      {/* A0 / A1 / A2 Band Readiness & Honest Forecast */}
      <section className="surface-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="m-0 text-[0.98rem] font-semibold text-[var(--text)]">
              CEFR Band Readiness &amp; Honest Forecast
            </h3>
            <p className="m-0 mt-0.5 text-[0.76rem] text-[var(--muted)]">
              Counts only core 3-track mastered Tier-1 lexemes (stability ≥ 5d, reps ≥ 2).
            </p>
          </div>
          <span className="font-mono text-[11px] text-[var(--correct-strong)] tabular-nums">
            {tier1Mastered}/{stats.lexTotals.tier1} Tier-1 ({tier1Pct}%)
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {unitBands.length === 0 ? (
            <p className="m-0 text-[0.8rem] text-[var(--muted)]">
              No unit bands found for this dialect yet.
            </p>
          ) : (
            unitBands.map((b) => (
              <div key={b.band} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[0.78rem]">
                  <span className="flex items-center gap-2 font-medium text-[var(--text-soft)]">
                    <span className="inline-flex min-w-[2.4rem] justify-center rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text)]">
                      {b.band}
                    </span>
                    <span className="text-[var(--muted)]">{b.totalUnits} units</span>
                  </span>
                  <span className="font-mono text-[11.5px] text-[var(--text-soft)] tabular-nums">
                    {b.mastered}/{b.totalTier1}{" "}
                    <span className="text-[var(--correct-strong)]">({b.pct}%)</span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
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

        {cefrForecast && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
            <div className="rounded-[var(--radius-sm)] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  A1 ETA ({cefrForecast.remainingA1} left)
                </span>
                <span className="font-mono text-[12px] font-medium text-[var(--correct-strong)] tabular-nums">
                  {cefrForecast.etaDaysA1 === 0 ? "Complete" : cefrForecast.etaDaysA1 != null ? `~${cefrForecast.etaDaysA1}d` : "Calibrating"}
                </span>
              </div>
              <p className="m-0 mt-1 text-[0.73rem] text-[var(--muted)]">
                {cefrForecast.etaDaysA1 == null
                  ? formatEta(null)
                  : `${cefrForecast.masteredPerDay.toFixed(2)} mastered/day · ${cefrForecast.activeDaysLast14}/14 active days`}
              </p>
            </div>

            <div className="rounded-[var(--radius-sm)] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  A2 ETA ({cefrForecast.remainingA2} left)
                </span>
                <span className="font-mono text-[12px] font-medium text-[var(--accent-strong)] tabular-nums">
                  {cefrForecast.etaDaysA2 === 0 ? "Complete" : cefrForecast.etaDaysA2 != null ? `~${cefrForecast.etaDaysA2}d` : "Calibrating"}
                </span>
              </div>
              <p className="m-0 mt-1 text-[0.73rem] text-[var(--muted)]">
                {cefrForecast.etaDaysA2 == null
                  ? formatEta(null)
                  : `${cefrForecast.avgCardsPerActiveDay.toFixed(1)} cards/active day pace`}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Harakat Fade Pipeline + Plain-Script Trend Sparkline */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="surface-card flex flex-col justify-between gap-4 p-4 sm:p-5">
          <div>
            <h3 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">
              Adaptive Harakat Fade Pipeline
            </h3>
            <p className="m-0 mt-1 text-[0.76rem] text-[var(--muted)]">
              Vowels fade out automatically as FSRS card stability grows.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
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
                  background: "rgba(var(--accent-rgb), 0.65)",
                }}
                title={`Partial harakat: ${stats.cards.partialStage}`}
              />
              <div
                className="h-full bg-white/20 transition-all"
                style={{ width: `${(stats.cards.fullStage / totalFade) * 100}%` }}
                title={`Full harakat: ${stats.cards.fullStage}`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
              <div className="rounded-[var(--radius-sm)] border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-2">
                <div className="text-[10px] text-[var(--correct-strong)]">Plain</div>
                <div className="mt-0.5 text-[0.95rem] font-medium text-[var(--text)]">
                  {stats.cards.plainStage}
                </div>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-2">
                <div className="text-[10px] text-[var(--accent-strong)]">Partial</div>
                <div className="mt-0.5 text-[0.95rem] font-medium text-[var(--text)]">
                  {stats.cards.partialStage}
                </div>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-white/[0.09] bg-white/[0.03] px-2.5 py-2">
                <div className="text-[10px] text-[var(--muted)]">Full</div>
                <div className="mt-0.5 text-[0.95rem] font-medium text-[var(--text)]">
                  {stats.cards.fullStage}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">
                Plain-Script Fluency Trend
              </h3>
              <p className="m-0 mt-0.5 text-[0.76rem] text-[var(--muted)]">
                Share of unvoweled reviews across the last 8 weeks.
              </p>
            </div>
            {latestPlainPct != null && (
              <span className="shrink-0 rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--correct-strong)] tabular-nums">
                {latestPlainPct}% plain
              </span>
            )}
          </div>
          <PlainScriptSparkline points={plainTrend} />
        </div>
      </section>

      {/* Rule-by-Rule Mastery Matrix */}
      <section className="surface-card p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="m-0 text-[0.98rem] font-semibold text-[var(--text)]">
              Rule-by-Rule Mastery Matrix
            </h3>
            <p className="m-0 mt-0.5 text-[0.76rem] text-[var(--muted)]">
              Three clean recoveries cure an active rule pattern automatically.
            </p>
          </div>
          {hasWeakSpots && (
            <button
              type="button"
              onClick={onStartMistakes}
              className="button button--accent min-h-[44px] px-4 text-[0.8rem]"
            >
              Drill weak spots
            </button>
          )}
        </div>

        {ruleMatrix.length === 0 ? (
          <p className="m-0 py-5 text-center text-[0.8rem] text-[var(--muted)]">
            No error patterns logged yet — negation wraps, Fusha leaks, gender flips &amp; throat consonants are tracked automatically.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ruleMatrix.map((rule) => {
              const isCured = rule.status === "cured";
              const isShaky = rule.status === "shaky";
              const cardBorder = isCured
                ? "border-[var(--correct-line)] bg-[var(--correct-soft)]"
                : isShaky
                  ? "border-[var(--note-line)] bg-[var(--note-soft)]"
                  : "border-[var(--error-line)] bg-[var(--error-soft)]";
              const badgeColor = isCured
                ? "text-[var(--correct-strong)]"
                : isShaky
                  ? "text-[var(--note)]"
                  : "text-[var(--error-strong)]";
              const dotColor = isCured
                ? "var(--correct)"
                : isShaky
                  ? "var(--note)"
                  : "var(--error)";

              return (
                <div
                  key={rule.errorTag}
                  className={`flex flex-col gap-1.5 rounded-[var(--radius-sm)] border px-3.5 py-3 ${cardBorder}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className={`inline-flex items-center gap-1.5 text-[0.8rem] font-semibold ${badgeColor}`}>
                        {isCured ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{rule.label}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                        {rule.errorTag} · {rule.totalMisses}x
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className={`font-mono text-[10px] font-medium uppercase tracking-wider ${badgeColor}`}>
                        {isCured ? "Cured" : isShaky ? "Shaky" : "Active"}
                      </span>
                      <div className="flex items-center gap-1" title={`Recovery streak: ${Math.min(3, rule.recoveryStreak)}/3`}>
                        {[0, 1, 2].map((step) => (
                          <span
                            key={step}
                            className="h-1.5 w-3 rounded-full"
                            style={{
                              background:
                                step < Math.min(3, rule.recoveryStreak) || isCured
                                  ? dotColor
                                  : "rgba(255,255,255,0.12)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="m-0 line-clamp-2 text-[0.73rem] leading-relaxed text-[var(--text-soft)]">
                    {rule.sampleExplanation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Live Boss Calls */}
      <section className="surface-card p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="m-0 text-[0.98rem] font-semibold text-[var(--text)]">
              Recent Live Boss Calls
            </h3>
            <p className="m-0 mt-0.5 text-[0.76rem] text-[var(--muted)]">
              Voice debrief scores across Fluency, Dialect Purity &amp; Vocab Reuse.
            </p>
          </div>
          {voiceStats.count > 0 && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tabular-nums">
              <span className="rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] px-2.5 py-0.5 text-[var(--voice)]">
                F {voiceStats.avgFluencyScore ?? "—"}
              </span>
              <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent-strong)]">
                P {voiceStats.avgPurityScore ?? "—"}
              </span>
              <span className="rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-0.5 text-[var(--correct-strong)]">
                R {voiceStats.avgVocabReuseScore ?? "—"}
              </span>
            </div>
          )}
        </div>

        {voiceStats.recent.length === 0 ? (
          <div className="rounded-[var(--radius-sm)] border border-[var(--voice-line)] bg-[var(--voice-soft)] px-4 py-4 text-[0.8rem] text-[var(--text-soft)]">
            No live calls recorded yet. Start a voice session in Converse to unlock Fluency, Purity &amp; Reuse scorecards.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {voiceStats.recent.map((call) => {
              const bars = [
                { label: "Fluency", val: call.fluencyScore, color: "var(--voice)" },
                { label: "Purity", val: call.purityScore, color: "var(--accent)" },
                { label: "Reuse", val: call.vocabReuseScore, color: "var(--correct)" },
              ];
              return (
                <div
                  key={call.id}
                  className="rounded-[var(--radius-sm)] border border-white/[0.07] bg-white/[0.025] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[0.84rem] font-semibold text-[var(--text)]">
                        {call.scenarioTitle}
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-[var(--muted)] tabular-nums">
                        {call.mode} · {formatDuration(call.durationSec)} ·{" "}
                        {new Date(call.completedAt).toLocaleDateString()}
                      </div>
                    </div>
                    {call.savedVocabCount > 0 && (
                      <span className="shrink-0 rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--correct-strong)] tabular-nums">
                        +{call.savedVocabCount}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col gap-1.5">
                    {bars.map((b) => (
                      <div key={b.label} className="flex items-center gap-2">
                        <span className="w-12 shrink-0 text-[10.5px] text-[var(--muted)]">
                          {b.label}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${b.val != null ? clampPct(b.val) : 0}%`,
                              background: b.color,
                            }}
                          />
                        </div>
                        <span className="w-7 shrink-0 text-right font-mono text-[10.5px] text-[var(--text-soft)] tabular-nums">
                          {b.val != null ? Math.round(b.val) : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 12-Week Consistency Heatmap + 14-Day FSRS Review Load */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="surface-card p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="m-0 text-[0.95rem] font-semibold text-[var(--text)]">
              12-Week Consistency
            </h3>
            <span className="font-mono text-[10.5px] text-[var(--muted)] tabular-nums">
              {stats.streak}d streak
            </span>
          </div>
          <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(21,minmax(0,1fr))]">
            {heatDays.map((d) => {
              const level =
                d.count === 0
                  ? "bg-white/[0.04]"
                  : d.count < 10
                    ? "bg-[var(--accent)]/30"
                    : d.count < 30
                      ? "bg-[var(--accent)]/60"
                      : "bg-[var(--accent)]";
              return (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.count} cards`}
                  className={`aspect-square rounded-[4px] ${level}`}
                />
              );
            })}
          </div>
        </div>

        <div className="surface-card p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="m-0 text-[0.95rem] font-semibold text-[var(--text)]">
              14-Day FSRS Review Load
            </h3>
            <span className="font-mono text-[10.5px] text-[var(--muted)] tabular-nums">
              {totalDue14} due{overdueCount > 0 ? ` (${overdueCount} overdue)` : ""}
            </span>
          </div>
          {totalDue14 === 0 ? (
            <p className="m-0 py-8 text-center text-[0.8rem] text-[var(--muted)]">
              Complete your first lesson to populate the review curve.
            </p>
          ) : (
            <div className="flex h-32 items-end gap-1 sm:gap-1.5">
              {forecastDays.map((f, idx) => (
                <div key={f.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <div
                    className="w-full rounded-t-[4px] transition-all"
                    style={{
                      height:
                        f.count === 0
                          ? "3px"
                          : `${Math.max(12, Math.round((f.count / maxForecast) * 86))}%`,
                      background:
                        f.count === 0 ? "rgba(255,255,255,0.08)" : "rgba(var(--accent-rgb), 0.72)",
                    }}
                    title={`${f.day}: ${f.count} due`}
                  />
                  <span className="font-mono text-[8.5px] text-[var(--muted)] tabular-nums">
                    {idx % 2 === 0 ? f.day.slice(8) : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Sessions */}
      <section className="surface-card p-4 sm:p-5">
        <h3 className="m-0 mb-3 text-[0.95rem] font-semibold text-[var(--text)]">
          Recent Sessions
        </h3>
        {stats.recentSessions.length === 0 ? (
          <p className="m-0 text-[0.8rem] text-[var(--muted)]">No completed sessions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[0.76rem]">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <th className="py-2 pr-2">Mode</th>
                  <th className="py-2 pr-2">Acc</th>
                  <th className="py-2 pr-2">Cards</th>
                  <th className="py-2 pr-2">WPM</th>
                  <th className="py-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {stats.recentSessions.map((s) => (
                  <tr key={s.id} className="border-b border-white/[0.04] last:border-b-0">
                    <td className="py-2 pr-2 text-[var(--text-soft)]">{s.mode}</td>
                    <td className="py-2 pr-2 text-[var(--correct-strong)]">
                      {Math.round(s.accuracyPct)}%
                    </td>
                    <td className="py-2 pr-2 text-[var(--text)]">{s.cardsSeen}</td>
                    <td className="py-2 pr-2 text-[var(--muted)]">
                      {s.wpm ? Math.round(s.wpm) : "—"}
                    </td>
                    <td className="py-2 text-right text-[var(--muted)]">
                      {new Date(s.startedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Headroom & Cache Hit Strip */}
      {ai && (
        <section className="surface-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[var(--voice)]" />
              <h3 className="m-0 text-[0.92rem] font-semibold text-[var(--text)]">
                AI Headroom &amp; Cache
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tabular-nums">
              <span className="rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] px-2.5 py-0.5 text-[var(--voice)]">
                Live · Unlimited ({liveSessionsUsed})
              </span>
              <span className="rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-0.5 text-[var(--correct-strong)]">
                Cache {cacheHitRatePct}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              { label: "Flash-Lite", used: flashCallsUsed, limit: flashCallsLimit, color: "var(--accent)" },
              {
                label: "Flash Tokens",
                used: flashTokensUsed,
                limit: flashTokensLimit,
                fmt: (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`),
                color: "var(--note)",
              },
              { label: "Decision-2", used: decisionUsed, limit: decisionLimit, color: "var(--accent-strong)" },
              { label: "TTS-Lite", used: ttsLiteUsed, limit: ttsLiteLimit, color: "var(--voice)" },
              { label: "TTS-Flash", used: ttsFlashUsed, limit: ttsFlashLimit, color: "var(--correct)" },
            ].map((m) => {
              const pct = m.limit > 0 ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 0;
              const fmt = m.fmt ?? ((n: number) => `${n}`);
              return (
                <div
                  key={m.label}
                  className="rounded-[var(--radius-sm)] border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
                >
                  <div className="text-[10px] text-[var(--muted)]">{m.label}</div>
                  <div className="mt-0.5 font-mono text-[11.5px] font-medium text-[var(--text)] tabular-nums">
                    {fmt(m.used)}
                    <span className="text-[var(--faint)]">/{fmt(m.limit)}</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: m.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
