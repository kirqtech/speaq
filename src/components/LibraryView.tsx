"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, GitCompare, Loader2, Network, Swords } from "lucide-react";
import type { DialectId, PassageLine, PassageQuestion } from "@/db/schema";
import { applyHarakatStage } from "@/lib/arabic/translit";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";

interface PassageDTO {
  id: string;
  title: string;
  format: string;
  cefrBand: string;
  difficulty: number;
  culturalNote: string;
  germanNote: string | null;
  lines: PassageLine[];
  questions: PassageQuestion[];
  progress: { bestScorePct: number; completedPlain: boolean; readsCount: number } | null;
}

interface VerbDTO {
  id: string;
  lemmaAr: string;
  root: string | null;
  meaningEn: string;
  meaningDe: string | null;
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

export function LibraryView({
  dialectId,
  onInspectWord,
}: {
  dialectId: DialectId;
  onInspectWord: (word: string) => void;
}) {
  const [subTab, setSubTab] = useState<"passages" | "verbs" | "roots" | "contrast">("passages");
  const [loading, setLoading] = useState(true);
  const [passages, setPassages] = useState<PassageDTO[]>([]);
  const [verbs, setVerbs] = useState<VerbDTO[]>([]);
  const [roots, setRoots] = useState<RootFamilyDTO[]>([]);
  const [contrasts, setContrasts] = useState<ContrastDTO[]>([]);

  const [activePassage, setActivePassage] = useState<PassageDTO | null>(null);
  const [harakatStage, setHarakatStage] = useState<0 | 1 | 2>(0);
  const [showTr, setShowTr] = useState(false);
  const [showEn, setShowEn] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);

  const [selectedVerbId, setSelectedVerbId] = useState<string | null>(null);
  const [activeTense, setActiveTense] = useState<string>("present");
  const [contrastQuery, setContrastQuery] = useState("");

  useEffect(() => {
    setLoading(true);
    setActivePassage(null);
    fetch(`/api/library?dialect=${dialectId}`)
      .then((r) => r.json())
      .then((d) => {
        setPassages(d.passages ?? []);
        setVerbs(d.verbs ?? []);
        setRoots(d.rootFamilies ?? []);
        setContrasts(d.contrasts ?? []);
        setSelectedVerbId(d.verbs?.[0]?.id ?? null);
      })
      .finally(() => setLoading(false));
  }, [dialectId]);

  if (loading) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  // Active passage reader view
  if (activePassage) {
    const score = submittedQuiz
      ? Math.round(
          (activePassage.questions.filter((q) => answers[q.id] === q.correctIndex).length /
            Math.max(1, activePassage.questions.length)) *
            100
        )
      : 0;

    const submitPassageQuiz = async () => {
      setSubmittedQuiz(true);
      const correct = activePassage.questions.filter((q) => answers[q.id] === q.correctIndex).length;
      const pct = Math.round((correct / Math.max(1, activePassage.questions.length)) * 100);
      await fetch("/api/passages/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passageId: activePassage.id,
          dialectId,
          scorePct: pct,
          wasPlain: harakatStage === 2,
        }),
      });
    };

    return (
      <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-4 animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => setActivePassage(null)} className="glass-pill">
            <ArrowLeft className="h-3.5 w-3.5" /> Library
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            {([0, 1, 2] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setHarakatStage(st)}
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase ${
                  harakatStage === st
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "border-[var(--border)] bg-black/40 text-[var(--muted)]"
                }`}
              >
                {st === 0 ? "full" : st === 1 ? "partial" : "plain"}
              </button>
            ))}
            <button type="button" onClick={() => setShowTr((v) => !v)} className="glass-pill text-[11px]">
              {showTr ? "Hide tr" : "Arabizi"}
            </button>
            <button type="button" onClick={() => setShowEn((v) => !v)} className="glass-pill text-[11px]">
              {showEn ? "Hide EN" : "Translate"}
            </button>
          </div>
        </div>

        <div className="nateq-stage p-5 sm:p-7">
          <div className="mb-4 border-b border-[var(--border)] pb-3.5">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
              <span>{activePassage.format}</span>
              <span>·</span>
              <span>{activePassage.cefrBand}</span>
              <span>·</span>
              <span>tap any Arabic word to inspect</span>
            </div>
            <h2 className="m-0 mt-1 text-[1.4rem] font-semibold">{activePassage.title}</h2>
            <p className="m-0 mt-1 text-[0.78rem] text-[var(--muted)]">{activePassage.culturalNote}</p>
          </div>

          <div className="mb-6 flex flex-col gap-3">
            {activePassage.lines.map((line, i) => (
              <div key={i} className="nateq-card px-4 py-3">
                {line.speaker && (
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {line.speaker}
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[1.45rem] font-medium leading-[1.85] text-[var(--text)]" dir="rtl">
                    <ClickableArabic
                      text={applyHarakatStage(line.ar, line.plain, harakatStage, "adaptive")}
                      onInspect={onInspectWord}
                    />
                  </div>
                  <SpeakButton
                    text={line.ar}
                    dialectId={dialectId}
                    variant="icon"
                    className="mt-1.5"
                  />
                </div>
                {showTr && <div className="mt-1 font-mono text-[11px] text-[var(--accent-strong)]">{line.tr}</div>}
                {showEn && <div className="mt-0.5 text-[0.78rem] text-[var(--text-soft)]">{line.en}</div>}
              </div>
            ))}
          </div>

          {/* Comprehension Questions */}
          <div className="border-t border-[var(--border)] pt-5">
            <h3 className="m-0 mb-3 text-[1rem] font-semibold">Comprehension Check</h3>
            <div className="flex flex-col gap-4">
              {activePassage.questions.map((q, qi) => (
                <div key={q.id} className="nateq-card p-4">
                  <div className="mb-2.5 text-[0.86rem] font-medium text-[var(--text)]">
                    {qi + 1}. {q.promptEn}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const picked = answers[q.id] === oi;
                      const right = oi === q.correctIndex;
                      let cls = "border-[var(--border)] bg-black/40 hover:border-[var(--border-hover)]";
                      if (submittedQuiz) {
                        if (right) cls = "border-[var(--correct-line)] bg-[var(--correct-soft)]";
                        else if (picked) cls = "border-[var(--error)] bg-[var(--error-soft)]";
                      } else if (picked) {
                        cls = "border-[var(--accent-line)] bg-[var(--accent-soft)]";
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={submittedQuiz}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                          className={`rounded-[10px] border px-3 py-2 text-left text-[0.8rem] ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submittedQuiz && (
                    <p className="m-0 mt-2 text-[0.75rem] text-[var(--muted)]">{q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              {submittedQuiz ? (
                <span className="font-mono text-[0.9rem] text-[var(--accent-strong)]">
                  Score: {score}% {harakatStage === 2 && score >= 66 ? "· Unvoweled mastery logged ✓" : ""}
                </span>
              ) : (
                <span />
              )}
              {!submittedQuiz && (
                <button
                  type="button"
                  disabled={Object.keys(answers).length < activePassage.questions.length}
                  onClick={() => void submitPassageQuiz()}
                  className="button button--primary"
                >
                  Check answers
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeVerb = verbs.find((v) => v.id === selectedVerbId) ?? verbs[0];
  const filteredContrasts = contrasts.filter((c) => {
    const q = contrastQuery.trim().toLowerCase();
    if (!q) return true;
    return `${c.english} ${c.category} ${c.shamiAr} ${c.algerianAr} ${c.trapNote}`.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto flex w-full max-w-[60rem] flex-col gap-4 animate-fade-up">
      <div className="mode-tabs w-fit max-w-full overflow-x-auto">
        {(
          [
            ["passages", `Passages (${passages.length})`, BookOpen],
            ["verbs", `Verbs (${verbs.length})`, Swords],
            ["roots", `Roots (${roots.length})`, Network],
            ["contrast", `Traps (${contrasts.length})`, GitCompare],
          ] as Array<[typeof subTab, string, typeof BookOpen]>
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`mode-tab ${subTab === id ? "is-active" : ""}`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {subTab === "passages" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {passages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActivePassage(p);
                setAnswers({});
                setSubmittedQuiz(false);
                // Show Arabizi + English by default on A0+ starter passages so zero-vocab learners aren't stranded!
                setShowTr(p.difficulty <= 1);
                setShowEn(p.difficulty <= 1);
              }}
              className="nateq-card nateq-card-hover flex flex-col justify-between gap-3 p-4 text-left"
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                  <span className="text-[var(--muted)]">{p.format} · {p.cefrBand}</span>
                  {p.progress?.completedPlain && (
                    <span className="inline-flex items-center gap-1 text-[var(--text-soft)]">
                      <CheckCircle2 className="h-3 w-3 text-[var(--accent)]" /> plain
                    </span>
                  )}
                </div>
                <h3 className="m-0 text-[0.98rem] font-semibold text-[var(--text)]">{p.title}</h3>
                <p className="m-0 mt-1 text-[0.74rem] text-[var(--muted)]">{p.culturalNote}</p>
              </div>
              <div className="flex items-center justify-between font-mono text-[10.5px] text-[var(--muted)]">
                <span>{p.lines.length} lines · 3 questions</span>
                {p.progress ? (
                  <span className="text-[var(--accent-strong)]">best {Math.round(p.progress.bestScorePct)}%</span>
                ) : (
                  <span>Read →</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {subTab === "verbs" && activeVerb && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[15rem_1fr]">
          <div className="flex max-h-[34rem] flex-row gap-1.5 overflow-x-auto md:flex-col md:overflow-y-auto">
            {verbs.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSelectedVerbId(v.id);
                  setActiveTense("present");
                }}
                className={`nateq-card shrink-0 px-3 py-2.5 text-left ${
                  activeVerb.id === v.id ? "nateq-card-active" : "nateq-card-hover"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="arabic-inline text-[1.15rem] font-semibold" lang="ar">{v.lemmaAr}</span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">{v.verbClass}</span>
                </div>
                <div className="text-[0.72rem] text-[var(--text-soft)]">{v.meaningEn}</div>
              </button>
            ))}
          </div>

          <div className="nateq-stage p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3.5">
              <div>
                <div className="arabic-inline text-[2rem] font-bold text-[var(--accent)]" lang="ar">
                  {activeVerb.lemmaAr}
                </div>
                <div className="text-[0.95rem] font-medium">{activeVerb.meaningEn}</div>
              </div>
              {activeVerb.root && (
                <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[12px]">
                  root <span className="arabic-inline ml-1" lang="ar">{activeVerb.root}</span>
                </span>
              )}
            </div>

            <div className="mb-4 flex flex-wrap gap-1.5">
              {Object.keys(activeVerb.conjugations).map((t) =>
                activeVerb.conjugations[t] ? (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTense(t)}
                    className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                      activeTense === t
                        ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border)] bg-black/40 text-[var(--muted)]"
                    }`}
                  >
                    {t}
                  </button>
                ) : null
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(activeVerb.conjugations[activeTense] ?? {}).map(([pronoun, form]) => (
                <div key={pronoun} className="nateq-card flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">{pronoun}</div>
                    <div className="font-mono text-[11px] text-[var(--accent-strong)]">{form.tr}</div>
                  </div>
                  <ClickableArabic text={form.ar} onInspect={onInspectWord} className="text-[1.35rem] font-semibold" />
                </div>
              ))}
            </div>
            {activeVerb.notes && (
              <p className="m-0 mt-4 rounded-lg bg-black/40 p-3 text-[0.76rem] text-[var(--muted)]">{activeVerb.notes}</p>
            )}
          </div>
        </div>
      )}

      {subTab === "roots" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {roots.map((rf) => (
            <div key={rf.root} className="nateq-card p-4">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/5 pb-2">
                <span className="arabic-inline text-[1.4rem] font-bold text-[var(--accent)]" lang="ar">
                  {rf.root}
                </span>
                <span className="font-mono text-[10px] text-[var(--muted)]">{rf.members.length} linked</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {rf.members.slice(0, 6).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onInspectWord(m.ar)}
                    className="flex items-center justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-1.5 text-left hover:bg-white/[0.04]"
                  >
                    <span className="text-[0.74rem] text-[var(--text-soft)] truncate">{m.en}</span>
                    <span className="arabic-inline shrink-0 text-[1.08rem] font-semibold" lang="ar">{m.ar}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === "contrast" && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            value={contrastQuery}
            onChange={(e) => setContrastQuery(e.target.value)}
            placeholder="Filter contrast pairs & false friends..."
            className="w-full max-w-[24rem] rounded-full border border-[var(--border-strong)] bg-black/70 px-4 py-2 text-[0.84rem] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredContrasts.map((c) => (
              <div key={c.id} className="nateq-card p-4">
                <div className="mb-2 flex items-center justify-between gap-2 text-[0.74rem]">
                  <strong className="text-[var(--text)]">{c.english}</strong>
                  <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                    {c.category}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-2">
                    <div className="flex items-center justify-center gap-1.5 font-mono text-[9px] uppercase text-[var(--muted)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Shami
                    </div>
                    <div className="arabic-inline text-[1.2rem] font-semibold" lang="ar">{c.shamiAr}</div>
                    <div className="font-mono text-[10px] text-[var(--muted)]">{c.shamiTr}</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-2">
                    <div className="flex items-center justify-center gap-1.5 font-mono text-[9px] uppercase text-[var(--muted)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                      Darja
                    </div>
                    <div className="arabic-inline text-[1.2rem] font-semibold" lang="ar">{c.algerianAr}</div>
                    <div className="font-mono text-[10px] text-[var(--muted)]">{c.algerianTr}</div>
                  </div>
                </div>
                <p className="m-0 mt-2 text-[0.73rem] text-[var(--muted)]">{c.trapNote}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
