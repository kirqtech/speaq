"use client";

/**
 * Splits an Arabic sentence into clickable individual words so learners can tap
 * ANY word anywhere in Speaq to open the Root/Verb/Contrast Word Inspector.
 */
export function ClickableArabic({
  text,
  onInspect,
  className = "",
}: {
  text: string;
  onInspect: (word: string) => void;
  className?: string;
}) {
  const tokens = String(text || "").split(/(\s+)/);
  return (
    <span dir="rtl" lang="ar" className={`arabic-inline ${className}`}>
      {tokens.map((tok, i) => {
        if (!tok.trim()) return <span key={i}>{tok}</span>;
        const clean = tok.replace(/[،؛؟,.!?()«»"':—–]/g, "");
        if (!clean || !/[\u0600-\u06FF]/.test(clean)) return <span key={i}>{tok}</span>;
        return (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(clean);
            }}
            title="Inspect root, conjugation & mirror"
            className="inline border-0 bg-transparent p-0 font-inherit text-inherit transition-colors hover:text-[var(--accent-strong)] hover:underline decoration-[var(--accent-line)] underline-offset-4 cursor-pointer"
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
}
