"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  EyeOff,
  Flame,
  GitCompare,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  Play,
  Puzzle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Zap,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import type { ExerciseItem } from "@/lib/engine/types";
import { STAGE_LABELS } from "@/lib/engine/adaptive-policy";
import {
  ARABIC_SIZE_MAP,
  DEFAULT_PREFS,
  DIALECT_META,
  type AuthUserDTO,
  type UserPrefsDTO,
} from "@/lib/types-client";
import { AuthGate } from "./AuthGate";
import { ChatView } from "./ChatView";
import { LibraryView } from "./LibraryView";
import { NateqTypingTrainer } from "./NateqTypingTrainer";
import { WordInspector } from "./WordInspector";
import { splitBidiSegments } from "@/lib/bidi";

function BidiText({ text }: { text: string }) {
  return (
    <span dir="ltr">
      {splitBidiSegments(text).map((seg, idx) =>
        seg.isArabic ? (
          <bdi key={idx} dir="rtl" lang="ar" className="arabic-inline font-semibold">
            {seg.text}
          </bdi>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </span>
  );
}
import { DailyRing } from "./DailyRing";
import { DialectModal, FontModal, ReferenceSheet } from "./Modals";
import { ScenarioPlayer } from "./ScenarioPlayer";
import { SessionPlayer } from "./SessionPlayer";
import { StatsView } from "./StatsView";

type TabId = "path" | "practice" | "library" | "chat" | "stats";

interface GrammarNoteDTO {
  id: string;
  unitId: string | null;
  title: string;
  summary: string;
  germanHook: string;
  englishHook: string;
  rules: Array<{
    label: string;
    pattern: string;
    exampleAr: string;
    examplePlain: string;
    exampleTr: string;
    exampleEn: string;
    note?: string;
  }>;
  pitfalls: string[];
}

interface SkillDTO {
  id: string;
  unitId: string;
  title: string;
  description: string;
  skillType: string;
  stageCount: number;
  targetLexemeCount: number;
  stageCompleted: number;
  bestAccuracy: number;
  crownLevel: number;
  testedOut: boolean;
  introducedCount?: number;
  tier1Count?: number;
  grammarNote: GrammarNoteDTO | null;
}

interface UnitDTO {
  id: string;
  unitNumber: number;
  title: string;
  subtitle: string;
  cefrBand: string;
  goalSummary: string;
  progressPct: number;
  unlocked: boolean;
  grammarNote: GrammarNoteDTO | null;
  skills: SkillDTO[];
}

interface ScenarioSummaryDTO {
  id: string;
  title: string;
  setting: string;
  difficulty: number;
  objective: string;
  turnCount: number;
}

interface CurriculumPayload {
  dialectId: DialectId;
  prefs: UserPrefsDTO;
  units: UnitDTO[];
  grammarNotes: GrammarNoteDTO[];
  scenarios: ScenarioSummaryDTO[];
  summary: {
    totalUnits: number;
    totalSkills: number;
    totalStages: number;
    completedStages: number;
    tier1Lexemes: number;
    totalLexemes: number;
    nateqPoolTotal: number;
    verbCount: number;
    morphCount?: number;
    passageCount?: number;
    contrastCount: number;
    dueCount: number;
    recentMistakesCount: number;
    activeErrorTagsCount?: number;
    seenCount: number;
    masteredCount: number;
    plainReadyCount: number;
    a1ReadinessPct: number;
    todayCards: number;
    todayGoal: number;
  };
  activeErrors?: Array<{ errorTag: string; totalMisses: number; recoveryStreak: number }>;
}

interface ActiveSession {
  sessionId: string | null;
  title: string;
  dialectId: DialectId;
  mode: string;
  skillId?: string | null;
  unitId?: string | null;
  stageNumber?: number;
  exercises: ExerciseItem[];
  grammarNote?: GrammarNoteDTO | null;
  waveInfo?: {
    batch: number;
    totalBatches: number;
    introducedCount: number;
    totalInSkill: number;
    completesSkillStage1: boolean;
  } | null;
}

export function SpeaqApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [prefs, setPrefs] = useState<UserPrefsDTO>(DEFAULT_PREFS);
  const [curriculum, setCurriculum] = useState<CurriculumPayload | null>(null);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("path");
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [startingMode, setStartingMode] = useState<string | null>(null);
  const [grammarPreview, setGrammarPreview] = useState<GrammarNoteDTO | null>(null);
  const [inspectWord, setInspectWord] = useState<string | null>(null);

  const [dialectModalOpen, setDialectModalOpen] = useState(false);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"legend" | "settings">("legend");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  // Sync HTML data attributes for flash-free dialect theme, font & responsive Arabic size
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-dialect", prefs.activeDialect);
    try {
      localStorage.setItem("speaq_dialect", prefs.activeDialect);
      document.cookie = `speaq_dialect=${prefs.activeDialect}; max-age=31536000; path=/; samesite=lax`;
    } catch {
      // ignore storage errors in private browsing
    }
    html.classList.remove("font-modern", "font-classical", "font-display");
    html.classList.add(`font-${prefs.arabicFont}`);
    const sz = ARABIC_SIZE_MAP[prefs.arabicSize] ?? ARABIC_SIZE_MAP.M!;
    html.style.setProperty("--arabic-sample-size", sz);
  }, [prefs.activeDialect, prefs.arabicFont, prefs.arabicSize]);

  // Global keyboard shortcuts matching Nateq (Alt+D, Ctrl+K, F1)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.altKey && e.key.toLowerCase() === "d") || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setDialectModalOpen((v) => !v);
      } else if (e.key === "F1" && !activeSession) {
        e.preventDefault();
        setSheetTab("legend");
        setSheetOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSession]);

  const loadCurriculum = useCallback(async (dialectOverride?: DialectId) => {
    setLoadingCurriculum(true);
    try {
      const qs = dialectOverride ? `?dialect=${dialectOverride}` : "";
      const res = await fetch(`/api/curriculum${qs}`);
      if (res.status === 401) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as CurriculumPayload;
      if (res.ok) {
        setCurriculum(data);
        if (data.prefs) setPrefs(data.prefs);
        if (!expandedUnitId && data.units[0]) {
          const firstIncomplete = data.units.find((u) => u.progressPct < 100) ?? data.units[0];
          setExpandedUnitId(firstIncomplete.id);
        }
      }
    } finally {
      setLoadingCurriculum(false);
    }
  }, [expandedUnitId]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          if (d.prefs) setPrefs(d.prefs);
          void loadCurriculum(d.prefs?.activeDialect);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const updatePrefs = async (patch: Partial<UserPrefsDTO>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok && patch.activeDialect) {
      setExpandedUnitId(null);
      setActiveSession(null);
      setActiveScenarioId(null);
      showToast(`Switched to ${DIALECT_META[patch.activeDialect].name}`);
      void loadCurriculum(patch.activeDialect);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCurriculum(null);
    setSheetOpen(false);
  };

  const startSession = async (params: {
    mode:
      | "lesson"
      | "review"
      | "practice"
      | "verbs"
      | "contrast"
      | "nateq_drill"
      | "reading_plain"
      | "placement"
      | "mistakes"
      | "morphology";
    skillId?: string;
    unitId?: string;
    stageNumber?: number;
    count?: number;
  }) => {
    setStartingMode(params.skillId ?? params.unitId ?? params.mode);
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...params,
          dialectId: prefs.activeDialect,
          harakatMode: prefs.harakatMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not start session.");
        return;
      }
      setActiveSession({
        ...data,
        skillId: params.skillId ?? null,
        unitId: params.unitId ?? null,
        stageNumber: params.stageNumber ?? 1,
      });
    } finally {
      setStartingMode(null);
    }
  };

  const startAiAdaptiveLesson = async () => {
    setStartingMode("ai_custom");
    try {
      const res = await fetch("/api/ai/adaptive-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId: prefs.activeDialect }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not synthesize AI lesson.");
        return;
      }
      if (data.coachNote) showToast(data.coachNote);
      setActiveSession(data);
    } finally {
      setStartingMode(null);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-black">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        onSuccess={(u) => {
          setUser(u);
          void loadCurriculum();
        }}
      />
    );
  }

  const meta = DIALECT_META[prefs.activeDialect];
  const summary = curriculum?.summary;

  return (
    <div className="app-shell">
      {/* Nateq 1:1 Header */}
      <header className="site-header">
        <button
          type="button"
          onClick={() => {
            setActiveSession(null);
            setActiveScenarioId(null);
            setActiveTab("path");
          }}
          className="brand border-0 bg-transparent p-0 text-left"
        >
          <span className="brand-arabic" lang="ar" dir="rtl">
            سبيك
          </span>
          <span className="brand-text hidden sm:flex">
            <span className="brand-name">speaq</span>
            <span className="brand-subtitle">
              {prefs.activeDialect === "shami" ? "shami a1+" : "algerian darja"}
            </span>
          </span>
        </button>

        <div className="header-actions">
          <button
            type="button"
            onClick={() => setDialectModalOpen(true)}
            className="glass-pill"
            title="Switch dialect (Alt+D or Ctrl+K)"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="max-w-[6.8rem] truncate sm:max-w-[10rem]">{meta.shortName}</span>
            <kbd className="hidden md:inline">Alt+D</kbd>
          </button>

          <button
            type="button"
            onClick={() => setFontModalOpen(true)}
            className="glass-pill hidden sm:inline-flex"
            title="Arabic typeface"
          >
            <span className="font-serif text-[0.75rem] font-semibold text-[var(--accent)]">Aa</span>
            <span className="capitalize">{prefs.arabicFont}</span>
          </button>

          <DailyRing
            count={summary?.todayCards ?? 0}
            goal={summary?.todayGoal ?? prefs.dailyGoalCards}
            onClick={() => setActiveTab("stats")}
          />

          <button
            type="button"
            onClick={() => {
              setSheetTab("legend");
              setSheetOpen(true);
            }}
            className="icon-button hidden sm:inline-grid"
            title="Cheat sheet (F1)"
            aria-label="Cheat sheet"
          >
            <span className="font-mono text-[0.82rem]">?</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetTab("settings");
              setSheetOpen(true);
            }}
            className="icon-button"
            title="Settings"
            aria-label="Settings"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Desktop Nateq Segmented Navigation */}
      {!activeSession && !activeScenarioId && (
        <div className="mx-auto mb-4 hidden w-full max-w-[var(--content-width)] items-center justify-between gap-4 sm:flex">
          <div className="mode-tabs" role="tablist">
            {(
              [
                ["path", "Path", Compass],
                ["practice", "Practice", Zap],
                ["library", "Library", BookOpen],
                ["chat", "AI Tutor", MessageSquare],
                ["stats", "Progress", BarChart3],
              ] as Array<[TabId, string, typeof Compass]>
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => {
              setInspectWord(null);
              setActiveTab(id);
            }}
                className={`mode-tab ${activeTab === id ? "is-active" : ""}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {id === "practice" && (summary?.dueCount ?? 0) > 0 && (
                  <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-black">
                    {summary?.dueCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {(summary?.dueCount ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => void startSession({ mode: "review", count: 16 })}
                className="button button--accent button--small"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Review {summary?.dueCount} due
              </button>
            )}
            <button
              type="button"
              onClick={() => void updatePrefs({ harakatMode: prefs.harakatMode === "plain" ? "adaptive" : prefs.harakatMode === "adaptive" ? "full" : "plain" })}
              className="glass-pill font-mono text-[11px] uppercase tracking-wider"
              title="Cycle harakat mode"
            >
              vowels: <span className="text-[var(--accent-strong)]">{prefs.harakatMode}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="main-content main-pb-mobile flex-1">
        {activeSession ? (
          activeSession.mode === "nateq_drill" || activeSession.mode === "reading_plain" ? (
            <NateqTypingTrainer
              sessionId={activeSession.sessionId}
              title={activeSession.title}
              dialectId={activeSession.dialectId}
              mode={activeSession.mode}
              exercises={activeSession.exercises}
              prefs={prefs}
              onExit={() => setActiveSession(null)}
              onCompleted={() => void loadCurriculum(prefs.activeDialect)}
              onInspectWord={(w) => setInspectWord(w)}
            />
          ) : (
            <SessionPlayer
              sessionId={activeSession.sessionId}
              title={activeSession.title}
              dialectId={activeSession.dialectId}
              mode={activeSession.mode}
              skillId={activeSession.skillId}
              unitId={activeSession.unitId}
              stageNumber={activeSession.stageNumber}
              exercises={activeSession.exercises}
              grammarNote={activeSession.grammarNote}
              waveInfo={activeSession.waveInfo}
              prefs={prefs}
              onExit={() => setActiveSession(null)}
              onCompleted={() => void loadCurriculum(prefs.activeDialect)}
              onInspectWord={(w) => setInspectWord(w)}
            />
          )
        ) : activeScenarioId ? (
          <ScenarioPlayer
            scenarioId={activeScenarioId}
            dialectId={prefs.activeDialect}
            onExit={() => setActiveScenarioId(null)}
            onInspectWord={(w) => setInspectWord(w)}
          />
        ) : loadingCurriculum && !curriculum ? (
          <div className="flex min-h-[20rem] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
          </div>
        ) : activeTab === "path" ? (
          <div className="flex flex-col gap-5 animate-fade-up">
            {/* Compact Nateq Stats Bar */}
            {summary && (
              <div className="stats-pill-bar grid grid-cols-2 items-center gap-4 px-5 py-3.5 sm:grid-cols-5">
                <div className="flex flex-col">
                  <span className="font-mono text-[1.25rem] font-medium leading-tight tabular-nums text-[var(--accent)]">
                    {summary.a1ReadinessPct}%
                  </span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    A1 readiness
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-[1.25rem] font-medium leading-tight tabular-nums text-[var(--text)]">
                    {summary.dueCount}
                  </span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    FSRS due
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-[1.25rem] font-medium leading-tight tabular-nums text-[var(--text)]">
                    {summary.masteredCount}/{summary.tier1Lexemes}
                  </span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    Tier-1 mastered
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono text-[1.25rem] font-medium leading-tight tabular-nums text-[var(--text)]">
                    {summary.completedStages}/{summary.totalStages}
                  </span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    stages done
                  </span>
                </div>
                <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
                  <div className="flex justify-between font-mono text-[10px] text-[var(--muted)]">
                    <span>{summary.totalLexemes} total pool</span>
                    <span>{summary.passageCount ?? 0} stories</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${summary.a1ReadinessPct}%` }} />
                  </div>
                </div>
              </div>
            )}

            {/* Zero-to-First-Conversation Hero (shown until learner has seen 25 phrases) */}
            {summary && summary.seenCount < 25 && curriculum?.units[0]?.skills[0] && (
              <section className="nateq-stage border-[var(--accent-line)] p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-[36rem]">
                    <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                      <span>Start here · Zero to first conversation</span>
                    </div>
                    <h1 className="m-0 text-balance text-[1.35rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.55rem]">
                      Learn your first {prefs.activeDialect === "shami" ? "Shami" : "Algerian Darja"} phrases — zero cold quizzing
                    </h1>
                    <p className="m-0 mt-1.5 text-[0.83rem] leading-relaxed text-[var(--muted)]">
                      You already read harakat, so there are zero alphabet drills. Every new phrase is <strong className="text-[var(--text-soft)]">shown first</strong> with audio, pronunciation, meaning, and a real example — then gently tested.
                    </p>
                    <div
                      className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]"
                      aria-label="Learning roadmap"
                    >
                      <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent-strong)]">
                        1. Teach first
                      </span>
                      <span className="text-[var(--muted)]" aria-hidden="true">→</span>
                      <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 text-[var(--text-soft)]">
                        2. Active recall
                      </span>
                      <span className="text-[var(--muted)]" aria-hidden="true">→</span>
                      <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 text-[var(--muted)]">
                        3. No harakat + AI
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="progress-track max-w-[14rem] flex-1">
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.min(100, Math.round((summary.seenCount / 10) * 100))}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[var(--accent-strong)]">
                        {Math.min(summary.seenCount, 10)} / 10 survival phrases
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                    <button
                      type="button"
                      disabled={Boolean(startingMode)}
                      onClick={() =>
                        void startSession({
                          mode: "lesson",
                          skillId: curriculum.units[0]!.skills[0]!.id,
                          stageNumber: 1,
                          count: 10,
                        })
                      }
                      className="button button--primary min-h-[2.9rem] px-6"
                    >
                      {startingMode === curriculum.units[0]!.skills[0]!.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          Start Lesson 1 (~3 min)
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(startingMode)}
                      onClick={() =>
                        void startSession({
                          mode: "placement",
                          unitId: curriculum.units[0]!.id,
                          count: 14,
                        })
                      }
                      title="Jump straight to Unit 1 Test out"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--accent-line)] hover:text-[var(--text-soft)] disabled:opacity-50"
                    >
                      {startingMode === curriculum.units[0]!.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Target className="h-3 w-3 text-[var(--accent)]" />
                      )}
                      Skip intros (I know basics)
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Active unrecovered error banner */}
            {curriculum?.activeErrors && curriculum.activeErrors.length > 0 && (
              <div className="nateq-card flex flex-wrap items-center justify-between gap-3 border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.78rem]">
                <div className="flex flex-wrap items-center gap-2">
                  <Flame className="h-4 w-4 text-[var(--error-strong)]" />
                  <span className="font-medium text-[var(--text)]">Active rule gaps:</span>
                  {curriculum.activeErrors.slice(0, 3).map((e) => (
                    <span
                      key={e.errorTag}
                      className="rounded-full border border-[var(--error-line)] bg-black/40 px-2 py-0.5 font-mono text-[10px] text-[var(--error-strong)]"
                    >
                      {e.errorTag} · {e.totalMisses}x ({e.recoveryStreak}/3 cured)
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={Boolean(startingMode)}
                  onClick={() => void startAiAdaptiveLesson()}
                  className="button button--accent button--small"
                >
                  {startingMode === "ai_custom" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Repair with AI lesson
                </button>
              </div>
            )}

            {/* Empty DB banner (helpful before seeding) */}
            {curriculum && curriculum.units.length === 0 ? (
              <div className="nateq-stage p-8 text-center">
                <p className="text-[var(--text-soft)]">
                  Curriculum tables are ready, run <code className="font-mono text-[var(--accent-strong)]">npm run curriculum:seed</code> to populate Shami &amp; Algerian Darja.
                </p>
              </div>
            ) : (
              /* Long-Horizon Path */
              <div className="flex flex-col gap-3">
                {curriculum?.units.map((unit) => {
                  const open = expandedUnitId === unit.id;
                  const locked = !unit.unlocked;
                  return (
                    <section key={unit.id} className={`nateq-stage overflow-hidden p-0 ${locked ? "opacity-75" : ""}`}>
                      <button
                        type="button"
                        onClick={() => setExpandedUnitId(open ? null : unit.id)}
                        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/[0.02]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                              Unit {String(unit.unitNumber).padStart(2, "0")}
                            </span>
                            <span className="rounded-full border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                              {unit.cefrBand}
                            </span>
                            {locked && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                                <Lock className="h-2.5 w-2.5" /> Locked
                              </span>
                            )}
                            {unit.progressPct === 100 && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                            )}
                          </div>
                          <h2 className="m-0 mt-1 text-[1.1rem] font-semibold tracking-tight text-[var(--text)]">
                            <BidiText text={unit.title} />
                          </h2>
                          <p className="m-0 mt-0.5 text-[0.78rem] text-[var(--muted)]">
                            <BidiText text={unit.subtitle} />
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <div className="hidden w-24 flex-col gap-1 sm:flex">
                            <span className="text-right font-mono text-[11px] text-[var(--text-soft)]">
                              {unit.progressPct}%
                            </span>
                            <div className="progress-track">
                              <div className="progress-fill" style={{ width: `${unit.progressPct}%` }} />
                            </div>
                          </div>
                          {open ? (
                            <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
                          )}
                        </div>
                      </button>

                      {open && (
                        <div className="border-t border-[var(--border)] px-5 py-4 animate-fade-up">
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <p className="m-0 max-w-[38rem] text-[0.8rem] text-[var(--text-soft)]">
                              {unit.goalSummary}
                            </p>
                            <div className="flex items-center gap-2">
                              {unit.grammarNote && (
                                <button
                                  type="button"
                                  onClick={() => setGrammarPreview(unit.grammarNote)}
                                  className="button button--ghost button--small"
                                >
                                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  Grammar card
                                </button>
                              )}
                              {unit.progressPct < 100 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void startSession({ mode: "placement", unitId: unit.id, count: 14 })
                                  }
                                  className="button button--ghost button--small"
                                >
                                  <Target className="h-3.5 w-3.5" /> Test out
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {unit.skills.map((skill) => {
                              const nextStage = Math.min(skill.stageCount, skill.stageCompleted + 1);
                              const done = skill.stageCompleted >= skill.stageCount;
                              const isLoading = startingMode === skill.id;
                              const hasMoreWaves =
                                nextStage === 1 &&
                                (skill.tier1Count ?? 0) > 0 &&
                                (skill.introducedCount ?? 0) < (skill.tier1Count ?? 0);
                              return (
                                <div
                                  key={skill.id}
                                  className={`nateq-card flex flex-col justify-between gap-3 p-4 ${
                                    done ? "border-[var(--accent-line)]" : ""
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[var(--muted)]">
                                        {skill.skillType}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        {Array.from({ length: skill.stageCount }, (_, i) => {
                                          const st = i + 1;
                                          const cleared = i < skill.stageCompleted;
                                          const clickable = !locked && st <= skill.stageCompleted + 1;
                                          return (
                                            <button
                                              key={st}
                                              type="button"
                                              disabled={!clickable || Boolean(startingMode)}
                                              title={`Stage ${st}: ${STAGE_LABELS[st]?.name ?? ""}`}
                                              onClick={() =>
                                                void startSession({
                                                  mode: "lesson",
                                                  skillId: skill.id,
                                                  stageNumber: st,
                                                  count: st === 5 ? 6 : 10,
                                                })
                                              }
                                              className={`h-1.5 w-4 rounded-full border-0 p-0 transition-opacity ${
                                                cleared
                                                  ? "bg-[var(--accent)]"
                                                  : clickable
                                                    ? "bg-white/25 hover:bg-white/40"
                                                    : "bg-white/10"
                                              } ${clickable ? "cursor-pointer" : "cursor-default"}`}
                                            />
                                          );
                                        })}
                                      </div>
                                    </div>
                                    <h3 className="m-0 mt-2 text-[0.95rem] font-semibold text-[var(--text)]">
                                      {skill.title}
                                    </h3>
                                    <p className="m-0 mt-0.5 text-[0.76rem] leading-relaxed text-[var(--muted)]">
                                      <BidiText text={skill.description} />
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-mono text-[10.5px] text-[var(--muted)]">
                                      {hasMoreWaves && (skill.introducedCount ?? 0) > 0
                                        ? `${skill.introducedCount}/${skill.tier1Count} words`
                                        : `${STAGE_LABELS[nextStage]?.short ?? `Stage ${nextStage}`} · ${skill.stageCompleted}/${skill.stageCount}`}
                                      {skill.bestAccuracy > 0 ? ` · ${Math.round(skill.bestAccuracy)}%` : ""}
                                    </span>
                                    {!locked && (
                                      <button
                                        type="button"
                                        disabled={Boolean(startingMode)}
                                        onClick={() =>
                                          void startSession({
                                            mode: "lesson",
                                            skillId: skill.id,
                                            stageNumber: nextStage,
                                            count: nextStage === 5 ? 6 : 10,
                                          })
                                        }
                                        className={`button button--small ${
                                          done ? "button--ghost" : "button--primary"
                                        }`}
                                        title={STAGE_LABELS[nextStage]?.focus}
                                      >
                                        {isLoading ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <>
                                            <Play className="h-3 w-3 fill-current" />
                                            {done
                                              ? "Review"
                                              : hasMoreWaves && (skill.introducedCount ?? 0) > 0
                                                ? "Continue"
                                                : `${STAGE_LABELS[nextStage]?.short ?? `S${nextStage}`}`}
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "practice" ? (
          <div className="flex flex-col gap-5 animate-fade-up">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  key: "ai_custom",
                  title: "AI Targeted Repair",
                  desc: "Synthesizes a brand-new 6-sentence lesson attacking your exact weak words & active error tags.",
                  badge: "ai coach",
                  icon: Sparkles,
                  action: () => startAiAdaptiveLesson(),
                },
                {
                  key: "morphology",
                  title: "Suffix & Root Surgery",
                  desc:
                    prefs.activeDialect === "shami"
                      ? "Snap بِدّ-/عِنْد- suffixes, مَا vs مِش negation, ب-/عَم/رَح prefixes, and root families."
                      : "Snap مَا...ش circumfix, رَانِي copula, ن-...-و prefixes, تَاع suffixes, and root families.",
                  badge: `${summary?.morphCount ?? 0} drills`,
                  icon: Puzzle,
                  action: () => startSession({ mode: "morphology", count: 12 }),
                },
                {
                  key: "review",
                  title: "FSRS Due Queue",
                  desc: "Adaptive bandit-weighted queue of your most fragile memories.",
                  badge: `${summary?.dueCount ?? 0} due`,
                  icon: RefreshCw,
                  action: () => startSession({ mode: "review", count: 16 }),
                },
                {
                  key: "mistakes",
                  title: "Weak Spots Lab",
                  desc: "Drills missed words PLUS morphology repair bursts for unrecovered rule gaps.",
                  badge: `${summary?.activeErrorTagsCount ?? 0} active tags`,
                  icon: Flame,
                  action: () => startSession({ mode: "mistakes", count: 12 }),
                },
                {
                  key: "verbs",
                  title: "Verb Conjugation Lab",
                  desc:
                    prefs.activeDialect === "shami"
                      ? "Present بـ, past, negated مَا, commands, active participles."
                      : "Maghrebi نـ / نـ...ـو, past, مَا...ش circumfix negation.",
                  badge: `${summary?.verbCount ?? 0} verbs`,
                  icon: Swords,
                  action: () => startSession({ mode: "verbs", count: 14 }),
                },
                {
                  key: "reading_plain",
                  title: "Unvoweled Street Read",
                  desc: "Zero harakat — trains real WhatsApp, menu, and subtitle speed.",
                  badge: "plain script",
                  icon: EyeOff,
                  action: () => startSession({ mode: "reading_plain", count: 15 }),
                },
                {
                  key: "contrast",
                  title: "Shami ↔ Darja Traps",
                  desc: "Explicitly separate false friends so you never mix Eastern & Maghrebi.",
                  badge: `${summary?.contrastCount ?? 0} pairs`,
                  icon: GitCompare,
                  action: () => startSession({ mode: "contrast", count: 14 }),
                },
                {
                  key: "nateq_drill",
                  title:
                    prefs.activeDialect === "shami"
                      ? "Nateq Immersion Pool"
                      : "Rapid Darja Typing",
                  desc:
                    prefs.activeDialect === "shami"
                      ? `Type Arabizi across all ${summary?.nateqPoolTotal ?? 2500}+ imported Nateq entries.`
                      : "Fast Nateq-style Arabizi typing across everyday Algiers speech.",
                  badge:
                    prefs.activeDialect === "shami"
                      ? `${summary?.nateqPoolTotal ?? 0} nateq`
                      : "typing sprint",
                  icon: Zap,
                  action: () => startSession({ mode: "nateq_drill", count: 18 }),
                },
              ].map((card) => {
                const Icon = card.icon;
                const loading = startingMode === card.key;
                return (
                  <button
                    key={card.key}
                    type="button"
                    disabled={Boolean(startingMode)}
                    onClick={() => void card.action()}
                    className="nateq-card nateq-card-hover flex flex-col justify-between gap-4 p-5 text-left"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-[var(--accent-strong)]">
                          {card.badge}
                        </span>
                      </div>
                      <h3 className="m-0 text-[1rem] font-semibold text-[var(--text)]">{card.title}</h3>
                      <p className="m-0 mt-1 text-[0.78rem] leading-relaxed text-[var(--muted)]">
                        {card.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-strong)]">
                      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Start session →"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Branching Real-Life Dialogues */}
            <section className="nateq-stage p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="m-0 text-[1.1rem] font-semibold">
                  Real-Life Branching Dialogues ({curriculum?.scenarios.length ?? 0})
                </h2>
                <p className="m-0 mt-0.5 text-[0.78rem] text-[var(--muted)]">
                  Multi-turn spoken scenarios — pick the most natural reply with instant feedback.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {curriculum?.scenarios.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScenarioId(sc.id)}
                    className="nateq-card nateq-card-hover flex flex-col gap-1 p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                        {sc.setting}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--muted)]">
                        {sc.turnCount} turns
                      </span>
                    </div>
                    <div className="text-[0.95rem] font-semibold text-[var(--text)]">{sc.title}</div>
                    <div className="text-[0.76rem] text-[var(--muted)]"><BidiText text={sc.objective} /></div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : activeTab === "library" ? (
          <LibraryView
            dialectId={prefs.activeDialect}
            onInspectWord={(w) => setInspectWord(w)}
          />
        ) : activeTab === "chat" ? (
          <ChatView
            dialectId={prefs.activeDialect}
            scenarios={curriculum?.scenarios ?? []}
            onInspectWord={(w) => setInspectWord(w)}
          />
        ) : (
          <StatsView
            dialectId={prefs.activeDialect}
            onStartMistakes={() => void startSession({ mode: "mistakes", count: 12 })}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      {!activeSession && !activeScenarioId && (
        <nav className="mobile-tab-bar" aria-label="Main navigation">
          <div className="grid grid-cols-5 gap-1">
            {(
              [
                ["path", "Path", Compass],
                ["practice", "Practice", Zap],
                ["library", "Library", BookOpen],
                ["chat", "Tutor", Sparkles],
                ["stats", "Stats", BarChart3],
              ] as Array<[TabId, string, typeof Compass]>
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
              setInspectWord(null);
              setActiveTab(id);
            }}
                  className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-[12px] text-[10px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Grammar Card Modal */}
      {grammarPreview && (
        <div
          className="overlay-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setGrammarPreview(null)}
        >
          <div
            className="overlay-surface animate-fade-up max-h-[88dvh] w-full max-w-[38rem] overflow-y-auto rounded-[18px] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  Grammar Cheat Card
                </p>
                <h2 className="m-0 mt-0.5 text-[1.35rem] font-semibold">{grammarPreview.title}</h2>
              </div>
              <button type="button" onClick={() => setGrammarPreview(null)} className="icon-button">
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[0.84rem] leading-relaxed text-[var(--text-soft)]">
              {grammarPreview.summary}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {grammarPreview.rules.map((r, i) => (
                <div key={i} className="nateq-card p-3">
                  <div className="flex items-center justify-between gap-2 text-[0.8rem]">
                    <span className="font-semibold">{r.label}</span>
                    <code className="font-mono text-[11px] text-[var(--accent-strong)]">{r.pattern}</code>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="arabic-inline text-[1.25rem] font-semibold" lang="ar">
                      {r.exampleAr}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)]">{r.exampleTr}</span>
                  </div>
                  <div className="text-[0.75rem] text-[var(--text-soft)]/85">{r.exampleEn}</div>
                </div>
              ))}
            </div>
            {grammarPreview.pitfalls.length > 0 && (
              <div className="mt-4 rounded-[10px] border border-[var(--error-line)] bg-[var(--error-soft)] p-3 text-[0.78rem]">
                <strong className="mb-1 block text-[10px] uppercase tracking-wider text-[var(--error-strong)]">
                  Watch out
                </strong>
                <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--text-soft)]">
                  {grammarPreview.pitfalls.map((pit, i) => (
                    <li key={i}>{pit}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setGrammarPreview(null)} className="button button--primary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals & Reference Sheet */}
      <DialectModal
        open={dialectModalOpen}
        activeDialect={prefs.activeDialect}
        onSelect={(d) => void updatePrefs({ activeDialect: d })}
        onClose={() => setDialectModalOpen(false)}
      />
      <FontModal
        open={fontModalOpen}
        currentFont={prefs.arabicFont}
        onSelect={(f) => void updatePrefs({ arabicFont: f })}
        onClose={() => setFontModalOpen(false)}
      />
      <ReferenceSheet
        open={sheetOpen}
        initialTab={sheetTab}
        prefs={prefs}
        username={user.username}
        onUpdatePrefs={updatePrefs}
        onLogout={handleLogout}
        onClose={() => setSheetOpen(false)}
      />

      <WordInspector
        word={inspectWord}
        dialectId={prefs.activeDialect}
        onSelectWord={(next) => setInspectWord(next)}
        onClose={() => setInspectWord(null)}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--accent-line)] bg-[var(--bg-elevated)]/95 px-4 py-1.5 font-mono text-[12px] text-[var(--text)] shadow-xl sm:bottom-6 animate-fade-up">
          {toast}
        </div>
      )}
    </div>
  );
}
