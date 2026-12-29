"use client";

import { useEffect, useState } from "react";
import { shouldFadeTranslit } from "@/lib/engine/adaptive-policy";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ExerciseItem } from "@/lib/engine/types";
import { ClickableArabic } from "../ClickableArabic";
import { SpeakButton } from "../SpeakButton";
import { ArabiziLegendStrip, BidiText, type GrammarNoteDTO } from "./helpers";

export function TeachCardView({
  current,
  dialectId,
  stageNumber,
  displayedArabic,
  matchedInlineRule,
  onInspectWord,
  onPeekTranslit,
}: {
  current: ExerciseItem;
  dialectId: TrackId;
  stageNumber?: number;
  displayedArabic?: string;
  matchedInlineRule: GrammarNoteDTO["rules"][number] | null;
  onInspectWord?: (word: string) => void;
  onPeekTranslit?: () => void;
}) {
  const [trPeeked, setTrPeeked] = useState(false);

  useEffect(() => {
    setTrPeeked(false);
  }, [current.id]);

  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const dir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const wordCharRegex = pack.scriptAdapter.wordCharRegex;
  const showTranslit = Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode);
  const fadeTranslit = shouldFadeTranslit({
    harakatStage: current.harakatStage,
    stageNumber,
  });

  const heroText = displayedArabic ?? current.promptArabic ?? "";
  const normHero = pack.scriptAdapter.normalizeForComparison(heroText);
  const hasPromptTranslit = Boolean(
    current.promptTranslit &&
      showTranslit &&
      pack.scriptAdapter.normalizeForComparison(current.promptTranslit) !== normHero
  );
  const hasExampleTranslit = Boolean(
    current.exampleTr &&
      showTranslit &&
      (!current.exampleAr ||
        pack.scriptAdapter.normalizeForComparison(current.exampleTr) !==
          pack.scriptAdapter.normalizeForComparison(current.exampleAr))
  );
  const showPromptTranslit = hasPromptTranslit && (!fadeTranslit || trPeeked);
  const showExampleTranslit = hasExampleTranslit && (!fadeTranslit || trPeeked);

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
      {/* Naked hero target directly on .lesson-stage (zero-CLS slot) */}
      <div className="flex min-h-[3.5rem] w-full min-w-0 items-center justify-center px-1 sm:min-h-[4rem] sm:px-2">
        <div
          className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} max-w-full break-words font-semibold text-[var(--text)]`}
          style={
            dir === "rtl"
              ? {
                  fontSize: "calc(clamp(2.2rem, 6.2vw, 3.35rem) * var(--arabic-scale))",
                  lineHeight: 1.32,
                }
              : {
                  fontSize: "clamp(2rem, 5.4vw, 3rem)",
                  lineHeight: 1.28,
                }
          }
          lang={htmlLang}
          dir={dir}
        >
          {heroText}
        </div>
      </div>

      {/* Audio pair directly beneath */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          label="Listen"
          className="min-h-[44px] px-4 sm:min-h-[2.25rem]"
        />
        <SpeakButton
          text={current.expectedArabic}
          dialectId={dialectId}
          slow
          label="Slow"
          className="min-h-[44px] px-4 sm:min-h-[2.25rem]"
        />
      </div>

      {/* Transliteration (adaptively faded at Stage 3+) + meaning cleanly below */}
      <div className="flex flex-col items-center gap-1">
        {showPromptTranslit ? (
          <div className="text-[0.98rem] font-medium tracking-[0.01em] text-[var(--accent-strong)] sm:text-[1.06rem]">
            {current.promptTranslit}
          </div>
        ) : hasPromptTranslit && fadeTranslit ? (
          <button
            type="button"
            onClick={() => {
              setTrPeeked(true);
              onPeekTranslit?.();
            }}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-3.5 py-0.5 text-[0.74rem] font-medium text-[var(--muted)] transition hover:border-[var(--accent-line)] hover:text-[var(--text)] sm:min-h-[2rem]"
          >
            Show tr
          </button>
        ) : null}
        <div className="text-[1.35rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.58rem]">
          {current.promptEn ? <BidiText text={current.promptEn} dir={dir} /> : null}
        </div>
      </div>

      {/* Single subtle hairline divider — zero nested boxes */}
      {hasSupportContent && (
        <div className="mt-2 flex w-full flex-col items-center gap-3 border-t border-[var(--border)] pt-4 text-center">
          {current.literalGloss && (
            <div className="text-[0.8rem] text-[var(--muted)]">
              <span className="font-medium text-[var(--note)]">Literally </span>
              <BidiText text={current.literalGloss} dir={dir} className="text-[var(--text-soft)]" />
            </div>
          )}

          {current.arabiziLegend && current.arabiziLegend.length > 0 && (
            <ArabiziLegendStrip entries={current.arabiziLegend} compact />
          )}

          {(noteText || secondaryTip || current.regionNote) && (
            <div className="max-w-[26rem] space-y-1 text-[0.82rem] leading-relaxed text-[var(--muted)]">
              {noteText && (
                <div>
                  <BidiText text={noteText} dir={dir} />
                </div>
              )}
              {secondaryTip && (
                <div className="text-[0.78rem] text-[var(--note)]">
                  <BidiText text={secondaryTip} dir={dir} />
                </div>
              )}
              {current.regionNote && (
                <div className="text-[11.5px] text-[var(--faint)]">
                  Region: <BidiText text={current.regionNote} dir={dir} />
                </div>
              )}
            </div>
          )}

          {matchedInlineRule && !current.arabiziLegend?.length && (
            <div
              dir="ltr"
              className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[0.8rem] text-[var(--text-soft)]"
            >
              <span className="font-medium text-[var(--note)]">
                {matchedInlineRule.label}:
              </span>
              <span className="text-[var(--text-soft)]">
                <BidiText
                  text={matchedInlineRule.pattern.replace(/\s*·\s*/g, ", ")}
                  dir={dir}
                />
              </span>
            </div>
          )}

          {current.exampleAr && (
            <div className="flex w-full min-w-0 flex-col items-center gap-0.5 pt-0.5">
              <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                <div
                  className={`${dir === "rtl" ? "arabic-reading" : "target-reading"} min-w-0 max-w-full break-words text-[1.18rem] font-medium text-[var(--text)] sm:text-[1.34rem]`}
                  dir={dir}
                >
                  {onInspectWord ? (
                    <ClickableArabic
                      text={current.exampleAr}
                      onInspect={onInspectWord}
                      dir={dir}
                      lang={htmlLang}
                      wordCharRegex={wordCharRegex}
                    />
                  ) : (
                    <span
                      className={dir === "rtl" ? "arabic-inline" : "target-inline"}
                      lang={htmlLang}
                      dir={dir}
                    >
                      {current.exampleAr}
                    </span>
                  )}
                </div>
                <SpeakButton
                  text={current.exampleAr}
                  dialectId={dialectId}
                  variant="icon"
                  className="h-11 w-11 sm:h-8 sm:w-8"
                />
              </div>
              {showExampleTranslit && (
                <div className="text-[0.82rem] text-[var(--text-soft)]">
                  {current.exampleTr}
                </div>
              )}
              {current.exampleEn && (
                <div className="text-[0.8rem] text-[var(--muted)]">
                  <BidiText text={current.exampleEn} dir={dir} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
