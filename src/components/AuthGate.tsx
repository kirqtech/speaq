"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Unit00Preview } from "@/components/Unit00Preview";
import {
  markHasSignedIn,
  parseDialectId,
  persistDialectPreference,
  readHasSignedIn,
  type AuthMode,
} from "@/lib/auth-client";
import { DEFAULT_TRACK_ID } from "@/lib/languages/registry";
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
          ...(mode === "register" && displayName.trim()
            ? { displayName: displayName.trim() }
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
      className="flex min-h-[100dvh] flex-col items-center justify-center px-5 py-12 sm:px-6"
      style={{
        background:
          "radial-gradient(ellipse 52% 36% at 50% 0%, rgba(var(--accent-rgb), 0.05) 0%, transparent 72%), var(--bg)",
      }}
    >
      <main className="animate-fade-up mx-auto flex w-full max-w-[23.5rem] flex-col items-center">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-5 flex items-center gap-2.5">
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

        <section className="w-full rounded-[20px] border border-[var(--border)] bg-[var(--panel)]/45 p-6 sm:p-7">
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
              className={`mode-tab min-h-[40px] w-full justify-center ${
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
              className={`mode-tab min-h-[40px] w-full justify-center ${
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
                className="min-h-[46px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/60 transition-colors focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            {mode === "register" && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.75rem] font-medium text-[var(--text-soft)]">
                  Display name{" "}
                  <span className="font-normal text-[var(--faint)]">(optional)</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Colin"
                  className="min-h-[46px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/60 transition-colors focus:border-[var(--accent)] focus:outline-none"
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
                className="min-h-[46px] w-full rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/60 transition-colors focus:border-[var(--accent)] focus:outline-none"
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
              className="button button--primary touch-target-lg mt-2 w-full rounded-[12px] text-[0.94rem]"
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

        <div className="mt-5 flex flex-col items-center gap-3 text-center">
          <button
            ref={previewTriggerRef}
            type="button"
            onClick={openUnitPreview}
            className="inline-flex min-h-[40px] touch-manipulation items-center gap-1.5 rounded-[10px] px-3 text-[0.84rem] font-medium text-[var(--muted)] transition-colors hover:text-[var(--text-soft)]"
          >
            <span>Preview Unit 00</span>
            <span aria-hidden="true">→</span>
          </button>

          <p className="m-0 text-[11.5px] leading-relaxed text-[var(--faint)]">
            Free &amp; open source (MIT) ·{" "}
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
      </main>
    </div>
  );
}
