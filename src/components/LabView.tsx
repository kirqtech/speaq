"use client";

import { useEffect, useState } from "react";
import {
  AudioLines,
  BookOpen,
  ChevronRight,
  EyeOff,
  Flame,
  GitCompare,
  Headphones,
  Keyboard,
  Loader2,
  MessageSquare,
  Puzzle,
  RefreshCw,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import {
  Badge,
  Eyebrow,
  GroupedList,
  ListRow,
  SectionTitle,
  SegmentedControl,
} from "@/components/ui";
import { getScriptBootcampForTrack } from "@/data/script-bootcamps";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TextDirection, TrackId } from "@/lib/languages/types";
import { LibraryView } from "./LibraryView";
import { ScriptBootcampModal } from "./ScriptBootcampModal";
import {
  BidiText,
  type CurriculumPayload,
  type LabToolId,
  type StartSessionParams,
} from "./PathView";

type LabSection = "typing" | "scenarios" | "library";

interface LabListItem {
  key: string;
  title: string;
  desc: string;
  countLabel: string;
  icon: typeof Zap;
  iconColor: string;
  action: () => void;
}

function sectionForTool(tool: LabToolId): LabSection {
  if (tool === "scenarios") return "scenarios";
  if (tool === "passages" || tool === "verbs" || tool === "roots" || tool === "contrast") {
    return "library";
  }
  return "typing";
}

function LabSectionList({
  heading,
  items,
  startingMode,
  packDir = "rtl",
}: {
  heading: string;
  items: LabListItem[];
  startingMode: string | null;
  packDir?: TextDirection;
}) {
  return (
    <section aria-label={heading} className="flex flex-col gap-2">
      <Eyebrow className="px-1">{heading}</Eyebrow>
      <GroupedList>
        {items.map((item) => {
          const Icon = item.icon;
          const loading = startingMode === item.key;
          return (
            <ListRow
              key={item.key}
              disabled={Boolean(startingMode)}
              onClick={item.action}
              leading={
                <span
                  className="inline-flex shrink-0 items-center"
                  style={{ color: item.iconColor }}
                >
                  {loading ? (
                    <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                  ) : (
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </span>
              }
              title={item.title}
              subtitle={<BidiText text={item.desc} dir={packDir} />}
              trailing={
                <span className="shrink-0 text-[12px] tabular-nums text-[var(--muted)]">
                  {item.countLabel}
                </span>
              }
            />
          );
        })}
      </GroupedList>
    </section>
  );
}

export function LabView({
  dialectId,
  curriculum,
  initialTool,
  startingMode,
  onStartSession,
  onStartAiAdaptiveLesson,
  onStartScenario,
  onInspectWord,
}: {
  dialectId: TrackId;
  curriculum: CurriculumPayload;
  initialTool: LabToolId;
  startingMode: string | null;
  onStartSession: (params: StartSessionParams) => void;
  onStartAiAdaptiveLesson: () => void;
  onStartScenario: (scenarioId: string) => void;
  onInspectWord: (word: string) => void;
}) {
  const [section, setSection] = useState<LabSection>(() => sectionForTool(initialTool));
  const [isReadingPassage, setIsReadingPassage] = useState(false);
  const [scriptBootcampOpen, setScriptBootcampOpen] = useState(false);

  useEffect(() => {
    setSection(sectionForTool(initialTool));
  }, [initialTool]);

  useEffect(() => {
    if (section !== "library") {
      setIsReadingPassage(false);
    }
  }, [section]);

  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const scriptBootcamp = getScriptBootcampForTrack(dialectId, activePack.script);
  const unlockedUnitIds = new Set(
    curriculum.units.filter((u) => u.unlocked).map((u) => u.id)
  );
  const unitById = new Map(curriculum.units.map((u) => [u.id, u]));
  const {
    hasMorphologyLab,
    hasDialectContrast,
    hasMinimalPairs,
    hasNateqSync,
    hasVerbLab,
    hasHarakatFading,
  } = activePack.features;
  const summary = curriculum.summary;
  const activeErrorCount = summary.activeErrorTagsCount ?? curriculum.activeErrors?.length ?? 0;

  const sprintSceneCount = Math.min(4, curriculum.scenarios.length);
  const buildFluencyItems: LabListItem[] = [
    {
      key: "dialogue_sprint",
      title: "Dialogue Sprint",
      desc: "Quick spoken replies from everyday scenes.",
      countLabel:
        sprintSceneCount > 0
          ? `Up to ${sprintSceneCount} ${sprintSceneCount === 1 ? "scene" : "scenes"}`
          : "10 rounds",
      icon: MessageSquare,
      iconColor: "var(--accent-strong)",
      action: () => onStartSession({ mode: "dialogue_sprint", count: 10 }),
    },
    ...(hasMorphologyLab
      ? [
          {
            key: "morphology",
            title: "Word Builder",
            desc:
              dialectId === "shami"
                ? "Snap pronoun endings and tense prefixes onto stems."
                : "Build negation, prefixes, and everyday possessives.",
            countLabel: `${summary.morphCount ?? 0} drills`,
            icon: Puzzle,
            iconColor: "var(--note)",
            action: () => onStartSession({ mode: "morphology", count: 12 }),
          },
        ]
      : []),
    ...(hasVerbLab
      ? [
          {
            key: "verbs",
            title: "Verb Practice",
            desc:
              dialectId === "shami"
                ? "Present, past, negation, and everyday commands."
                : dialectId === "algerian"
                  ? "Maghrebi present, past, and split negation."
                  : "Everyday present, past, and negated verb forms.",
            countLabel: `${summary.verbCount} verbs`,
            icon: Swords,
            iconColor: "var(--accent)",
            action: () => onStartSession({ mode: "verbs", count: 14 }),
          },
        ]
      : []),
    ...(hasDialectContrast
      ? [
          {
            key: "contrast",
            title: "Shami ↔ Darja Traps",
            desc: "Keep false friends cleanly separated.",
            countLabel: `${summary.contrastCount} pairs`,
            icon: GitCompare,
            iconColor: "var(--text-soft)",
            action: () => onStartSession({ mode: "contrast", count: 14 }),
          },
        ]
      : []),
  ];

  const earAndRepairItems: LabListItem[] = [
    ...(hasMinimalPairs
      ? [
          {
            key: "ear_pairs",
            title: "Ear & Pairs",
            desc: "Hear subtle letter shifts and vowel length.",
            countLabel: "12 rounds",
            icon: Headphones,
            iconColor: "var(--voice)",
            action: () => onStartSession({ mode: "ear_pairs", count: 12 }),
          },
        ]
      : []),
    {
      key: "listening",
      title: "Listening Sprint",
      desc: "Catch the meaning by ear before reading the text.",
      countLabel: "12 clips",
      icon: AudioLines,
      iconColor: "var(--voice)",
      action: () => onStartSession({ mode: "listening", count: 12 }),
    },
    {
      key: "review",
      title: "Smart Review",
      desc: "Timed recall for words ready to reinforce.",
      countLabel: `${summary.dueCount} ready`,
      icon: RefreshCw,
      iconColor: "var(--correct)",
      action: () => onStartSession({ mode: "review", count: 16 }),
    },
    {
      key: "mistakes",
      title: "Weak Spots",
      desc: "Revisit missed words and shaky patterns.",
      countLabel: activeErrorCount > 0 ? `${activeErrorCount} gaps` : "Clear",
      icon: Flame,
      iconColor: activeErrorCount > 0 ? "var(--warn)" : "var(--muted)",
      action: () => onStartSession({ mode: "mistakes", count: 12 }),
    },
    {
      key: "ai_custom",
      title: "Custom AI Lesson",
      desc: "A 6-sentence lesson shaped to your weak spots.",
      countLabel: "Tailored",
      icon: Sparkles,
      iconColor: "var(--accent-strong)",
      action: () => onStartAiAdaptiveLesson(),
    },
  ];

  const libraryInitialSubTab =
    section === "library" &&
    (initialTool === "verbs" || initialTool === "roots" || initialTool === "contrast")
      ? initialTool
      : undefined;

  return (
    <div className="animate-fade-up flex flex-col gap-5 sm:gap-6">
      {/* Lab Pill Switcher */}
      {!(section === "library" && isReadingPassage) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl<LabSection>
            ariaLabel="Practice lab tools"
            value={section}
            onChange={setSection}
            fullWidth
            className="sm:inline-flex sm:w-auto"
            items={[
              {
                id: "typing",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Practice</span>
                  </span>
                ),
              },
              {
                id: "scenarios",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Scenarios</span>
                  </span>
                ),
              },
              {
                id: "library",
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Library</span>
                  </span>
                ),
              },
            ]}
          />
        </div>
      )}

      {section === "typing" && (
        <div className="flex flex-col gap-6">
          {/* 2 Hero Spotlight Tiles (gated by pack features) */}
          {(hasNateqSync || hasHarakatFading) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {/* Speed Typing */}
            {hasNateqSync && (
            <button
              type="button"
              disabled={Boolean(startingMode)}
              onClick={() => onStartSession({ mode: "nateq_drill", count: 18 })}
              className="group relative flex min-h-[164px] flex-col justify-between gap-5 overflow-hidden rounded-[20px] border border-[var(--accent-line)] p-5 text-left transition-transform active:scale-[0.988] disabled:opacity-60 sm:p-6"
              style={{
                background:
                  "radial-gradient(ellipse 92% 85% at 10% 0%, var(--accent-soft) 0%, transparent 68%), var(--panel)",
              }}
            >
              <div>
                <span
                  className="inline-flex items-center"
                  style={{ color: "var(--accent-strong)" }}
                >
                  {startingMode === "nateq_drill" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Keyboard className="h-5 w-5" strokeWidth={1.8} />
                  )}
                </span>
                <h2 className="font-display-serif m-0 mt-3 text-[1.45rem] font-medium leading-tight text-[var(--text)] sm:text-[1.6rem]">
                  Speed Typing
                </h2>
                <p className="m-0 mt-1.5 max-w-[24rem] text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
                  {dialectId === "shami"
                    ? `Type everyday Levantine across ${summary.nateqPoolTotal || 2500}+ spoken phrases.`
                    : "Fast Arabizi typing across everyday Algiers speech."}
                </p>
              </div>
              <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
                <span className="tabular-nums">
                  {dialectId === "shami"
                    ? `${summary.nateqPoolTotal || 2500}+ phrases`
                    : "Everyday Darja"}
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--accent-strong)] transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
            )}

            {/* Unvoweled Reading */}
            {hasHarakatFading && (
            <button
              type="button"
              disabled={Boolean(startingMode)}
              onClick={() => onStartSession({ mode: "reading_plain", count: 15 })}
              className="group relative flex min-h-[164px] flex-col justify-between gap-5 overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--panel)] p-5 text-left transition-colors hover:border-[var(--border-hover)] active:scale-[0.988] disabled:opacity-60 sm:p-6"
            >
              <span
                aria-hidden="true"
                lang="ar"
                dir="rtl"
                className="arabic-inline pointer-events-none absolute top-4 right-5 select-none text-[2.2rem] font-semibold leading-none text-[var(--text)]/[0.03] sm:text-[2.6rem]"
              >
                بدون حركات
              </span>
              <div className="relative z-[1]">
                <span className="inline-flex items-center" style={{ color: "var(--note)" }}>
                  {startingMode === "reading_plain" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <EyeOff className="h-5 w-5" strokeWidth={1.8} />
                  )}
                </span>
                <h2 className="font-display-serif m-0 mt-3 text-[1.45rem] font-medium leading-tight text-[var(--text)] sm:text-[1.6rem]">
                  Unvoweled Reading
                </h2>
                <p className="m-0 mt-1.5 max-w-[24rem] text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
                  Real street script with zero vowel marks — texts, menus, and subtitles.
                </p>
              </div>
              <div className="relative z-[1] flex items-center justify-between text-[12px] text-[var(--muted)]">
                <span>Plain script</span>
                <ChevronRight className="h-4 w-4 text-[var(--faint)] transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
            )}
          </div>
          )}

          {/* Optional Script Basics card for non-Latin tracks */}
          {scriptBootcamp && (
            <button
              type="button"
              onClick={() => setScriptBootcampOpen(true)}
              className="group flex w-full items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] px-4 py-3.5 text-left transition-colors hover:border-[var(--accent-line)] hover:bg-[var(--panel-raised)] active:scale-[0.995]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                  <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.94rem] font-semibold text-[var(--text)]">
                      {scriptBootcamp.title}
                    </span>
                    <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-strong)]">
                      Optional · Script Basics
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 line-clamp-1 text-[12px] text-[var(--muted)]">
                    {scriptBootcamp.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[12px] text-[var(--muted)]">
                <span className="hidden tabular-nums sm:inline">
                  ~{scriptBootcamp.estimatedMinutes} min
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--faint)] transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          )}

          {/* Two Grouped Hairline Lists (Things-3 / iOS style) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
            <LabSectionList
              heading="Build Fluency"
              items={buildFluencyItems}
              startingMode={startingMode}
              packDir={activePack.dir}
            />
            <LabSectionList
              heading="Ear & Repair"
              items={earAndRepairItems}
              startingMode={startingMode}
              packDir={activePack.dir}
            />
          </div>
        </div>
      )}

      {section === "scenarios" && (
        <section className="flex flex-col gap-4">
          <div className="px-0.5">
            <SectionTitle size="lg">Real-life dialogues</SectionTitle>
            <p className="m-0 mt-1 text-[0.86rem] text-[var(--muted)]">
              {curriculum.scenarios.length} branching conversations — pick the most natural reply
              with instant coaching.
            </p>
          </div>

          {curriculum.scenarios.length === 0 ? (
            <p className="m-0 py-10 text-center text-[0.88rem] text-[var(--muted)]">
              No scenarios seeded for {activeMeta.name} yet.
            </p>
          ) : (
            <GroupedList>
              {curriculum.scenarios.map((sc) => {
                const isAhead =
                  Boolean(sc.unitId) &&
                  unitById.has(sc.unitId!) &&
                  !unlockedUnitIds.has(sc.unitId!);
                return (
                  <ListRow
                    key={sc.id}
                    onClick={() => onStartScenario(sc.id)}
                    meta={
                      <>
                        <span className="font-medium uppercase tracking-[0.1em] text-[var(--accent-strong)] tabular-nums">
                          {sc.turnCount} turns
                        </span>
                        {isAhead && <Badge size="xs">Ahead of your level</Badge>}
                      </>
                    }
                    title={sc.title}
                    subtitle={<BidiText text={sc.objective || sc.setting} dir={activePack.dir} />}
                  />
                );
              })}
            </GroupedList>
          )}
        </section>
      )}

      {section === "library" && (
        <LibraryView
          dialectId={dialectId}
          initialSubTab={libraryInitialSubTab}
          onInspectWord={onInspectWord}
          onReadingChange={setIsReadingPassage}
        />
      )}

      {scriptBootcamp && (
        <ScriptBootcampModal
          open={scriptBootcampOpen}
          onClose={() => setScriptBootcampOpen(false)}
          scriptKey={scriptBootcamp.key}
          dialectId={dialectId}
        />
      )}
    </div>
  );
}
