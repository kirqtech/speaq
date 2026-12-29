"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCcw, Sparkles, X } from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { getScriptBootcamp, type ScriptBootcampCard } from "@/data/script-bootcamps";
import type { TrackId } from "@/lib/languages/types";

export interface ScriptBootcampModalProps {
  open: boolean;
  onClose: () => void;
  scriptKey: string;
  dialectId: TrackId;
}

function LetterFormGrid({
  forms,
  lang,
}: {
  forms: NonNullable<ScriptBootcampCard["forms"]>;
  lang: string;
}) {
  const isArabic = lang === "ar";
  const entries = [
    { label: "Alone", glyph: forms.isolated },
    { label: "Initial", glyph: forms.initial },
    { label: "Medial", glyph: forms.medial },
    { label: "Final", glyph: forms.final },
  ];

  return (
    <div className="mt-3 rounded-[10px] bg-[var(--panel)] px-2.5 py-2">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[0.65rem] font-medium tracking-wide text-[var(--faint)] uppercase">
        <span>Letter shapes</span>
        {isArabic ? <span className="normal-case tracking-normal">Read right to left ←</span> : null}
      </div>
      <div
        dir={isArabic ? "rtl" : "ltr"}
        className="grid grid-cols-4 divide-x divide-[var(--border)] rtl:divide-x-reverse"
      >
        {entries.map((entry) => (
          <div key={entry.label} className="flex flex-col items-center gap-0.5 px-1 text-center">
            <span
              lang={lang}
              dir={isArabic ? "rtl" : "ltr"}
              className={`${
                isArabic ? "arabic-inline text-[1.25rem]" : "text-[1.08rem]"
              } leading-relaxed text-[var(--text)]`}
            >
              {entry.glyph}
            </span>
            <span className="text-[0.64rem] text-[var(--faint)]">{entry.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function getGlyphTypographyClass(glyph: string, isArabic: boolean): string {
  const trimmed = glyph.trim();
  const isLongGroup = trimmed.length >= 10 || trimmed.split(/\s+/).length >= 4;
  if (isArabic) {
    return isLongGroup
      ? "arabic-inline text-[1.15rem] sm:text-[1.25rem] leading-[1.85]"
      : "arabic-inline text-[1.6rem] leading-relaxed";
  }
  return isLongGroup
    ? "text-[1.18rem] font-semibold leading-snug"
    : "text-[1.4rem] font-semibold leading-snug";
}

function getCardBadge(card: ScriptBootcampCard): { label: string; tone: "accent" | "note" | "neutral" } | null {
  if (card.isNonConnector) {
    return { label: "Non-connector", tone: "note" };
  }
  if (card.isSunLetter) {
    return { label: "Sun letter", tone: "accent" };
  }
  if (card.tag === "moon letters") {
    return { label: "Moon letters", tone: "neutral" };
  }
  if (card.tag === "signature") {
    return { label: "Signature", tone: "accent" };
  }
  if (card.tag === "false friend") {
    return { label: "False friend", tone: "note" };
  }
  if (card.tag === "ligature" || card.tag === "special") {
    return { label: card.tag === "ligature" ? "Ligature" : "Special form", tone: "neutral" };
  }
  return null;
}

export function ScriptBootcampModal({
  open,
  onClose,
  scriptKey,
  dialectId,
}: ScriptBootcampModalProps) {
  const bootcamp = getScriptBootcamp(scriptKey);
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isVisible = mounted && open && Boolean(bootcamp);
  useFocusTrap(dialogRef, isVisible);
  const drag = useSheetDragDismiss({
    open: isVisible,
    onClose,
    scrollRef,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    setAnswers({});
  }, [open, scriptKey]);

  useEffect(() => {
    if (!isVisible) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [isVisible, activeIndex, scriptKey]);

  useEffect(() => {
    if (!isVisible || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isVisible, onClose]);

  const handleTabKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>, idx: number, count: number) => {
      let nextIdx: number | null = null;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % count;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + count) % count;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = count - 1;
      if (nextIdx === null) return;
      e.preventDefault();
      setActiveIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    },
    []
  );

  if (!isVisible || !bootcamp) return null;

  const isArabic = bootcamp.dir === "rtl";
  const translitLabel = bootcamp.translitLabel ?? (bootcamp.key === "arabic" ? "Arabizi" : "Translit");
  const currentModule = bootcamp.modules[activeIndex] ?? bootcamp.modules[0];
  if (!currentModule) return null;
  const quizItems = currentModule.quiz ?? [];
  const answeredCount = quizItems.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = quizItems.filter((q) => answers[q.id] === q.answerIndex).length;
  const quizComplete = quizItems.length > 0 && answeredCount === quizItems.length;

  const modal = (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={bootcamp.title}
        style={drag.sheetStyle}
        {...drag.sheetProps}
        onClick={(e) => e.stopPropagation()}
        className="overlay-surface animate-sheet-up sm:animate-fade-up flex max-h-[90dvh] w-full max-w-[46rem] flex-col overflow-hidden rounded-t-[24px] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:max-h-[min(88dvh,46rem)] sm:rounded-[18px] sm:p-6"
      >
        {/* Mobile sheet drag handle */}
        <div
          {...drag.handleProps}
          className="-mt-2 mb-2 flex cursor-grab items-center justify-center py-2 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Header */}
        <div
          {...drag.handleProps}
          className="mb-3 flex shrink-0 items-start justify-between gap-4"
        >
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[0.7rem] font-medium text-[var(--accent-strong)]">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                Optional · Skip anytime
              </span>
              <span className="text-[0.72rem] text-[var(--faint)]">
                ~{bootcamp.estimatedMinutes} min
              </span>
            </div>
            <h2 className="font-display-serif m-0 text-[1.45rem] font-normal text-[var(--text)] sm:text-[1.6rem]">
              {bootcamp.title}
            </h2>
            <p className="mt-1 mb-0 max-w-[38rem] text-[0.84rem] leading-relaxed text-[var(--muted)]">
              {bootcamp.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close script bootcamp"
            className="icon-button h-11 w-11 min-h-[44px] min-w-[44px] shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Module tabs */}
        <div
          className="mb-4 flex shrink-0 gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Script bootcamp modules"
        >
          {bootcamp.modules.map((mod, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={mod.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`bootcamp-tab-${mod.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`bootcamp-panel-${mod.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx, bootcamp.modules.length)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[0.78rem] font-medium transition ${
                  active
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "border-transparent bg-[var(--panel-soft)] text-[var(--muted)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)]"
                }`}
              >
                {mod.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div
          ref={scrollRef}
          id={`bootcamp-panel-${currentModule.id}`}
          role="tabpanel"
          aria-labelledby={`bootcamp-tab-${currentModule.id}`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
        >
          <div className="mb-4">
            <h3 className="m-0 text-[1.05rem] font-medium text-[var(--text)]">
              {currentModule.title}
            </h3>
            <p className="mt-1 mb-0 text-[0.84rem] leading-relaxed text-[var(--muted)]">
              {currentModule.intro}
            </p>
            {currentModule.callout ? (
              <div className="mt-3 rounded-[12px] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                {currentModule.callout}
              </div>
            ) : null}
          </div>

          {currentModule.cards.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentModule.cards.map((card) => {
                const badge = getCardBadge(card);
                const glyphClass = getGlyphTypographyClass(card.glyph, isArabic);
                return (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-[14px] bg-[var(--panel-soft)] p-3.5 transition hover:bg-[var(--panel-raised)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <span
                            lang={bootcamp.htmlLang}
                            dir={isArabic ? "rtl" : "ltr"}
                            className={`${glyphClass} text-[var(--accent-strong)]`}
                          >
                            {card.glyph}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[0.88rem] font-medium text-[var(--text)]">
                                {card.name}
                              </span>
                              {badge ? (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[0.65rem] font-medium ${
                                    badge.tone === "accent"
                                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                                      : badge.tone === "note"
                                        ? "bg-[var(--note-soft)] text-[var(--note)]"
                                        : "bg-[var(--panel)] text-[var(--muted)]"
                                  }`}
                                >
                                  {badge.label}
                                </span>
                              ) : null}
                            </div>
                            {card.translit ? (
                              <span className="text-[0.72rem] font-medium text-[var(--accent)]">
                                {translitLabel}: {card.translit}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        {card.ttsText ? (
                          <SpeakButton
                            text={card.ttsText}
                            dialectId={dialectId}
                            variant="icon"
                            label={`Listen to ${card.name}`}
                            className="shrink-0"
                          />
                        ) : null}
                      </div>

                      <div className="mt-2 text-[0.82rem] text-[var(--text)]">{card.sound}</div>
                      {card.hint ? (
                        <p className="mt-1 mb-0 text-[0.76rem] leading-relaxed text-[var(--muted)]">
                          {card.hint}
                        </p>
                      ) : null}

                      {card.forms ? (
                        <LetterFormGrid forms={card.forms} lang={bootcamp.htmlLang} />
                      ) : null}
                    </div>

                    {card.example ? (
                      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-[var(--border)] pt-2.5 text-[0.78rem]">
                        <span
                          lang={bootcamp.htmlLang}
                          dir={isArabic ? "rtl" : "ltr"}
                          className={`${
                            isArabic ? "arabic-inline text-[1.08rem] leading-relaxed" : "font-medium"
                          } min-w-0 text-[var(--text)]`}
                        >
                          {card.example}
                        </span>
                        <span className="min-w-0 text-[var(--muted)]">
                          {card.exampleTr ? card.exampleTr : ""}
                          {card.exampleTr && card.exampleEn ? " · " : ""}
                          {card.exampleEn ? card.exampleEn : ""}
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {quizItems.length > 0 ? (
            <div className={currentModule.cards.length > 0 ? "mt-6 border-t border-[var(--border)] pt-4" : ""}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[0.76rem] font-medium tracking-wide text-[var(--muted)] uppercase">
                  Mini Check · {answeredCount}/{quizItems.length} answered
                  {answeredCount > 0 ? ` · ${correctCount} right` : ""}
                </span>
                {answeredCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="button button--ghost inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-[0.74rem]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Retry quiz
                  </button>
                ) : null}
              </div>

              {quizComplete ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[var(--correct-soft)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-[0.9rem] font-medium text-[var(--correct-strong)]">
                      {correctCount === quizItems.length
                        ? `Perfect score — ${correctCount}/${quizItems.length}`
                        : `You got ${correctCount} of ${quizItems.length} right`}
                    </div>
                    <p className="mt-0.5 mb-0 text-[0.78rem] text-[var(--text-soft)]">
                      {correctCount === quizItems.length
                        ? "You're ready to jump into practice cards whenever you like."
                        : "Review the notes below or retry to lock in the tricky ones."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="button button--ghost inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : null}

              <div className="divide-y divide-[var(--border)]">
                {quizItems.map((item, qIdx) => {
                  const chosen = answers[item.id];
                  const isAnswered = chosen !== undefined;
                  const isCorrect = chosen === item.answerIndex;
                  const isGlyphRtl = (item.glyphDir ?? bootcamp.dir) === "rtl";

                  return (
                    <div key={item.id} className="py-4 first:pt-2 last:pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="m-0 min-w-0 flex-1 text-[0.88rem] font-medium text-[var(--text)]">
                          {qIdx + 1}. {item.prompt}
                        </p>
                        {item.glyph ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              lang={item.glyphLang ?? bootcamp.htmlLang}
                              dir={isGlyphRtl ? "rtl" : "ltr"}
                              className={`${
                                isGlyphRtl
                                  ? "arabic-inline text-[1.28rem] leading-relaxed"
                                  : "text-[1.05rem] font-semibold"
                              } rounded-[8px] bg-[var(--panel-raised)] px-2.5 py-0.5 text-[var(--accent-strong)]`}
                            >
                              {item.glyph}
                            </span>
                            {item.ttsText ? (
                              <SpeakButton
                                text={item.ttsText}
                                dialectId={dialectId}
                                variant="icon"
                                label="Play example"
                              />
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                        {item.options.map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          const right = optIdx === item.answerIndex;
                          let cls =
                            "border-[var(--border-strong)] bg-[var(--panel-soft)] text-[var(--text)] hover:bg-[var(--panel-raised)]";
                          if (isAnswered) {
                            if (right) {
                              cls =
                                "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]";
                            } else if (selected && !right) {
                              cls =
                                "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]";
                            } else {
                              cls =
                                "border-[var(--border)] bg-transparent text-[var(--faint)] opacity-70";
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isAnswered}
                              aria-pressed={selected}
                              onClick={() =>
                                setAnswers((prev) =>
                                  prev[item.id] !== undefined ? prev : { ...prev, [item.id]: optIdx }
                                )
                              }
                              className={`flex min-h-[42px] items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left text-[0.82rem] transition disabled:cursor-default ${cls}`}
                            >
                              <span className="min-w-0">{opt}</span>
                              {isAnswered && right ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      <div aria-live="polite" className="min-h-0">
                        {isAnswered ? (
                          <p
                            className={`mt-2.5 mb-0 text-[0.78rem] leading-relaxed ${
                              isCorrect ? "text-[var(--correct-strong)]" : "text-[var(--muted)]"
                            }`}
                          >
                            {isCorrect ? "Nice! " : "Good try — "}
                            {item.explanation}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[0.8rem] text-[var(--muted)] transition hover:text-[var(--text)]"
          >
            Already know this script? Close
          </button>

          <div className="flex items-center gap-2">
            {activeIndex > 0 ? (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="button button--ghost min-h-[38px] rounded-full px-4 py-1.5 text-[0.8rem]"
              >
                Back
              </button>
            ) : null}
            {activeIndex < bootcamp.modules.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => Math.min(bootcamp.modules.length - 1, i + 1))
                }
                className="button button--primary min-h-[38px] rounded-full px-4 py-1.5 text-[0.8rem]"
              >
                Next module
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="button button--primary min-h-[38px] rounded-full px-4 py-1.5 text-[0.8rem]"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
