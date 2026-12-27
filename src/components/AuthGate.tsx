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
      // Inputs already submit natively inside the form; don't double-submit buttons or links.
      if (target && (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (formRef.current && username.trim() && password) {
        e.preventDefault();
        formRef.current.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showUnitPreview, loading, username, password]);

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
      className="relative flex min-h-[100dvh] flex-col items-center justify-start overflow-hidden px-5 pb-8 pt-[clamp(11.5rem,27vh,16.5rem)] sm:px-6 lg:items-start lg:justify-center lg:py-12 lg:pl-[clamp(3.5rem,9vw,8.5rem)] lg:pr-8"
      style={{
        backgroundColor: "#09090b",
      }}
    >
      <SpeaqGlobe />

      {/* Neutral obsidian scrim so AuthGate typography stays razor-sharp over the globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(9, 9, 11, 0.04) 0%, rgba(9, 9, 11, 0.14) 22%, rgba(9, 9, 11, 0.86) 36%, rgba(9, 9, 11, 0.96) 54%, rgba(9, 9, 11, 0.98) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-[1] hidden w-[46%] lg:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(9, 9, 11, 0.95) 0%, rgba(9, 9, 11, 0.78) 54%, rgba(9, 9, 11, 0) 100%)",
        }}
      />

      <main className="animate-fade-up relative z-10 mx-auto flex w-full max-w-[23.5rem] flex-col items-center lg:mx-0">
        <div className="mb-5 flex flex-col items-center text-center sm:mb-7">
          <div className="mb-4 flex items-center gap-2.5 sm:mb-5">
            <img
              src="/icons/favicon.svg"
              alt="Speaq emblem"
              width={32}
              height={32}
              className="h-8 w-8 rounded-[9px]"
            />
            <span className="text-[0.95rem] font-semibold tracking-[0.12em] text-[#f5f1ea]">
              speaq
            </span>
          </div>

          <h1 className="font-display-serif m-0 text-[2rem] font-normal leading-[1.15] text-[#f5f1ea]">
            {mode === "register" ? "Create your profile" : "Welcome back"}
          </h1>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-[var(--muted)]">
            {mode === "register"
              ? "Username and password only."
              : "Sign in to pick up where you left off."}
          </p>
        </div>

        <section
          className="w-full rounded-[20px] border p-6 backdrop-blur-xl sm:p-7"
          style={{
            backgroundColor: "rgba(17, 17, 20, 0.84)",
            borderColor: "rgba(255, 255, 255, 0.08)",
            boxShadow: "0 24px 64px rgba(0, 0, 0, 0.5)",
          }}
        >
          <div
            className="mb-5 grid w-full grid-cols-2 rounded-[12px] border p-1"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.03)",
              borderColor: "rgba(255, 255, 255, 0.06)",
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
              className="min-h-[40px] w-full rounded-[9px] border text-[0.84rem] font-medium transition-colors"
              style={
                mode === "login"
                  ? {
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                      borderColor: "rgba(255, 255, 255, 0.11)",
                      color: "#f5f1ea",
                    }
                  : {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "#a1a1aa",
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
              className="min-h-[40px] w-full rounded-[9px] border text-[0.84rem] font-medium transition-colors"
              style={
                mode === "register"
                  ? {
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                      borderColor: "rgba(255, 255, 255, 0.11)",
                      color: "#f5f1ea",
                    }
                  : {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "#a1a1aa",
                    }
              }
            >
              New account
            </button>
          </div>

          <form ref={formRef} onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.75rem] font-medium text-[#d4d4d8]">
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
                className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[#f5f1ea] placeholder:text-[#71717a] transition-colors focus:border-[var(--accent)] focus:outline-none"
                style={{
                  backgroundColor: "rgba(10, 10, 12, 0.85)",
                  borderColor: "rgba(255, 255, 255, 0.1)",
                }}
              />
            </label>

            {mode === "register" && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.75rem] font-medium text-[#d4d4d8]">
                  Display name{" "}
                  <span className="font-normal text-[#71717a]">(optional)</span>
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Colin"
                  className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[#f5f1ea] placeholder:text-[#71717a] transition-colors focus:border-[var(--accent)] focus:outline-none"
                  style={{
                    backgroundColor: "rgba(10, 10, 12, 0.85)",
                    borderColor: "rgba(255, 255, 255, 0.1)",
                  }}
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[0.75rem] font-medium text-[#d4d4d8]">
                Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
                className="min-h-[46px] w-full rounded-[12px] border px-3.5 py-2.5 text-[16px] text-[#f5f1ea] placeholder:text-[#71717a] transition-colors focus:border-[var(--accent)] focus:outline-none"
                style={{
                  backgroundColor: "rgba(10, 10, 12, 0.85)",
                  borderColor: "rgba(255, 255, 255, 0.1)",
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
