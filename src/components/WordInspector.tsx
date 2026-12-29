"use client";

import { useEffect, useRef, useState } from "react";
import { BookmarkPlus, Check, Loader2, Network, X } from "lucide-react";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { friendlyMasteryLabel } from "@/lib/copy";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { BidiText } from "./BidiText";
import { SpeakButton } from "./SpeakButton";

interface InspectData {
  query: string;
  primary: {
    id: string;
    arabicVoweled: string;
    arabicPlain: string;
    translit: string[];
    translationEn: string;
    pos: string;
    root: string | null;
    regionNote: string | null;
    notes: string | null;
    exampleAr: string | null;
    exampleTr: string | null;
    exampleEn: string | null;
  } | null;
  rootSiblings: Array<{
    id: string;
    arabicVoweled: string;
    translationEn: string;
    pos: string;
  }>;
  verb: {
    lemmaAr: string;
    meaningEn: string;
    conjugations: {
      present: Record<string, { ar: string; tr: string }>;
      past: Record<string, { ar: string; tr: string }>;
      negatedPresent?: Record<string, { ar: string; tr: string }>;
    };
  } | null;
  contrasts: Array<{
    concept: string;
    shamiAr: string;
    algerianAr: string;
    trapNote: string;
  }>;
  fsrsTracks: Array<{
    skill: string;
    stability: number;
    reps: number;
    harakatStage: number;
  }>;
}

const MASTERY_TRACKS = [
  { skill: "recognition", label: "Recognition" },
  { skill: "listening", label: "Listening" },
  { skill: "production", label: "Production" },
  { skill: "reading_plain", label: "Plain reading" },
] as const;

const MASTERY_PCT: Record<ReturnType<typeof friendlyMasteryLabel>, number> = {
  New: 0,
  Learning: 28,
  Familiar: 56,
  Solid: 82,
  Mastered: 100,
};

export function WordInspector({
  word,
  dialectId,
  onSelectWord,
  onClose,
}: {
  word: string | null;
  dialectId: TrackId;
  onSelectWord: (nextWord: string) => void;
  onClose: () => void;
}) {
  const [data, setData] = useState<InspectData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(dialogRef, Boolean(word));

  const drag = useSheetDragDismiss({
    open: Boolean(word),
    onClose,
    scrollRef,
  });

  useEffect(() => {
    if (!word) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [word, onClose]);

  useEffect(() => {
    if (!word) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setSaved(false);
    setSaveError(null);
    fetch(`/api/lexemes/inspect?q=${encodeURIComponent(word)}&dialect=${dialectId}`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error("Inspect failed");
        return r.json() as Promise<InspectData>;
      })
      .then((d) => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) setData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [word, dialectId]);

  if (!word) return null;

  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const dir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const showTranslit = Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode);
  const masteryTracks = pack.features.hasHarakatFading
    ? MASTERY_TRACKS
    : MASTERY_TRACKS.filter((t) => t.skill !== "reading_plain");
  const snapshotPronouns =
    pack.morphology?.snapshotPronouns ?? (["ana", "enta", "enti", "ehna"] as const);
  const pronounLabels = pack.morphology?.pronounLabels;

  const saveWord = async () => {
    if (!data?.primary) return;
    setSaveError(null);
    try {
      const res = await fetch("/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId,
          lexemeId: data.primary.id,
          arabic: data.primary.arabicVoweled,
          plain: data.primary.arabicPlain,
          translit: data.primary.translit[0] ?? data.primary.arabicPlain,
          en: data.primary.translationEn,
        }),
      });
      if (!res.ok) {
        setSaveError("Couldn't add right now — try again.");
        return;
      }
      setSaved(true);
    } catch {
      setSaveError("Couldn't add right now — try again.");
    }
  };

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-[60] flex items-end justify-center sm:items-stretch sm:justify-end"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="overlay-surface animate-sheet-up sm:animate-drawer-in flex max-h-[88dvh] w-full flex-col rounded-t-[24px] border-t border-[var(--top-border)] sm:h-full sm:max-h-none sm:max-w-[27rem] sm:rounded-none sm:border-t-0 sm:border-l"
        style={drag.sheetStyle}
        {...drag.sheetProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Word Inspector"
      >
        <div
          {...drag.handleProps}
          className="flex cursor-grab items-center justify-center pb-1 pt-2.5 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        <div
          {...drag.handleProps}
          className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3 sm:py-4"
        >
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-[var(--accent)]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Word Inspector
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button min-h-[44px] min-w-[44px]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))]"
        >
          {loading ? (
            <div className="flex min-h-[12rem] items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            </div>
          ) : !data?.primary ? (
            <div className="py-8 text-center">
              <div
                className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} mb-2 text-[2rem] text-[var(--text)]`}
                lang={htmlLang}
                dir={dir}
              >
                {word}
              </div>
              <p className="text-[0.84rem] text-[var(--muted)]">
                Not indexed as a standalone word yet — it may be an inflected form or particle.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Main header */}
              <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className={`${dir === "rtl" ? "arabic-inline text-[2rem]" : "target-inline text-[1.55rem]"} font-bold text-[var(--text)]`}
                      lang={htmlLang}
                      dir={dir}
                    >
                      {data.primary.arabicVoweled}
                    </div>
                    {showTranslit &&
                      (() => {
                        const targetNorm = pack.scriptAdapter.normalizeForComparison(
                          data.primary.arabicVoweled
                        );
                        const filtered = data.primary.translit.filter(
                          (t) => pack.scriptAdapter.normalizeForComparison(t) !== targetNorm
                        );
                        return filtered.length > 0 ? (
                          <div className="text-[12.5px] font-medium text-[var(--accent-strong)]">
                            {filtered.join(" · ")}
                          </div>
                        ) : null;
                      })()}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <SpeakButton
                      text={data.primary.arabicVoweled}
                      dialectId={dialectId}
                      variant="icon"
                    />
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-medium text-[var(--muted)]">
                      {data.primary.pos}
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-[1.02rem] font-medium text-[var(--text)]">
                  {data.primary.translationEn}
                </div>
                {data.primary.regionNote && (
                  <div className="mt-2.5 rounded-[11px] bg-white/[0.035] px-3 py-2 text-[0.76rem] leading-relaxed text-[var(--text-soft)]">
                    <BidiText text={data.primary.regionNote} dir={dir} />
                  </div>
                )}
                {data.primary.exampleAr && (
                  <div className="mt-3 border-t border-white/[0.07] pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`${dir === "rtl" ? "arabic-inline text-[1.15rem] leading-[1.7]" : "target-inline text-[1.02rem] leading-[1.55]"} text-[var(--text)]`}
                        lang={htmlLang}
                        dir={dir}
                      >
                        {data.primary.exampleAr}
                      </div>
                      <SpeakButton
                        text={data.primary.exampleAr}
                        dialectId={dialectId}
                        variant="icon"
                      />
                    </div>
                    <div className="mt-0.5 text-[0.76rem] text-[var(--muted)]">
                      {data.primary.exampleEn}
                    </div>
                  </div>
                )}

                {/* Mastery Overview */}
                <div
                  className={`mt-3.5 grid gap-2 border-t border-white/[0.07] pt-3.5 ${
                    masteryTracks.length === 3 ? "grid-cols-3" : "grid-cols-2"
                  }`}
                >
                  {masteryTracks.map(({ skill, label }) => {
                    const found = data.fsrsTracks.find((t) => t.skill === skill);
                    const status = friendlyMasteryLabel(found?.stability ?? 0, found?.reps ?? 0);
                    const pct = MASTERY_PCT[status];
                    const strong = status === "Solid" || status === "Mastered";
                    return (
                      <div
                        key={skill}
                        className="rounded-[11px] bg-white/[0.03] px-2.5 py-2"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-1 text-[11px]">
                          <span className="truncate text-[var(--text-soft)]">{label}</span>
                          <span
                            className={`shrink-0 font-medium ${
                              strong ? "text-[var(--accent-strong)]" : "text-[var(--muted)]"
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <div className="progress-track">
                          <span className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={saved}
                  onClick={() => void saveWord()}
                  className="button button--accent mt-3.5 min-h-[44px] w-full"
                >
                  {saved ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  )}
                  {saved ? "Added to Review queue" : "Prioritize in Review queue"}
                </button>
                {saveError && (
                  <p className="m-0 mt-2 text-center text-[0.75rem] text-[var(--error-strong)]">
                    {saveError}
                  </p>
                )}
              </div>

              {/* Root family siblings */}
              {data.primary.root && (
                <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                      Root Family
                    </span>
                    <span
                      className="arabic-inline text-[1.1rem] font-medium text-[var(--text)]"
                      lang="ar"
                    >
                      {data.primary.root}
                    </span>
                  </div>
                  {data.rootSiblings.length === 0 ? (
                    <p className="m-0 text-[0.78rem] text-[var(--muted)]">
                      No other indexed words share this root yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {data.rootSiblings.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onSelectWord(s.arabicVoweled)}
                          className="min-h-[44px] rounded-[11px] border border-white/[0.06] bg-white/[0.035] px-3 py-1.5 text-left transition-all hover:border-[var(--accent-line)] hover:bg-white/[0.06] active:scale-[0.98]"
                        >
                          <div className="arabic-inline text-[1.05rem] font-semibold" lang="ar">
                            {s.arabicVoweled}
                          </div>
                          <div className="text-[10.5px] text-[var(--muted)]">
                            {s.translationEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick conjugation snippet */}
              {data.verb && (
                <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                    Conjugation ·{" "}
                    <span lang={htmlLang} dir={dir}>
                      {data.verb.lemmaAr}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[0.78rem]">
                    {snapshotPronouns.map((p) => {
                      const f = data.verb!.conjugations.present?.[p];
                      if (!f) return null;
                      return (
                        <div
                          key={p}
                          className="rounded-[10px] bg-white/[0.035] px-2.5 py-2"
                        >
                          <span className="text-[11px] text-[var(--muted)]">
                            <BidiText text={pronounLabels?.[p] ?? p} dir={dir} />:{" "}
                          </span>
                          <span
                            className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} font-semibold`}
                            lang={htmlLang}
                            dir={dir}
                          >
                            {f.ar}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cross-dialect mirror */}
              {pack.features.hasDialectContrast && data.contrasts.length > 0 && (
                <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    Shami ↔ Darja
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {data.contrasts.map((c, i) => (
                      <div key={i} className="text-[0.78rem]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ background: getTrackMeta("shami").accent }}
                            />
                            <span
                              className="arabic-inline text-[1.08rem] text-[var(--text)]"
                              lang="ar"
                              dir="rtl"
                            >
                              {c.shamiAr}
                            </span>
                          </span>
                          <span className="text-[var(--muted)]">↔</span>
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="arabic-inline text-[1.08rem] text-[var(--text)]"
                              lang="ar"
                              dir="rtl"
                            >
                              {c.algerianAr}
                            </span>
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ background: getTrackMeta("algerian").accent }}
                            />
                          </span>
                        </div>
                        <p className="m-0 mt-1 text-[var(--muted)]">
                          <BidiText text={c.trapNote} dir="rtl" />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
