"use client";

import type { DialectId } from "@/db/schema";
import type { ExerciseItem } from "@/lib/engine/types";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";
import { ArabiziLegendStrip, type GrammarNoteDTO } from "./helpers";

export function TeachCardView({
  current,
  dialectId,
  displayedArabic,
  matchedInlineRule,
  onInspectWord,
}: {
  current: ExerciseItem;
  dialectId: DialectId;
  displayedArabic?: string;
  matchedInlineRule: GrammarNoteDTO["rules"][number] | null;
  onInspectWord?: (word: string) => void;
}) {
  const noteText = current.grammarNote ?? current.memoryTip ?? null;
  const secondaryTip =
    current.memoryTip && current.grammarNote && current.memoryTip !== current.grammarNote
      ? current.memoryTip
      : null;

  return (
    <div
      key={current.id}
      className="my-2 flex w-full max-w-[34rem] flex-col items-center gap-4 text-center animate-fade-up"
    >
      {/* Zero-CLS Arabic display slot */}
      <div className="arabic-display-slot flex min-h-[4.8rem] w-full items-center justify-center px-2">
        <div
          className="arabic-display font-semibold text-[var(--text)]"
          lang="ar"
          dir="rtl"
        >
          {displayedArabic ?? current.promptArabic}
        </div>
      </div>

      {/* Normal + 0.78x slow TTS controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          label="Listen"
          className="min-h-[2.75rem] px-4 sm:min-h-[2.3rem]"
        />
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          slow
          label="Slow 0.78×"
          className="min-h-[2.75rem] px-4 sm:min-h-[2.3rem]"
        />
      </div>

      {current.promptTranslit && (
        <div className="font-mono text-[1.08rem] tracking-[0.04em] text-[var(--accent-strong)]">
          {current.promptTranslit}
        </div>
      )}

      <div className="w-full">
        <div className="text-[1.45rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.75rem]">
          {current.promptEn}
        </div>
      </div>

      {/* Brass --note card for literal gloss & Arabizi digit legend */}
      {(current.literalGloss || (current.arabiziLegend && current.arabiziLegend.length > 0)) && (
        <div className="note-card flex w-full flex-col items-center gap-2.5 rounded-[14px] border border-[var(--note-line)] bg-[var(--note-soft)] px-4 py-3">
          {current.literalGloss && (
            <div className="font-mono text-[0.76rem] text-[var(--text-soft)]">
              <span className="font-semibold uppercase tracking-[0.1em] text-[var(--note)]">
                Literal{" "}
              </span>
              {current.literalGloss}
            </div>
          )}
          {current.arabiziLegend && current.arabiziLegend.length > 0 && (
            <ArabiziLegendStrip entries={current.arabiziLegend} />
          )}
        </div>
      )}

      {(noteText || secondaryTip || current.regionNote) && (
        <div className="w-full border-t border-[var(--border)] pt-3 text-left text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
          {noteText && <div>{noteText}</div>}
          {secondaryTip && (
            <div className="mt-1 font-mono text-[11.5px] text-[var(--note)]">
              {secondaryTip}
            </div>
          )}
          {current.regionNote && (
            <div className="mt-1 font-mono text-[11px] text-[var(--muted)]">
              Region: {current.regionNote}
            </div>
          )}
        </div>
      )}

      {matchedInlineRule && (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-left text-[0.78rem]">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--note)]">
              Pattern · {matchedInlineRule.label}:
            </span>{" "}
            <code className="font-mono text-[11px] text-[var(--text-soft)]">
              {matchedInlineRule.pattern}
            </code>
          </div>
          <span className="shrink-0 text-[var(--muted)]">{matchedInlineRule.exampleEn}</span>
        </div>
      )}

      {current.exampleAr && (
        <div className="surface-card w-full rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/60 px-4 py-3.5 text-center">
          <div className="mb-1.5 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
            <span>Example</span>
            <SpeakButton text={current.exampleAr} dialectId={dialectId} variant="icon" />
          </div>
          <div className="arabic-reading text-[1.35rem] font-medium" dir="rtl">
            {onInspectWord ? (
              <ClickableArabic text={current.exampleAr} onInspect={onInspectWord} />
            ) : (
              <span className="arabic-inline" lang="ar">
                {current.exampleAr}
              </span>
            )}
          </div>
          {current.exampleTr && (
            <div className="mt-1 font-mono text-[11.5px] text-[var(--text-soft)]">
              {current.exampleTr}
            </div>
          )}
          {current.exampleEn && (
            <div className="mt-0.5 text-[0.82rem] text-[var(--muted)]">{current.exampleEn}</div>
          )}
        </div>
      )}
    </div>
  );
}
