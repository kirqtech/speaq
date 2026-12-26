"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  EyeOff,
  Flame,
  GitCompare,
  Keyboard,
  Loader2,
  MessageSquare,
  Puzzle,
  RefreshCw,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type { DialectId } from "@/db/schema";
import { LibraryView } from "./LibraryView";
import {
  BidiText,
  type CurriculumPayload,
  type LabToolId,
  type StartSessionParams,
} from "./PathView";

type LabSection = "typing" | "scenarios" | "library";

function sectionForTool(tool: LabToolId): LabSection {
  if (tool === "scenarios") return "scenarios";
  if (tool === "passages" || tool === "verbs" || tool === "roots" || tool === "contrast") {
    return "library";
  }
  return "typing";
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
  dialectId: DialectId;
  curriculum: CurriculumPayload;
  initialTool: LabToolId;
  startingMode: string | null;
  onStartSession: (params: StartSessionParams) => void;
  onStartAiAdaptiveLesson: () => void;
  onStartScenario: (scenarioId: string) => void;
  onInspectWord: (word: string) => void;
}) {
  const [section, setSection] = useState<LabSection>(() => sectionForTool(initialTool));

  useEffect(() => {
    setSection(sectionForTool(initialTool));
  }, [initialTool]);

  const summary = curriculum.summary;

  const drillCards = [
    {
      key: "nateq_drill",
      title: dialectId === "shami" ? "Nateq Immersion Pool" : "Rapid Darja Typing",
      desc:
        dialectId === "shami"
          ? `Type Arabizi across all ${summary.nateqPoolTotal || 2500}+ imported Nateq entries.`
          : "Fast Nateq-style Arabizi typing across everyday Algiers speech.",
      badge: dialectId === "shami" ? `${summary.nateqPoolTotal} pool` : "typing sprint",
      icon: Keyboard,
      action: () => onStartSession({ mode: "nateq_drill", count: 18 }),
    },
    {
      key: "reading_plain",
      title: "Unvoweled Street Read",
      desc: "Zero harakat — builds real WhatsApp, menu, and subtitle reading speed.",
      badge: "plain script",
      icon: EyeOff,
      action: () => onStartSession({ mode: "reading_plain", count: 15 }),
    },
    {
      key: "ai_custom",
      title: "AI Targeted Repair",
      desc: "Synthesizes a 6-sentence lesson attacking your exact weak words and error tags.",
      badge: "ai coach",
      icon: Sparkles,
      action: () => onStartAiAdaptiveLesson(),
    },
    {
      key: "morphology",
      title: "Suffix & Root Surgery",
      desc:
        dialectId === "shami"
          ? "Snap بِدّ-/عِنْد- suffixes, مَا vs مِش negation, ب-/عَم/رَح prefixes."
          : "Snap مَا...ش circumfix, رَانِي copula, ن-...-و prefixes, and تَاع suffixes.",
      badge: `${summary.morphCount ?? 0} drills`,
      icon: Puzzle,
      action: () => onStartSession({ mode: "morphology", count: 12 }),
    },
    {
      key: "verbs",
      title: "Verb Conjugation Lab",
      desc:
        dialectId === "shami"
          ? "Present بـ, past, negated مَا, commands, and active participles."
          : "Maghrebi نـ / نـ...ـو present, past, and مَا...ش circumfix negation.",
      badge: `${summary.verbCount} verbs`,
      icon: Swords,
      action: () => onStartSession({ mode: "verbs", count: 14 }),
    },
    {
      key: "contrast",
      title: "Shami ↔ Darja Traps",
      desc: "Separate false friends cleanly so Eastern and Maghrebi never bleed together.",
      badge: `${summary.contrastCount} pairs`,
      icon: GitCompare,
      action: () => onStartSession({ mode: "contrast", count: 14 }),
    },
    {
      key: "review",
      title: "FSRS Due Queue",
      desc: "Adaptive bandit-weighted queue of your most fragile memories.",
      badge: `${summary.dueCount} due`,
      icon: RefreshCw,
      action: () => onStartSession({ mode: "review", count: 16 }),
    },
    {
      key: "mistakes",
      title: "Weak Spots Lab",
      desc: "Drills missed words plus repair bursts for unrecovered rule gaps.",
      badge: `${summary.activeErrorTagsCount ?? 0} tags`,
      icon: Flame,
      action: () => onStartSession({ mode: "mistakes", count: 12 }),
    },
  ];

  return (
    <div className="animate-fade-up flex flex-col gap-4 sm:gap-5">
      {/* Lab Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="mode-tabs" role="tablist" aria-label="Practice lab tools">
          {(
            [
              ["typing", "Typing", Zap],
              ["scenarios", "Scenarios", MessageSquare],
              ["library", "Library", BookOpen],
            ] as Array<[LabSection, string, typeof Zap]>
          ).map(([id, label, Icon]) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(id)}
                className={`mode-tab min-h-[42px] px-4 ${active ? "is-active" : ""}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {section === "typing" && (
          <button
            type="button"
            disabled={Boolean(startingMode)}
            onClick={() => onStartSession({ mode: "nateq_drill", count: 18 })}
            className="button button--primary min-h-[44px]"
          >
            {startingMode === "nateq_drill" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Keyboard className="h-4 w-4" />
            )}
            Launch Typing Trainer
          </button>
        )}
      </div>

      {section === "typing" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {drillCards.map((card) => {
            const Icon = card.icon;
            const loading = startingMode === card.key;
            return (
              <button
                key={card.key}
                type="button"
                disabled={Boolean(startingMode)}
                onClick={card.action}
                className="nateq-card nateq-card-hover flex min-h-[156px] flex-col justify-between gap-3 rounded-[16px] p-4 text-left transition-transform active:scale-[0.985]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-[var(--accent-strong)]">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="m-0 text-[0.96rem] font-semibold text-[var(--text)]">
                    {card.title}
                  </h3>
                  <p className="m-0 mt-1 text-[0.76rem] leading-relaxed text-[var(--muted)]">
                    <BidiText text={card.desc} />
                  </p>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-strong)]">
                  {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Start →"}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {section === "scenarios" && (
        <section className="nateq-stage p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="m-0 text-[1.1rem] font-semibold text-[var(--text)]">
              Branching Real-Life Dialogues ({curriculum.scenarios.length})
            </h2>
            <p className="m-0 mt-0.5 text-[0.78rem] text-[var(--muted)]">
              Multi-turn spoken scenarios — choose the most natural reply with instant coaching.
            </p>
          </div>
          {curriculum.scenarios.length === 0 ? (
            <p className="m-0 py-6 text-center text-[0.84rem] text-[var(--muted)]">
              No scenarios seeded for this dialect yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {curriculum.scenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onStartScenario(sc.id)}
                  className="nateq-card nateq-card-hover flex min-h-[88px] flex-col justify-between gap-1.5 rounded-[14px] p-4 text-left transition-transform active:scale-[0.985]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                      {sc.setting}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--muted)]">
                      {sc.turnCount} turns
                    </span>
                  </div>
                  <div className="text-[0.95rem] font-semibold text-[var(--text)]">{sc.title}</div>
                  <div className="text-[0.76rem] text-[var(--muted)]">
                    <BidiText text={sc.objective} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {section === "library" && (
        <LibraryView dialectId={dialectId} onInspectWord={onInspectWord} />
      )}
    </div>
  );
}
