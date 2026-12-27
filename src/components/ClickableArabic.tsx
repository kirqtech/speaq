"use client";

import type { TextDirection } from "@/lib/languages/types";

/**
 * Splits a sentence into clickable individual words so learners can tap
 * any word to open the Word Inspector. Defaults to Arabic/RTL for full
 * backward compatibility.
 */
export function ClickableArabic({
  text,
  onInspect,
  className = "",
  dir = "rtl",
  lang = "ar",
  wordCharRegex = /[\u0600-\u06FF]/,
}: {
  text: string;
  onInspect: (word: string) => void;
  className?: string;
  dir?: TextDirection;
  lang?: string;
  wordCharRegex?: RegExp;
}) {
  const tokens = String(text || "").split(/(\s+)/);
  return (
    <span
      dir={dir}
      lang={lang}
      className={`${dir === "rtl" ? "arabic-inline" : ""} ${className}`}
    >
      {tokens.map((tok, i) => {
        if (!tok.trim()) return <span key={i}>{tok}</span>;
        const clean = tok.replace(/[،؛؟,.!?()«»„“”"':;—–]/g, "");
        if (!clean || !wordCharRegex.test(clean)) return <span key={i}>{tok}</span>;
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
    </span>
  );
}
