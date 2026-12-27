"use client";

import type { TrackId } from "@/lib/languages/types";
import type { ExerciseItem } from "@/lib/engine/types";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";
import { ArabiziLegendStrip, BidiText, type GrammarNoteDTO } from "./helpers";

export function TeachCardView({
  current,
  dialectId,
  displayedArabic,
  matchedInlineRule,
  onInspectWord,
}: {
  current: ExerciseItem;
  dialectId: TrackId;
  displayedArabic?: string;
  matchedInlineRule: GrammarNoteDTO["rules"][number] | null;
  onInspectWord?: (word: string) => void;
}) {
  const rawNoteText = current.grammarNote ?? current.memoryTip ?? null;
  // Strip duplicated "Arabizi `7` = ح:" prefix when the crisp legend pill right above already shows it
  const noteText =
    rawNoteText && current.arabiziLegend && current.arabiziLegend.length === 1
      ? rawNoteText
          .replace(/^Arabizi\s+`?[^`\s]+`?(?:\s+or\s+`?[^`\s]+`?)?\s*=\s*[\u0600-\u06FF\s]+:\s*/i, "")
          .trim() || rawNoteText
      : rawNoteText;
  const secondaryTip =
    current.memoryTip && current.grammarNote && current.memoryTip !== current.grammarNote
      ? current.memoryTip
      : null;

  const hasSupportContent = Boolean(
    current.literalGloss ||
      (current.arabiziLegend && current.arabiziLegend.length > 0) ||
      noteText ||
      secondaryTip ||
      current.regionNote ||
      matchedInlineRule ||
      current.exampleAr
  );

  return (
    <div
      key={current.id}
      className="my-0.5 flex w-full max-w-[34rem] flex-col items-center gap-2 text-center animate-fade-up sm:gap-2.5"
    >
      {/* Naked hero Arabic directly on .lesson-stage (zero-CLS slot) */}
      <div className="flex min-h-[3.5rem] w-full items-center justify-center px-2 sm:min-h-[4rem]">
        <div
          className="arabic-inline font-semibold text-[var(--text)]"
          style={{
            fontSize: "calc(clamp(2.2rem, 6.2vw, 3.35rem) * var(--arabic-scale))",
            lineHeight: 1.32,
          }}
          lang="ar"
          dir="rtl"
        >
          {displayedArabic ?? current.promptArabic}
        </div>
      </div>

      {/* Audio pair directly beneath */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          label="Listen"
          className="min-h-[2.5rem] px-4 sm:min-h-[2.25rem]"
        />
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          slow
          label="Slow"
          className="min-h-[2.5rem] px-4 sm:min-h-[2.25rem]"
        />
      </div>

      {/* Transliteration + meaning cleanly below */}
      <div className="flex flex-col items-center gap-0.5">
        {current.promptTranslit && (
          <div className="font-mono text-[0.98rem] tracking-[0.04em] text-[var(--accent-strong)] sm:text-[1.06rem]">
            {current.promptTranslit}
          </div>
        )}
        <div className="text-[1.35rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.58rem]">
          {current.promptEn}
        </div>
      </div>

      {/* Single subtle hairline divider — zero nested boxes */}
      {hasSupportContent && (
        <div className="mt-2 flex w-full flex-col items-center gap-3 border-t border-[var(--border)] pt-4 text-center">
          {current.literalGloss && (
            <div className="text-[0.8rem] text-[var(--muted)]">
              <span className="font-medium text-[var(--note)]">Literally </span>
              <BidiText text={current.literalGloss} className="text-[var(--text-soft)]" />
            </div>
          )}

          {current.arabiziLegend && current.arabiziLegend.length > 0 && (
            <ArabiziLegendStrip entries={current.arabiziLegend} compact />
          )}

          {(noteText || secondaryTip || current.regionNote) && (
            <div className="max-w-[26rem] space-y-1 text-[0.82rem] leading-relaxed text-[var(--muted)]">
              {noteText && (
                <div>
                  <BidiText text={noteText} />
                </div>
              )}
              {secondaryTip && (
                <div className="text-[0.78rem] text-[var(--note)]">
                  <BidiText text={secondaryTip} />
                </div>
              )}
              {current.regionNote && (
                <div className="text-[11.5px] text-[var(--faint)]">
                  Region: <BidiText text={current.regionNote} />
                </div>
              )}
            </div>
          )}

          {matchedInlineRule && !current.arabiziLegend?.length && (
            <div
              dir="ltr"
              className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[0.76rem]"
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--note)]">
                {matchedInlineRule.label}
              </span>
              <div className="flex flex-wrap items-center justify-center gap-1">
                {matchedInlineRule.pattern.split(/\s*·\s*/).map((chunk, i) => (
                  <span
                    key={i}
                    dir="ltr"
                    className="whitespace-nowrap rounded-full border border-[var(--border)] bg-white/[0.025] px-2 py-0.5 font-mono text-[11px] text-[var(--text-soft)]"
                  >
                    <BidiText text={chunk} />
                  </span>
                ))}
              </div>
            </div>
          )}

          {current.exampleAr && (
            <div className="flex w-full flex-col items-center gap-0.5 pt-0.5">
              <div className="flex items-center justify-center gap-2">
                <div className="arabic-reading text-[1.22rem] font-medium text-[var(--text)] sm:text-[1.34rem]" dir="rtl">
                  {onInspectWord ? (
                    <ClickableArabic text={current.exampleAr} onInspect={onInspectWord} />
                  ) : (
                    <span className="arabic-inline" lang="ar">
                      {current.exampleAr}
                    </span>
                  )}
                </div>
                <SpeakButton
                  text={current.exampleAr}
                  dialectId={dialectId}
                  variant="icon"
                  className="h-9 w-9 sm:h-8 sm:w-8"
                />
              </div>
              {current.exampleTr && (
                <div className="font-mono text-[11.5px] text-[var(--text-soft)]">
                  {current.exampleTr}
                </div>
              )}
              {current.exampleEn && (
                <div className="text-[0.8rem] text-[var(--muted)]">{current.exampleEn}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
