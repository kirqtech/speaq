"use client";

import { useEffect, useRef, useState } from "react";
import { Check, RotateCcw, Sparkles, X } from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { useFocusTrap } from "@/hooks/useFocusTrap";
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
    { label: "Final", glyph: forms.final },
    { label: "Medial", glyph: forms.medial },
    { label: "Initial", glyph: forms.initial },
    { label: "Alone", glyph: forms.isolated },
  ];

  return (
    <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-[10px] border border-white/[0.06] bg-black/25 p-2">
      {entries.map((entry) => (
        <div key={entry.label} className="flex flex-col items-center gap-0.5 text-center">
          <span
            lang={lang}
            dir={isArabic ? "rtl" : "ltr"}
            className={`${isArabic ? "arabic-inline text-[1.2rem]" : "text-[1.05rem]"} leading-snug text-[var(--text)]`}
          >
            {entry.glyph}
          </span>
          <span className="text-[0.62rem] tracking-wide text-[var(--text-muted)] uppercase">
            {entry.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ScriptBootcampModal({
  open,
  onClose,
  scriptKey,
  dialectId,
}: ScriptBootcampModalProps) {
  const bootcamp = getScriptBootcamp(scriptKey);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open && Boolean(bootcamp));

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    setAnswers({});
  }, [open, scriptKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !bootcamp) return null;

  const isArabic = bootcamp.dir === "rtl";
  const currentModule = bootcamp.modules[activeIndex] ?? bootcamp.modules[0];
  if (!currentModule) return null;
  const quizItems = currentModule.quiz ?? [];
  const answeredCount = quizItems.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = quizItems.filter((q) => answers[q.id] === q.answerIndex).length;

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={bootcamp.title}
        onClick={(e) => e.stopPropagation()}
        className="overlay-surface animate-sheet-up sm:animate-fade-up flex max-h-[90dvh] w-full max-w-[46rem] flex-col overflow-hidden rounded-t-[24px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:max-h-[min(88dvh,46rem)] sm:rounded-[18px] sm:p-6"
      >
        {/* Header */}
        <div className="mb-3 flex shrink-0 items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(var(--accent-rgb),0.32)] bg-[rgba(var(--accent-rgb),0.1)] px-2.5 py-0.5 text-[0.7rem] font-medium tracking-wide text-[var(--accent-strong)]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Optional · Skip anytime
              </span>
              <span className="text-[0.72rem] text-[var(--text-muted)]">
                ~{bootcamp.estimatedMinutes} min
              </span>
            </div>
            <h2 className="font-display-serif m-0 text-[1.45rem] font-normal text-[var(--text)] sm:text-[1.6rem]">
              {bootcamp.title}
            </h2>
            <p className="mt-1 mb-0 max-w-[38rem] text-[0.84rem] leading-relaxed text-[var(--text-muted)]">
              {bootcamp.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close script bootcamp"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[var(--text-muted)] transition hover:bg-white/[0.08] hover:text-[var(--text)]"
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
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIndex(idx)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[0.78rem] font-medium transition ${
                  active
                    ? "border-[rgba(var(--accent-rgb),0.55)] bg-[rgba(var(--accent-rgb),0.16)] text-[var(--accent-strong)]"
                    : "border-white/[0.08] bg-white/[0.03] text-[var(--text-muted)] hover:bg-white/[0.06] hover:text-[var(--text)]"
                }`}
              >
                {mod.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="mb-3">
            <h3 className="m-0 text-[1.05rem] font-medium text-[var(--text)]">
              {currentModule.title}
            </h3>
            <p className="mt-1 mb-0 text-[0.84rem] leading-relaxed text-[var(--text-muted)]">
              {currentModule.intro}
            </p>
            {currentModule.callout ? (
              <div className="mt-2.5 rounded-[12px] border border-[rgba(var(--accent-rgb),0.24)] bg-[rgba(var(--accent-rgb),0.07)] px-3.5 py-2.5 text-[0.8rem] leading-relaxed text-[var(--text)]">
                {currentModule.callout}
              </div>
            ) : null}
          </div>

          {currentModule.cards.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentModule.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-[14px] border border-white/[0.08] bg-white/[0.025] p-3.5 transition hover:border-white/[0.14] hover:bg-white/[0.04]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span
                          lang={bootcamp.htmlLang}
                          dir={isArabic ? "rtl" : "ltr"}
                          className={`${
                            isArabic
                              ? "arabic-inline text-[1.55rem]"
                              : "text-[1.35rem] font-semibold"
                          } leading-none text-[var(--accent-strong)]`}
                        >
                          {card.glyph}
                        </span>
                        <div>
                          <div className="text-[0.88rem] font-medium text-[var(--text)]">
                            {card.name}
                          </div>
                          {card.arabizi ? (
                            <span className="text-[0.72rem] font-medium text-[var(--accent)]">
                              Latin/Arabizi: {card.arabizi}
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
                      <p className="mt-1 mb-0 text-[0.76rem] leading-relaxed text-[var(--text-muted)]">
                        {card.hint}
                      </p>
                    ) : null}

                    {card.forms ? (
                      <LetterFormGrid forms={card.forms} lang={bootcamp.htmlLang} />
                    ) : null}
                  </div>

                  {card.example ? (
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[0.78rem]">
                      <span
                        lang={bootcamp.htmlLang}
                        dir={isArabic ? "rtl" : "ltr"}
                        className={`${isArabic ? "arabic-inline text-[1.05rem]" : "font-medium"} text-[var(--text)]`}
                      >
                        {card.example}
                      </span>
                      <span className="text-right text-[var(--text-muted)]">
                        {card.exampleTr ? `${card.exampleTr}` : ""}
                        {card.exampleEn ? ` · ${card.exampleEn}` : ""}
                      </span>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {quizItems.length > 0 ? (
            <div className={currentModule.cards.length > 0 ? "mt-5" : ""}>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-[0.78rem] font-medium tracking-wide text-[var(--text-muted)] uppercase">
                  Mini Check · {answeredCount}/{quizItems.length} answered
                  {answeredCount > 0 ? ` · ${correctCount} right` : ""}
                </span>
                {answeredCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[0.72rem] text-[var(--text-muted)] transition hover:bg-white/[0.06] hover:text-[var(--text)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                ) : null}
              </div>

              <div className="space-y-3">
                {quizItems.map((item, qIdx) => {
                  const chosen = answers[item.id];
                  const isAnswered = chosen !== undefined;
                  const isCorrect = chosen === item.answerIndex;

                  return (
                    <div
                      key={item.id}
                      className="rounded-[14px] border border-white/[0.08] bg-white/[0.025] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="m-0 text-[0.86rem] font-medium text-[var(--text)]">
                          {qIdx + 1}. {item.prompt}
                        </p>
                        {item.glyph ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              lang={item.glyphLang ?? bootcamp.htmlLang}
                              dir={item.glyphDir ?? bootcamp.dir}
                              className={`${
                                item.glyphDir === "rtl"
                                  ? "arabic-inline text-[1.25rem]"
                                  : "text-[1.05rem] font-semibold"
                              } rounded-[8px] border border-white/[0.08] bg-black/30 px-2 py-0.5 text-[var(--accent-strong)]`}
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

                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {item.options.map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          const right = optIdx === item.answerIndex;
                          let cls =
                            "border-white/[0.09] bg-white/[0.03] text-[var(--text)] hover:bg-white/[0.07]";
                          if (isAnswered) {
                            if (right) {
                              cls =
                                "border-emerald-400/50 bg-emerald-500/15 text-emerald-200";
                            } else if (selected && !right) {
                              cls = "border-rose-400/50 bg-rose-500/15 text-rose-200";
                            } else {
                              cls =
                                "border-white/[0.05] bg-white/[0.015] text-[var(--text-muted)] opacity-70";
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [item.id]: optIdx }))
                              }
                              className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-left text-[0.82rem] transition ${cls}`}
                            >
                              <span>{opt}</span>
                              {isAnswered && right ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered ? (
                        <p
                          className={`mt-2 mb-0 text-[0.78rem] leading-relaxed ${
                            isCorrect ? "text-emerald-200/90" : "text-[var(--text-muted)]"
                          }`}
                        >
                          {isCorrect ? "Nice! " : "Good try — "}
                          {item.explanation}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[0.8rem] text-[var(--text-muted)] transition hover:text-[var(--text)]"
          >
            Already know this script? Close
          </button>

          <div className="flex items-center gap-2">
            {activeIndex > 0 ? (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                className="rounded-full border border-white/12 px-3.5 py-1.5 text-[0.8rem] text-[var(--text)] transition hover:bg-white/[0.06]"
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
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-[0.8rem] font-medium text-[var(--ink-on-accent)] transition hover:brightness-110"
              >
                Next module
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-[0.8rem] font-medium text-[var(--ink-on-accent)] transition hover:brightness-110"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
