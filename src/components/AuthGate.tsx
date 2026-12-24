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
      const data = await res.json();
      if (!res.ok) {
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
    <div className="flex min-h-[100dvh] items-center justify-center p-4">
      <div className="nateq-stage animate-fade-up w-full max-w-[28rem] p-7 sm:p-9">
        <div className="mb-6 text-center">
          <div className="arabic-inline mb-2 block text-[2.4rem] font-bold leading-none text-[var(--accent)]" lang="ar" dir="rtl" style={{ textShadow: "0 0 28px var(--accent-glow)" }}>
            أَهْلًا وَسَهْلًا
          </div>
          <div className="mb-2 inline-flex items-center gap-2">
            <span className="text-[0.85rem] font-semibold tracking-[0.14em] text-[var(--text)]">speaq</span>
            <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-strong)]">
              shami · darja
            </span>
          </div>
          <h1 className="m-0 text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
            {mode === "register" ? "Create your profile" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-[0.82rem] leading-relaxed text-[var(--muted)]">
            Username &amp; password only — no email overhead. Progress syncs to Neon Postgres across desktop and phone.
          </p>
        </div>

        <div className="mode-tabs mb-5 grid w-full grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`mode-tab w-full justify-center ${mode === "register" ? "is-active" : ""}`}
          >
            New account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`mode-tab w-full justify-center ${mode === "login" ? "is-active" : ""}`}
          >
            Sign in
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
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
              className="rounded-[10px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[0.95rem] text-[var(--text)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          {mode === "register" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                Display name <span className="normal-case opacity-60">(optional)</span>
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Colin"
                className="rounded-[10px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[0.95rem] text-[var(--text)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
              Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
              className="rounded-[10px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[0.95rem] text-[var(--text)] placeholder:text-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-[10px] border border-[var(--error-line)] bg-[var(--error-soft)] px-3 py-2 text-[0.8rem] text-[var(--error-strong)]"
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="button button--primary mt-1.5 w-full min-h-[2.8rem]">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "register" ? "Start learning" : "Sign in"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center font-mono text-[10.5px] tracking-tight text-[var(--muted)]">
          24 units · FSRS v6 · Shami &amp; Darja · zero Fusha
        </p>
      </div>
    </div>
  );
}
