"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Volume2 } from "lucide-react";
import { Unit00Preview } from "@/components/Unit00Preview";
import {
  canUseWebSpeech,
  speakWithWebSpeech,
  stopWebSpeech,
} from "@/lib/audio/web-speech";
import {
  markHasSignedIn,
  parseDialectId,
  persistDialectPreference,
  readHasSignedIn,
  type AuthMode,
} from "@/lib/auth-client";
import {
  DEFAULT_TRACK_ID,
  getPackForTrack,
  getTrackMeta,
  listLanguages,
  listTracks,
} from "@/lib/languages/registry";
import type { LanguageId, TrackId } from "@/lib/languages/types";
import type { AuthUserDTO } from "@/lib/types-client";

interface AuthGateProps {
  onSuccess: (user: AuthUserDTO, registeredDialect?: TrackId) => void;
}

const GITHUB_REPO_URL = "https://github.com/kirqtech/speaq";

const TRACK_PREVIEW_SAMPLES: Record<
  string,
  {
    pillLabel: string;
    region: string;
    voiceLabel: string;
    dotColor: string;
    sampleNative: string;
    sampleTr: string;
    sampleEn: string;
    accentNote: string;
    heroGreeting: string;
    heroLang: string;
    heroDir: "rtl" | "ltr";
  }
> = {
  algerian: {
    pillLabel: "Algiers · Darja",
    region: "Algiers",
    voiceLabel: "Algiers Darja",
    dotColor: "#df7d54",
    sampleNative: "وَاشْ رَاكْ اليُوم؟ كُلْشِي لَابَاسْ؟",
    sampleTr: "wach rak el-youm? koulchi labas?",
    sampleEn: "How are you today? Everything good?",
    accentNote: "Warm Casbah espresso & terracotta",
    heroGreeting: "أَهْلًا وَسَهْلًا",
    heroLang: "ar",
    heroDir: "rtl",
  },
  shami: {
    pillLabel: "Damascus · Beirut",
    region: "Levantine",
    voiceLabel: "Levantine Shami",
    dotColor: "#1ea67a",
    sampleNative: "كِيفَكْ اليَوْم؟ كِلّو تَمَام؟",
    sampleTr: "kifak il-yom? killo tamam?",
    sampleEn: "How are you today? All good?",
    accentNote: "Damascus walnut & cedar emerald",
    heroGreeting: "أَهْلًا وَسَهْلًا",
    heroLang: "ar",
    heroDir: "rtl",
  },
  german: {
    pillLabel: "German",
    region: "Everyday",
    voiceLabel: "Spoken German",
    dotColor: "#cfae62",
    sampleNative: "Wie geht's? Alles klar bei dir?",
    sampleTr: "contraction geht's · casual du",
    sampleEn: "How's it going? All good with you?",
    accentNote: "Warm graphite & brass",
    heroGreeting: "Hallo & willkommen",
    heroLang: "de-DE",
    heroDir: "ltr",
  },
  bulgarian: {
    pillLabel: "Bulgarian",
    region: "Sofia",
    voiceLabel: "Spoken Bulgarian",
    dotColor: "#5ca37e",
    sampleNative: "Здравей! Как си? Всичко е наред?",
    sampleTr: "zdravey! kak si? vsichko e nared?",
    sampleEn: "Hi! How are you? Everything fine?",
    accentNote: "Forest slate & Balkan sage",
    heroGreeting: "Добре дошли",
    heroLang: "bg-BG",
    heroDir: "ltr",
  },
  lithuanian: {
    pillLabel: "Lithuanian",
    region: "Vilnius",
    voiceLabel: "Spoken Lithuanian",
    dotColor: "#d89c46",
    sampleNative: "Labas! Kaip sekasi? Galima kavos?",
    sampleTr: "ą č ę ė į š ų ū ž · genitive kavos",
    sampleEn: "Hi! How's it going? Can I have a coffee?",
    accentNote: "Baltic obsidian & amber",
    heroGreeting: "Sveiki atvykę",
    heroLang: "lt-LT",
    heroDir: "ltr",
  },
};

function getTrackPreview(trackId: TrackId) {
  const custom = TRACK_PREVIEW_SAMPLES[trackId];
  if (custom) return custom;
  const meta = getTrackMeta(trackId);
  const pack = getPackForTrack(trackId);
  return {
    pillLabel: meta.shortName,
    region: meta.region,
    voiceLabel: meta.name,
    dotColor: meta.accent,
    sampleNative: meta.nativeName,
    sampleTr: meta.region,
    sampleEn: meta.description,
    accentNote: meta.regionDefault,
    heroGreeting: meta.nativeName,
    heroLang: meta.tts.htmlLang,
    heroDir: pack.dir,
  };
}

export function AuthGate({ onSuccess }: AuthGateProps) {
  const languages = listLanguages();
  const tracks = listTracks();
  const [mode, setMode] = useState<AuthMode>("register");
  const [previewDialect, setPreviewDialect] = useState<TrackId>(DEFAULT_TRACK_ID);
  const [showUnitPreview, setShowUnitPreview] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const playbackIdRef = useRef(0);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const returnFocusTargetRef = useRef<"preview" | "username" | null>(null);

  const stopPreviewAudio = useCallback(() => {
    playbackIdRef.current += 1;
    stopWebSpeech();
    setIsPlayingPreview(false);
  }, []);

  useEffect(() => {
    if (readHasSignedIn()) {
      setMode("login");
    }
    const current = parseDialectId(document.documentElement.getAttribute("data-dialect"));
    const initialDialect: TrackId = current ?? DEFAULT_TRACK_ID;
    setPreviewDialect(initialDialect);
    persistDialectPreference(initialDialect);
    setSpeechSupported(canUseWebSpeech());

    return () => {
      playbackIdRef.current += 1;
      stopWebSpeech();
    };
  }, []);

  const selectPreviewDialect = (dialect: TrackId) => {
    stopPreviewAudio();
    setPreviewDialect(dialect);
    persistDialectPreference(dialect);
  };

  useEffect(() => {
    if (showUnitPreview || !returnFocusTargetRef.current) return;
    const target = returnFocusTargetRef.current;
    returnFocusTargetRef.current = null;
    if (target === "username") {
      usernameInputRef.current?.focus();
    } else {
      previewTriggerRef.current?.focus();
    }
  }, [showUnitPreview]);

  const openUnitPreview = () => {
    stopPreviewAudio();
    setShowUnitPreview(true);
  };

  const closeUnitPreview = useCallback(() => {
    returnFocusTargetRef.current = "preview";
    setShowUnitPreview(false);
  }, []);

  const createAccountFromPreview = () => {
    setMode("register");
    setError(null);
    returnFocusTargetRef.current = "username";
    setShowUnitPreview(false);
  };

  const activePack = getPackForTrack(previewDialect);
  const activeLanguageId: LanguageId = activePack.id;
  const activeTrackMeta = getTrackMeta(previewDialect);
  const sample = getTrackPreview(previewDialect);
  const isArabicPreview = activePack.id === "arabic";
  const canOpenUnit00Preview = true;

  const togglePreviewAudio = useCallback(() => {
    if (isPlayingPreview) {
      stopPreviewAudio();
      return;
    }

    const playbackId = ++playbackIdRef.current;
    stopWebSpeech();
    const { started } = speakWithWebSpeech({
      text: sample.sampleNative,
      dialectId: previewDialect,
      onStart: () => {
        if (playbackIdRef.current === playbackId) {
          setIsPlayingPreview(true);
        }
      },
      onEnd: () => {
        if (playbackIdRef.current === playbackId) {
          setIsPlayingPreview(false);
        }
      },
      onError: () => {
        if (playbackIdRef.current === playbackId) {
          setIsPlayingPreview(false);
        }
      },
    });
    if (!started && playbackIdRef.current === playbackId) {
      setIsPlayingPreview(false);
    }
  }, [isPlayingPreview, previewDialect, sample.sampleNative, stopPreviewAudio]);

  const previewAudioLabel = isPlayingPreview
    ? `Stop greeting preview in ${sample.voiceLabel}`
    : `Listen to greeting preview in ${sample.voiceLabel}`;

  const previewListenButton = speechSupported ? (
    <button
      type="button"
      onClick={togglePreviewAudio}
      aria-label={previewAudioLabel}
      aria-pressed={isPlayingPreview}
      title={previewAudioLabel}
      data-state={isPlayingPreview ? "playing" : "idle"}
      className={`relative inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full border transition-all duration-150 active:scale-95 sm:h-9 sm:w-9 ${
        isPlayingPreview
          ? "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)] shadow-[0_0_0_3px_var(--voice-soft)]"
          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--voice-line)] hover:bg-[var(--panel-raised)] hover:text-[var(--voice)]"
      }`}
    >
      {isPlayingPreview && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-[var(--voice)] opacity-45 animate-ping"
        />
      )}
      <Volume2 className="h-4 w-4" />
    </button>
  ) : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          ...(mode === "register" && displayName.trim() ? { displayName: displayName.trim() } : {}),
        }),
      });
      const data = (await res.json()) as { user?: AuthUserDTO; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      markHasSignedIn();
      onSuccess(data.user, mode === "register" ? previewDialect : undefined);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const dialectPills = (compact?: boolean) => (
    <div className={`flex flex-col gap-2 ${compact ? "items-center" : "items-start"}`}>
      {languages.length > 1 && (
        <div
          className={`inline-flex flex-wrap items-center gap-1.5 ${compact ? "justify-center" : ""}`}
          role="group"
          aria-label="Preview language"
        >
          {languages.map((lang) => {
            const active = activeLanguageId === lang.id;
            const firstTrack = lang.tracks[0];
            if (!firstTrack) return null;
            return (
              <button
                key={lang.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectPreviewDialect(firstTrack.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[0.74rem] font-medium transition-all duration-200 ${
                  active
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--text)] shadow-sm"
                    : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    background: firstTrack.accent,
                    boxShadow: active ? `0 0 8px ${firstTrack.accent}` : "none",
                  }}
                />
                <span>{lang.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {(activePack.tracks.length > 1 || languages.length === 1) && (
        <div
          className={`inline-flex flex-wrap items-center gap-2 ${compact ? "justify-center" : ""}`}
          role="group"
          aria-label={
            activePack.tracks.length > 1 ? "Preview dialect theme" : "Preview track"
          }
        >
          {(activePack.tracks.length > 1 ? activePack.tracks : tracks).map((track) => {
            const d = getTrackPreview(track.id);
            const active = previewDialect === track.id;
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectPreviewDialect(track.id)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-3.5 text-[0.78rem] font-medium transition-all duration-200 ${
                  active
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--text)] shadow-sm"
                    : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200"
                  style={{
                    background: d.dotColor,
                    boxShadow: active ? `0 0 10px ${d.dotColor}` : "none",
                    transform: active ? "scale(1.1)" : "scale(1)",
                  }}
                />
                <span>{d.pillLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  if (showUnitPreview && canOpenUnit00Preview) {
    return (
      <Unit00Preview
        dialect={previewDialect}
        onSelectDialect={(d) => selectPreviewDialect(d)}
        onBack={closeUnitPreview}
        onCreateAccount={createAccountFromPreview}
      />
    );
  }

  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center overflow-x-clip px-5 py-6 sm:px-8 lg:px-10 lg:py-8"
      style={{
        background:
          "radial-gradient(ellipse 60% 48% at 18% 20%, rgba(var(--accent-rgb), 0.10) 0%, transparent 70%), radial-gradient(ellipse 46% 40% at 84% 82%, rgba(var(--voice-rgb), 0.05) 0%, transparent 68%), var(--bg)",
      }}
    >
      <div className="mx-auto grid w-full max-w-[68rem] items-center gap-8 lg:grid-cols-[1.18fr_0.82fr] lg:gap-12">
        {/* Desktop Editorial Cultural Showcase */}
        <section className="hero-lattice animate-fade-up relative hidden overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--bg-elevated)]/85 p-10 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(245,241,234,0.06)] lg:flex lg:min-h-[36rem] lg:flex-col lg:justify-between xl:p-12">
          <div className="relative z-10 flex items-center gap-3">
            <img
              src="/icons/favicon.svg"
              alt="Speaq nuqta emblem"
              width={40}
              height={40}
              className="h-10 w-10 rounded-[12px]"
            />
            <div className="flex flex-col">
              <span className="text-[0.94rem] font-semibold tracking-[0.12em] text-[var(--text)]">
                speaq
              </span>
              <span className="text-[0.7rem] tracking-[0.04em] text-[var(--muted)]">
                {languages.length > 1
                  ? "Arabic, German, Bulgarian & Lithuanian"
                  : "Spoken-language trainer · Arabic (Darja & Shami)"}
              </span>
            </div>
          </div>

          <div className="relative z-10 my-8 flex flex-col gap-5">
            <div
              className={`${sample.heroDir === "rtl" ? "arabic-inline" : "font-display-serif"} text-[clamp(2.6rem,4.3vw,4.1rem)] font-bold leading-[1.35] text-[var(--accent-strong)] transition-colors duration-300`}
              lang={sample.heroLang}
              dir={sample.heroDir}
            >
              {sample.heroGreeting}
            </div>

            <div className="max-w-[26rem] space-y-2.5">
              <h1 className="font-display-serif m-0 text-[clamp(2rem,3vw,2.65rem)] font-normal leading-[1.12] text-[var(--text)]">
                {isArabicPreview
                  ? "Languages as they’re actually spoken."
                  : `${activeTrackMeta.shortName}, as it’s actually spoken.`}
              </h1>
              <p className="m-0 text-[0.94rem] leading-relaxed text-[var(--muted)]">
                {isArabicPreview
                  ? "Spoken-first training built around listening, typing, and talking out loud — starting with Algerian Darja and Levantine Shami."
                  : activeTrackMeta.description}
              </p>
            </div>

            <div className="pt-1">{dialectPills(false)}</div>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <div className="rounded-[18px] border border-[var(--border)] bg-[var(--panel)]/85 p-5 shadow-[inset_0_1px_0_rgba(245,241,234,0.05)] transition-colors duration-300">
              <div className="mb-2 flex items-center justify-between gap-2 text-[0.7rem] text-[var(--muted)]">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--text-soft)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: sample.dotColor }}
                  />
                  {sample.region} everyday greeting
                </span>
                <span className="text-[var(--faint)]">{sample.accentNote}</span>
              </div>
              <div
                key={previewDialect}
                className="animate-fade-up flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-3">
                  {previewListenButton}
                  <div
                    className={`${sample.heroDir === "rtl" ? "arabic-inline" : ""} min-w-0 flex-1 text-[1.75rem] font-semibold leading-[1.55] text-[var(--text)]`}
                    lang={sample.heroLang}
                    dir={sample.heroDir}
                  >
                    {sample.sampleNative}
                  </div>
                </div>
                <div className="font-mono text-[0.78rem] text-[var(--accent-strong)]">
                  {sample.sampleTr}
                </div>
                <div className="text-[0.84rem] text-[var(--text-soft)]">{sample.sampleEn}</div>
              </div>
            </div>

            <p className="m-0 px-1 text-[11.5px] leading-relaxed text-[var(--faint)]">
              Free &amp; open source (MIT) · No API key required ·{" "}
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[var(--muted)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-soft)] hover:decoration-[var(--accent-line)]"
              >
                GitHub
              </a>
            </p>
          </div>
        </section>

        {/* Right Sign-in Column (Open Canvas on Mobile, Calm Soft Panel on Desktop) */}
        <section className="animate-fade-up mx-auto w-full max-w-[24rem] lg:rounded-[24px] lg:border lg:border-[var(--border)] lg:bg-[var(--panel)]/55 lg:p-8 lg:shadow-[0_24px_64px_-28px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(245,241,234,0.05)]">
          {/* Mobile Brand Header — open, airy, above the fold */}
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <img
              src="/icons/favicon.svg"
              alt="Speaq nuqta emblem"
              width={44}
              height={44}
              className="mb-3 h-11 w-11 rounded-[12px]"
            />
            <div
              className={`${sample.heroDir === "rtl" ? "arabic-inline" : "font-display-serif"} mb-1 text-[1.85rem] font-bold leading-[1.4] text-[var(--accent-strong)]`}
              lang={sample.heroLang}
              dir={sample.heroDir}
            >
              {sample.heroGreeting}
            </div>
            <h1 className="font-display-serif m-0 text-[1.85rem] font-normal leading-[1.15] text-[var(--text)]">
              {mode === "register" ? "Create your profile" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-[0.82rem] text-[var(--muted)]">
              {activePack.tracks.length > 1
                ? "Pick a dialect to preview"
                : "Pick a track to preview"}
            </p>
            <div className="mt-3.5">{dialectPills(true)}</div>
            {previewListenButton && (
              <div className="mt-3 flex w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/70 px-3.5 py-2 text-left">
                {previewListenButton}
                <div key={previewDialect} className="animate-fade-up min-w-0 flex-1">
                  <div
                    className={`${sample.heroDir === "rtl" ? "arabic-inline" : ""} text-[1.05rem] font-semibold leading-[1.45] text-[var(--text)]`}
                    lang={sample.heroLang}
                    dir={sample.heroDir}
                  >
                    {sample.sampleNative}
                  </div>
                  <div className="truncate font-mono text-[0.7rem] text-[var(--accent-strong)]">
                    {sample.sampleTr}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Right Heading */}
          <div className="mb-6 hidden lg:block">
            <div className="font-display-serif m-0 text-[1.75rem] font-normal leading-[1.15] text-[var(--text)]">
              {mode === "register" ? "Create your profile" : "Welcome back"}
            </div>
            <p className="mt-1.5 text-[0.84rem] text-[var(--muted)]">
              Username and password only — progress syncs everywhere.
            </p>
          </div>

          <div
            className="mode-tabs mb-5 grid w-full grid-cols-2 p-1"
            role="tablist"
            aria-label="Account mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`mode-tab min-h-[42px] w-full justify-center ${
                mode === "login" ? "is-active" : ""
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`mode-tab min-h-[42px] w-full justify-center ${
                mode === "register" ? "is-active" : ""
              }`}
            >
              New account
            </button>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.75rem] font-medium text-[var(--text-soft)]">
                Username
              </span>
              <input
                ref={usernameInputRef}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="colin"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="min-h-[48px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/65 transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            {mode === "register" && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.75rem] font-medium text-[var(--text-soft)]">
                  Display name <span className="font-normal text-[var(--faint)]">(optional)</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Colin"
                  className="min-h-[48px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/65 transition-colors focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[0.75rem] font-medium text-[var(--text-soft)]">
                Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
                className="min-h-[48px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/65 transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-3.5 py-2.5 text-[0.84rem] text-[var(--error-strong)]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="button button--primary touch-target-lg mt-1.5 w-full rounded-[12px] text-[0.94rem]"
            >
              {loading ? (
                <Loader2 className="h-[18px] w-[18px] animate-spin" />
              ) : (
                <>
                  {mode === "register" ? "Start learning" : "Sign in"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {canOpenUnit00Preview && (
            <div className="mt-3 flex justify-center">
              <button
                ref={previewTriggerRef}
                type="button"
                onClick={openUnitPreview}
                className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-[12px] px-3.5 text-[0.84rem] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--panel-raised)] hover:text-[var(--text-soft)]"
              >
                <span>Preview Unit 00</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          )}

          <p className="mt-5 text-center text-[11.5px] leading-relaxed text-[var(--faint)] lg:hidden">
            Free &amp; open source (MIT) · No API key required ·{" "}
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--muted)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-soft)] hover:decoration-[var(--accent-line)]"
            >
              GitHub
            </a>
          </p>
          <p className="mt-5 hidden text-center text-[11.5px] text-[var(--faint)] lg:block">
            Spoken-language trainer · No email required
          </p>
        </section>
      </div>
    </div>
  );
}
