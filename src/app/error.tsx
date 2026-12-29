"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] px-6 py-12 text-[var(--text)]">
      <section className="w-full max-w-md rounded-[22px] border border-[var(--border-strong)] bg-[var(--panel)] p-7 shadow-2xl">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--error-strong)]">
          Unexpected error
        </p>
        <h1 className="font-display-serif mt-2 mb-0 text-[1.85rem] font-normal leading-tight text-[var(--text)]">
          Something interrupted this screen
        </h1>
        <p className="mt-3 mb-0 text-[0.9rem] leading-relaxed text-[var(--muted)]">
          Your saved progress is safe. Try reloading this view or head back to Today.
        </p>
        {digest && (
          <p className="mt-3 mb-0 text-[12px] text-[var(--faint)]">
            Reference: {digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="button button--primary inline-flex min-h-[44px] items-center gap-2 rounded-[12px] px-4 text-[0.9rem] font-medium"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--border-strong)] bg-[var(--panel-raised)] px-4 text-[0.9rem] font-medium text-[var(--text-soft)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)]"
          >
            Go home
          </Link>
        </div>
      </section>
    </main>
  );
}
