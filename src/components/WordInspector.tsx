"use client";

import { useEffect, useState } from "react";
import { BookmarkPlus, Check, Loader2, Network } from "lucide-react";
import {
  Badge,
  Button,
  DialogShell,
  Eyebrow,
  GroupedList,
  ListRow,
  ProgressBar,
  SurfaceCard,
  TonalCell,
} from "@/components/ui";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { friendlyMasteryLabel } from "@/lib/copy";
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
    <DialogShell
      open={Boolean(word)}
      onClose={onClose}
      layout="drawer"
      size="sm"
      zIndexClass="z-[60]"
      ariaLabel="Word Inspector"
      closeLabel="Close"
      headerContent={
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <Eyebrow tone="accent">Word Inspector</Eyebrow>
        </div>
      }
      bodyClassName="pb-[max(1.75rem,env(safe-area-inset-bottom,0px))]"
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
          <SurfaceCard className="p-4 sm:p-5">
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
                <Badge size="xs">{data.primary.pos}</Badge>
              </div>
            </div>
            <div className="mt-2 text-[1.02rem] font-medium text-[var(--text)]">
              <BidiText text={data.primary.translationEn} dir={dir} />
            </div>
            {data.primary.regionNote && (
              <TonalCell tone="quiet" className="mt-2.5 px-3 py-2 text-[0.76rem] leading-relaxed text-[var(--text-soft)]">
                <BidiText text={data.primary.regionNote} dir={dir} />
              </TonalCell>
            )}
            {data.primary.exampleAr && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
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
                {data.primary.exampleEn && (
                  <div className="mt-0.5 text-[0.76rem] text-[var(--muted)]">
                    <BidiText text={data.primary.exampleEn} dir={dir} />
                  </div>
                )}
              </div>
            )}

            {/* Mastery Overview */}
            <div
              className={`mt-3.5 grid gap-2 border-t border-[var(--border)] pt-3.5 ${
                masteryTracks.length === 3 ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {masteryTracks.map(({ skill, label }) => {
                const found = data.fsrsTracks.find((t) => t.skill === skill);
                const status = friendlyMasteryLabel(found?.stability ?? 0, found?.reps ?? 0);
                const pct = MASTERY_PCT[status];
                const strong = status === "Solid" || status === "Mastered";
                return (
                  <TonalCell key={skill} tone="quiet" className="px-2.5 py-2">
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
                    <ProgressBar value={pct} size="sm" ariaLabel={`${label} mastery`} />
                  </TonalCell>
                );
              })}
            </div>

            <Button
              variant="accent"
              size="md"
              disabled={saved}
              onClick={() => void saveWord()}
              className="mt-3.5 w-full"
            >
              {saved ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {saved ? "Added to Review queue" : "Prioritize in Review queue"}
            </Button>
            {saveError && (
              <p className="m-0 mt-2 text-center text-[0.75rem] text-[var(--error-strong)]">
                {saveError}
              </p>
            )}
          </SurfaceCard>

          {/* Root family siblings */}
          {data.primary.root && (
            <SurfaceCard className="p-4 sm:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <Eyebrow tone="accent">Root Family</Eyebrow>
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
                <GroupedList topBorder={false} bottomBorder={false}>
                  {data.rootSiblings.map((s) => (
                    <ListRow
                      key={s.id}
                      onClick={() => onSelectWord(s.arabicVoweled)}
                      title={
                        <span className="arabic-inline text-[1.05rem] font-semibold" lang="ar">
                          {s.arabicVoweled}
                        </span>
                      }
                      subtitle={<BidiText text={s.translationEn} dir="rtl" />}
                      className="min-h-[52px] px-0 py-2 lg:px-0"
                    />
                  ))}
                </GroupedList>
              )}
            </SurfaceCard>
          )}

          {/* Quick conjugation snippet */}
          {data.verb && (
            <SurfaceCard className="p-4 sm:p-5">
              <Eyebrow tone="accent" className="mb-2.5">
                Conjugation ·{" "}
                <span lang={htmlLang} dir={dir}>
                  {data.verb.lemmaAr}
                </span>
              </Eyebrow>
              <div className="grid grid-cols-2 gap-1.5 text-[0.78rem]">
                {snapshotPronouns.map((p) => {
                  const f = data.verb!.conjugations.present?.[p];
                  if (!f) return null;
                  return (
                    <TonalCell key={p} tone="quiet" className="px-2.5 py-2">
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
                    </TonalCell>
                  );
                })}
              </div>
            </SurfaceCard>
          )}

          {/* Cross-dialect mirror */}
          {pack.features.hasDialectContrast && data.contrasts.length > 0 && (
            <SurfaceCard className="p-4 sm:p-5">
              <Eyebrow tone="muted" className="mb-2.5">
                Shami ↔ Darja
              </Eyebrow>
              <GroupedList topBorder={false} bottomBorder={false}>
                {data.contrasts.map((c, i) => (
                  <div key={i} className="py-2.5 text-[0.78rem] first:pt-0 last:pb-0">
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
              </GroupedList>
            </SurfaceCard>
          )}
        </div>
      )}
    </DialogShell>
  );
}
