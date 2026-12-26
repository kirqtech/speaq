"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Loader2,
  Lock,
  Mic,
  Play,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import { splitBidiSegments } from "@/lib/bidi";
import { STAGE_LABELS } from "@/lib/engine/adaptive-policy";
import type { UserPrefsDTO } from "@/lib/types-client";

export type TabId = "today" | "path" | "converse" | "lab" | "progress";
export type LabToolId = "typing" | "scenarios" | "passages" | "verbs" | "roots" | "contrast";

export interface GrammarNoteDTO {
  id: string;
  unitId: string | null;
  title: string;
  summary: string;
  englishHook: string;
  rules: Array<{
    label: string;
    pattern: string;
    exampleAr: string;
    examplePlain: string;
    exampleTr: string;
    exampleEn: string;
    note?: string;
  }>;
  pitfalls: string[];
}

export interface SkillDTO {
  id: string;
  unitId: string;
  title: string;
  description: string;
  skillType: string;
  stageCount: number;
  targetLexemeCount: number;
  stageCompleted: number;
  bestAccuracy: number;
  crownLevel: number;
  testedOut: boolean;
  introducedCount?: number;
  tier1Count?: number;
  grammarNote: GrammarNoteDTO | null;
}

export interface UnitDTO {
  id: string;
  unitNumber: number;
  title: string;
  subtitle: string;
  cefrBand: string;
  goalSummary: string;
  progressPct: number;
  unlocked: boolean;
  grammarNote: GrammarNoteDTO | null;
  skills: SkillDTO[];
}

export interface ScenarioSummaryDTO {
  id: string;
  unitId?: string | null;
  title: string;
  setting: string;
  difficulty: number;
  objective: string;
  turnCount: number;
}

export interface CurriculumPayload {
  dialectId: DialectId;
  prefs: UserPrefsDTO;
  units: UnitDTO[];
  grammarNotes: GrammarNoteDTO[];
  scenarios: ScenarioSummaryDTO[];
  summary: {
    totalUnits: number;
    totalSkills: number;
    totalStages: number;
    completedStages: number;
    tier1Lexemes: number;
    totalLexemes: number;
    nateqPoolTotal: number;
    verbCount: number;
    morphCount?: number;
    passageCount?: number;
    contrastCount: number;
    dueCount: number;
    recentMistakesCount: number;
    activeErrorTagsCount?: number;
    seenCount: number;
    masteredCount: number;
    plainReadyCount: number;
    a1ReadinessPct: number;
    todayCards: number;
    todayGoal: number;
  };
  activeErrors?: Array<{ errorTag: string; totalMisses: number; recoveryStreak: number }>;
}

export interface StartSessionParams {
  mode:
    | "lesson"
    | "review"
    | "practice"
    | "verbs"
    | "contrast"
    | "nateq_drill"
    | "reading_plain"
    | "placement"
    | "mistakes"
    | "morphology";
  skillId?: string;
  unitId?: string;
  stageNumber?: number;
  count?: number;
}

export function BidiText({ text }: { text: string }) {
  return (
    <span dir="ltr">
      {splitBidiSegments(text).map((seg, idx) =>
        seg.isArabic ? (
          <bdi key={idx} dir="rtl" lang="ar" className="arabic-inline font-semibold">
            {seg.text}
          </bdi>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </span>
  );
}

type CefrFilter = "ALL" | "A0" | "A1" | "A2";

const CEFR_FILTERS: Array<{ id: CefrFilter; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "A0", label: "A0" },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
];

function matchesCefrFilter(band: string, filter: CefrFilter): boolean {
  if (filter === "ALL") return true;
  return band.trim().toUpperCase().startsWith(filter);
}

function CollapsibleGrammarCard({
  note,
  onClose,
}: {
  note: GrammarNoteDTO;
  onClose: () => void;
}) {
  return (
    <div
      className="animate-fade-up mb-4 rounded-[16px] border p-4 sm:p-5"
      style={{
        borderColor: "color-mix(in srgb, var(--note, #d4a359) 38%, transparent)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--note, #d4a359) 10%, transparent) 0%, rgba(12, 10, 8, 0.72) 100%)",
      }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p
            className="m-0 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: "var(--note, #d4a359)" }}
          >
            Grammar Card
          </p>
          <h3 className="m-0 mt-0.5 text-[1.08rem] font-semibold text-[var(--text)]">
            {note.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid min-h-[40px] min-w-[40px] place-items-center rounded-full border border-white/10 bg-black/35 text-[var(--muted)] transition-colors hover:text-[var(--text)]"
          aria-label="Collapse grammar card"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="m-0 text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
        <BidiText text={note.summary} />
      </p>

      {note.englishHook && (
        <p
          className="m-0 mt-2 rounded-[10px] border px-3 py-2 text-[0.76rem] leading-relaxed"
          style={{
            borderColor: "color-mix(in srgb, var(--note, #d4a359) 24%, transparent)",
            background: "rgba(0, 0, 0, 0.3)",
            color: "var(--text-soft)",
          }}
        >
          <span
            className="mr-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--note, #d4a359)" }}
          >
            Think of it:
          </span>
          <BidiText text={note.englishHook} />
        </p>
      )}

      <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {note.rules.map((r, i) => (
          <div
            key={i}
            className="rounded-[12px] border border-white/[0.08] bg-black/40 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[0.78rem]">
              <span className="font-semibold text-[var(--text)]">{r.label}</span>
              <code
                className="font-mono text-[11px]"
                style={{ color: "var(--note, #d4a359)" }}
              >
                {r.pattern}
              </code>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="arabic-inline text-[1.22rem] font-semibold text-[var(--text)]" lang="ar">
                {r.exampleAr}
              </span>
              <span className="font-mono text-[11px] text-[var(--muted)]">{r.exampleTr}</span>
            </div>
            <div className="mt-0.5 text-[0.74rem] text-[var(--text-soft)]/85">{r.exampleEn}</div>
            {r.note && (
              <div className="mt-1 text-[0.71rem] text-[var(--muted)]">
                <BidiText text={r.note} />
              </div>
            )}
          </div>
        ))}
      </div>

      {note.pitfalls.length > 0 && (
        <div className="mt-3 rounded-[10px] border border-[var(--error-line)] bg-[var(--error-soft)] p-3 text-[0.76rem]">
          <strong className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--error-strong)]">
            Watch out
          </strong>
          <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--text-soft)]">
            {note.pitfalls.map((pit, i) => (
              <li key={i}>
                <BidiText text={pit} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PathView({
  curriculum,
  expandedUnitId,
  startingMode,
  targetCefr,
  onToggleUnit,
  onStartSession,
  onStartAiAdaptiveLesson,
  onStartBossCall,
}: {
  curriculum: CurriculumPayload;
  expandedUnitId: string | null;
  startingMode: string | null;
  targetCefr: "A1" | "A2";
  onToggleUnit: (unitId: string | null) => void;
  onStartSession: (params: StartSessionParams) => void;
  onStartAiAdaptiveLesson: () => void;
  onStartBossCall: (unitId: string) => void;
}) {
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>("ALL");
  const [openGrammarUnitIds, setOpenGrammarUnitIds] = useState<Record<string, boolean>>({});

  const summary = curriculum.summary;

  const bandCounts = useMemo(() => {
    const counts: Record<CefrFilter, number> = { ALL: curriculum.units.length, A0: 0, A1: 0, A2: 0 };
    for (const u of curriculum.units) {
      if (matchesCefrFilter(u.cefrBand, "A0")) counts.A0 += 1;
      else if (matchesCefrFilter(u.cefrBand, "A1")) counts.A1 += 1;
      else if (matchesCefrFilter(u.cefrBand, "A2")) counts.A2 += 1;
    }
    return counts;
  }, [curriculum.units]);

  const filteredUnits = useMemo(
    () => curriculum.units.filter((u) => matchesCefrFilter(u.cefrBand, cefrFilter)),
    [curriculum.units, cefrFilter]
  );

  const toggleGrammar = (unitId: string) => {
    setOpenGrammarUnitIds((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  return (
    <div className="animate-fade-up flex flex-col gap-4">
      {/* Compact Progress Strip */}
      <div className="stats-pill-bar grid grid-cols-2 items-center gap-3 px-4 py-3 sm:grid-cols-5 sm:px-5">
        <div className="flex flex-col">
          <span
            className="font-mono text-[1.2rem] font-medium leading-tight tabular-nums"
            style={{
              color: summary.a1ReadinessPct === 100 ? "var(--correct)" : "var(--accent)",
            }}
          >
            {summary.a1ReadinessPct}%
          </span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            {targetCefr} readiness
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-mono text-[1.2rem] font-medium leading-tight tabular-nums text-[var(--text)]">
            {summary.dueCount}
          </span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            FSRS due
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-mono text-[1.2rem] font-medium leading-tight tabular-nums text-[var(--text)]">
            {summary.masteredCount}/{summary.tier1Lexemes}
          </span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            Core mastered
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-mono text-[1.2rem] font-medium leading-tight tabular-nums text-[var(--text)]">
            {summary.completedStages}/{summary.totalStages}
          </span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            Stages done
          </span>
        </div>
        <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
          <div className="flex justify-between font-mono text-[10px] text-[var(--muted)]">
            <span>{summary.totalLexemes.toLocaleString()} words</span>
            <span>{summary.passageCount ?? 0} stories</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${summary.a1ReadinessPct}%`,
                background:
                  summary.a1ReadinessPct === 100
                    ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                    : undefined,
              }}
            />
          </div>
        </div>
      </div>

      {/* CEFR Band Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1.5 overflow-x-auto pb-0.5"
          role="group"
          aria-label="Filter units by CEFR band"
        >
          {CEFR_FILTERS.map(({ id, label }) => {
            const active = cefrFilter === id;
            const count = bandCounts[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCefrFilter(id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.78rem] font-medium transition-colors ${
                  active
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                }`}
              >
                <span>{label}</span>
                <span className="font-mono text-[10px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden font-mono text-[11px] text-[var(--muted)] sm:inline">
          {filteredUnits.length} {filteredUnits.length === 1 ? "unit" : "units"} shown
        </span>
      </div>

      {/* Active unrecovered error banner */}
      {curriculum.activeErrors && curriculum.activeErrors.length > 0 && (
        <div className="nateq-card flex flex-wrap items-center justify-between gap-3 border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.78rem]">
          <div className="flex flex-wrap items-center gap-2">
            <Flame className="h-4 w-4 shrink-0 text-[var(--error-strong)]" />
            <span className="font-medium text-[var(--text)]">Active rule gaps:</span>
            {curriculum.activeErrors.slice(0, 3).map((e) => (
              <span
                key={e.errorTag}
                className="rounded-full border border-[var(--error-line)] bg-black/40 px-2 py-0.5 font-mono text-[10px] text-[var(--error-strong)]"
              >
                {e.errorTag} · {e.totalMisses}x ({e.recoveryStreak}/3)
              </span>
            ))}
          </div>
          <button
            type="button"
            disabled={Boolean(startingMode)}
            onClick={onStartAiAdaptiveLesson}
            className="button button--accent min-h-[40px] text-[0.76rem]"
          >
            {startingMode === "ai_custom" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Repair with AI
          </button>
        </div>
      )}

      {/* Unit Tree */}
      {curriculum.units.length === 0 ? (
        <div className="nateq-stage p-8 text-center">
          <p className="m-0 text-[var(--text-soft)]">
            Curriculum tables are ready — run{" "}
            <code className="font-mono text-[var(--accent-strong)]">npm run curriculum:seed</code>{" "}
            to populate Shami &amp; Algerian Darja.
          </p>
        </div>
      ) : filteredUnits.length === 0 ? (
        <div className="nateq-stage p-8 text-center">
          <p className="m-0 text-[0.86rem] text-[var(--muted)]">
            No {cefrFilter} units in this dialect yet.
          </p>
          <button
            type="button"
            onClick={() => setCefrFilter("ALL")}
            className="button button--ghost mt-3 min-h-[44px]"
          >
            Show all units
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredUnits.map((unit) => {
            const open = expandedUnitId === unit.id;
            const locked = !unit.unlocked;
            const unitComplete = unit.progressPct === 100;
            const grammarOpen = Boolean(openGrammarUnitIds[unit.id]);

            return (
              <section
                key={unit.id}
                className={`nateq-stage overflow-hidden p-0 ${locked ? "opacity-75" : ""}`}
                style={
                  unitComplete
                    ? {
                        borderColor: "color-mix(in srgb, var(--correct) 32%, transparent)",
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => onToggleUnit(open ? null : unit.id)}
                  className="flex min-h-[72px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.02] sm:px-5 sm:py-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border font-mono text-[0.85rem] font-semibold"
                      style={
                        unitComplete
                          ? {
                              borderColor: "color-mix(in srgb, var(--correct) 40%, transparent)",
                              background: "var(--correct-soft)",
                              color: "var(--correct)",
                            }
                          : locked
                            ? {
                                borderColor: "var(--border)",
                                background: "rgba(0,0,0,0.45)",
                                color: "var(--muted)",
                              }
                            : {
                                borderColor: "var(--accent-line)",
                                background: "var(--accent-soft)",
                                color: "var(--accent-strong)",
                              }
                      }
                    >
                      {unitComplete ? (
                        <CheckCircle2 className="h-4.5 w-4.5" />
                      ) : (
                        String(unit.unitNumber).padStart(2, "0")
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--muted)]">
                          {unit.cefrBand}
                        </span>
                        {locked && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                            <Lock className="h-2.5 w-2.5" /> Locked
                          </span>
                        )}
                        {unitComplete && (
                          <span
                            className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium"
                            style={{
                              background: "var(--correct-soft)",
                              color: "var(--correct)",
                            }}
                          >
                            Mastered
                          </span>
                        )}
                      </div>
                      <h2 className="m-0 mt-1 text-[1.04rem] font-semibold leading-snug tracking-tight text-[var(--text)] sm:text-[1.1rem]">
                        <BidiText text={unit.title} />
                      </h2>
                      <p className="m-0 mt-0.5 text-[0.76rem] text-[var(--muted)]">
                        <BidiText text={unit.subtitle} />
                      </p>
                      <div className="mt-2 flex items-center gap-2 sm:hidden">
                        <div className="progress-track flex-1">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${unit.progressPct}%`,
                              background: unitComplete
                                ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                                : undefined,
                            }}
                          />
                        </div>
                        <span
                          className="font-mono text-[10.5px] tabular-nums"
                          style={{ color: unitComplete ? "var(--correct)" : "var(--text-soft)" }}
                        >
                          {unit.progressPct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden w-24 flex-col gap-1 sm:flex">
                      <span
                        className="text-right font-mono text-[11px] tabular-nums"
                        style={{ color: unitComplete ? "var(--correct)" : "var(--text-soft)" }}
                      >
                        {unit.progressPct}%
                      </span>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${unit.progressPct}%`,
                            background: unitComplete
                              ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                              : undefined,
                          }}
                        />
                      </div>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4.5 w-4.5 text-[var(--muted)]" />
                    ) : (
                      <ChevronDown className="h-4.5 w-4.5 text-[var(--muted)]" />
                    )}
                  </div>
                </button>

                {open && (
                  <div className="animate-fade-up border-t border-[var(--border)] px-4 py-4 sm:px-5">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="m-0 max-w-[38rem] text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                        <BidiText text={unit.goalSummary} />
                      </p>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                        {unit.grammarNote && (
                          <button
                            type="button"
                            onClick={() => toggleGrammar(unit.id)}
                            aria-expanded={grammarOpen}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-3 text-[0.76rem] font-medium transition-colors sm:px-3.5 sm:text-[0.78rem]"
                            style={{
                              borderColor:
                                "color-mix(in srgb, var(--note, #d4a359) 38%, transparent)",
                              background: grammarOpen
                                ? "color-mix(in srgb, var(--note, #d4a359) 18%, transparent)"
                                : "color-mix(in srgb, var(--note, #d4a359) 9%, transparent)",
                              color: "var(--note, #d4a359)",
                            }}
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Grammar Card
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onStartBossCall(unit.id)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-3 text-[0.76rem] font-medium transition-colors sm:px-3.5 sm:text-[0.78rem]"
                          style={{
                            borderColor:
                              "color-mix(in srgb, var(--voice, #2dd4bf) 38%, transparent)",
                            background:
                              "color-mix(in srgb, var(--voice, #2dd4bf) 10%, transparent)",
                            color: "var(--voice, #2dd4bf)",
                          }}
                        >
                          <Mic className="h-3.5 w-3.5" />
                          Boss Call
                        </button>

                        {unit.progressPct < 100 && (
                          <button
                            type="button"
                            disabled={Boolean(startingMode)}
                            onClick={() =>
                              onStartSession({ mode: "placement", unitId: unit.id, count: 14 })
                            }
                            className="button button--ghost col-span-2 min-h-[44px] px-3.5 text-[0.78rem] sm:col-span-1"
                          >
                            {startingMode === unit.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Target className="h-3.5 w-3.5" />
                            )}
                            {locked ? "Unlock test" : "Test out"}
                          </button>
                        )}
                      </div>
                    </div>

                    {grammarOpen && unit.grammarNote && (
                      <CollapsibleGrammarCard
                        note={unit.grammarNote}
                        onClose={() => toggleGrammar(unit.id)}
                      />
                    )}

                    <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                      {unit.skills.map((skill) => {
                        const nextStage = Math.min(skill.stageCount, skill.stageCompleted + 1);
                        const done = skill.stageCompleted >= skill.stageCount;
                        const isLoading = startingMode === skill.id;
                        const hasMoreWaves =
                          nextStage === 1 &&
                          (skill.tier1Count ?? 0) > 0 &&
                          (skill.introducedCount ?? 0) < (skill.tier1Count ?? 0);

                        return (
                          <div
                            key={skill.id}
                            className="nateq-card flex flex-col justify-between gap-3 p-4"
                            style={
                              done
                                ? {
                                    borderColor:
                                      "color-mix(in srgb, var(--correct) 34%, transparent)",
                                  }
                                : undefined
                            }
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[var(--muted)]">
                                  {skill.skillType}
                                </span>
                                <div className="flex items-center gap-0.5">
                                  {Array.from({ length: skill.stageCount }, (_, i) => {
                                    const st = i + 1;
                                    const cleared = i < skill.stageCompleted;
                                    const clickable = !locked && st <= skill.stageCompleted + 1;
                                    return (
                                      <button
                                        key={st}
                                        type="button"
                                        disabled={!clickable || Boolean(startingMode)}
                                        title={`Stage ${st}: ${STAGE_LABELS[st]?.name ?? ""}`}
                                        onClick={() =>
                                          onStartSession({
                                            mode: "lesson",
                                            skillId: skill.id,
                                            stageNumber: st,
                                            count: st === 5 ? 6 : 10,
                                          })
                                        }
                                        className={`grid min-h-[28px] min-w-[24px] place-items-center border-0 bg-transparent p-0 ${
                                          clickable ? "cursor-pointer" : "cursor-default"
                                        }`}
                                      >
                                        <span
                                          className="block h-1.5 w-4 rounded-full transition-opacity"
                                          style={{
                                            background: cleared
                                              ? "var(--correct)"
                                              : clickable
                                                ? "rgba(255,255,255,0.28)"
                                                : "rgba(255,255,255,0.1)",
                                          }}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                              <h3 className="m-0 mt-1.5 text-[0.95rem] font-semibold text-[var(--text)]">
                                {skill.title}
                              </h3>
                              <p className="m-0 mt-0.5 text-[0.76rem] leading-relaxed text-[var(--muted)]">
                                <BidiText text={skill.description} />
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10.5px] text-[var(--muted)]">
                                {hasMoreWaves && (skill.introducedCount ?? 0) > 0
                                  ? `${skill.introducedCount}/${skill.tier1Count} words`
                                  : `${STAGE_LABELS[nextStage]?.short ?? `Stage ${nextStage}`} · ${skill.stageCompleted}/${skill.stageCount}`}
                                {skill.bestAccuracy > 0 ? ` · ${Math.round(skill.bestAccuracy)}%` : ""}
                              </span>
                              {!locked && (
                                <button
                                  type="button"
                                  disabled={Boolean(startingMode)}
                                  onClick={() =>
                                    onStartSession({
                                      mode: "lesson",
                                      skillId: skill.id,
                                      stageNumber: nextStage,
                                      count: nextStage === 5 ? 6 : 10,
                                    })
                                  }
                                  className={`button min-h-[44px] px-4 text-[0.8rem] ${
                                    done ? "button--ghost" : "button--primary"
                                  }`}
                                  title={STAGE_LABELS[nextStage]?.focus}
                                >
                                  {isLoading ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <>
                                      <Play className="h-3 w-3 fill-current" />
                                      {done
                                        ? "Review"
                                        : hasMoreWaves && (skill.introducedCount ?? 0) > 0
                                          ? "Continue"
                                          : `${STAGE_LABELS[nextStage]?.short ?? `S${nextStage}`}`}
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
