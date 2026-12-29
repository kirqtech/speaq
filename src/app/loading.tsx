export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] px-6 text-[var(--text)]"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]" />
        <p className="m-0 text-[0.85rem] text-[var(--muted)]">Loading Speaq…</p>
      </div>
    </main>
  );
}
