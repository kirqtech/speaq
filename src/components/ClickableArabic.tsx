"use client";

import type { TextDirection } from "@/lib/languages/types";

/**
 * Splits a sentence into clickable individual words so learners can tap
 * any word to open the Word Inspector. Defaults to Arabic/RTL when props
 * are omitted for full backward compatibility.
 */
export function ClickableArabic({
  text,
  onInspect,
  className = "",
  dir = "rtl",
  lang = "ar",
  wordCharRegex,
}: {
  text: string;
  onInspect: (word: string) => void;
  className?: string;
  dir?: TextDirection | "auto";
  lang?: string;
  wordCharRegex?: RegExp;
}) {
  const effectiveRegex =
    wordCharRegex ?? (dir === "rtl" ? /[\u0600-\u06FF]/ : /[\p{L}\p{M}]/u);
  const tokens = String(text || "").split(/(\s+)/);
  const scriptClass =
    dir === "rtl" ? "arabic-inline" : dir === "ltr" ? "target-inline" : "";

  return (
    <bdi dir={dir} lang={lang} className={`${scriptClass} ${className}`}>
      {tokens.map((tok, i) => {
        if (!tok.trim()) return <span key={i}>{tok}</span>;
        const clean = tok.replace(
          /^[،؛؟,.!?()[\]{}«»„“”"'’‘:;—–…]+|[،؛؟,.!?()[\]{}«»„“”"'’‘:;—–…]+$/g,
          ""
        );
        if (!clean || !effectiveRegex.test(clean)) return <span key={i}>{tok}</span>;
        return (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(clean);
            }}
            title={
              dir === "rtl"
                ? "Inspect root, conjugation & mirror"
                : "Inspect word & usage"
            }
            className="inline border-0 bg-transparent p-0 text-inherit transition-colors hover:text-[var(--accent-strong)] hover:underline decoration-[var(--accent-line)] underline-offset-4 cursor-pointer"
          >
            {tok}
          </button>
        );
      })}
    </bdi>
  );
}

export { ClickableArabic as ClickableTargetText };
