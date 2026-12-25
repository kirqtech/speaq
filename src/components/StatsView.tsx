"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Flame, Loader2, ShieldCheck, TrendingUp } from "lucide-react";
import type { DialectId } from "@/db/schema";

interface StatsPayload {
  dialectId: DialectId;
  streak: number;
  retentionPct: number;
  cards: {
    totalCards: number;
    uniqueLexemes: number;
    mastered: number;
    learning: number;
    plainStage: number;
    partialStage: number;
    fullStage: number;
    totalCorrect: number;
    totalWrong: number;
    avgStability: number;
  };
  lexTotals: { tier1: number; total: number };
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
    limits: {
      flashCalls: number;
      decisionCalls: number;
      liveSessions: number | null;
      ttsCalls?: number;
      totalTokens: number;
    };
    usage: {
      flashCalls: number;
      decisionCalls: number;
      liveSessions: number;
      flashCached: number;
      decisionCached: number;
      ttsCalls?: number;
      ttsCached?: number;
      ttsFlashFallbacks?: number;
      totalTokens: number;
    };
    configured?: boolean;
  };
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

  useEffect(() => {
    setLoading(true);
    fetch(`/api/stats?dialect=${dialectId}`)
      .then((r) => r.json())
      .then((d) => setStats(d))
      .finally(() => setLoading(false));
  }, [dialectId]);

  if (loading || !stats) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  const maxForecast = Math.max(1, ...stats.forecast.map((f) => f.count));
  const heatMapLookup = new Map(stats.heatmap.map((h) => [h.date, h.cards]));
  const heatDays = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(Date.now() - (83 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return { date: d, count: heatMapLookup.get(d) ?? 0 };
  });

  const totalFade = Math.max(1, stats.cards.fullStage + stats.cards.partialStage + stats.cards.plainStage);
  const tier1Pct = stats.lexTotals.tier1 > 0 ? Math.min(100, Math.round((stats.cards.mastered / stats.lexTotals.tier1) * 100)) : 0;

  return (
    <div className="mx-auto flex w-full max-w-[56rem] flex-col gap-5 animate-fade-up">
      {/* Top metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Streak", val: `${stats.streak}d`, sub: "active days", icon: Flame, primary: false },
          { label: "Retention", val: `${stats.retentionPct}%`, sub: `${stats.cards.totalCorrect + stats.cards.totalWrong} reviews`, icon: TrendingUp, primary: false },
          { label: "Tier-1 Mastered", val: `${stats.cards.mastered}`, sub: `of ${stats.lexTotals.tier1} core`, icon: ShieldCheck, primary: true },
          { label: "Avg Stability", val: `${stats.cards.avgStability.toFixed(1)}d`, sub: `${stats.lexTotals.total} total pool`, icon: TrendingUp, primary: false },
        ].map((k) => (
          <div key={k.label} className="nateq-card flex flex-col gap-1 p-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {k.label}
            </span>
            <strong
              className={`font-mono text-[1.65rem] font-medium leading-tight tabular-nums ${
                k.primary ? "text-[var(--accent)]" : "text-[var(--text)]"
              }`}
            >
              {k.val}
            </strong>
            <span className="font-mono text-[11px] text-[var(--muted)]">{k.sub}</span>
          </div>
        ))}
      </div>

      {/* Harakat fading pipeline */}
      <div className="nateq-stage p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-[1.05rem] font-semibold">Adaptive Harakat Fade Pipeline</h2>
            <p className="m-0 text-[0.76rem] text-[var(--muted)]">
              Tier-1 core coverage: {tier1Pct}% — cards automatically strip vowels as FSRS stability grows.
            </p>
          </div>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full bg-[var(--accent)]"
            style={{ width: `${(stats.cards.plainStage / totalFade) * 100}%` }}
            title="Plain unvoweled"
          />
          <div
            className="h-full bg-[var(--accent)]/45"
            style={{ width: `${(stats.cards.partialStage / totalFade) * 100}%` }}
            title="Partial harakat"
          />
          <div
            className="h-full bg-white/20"
            style={{ width: `${(stats.cards.fullStage / totalFade) * 100}%` }}
            title="Full harakat"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-4 font-mono text-[11px] text-[var(--muted)]">
          <span>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
            Plain ({stats.cards.plainStage})
          </span>
          <span>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[var(--accent)]/45" />
            Partial ({stats.cards.partialStage})
          </span>
          <span>
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-white/25" />
            Full ({stats.cards.fullStage})
          </span>
        </div>
      </div>

      {/* 84-day activity heatmap */}
      <div className="nateq-card p-5">
        <h3 className="m-0 mb-3 text-[0.95rem] font-semibold">12-Week Study Consistency</h3>
        <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-[repeat(21,minmax(0,1fr))]">
          {heatDays.map((d) => {
            const level =
              d.count === 0 ? "bg-white/[0.04]" : d.count < 10 ? "bg-[var(--accent)]/30" : d.count < 30 ? "bg-[var(--accent)]/60" : "bg-[var(--accent)]";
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

      {/* Forecast & Error Patterns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="nateq-card p-5">
          <h3 className="m-0 mb-3 text-[0.95rem] font-semibold">14-Day FSRS Review Load</h3>
          {stats.forecast.length === 0 ? (
            <p className="m-0 py-6 text-center text-[0.8rem] text-[var(--muted)]">
              Complete your first lesson to populate the review curve.
            </p>
          ) : (
            <div className="flex h-36 items-end gap-2">
              {stats.forecast.slice(0, 14).map((f) => (
                <div key={f.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <div
                    className="w-full max-w-[2.2rem] rounded-t-md bg-[var(--accent)]/60"
                    style={{ height: `${Math.max(12, Math.round((f.count / maxForecast) * 84))}%` }}
                    title={`${f.day}: ${f.count} due`}
                  />
                  <span className="font-mono text-[9px] text-[var(--muted)]">
                    {f.day.slice(8)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="nateq-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="m-0 text-[0.95rem] font-semibold">Recurring Error Diagnostics</h3>
            {stats.errorBreakdown.length > 0 && (
              <button type="button" onClick={onStartMistakes} className="button button--accent button--small">
                Drill weak spots
              </button>
            )}
          </div>
          {stats.errorBreakdown.length === 0 ? (
            <p className="m-0 py-6 text-center text-[0.8rem] text-[var(--muted)]">
              No error patterns logged yet — errors get tagged automatically (missing ش, Fusha leak, gender flip, gutturals).
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {stats.errorBreakdown.map((e) => (
                <div key={e.errorTag} className="rounded-lg border border-[var(--error-line)] bg-[var(--error-soft)] px-3 py-2">
                  <div className="flex items-center justify-between gap-2 text-[0.78rem]">
                    <span className="inline-flex items-center gap-1.5 font-mono font-medium text-[var(--error-strong)]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {e.errorTag}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)]">{e.count}x</span>
                  </div>
                  <p className="m-0 mt-0.5 text-[0.73rem] text-[var(--text-soft)]">{e.sampleExplanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent sessions */}
      <div className="nateq-card p-5">
        <h3 className="m-0 mb-3 text-[0.95rem] font-semibold">Recent Sessions</h3>
        {stats.recentSessions.length === 0 ? (
          <p className="m-0 text-[0.8rem] text-[var(--muted)]">No completed sessions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[0.78rem]">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <th className="py-2">Mode</th>
                  <th className="py-2">Accuracy</th>
                  <th className="py-2">Cards</th>
                  <th className="py-2">WPM</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentSessions.map((s) => (
                  <tr key={s.id} className="border-b border-white/[0.04]">
                    <td className="py-2 font-mono">{s.mode}</td>
                    <td className="py-2 font-mono text-[var(--accent-strong)]">{Math.round(s.accuracyPct)}%</td>
                    <td className="py-2 font-mono">{s.cardsSeen}</td>
                    <td className="py-2 font-mono text-[var(--muted)]">{s.wpm ? Math.round(s.wpm) : "—"}</td>
                    <td className="py-2 font-mono text-[var(--muted)]">
                      {new Date(s.startedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
