"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, RotateCcw, Sparkles } from "lucide-react";
import { BidiText } from "@/components/BidiText";
import { SpeakButton } from "@/components/SpeakButton";
import {
  Badge,
  Button,
  DialogShell,
  Eyebrow,
  ProgressBar,
  SegmentedControl,
  TonalCell,
  type SegmentedItem,
} from "@/components/ui";
import type { TrackId } from "@/lib/languages/types";
import {
  clearPendingScriptReset,
  createEmptyScriptProgress,
  createEmptyStorage,
  generateScriptDrills,
  getDecodeWordsForTrack,
  getEntriesByFamily,
  getFormExplorerEntries,
  getPendingScriptResets,
  getScriptMasterySummary,
  getScriptProgress,
  getScriptTrainerPack,
  hasMeaningfulScriptProgress,
  loadScriptTrainerStorage,
  markPendingScriptReset,
  markWordDecoded,
  mergeScriptTrainerStorage,
  parseScriptTrainerStorage,
  recordDrillResult,
  resetScriptProgress,
  saveScriptTrainerStorage,
  scriptProgressEquals,
  setLastStage,
  toggleEntrySeen,
  type ScriptDecodeWord,
  type ScriptDrillQuestion,
  type ScriptEntry,
  type ScriptFormSlot,
  type ScriptStageId,
  type ScriptTrainerPack,
  type ScriptTrainerStorage,
} from "@/lib/script-trainer";

export interface ScriptBootcampModalProps {
  open: boolean;
  onClose: () => void;
  scriptKey: string;
  dialectId: TrackId;
}

const FORM_SLOTS: ReadonlyArray<{ id: ScriptFormSlot; label: string }> = [
  { id: "isolated", label: "Alone" },
  { id: "initial", label: "Initial" },
  { id: "medial", label: "Medial" },
  { id: "final", label: "Final" },
];

function getEntryBadgeTone(entry: ScriptEntry): "accent" | "note" | "neutral" {
  if (entry.isNonConnector || entry.isFalseFriend) return "note";
  if (entry.isSunLetter || entry.badge === "Signature" || entry.badge?.startsWith("Arabizi")) {
    return "accent";
  }
  return "neutral";
}

function getEntryGlyphClass(glyph: string, isRtl: boolean): string {
  const isMulti = glyph.trim().length >= 8 || glyph.trim().split(/\s+/).length >= 3;
  if (isRtl) {
    return isMulti
      ? "arabic-inline text-[1.15rem] leading-[1.8]"
      : "arabic-inline text-[1.75rem] leading-relaxed";
  }
  return isMulti
    ? "text-[1.15rem] font-semibold leading-snug"
    : "text-[1.5rem] font-semibold leading-snug";
}

function ContextualFormsExplorer({
  pack,
  entries,
  dialectId,
}: {
  pack: ScriptTrainerPack;
  entries: ScriptEntry[];
  dialectId: TrackId;
}) {
  const isRtl = pack.dir === "rtl";
  const [slot, setSlot] = useState<ScriptFormSlot>("isolated");
  const [onlyNonConn, setOnlyNonConn] = useState(false);

  const visibleEntries = useMemo(
    () => (onlyNonConn ? entries.filter((e) => e.isNonConnector) : entries),
    [entries, onlyNonConn]
  );

  const nonConnCount = useMemo(
    () => entries.filter((e) => e.isNonConnector).length,
    [entries]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl<ScriptFormSlot>
          items={FORM_SLOTS}
          value={slot}
          onChange={setSlot}
          ariaLabel="Letter position form"
          variant="quiet"
        />
        {nonConnCount > 0 ? (
          <Button
            variant={onlyNonConn ? "accent" : "ghost"}
            size="sm"
            onClick={() => setOnlyNonConn((v) => !v)}
          >
            Non-connectors ({nonConnCount})
          </Button>
        ) : null}
      </div>

      <p className="m-0 text-[0.84rem] leading-relaxed text-[var(--muted)]">
        <BidiText text={pack.formsIntro} dir={pack.dir} />
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {visibleEntries.map((entry) => {
          const forms = entry.forms;
          if (!forms) return null;
          const activeGlyph = forms[slot];
          const dialectNote = entry.dialectNotes?.[dialectId];

          return (
            <TonalCell
              key={entry.id}
              tone={entry.isNonConnector ? "note" : "default"}
              className="flex flex-col gap-2.5 p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    lang={pack.htmlLang}
                    dir={pack.dir}
                    className={`${
                      isRtl ? "arabic-inline text-[1.9rem] leading-relaxed" : "text-[1.6rem] font-semibold"
                    } min-w-[2.75rem] text-center text-[var(--accent-strong)]`}
                  >
                    {activeGlyph}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[0.9rem] font-medium text-[var(--text)]">
                        {entry.name}
                      </span>
                      {entry.isNonConnector ? (
                        <Badge tone="note" size="xs">
                          Gap left
                        </Badge>
                      ) : null}
                    </div>
                    <p className="m-0 mt-0.5 text-[0.78rem] text-[var(--muted)]">
                      <BidiText text={entry.sound} dir={pack.dir} />
                    </p>
                  </div>
                </div>
                {entry.ttsText ? (
                  <SpeakButton
                    text={entry.ttsText}
                    dialectId={dialectId}
                    variant="icon"
                    label={`Listen to ${entry.name}`}
                  />
                ) : null}
              </div>

              <div
                dir={pack.dir}
                className="grid grid-cols-4 divide-x divide-[var(--border)] rounded-lg bg-[var(--panel)] py-1.5 rtl:divide-x-reverse"
              >
                {FORM_SLOTS.map((s) => {
                  const selected = s.id === slot;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlot(s.id)}
                      className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-center transition-colors ${
                        selected
                          ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "text-[var(--text-soft)] hover:bg-white/[0.04]"
                      }`}
                    >
                      <span
                        lang={pack.htmlLang}
                        dir={pack.dir}
                        className={
                          isRtl
                            ? "arabic-inline text-[1.25rem] leading-tight"
                            : "text-[1.1rem] font-medium"
                        }
                      >
                        {forms[s.id]}
                      </span>
                      <span className="text-[0.62rem] text-[var(--faint)]">{s.label}</span>
                    </button>
                  );
                })}
              </div>

              {dialectNote ? (
                <p className="m-0 text-[0.76rem] leading-relaxed text-[var(--text-soft)]">
                  <BidiText text={dialectNote} dir={pack.dir} />
                </p>
              ) : null}
            </TonalCell>
          );
        })}
      </div>
    </div>
  );
}

function CaseItalicFormsExplorer({
  pack,
  entries,
  dialectId,
}: {
  pack: ScriptTrainerPack;
  entries: ScriptEntry[];
  dialectId: TrackId;
}) {
  const [filter, setFilter] = useState<"all" | "false-friends" | "italics">("all");

  const visibleEntries = useMemo(() => {
    if (filter === "false-friends") return entries.filter((e) => e.isFalseFriend);
    if (filter === "italics") return entries.filter((e) => Boolean(e.variant));
    return entries;
  }, [entries, filter]);

  return (
    <div className="space-y-4">
      <SegmentedControl<"all" | "false-friends" | "italics">
        items={[
          { id: "all", label: "Key shapes", count: entries.length },
          {
            id: "false-friends",
            label: "False friends",
            count: entries.filter((e) => e.isFalseFriend).length,
          },
          {
            id: "italics",
            label: "Italic forms",
            count: entries.filter((e) => Boolean(e.variant)).length,
          },
        ]}
        value={filter}
        onChange={setFilter}
        ariaLabel="Filter shape focus"
        variant="quiet"
      />

      <p className="m-0 text-[0.84rem] leading-relaxed text-[var(--muted)]">
        <BidiText text={pack.formsIntro} dir={pack.dir} />
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {visibleEntries.map((entry) => (
          <TonalCell
            key={entry.id}
            tone={entry.isFalseFriend ? "note" : "default"}
            className="flex flex-col gap-2.5 p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span lang={pack.htmlLang} className="text-[1.4rem] font-semibold text-[var(--accent-strong)]">
                    {entry.glyph}
                  </span>
                  {entry.variant ? (
                    <span
                      lang={pack.htmlLang}
                      className="rounded-lg bg-[var(--panel)] px-2.5 py-0.5 text-[1.4rem] italic text-[var(--text)]"
                    >
                      {entry.variant.glyph}
                    </span>
                  ) : null}
                  {entry.badge ? (
                    <Badge tone={getEntryBadgeTone(entry)} size="xs">
                      {entry.badge}
                    </Badge>
                  ) : null}
                </div>
                <p className="m-0 mt-1 text-[0.84rem] font-medium text-[var(--text)]">
                  {entry.name} ·{" "}
                  <span className="font-normal text-[var(--muted)]">
                    <BidiText text={entry.sound} dir={pack.dir} />
                  </span>
                </p>
              </div>
              {entry.ttsText ? (
                <SpeakButton
                  text={entry.ttsText}
                  dialectId={dialectId}
                  variant="icon"
                  label={`Listen to ${entry.name}`}
                />
              ) : null}
            </div>

            {entry.variant?.note ? (
              <p className="m-0 text-[0.76rem] leading-relaxed text-[var(--text-soft)]">
                {entry.variant.label}: {entry.variant.note}
              </p>
            ) : null}

            {entry.example ? (
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border)] pt-2 text-[0.78rem]">
                <span lang={pack.htmlLang} className="font-medium text-[var(--text)]">
                  {entry.example}
                </span>
                <span className="text-[var(--muted)]">
                  {entry.exampleTr} · <BidiText text={entry.exampleEn ?? ""} dir={pack.dir} />
                </span>
              </div>
            ) : null}
          </TonalCell>
        ))}
      </div>
    </div>
  );
}

function DrillStage({
  pack,
  dialectId,
  initialSeed,
  missedEntryIds,
  onRecordResult,
}: {
  pack: ScriptTrainerPack;
  dialectId: TrackId;
  initialSeed: number;
  missedEntryIds: string[];
  onRecordResult: (entryId: string, correct: boolean) => void;
}) {
  const [seed, setSeed] = useState(() => Math.max(1, initialSeed));
  const [retryMode, setRetryMode] = useState(false);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [sessionMissed, setSessionMissed] = useState<string[]>([]);
  const [sessionCorrect, setSessionCorrect] = useState(0);

  const questions: ScriptDrillQuestion[] = useMemo(
    () =>
      generateScriptDrills(pack, {
        count: retryMode ? Math.max(4, missedEntryIds.length) : 6,
        seed,
        focusEntryIds: retryMode ? missedEntryIds : undefined,
        trackId: dialectId,
      }),
    [pack, seed, retryMode, missedEntryIds, dialectId]
  );

  const current = questions[index];
  const isComplete = questions.length > 0 && index >= questions.length;
  const isRtl = pack.dir === "rtl";

  const handleRestart = (useMissedOnly: boolean) => {
    setRetryMode(useMissedOnly);
    setSeed((s) => s + 17);
    setIndex(0);
    setChosen(null);
    setSessionMissed([]);
    setSessionCorrect(0);
  };

  if (questions.length === 0) {
    return (
      <TonalCell tone="quiet" className="text-center text-[0.86rem] text-[var(--muted)]">
        No drill items configured for this script yet.
      </TonalCell>
    );
  }

  if (isComplete) {
    const pct = Math.round((sessionCorrect / questions.length) * 100);
    return (
      <TonalCell tone={pct >= 80 ? "correct" : "default"} className="space-y-4 p-5 text-center">
        <div>
          <Eyebrow>{retryMode ? "Retry round complete" : "Drill round complete"}</Eyebrow>
          <p className="font-display-serif m-0 mt-1 text-[2rem] tabular-nums text-[var(--text)]">
            {sessionCorrect}/{questions.length}
          </p>
          <p className="m-0 mt-1 text-[0.84rem] text-[var(--muted)]">
            {pct === 100
              ? "Clean sweep! Try Decode next to read real words."
              : sessionMissed.length > 0
                ? `${sessionMissed.length} missed item${sessionMissed.length === 1 ? "" : "s"} saved to your retry queue.`
                : "Solid recognition. Run a fresh mix anytime."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {missedEntryIds.length > 0 ? (
            <Button variant="accent" onClick={() => handleRestart(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry missed ({missedEntryIds.length})
            </Button>
          ) : null}
          <Button variant="primary" onClick={() => handleRestart(false)}>
            New drill round
          </Button>
        </div>
      </TonalCell>
    );
  }

  if (!current) return null;
  const isAnswered = chosen !== null;
  const isCorrect = chosen === current.answerIndex;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[0.78rem] font-medium text-[var(--muted)] tabular-nums">
          Question {index + 1} of {questions.length} · {sessionCorrect} right
        </span>
        {missedEntryIds.length > 0 && !retryMode ? (
          <Button variant="quiet" size="sm" onClick={() => handleRestart(true)}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Drill missed ({missedEntryIds.length})
          </Button>
        ) : null}
      </div>

      <ProgressBar
        value={((index + (isAnswered ? 1 : 0)) / questions.length) * 100}
        tone="accent"
        size="sm"
        ariaLabel="Drill progress"
      />

      <TonalCell tone="default" className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="m-0 text-[0.96rem] font-medium text-[var(--text)]">
            <BidiText text={current.prompt} dir={pack.dir} />
          </p>
          {current.ttsText ? (
            <SpeakButton
              text={current.ttsText}
              dialectId={dialectId}
              variant="icon"
              label="Listen to character"
            />
          ) : null}
        </div>

        {current.glyph ? (
          <div className="flex justify-center rounded-xl bg-[var(--panel)] py-5">
            <span
              lang={current.glyphLang}
              dir={current.glyphDir}
              className={
                isRtl
                  ? "arabic-inline text-[2.8rem] leading-relaxed text-[var(--accent-strong)]"
                  : "text-[2.5rem] font-semibold text-[var(--accent-strong)]"
              }
            >
              {current.glyph}
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          {current.options.map((opt, optIdx) => {
            const selected = chosen === optIdx;
            const right = optIdx === current.answerIndex;
            let stateCls =
              "border-[var(--border-strong)] bg-[var(--panel-soft)] text-[var(--text)] hover:bg-[var(--panel-raised)]";
            if (isAnswered) {
              if (right) {
                stateCls =
                  "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]";
              } else if (selected && !right) {
                stateCls =
                  "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]";
              } else {
                stateCls = "border-[var(--border)] bg-transparent text-[var(--faint)] opacity-70";
              }
            }

            return (
              <button
                key={`${current.id}-${optIdx}`}
                type="button"
                disabled={isAnswered}
                aria-pressed={selected}
                onClick={() => {
                  setChosen(optIdx);
                  const ok = optIdx === current.answerIndex;
                  onRecordResult(current.entryId, ok);
                  if (ok) {
                    setSessionCorrect((c) => c + 1);
                  } else {
                    setSessionMissed((prev) =>
                      prev.includes(current.entryId) ? prev : [...prev, current.entryId]
                    );
                  }
                }}
                className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:cursor-default ${stateCls}`}
              >
                <span
                  lang={current.optionsAreGlyph ? current.glyphLang : undefined}
                  dir={current.optionsAreGlyph ? current.glyphDir : "ltr"}
                  className={
                    current.optionsAreGlyph
                      ? isRtl
                        ? "arabic-inline w-full text-center text-[1.7rem] leading-relaxed"
                        : "w-full text-center text-[1.45rem] font-semibold"
                      : "min-w-0 text-[0.84rem] leading-snug"
                  }
                >
                  {opt}
                </span>
                {isAnswered && right ? (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          {isAnswered ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
              <p
                className={`m-0 min-w-0 flex-1 text-[0.82rem] leading-relaxed ${
                  isCorrect ? "text-[var(--correct-strong)]" : "text-[var(--text-soft)]"
                }`}
              >
                <BidiText
                  text={`${isCorrect ? "Nice! " : "Keep practicing — "}${current.explanation}`}
                  dir={pack.dir}
                />
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setChosen(null);
                  setIndex((i) => i + 1);
                }}
              >
                {index + 1 < questions.length ? "Next" : "See results"}
              </Button>
            </div>
          ) : null}
        </div>
      </TonalCell>
    </div>
  );
}

function DecodeStage({
  pack,
  words,
  dialectId,
  decodedWordIds,
  onMarkDecoded,
}: {
  pack: ScriptTrainerPack;
  words: ScriptDecodeWord[];
  dialectId: TrackId;
  decodedWordIds: string[];
  onMarkDecoded: (wordId: string) => void;
}) {
  const isRtl = pack.dir === "rtl";
  const [idx, setIdx] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [showPlain, setShowPlain] = useState(false);

  const safeIdx = words.length > 0 ? Math.min(idx, words.length - 1) : 0;
  const word = words[safeIdx];
  if (!word) {
    return (
      <TonalCell tone="quiet" className="text-center text-[0.86rem] text-[var(--muted)]">
        No decode words configured for this track yet.
      </TonalCell>
    );
  }

  const isDecoded = decodedWordIds.includes(word.id);
  const hasPlain = Boolean(word.plain && word.plain !== word.word);
  const displayWord = showPlain && word.plain ? word.plain : word.word;

  const goTo = (nextIdx: number) => {
    setIdx(nextIdx);
    setHintLevel(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[0.78rem] font-medium text-[var(--muted)] tabular-nums">
          Word {safeIdx + 1} of {words.length} · {decodedWordIds.filter((id) => words.some((w) => w.id === id)).length} decoded
        </span>
        {hasPlain ? (
          <Button
            variant={showPlain ? "accent" : "ghost"}
            size="sm"
            onClick={() => setShowPlain((v) => !v)}
          >
            {showPlain ? "Plain script" : "With marks"}
          </Button>
        ) : null}
      </div>

      <TonalCell tone={isDecoded ? "correct" : "default"} className="space-y-4 p-5 text-center">
        <div className="flex items-center justify-between gap-2">
          <Badge tone={isDecoded ? "correct" : "neutral"} size="xs">
            {isDecoded ? "Decoded" : "Unit 00–01"}
          </Badge>
          <SpeakButton
            text={word.ttsText}
            dialectId={dialectId}
            variant="icon"
            label={`Listen to ${word.translit}`}
          />
        </div>

        <div className="py-3">
          <span
            lang={pack.htmlLang}
            dir={pack.dir}
            className={
              isRtl
                ? "arabic-inline text-[2.6rem] leading-[1.7] text-[var(--text)]"
                : "text-[2.1rem] font-semibold leading-tight text-[var(--text)]"
            }
          >
            {displayWord}
          </span>
        </div>

        <div className="space-y-2 text-left">
          {hintLevel >= 1 ? (
            <div className="rounded-lg bg-[var(--panel)] px-3.5 py-2.5 text-[0.82rem] text-[var(--text-soft)]">
              <span className="mr-1.5 text-[0.72rem] font-medium uppercase tracking-wide text-[var(--faint)]">
                Breakdown
              </span>
              <BidiText text={word.breakdown} dir={pack.dir} />
            </div>
          ) : null}

          {hintLevel >= 2 ? (
            <div className="rounded-lg bg-[var(--panel)] px-3.5 py-2.5 text-[0.84rem] text-[var(--accent-strong)]">
              <span className="mr-1.5 text-[0.72rem] font-medium uppercase tracking-wide text-[var(--faint)]">
                {pack.translitLabel}
              </span>
              {word.translit}
            </div>
          ) : null}

          {hintLevel >= 3 ? (
            <div className="rounded-lg bg-[var(--correct-soft)] px-3.5 py-3 text-[0.86rem] text-[var(--text)]">
              <div className="font-medium text-[var(--correct-strong)]">{word.meaningEn}</div>
              {word.note ? (
                <p className="m-0 mt-1 text-[0.78rem] leading-relaxed text-[var(--text-soft)]">
                  <BidiText text={word.note} dir={pack.dir} />
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {hintLevel < 3 ? (
            <Button variant="ghost" size="sm" onClick={() => setHintLevel((h) => h + 1)}>
              <Eye className="h-4 w-4" aria-hidden="true" />
              {hintLevel === 0
                ? "Show breakdown"
                : hintLevel === 1
                  ? `Show ${pack.translitLabel}`
                  : "Reveal meaning"}
            </Button>
          ) : null}
          {!isDecoded ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onMarkDecoded(word.id);
                setHintLevel(3);
              }}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Got it
            </Button>
          ) : null}
        </div>
      </TonalCell>

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={safeIdx === 0}
          onClick={() => goTo(Math.max(0, safeIdx - 1))}
        >
          Previous word
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={safeIdx >= words.length - 1}
          onClick={() => goTo(Math.min(words.length - 1, safeIdx + 1))}
        >
          Next word
        </Button>
      </div>
    </div>
  );
}

const SYNC_ENDPOINT = "/api/script-trainer/progress";
const SYNC_DEBOUNCE_MS = 600;

export function ScriptBootcampModal({
  open,
  onClose,
  scriptKey,
  dialectId,
}: ScriptBootcampModalProps) {
  const pack = getScriptTrainerPack(scriptKey);
  const [storage, setStorage] = useState<ScriptTrainerStorage>(() => createEmptyStorage());
  const [stage, setStage] = useState<ScriptStageId>("learn");
  const [familyId, setFamilyId] = useState<string>("");

  // "unknown" until initial GET resolves; "synced" for signed-in users; "guest" offline or 401.
  const syncModeRef = useRef<"unknown" | "synced" | "guest">("unknown");
  const storageRef = useRef<ScriptTrainerStorage>(storage);
  const userChangedStageRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPutRef = useRef<{ scriptKey: string; progress: ReturnType<typeof getScriptProgress> } | null>(null);
  const mutationSeqRef = useRef(0);
  const putAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    storageRef.current = storage;
  }, [storage]);

  const flushPendingPut = useCallback((keepalive = false) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const pending = pendingPutRef.current;
    pendingPutRef.current = null;
    if (!pending || syncModeRef.current !== "synced") return;

    const seq = mutationSeqRef.current;
    const controller = keepalive ? null : new AbortController();
    if (controller) {
      putAbortRef.current?.abort();
      putAbortRef.current = controller;
    }

    void fetch(SYNC_ENDPOINT, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pending),
      keepalive,
      ...(controller ? { signal: controller.signal } : {}),
    })
      .then(async (res) => {
        if (controller && putAbortRef.current === controller) {
          putAbortRef.current = null;
        }
        // Drop stale responses that completed after a reset or newer mutation.
        if (seq !== mutationSeqRef.current) return;
        if (res.status === 401) {
          syncModeRef.current = "guest";
          return;
        }
        if (!res.ok) return;
        const data: unknown = await res.json().catch(() => null);
        if (seq !== mutationSeqRef.current) return;
        if (!data || typeof data !== "object") return;
        const remote = parseScriptTrainerStorage(JSON.stringify(data));
        const merged = mergeScriptTrainerStorage(storageRef.current, remote);
        storageRef.current = merged;
        saveScriptTrainerStorage(merged);
        setStorage(merged);
      })
      .catch(() => {
        if (controller && putAbortRef.current === controller) {
          putAbortRef.current = null;
        }
        // Offline or aborted reset: localStorage remains the source of truth.
      });
  }, []);

  const schedulePut = useCallback(
    (key: string, nextStorage: ScriptTrainerStorage) => {
      if (syncModeRef.current !== "synced") return;
      pendingPutRef.current = {
        scriptKey: key,
        progress: getScriptProgress(nextStorage, key),
      };
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        flushPendingPut(false);
      }, SYNC_DEBOUNCE_MS);
    },
    [flushPendingPut]
  );

  useEffect(() => {
    if (!open || !pack) return;
    userChangedStageRef.current = false;
    syncModeRef.current = "unknown";

    const loaded = loadScriptTrainerStorage();
    storageRef.current = loaded;
    setStorage(loaded);
    const prog = getScriptProgress(loaded, pack.key);
    setStage(prog.lastStage);
    setFamilyId(pack.families[0]?.id ?? "");

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(SYNC_ENDPOINT, { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          syncModeRef.current = "guest";
          return;
        }
        if (!res.ok) {
          syncModeRef.current = "guest";
          return;
        }
        const rawText = await res.text();
        if (cancelled) return;
        const remote = parseScriptTrainerStorage(rawText);
        syncModeRef.current = "synced";

        // Replay any offline resets before merging so deleted server rows cannot resurrect.
        const pendingResets = getPendingScriptResets();
        const resetKeys = Object.keys(pendingResets);
        const filteredRemote: ScriptTrainerStorage = {
          version: 1,
          scripts: { ...remote.scripts },
        };
        for (const rk of resetKeys) {
          const resetAt = pendingResets[rk] ?? 0;
          const remoteRec = filteredRemote.scripts[rk];
          const remoteMs = remoteRec ? Date.parse(remoteRec.updatedAt) : 0;
          if (!Number.isFinite(remoteMs) || remoteMs <= resetAt) {
            delete filteredRemote.scripts[rk];
          }
          try {
            const delRes = await fetch(`${SYNC_ENDPOINT}?scriptKey=${encodeURIComponent(rk)}`, {
              method: "DELETE",
            });
            if (delRes.ok) {
              clearPendingScriptReset(rk);
              delete filteredRemote.scripts[rk];
            } else if (delRes.status === 401) {
              syncModeRef.current = "guest";
              return;
            }
          } catch {
            // Still offline: keep pending reset marker and suppress stale remote row.
            delete filteredRemote.scripts[rk];
          }
        }
        if (cancelled) return;

        const latestLocal = loadScriptTrainerStorage();
        const merged = mergeScriptTrainerStorage(latestLocal, filteredRemote);
        storageRef.current = merged;
        saveScriptTrainerStorage(merged);
        setStorage(merged);

        if (!userChangedStageRef.current) {
          setStage(getScriptProgress(merged, pack.key).lastStage);
        }

        // Seamless migration: push any local progress missing from the server.
        const toPush: ScriptTrainerStorage["scripts"] = {};
        for (const [k, localRec] of Object.entries(latestLocal.scripts)) {
          if (k in pendingResets) continue;
          if (!hasMeaningfulScriptProgress(localRec)) continue;
          const remoteRec = filteredRemote.scripts[k] ?? createEmptyScriptProgress();
          const mergedRec = merged.scripts[k] ?? localRec;
          if (!scriptProgressEquals(mergedRec, remoteRec)) {
            toPush[k] = mergedRec;
          }
        }
        if (Object.keys(toPush).length > 0) {
          const pushSeq = mutationSeqRef.current;
          void fetch(SYNC_ENDPOINT, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ scripts: toPush }),
          }).catch(() => {
            if (pushSeq === mutationSeqRef.current) {
              // Will retry on next open or edit.
            }
          });
        }
      } catch {
        if (!cancelled) {
          syncModeRef.current = "guest";
        }
      }
    })();

    return () => {
      cancelled = true;
      flushPendingPut(true);
    };
  }, [open, pack, flushPendingPut]);

  const persist = useCallback(
    (next: ScriptTrainerStorage) => {
      storageRef.current = next;
      setStorage(next);
      saveScriptTrainerStorage(next);
      if (pack) {
        schedulePut(pack.key, next);
      }
    },
    [pack, schedulePut]
  );

  const handleStageChange = useCallback(
    (nextStage: ScriptStageId) => {
      userChangedStageRef.current = true;
      setStage(nextStage);
      if (pack) {
        persist(setLastStage(storageRef.current, pack.key, nextStage));
      }
    },
    [pack, persist]
  );

  const handleToggleSeen = useCallback(
    (entryId: string) => {
      if (!pack) return;
      persist(toggleEntrySeen(storageRef.current, pack.key, entryId));
    },
    [pack, persist]
  );

  const handleRecordResult = useCallback(
    (entryId: string, correct: boolean) => {
      if (!pack) return;
      persist(recordDrillResult(storageRef.current, pack.key, entryId, correct));
    },
    [pack, persist]
  );

  const handleMarkDecoded = useCallback(
    (wordId: string) => {
      if (!pack) return;
      persist(markWordDecoded(storageRef.current, pack.key, wordId));
    },
    [pack, persist]
  );

  const handleReset = useCallback(() => {
    if (!pack) return;
    mutationSeqRef.current += 1;
    const resetSeq = mutationSeqRef.current;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    pendingPutRef.current = null;
    if (putAbortRef.current) {
      putAbortRef.current.abort();
      putAbortRef.current = null;
    }

    const next = resetScriptProgress(storageRef.current, pack.key);
    storageRef.current = next;
    setStorage(next);
    saveScriptTrainerStorage(next);
    markPendingScriptReset(pack.key);

    if (syncModeRef.current === "synced") {
      void fetch(`${SYNC_ENDPOINT}?scriptKey=${encodeURIComponent(pack.key)}`, {
        method: "DELETE",
      })
        .then((res) => {
          if (res.status === 401) {
            syncModeRef.current = "guest";
            return;
          }
          if (res.ok && resetSeq === mutationSeqRef.current) {
            clearPendingScriptReset(pack.key);
          }
        })
        .catch(() => {
          // Offline fallback: pending-reset marker ensures DELETE retries on next open.
        });
    }
  }, [pack]);

  if (!pack) return null;

  const progress = getScriptProgress(storage, pack.key);
  const summary = getScriptMasterySummary(pack, progress, dialectId);
  const activeFamily = pack.families.find((f) => f.id === familyId) ?? pack.families[0];
  const familyEntries = activeFamily ? getEntriesByFamily(pack, activeFamily.id) : [];
  const formEntries = getFormExplorerEntries(pack);
  const decodeWords = getDecodeWordsForTrack(pack, dialectId);
  const isRtl = pack.dir === "rtl";

  const stageItems: SegmentedItem<ScriptStageId>[] = [
    { id: "learn", label: "Learn" },
    { id: "forms", label: pack.formsLabel },
    { id: "drill", label: "Drill", count: progress.missedEntryIds.length || undefined },
    { id: "decode", label: "Decode", count: decodeWords.length },
  ];

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        onClick={handleReset}
        className="min-h-[44px] px-1 text-[0.78rem] text-[var(--faint)] transition-colors hover:text-[var(--text-soft)]"
      >
        Reset progress
      </button>
      <div className="flex items-center gap-2">
        {stage !== "decode" ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const order: ScriptStageId[] = ["learn", "forms", "drill", "decode"];
              const next = order[order.indexOf(stage) + 1];
              if (next) handleStageChange(next);
            }}
          >
            Next stage
          </Button>
        ) : (
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow={
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Optional · ~{pack.estimatedMinutes} min
        </span>
      }
      title={pack.title}
      subtitle={pack.subtitle}
      closeLabel="Close script trainer"
      footer={footer}
    >
      <div className="space-y-4">
        {/* Progress bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[0.76rem] text-[var(--muted)] tabular-nums">
            <span>
              {summary.seenCount}/{summary.totalEntries} seen · {summary.decodedCount}/{summary.totalWords} decoded
            </span>
            <span>
              {summary.accuracyPct > 0 ? `${summary.accuracyPct}% drill accuracy` : `${summary.completionPct}% explored`}
            </span>
          </div>
          <ProgressBar
            value={summary.completionPct}
            tone={summary.completionPct >= 80 ? "correct" : "accent"}
            size="sm"
            ariaLabel="Script trainer progress"
          />
        </div>

        {/* Stage switcher */}
        <SegmentedControl<ScriptStageId>
          items={stageItems}
          value={stage}
          onChange={handleStageChange}
          ariaLabel="Script trainer stages"
          fullWidth
        />

        {/* Stage 1: Learn */}
        {stage === "learn" ? (
          <div className="space-y-4">
            <div className="relative -mx-1 px-1">
              <div
                className="flex gap-1.5 overflow-x-auto pb-1 pr-8"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to right, black calc(100% - 2.5rem), transparent 100%)",
                  maskImage:
                    "linear-gradient(to right, black calc(100% - 2.5rem), transparent 100%)",
                }}
              >
                {pack.families.map((fam) => {
                  const active = fam.id === activeFamily?.id;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => setFamilyId(fam.id)}
                      className={`min-h-[44px] shrink-0 rounded-full border px-3.5 text-[0.8rem] font-medium transition-colors sm:min-h-[38px] ${
                        active
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:bg-white/[0.04] hover:text-[var(--text)]"
                      }`}
                    >
                      <BidiText text={fam.shortLabel} dir={pack.dir} />
                    </button>
                  );
                })}
              </div>
            </div>

            {activeFamily ? (
              <div className="space-y-2">
                <h3 dir="ltr" className="m-0 text-[1rem] font-medium text-[var(--text)]">
                  <BidiText text={activeFamily.label} dir={pack.dir} />
                </h3>
                <p className="m-0 text-[0.84rem] leading-relaxed text-[var(--muted)]">
                  <BidiText text={activeFamily.description} dir={pack.dir} />
                </p>
                {activeFamily.callout ? (
                  <TonalCell tone="accent" className="text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                    <BidiText text={activeFamily.callout} dir={pack.dir} />
                  </TonalCell>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {familyEntries.map((entry) => {
                const isSeen = progress.seenEntryIds.includes(entry.id);
                const dialectNote = entry.dialectNotes?.[dialectId];

                return (
                  <TonalCell
                    key={entry.id}
                    tone={isSeen ? "correct" : "default"}
                    className="flex flex-col justify-between gap-2.5 p-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-baseline gap-2.5">
                          <span
                            lang={pack.htmlLang}
                            dir={pack.dir}
                            className={`${getEntryGlyphClass(entry.glyph, isRtl)} text-[var(--accent-strong)]`}
                          >
                            {entry.glyph}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[0.9rem] font-medium text-[var(--text)]">
                                {entry.name}
                              </span>
                              {entry.badge ? (
                                <Badge tone={getEntryBadgeTone(entry)} size="xs">
                                  {entry.badge}
                                </Badge>
                              ) : null}
                            </div>
                            {entry.translit ? (
                              <div className="text-[0.74rem] font-medium text-[var(--accent)]">
                                {pack.translitLabel}: {entry.translit}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        {entry.ttsText ? (
                          <SpeakButton
                            text={entry.ttsText}
                            dialectId={dialectId}
                            variant="icon"
                            label={`Listen to ${entry.name}`}
                          />
                        ) : null}
                      </div>

                      <p className="m-0 mt-1.5 text-[0.82rem] text-[var(--text)]">
                        <BidiText text={entry.sound} dir={pack.dir} />
                      </p>
                      {entry.hint ? (
                        <p className="m-0 mt-1 text-[0.76rem] leading-relaxed text-[var(--muted)]">
                          <BidiText text={entry.hint} dir={pack.dir} />
                        </p>
                      ) : null}
                      {dialectNote ? (
                        <p className="m-0 mt-1 text-[0.76rem] leading-relaxed text-[var(--text-soft)]">
                          <BidiText text={dialectNote} dir={pack.dir} />
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                      {entry.example ? (
                        <span className="min-w-0 text-[0.78rem] text-[var(--muted)]">
                          <span
                            lang={pack.htmlLang}
                            dir={pack.dir}
                            className={`${isRtl ? "arabic-inline text-[1.05rem]" : "font-medium"} mr-1.5 text-[var(--text)]`}
                          >
                            {entry.example}
                          </span>
                          {entry.exampleTr ? `${entry.exampleTr} · ` : ""}
                          <BidiText text={entry.exampleEn ?? ""} dir={pack.dir} />
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        aria-pressed={isSeen}
                        onClick={() => handleToggleSeen(entry.id)}
                        className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[0.74rem] font-medium transition-colors sm:min-h-[34px] ${
                          isSeen
                            ? "text-[var(--correct-strong)]"
                            : "text-[var(--faint)] hover:text-[var(--text-soft)]"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {isSeen ? "Seen" : "Mark"}
                      </button>
                    </div>
                  </TonalCell>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Stage 2: Forms / Shapes */}
        {stage === "forms" ? (
          pack.formMode === "contextual" ? (
            <ContextualFormsExplorer pack={pack} entries={formEntries} dialectId={dialectId} />
          ) : (
            <CaseItalicFormsExplorer pack={pack} entries={formEntries} dialectId={dialectId} />
          )
        ) : null}

        {/* Stage 3: Drill */}
        {stage === "drill" ? (
          <DrillStage
            key={`${pack.key}:${dialectId}`}
            pack={pack}
            dialectId={dialectId}
            initialSeed={progress.drillAttempts + 1}
            missedEntryIds={progress.missedEntryIds}
            onRecordResult={handleRecordResult}
          />
        ) : null}

        {/* Stage 4: Decode */}
        {stage === "decode" ? (
          <DecodeStage
            pack={pack}
            words={decodeWords}
            dialectId={dialectId}
            decodedWordIds={progress.decodedWordIds}
            onMarkDecoded={handleMarkDecoded}
          />
        ) : null}
      </div>
    </DialogShell>
  );
}
