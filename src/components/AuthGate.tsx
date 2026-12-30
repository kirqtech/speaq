"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Loader2 } from "lucide-react";
import { Unit00Preview } from "@/components/Unit00Preview";

const SpeaqGlobe = dynamic(
  () => import("@/components/globe/SpeaqGlobe").then((mod) => mod.SpeaqGlobe),
  { ssr: false }
);
import {
  markHasSignedIn,
  parseDialectId,
  persistDialectPreference,
  readHasSignedIn,
  type AuthMode,
} from "@/lib/auth-client";
import { DEFAULT_TRACK_ID } from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";
import type { AuthUserDTO } from "@/lib/types-client";

interface AuthGateProps {
  onSuccess: (user: AuthUserDTO, registeredDialect?: TrackId) => void;
}

const GITHUB_REPO_URL = "https://github.com/kirqtech/speaq";

export function AuthGate({ onSuccess }: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>("register");
  const [previewDialect, setPreviewDialect] = useState<TrackId>(DEFAULT_TRACK_ID);
  const [showUnitPreview, setShowUnitPreview] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const displayNameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const returnFocusTargetRef = useRef<"preview" | "username" | null>(null);

  useEffect(() => {
    if (readHasSignedIn()) {
      setMode("login");
    }
    const current = parseDialectId(document.documentElement.getAttribute("data-dialect"));
    const initialDialect: TrackId = current ?? DEFAULT_TRACK_ID;
    setPreviewDialect(initialDialect);
    persistDialectPreference(initialDialect);
  }, []);

  const selectPreviewDialect = (dialect: TrackId) => {
    setPreviewDialect(dialect);
    persistDialectPreference(dialect);
  };

  useEffect(() => {
    if (showUnitPreview) return;
    if (returnFocusTargetRef.current === "preview") {
      returnFocusTargetRef.current = null;
      previewTriggerRef.current?.focus();
      return;
    }
    if (returnFocusTargetRef.current === "username") {
      returnFocusTargetRef.current = null;
      usernameInputRef.current?.focus();
      return;
    }
    if (window.matchMedia("(min-width: 1024px) and (hover: hover)").matches) {
      usernameInputRef.current?.focus();
    }
  }, [showUnitPreview, mode]);

  useEffect(() => {
    if (showUnitPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return;
      }
      if (loading) return;
      const target = e.target as HTMLElement | null;
      // Don't hijack links, textareas, or non-submit buttons (e.g. Preview Unit 00 / tab buttons).
      if (target && (target.tagName === "A" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (target && target.tagName === "BUTTON" && (target as HTMLButtonElement).type !== "submit") {
        return;
      }
      // If inside a form input or anywhere else on the page (e.g. body after browser autofill),
      // trigger form submit explicitly so Enter works reliably on desktop.
      if (formRef.current) {
        e.preventDefault();
        formRef.current.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showUnitPreview, loading]);

  const openUnitPreview = () => {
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedUsername = (usernameInputRef.current?.value ?? username).trim();
    const resolvedPassword = passwordInputRef.current?.value ?? password;
    const resolvedDisplayName = (displayNameInputRef.current?.value ?? displayName).trim();
    if (!resolvedUsername || !resolvedPassword) {
      return;
    }
    if (resolvedUsername !== username) setUsername(resolvedUsername);
    if (resolvedPassword !== password) setPassword(resolvedPassword);
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: resolvedUsername,
          password: resolvedPassword,
          ...(mode === "register" && resolvedDisplayName
            ? { displayName: resolvedDisplayName }
            : {}),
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

  if (showUnitPreview) {
    return (
      <Unit00Preview
        dialect={previewDialect}
        onSelectDialect={selectPreviewDialect}
        onBack={closeUnitPreview}
        onCreateAccount={createAccountFromPreview}
      />
    );
  }

  return (
    <div
      className="auth-gate-shell relative flex min-h-[100dvh] flex-col items-center justify-start overflow-x-clip lg:items-start lg:justify-center"
      style={{
        backgroundColor: "var(--bg)",
      }}
    >
      <SpeaqGlobe />

      {/* Whisper-quiet obsidian scrim so AuthGate typography stays razor-sharp over the globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--bg) 2%, transparent) 0%, color-mix(in srgb, var(--bg) 8%, transparent) 24%, color-mix(in srgb, var(--bg) 84%, transparent) 36%, color-mix(in srgb, var(--bg) 96%, transparent) 52%, color-mix(in srgb, var(--bg) 98%, transparent) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-[1] hidden w-[48%] lg:block"
        style={{
          background:
            "linear-gradient(90deg, color-mix(in srgb, var(--bg) 94%, transparent) 0%, color-mix(in srgb, var(--bg) 72%, transparent) 52%, transparent 100%)",
        }}
      />

      <main className="animate-fade-up relative z-10 mx-auto flex w-full max-w-[23.5rem] flex-col items-center lg:mx-0">
        <div className="mb-4 flex flex-col items-center text-center sm:mb-7">
          <div className="mb-3 flex items-center gap-2.5 sm:mb-5">
            <img
              src="/icons/favicon.svg"
              alt="Speaq emblem"
              width={32}
              height={32}
              className="h-8 w-8 rounded-[9px]"
            />
            <span className="text-[0.95rem] font-semibold tracking-[0.12em] text-[var(--text)]">
              speaq
            </span>
          </div>

          <h1 className="font-display-serif m-0 text-[2rem] font-normal leading-[1.15] text-[var(--text)]">
            {mode === "register" ? "Create your profile" : "Welcome back"}
          </h1>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-[var(--muted)]">
            {mode === "register"
              ? "Username and password only."
              : "Sign in to pick up where you left off."}
          </p>
        </div>

        <section
          className="relative w-full overflow-hidden rounded-[22px] border p-5 backdrop-blur-xl sm:p-7"
          style={{
            background:
              "radial-gradient(ellipse 84% 58% at 50% -22%, rgba(var(--accent-rgb), 0.065) 0%, transparent 72%), linear-gradient(180deg, color-mix(in srgb, var(--panel-raised) 88%, transparent) 0%, color-mix(in srgb, var(--bg) 92%, transparent) 100%)",
            borderColor: "var(--border-strong)",
            boxShadow:
              "0 28px 72px -18px rgba(0, 0, 0, 0.88), inset 0 1px 0 0 var(--border-strong), inset 0 -1px 0 0 rgba(0, 0, 0, 0.42)",
          }}
        >
          <div
            className="relative z-10 mb-4 grid w-full grid-cols-2 rounded-full border p-1 sm:mb-5"
            style={{
              backgroundColor: "color-mix(in srgb, var(--bg) 62%, transparent)",
              borderColor: "var(--border)",
              boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.45)",
            }}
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
              className="min-h-[44px] w-full rounded-full border text-[0.84rem] font-medium transition-colors"
              style={
                mode === "login"
                  ? {
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--text) 10%, transparent) 0%, color-mix(in srgb, var(--text) 5%, transparent) 100%)",
                      borderColor: "var(--border-strong)",
                      boxShadow:
                        "0 2px 8px rgba(0, 0, 0, 0.45), inset 0 1px 0 var(--border-strong)",
                      color: "var(--text)",
                    }
                  : {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "var(--muted)",
                    }
              }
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
              className="min-h-[44px] w-full rounded-full border text-[0.84rem] font-medium transition-colors"
              style={
                mode === "register"
                  ? {
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--text) 10%, transparent) 0%, color-mix(in srgb, var(--text) 5%, transparent) 100%)",
                      borderColor: "var(--border-strong)",
                      boxShadow:
                        "0 2px 8px rgba(0, 0, 0, 0.45), inset 0 1px 0 var(--border-strong)",
                      color: "var(--text)",
                    }
                  : {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "var(--muted)",
                    }
              }
            >
              New account
            </button>
          </div>

          <form ref={formRef} onSubmit={submit} className="relative z-10 flex flex-col gap-3 sm:gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.74rem] font-medium tracking-[0.01em] text-[var(--text-soft)]">
                Username
              </span>
              <input
                ref={usernameInputRef}
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="colin"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--bg) 78%, transparent)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.55)",
                }}
              />
            </label>

            {mode === "register" && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.74rem] font-medium tracking-[0.01em] text-[var(--text-soft)]">
                  Display name{" "}
                  <span className="font-normal text-[var(--faint)]">(optional)</span>
                </span>
                <input
                  ref={displayNameInputRef}
                  name="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Colin"
                  autoComplete="name"
                  inputMode="text"
                  enterKeyHint="next"
                  className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--bg) 78%, transparent)",
                    borderColor: "var(--border-strong)",
                    boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.55)",
                  }}
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[0.74rem] font-medium tracking-[0.01em] text-[var(--text-soft)]">
                Password
              </span>
              <input
                ref={passwordInputRef}
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                enterKeyHint="done"
                required
                className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] transition-colors focus:border-[var(--accent)] focus:outline-none"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--bg) 78%, transparent)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.55)",
                }}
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
              className="button button--primary touch-target-lg mt-1 w-full rounded-[12px] text-[0.94rem] sm:mt-2"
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
        </section>

        <div className="mt-2.5 flex flex-col items-center gap-0.5 text-center sm:mt-4 sm:gap-1">
          <button
            ref={previewTriggerRef}
            type="button"
            onClick={openUnitPreview}
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-[10px] px-3 text-[0.84rem] font-medium text-[var(--muted)] transition-colors hover:text-[var(--text-soft)]"
          >
            <span>Preview Unit 00</span>
            <span aria-hidden="true">→</span>
          </button>

          <p className="m-0 flex items-center justify-center text-[11.5px] leading-relaxed text-[var(--faint)]">
            <span>Free &amp; open source (MIT) ·</span>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center px-1.5 text-[var(--muted)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-soft)] hover:decoration-[var(--accent-line)]"
            >
              GitHub
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
