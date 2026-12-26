"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { AuthUserDTO } from "@/lib/types-client";

interface AuthGateProps {
  onSuccess: (user: AuthUserDTO) => void;
}

export function AuthGate({ onSuccess }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      onSuccess(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center px-4 py-8"
      style={{
        background:
          "radial-gradient(ellipse 52% 42% at 22% 18%, rgba(222, 125, 85, 0.08) 0%, transparent 70%), radial-gradient(ellipse 52% 42% at 78% 18%, rgba(16, 185, 129, 0.075) 0%, transparent 70%), var(--bg)",
      }}
    >
      <div className="hero-surface animate-fade-up w-full max-w-[27.5rem] p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-[18px] p-0.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.9)]">
            <img
              src="/icons/favicon.svg"
              alt="Speaq nuqta emblem"
              width={60}
              height={60}
              className="h-[60px] w-[60px] rounded-[16px]"
            />
          </div>

          <div
            className="arabic-inline mb-1.5 text-[2rem] font-bold leading-[1.4] text-[var(--accent-strong)]"
            lang="ar"
            dir="rtl"
          >
            أَهْلًا وَسَهْلًا
          </div>

          <div className="mb-2.5 inline-flex items-center gap-2">
            <span className="text-[0.86rem] font-semibold tracking-[0.14em] text-[var(--text)]">
              speaq
            </span>
            <span className="note-pill font-mono text-[10px] uppercase tracking-wider">
              shami · darja
            </span>
          </div>

          <h1 className="m-0 text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
            {mode === "register" ? "Create your profile" : "Welcome back"}
          </h1>
          <p className="mt-1.5 max-w-[22rem] text-[0.84rem] leading-relaxed text-[var(--muted)]">
            Username &amp; password only — no email overhead. Progress syncs across desktop and phone.
          </p>
        </div>

        <div className="mode-tabs mb-5 grid w-full grid-cols-2 p-1" role="tablist" aria-label="Account mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`mode-tab min-h-[44px] w-full justify-center ${mode === "register" ? "is-active" : ""}`}
          >
            New account
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`mode-tab min-h-[44px] w-full justify-center ${mode === "login" ? "is-active" : ""}`}
          >
            Sign in
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.74rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
              Username
            </span>
            <input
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
              <span className="text-[0.74rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                Display name <span className="normal-case opacity-65">(optional)</span>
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
            <span className="text-[0.74rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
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
            className="button button--primary touch-target-lg mt-1 w-full rounded-[12px] text-[0.94rem]"
          >
            {loading ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <>
                {mode === "register" ? "Start learning" : "Sign in"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center font-mono text-[10.5px] tracking-tight text-[var(--faint)]">
          FSRS v6 · Shami &amp; Algerian Darja · spoken Arabic only
        </p>
      </div>
    </div>
  );
}
