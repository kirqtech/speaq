"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Compass,
  FlaskConical,
  Loader2,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import type { ExerciseItem } from "@/lib/engine/types";
import {
  ARABIC_SIZE_MAP,
  DEFAULT_PREFS,
  DIALECT_META,
  type AuthUserDTO,
  type UserPrefsDTO,
} from "@/lib/types-client";
import { AuthGate } from "./AuthGate";
import { ChatView } from "./ChatView";
import { DailyRing } from "./DailyRing";
import { LabView } from "./LabView";
import { DialectModal, FontModal, ReferenceSheet } from "./Modals";
import { NateqTypingTrainer } from "./NateqTypingTrainer";
import {
  PathView,
  type CurriculumPayload,
  type GrammarNoteDTO,
  type LabToolId,
  type StartSessionParams,
  type TabId,
} from "./PathView";
import { ScenarioPlayer } from "./ScenarioPlayer";
import { SessionPlayer } from "./SessionPlayer";
import { StatsView } from "./StatsView";
import { TodayView } from "./TodayView";
import { WordInspector } from "./WordInspector";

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

const VALID_TOOLS = new Set<LabToolId>([
  "typing",
  "scenarios",
  "passages",
  "verbs",
  "roots",
  "contrast",
]);

function parseInitialTab(rawTab: string | null, rawTool: string | null): TabId {
  if (rawTab === "today") return "today";
  if (rawTab === "path") return "path";
  if (rawTab === "converse" || rawTab === "chat") return "converse";
  if (rawTab === "lab" || rawTab === "practice" || rawTab === "library") return "lab";
  if (rawTab === "progress" || rawTab === "stats") return "progress";
  if (rawTool && VALID_TOOLS.has(rawTool as LabToolId)) return "lab";
  return "today";
}

function parseInitialTool(rawTool: string | null): LabToolId {
  if (rawTool && VALID_TOOLS.has(rawTool as LabToolId)) return rawTool as LabToolId;
  return "typing";
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof Compass;
}> = [
  { id: "today", label: "Today", mobileLabel: "Today", icon: Sparkles },
  { id: "path", label: "Path", mobileLabel: "Path", icon: Compass },
  { id: "converse", label: "Talk", mobileLabel: "Talk", icon: MessageSquare },
  { id: "lab", label: "Lab", mobileLabel: "Lab", icon: FlaskConical },
  { id: "progress", label: "Progress", mobileLabel: "Stats", icon: BarChart3 },
];

export function SpeaqApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [prefs, setPrefs] = useState<UserPrefsDTO>(DEFAULT_PREFS);
  const [curriculum, setCurriculum] = useState<CurriculumPayload | null>(null);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [labTool, setLabTool] = useState<LabToolId>("typing");
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const [bossCallUnitId, setBossCallUnitId] = useState<string | undefined>(undefined);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [startingMode, setStartingMode] = useState<string | null>(null);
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

  // Honor manifest.webmanifest shortcuts & URL query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const toolParam = params.get("tool");
    setActiveTab(parseInitialTab(tabParam, toolParam));
    setLabTool(parseInitialTool(toolParam));
  }, []);

  const navigateTab = useCallback((tab: TabId, nextTool?: LabToolId) => {
    setInspectWord(null);
    setActiveTab(tab);
    if (nextTool) setLabTool(nextTool);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      if (tab === "lab" && nextTool) {
        url.searchParams.set("tool", nextTool);
      } else if (tab !== "lab") {
        url.searchParams.delete("tool");
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    } catch {
      // ignore history errors
    }
  }, []);

  // Sync HTML data attributes for flash-free dialect theme, font, Arabic size & reduced motion
  useEffect(() => {
    if (!authChecked) return;
    const html = document.documentElement;
    if (user) {
      html.setAttribute("data-dialect", prefs.activeDialect);
      try {
        localStorage.setItem("speaq_dialect", prefs.activeDialect);
        document.cookie = `speaq_dialect=${prefs.activeDialect}; max-age=31536000; path=/; samesite=lax`;
      } catch {
        // ignore storage errors in private browsing
      }
    }
    html.classList.remove("font-modern", "font-classical", "font-display");
    html.classList.add(`font-${prefs.arabicFont}`);
    const sz = ARABIC_SIZE_MAP[prefs.arabicSize] ?? ARABIC_SIZE_MAP.M!;
    html.style.setProperty("--arabic-sample-size", sz);

    if (prefs.reducedMotion) {
      html.setAttribute("data-reduced-motion", "true");
      html.classList.add("reduced-motion");
    } else {
      html.removeAttribute("data-reduced-motion");
      html.classList.remove("reduced-motion");
    }
  }, [authChecked, user, prefs.activeDialect, prefs.arabicFont, prefs.arabicSize, prefs.reducedMotion]);

  // Global keyboard shortcuts (Alt+D, Ctrl+K, F1, ?)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.altKey && e.key.toLowerCase() === "d") ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")
      ) {
        e.preventDefault();
        setDialectModalOpen((v) => !v);
        return;
      }
      if (e.key === "F1" && !activeSession) {
        e.preventDefault();
        setSheetTab("legend");
        setSheetOpen(true);
        return;
      }
      if (
        e.key === "?" &&
        !activeSession &&
        !activeScenarioId &&
        !dialectModalOpen &&
        !fontModalOpen
      ) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        setSheetTab("legend");
        setSheetOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSession, activeScenarioId, dialectModalOpen, fontModalOpen]);

  const loadCurriculum = useCallback(
    async (dialectOverride?: DialectId) => {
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
          setExpandedUnitId((prev) => {
            if (prev && data.units.some((u) => u.id === prev)) return prev;
            const firstIncomplete =
              data.units.find((u) => u.unlocked && u.progressPct < 100) ??
              data.units.find((u) => u.progressPct < 100) ??
              data.units[0];
            return firstIncomplete?.id ?? null;
          });
        }
      } finally {
        setLoadingCurriculum(false);
      }
    },
    []
  );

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
  }, [loadCurriculum]);

  const updatePrefs = async (patch: Partial<UserPrefsDTO>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok && patch.activeDialect) {
      setExpandedUnitId(null);
      setBossCallUnitId(undefined);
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

  const startSession = async (params: StartSessionParams) => {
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

  const handleStartBossCall = useCallback(
    (unitId?: string) => {
      if (unitId) setBossCallUnitId(unitId);
      navigateTab("converse");
    },
    [navigateTab]
  );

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
  const targetCefr = prefs.targetCefr ?? "A2";
  const inFocusMode = Boolean(activeSession || activeScenarioId);
  const resolvedUnitId = bossCallUnitId ?? expandedUnitId ?? curriculum?.units[0]?.id;

  return (
    <div className="app-shell">
      {/* Crisp Top Header — compact on 412px Android, segmented tabs on desktop */}
      <header className="site-header">
        <button
          type="button"
          onClick={() => {
            setActiveSession(null);
            setActiveScenarioId(null);
            navigateTab("today");
          }}
          className="brand shrink-0 border-0 bg-transparent p-0 text-left"
        >
          <img
            src="/icons/favicon.svg"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-[9px]"
          />
          <span className="brand-text">
            <span className="brand-name">speaq</span>
            <span className="brand-subtitle hidden sm:block">
              {meta.shortName.toLowerCase()} · {targetCefr.toLowerCase()}
            </span>
          </span>
        </button>

        {!inFocusMode && (
          <nav className="mode-tabs hidden md:inline-flex" role="tablist" aria-label="Main navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => navigateTab(id)}
                  className={`mode-tab ${active ? "is-active" : ""}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {id === "today" && (summary?.dueCount ?? 0) > 0 && (
                    <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-black">
                      {summary?.dueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        <div className="header-actions shrink-0">
          <button
            type="button"
            onClick={() => setDialectModalOpen(true)}
            className="glass-pill min-h-[38px]"
            title="Switch dialect (Alt+D or Ctrl+K)"
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: meta.accent }}
            />
            <span className="max-w-[5.2rem] truncate sm:max-w-[7rem]">{meta.shortName}</span>
            <kbd className="hidden lg:inline">Alt+D</kbd>
          </button>

          <DailyRing
            count={summary?.todayCards ?? 0}
            goal={summary?.todayGoal ?? prefs.dailyGoalCards}
            onClick={() => navigateTab("progress")}
          />

          <button
            type="button"
            onClick={() => setFontModalOpen(true)}
            className="icon-button hidden sm:inline-grid"
            title="Arabic typeface"
            aria-label="Arabic typeface"
          >
            <span className="font-serif text-[0.8rem] font-semibold text-[var(--accent)]">Aa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetTab("legend");
              setSheetOpen(true);
            }}
            className="icon-button hidden lg:inline-grid"
            title="Cheat sheet (? or F1)"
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

      {/* Main Content */}
      <main className={`main-content flex-1 ${inFocusMode ? "pb-6" : "main-pb-mobile"}`}>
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
        ) : !curriculum ? (
          <div className="nateq-stage mx-auto flex max-w-[28rem] flex-col items-center gap-3 p-8 text-center">
            <p className="m-0 text-[0.88rem] text-[var(--text-soft)]">
              Could not load your curriculum right now.
            </p>
            <button
              type="button"
              onClick={() => void loadCurriculum(prefs.activeDialect)}
              className="button button--primary min-h-[44px]"
            >
              Retry
            </button>
          </div>
        ) : activeTab === "today" ? (
          <TodayView
            curriculum={curriculum}
            activeDialect={prefs.activeDialect}
            expandedUnitId={expandedUnitId}
            targetCefr={targetCefr}
            startingMode={startingMode}
            onStartSession={(p) => void startSession(p)}
            onStartBossCall={handleStartBossCall}
            onOpenTabPath={() => navigateTab("path")}
            onOpenTabProgress={() => navigateTab("progress")}
            onSwitchDialect={(d) => void updatePrefs({ activeDialect: d })}
          />
        ) : activeTab === "path" ? (
          <PathView
            curriculum={curriculum}
            expandedUnitId={expandedUnitId}
            startingMode={startingMode}
            targetCefr={targetCefr}
            onToggleUnit={setExpandedUnitId}
            onStartSession={(p) => void startSession(p)}
            onStartAiAdaptiveLesson={() => void startAiAdaptiveLesson()}
            onStartBossCall={handleStartBossCall}
          />
        ) : activeTab === "converse" ? (
          <ChatView
            dialectId={prefs.activeDialect}
            scenarios={curriculum.scenarios}
            activeUnitId={resolvedUnitId}
            units={curriculum.units.map((u) => ({
              id: u.id,
              unitNumber: u.unitNumber,
              title: u.title,
            }))}
            onInspectWord={(w) => setInspectWord(w)}
          />
        ) : activeTab === "lab" ? (
          <LabView
            dialectId={prefs.activeDialect}
            curriculum={curriculum}
            initialTool={labTool}
            startingMode={startingMode}
            onStartSession={(p) => void startSession(p)}
            onStartAiAdaptiveLesson={() => void startAiAdaptiveLesson()}
            onStartScenario={(id) => setActiveScenarioId(id)}
            onInspectWord={(w) => setInspectWord(w)}
          />
        ) : (
          <StatsView
            dialectId={prefs.activeDialect}
            onStartMistakes={() => void startSession({ mode: "mistakes", count: 12 })}
          />
        )}
      </main>

      {/* Mobile 5-Tab Bottom Bar (>= 56px touch height, hidden in focus/session mode) */}
      {!inFocusMode && (
        <nav className="mobile-tab-bar" aria-label="Main navigation">
          <div className="grid grid-cols-5 gap-1">
            {NAV_ITEMS.map(({ id, mobileLabel, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => navigateTab(id)}
                  className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[14px] text-[10.5px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {active && (
                    <span
                      className="absolute top-1 h-[3px] w-5 rounded-full"
                      style={{ background: "var(--accent)" }}
                    />
                  )}
                  <Icon className="h-[18px] w-[18px]" />
                  <span>{mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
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
        <div className="animate-fade-up fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--accent-line)] bg-[var(--bg-elevated)]/95 px-4 py-1.5 font-mono text-[12px] text-[var(--text)] shadow-xl md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
