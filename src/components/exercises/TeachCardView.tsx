"use client";

import type { DialectId } from "@/db/schema";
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
      className="my-1 flex w-full max-w-[34rem] flex-col items-center gap-2.5 text-center animate-fade-up sm:gap-3.5"
    >
      {/* Naked hero Arabic directly on .lesson-stage (zero-CLS slot) */}
      <div className="flex min-h-[4rem] w-full items-center justify-center px-2 sm:min-h-[4.8rem]">
        <div
          className="arabic-inline font-semibold text-[var(--text)]"
          style={{
            fontSize: "calc(clamp(2.4rem, 7vw, 3.8rem) * var(--arabic-scale))",
            lineHeight: 1.38,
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
          className="min-h-[2.6rem] px-4 sm:min-h-[2.3rem]"
        />
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          slow
          label="Slow 0.78×"
          className="min-h-[2.6rem] px-4 sm:min-h-[2.3rem]"
        />
      </div>

      {/* Transliteration + meaning cleanly below */}
      <div className="flex flex-col items-center gap-0.5 pt-0.5">
        {current.promptTranslit && (
          <div className="font-mono text-[1.02rem] tracking-[0.04em] text-[var(--accent-strong)] sm:text-[1.1rem]">
            {current.promptTranslit}
          </div>
        )}
        <div className="text-[1.4rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.72rem]">
          {current.promptEn}
        </div>
      </div>

      {/* Single subtle hairline divider — zero nested boxes */}
      {hasSupportContent && (
        <div className="mt-1 flex w-full flex-col items-center gap-2.5 border-t border-[var(--border)] pt-3.5 text-center">
          {current.literalGloss && (
            <div className="font-mono text-[0.76rem] text-[var(--text-soft)]">
              <span className="font-semibold uppercase tracking-[0.1em] text-[var(--note)]">
                Literally{" "}
              </span>
              <BidiText text={current.literalGloss} />
            </div>
          )}

          {current.arabiziLegend && current.arabiziLegend.length > 0 && (
            <ArabiziLegendStrip entries={current.arabiziLegend} compact />
          )}

          {(noteText || secondaryTip || current.regionNote) && (
            <div className="max-w-[30rem] space-y-1 text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
              {noteText && (
                <div>
                  <BidiText text={noteText} />
                </div>
              )}
              {secondaryTip && (
                <div className="font-mono text-[11.5px] text-[var(--note)]">
                  <BidiText text={secondaryTip} />
                </div>
              )}
              {current.regionNote && (
                <div className="font-mono text-[11px] text-[var(--muted)]">
                  Region: <BidiText text={current.regionNote} />
                </div>
              )}
            </div>
          )}

          {matchedInlineRule && (
            <div
              dir="ltr"
              className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[0.78rem]"
            >
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--note)]">
                {matchedInlineRule.label}
              </span>
              <code className="font-mono text-[11.5px] text-[var(--text-soft)]">
                <BidiText text={matchedInlineRule.pattern} />
              </code>
              {matchedInlineRule.exampleEn && (
                <span className="text-[var(--muted)]">· {matchedInlineRule.exampleEn}</span>
              )}
            </div>
          )}

          {current.exampleAr && (
            <div className="mt-0.5 flex w-full flex-col items-center gap-0.5 pt-1">
              <div className="flex items-center justify-center gap-2">
                <div className="arabic-reading text-[1.28rem] font-medium text-[var(--text)] sm:text-[1.4rem]" dir="rtl">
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
                <div className="text-[0.82rem] text-[var(--muted)]">{current.exampleEn}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
