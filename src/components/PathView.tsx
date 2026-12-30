"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Flame,
  Loader2,
  Lock,
  Mic,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { BidiText } from "@/components/BidiText";
import { Badge } from "@/components/ui/Badge";
import { getScriptBootcampMetaForTrack } from "@/lib/script-trainer/meta";
import { friendlyErrorTag } from "@/lib/copy";
import { getStageLabel } from "@/lib/engine/adaptive-policy";
import { getEitCheckpointForUnit, getEitCheckpointsForTrack } from "@/lib/eit/checkpoints";
import { selectPlacementCheckpoint } from "@/lib/eit/scoring";
import { getLanguageMetaForTrack, getTrackMeta } from "@/lib/languages/meta-registry";
import type { TextDirection } from "@/lib/languages/types";

const ScriptBootcampModal = dynamic(
  () => import("@/components/ScriptBootcampModal").then((m) => m.ScriptBootcampModal),
  { ssr: false }
);
import { resolveReadinessMilestone } from "@/lib/types-client";
import type {
  CurriculumPayload,
  EitCheckpointDTO,
  GrammarNoteDTO,
  LabToolId,
  ScenarioSummaryDTO,
  SkillDTO,
  StartSessionParams,
  TabId,
  UnitDTO,
} from "@/lib/types-curriculum";

export { BidiText, resolveReadinessMilestone };
export type {
  CurriculumPayload,
  GrammarNoteDTO,
  LabToolId,
  ScenarioSummaryDTO,
  SkillDTO,
  StartSessionParams,
  TabId,
  UnitDTO,
};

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
  packDir = "rtl",
  htmlLang = "ar",
}: {
  note: GrammarNoteDTO;
  onClose: () => void;
  packDir?: TextDirection;
  htmlLang?: string;
}) {
  return (
    <div
      className="rounded-[14px] p-4 sm:p-5"
      style={{
        background: "linear-gradient(180deg, var(--note-soft) 0%, rgba(245, 241, 234, 0.02) 100%)",
        border: "1px solid var(--note-line)",
      }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p
            className="m-0 text-[11px] font-medium uppercase tracking-[0.1em]"
            style={{ color: "var(--note)" }}
          >
            Grammar note
          </p>
          <h3 className="font-display-serif m-0 mt-0.5 text-[1.18rem] font-medium text-[var(--text)]">
            {note.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid min-h-[40px] min-w-[40px] place-items-center rounded-full bg-white/[0.04] text-[var(--muted)] transition-colors hover:bg-white/[0.08] hover:text-[var(--text)]"
          aria-label="Close grammar note"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="m-0 text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
        <BidiText text={note.summary} dir={packDir} />
      </p>

      {note.englishHook && (
        <p
          className="m-0 mt-3 rounded-[10px] px-3.5 py-2.5 text-[0.8rem] leading-relaxed text-[var(--text-soft)]"
          style={{ background: "rgba(0, 0, 0, 0.24)" }}
        >
          <span
            className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{ color: "var(--note)" }}
          >
            Think of it:
          </span>
          <BidiText text={note.englishHook} dir={packDir} />
        </p>
      )}

      <div className="mt-4 divide-y divide-[var(--border)] border-t border-[var(--border)]">
        {note.rules.map((r, i) => (
          <div key={i} className="flex flex-col gap-1 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[0.82rem]">
              <span className="font-semibold text-[var(--text)]">{r.label}</span>
              <code className="font-sans text-[11.5px] font-medium" style={{ color: "var(--note)" }}>
                {r.pattern}
              </code>
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-3">
              <span
                className={`${packDir === "rtl" ? "arabic-inline text-[1.24rem]" : "text-[1.04rem]"} font-semibold text-[var(--text)]`}
                lang={htmlLang}
                dir={packDir}
              >
                <bdi dir={packDir}>{r.exampleAr}</bdi>
              </span>
              {r.exampleTr && r.exampleTr !== r.exampleAr && (
                <span className="text-[12px] text-[var(--muted)]">{r.exampleTr}</span>
              )}
            </div>
            <div className="text-[0.8rem] text-[var(--text-soft)]">{r.exampleEn}</div>
            {r.note && (
              <div className="text-[12px] text-[var(--muted)]">
                <BidiText text={r.note} dir={packDir} />
              </div>
            )}
          </div>
        ))}
      </div>

      {note.pitfalls.length > 0 && (
        <div
          className="mt-3 rounded-[10px] px-3.5 py-3 text-[0.8rem]"
          style={{ background: "var(--error-soft)" }}
        >
          <strong className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--error-strong)]">
            Watch out
          </strong>
          <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--text-soft)]">
            {note.pitfalls.map((pit, i) => (
              <li key={i}>
                <BidiText text={pit} dir={packDir} />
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
  onOpenEitCheckpoint,
}: {
  curriculum: CurriculumPayload;
  expandedUnitId: string | null;
  startingMode: string | null;
  targetCefr: "A1" | "A2";
  onToggleUnit: (unitId: string | null) => void;
  onStartSession: (params: StartSessionParams) => void;
  onStartAiAdaptiveLesson: () => void;
  onStartBossCall: (unitId: string) => void;
  onOpenEitCheckpoint?: (
    checkpoint: EitCheckpointDTO,
    options?: { isPlacementShortcut?: boolean }
  ) => void;
}) {
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>("ALL");
  const [openGrammarUnitIds, setOpenGrammarUnitIds] = useState<Record<string, boolean>>({});
  const [scriptBootcampOpen, setScriptBootcampOpen] = useState(false);
  const [hasOpenedScriptBootcamp, setHasOpenedScriptBootcamp] = useState(false);

  const activePack = getLanguageMetaForTrack(curriculum.dialectId);
  const activeMeta = getTrackMeta(curriculum.dialectId);
  const scriptBootcamp = getScriptBootcampMetaForTrack(curriculum.dialectId, activePack.script);
  const trackEitCheckpoints = useMemo(
    () => getEitCheckpointsForTrack(curriculum.dialectId),
    [curriculum.dialectId]
  );
  const placementEitCheckpoint = useMemo(() => {
    const completedUnitNumbers = curriculum.units
      .filter((u) => u.progressPct >= 70)
      .map((u) => u.unitNumber);
    return selectPlacementCheckpoint(trackEitCheckpoints, completedUnitNumbers);
  }, [curriculum.units, trackEitCheckpoints]);
  const summary = curriculum.summary;
  const milestone = resolveReadinessMilestone(targetCefr, summary);
  const readinessPct = milestone.pct;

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
    <div className="animate-fade-up flex flex-col gap-5 sm:gap-6">
      {/* Sleek Open Progress Header (no box soup) */}
      <header className="flex flex-col gap-3 px-0.5 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-display-serif m-0 text-[1.6rem] font-medium leading-tight text-[var(--text)] sm:text-[1.95rem]">
              {milestone.level} Readiness
            </h1>
            <span
              className="font-display-serif text-[1.6rem] font-medium tabular-nums leading-tight sm:text-[1.95rem]"
              style={{
                color: readinessPct === 100 ? "var(--correct)" : "var(--accent-strong)",
              }}
            >
              {readinessPct}%
            </span>
          </div>

          <p className="m-0 text-[12.5px] tabular-nums text-[var(--muted)]">
            {milestone.masteredCount} of {milestone.coreWordTotal} core {milestone.level} words · {summary.dueCount} ready to review
          </p>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${readinessPct}%`,
              background:
                readinessPct === 100
                  ? "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)"
                  : undefined,
            }}
          />
        </div>
      </header>

      {/* Quiet CEFR Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 overflow-x-auto"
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
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? "bg-white/[0.08] text-[var(--text)]"
                    : "bg-transparent text-[var(--muted)] hover:bg-white/[0.03] hover:text-[var(--text-soft)]"
                }`}
              >
                <span>{label}</span>
                <span className="text-[11px] tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {placementEitCheckpoint && onOpenEitCheckpoint && (
            <button
              type="button"
              onClick={() =>
                onOpenEitCheckpoint(placementEitCheckpoint, { isPlacementShortcut: true })
              }
              className="group -my-1 inline-flex min-h-[44px] items-center bg-transparent p-0 focus-visible:outline-none"
            >
              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.025] px-3 text-[12px] font-medium text-[var(--text-soft)] transition-colors group-hover:bg-white/[0.06] group-hover:text-[var(--text)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]">
                <Mic className="h-3.5 w-3.5 text-[var(--accent-strong)]" />
                <span>Placement check</span>
                <Badge
                  tone="neutral"
                  size="xs"
                  className="border-transparent bg-black/25 px-1.5 text-[var(--muted)]"
                >
                  Optional
                </Badge>
              </span>
            </button>
          )}
          {scriptBootcamp && (
            <button
              type="button"
              onClick={() => {
                setHasOpenedScriptBootcamp(true);
                setScriptBootcampOpen(true);
              }}
              className="group -my-1 inline-flex min-h-[44px] items-center bg-transparent p-0 focus-visible:outline-none"
            >
              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[rgba(var(--accent-rgb),0.28)] bg-[rgba(var(--accent-rgb),0.08)] px-3 text-[12px] font-medium text-[var(--accent-strong)] transition-colors group-hover:bg-[rgba(var(--accent-rgb),0.14)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{scriptBootcamp.title}</span>
                <Badge
                  tone="neutral"
                  size="xs"
                  className="border-transparent bg-black/25 px-1.5 text-[var(--text-soft)]"
                >
                  Optional
                </Badge>
              </span>
            </button>
          )}
          <span className="hidden text-[12px] tabular-nums text-[var(--muted)] sm:inline">
            {filteredUnits.length} {filteredUnits.length === 1 ? "unit" : "units"}
          </span>
        </div>
      </div>

      {/* Active Gap Banner with Humanized Error Tags */}
      {curriculum.activeErrors && curriculum.activeErrors.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] px-4 py-3 text-[12.5px]"
          style={{ background: "var(--error-soft)" }}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Flame className="h-4 w-4 shrink-0 text-[var(--error-strong)]" />
            <span className="font-semibold text-[var(--text)]">Focus gaps:</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--text-soft)]">
              {curriculum.activeErrors.slice(0, 3).map((e) => (
                <span key={e.errorTag} dir="ltr" className="inline-flex items-center gap-1 whitespace-nowrap">
                  <BidiText text={friendlyErrorTag(e.errorTag, curriculum.dialectId)} dir={activePack.dir} />
                  <span className="tabular-nums text-[var(--muted)]">
                    ({e.totalMisses}× · {e.recoveryStreak}/3)
                  </span>
                </span>
              ))}
            </span>
          </div>
          <button
            type="button"
            disabled={Boolean(startingMode)}
            onClick={onStartAiAdaptiveLesson}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors hover:bg-white/[0.06]"
            style={{ color: "var(--error-strong)" }}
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

      {/* Vertical Timeline Spine (NO outer bordered cards around units) */}
      {curriculum.units.length === 0 ? (
        <div className="py-12 text-center">
          <p className="m-0 text-[0.9rem] text-[var(--text-soft)]">
            Curriculum tables are ready — run{" "}
            <code className="font-sans font-medium text-[var(--accent-strong)]">npm run curriculum:seed</code>{" "}
            to populate {activeMeta.name}.
          </p>
        </div>
      ) : filteredUnits.length === 0 ? (
        <div className="py-12 text-center">
          <p className="m-0 text-[0.9rem] text-[var(--muted)]">
            No {cefrFilter} units in {activeMeta.name} yet.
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
        <div className="flex flex-col">
          {filteredUnits.map((unit, idx) => {
            const open = expandedUnitId === unit.id;
            const locked = !unit.unlocked;
            const unitComplete = unit.progressPct === 100;
            const prevComplete = idx > 0 && filteredUnits[idx - 1]?.progressPct === 100;
            const isLast = idx === filteredUnits.length - 1;
            const grammarOpen = Boolean(openGrammarUnitIds[unit.id]);
            const eitCheckpoint = getEitCheckpointForUnit(curriculum.dialectId, unit.id);

            return (
              <section
                key={unit.id}
                className={`relative flex gap-3.5 sm:gap-5 ${locked ? "opacity-75" : ""}`}
              >
                {/* Left Vertical Timeline Rail */}
                <div className="relative flex w-6 shrink-0 flex-col items-center sm:w-7" aria-hidden="true">
                  <span
                    className="h-[26px] w-[1.5px] shrink-0"
                    style={{
                      background:
                        idx === 0
                          ? "transparent"
                          : prevComplete
                            ? "color-mix(in srgb, var(--correct) 55%, transparent)"
                            : "var(--border-strong)",
                    }}
                  />
                  <span
                    className="relative z-[1] grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors"
                    style={
                      unitComplete
                        ? {
                            background: "var(--correct)",
                            color: "var(--ink-on-accent)",
                          }
                        : locked
                          ? {
                              border: "1.5px solid var(--border-strong)",
                              background: "var(--bg)",
                            }
                          : {
                              border: "2px solid var(--accent)",
                              background: "var(--bg)",
                            }
                    }
                  >
                    {unitComplete ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    ) : !locked ? (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: "var(--accent)" }}
                      />
                    ) : null}
                  </span>
                  {!isLast && (
                    <span
                      className="w-[1.5px] flex-1"
                      style={{
                        background: unitComplete
                          ? "color-mix(in srgb, var(--correct) 55%, transparent)"
                          : "var(--border-strong)",
                      }}
                    />
                  )}
                </div>

                {/* Right Open Unit Content + Hairline Divider */}
                <div
                  className={`min-w-0 flex-1 ${!isLast ? "border-b border-[var(--border)]" : ""}`}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => onToggleUnit(open ? null : unit.id)}
                    className="flex min-h-[76px] w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-white/[0.015] sm:pr-1"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[var(--muted)]">
                        <span className="font-medium tabular-nums">
                          Unit {String(unit.unitNumber).padStart(2, "0")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{unit.cefrBand}</span>
                        {locked && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Lock className="h-3 w-3" /> Locked
                            </span>
                          </>
                        )}
                        {unitComplete && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: "var(--correct)" }} className="font-medium">
                              Done
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="font-display-serif m-0 mt-1 text-[1.18rem] font-medium leading-snug text-[var(--text)] sm:text-[1.32rem]">
                        <BidiText text={unit.title} dir={activePack.dir} />
                      </h2>
                      <p className="m-0 mt-0.5 text-[12.5px] leading-snug text-[var(--muted)]">
                        <BidiText text={unit.subtitle} dir={activePack.dir} />
                      </p>

                      <div className="mt-2.5 flex items-center gap-2.5 sm:hidden">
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
                          className="text-[11px] font-medium tabular-nums"
                          style={{ color: unitComplete ? "var(--correct)" : "var(--text-soft)" }}
                        >
                          {unit.progressPct}%
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3.5">
                      <div className="hidden w-20 flex-col gap-1.5 sm:flex">
                        <span
                          className="text-right text-[11.5px] font-medium tabular-nums"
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
                      <ChevronDown
                        className={`h-4 w-4 text-[var(--muted)] transition-transform duration-200 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {/* Smooth CSS Grid Accordion */}
                  <div className={`accordion-grid${open ? " is-open" : ""}`} aria-hidden={!open}>
                    <div>
                      <div className="flex flex-col gap-4 pb-5 pt-1">
                        {/* Goal & Unit Actions */}
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="m-0 max-w-[36rem] text-[0.84rem] leading-relaxed text-[var(--text-soft)]">
                            <BidiText text={unit.goalSummary} dir={activePack.dir} />
                          </p>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onStartBossCall(unit.id)}
                              className="group -my-[3px] inline-flex min-h-[44px] items-center justify-center bg-transparent p-0 focus-visible:outline-none"
                            >
                              <span
                                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-opacity group-hover:opacity-90 group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]"
                                style={{
                                  border: "1px solid var(--voice-line)",
                                  background: "var(--voice-soft)",
                                  color: "var(--voice)",
                                }}
                              >
                                <Mic className="h-3.5 w-3.5" />
                                Boss Call
                              </span>
                            </button>

                            {unit.grammarNote && (
                              <button
                                type="button"
                                onClick={() => toggleGrammar(unit.id)}
                                aria-expanded={grammarOpen}
                                className="group -my-[3px] inline-flex min-h-[44px] items-center justify-center bg-transparent p-0 focus-visible:outline-none"
                              >
                                <span
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.02] px-3.5 text-[12.5px] font-medium transition-colors group-hover:bg-white/[0.05] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]"
                                  style={{ color: "var(--note)" }}
                                >
                                  <BookOpen className="h-3.5 w-3.5" />
                                  Grammar
                                </span>
                              </button>
                            )}

                            {eitCheckpoint && onOpenEitCheckpoint && (
                              <button
                                type="button"
                                onClick={() => onOpenEitCheckpoint(eitCheckpoint)}
                                className="group -my-[3px] inline-flex min-h-[44px] items-center justify-center bg-transparent p-0 focus-visible:outline-none"
                              >
                                <span
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 text-[12.5px] font-medium transition-colors group-hover:opacity-90 group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]"
                                  style={{ color: "var(--accent-strong)" }}
                                >
                                  <Mic className="h-3.5 w-3.5" />
                                  Optional EIT check
                                </span>
                              </button>
                            )}

                            {unit.progressPct < 100 && (
                              <button
                                type="button"
                                disabled={Boolean(startingMode)}
                                onClick={() =>
                                  onStartSession({ mode: "placement", unitId: unit.id, count: 14 })
                                }
                                className="group -my-[3px] inline-flex min-h-[44px] items-center justify-center bg-transparent p-0 focus-visible:outline-none disabled:opacity-50"
                              >
                                <span className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-white/[0.02] px-3.5 text-[12.5px] font-medium text-[var(--muted)] transition-colors group-hover:bg-white/[0.05] group-hover:text-[var(--text)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]">
                                  {startingMode === unit.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Target className="h-3.5 w-3.5" />
                                  )}
                                  {locked ? "Unlock test" : "Test out"}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Collapsible Grammar Note */}
                        {unit.grammarNote && (
                          <div
                            className={`accordion-grid${grammarOpen ? " is-open" : ""}`}
                            aria-hidden={!grammarOpen}
                          >
                            <div>
                              <CollapsibleGrammarCard
                                note={unit.grammarNote}
                                packDir={activePack.dir}
                                htmlLang={activeMeta.tts.htmlLang}
                                onClose={() => toggleGrammar(unit.id)}
                              />
                            </div>
                          </div>
                        )}

                        {/* Borderless Tonal Skill Rows */}
                        <div className="flex flex-col gap-1.5">
                          {unit.skills.map((skill) => {
                            const nextStage = Math.min(skill.stageCount, skill.stageCompleted + 1);
                            const done = skill.stageCompleted >= skill.stageCount;
                            const isWeakDone = done && skill.bestAccuracy > 0 && skill.bestAccuracy < 80;
                            const isStrongDone = done && !isWeakDone;
                            const isLoading = startingMode === skill.id;
                            const hasMoreWaves =
                              nextStage === 1 &&
                              (skill.tier1Count ?? 0) > 0 &&
                              (skill.introducedCount ?? 0) < (skill.tier1Count ?? 0);

                            const stageInfo = getStageLabel(nextStage, activePack.features);
                            const metaText = done
                              ? skill.bestAccuracy > 0
                                ? `${isWeakDone ? "Review recommended" : "Completed"} · ${Math.round(skill.bestAccuracy)}%${skill.crownLevel > 0 ? ` · Crown ${skill.crownLevel}` : ""}`
                                : skill.crownLevel > 0
                                  ? `Completed · Crown ${skill.crownLevel}`
                                  : "Completed"
                              : hasMoreWaves && (skill.introducedCount ?? 0) > 0
                                ? `${stageInfo.short} · ${skill.introducedCount}/${skill.tier1Count} words`
                                : `${stageInfo.short} · ${skill.stageCompleted}/${skill.stageCount}${skill.bestAccuracy > 0 ? ` · ${Math.round(skill.bestAccuracy)}%` : ""}${skill.crownLevel > 0 ? ` · Crown ${skill.crownLevel}` : ""}`;

                            return (
                              <div
                                key={skill.id}
                                className="flex min-h-[52px] items-center justify-between gap-2 rounded-[12px] bg-white/[0.025] pr-1.5 transition-colors hover:bg-white/[0.045]"
                                style={
                                  isStrongDone
                                    ? {
                                        background:
                                          "color-mix(in srgb, var(--correct) 6%, rgba(245, 241, 234, 0.015))",
                                      }
                                    : isWeakDone
                                      ? {
                                          background:
                                            "color-mix(in srgb, var(--warn) 7%, rgba(245, 241, 234, 0.015))",
                                        }
                                      : undefined
                                }
                              >
                                <button
                                  type="button"
                                  disabled={locked || Boolean(startingMode)}
                                  onClick={() =>
                                    onStartSession({
                                      mode: "lesson",
                                      skillId: skill.id,
                                      stageNumber: nextStage,
                                      count: nextStage === 5 ? 6 : 10,
                                    })
                                  }
                                  className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 bg-transparent px-3.5 py-2.5 text-left disabled:cursor-default"
                                >
                                  {isLoading && (
                                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--accent-strong)]" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[0.91rem] font-medium leading-snug text-[var(--text)]">
                                      {skill.title}
                                    </div>
                                    <div className="mt-0.5 text-[11.5px] leading-snug text-[var(--muted)]">
                                      {metaText}
                                    </div>
                                  </div>
                                </button>

                                <div
                                  className="flex shrink-0 items-center"
                                  role="group"
                                  aria-label={`${skill.title} stages`}
                                >
                                  {Array.from({ length: skill.stageCount }, (_, i) => {
                                    const st = i + 1;
                                    const cleared = i < skill.stageCompleted;
                                    const isNext = !locked && st === skill.stageCompleted + 1;
                                    const isUntouchedFirst =
                                      st === 1 &&
                                      skill.stageCompleted === 0 &&
                                      (skill.introducedCount ?? 0) === 0;
                                    const clickable = !locked && st <= skill.stageCompleted + 1;
                                    const stLabel = getStageLabel(st, activePack.features);
                                    return (
                                      <button
                                        key={st}
                                        type="button"
                                        disabled={!clickable || Boolean(startingMode)}
                                        title={`Stage ${st}: ${stLabel.name}`}
                                        aria-label={`${skill.title}, Stage ${st}: ${stLabel.name}`}
                                        onClick={() =>
                                          onStartSession({
                                            mode: "lesson",
                                            skillId: skill.id,
                                            stageNumber: st,
                                            count: st === 5 ? 6 : 10,
                                          })
                                        }
                                        className={`-mx-[12px] grid min-h-[44px] min-w-[44px] place-items-center border-0 bg-transparent p-0 sm:-mx-[9px] ${
                                          isNext
                                            ? "relative z-[2] cursor-pointer"
                                            : clickable
                                              ? "relative z-[1] cursor-pointer"
                                              : "cursor-default"
                                        }`}
                                      >
                                        <span
                                          className="block h-2 w-2 rounded-full transition-colors"
                                          style={
                                            cleared
                                              ? {
                                                  background: isWeakDone
                                                    ? "var(--warn)"
                                                    : "var(--correct)",
                                                }
                                              : isNext && isUntouchedFirst
                                                ? {
                                                    border: "1.5px solid var(--accent)",
                                                    background: "transparent",
                                                  }
                                                : isNext
                                                  ? { background: "var(--accent)" }
                                                  : { background: "rgba(245, 241, 234, 0.16)" }
                                          }
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {scriptBootcamp && hasOpenedScriptBootcamp && (
        <ScriptBootcampModal
          open={scriptBootcampOpen}
          onClose={() => setScriptBootcampOpen(false)}
          scriptKey={scriptBootcamp.key}
          dialectId={curriculum.dialectId}
        />
      )}
    </div>
  );
}
