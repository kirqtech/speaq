"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, ChevronDown, GitCompare, Loader2, Network, Swords } from "lucide-react";
import type { PassageLine, PassageQuestion } from "@/db/schema";
import { applyHarakatStage } from "@/lib/arabic/translit";
import { friendlyPassageFormat, friendlyVerbTense, splitCulturalNote } from "@/lib/copy";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { BidiText } from "./BidiText";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";

export type LibrarySubTab = "passages" | "verbs" | "roots" | "contrast";

interface PassageDTO {
  id: string;
  title: string;
  format: string;
  cefrBand: string;
  difficulty: number;
  culturalNote: string;
  lines: PassageLine[];
  questions: PassageQuestion[];
  progress: { bestScorePct: number; completedPlain: boolean; readsCount: number } | null;
}

interface VerbDTO {
  id: string;
  lemmaAr: string;
  root: string | null;
  meaningEn: string;
  verbClass: string;
  conjugations: Record<string, Record<string, { ar: string; plain: string; tr: string }> | undefined>;
  notes: string | null;
}

interface RootFamilyDTO {
  root: string;
  members: Array<{ id: string; ar: string; plain: string; tr: string; en: string; pos: string }>;
}

interface ContrastDTO {
  id: string;
  category: string;
  shamiAr: string;
  shamiTr: string;
  algerianAr: string;
  algerianTr: string;
  english: string;
  trapNote: string;
}

function hashStringToSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically shuffles comprehension options per question ID so option
 * positions are balanced without causing SSR/client hydration mismatches.
 * Preserves each option's `originalIndex` for exact `correctIndex` grading.
 */
export function shufflePassageOptions(
  question: Pick<PassageQuestion, "id" | "options">
): Array<{ text: string; originalIndex: number }> {
  const items = question.options.map((text, originalIndex) => ({ text, originalIndex }));
  if (items.length <= 1) return items;
  let state = hashStringToSeed(question.id);
  const nextRand = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

const HARAKAT_LABELS: Record<0 | 1 | 2, string> = {
  0: "Full",
  1: "Half",
  2: "Off",
};

const HARAKAT_SHORT_LABELS: Record<0 | 1 | 2, string> = {
  0: "Vowels",
  1: "Vowels ½",
  2: "Vowels Off",
};

function resolveValidSubTab(
  candidate: LibrarySubTab | undefined,
  hasPassages: boolean,
  features: {
    hasVerbLab: boolean;
    hasMorphologyLab: boolean;
    hasDialectContrast: boolean;
  }
): LibrarySubTab {
  const isAvailable = (tab: LibrarySubTab) => {
    if (tab === "passages") return hasPassages;
    if (tab === "verbs") return features.hasVerbLab;
    if (tab === "roots") return features.hasMorphologyLab;
    if (tab === "contrast") return features.hasDialectContrast;
    return false;
  };
  if (candidate && isAvailable(candidate)) return candidate;
  if (hasPassages) return "passages";
  if (features.hasVerbLab) return "verbs";
  if (features.hasMorphologyLab) return "roots";
  if (features.hasDialectContrast) return "contrast";
  return "verbs";
}

export function LibraryView({
  dialectId,
  onInspectWord,
  initialSubTab,
  onReadingChange,
}: {
  dialectId: TrackId;
  onInspectWord: (word: string) => void;
  initialSubTab?: LibrarySubTab;
  onReadingChange?: (reading: boolean) => void;
}) {
  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const textDir = activePack.dir;
  const isRtl = textDir === "rtl";
  const htmlLang = activeMeta.tts.htmlLang;
  const wordCharRegex = activePack.scriptAdapter.wordCharRegex;
  const hasHarakatFading = activePack.features.hasHarakatFading;
  const showTranslit =
    activePack.features.hasArabizi || Boolean(activePack.features.hasTranslitMode);
  const translitLabel = activePack.features.hasArabizi
    ? "Arabizi"
    : (activePack.features.translitLabel ?? "Latin");
  const nativeScriptLabel = activePack.features.nativeScriptLabel ?? activeMeta.shortName;

  const [subTab, setSubTab] = useState<LibrarySubTab>(initialSubTab ?? "verbs");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [passages, setPassages] = useState<PassageDTO[]>([]);
  const [verbs, setVerbs] = useState<VerbDTO[]>([]);
  const [roots, setRoots] = useState<RootFamilyDTO[]>([]);
  const [contrasts, setContrasts] = useState<ContrastDTO[]>([]);

  const [activePassage, setActivePassage] = useState<PassageDTO | null>(null);
  const [harakatStage, setHarakatStage] = useState<0 | 1 | 2>(0);
  const [showTr, setShowTr] = useState(false);
  const [showEn, setShowEn] = useState(false);
  const [showKeyWords, setShowKeyWords] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [selectedVerbId, setSelectedVerbId] = useState<string | null>(null);
  const [activeTense, setActiveTense] = useState<string>("present");
  const [contrastQuery, setContrastQuery] = useState("");

  const onReadingChangeRef = useRef(onReadingChange);
  onReadingChangeRef.current = onReadingChange;
  const isReading = Boolean(activePassage);

  useEffect(() => {
    onReadingChangeRef.current?.(isReading);
  }, [isReading]);

  useEffect(() => {
    return () => {
      onReadingChangeRef.current?.(false);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    if (initialSubTab) {
      const next = resolveValidSubTab(
        initialSubTab,
        passages.length > 0,
        activePack.features
      );
      setSubTab(next);
      if (next !== "passages") setActivePassage(null);
    } else {
      setSubTab((curr) =>
        resolveValidSubTab(curr, passages.length > 0, activePack.features)
      );
    }
  }, [
    initialSubTab,
    passages.length,
    loading,
    activePack.features.hasVerbLab,
    activePack.features.hasMorphologyLab,
    activePack.features.hasDialectContrast,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setActivePassage(null);

    fetch(`/api/library?dialect=${dialectId}`, { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d?.error ?? "Failed to load library.");
        }
        return d;
      })
      .then((d) => {
        const nextPassages: PassageDTO[] = d.passages ?? [];
        const nextVerbs: VerbDTO[] = d.verbs ?? [];
        setPassages(nextPassages);
        setVerbs(nextVerbs);
        setRoots(d.rootFamilies ?? []);
        setContrasts(d.contrasts ?? []);
        setSelectedVerbId(nextVerbs[0]?.id ?? null);
        setSubTab((curr) =>
          resolveValidSubTab(
            initialSubTab ?? curr,
            nextPassages.length > 0,
            activePack.features
          )
        );
        const firstConjugations = nextVerbs[0]?.conjugations;
        if (firstConjugations && !firstConjugations.present) {
          const firstKey = Object.keys(firstConjugations).find((k) => Boolean(firstConjugations[k]));
          if (firstKey) setActiveTense(firstKey);
        } else {
          setActiveTense("present");
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(err instanceof Error ? err.message : "Failed to load library.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [dialectId]);

  if (loading) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="surface-card mx-auto max-w-[36rem] p-6 text-center">
        <p className="m-0 text-[0.9rem] text-[var(--error-strong)]">{loadError}</p>
      </div>
    );
  }

  // Active Apple-Books passage reader
  if (activePassage) {
    const score = submittedQuiz
      ? Math.round(
          (activePassage.questions.filter((q) => answers[q.id] === q.correctIndex).length /
            Math.max(1, activePassage.questions.length)) *
            100
        )
      : 0;

    const cycleHarakat = () => {
      setHarakatStage((prev) => (prev === 0 ? 1 : prev === 1 ? 2 : 0));
    };

    const submitPassageQuiz = async () => {
      setSubmittedQuiz(true);
      setSaveError(null);
      const correct = activePassage.questions.filter((q) => answers[q.id] === q.correctIndex).length;
      const pct = Math.round((correct / Math.max(1, activePassage.questions.length)) * 100);
      try {
        const res = await fetch("/api/passages/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            passageId: activePassage.id,
            dialectId,
            scorePct: pct,
            wasPlain: harakatStage === 2,
          }),
        });
        if (!res.ok) {
          setSaveError("Could not save this score right now.");
        }
      } catch {
        setSaveError("Could not save this score right now.");
      }
    };

    return (
      <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-4 pb-12 animate-fade-up">
        {/* Single slim sticky reader toolbar */}
        <div
          className="sticky top-2 z-20 flex w-full items-center justify-between gap-2 rounded-full border border-[var(--border-strong)] bg-[color-mix(in_srgb,var(--panel-raised)_96%,transparent)] p-1 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.88)] backdrop-blur-xl"
          role="toolbar"
          aria-label="Reading display controls"
        >
          <button
            type="button"
            onClick={() => setActivePassage(null)}
            aria-label="Back to library"
            title="Back to library"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-[var(--text-soft)] transition-colors hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
            {hasHarakatFading && (
              <>
                <button
                  type="button"
                  onClick={cycleHarakat}
                  aria-label={`Change vowel marks (currently ${HARAKAT_LABELS[harakatStage]})`}
                  className={`min-h-[40px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-medium transition-colors sm:px-3.5 ${
                    harakatStage === 2
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "text-[var(--text-soft)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
                  }`}
                >
                  {HARAKAT_SHORT_LABELS[harakatStage]}
                </button>
                <span aria-hidden="true" className="h-4 w-px bg-[var(--border)]" />
              </>
            )}
            {showTranslit && (
              <>
                <button
                  type="button"
                  onClick={() => setShowTr((v) => !v)}
                  aria-pressed={showTr}
                  className={`min-h-[40px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-medium transition-colors sm:px-3.5 ${
                    showTr
                      ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "text-[var(--text-soft)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
                  }`}
                >
                  {translitLabel}
                </button>
                <span aria-hidden="true" className="h-4 w-px bg-[var(--border)]" />
              </>
            )}
            <button
              type="button"
              onClick={() => setShowEn((v) => !v)}
              aria-pressed={showEn}
              className={`min-h-[40px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-medium transition-colors sm:px-3.5 ${
                showEn
                  ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  : "text-[var(--text-soft)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Calm open reading column */}
        {(() => {
          const parsedNote = splitCulturalNote(activePassage.culturalNote);
          return (
        <article className="px-1 pt-1 sm:px-4">
          <header className="mb-6 border-b border-[var(--border)] pb-5">
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              {friendlyPassageFormat(activePassage.format)} · {activePassage.cefrBand}
            </div>
            <h2 className="font-display-serif m-0 text-[1.75rem] font-medium leading-[1.15] text-[var(--text)] sm:text-[2.1rem]">
              {activePassage.title}
            </h2>
            {parsedNote.note && (
              <p className="m-0 mt-2.5 max-w-[38rem] text-[0.9rem] leading-relaxed text-[var(--muted)]">
                <BidiText text={parsedNote.note} dir={textDir} />
              </p>
            )}
            {parsedNote.keyWords.length > 0 && (
              <div className="mt-3.5">
                <button
                  type="button"
                  onClick={() => setShowKeyWords((v) => !v)}
                  aria-expanded={showKeyWords}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.025] px-3.5 text-[12px] font-medium text-[var(--text-soft)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)]"
                >
                  <span className="tabular-nums">Key words ({parsedNote.keyWords.length})</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[var(--muted)] transition-transform duration-200 ${
                      showKeyWords ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div className={`accordion-grid${showKeyWords ? " is-open" : ""}`} aria-hidden={!showKeyWords}>
                  <div>
                    <div className="mt-2.5 grid grid-cols-1 divide-y divide-[var(--border)] border-t border-[var(--border)] sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0">
                      {parsedNote.keyWords.map((kw, idx) => (
                        <button
                          key={`${kw.ar}-${idx}`}
                          type="button"
                          dir="ltr"
                          onClick={() => onInspectWord(kw.ar)}
                          className="flex min-h-[40px] w-full items-center justify-between gap-3 py-2 text-left text-[12.5px] transition-colors hover:text-[var(--text)] sm:border-b sm:border-[var(--border)]"
                        >
                          <span className="min-w-0 truncate text-[var(--muted)]">{kw.en}</span>
                          <bdi
                            dir={textDir}
                            lang={htmlLang}
                            className={`${isRtl ? "arabic-inline text-[1.02rem]" : "text-[0.95rem]"} shrink-0 font-semibold text-[var(--text)]`}
                          >
                            {kw.ar}
                          </bdi>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
            <p className="m-0 mt-3 text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">
              Tap any {nativeScriptLabel} word to inspect
            </p>
          </header>

          <div className="divide-y divide-[var(--border)]">
            {activePassage.lines.map((line, i) => (
              <div key={i} className="py-5 first:pt-2">
                {line.speaker && (
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                    {line.speaker}
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`${
                      isRtl
                        ? "arabic-reading text-[1.5rem] leading-[1.88] sm:text-[1.65rem]"
                        : "text-[1.18rem] leading-[1.6] sm:text-[1.28rem]"
                    } min-w-0 flex-1 font-medium text-[var(--text)]`}
                    dir={textDir}
                    lang={htmlLang}
                  >
                    <ClickableArabic
                      text={
                        hasHarakatFading
                          ? applyHarakatStage(line.ar, line.plain, harakatStage, "adaptive")
                          : line.ar
                      }
                      dir={textDir}
                      lang={htmlLang}
                      wordCharRegex={wordCharRegex}
                      onInspect={onInspectWord}
                    />
                  </div>
                  <SpeakButton
                    text={line.ar}
                    dialectId={dialectId}
                    variant="icon"
                    className="mt-1 shrink-0"
                  />
                </div>
                {showTr && showTranslit && line.tr && line.tr !== line.ar && (
                  <div className="mt-1.5 text-[0.84rem] font-medium text-[var(--accent-strong)]">
                    {line.tr}
                  </div>
                )}
                {showEn && (
                  <div className="mt-1 text-[0.9rem] leading-relaxed text-[var(--text-soft)]">
                    <BidiText text={line.en} dir={textDir} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Comprehension Check */}
          <section className="mt-8 border-t border-[var(--border)] pt-7">
            <h3 className="font-display-serif m-0 mb-4 text-[1.35rem] font-medium text-[var(--text)]">
              Comprehension Check
            </h3>
            <div className="divide-y divide-[var(--border)]">
              {activePassage.questions.map((q, qi) => (
                <div key={q.id} className="py-5 first:pt-0">
                  <div className="mb-3 text-[0.92rem] font-medium leading-relaxed text-[var(--text)]">
                    {qi + 1}. <BidiText text={q.promptEn} dir={textDir} />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {shufflePassageOptions(q).map(({ text: opt, originalIndex }) => {
                      const picked = answers[q.id] === originalIndex;
                      const right = originalIndex === q.correctIndex;
                      let cls =
                        "border-[var(--border)] bg-[var(--panel)] text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:text-[var(--text)]";
                      if (submittedQuiz) {
                        if (right) {
                          cls = "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--text)]";
                        } else if (picked) {
                          cls = "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--text)]";
                        } else {
                          cls = "border-[var(--border)] bg-transparent text-[var(--muted)] opacity-60";
                        }
                      } else if (picked) {
                        cls = "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--text)]";
                      }
                      return (
                        <button
                          key={`${q.id}:${originalIndex}`}
                          type="button"
                          disabled={submittedQuiz}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: originalIndex }))}
                          className={`min-h-[44px] rounded-[12px] border px-3.5 py-2.5 text-left text-[0.86rem] leading-snug transition-colors ${cls}`}
                        >
                          <BidiText text={opt} dir={textDir} />
                        </button>
                      );
                    })}
                  </div>
                  {submittedQuiz && (
                    <p className="m-0 mt-2.5 text-[0.82rem] leading-relaxed text-[var(--muted)]">
                      <BidiText text={q.explanation} dir={textDir} />
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {submittedQuiz ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[0.95rem] font-medium text-[var(--accent-strong)] tabular-nums">
                    Score: {score}%{" "}
                    {harakatStage === 2 && score >= 66 ? "· Unvoweled reading logged" : ""}
                  </span>
                  {saveError && (
                    <span className="text-[12px] text-[var(--error-strong)]">{saveError}</span>
                  )}
                </div>
              ) : (
                <span />
              )}
              {!submittedQuiz && (
                <button
                  type="button"
                  disabled={Object.keys(answers).length < activePassage.questions.length}
                  onClick={() => void submitPassageQuiz()}
                  className="button button--primary min-h-[44px] px-5"
                >
                  Check answers
                </button>
              )}
            </div>
          </section>
        </article>
          );
        })()}
      </div>
    );
  }

  const activeVerb = verbs.find((v) => v.id === selectedVerbId) ?? verbs[0];
  const filteredContrasts = contrasts.filter((c) => {
    const q = contrastQuery.trim().toLowerCase();
    if (!q) return true;
    return `${c.english} ${c.category} ${c.shamiAr} ${c.algerianAr} ${c.trapNote}`
      .toLowerCase()
      .includes(q);
  });

  const subTabs: Array<[LibrarySubTab, string, typeof BookOpen]> = [
    ...(passages.length > 0 ? ([["passages", "Passages", BookOpen]] as Array<[LibrarySubTab, string, typeof BookOpen]>) : []),
    ...(activePack.features.hasVerbLab ? ([["verbs", "Verbs", Swords]] as Array<[LibrarySubTab, string, typeof BookOpen]>) : []),
    ...(activePack.features.hasMorphologyLab ? ([["roots", "Roots", Network]] as Array<[LibrarySubTab, string, typeof BookOpen]>) : []),
    ...(activePack.features.hasDialectContrast ? ([["contrast", "Traps", GitCompare]] as Array<[LibrarySubTab, string, typeof BookOpen]>) : []),
  ];
  const effectiveSubTab = resolveValidSubTab(
    subTab,
    passages.length > 0,
    activePack.features
  );

  const selectVerb = (verb: VerbDTO) => {
    setSelectedVerbId(verb.id);
    if (verb.conjugations.present) {
      setActiveTense("present");
    } else {
      const firstKey = Object.keys(verb.conjugations).find((k) => Boolean(verb.conjugations[k]));
      setActiveTense(firstKey ?? "present");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[60rem] flex-col gap-5 animate-fade-up">
      {/* Equal pill bar — adapts to available pack tools */}
      {subTabs.length > 1 && (
      <div
        className="grid w-full max-w-[32rem] gap-1 rounded-full border border-[var(--border-strong)] bg-[color-mix(in_srgb,var(--bg-elevated)_82%,transparent)] p-1 shadow-[var(--specular-rim)]"
        style={{ gridTemplateColumns: `repeat(${subTabs.length}, minmax(0, 1fr))` }}
        role="tablist"
        aria-label="Library sections"
      >
        {subTabs.map(([id, label, Icon]) => {
          const active = effectiveSubTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`inline-flex min-h-[42px] min-w-0 items-center justify-center gap-1.5 rounded-full px-1.5 text-[12px] font-medium transition-colors sm:px-3 sm:text-[13px] ${
                active
                  ? "border border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_2px_8px_rgba(0,0,0,0.42)]"
                  : "border border-transparent text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text-soft)]"
              }`}
            >
              <Icon className="hidden h-3.5 w-3.5 shrink-0 min-[400px]:inline" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
      )}

      {effectiveSubTab === "passages" && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {passages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActivePassage(p);
                setAnswers({});
                setSubmittedQuiz(false);
                setSaveError(null);
                setShowKeyWords(false);
                setShowTr(p.difficulty <= 1);
                setShowEn(p.difficulty <= 1);
              }}
              className="nateq-card nateq-card-hover flex flex-col justify-between gap-4 p-4.5 text-left"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.1em]">
                  <span className="text-[var(--muted)]">
                    {friendlyPassageFormat(p.format)} · {p.cefrBand}
                  </span>
                  {p.progress?.completedPlain && (
                    <span className="inline-flex items-center gap-1 text-[var(--correct-strong)]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Plain
                    </span>
                  )}
                </div>
                <h3 className="font-display-serif m-0 text-[1.12rem] font-medium leading-snug text-[var(--text)]">
                  {p.title}
                </h3>
                <p className="m-0 mt-1.5 line-clamp-3 text-[0.8rem] leading-relaxed text-[var(--muted)]">
                  <BidiText text={splitCulturalNote(p.culturalNote).note} dir={textDir} />
                </p>
              </div>
              <div className="flex items-center justify-between text-[12px] text-[var(--muted)] tabular-nums">
                <span>
                  {p.lines.length} lines · {p.questions.length} questions
                </span>
                {p.progress ? (
                  <span className="font-medium text-[var(--accent-strong)]">
                    Best {Math.round(p.progress.bestScorePct)}%
                  </span>
                ) : (
                  <span className="text-[var(--text-soft)]">Read →</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {effectiveSubTab === "verbs" && !activeVerb && (
        <div className="surface-card p-6 text-center">
          <p className="m-0 text-[0.88rem] text-[var(--muted)]">
            No verbs available for {activeMeta.name} yet.
          </p>
        </div>
      )}

      {effectiveSubTab === "verbs" && activeVerb && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[15.5rem_1fr]">
          <div className="flex max-h-[34rem] flex-row gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-y-auto md:pb-0">
            {verbs.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => selectVerb(v)}
                className={`nateq-card min-h-[44px] shrink-0 px-3.5 py-3 text-left ${
                  activeVerb.id === v.id ? "nateq-card-active" : "nateq-card-hover"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2.5">
                  <span
                    className={`${isRtl ? "arabic-inline text-[1.2rem]" : "text-[1.02rem]"} font-semibold`}
                    lang={htmlLang}
                    dir={textDir}
                  >
                    <bdi dir={textDir}>{v.lemmaAr}</bdi>
                  </span>
                  <span className="text-[11px] text-[var(--muted)]">{v.verbClass}</span>
                </div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--text-soft)]">
                  <BidiText text={v.meaningEn} dir={textDir} />
                </div>
              </button>
            ))}
          </div>

          <div className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <div
                  className={`${isRtl ? "arabic-inline text-[2.1rem]" : "text-[1.65rem]"} font-bold text-[var(--accent-strong)]`}
                  lang={htmlLang}
                  dir={textDir}
                >
                  <bdi dir={textDir}>{activeVerb.lemmaAr}</bdi>
                </div>
                <div className="text-[0.98rem] font-medium text-[var(--text)]">
                  <BidiText text={activeVerb.meaningEn} dir={textDir} />
                </div>
              </div>
              {activeVerb.root && (
                <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1.5 text-[12px] text-[var(--text-soft)]">
                  Root{" "}
                  <span
                    className={`${isRtl ? "arabic-inline text-[0.95rem]" : "text-[0.92rem]"} ml-1 font-semibold text-[var(--text)]`}
                    lang={htmlLang}
                    dir={textDir}
                  >
                    {activeVerb.root}
                  </span>
                </span>
              )}
            </div>

            <div className="mb-5 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
              {Object.keys(activeVerb.conjugations).map((t) =>
                activeVerb.conjugations[t] ? (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTense(t)}
                    className={`min-h-[40px] rounded-full border px-2.5 text-center text-[11.5px] font-medium leading-tight transition-colors sm:px-3.5 sm:text-[12px] ${
                      activeTense === t
                        ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border)] bg-[var(--panel-soft)] text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                    }`}
                  >
                    {friendlyVerbTense(t)}
                  </button>
                ) : null
              )}
            </div>

            <div className="grid grid-cols-1 gap-x-8 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-y-0">
              {Object.entries(activeVerb.conjugations[activeTense] ?? {}).map(([pronoun, form]) => {
                const pronounLabel = activePack.morphology?.pronounLabels?.[pronoun];
                const showFormTr =
                  Boolean(form.tr) &&
                  form.tr.trim().toLowerCase() !== form.ar.trim().toLowerCase() &&
                  (showTranslit || !isRtl);
                return (
                  <div
                    key={pronoun}
                    className="flex items-center justify-between gap-3 py-3 sm:border-b sm:border-[var(--border)]"
                  >
                    <div>
                      <div
                        className={
                          pronounLabel
                            ? "text-[12px] font-medium text-[var(--muted)]"
                            : "text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]"
                        }
                      >
                        <BidiText text={pronounLabel ?? pronoun} dir={textDir} />
                      </div>
                      {showFormTr && (
                        <div className="mt-0.5 text-[0.82rem] text-[var(--accent-strong)]">
                          {form.tr}
                        </div>
                      )}
                    </div>
                    <ClickableArabic
                      text={form.ar}
                      dir={textDir}
                      lang={htmlLang}
                      wordCharRegex={wordCharRegex}
                      onInspect={onInspectWord}
                      className={`${isRtl ? "text-[1.4rem]" : "text-[1.12rem]"} font-semibold text-[var(--text)]`}
                    />
                  </div>
                );
              })}
            </div>

            {activeVerb.notes && (
              <p className="m-0 mt-5 border-t border-[var(--border)] pt-4 text-[0.84rem] leading-relaxed text-[var(--muted)]">
                <BidiText text={activeVerb.notes} dir={textDir} />
              </p>
            )}
          </div>
        </div>
      )}

      {effectiveSubTab === "roots" && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {roots.map((rf) => (
            <div key={rf.root} className="surface-card p-4.5">
              <div className="mb-2 flex items-baseline justify-between border-b border-[var(--border)] pb-2.5">
                <span className="arabic-inline text-[1.45rem] font-bold text-[var(--accent-strong)]" lang="ar">
                  {rf.root}
                </span>
                <span className="text-[11px] text-[var(--muted)] tabular-nums">
                  {rf.members.length} related
                </span>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {rf.members.slice(0, 6).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onInspectWord(m.ar)}
                    className="flex min-h-[42px] w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-[var(--text)]"
                  >
                    <span className="truncate text-[0.82rem] text-[var(--text-soft)]">
                      <BidiText text={m.en} dir={textDir} />
                    </span>
                    <span className="arabic-inline shrink-0 text-[1.15rem] font-semibold text-[var(--text)]" lang="ar">
                      {m.ar}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {effectiveSubTab === "contrast" && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={contrastQuery}
              onChange={(e) => setContrastQuery(e.target.value)}
              placeholder="Filter dialect traps & false friends..."
              inputMode="search"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              className="min-h-[44px] w-full max-w-[24rem] rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:border-[var(--accent)] focus:outline-none sm:text-[0.88rem]"
            />
            <span className="text-[12px] text-[var(--muted)] tabular-nums">
              {filteredContrasts.length} of {contrasts.length} pairs
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredContrasts.map((c) => (
              <div key={c.id} className="surface-card flex flex-col p-4.5">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <strong className="text-[0.94rem] font-semibold text-[var(--text)]">
                    <BidiText text={c.english} dir={textDir} />
                  </strong>
                  <span className="shrink-0 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--muted)]">
                    {c.category}
                  </span>
                </div>

                {/* Split hairline comparison: Shami | Darja */}
                <div className="grid grid-cols-2 divide-x divide-[var(--border)] border-y border-[var(--border)] py-3 text-center">
                  <div className="px-2">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background: dialectId === "shami" ? "var(--accent)" : getTrackMeta("shami").accent,
                        }}
                      />
                      Shami
                    </div>
                    <div className="arabic-inline mt-1 text-[1.3rem] font-semibold text-[var(--text)]" lang="ar">
                      {c.shamiAr}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--muted)]">{c.shamiTr}</div>
                  </div>
                  <div className="px-2">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background:
                            dialectId === "algerian" ? "var(--accent)" : getTrackMeta("algerian").accent,
                        }}
                      />
                      Darja
                    </div>
                    <div className="arabic-inline mt-1 text-[1.3rem] font-semibold text-[var(--text)]" lang="ar">
                      {c.algerianAr}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--muted)]">{c.algerianTr}</div>
                  </div>
                </div>

                <p className="m-0 mt-3 text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
                  <BidiText text={c.trapNote} dir={textDir} />
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
