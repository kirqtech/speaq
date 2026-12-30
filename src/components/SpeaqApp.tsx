"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  BarChart3,
  Compass,
  FlaskConical,
  Loader2,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { withClientTzHeaders } from "@/lib/date";
import { getTrackMeta, listLanguageMetas } from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";
import type { ExerciseItem } from "@/lib/engine/types";
import type { ContrastInterleavingDTO, EitCheckpointDTO } from "@/lib/types-curriculum";
import {
  ARABIC_SIZE_MAP,
  DEFAULT_PREFS,
  resolveReadinessMilestone,
  type AuthUserDTO,
  type UserPrefsDTO,
} from "@/lib/types-client";
import { AuthGate } from "./AuthGate";
import { aiFetch, clearStoredByokKey } from "@/lib/ai/client";
import { clearScriptTrainerStorage } from "@/lib/script-trainer/storage";
import { persistDialectPreference } from "@/lib/auth-client";
import { TTS_FALLBACK_EVENT, type TtsFallbackNoticeDetail } from "@/lib/audio/web-speech";
import { stopAllAppAudio } from "@/lib/audio/player";
import { unlockTactileAudio } from "@/lib/audio/tactile";
import { DailyRing } from "./DailyRing";
import { useBackGestureStack } from "@/hooks/useBackGestureStack";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui";
import {
  PathView,
  type CurriculumPayload,
  type GrammarNoteDTO,
  type LabToolId,
  type StartSessionParams,
  type TabId,
} from "./PathView";
import { TodayView } from "./TodayView";
import { WordInspector } from "./WordInspector";

function ViewLoadingFallback() {
  return (
    <div className="flex min-h-[16rem] items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
    </div>
  );
}

const ChatView = dynamic(
  () => import("./ChatView").then((m) => m.ChatView),
  { ssr: false, loading: ViewLoadingFallback }
);
const LabView = dynamic(
  () => import("./LabView").then((m) => m.LabView),
  { ssr: false, loading: ViewLoadingFallback }
);
const StatsView = dynamic(
  () => import("./StatsView").then((m) => m.StatsView),
  { ssr: false, loading: ViewLoadingFallback }
);
const NateqTypingTrainer = dynamic(
  () => import("./NateqTypingTrainer").then((m) => m.NateqTypingTrainer),
  { ssr: false, loading: ViewLoadingFallback }
);
const SessionPlayer = dynamic(
  () => import("./SessionPlayer").then((m) => m.SessionPlayer),
  { ssr: false, loading: ViewLoadingFallback }
);
const ScenarioPlayer = dynamic(
  () => import("./ScenarioPlayer").then((m) => m.ScenarioPlayer),
  { ssr: false, loading: ViewLoadingFallback }
);
const DialectModal = dynamic(
  () => import("./Modals").then((m) => m.DialectModal),
  { ssr: false, loading: () => null }
);
const FontModal = dynamic(
  () => import("./Modals").then((m) => m.FontModal),
  { ssr: false, loading: () => null }
);
const ReferenceSheet = dynamic(
  () => import("./Modals").then((m) => m.ReferenceSheet),
  { ssr: false, loading: () => null }
);
const ProfileModal = dynamic(
  () => import("./ProfileView").then((m) => m.ProfileModal),
  { ssr: false, loading: () => null }
);
const EitCheckpointView = dynamic(
  () => import("./EitCheckpointView").then((m) => m.EitCheckpointView),
  { ssr: false, loading: () => null }
);

interface ActiveSession {
  sessionId: string | null;
  title: string;
  dialectId: TrackId;
  mode: string;
  skillId?: string | null;
  unitId?: string | null;
  stageNumber?: number;
  lessonUnitNumber?: number | null;
  maxUnitNumber?: number;
  exercises: ExerciseItem[];
  grammarNote?: GrammarNoteDTO | null;
  interleaved?: boolean;
  contrastInterleaving?: ContrastInterleavingDTO | null;
  waveInfo?: {
    batch: number;
    totalBatches: number;
    introducedCount: number;
    totalInSkill: number;
    completesSkillStage1: boolean;
  } | null;
}

interface BossCallIntent {
  unitId?: string;
  nonce: number;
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
  { id: "progress", label: "Progress", mobileLabel: "Progress", icon: BarChart3 },
];

export function SpeaqApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authProbeOffline, setAuthProbeOffline] = useState(false);
  const [retryingAuth, setRetryingAuth] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [prefs, setPrefs] = useState<UserPrefsDTO>(DEFAULT_PREFS);
  const [prefsSynced, setPrefsSynced] = useState(false);
  const [curriculum, setCurriculum] = useState<CurriculumPayload | null>(null);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [labTool, setLabTool] = useState<LabToolId>("typing");
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const [bossCallIntent, setBossCallIntent] = useState<BossCallIntent | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [activeEit, setActiveEit] = useState<{
    checkpoint: EitCheckpointDTO;
    isPlacementShortcut: boolean;
  } | null>(null);
  const [startingMode, setStartingMode] = useState<string | null>(null);
  const [inspectWord, setInspectWord] = useState<string | null>(null);

  const [dialectModalOpen, setDialectModalOpen] = useState(false);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"legend" | "settings">("legend");
  const [sheetSection, setSheetSection] = useState<"byok" | undefined>(undefined);
  const [progressRefreshNonce, setProgressRefreshNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const curriculumAbortRef = useRef<AbortController | null>(null);
  const curriculumSeqRef = useRef(0);

  // Track visualViewport for soft-keyboard offset (--kb-offset / data-kb-open)
  useKeyboardOffset();

  // Unlock Web Audio tactile feedback reliably on first user tap (iOS Safari / PWA)
  useEffect(() => {
    const onFirstPointerDown = () => {
      unlockTactileAudio();
    };
    window.addEventListener("pointerdown", onFirstPointerDown, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstPointerDown);
    };
  }, []);

  // Manage LIFO history stack so Android/iOS swipe-back closes overlays cleanly
  useBackGestureStack([
    {
      id: "session",
      active: activeSession !== null,
      onClose: () => setActiveSession(null),
    },
    {
      id: "scenario",
      active: activeScenarioId !== null,
      onClose: () => setActiveScenarioId(null),
    },
    {
      id: "eit",
      active: activeEit !== null,
      onClose: () => setActiveEit(null),
    },
    {
      id: "dialect",
      active: dialectModalOpen,
      onClose: () => setDialectModalOpen(false),
    },
    {
      id: "font",
      active: fontModalOpen,
      onClose: () => setFontModalOpen(false),
    },
    {
      id: "profile",
      active: profileModalOpen,
      onClose: () => setProfileModalOpen(false),
    },
    {
      id: "sheet",
      active: sheetOpen,
      onClose: () => {
        setSheetOpen(false);
        setSheetSection(undefined);
      },
    },
    {
      id: "inspector",
      active: inspectWord !== null,
      onClose: () => setInspectWord(null),
    },
  ]);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const durationMs = msg.length > 60 ? 5000 : 2800;
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      curriculumAbortRef.current?.abort();
    };
  }, []);

  // Honor manifest.webmanifest shortcuts & URL query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const toolParam = params.get("tool");
    setActiveTab(parseInitialTab(tabParam, toolParam));
    setLabTool(parseInitialTool(toolParam));
  }, []);

  const navigateTab = useCallback(
    (tab: TabId, nextTool?: LabToolId, opts?: { preserveBossCall?: boolean }) => {
      setInspectWord(null);
      setActiveTab(tab);
      if (nextTool) setLabTool(nextTool);
      if (!opts?.preserveBossCall) {
        setBossCallIntent(null);
      }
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
    },
    []
  );

  // Sync HTML data attributes for flash-free dialect theme, font, Arabic size & reduced motion
  useEffect(() => {
    if (!authChecked) return;
    const html = document.documentElement;
    if (user && prefsSynced) {
      persistDialectPreference(prefs.activeDialect);
      try {
        localStorage.setItem("speaq_arabic_font", prefs.arabicFont);
        localStorage.setItem("speaq_arabic_size", prefs.arabicSize);
      } catch {
        // ignore storage errors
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

    // Keep browser/PWA status bar color synced to the active dialect's --bg
    const raf = window.requestAnimationFrame(() => {
      const bg = window.getComputedStyle(html).getPropertyValue("--bg").trim();
      if (!bg) return;
      let metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (!metaTheme) {
        metaTheme = document.createElement("meta");
        metaTheme.name = "theme-color";
        document.head.appendChild(metaTheme);
      }
      metaTheme.content = bg;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [authChecked, user, prefsSynced, prefs.activeDialect, prefs.arabicFont, prefs.arabicSize, prefs.reducedMotion]);

  // Allow decoupled components (e.g. LiveVoicePanel) to open Settings straight to a section
  useEffect(() => {
    const onOpenSettings = (event: Event) => {
      const detail = (event as CustomEvent<{ section?: "byok" }>).detail;
      setSheetTab("settings");
      setSheetSection(detail?.section);
      setSheetOpen(true);
    };
    window.addEventListener("speaq:open-settings", onOpenSettings);
    return () => window.removeEventListener("speaq:open-settings", onOpenSettings);
  }, []);

  // Show a calm one-time toast when TTS falls back to device voice (429 / unconfigured / error)
  useEffect(() => {
    const onFallback = (event: Event) => {
      const detail = (event as CustomEvent<TtsFallbackNoticeDetail>).detail;
      if (detail?.message) showToast(detail.message);
    };
    window.addEventListener(TTS_FALLBACK_EVENT, onFallback);
    return () => window.removeEventListener(TTS_FALLBACK_EVENT, onFallback);
  }, [showToast]);

  // Surface a calm reload affordance when a newer service worker takes control
  useEffect(() => {
    const onSwUpdated = () => setSwUpdateAvailable(true);
    window.addEventListener("speaq:sw-updated", onSwUpdated);
    return () => window.removeEventListener("speaq:sw-updated", onSwUpdated);
  }, []);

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

  const clearLocalSessionState = useCallback(() => {
    stopAllAppAudio();
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: "CLEAR_TTS_CACHE" });
    } catch {
      // ignore service worker messaging errors
    }
    clearStoredByokKey();
    clearScriptTrainerStorage();
    setUser(null);
    setPrefsSynced(false);
    setCurriculum(null);
    setSheetOpen(false);
  }, []);

  const loadCurriculum = useCallback(async (dialectOverride?: TrackId) => {
    curriculumAbortRef.current?.abort();
    const controller = new AbortController();
    curriculumAbortRef.current = controller;
    const seq = ++curriculumSeqRef.current;

    setLoadingCurriculum(true);
    try {
      const qs = dialectOverride ? `?dialect=${dialectOverride}` : "";
      const res = await fetch(`/api/curriculum${qs}`, {
        headers: withClientTzHeaders(),
        signal: controller.signal,
      });
      if (seq !== curriculumSeqRef.current) return;
      if (res.status === 401) {
        clearLocalSessionState();
        return;
      }
      const data = (await res.json()) as CurriculumPayload;
      if (seq !== curriculumSeqRef.current) return;
      if (res.ok) {
        setCurriculum(data);
        if (data.prefs) {
          setPrefs(data.prefs);
          setPrefsSynced(true);
        }
        setExpandedUnitId((prev) => {
          if (prev && data.units.some((u) => u.id === prev)) return prev;
          const firstIncomplete =
            data.units.find((u) => u.unlocked && u.progressPct < 100) ??
            data.units.find((u) => u.progressPct < 100) ??
            data.units[0];
          return firstIncomplete?.id ?? null;
        });
      } else {
        showToast("Couldn't load your curriculum right now.");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (seq !== curriculumSeqRef.current) return;
      showToast("Network error loading curriculum.");
    } finally {
      if (seq === curriculumSeqRef.current) {
        setLoadingCurriculum(false);
      }
    }
  }, [clearLocalSessionState, showToast]);

  const probeSession = useCallback(async () => {
    setRetryingAuth(true);
    try {
      const res = await fetch("/api/auth/me");
      if (res.status === 503) {
        setAuthProbeOffline(true);
        return;
      }
      setAuthProbeOffline(false);
      if (res.ok) {
        const d = await res.json();
        if (d?.user) {
          setUser(d.user);
          if (d.prefs) {
            setPrefs(d.prefs);
            setPrefsSynced(true);
          }
          void loadCurriculum(d.prefs?.activeDialect);
        }
      }
    } catch {
      setAuthProbeOffline(true);
    } finally {
      setRetryingAuth(false);
      setAuthChecked(true);
    }
  }, [loadCurriculum]);

  useEffect(() => {
    void probeSession();
  }, [probeSession]);

  useEffect(() => {
    if (!authProbeOffline) return;
    const onOnline = () => {
      void probeSession();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [authProbeOffline, probeSession]);

  const updatePrefs = async (patch: Partial<UserPrefsDTO>) => {
    const previousPatch: Partial<UserPrefsDTO> = {};
    setPrefs((prev) => {
      for (const key of Object.keys(patch) as Array<keyof UserPrefsDTO>) {
        (previousPatch as Record<string, unknown>)[key] = prev[key];
      }
      return { ...prev, ...patch };
    });

    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        setPrefs((prev) => ({ ...prev, ...previousPatch }));
        showToast("Couldn't save setting — try again.");
        return;
      }
      if (patch.activeDialect) {
        setExpandedUnitId(null);
        setBossCallIntent(null);
        setActiveSession(null);
        setActiveScenarioId(null);
        showToast(`Switched to ${getTrackMeta(patch.activeDialect).name}`);
        void loadCurriculum(patch.activeDialect);
      }
    } catch {
      setPrefs((prev) => ({ ...prev, ...previousPatch }));
      showToast("Couldn't save setting — try again.");
    }
  };

  const updateDisplayName = async (next: string | null): Promise<boolean> => {
    if (!user) return false;
    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: next }),
      });
      if (!res.ok) {
        showToast("Couldn't update display name.");
        return false;
      }
      const data = (await res.json()) as { displayName?: string };
      setUser((prev) =>
        prev ? { ...prev, displayName: data.displayName ?? prev.username } : prev
      );
      return true;
    } catch {
      showToast("Network error updating display name.");
      return false;
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        showToast("Couldn't sign out — try again.");
        return;
      }
    } catch {
      showToast("Network error signing out — try again.");
      return;
    }
    clearLocalSessionState();
    setBossCallIntent(null);
    setActiveSession(null);
    setActiveScenarioId(null);
  };

  const startSession = async (params: StartSessionParams) => {
    setStartingMode(params.skillId ?? params.unitId ?? params.mode);
    try {
      const res = await fetch("/api/session/start", {
        method: "POST",
        headers: withClientTzHeaders({ "Content-Type": "application/json" }),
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
    } catch {
      showToast("Network error starting session.");
    } finally {
      setStartingMode(null);
    }
  };

  const startAiAdaptiveLesson = async () => {
    setStartingMode("ai_custom");
    try {
      const res = await aiFetch("/api/ai/adaptive-lesson", {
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
    } catch {
      showToast("Network error starting AI lesson.");
    } finally {
      setStartingMode(null);
    }
  };

  const handleStartBossCall = useCallback(
    (unitId?: string) => {
      setBossCallIntent({ unitId, nonce: Date.now() });
      navigateTab("converse", undefined, { preserveBossCall: true });
    },
    [navigateTab]
  );

  const hasOpenModal =
    dialectModalOpen ||
    fontModalOpen ||
    sheetOpen ||
    profileModalOpen ||
    activeEit !== null ||
    inspectWord !== null;
  const pullToRefreshEnabled = Boolean(
    user && !activeSession && !activeScenarioId && !hasOpenModal
  );

  const handlePullRefresh = useCallback(async () => {
    if (activeTab === "progress") {
      setProgressRefreshNonce((n) => n + 1);
    }
    await loadCurriculum(prefs.activeDialect);
  }, [activeTab, loadCurriculum, prefs.activeDialect]);

  const pullToRefresh = usePullToRefresh({
    onRefresh: handlePullRefresh,
    enabled: pullToRefreshEnabled,
  });

  if (!authChecked) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (!user && authProbeOffline) {
    return (
      <div className="app-shell flex min-h-[100dvh] items-center justify-center py-8">
        <div className="surface-card mx-auto flex w-full max-w-[24rem] flex-col items-center gap-3 p-6 text-center">
          <img
            src="/icons/favicon.svg"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 rounded-[10px]"
          />
          <h1 className="font-display-serif m-0 text-[1.35rem] font-medium text-[var(--text)]">
            You&apos;re offline
          </h1>
          <p className="m-0 text-[0.86rem] leading-relaxed text-[var(--muted)]">
            Reconnect to sync your progress and load your next session.
          </p>
          <div className="mt-1 flex w-full flex-col gap-2">
            <button
              type="button"
              disabled={retryingAuth}
              onClick={() => void probeSession()}
              className="button button--primary min-h-[44px] w-full"
            >
              {retryingAuth ? <Loader2 className="h-4 w-4 animate-spin" /> : "Retry connection"}
            </button>
            <button
              type="button"
              onClick={() => setAuthProbeOffline(false)}
              className="button button--ghost min-h-[44px] w-full"
            >
              Go to sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        onSuccess={(u, registeredDialect) => {
          if (registeredDialect) {
            setPrefs((prev) => ({ ...prev, activeDialect: registeredDialect }));
            setPrefsSynced(true);
          } else {
            setPrefsSynced(false);
          }
          setUser(u);
          void loadCurriculum(registeredDialect);
        }}
      />
    );
  }

  const meta = getTrackMeta(prefs.activeDialect);
  const hasMultipleLanguages = listLanguageMetas().length > 1;
  const hasDisplayFading = meta.features.hasHarakatFading;
  const hasNateqSync = meta.features.hasNateqSync;
  const summary = curriculum?.summary;
  const dueCount = summary?.dueCount ?? 0;
  const dueBadgeText = dueCount > 99 ? "99+" : String(dueCount);
  const targetCefr = prefs.targetCefr ?? "A2";
  const headerCefrLabel = summary
    ? resolveReadinessMilestone(targetCefr, summary).level
    : "A1";
  const inFocusMode = Boolean(activeSession || activeScenarioId);

  return (
    <div className="app-shell">
      <PullToRefreshIndicator
        state={pullToRefresh.state}
        pullDistance={pullToRefresh.pullDistance}
        progress={pullToRefresh.progress}
        reducedMotion={pullToRefresh.reducedMotion}
      />
      {/* Header — calm 52px bar on mobile, balanced segmented tabs on desktop */}
      <header className="site-header h-[52px] py-0 md:h-auto md:py-[1.15rem] md:pb-[0.9rem]">
        <button
          type="button"
          onClick={() => {
            setActiveSession(null);
            setActiveScenarioId(null);
            navigateTab("today");
          }}
          className="brand min-h-[44px] min-w-0 shrink-0 border-0 bg-transparent p-0 text-left"
          aria-label="Speaq home"
        >
          <img
            src="/icons/favicon.svg"
            alt=""
            width={30}
            height={30}
            className="h-[28px] w-[28px] shrink-0 rounded-[9px] min-[375px]:h-[30px] min-[375px]:w-[30px] md:h-8 md:w-8"
          />
          <span className="brand-text border-l-0 pl-0 sm:border-l sm:pl-[0.72rem]">
            <span className="brand-name text-[0.82rem] min-[375px]:text-[0.88rem]">speaq</span>
            <span className="brand-subtitle hidden sm:block">
              {meta.shortName.toLowerCase()} · {headerCefrLabel.toLowerCase()}
            </span>
          </span>
        </button>

        {!inFocusMode && (
          <nav
            className="mode-tabs hidden md:inline-flex"
            role="tablist"
            aria-label="Main navigation"
          >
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
                  {id === "today" && dueCount > 0 && (
                    <span
                      aria-label={`${dueCount} due`}
                      className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums text-[var(--ink-on-accent)]"
                    >
                      {dueBadgeText}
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
            className="glass-pill min-h-[44px] gap-1.5 px-2.5 sm:min-h-[40px] min-[375px]:gap-[0.46rem] min-[375px]:px-3"
            title={hasMultipleLanguages ? "Switch language (Alt+D)" : "Switch dialect (Alt+D)"}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: meta.accent }}
            />
            <span className="max-w-[4.2rem] truncate min-[375px]:max-w-[5.4rem] sm:max-w-[7rem]">
              {meta.shortName}
            </span>
          </button>

          <span className={activeTab === "today" ? "hidden lg:inline-flex" : "inline-flex shrink-0"}>
            <DailyRing
              count={summary?.todayCards ?? 0}
              goal={summary?.todayGoal ?? prefs.dailyGoalCards}
              size={20}
              className="h-11 w-11 sm:h-10 sm:w-10"
              onClick={() => navigateTab("progress")}
            />
          </span>

          {hasDisplayFading && (
            <button
              type="button"
              onClick={() => setFontModalOpen(true)}
              className="icon-button hidden sm:inline-grid"
              title="Arabic typeface"
              aria-label="Arabic typeface"
            >
              <span className="font-serif text-[0.8rem] font-semibold text-[var(--accent)]">Aa</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSheetTab("legend");
              setSheetSection(undefined);
              setSheetOpen(true);
            }}
            className="icon-button hidden lg:inline-grid"
            title="Cheat sheet (? or F1)"
            aria-label="Cheat sheet"
          >
            <span className="text-[0.82rem] font-medium">?</span>
          </button>

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="icon-button hidden sm:inline-grid"
            title="Profile & Following"
            aria-label="Profile & Following"
          >
            <User className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSheetTab("settings");
              setSheetSection(undefined);
              setSheetOpen(true);
            }}
            className="icon-button h-11 w-11 shrink-0 sm:h-10 sm:w-10"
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
          hasNateqSync &&
          (activeSession.mode === "nateq_drill" || activeSession.mode === "reading_plain") ? (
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
              lessonUnitNumber={activeSession.lessonUnitNumber}
              maxUnitNumber={activeSession.maxUnitNumber}
              exercises={activeSession.exercises}
              grammarNote={activeSession.grammarNote}
              waveInfo={activeSession.waveInfo}
              interleaved={activeSession.interleaved}
              contrastInterleaving={activeSession.contrastInterleaving}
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
          <div className="lesson-stage mx-auto mt-6 flex max-w-[28rem] flex-col items-center gap-3 p-8 text-center">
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
            displayName={user.displayName}
            username={user.username}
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
            onOpenEitCheckpoint={(checkpoint, opts) =>
              setActiveEit({
                checkpoint,
                isPlacementShortcut: Boolean(opts?.isPlacementShortcut),
              })
            }
          />
        ) : activeTab === "converse" ? (
          <ChatView
            key={bossCallIntent ? `boss-${bossCallIntent.nonce}` : "talk"}
            dialectId={prefs.activeDialect}
            scenarios={curriculum.scenarios}
            activeUnitId={bossCallIntent?.unitId}
            forceBossCall={Boolean(bossCallIntent)}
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
            refreshNonce={progressRefreshNonce}
            onStartMistakes={() => void startSession({ mode: "mistakes", count: 12 })}
          />
        )}
      </main>

      {/* Mobile 5-Tab Bottom Bar */}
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
                  className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[14px] text-[10.5px] font-medium transition-all duration-200 ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "text-[var(--muted)] hover:text-[var(--text-soft)]"
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    <Icon className="h-[18px] w-[18px]" />
                    {id === "today" && dueCount > 0 && (
                      <span
                        aria-label={`${dueCount} due`}
                        className="absolute -top-1.5 -right-2.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-semibold leading-none tabular-nums text-[var(--ink-on-accent)] shadow-sm"
                      >
                        {dueBadgeText}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate px-0.5">{mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals & Reference Sheet (mount lazily on first open) */}
      {dialectModalOpen && (
        <DialectModal
          open={dialectModalOpen}
          activeDialect={prefs.activeDialect}
          onSelect={(d) => void updatePrefs({ activeDialect: d })}
          onClose={() => setDialectModalOpen(false)}
        />
      )}
      {hasDisplayFading && fontModalOpen && (
        <FontModal
          open={fontModalOpen}
          currentFont={prefs.arabicFont}
          onSelect={(f) => void updatePrefs({ arabicFont: f })}
          onClose={() => setFontModalOpen(false)}
        />
      )}
      {sheetOpen && (
        <ReferenceSheet
          open={sheetOpen}
          initialTab={sheetTab}
          initialSection={sheetSection}
          prefs={prefs}
          username={user.username}
          displayName={user.displayName}
          onUpdatePrefs={updatePrefs}
          onUpdateDisplayName={updateDisplayName}
          onOpenProfile={() => setProfileModalOpen(true)}
          onLogout={handleLogout}
          onAccountDeleted={() => {
            clearLocalSessionState();
            showToast("Account deleted.");
          }}
          onClose={() => {
            setSheetOpen(false);
            setSheetSection(undefined);
          }}
        />
      )}
      {profileModalOpen && (
        <ProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          onDisplayNameSynced={(nextName) =>
            setUser((prev) => (prev ? { ...prev, displayName: nextName } : prev))
          }
        />
      )}
      {activeEit && (
        <EitCheckpointView
          open={Boolean(activeEit)}
          checkpoint={activeEit.checkpoint}
          isPlacementShortcut={activeEit.isPlacementShortcut}
          reducedMotion={prefs.reducedMotion}
          onClose={() => setActiveEit(null)}
          onCompleted={() => void loadCurriculum(prefs.activeDialect)}
        />
      )}

      <WordInspector
        word={inspectWord}
        dialectId={prefs.activeDialect}
        onSelectWord={(next) => setInspectWord(next)}
        onClose={() => setInspectWord(null)}
      />

      {/* Service Worker update toast (calm, non-disruptive) */}
      {swUpdateAvailable && !toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-[var(--accent-line)] bg-[var(--panel-raised)] py-1.5 pl-4 pr-1.5 text-[12.5px] font-medium text-[var(--text)] shadow-2xl md:bottom-6"
        >
          <span className="leading-snug">Update ready</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] shrink-0 touch-manipulation items-center rounded-xl bg-[var(--accent-soft)] px-3 text-[12px] font-semibold text-[var(--accent-strong)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ink-on-accent)]"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={() => setSwUpdateAvailable(false)}
            aria-label="Dismiss update notice"
            className="inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-2xl border border-[var(--accent-line)] bg-[var(--panel-raised)] py-1.5 pl-4 pr-1.5 text-[12.5px] font-medium text-[var(--text)] shadow-2xl md:bottom-6"
        >
          <span className="leading-snug">{toast}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
