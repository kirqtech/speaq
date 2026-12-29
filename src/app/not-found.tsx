import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] px-6 py-12 text-[var(--text)]">
      <section className="w-full max-w-md rounded-[22px] border border-[var(--border-strong)] bg-[var(--panel)] p-7 shadow-2xl">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          404 · Page not found
        </p>
        <h1 className="font-display-serif mt-2 mb-0 text-[1.95rem] font-normal leading-tight text-[var(--text)]">
          This route isn&apos;t on the map
        </h1>
        <p className="mt-3 mb-0 text-[0.9rem] leading-relaxed text-[var(--muted)]">
          The page you opened may have moved or doesn&apos;t exist. Head back to continue your practice.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="button button--primary inline-flex min-h-[44px] items-center rounded-[12px] px-5 text-[0.9rem] font-medium"
          >
            Back to Speaq
          </Link>
        </div>
      </section>
    </main>
  );
}
