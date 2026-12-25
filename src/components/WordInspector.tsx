"use client";

import { useEffect, useState } from "react";
import { BookmarkPlus, Check, Loader2, Network, X } from "lucide-react";
import type { DialectId } from "@/db/schema";
import { SpeakButton } from "./SpeakButton";

interface InspectData {
  query: string;
  primary: {
    id: string;
    arabicVoweled: string;
    arabicPlain: string;
    translit: string[];
    translationEn: string;
    translationDe: string | null;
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

export function WordInspector({
  word,
  dialectId,
  onSelectWord,
  onClose,
}: {
  word: string | null;
  dialectId: DialectId;
  onSelectWord: (nextWord: string) => void;
  onClose: () => void;
}) {
  const [data, setData] = useState<InspectData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!word) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [word, onClose]);

  useEffect(() => {
    if (!word) return;
    setLoading(true);
    setSaved(false);
    fetch(`/api/lexemes/inspect?q=${encodeURIComponent(word)}&dialect=${dialectId}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [word, dialectId]);

  if (!word) return null;

  const saveWord = async () => {
    if (!data?.primary) return;
    const res = await fetch("/api/lexemes/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId,
        arabic: data.primary.arabicVoweled,
        plain: data.primary.arabicPlain,
        translit: data.primary.translit[0] ?? data.primary.arabicPlain,
        en: data.primary.translationEn,
      }),
    });
    if (res.ok) setSaved(true);
  };

  return (
    <div className="overlay-backdrop fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div
        className="overlay-surface animate-fade-up flex h-full w-full max-w-[27rem] flex-col border-l border-[var(--top-border)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Word Inspector"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-[var(--accent)]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
              Word Inspector
            </span>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="flex min-h-[12rem] items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            </div>
          ) : !data?.primary ? (
            <div className="text-center py-8">
              <div className="arabic-inline mb-2 text-[2rem] text-[var(--text)]" lang="ar">
                {word}
              </div>
              <p className="text-[0.82rem] text-[var(--muted)]">
                Not indexed as a standalone lemma yet — may be an inflected form or particle.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Main header */}
              <div className="nateq-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="arabic-inline text-[2rem] font-bold text-[var(--text)]" lang="ar">
                      {data.primary.arabicVoweled}
                    </div>
                    <div className="font-mono text-[12px] text-[var(--accent-strong)]">
                      {data.primary.translit.join(" · ")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <SpeakButton
                      text={data.primary.arabicVoweled}
                      dialectId={dialectId}
                      variant="icon"
                    />
                    <span className="rounded-full border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
                      {data.primary.pos}
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-[1rem] font-medium text-[var(--text)]">
                  {data.primary.translationEn}
                </div>
                {data.primary.regionNote && (
                  <div className="mt-2 rounded-lg bg-black/40 px-2.5 py-1.5 text-[0.74rem] text-[var(--text-soft)]">
                    {data.primary.regionNote}
                  </div>
                )}
                {data.primary.exampleAr && (
                  <div className="mt-2.5 border-t border-white/5 pt-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="arabic-inline text-[1.15rem] leading-[1.7] text-[var(--text)]" lang="ar">
                        {data.primary.exampleAr}
                      </div>
                      <SpeakButton
                        text={data.primary.exampleAr}
                        dialectId={dialectId}
                        variant="icon"
                      />
                    </div>
                    <div className="text-[0.74rem] text-[var(--muted)]">{data.primary.exampleEn}</div>
                  </div>
                )}

                {/* 3-track FSRS status */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(["recognition", "production", "reading_plain"] as const).map((sk) => {
                    const found = data.fsrsTracks.find((t) => t.skill === sk);
                    const mastered = found && found.stability >= 5 && found.reps >= 2;
                    return (
                      <span
                        key={sk}
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                          mastered
                            ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                            : "border-white/10 bg-black/40 text-[var(--muted)]"
                        }`}
                      >
                        {sk.replace("_", " ")} {found ? `${found.stability.toFixed(1)}d` : "—"}
                      </span>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={saved}
                  onClick={() => void saveWord()}
                  className="button button--accent button--small mt-3 w-full"
                >
                  {saved ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                  {saved ? "Added to FSRS queue" : "Prioritize in FSRS queue"}
                </button>
              </div>

              {/* Root family siblings */}
              {data.primary.root && (
                <div className="nateq-card p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                      Root Family
                    </span>
                    <span className="arabic-inline font-mono text-[1.1rem] text-[var(--text)]" lang="ar">
                      {data.primary.root}
                    </span>
                  </div>
                  {data.rootSiblings.length === 0 ? (
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                      No other indexed words share this root yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {data.rootSiblings.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onSelectWord(s.arabicVoweled)}
                          className="rounded-[10px] border border-white/10 bg-black/45 px-2.5 py-1.5 text-left hover:border-[var(--accent-line)]"
                        >
                          <div className="arabic-inline text-[1.05rem] font-semibold" lang="ar">
                            {s.arabicVoweled}
                          </div>
                          <div className="text-[10px] text-[var(--muted)]">{s.translationEn}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick conjugation snippet */}
              {data.verb && (
                <div className="nateq-card p-4">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                    Conjugation Snapshot · {data.verb.lemmaAr}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[0.76rem]">
                    {(["ana", "enta", "enti", "ehna"] as const).map((p) => {
                      const f = data.verb!.conjugations.present?.[p];
                      if (!f) return null;
                      return (
                        <div key={p} className="rounded-lg bg-black/40 px-2.5 py-1.5">
                          <span className="font-mono text-[10px] text-[var(--muted)]">{p}: </span>
                          <span className="arabic-inline font-semibold" lang="ar">{f.ar}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cross-dialect mirror */}
              {data.contrasts.length > 0 && (
                <div className="nateq-card p-4">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                    Shami ↔ Darja Mirror
                  </div>
                  {data.contrasts.map((c, i) => (
                    <div key={i} className="text-[0.76rem]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">{c.shamiAr}</span>
                        </span>
                        <span className="text-[var(--muted)]">↔</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">{c.algerianAr}</span>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                        </span>
                      </div>
                      <p className="m-0 mt-1 text-[var(--muted)]">{c.trapNote}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
