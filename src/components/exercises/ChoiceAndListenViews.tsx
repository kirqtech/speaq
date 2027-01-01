"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { shouldFadeTranslit } from "@/lib/engine/adaptive-policy";
import {
  buildClozeOptionDisplay,
  maskClozeEnglishHint,
} from "@/lib/engine/exercise-generator";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ExerciseItem, ExerciseOption } from "@/lib/engine/types";
import type { ArabiziSettings } from "@/db/schema";
import { ClickableArabic } from "../ClickableArabic";
import { InvisibleInk } from "../InvisibleInk";
import { SpeakButton } from "../SpeakButton";
import {
  BidiText,
  VoiceOrbControls,
  maskClozeVoweled,
  type AudioCueController,
} from "./helpers";

export function ChoiceAndListenViews({
  current,
  dialectId,
  arabiziSettings,
  displayedArabic,
  showFullHarakatPeek,
  inkEnabled,
  inkRevealed,
  feedback,
  submitting,
  selectedOptionId,
  typedInput,
  inputRef,
  audioCue,
  onSelectOption,
  onChangeTypedInput,
  onSubmitTyped,
  onInspectWord,
  onTapCue,
  onSkipCard,
  onPeekScript,
  onPeekTranslit,
  stageNumber,
}: {
  current: ExerciseItem;
  dialectId: TrackId;
  arabiziSettings: ArabiziSettings;
  displayedArabic?: string;
  showFullHarakatPeek: boolean;
  inkEnabled: boolean;
  inkRevealed: boolean;
  feedback: boolean;
  submitting: boolean;
  selectedOptionId: string | null;
  typedInput: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  audioCue: AudioCueController;
  onSelectOption: (opt: ExerciseOption) => void;
  onChangeTypedInput: (val: string) => void;
  onSubmitTyped: () => void;
  onInspectWord?: (word: string) => void;
  onTapCue?: () => void;
  onSkipCard?: () => void;
  onPeekScript?: () => void;
  onPeekTranslit?: () => void;
  stageNumber?: number;
}) {
  const [peekArabic, setPeekArabic] = useState(false);
  const [clozeTrPeeked, setClozeTrPeeked] = useState(false);

  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const dir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const wordCharRegex = pack.scriptAdapter.wordCharRegex;
  const nativeScriptLabel = pack.features.nativeScriptLabel ?? meta.shortName;
  const showTranslit = Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode);

  const isAudioFirst = current.kind === "audio_first_pick";
  const isMinimalPair = current.kind === "minimal_pair_snipe";
  const isRegisterSwap = current.kind === "register_swap";
  const isTypedRegisterSwap = isRegisterSwap && !current.options?.length;
  const isTypedVerbDrill = current.kind === "verb_drill" && !current.options?.length;
  const isTypedFallback = isTypedRegisterSwap || isTypedVerbDrill;
  const fadeClozeTr =
    current.kind === "cloze" &&
    shouldFadeTranslit({ harakatStage: current.harakatStage, stageNumber });

  useEffect(() => {
    setPeekArabic(false);
    setClozeTrPeeked(false);
  }, [current.id]);

  // Auto-play audio once on mount for ear-first drills (gracefully handles autoplay block)
  useEffect(() => {
    if ((isAudioFirst || isMinimalPair) && !feedback) {
      const id = window.setTimeout(() => {
        void audioCue.play(false, true);
      }, 120);
      return () => window.clearTimeout(id);
    }
    return undefined;
    // Trigger strictly on card change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  const clozeVoweled =
    current.kind === "cloze" && pack.features.hasHarakatFading
      ? maskClozeVoweled(current)
      : null;

  const liveMatch = isTypedFallback
    ? pack.matcher.gradeTextInput({
        trackId: dialectId,
        userInput: typedInput,
        expectedTarget: current.expectedArabic,
        expectedTranslit: current.expectedTranslit,
        arabiziSettings,
        fuzzy: true,
      })
    : null;

  const showArabicCurtain = isAudioFirst && !feedback && !peekArabic;

  return (
    <div className="flex w-full max-w-[42rem] flex-col items-center">
      {/* Minimal Pair HVPT Focus */}
      {isMinimalPair && current.minimalPairMeta && (
        <div className="mb-3 flex w-full min-w-0 flex-col items-center gap-1 text-center">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[0.86rem] font-medium text-[var(--note)]">
            <span
              className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} break-words text-[1.08rem] font-semibold text-[var(--text)]`}
              lang={htmlLang}
              dir={dir}
            >
              {current.minimalPairMeta.focusRule}
            </span>
          </div>
          {current.minimalPairMeta.pairHint && (
            <p className="m-0 max-w-[28rem] text-[0.78rem] text-[var(--muted)]">
              <BidiText text={current.minimalPairMeta.pairHint} dir={dir} />
            </p>
          )}
        </div>
      )}

      {/* Register Swap Direction */}
      {isRegisterSwap && current.registerMeta && (
        <div className="mb-2.5 flex w-full min-w-0 flex-wrap items-center justify-center gap-1.5 text-[0.8rem] font-medium">
          <span
            className={
              current.registerMeta.sourceRegister === "fusha"
                ? "text-[var(--warn)]"
                : "text-[var(--note)]"
            }
          >
            {current.registerMeta.sourceLabel}
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
          <span className="text-[var(--accent-strong)]">
            {current.registerMeta.targetLabel}
          </span>
        </div>
      )}

      {/* Audio-First / Minimal-Pair Prominent --voice Controls */}
      {(isAudioFirst || isMinimalPair) && (
        <div className="my-2 flex w-full flex-col items-center gap-3 animate-fade-up">
          <VoiceOrbControls
            audioCue={audioCue}
            onTapCue={onTapCue}
            promptLabel={
              isMinimalPair ? "Which sound did you hear?" : "Listen first, then choose"
            }
          />
          {audioCue.status === "error" && !feedback && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-center text-[0.78rem] text-[var(--muted)]">
              <span>
                {audioCue.hasSpeechFallback
                  ? "Studio voice is unavailable — try device voice, peek the script, or skip."
                  : "Audio is unavailable right now — peek the script or skip this card."}
              </span>
              {onSkipCard && (
                <button
                  type="button"
                  onClick={onSkipCard}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-strong)] px-3.5 text-[0.76rem] font-medium text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:text-[var(--text)] sm:min-h-[2.4rem]"
                >
                  Skip card
                </button>
              )}
            </div>
          )}
          {isAudioFirst && current.promptArabic && (
            <div className="flex min-h-[3.6rem] w-full flex-col items-center justify-center gap-1.5">
              {showArabicCurtain ? (
                <button
                  type="button"
                  onClick={() => {
                    onTapCue?.();
                    onPeekScript?.();
                    setPeekArabic(true);
                  }}
                  className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-4 py-1.5 text-[0.78rem] font-medium text-[var(--muted)] transition hover:border-[var(--voice-line)] hover:text-[var(--text)]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Peek {nativeScriptLabel} script</span>
                </button>
              ) : (
                <div className="flex flex-col items-center gap-1 animate-fade-up">
                  <div className="arabic-display-slot flex min-h-[3.2rem] items-center justify-center">
                    <span
                      className={`${dir === "rtl" ? "arabic-display" : "target-display"} font-semibold text-[var(--text)]`}
                      lang={htmlLang}
                      dir={dir}
                    >
                      {displayedArabic ?? current.promptArabic}
                    </span>
                  </div>
                  {!feedback && (
                    <button
                      type="button"
                      onClick={() => setPeekArabic(false)}
                      className="inline-flex min-h-[2.75rem] items-center gap-1 text-[0.75rem] text-[var(--muted)] hover:text-[var(--text)] sm:min-h-0"
                    >
                      <EyeOff className="h-3 w-3" /> Hide script
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Standard target prompt with Invisible Ink & SpeakButton */}
      {current.promptArabic &&
        !isAudioFirst &&
        !isMinimalPair &&
        current.kind !== "cloze" && (
          <div
            key={current.id}
            className="my-2 flex w-full max-w-[40rem] flex-col items-center gap-2.5 animate-fade-up"
          >
            <div className="arabic-display-slot flex min-h-[4rem] w-full items-center justify-center">
              <InvisibleInk
                text={displayedArabic ?? ""}
                enabled={current.invisibleInkEligible && inkEnabled}
                concealed={!inkRevealed && !feedback}
                dialect={dialectId}
                dir={dir}
                lang={htmlLang}
              >
                {displayedArabic}
              </InvisibleInk>
            </div>
            {isRegisterSwap &&
              current.promptTranslit &&
              showTranslit &&
              pack.scriptAdapter.normalizeForComparison(current.promptTranslit) !==
                pack.scriptAdapter.normalizeForComparison(current.promptArabic) && (
                <div className="text-[0.88rem] text-[var(--muted)]">
                  {current.promptTranslit}
                </div>
              )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <SpeakButton
                text={isRegisterSwap ? current.promptArabic : current.expectedArabic}
                dialectId={dialectId}
                label="Listen"
                className="min-h-[2.75rem] px-4 sm:min-h-[2.2rem]"
              />
              <SpeakButton
                text={isRegisterSwap ? current.promptArabic : current.expectedArabic}
                dialectId={dialectId}
                slow
                variant="icon"
                className="h-11 w-11 sm:h-8 sm:w-8"
              />
            </div>
          </div>
        )}

      {/* Cloze sentence with English context, replayable audio & ClickableArabic */}
      {current.kind === "cloze" && current.sentenceParts && (
        <div className="my-4 flex w-full flex-col items-center gap-2.5 animate-fade-up">
          {current.promptEn && (
            <p className="m-0 max-w-[32rem] text-center text-[0.95rem] font-medium text-[var(--text-soft)] sm:text-[1.02rem]">
              <BidiText
                text={
                  feedback
                    ? current.promptEn
                    : maskClozeEnglishHint(current.promptEn, current.expectedEn) ?? current.promptEn
                }
                dir={dir}
              />
            </p>
          )}
          {showFullHarakatPeek && clozeVoweled && !feedback ? (
            <div
              dir={dir}
              lang={htmlLang}
              className={`${dir === "rtl" ? "arabic-reading text-[1.7rem] sm:text-[2.1rem]" : "target-reading text-[1.45rem] sm:text-[1.75rem]"} text-center font-semibold text-[var(--text)]`}
            >
              {clozeVoweled}
            </div>
          ) : (
            <div
              dir={dir}
              lang={htmlLang}
              className={`${dir === "rtl" ? "arabic-reading text-[1.7rem] sm:text-[2.15rem]" : "target-reading text-[1.45rem] sm:text-[1.75rem]"} flex flex-wrap items-center justify-center gap-2 font-semibold text-[var(--text)]`}
            >
              {onInspectWord ? (
                <ClickableArabic
                  text={current.sentenceParts.before}
                  onInspect={onInspectWord}
                  dir={dir}
                  lang={htmlLang}
                  wordCharRegex={wordCharRegex}
                />
              ) : (
                <bdi dir={dir}>{current.sentenceParts.before}</bdi>
              )}
              <span className="inline-block min-w-[4.5rem] rounded-[10px] border border-dashed border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-0.5 text-center text-[var(--accent-strong)]">
                {feedback ? current.sentenceParts.blank : "___"}
              </span>
              {onInspectWord ? (
                <ClickableArabic
                  text={current.sentenceParts.after}
                  onInspect={onInspectWord}
                  dir={dir}
                  lang={htmlLang}
                  wordCharRegex={wordCharRegex}
                />
              ) : (
                <bdi dir={dir}>{current.sentenceParts.after}</bdi>
              )}
            </div>
          )}
          {/* Full sentence audio is gated post-answer so cloze never spoils the missing word */}
          {((current.exampleAr && feedback) ||
            (showTranslit && fadeClozeTr && !clozeTrPeeked && !feedback)) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {current.exampleAr && feedback && (
                <>
                  <SpeakButton
                    text={current.exampleAr}
                    dialectId={dialectId}
                    label="Hear sentence"
                    className="min-h-[44px] px-4 sm:min-h-[2.2rem]"
                  />
                  <SpeakButton
                    text={current.exampleAr}
                    dialectId={dialectId}
                    slow
                    variant="icon"
                    className="h-11 w-11 sm:h-8 sm:w-8"
                  />
                </>
              )}
              {showTranslit && fadeClozeTr && !clozeTrPeeked && !feedback && (
                <button
                  type="button"
                  onClick={() => {
                    onTapCue?.();
                    setClozeTrPeeked(true);
                    onPeekTranslit?.();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-3.5 text-[0.74rem] font-medium text-[var(--muted)] transition hover:border-[var(--accent-line)] hover:text-[var(--text)] sm:min-h-[2.1rem]"
                >
                  Show tr
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Verb drill metadata */}
      {current.kind === "verb_drill" && current.verbMeta && (
        <div className="my-2 flex w-full min-w-0 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center">
          <span className="text-[0.84rem] font-medium text-[var(--note)]">
            <BidiText text={current.verbMeta.pronounLabel} dir={dir} /> · {current.verbMeta.tenseLabel}
          </span>
          <span
            className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} text-[1.22rem] text-[var(--text-soft)]`}
            lang={htmlLang}
            dir={dir}
          >
            {current.verbMeta.lemmaAr}
          </span>
          <span className="text-[0.84rem] text-[var(--muted)]">
            ({current.verbMeta.meaningEn})
          </span>
        </div>
      )}

      {/* English prompt for target-language or contrast choices */}
      {(current.kind === "arabic_choice" ||
        current.kind === "contrast_pick" ||
        (isRegisterSwap && current.promptEn)) && (
        <div className="my-2 text-center">
          <div className="text-[1.4rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.75rem]">
            {current.promptEn ? <BidiText text={current.promptEn} dir={dir} /> : null}
          </div>
          {feedback &&
            isRegisterSwap &&
            (current.grammarNote ?? current.memoryTip) && (
              <div className="mt-1.5 text-[0.8rem] text-[var(--muted)]">
                <BidiText text={current.grammarNote ?? current.memoryTip ?? ""} dir={dir} />
              </div>
            )}
        </div>
      )}

      {/* Choice buttons (48px+ tall; oversized cards for minimal pairs) */}
      {current.options && current.options.length > 0 && (
        <div
          key={`opts:${current.id}`}
          className={`mt-5 grid w-full gap-2.5 ${
            isMinimalPair && current.options.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2"
          }`}
        >
          {current.options.map((opt, idx) => {
            const chosen = selectedOptionId === opt.id;
            let stateCls = "surface-card nateq-card-hover";
            if (feedback) {
              if (opt.isCorrect) {
                stateCls = "border-[var(--correct-line)] bg-[var(--correct-soft)]";
              } else if (chosen) {
                stateCls =
                  "border-[var(--error)] bg-[var(--error-soft)] animate-word-nudge";
              } else {
                stateCls = "opacity-45";
              }
            }
            const clozeDisplay =
              current.kind === "cloze"
                ? buildClozeOptionDisplay({
                    option: opt,
                    showTranslit: showTranslit && (!fadeClozeTr || clozeTrPeeked || feedback),
                  })
                : null;
            const rawSublabel = clozeDisplay
              ? clozeDisplay.sublabel ?? undefined
              : opt.sublabel ?? (isMinimalPair && opt.arabic ? opt.label : undefined);
            const showSublabel = Boolean(
              rawSublabel &&
                (!opt.arabic ||
                  showTranslit ||
                  pack.scriptAdapter.normalizeForComparison(rawSublabel) !==
                    pack.scriptAdapter.normalizeForComparison(opt.arabic))
            );
            return (
              <button
                key={`${current.id}:${opt.id}:${idx}`}
                type="button"
                disabled={feedback || submitting}
                onClick={() => onSelectOption(opt)}
                className={`nateq-card flex w-full min-w-0 items-center justify-between gap-3 px-4 py-3 text-left transition active:scale-[0.99] ${
                  isMinimalPair ? "min-h-[4.25rem]" : "min-h-[3.25rem]"
                } ${stateCls}`}
              >
                <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/40 text-[11px] tabular-nums text-[var(--muted)] sm:flex">
                  {idx + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {opt.arabic ? (
                    <bdi
                      dir={dir}
                      lang={htmlLang}
                      className={`w-full font-semibold text-[var(--text)] ${
                        dir === "rtl"
                          ? `arabic-inline text-right ${isMinimalPair ? "text-[1.6rem]" : "text-[1.35rem]"}`
                          : `target-inline text-left ${isMinimalPair ? "text-[1.35rem]" : "text-[1.08rem]"}`
                      }`}
                    >
                      {opt.arabic}
                    </bdi>
                  ) : (
                    <span className="w-full break-words text-left text-[0.95rem] font-medium text-[var(--text)]">
                      {opt.label}
                    </span>
                  )}
                  {showSublabel && (
                    <span
                      className={`text-[0.78rem] text-[var(--muted)] ${
                        current.kind === "cloze" ? "opacity-75" : ""
                      } ${opt.arabic && dir === "rtl" ? "text-right" : "text-left"}`}
                    >
                      {rawSublabel}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Typed Register Swap / Stage 3+ Verb Drill fallback when no MCQ options provided */}
      {isTypedFallback && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitTyped();
          }}
          className="kb-compact-form mt-5 flex w-full max-w-[30rem] flex-col items-center gap-2.5"
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            enterKeyHint="done"
            dir={dir === "rtl" ? (/[\u0600-\u06FF]/.test(typedInput) ? "rtl" : "ltr") : dir}
            lang={dir === "rtl" ? (/[\u0600-\u06FF]/.test(typedInput) ? htmlLang : "en") : htmlLang}
            value={typedInput}
            disabled={feedback}
            onChange={(e) => onChangeTypedInput(e.target.value)}
            placeholder={
              isTypedVerbDrill
                ? pack.features.hasArabizi
                  ? "Type conjugated form (Arabic or Arabizi)…"
                  : meta.prompts.typingPlaceholder ?? `Type conjugated ${nativeScriptLabel}…`
                : meta.prompts.typingPlaceholder ?? "Type natural spoken phrasing…"
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`w-full rounded-[14px] border bg-white/[0.03] px-4 py-3 text-center text-[1.125rem] tracking-[0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              !typedInput
                ? "border-white/[0.09] text-[var(--text)] focus:border-[var(--accent)]"
                : liveMatch?.complete
                  ? "border-[var(--correct)] text-[var(--text)]"
                  : !liveMatch || liveMatch.validPrefix
                    ? "border-[var(--accent-line)] text-[var(--text)]"
                    : "border-[var(--error-line)] text-[var(--error-strong)]"
            }`}
          />
          {liveMatch?.complete && !feedback && (
            <span className="text-[0.78rem] font-medium text-[var(--correct)]">
              Exact match<span className="hidden sm:inline"> — hit Enter</span>
            </span>
          )}
        </form>
      )}
    </div>
  );
}
