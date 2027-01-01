"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, RotateCcw } from "lucide-react";
import type { ArabiziSettings } from "@/db/schema";
import { shouldFadeTranslit } from "@/lib/engine/adaptive-policy";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ExerciseItem, ExerciseOption } from "@/lib/engine/types";
import { InvisibleInk } from "../InvisibleInk";
import { SpeakButton } from "../SpeakButton";
import {
  ArabiziLegendStrip,
  BidiText,
  CLITIC_ROLE_LABELS,
  CLITIC_ROLE_ORDER,
  VoiceOrbControls,
  cleanTileDisplay,
  resolveCliticExpectedTexts,
  type AudioCueController,
  type CliticSlotRole,
} from "./helpers";

export function ProductionAndMorphViews({
  current,
  dialectId,
  arabiziSettings,
  displayedArabic,
  inkEnabled,
  inkRevealed,
  feedback,
  submitting,
  typedInput,
  pickedTileIds,
  cliticAssignments,
  hintLevel,
  inputRef,
  audioCue,
  onChangeTypedInput,
  onSubmitTyped,
  onPickTile,
  onRemoveTile,
  onChangeCliticAssignments,
  onFinishDialogue,
  onSetDialogueAudioText,
  onTapCue,
  onTileCue,
  onOutcomeCue,
  onSkipCard,
  onPeekScript,
  onPeekTranslit,
  onActiveDialogueHintChange,
  onToggleArabicInputScript,
  arabicInputScript = "arabic",
  stageNumber,
  soundEffects = true,
  reducedMotion = false,
}: {
  current: ExerciseItem;
  dialectId: TrackId;
  arabiziSettings: ArabiziSettings;
  displayedArabic?: string;
  inkEnabled: boolean;
  inkRevealed: boolean;
  feedback: boolean;
  submitting: boolean;
  typedInput: string;
  pickedTileIds: string[];
  cliticAssignments: Record<number, string>;
  hintLevel: 0 | 1 | 2 | 3;
  inputRef: React.RefObject<HTMLInputElement | null>;
  audioCue: AudioCueController;
  onChangeTypedInput: (val: string) => void;
  onSubmitTyped: () => void;
  onPickTile: (tileId: string) => void;
  onRemoveTile: (tileId: string) => void;
  onChangeCliticAssignments: (next: Record<number, string>) => void;
  onFinishDialogue: (userInput: string, allCorrect: boolean, trapReason?: string) => void;
  onSetDialogueAudioText: (text: string | undefined) => void;
  onTapCue?: () => void;
  onTileCue?: () => void;
  onOutcomeCue?: (ok: boolean) => void;
  onSkipCard?: () => void;
  onPeekScript?: () => void;
  onPeekTranslit?: () => void;
  onActiveDialogueHintChange?: (hint: string | null) => void;
  onToggleArabicInputScript?: (next: "arabic" | "arabizi") => void;
  arabicInputScript?: "arabic" | "arabizi";
  stageNumber?: number;
  soundEffects?: boolean;
  reducedMotion?: boolean;
}) {
  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const dir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const nativeScriptLabel = pack.features.nativeScriptLabel ?? meta.shortName;
  const showTranslit = Boolean(pack.features.hasArabizi || pack.features.hasTranslitMode);

  const isDictation =
    current.kind === "dictation_arabizi" || current.kind === "dictation";
  const isCliticSurgery = current.kind === "clitic_surgery";
  const isDialogueSprint = current.kind === "dialogue_sprint";
  const isTyping =
    current.kind === "type_arabizi" ||
    current.kind === "type_arabic" ||
    current.kind === "type_target" ||
    current.kind === "free_translate" ||
    isDictation;

  const isArabicUsingArabizi =
    current.kind === "type_arabic" && pack.features.hasArabizi && arabicInputScript === "arabizi";
  const fadeDialogueTr =
    isDialogueSprint &&
    shouldFadeTranslit({ harakatStage: current.harakatStage, stageNumber });

  const [peekDictationArabic, setPeekDictationArabic] = useState(false);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);
  const [revealedNpcEn, setRevealedNpcEn] = useState<Record<number, boolean>>({});
  const [dialogueTrPeeked, setDialogueTrPeeked] = useState(false);
  const [dialoguePreviewDone, setDialoguePreviewDone] = useState(false);

  // Dialogue Sprint multi-turn state
  const turns = current.dialogueTurns ?? [];
  const userTurnIndices = useMemo(
    () =>
      turns
        .map((t, i) => (t.speaker === "user" && t.options?.length ? i : -1))
        .filter((i) => i >= 0),
    [turns]
  );
  const [dialogueStep, setDialogueStep] = useState(0); // index into userTurnIndices
  const [dialogueChosen, setDialogueChosen] = useState<Record<number, ExerciseOption>>({});
  const [dialogueAllCorrect, setDialogueAllCorrect] = useState(true);
  const [pendingNextTurn, setPendingNextTurn] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setPeekDictationArabic(false);
    setActiveSlotIdx(0);
    setRevealedNpcEn({});
    setDialogueTrPeeked(false);
    setDialoguePreviewDone(false);
    setDialogueStep(0);
    setDialogueChosen({});
    setDialogueAllCorrect(true);
    setPendingNextTurn(false);
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, [current.id]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  // Auto-play audio for dictation_arabizi on mount
  useEffect(() => {
    if (isDictation && !feedback) {
      const id = window.setTimeout(() => {
        void audioCue.play(false, true);
      }, 120);
      return () => window.clearTimeout(id);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  // Keep Space/Shift+Space replay pointed at the active NPC line during dialogue_sprint
  const activeUserTurnIdx =
    isDialogueSprint && userTurnIndices.length > 0
      ? userTurnIndices[Math.min(dialogueStep, userTurnIndices.length - 1)]!
      : -1;

  const activeNpcTurn = useMemo(() => {
    if (!isDialogueSprint || activeUserTurnIdx < 0) return null;
    for (let i = activeUserTurnIdx - 1; i >= 0; i--) {
      if (turns[i]?.speaker === "npc") return turns[i]!;
    }
    return null;
  }, [isDialogueSprint, activeUserTurnIdx, turns]);

  useEffect(() => {
    if (isDialogueSprint && activeNpcTurn?.ar) {
      onSetDialogueAudioText(activeNpcTurn.ar);
    } else if (isDialogueSprint) {
      onSetDialogueAudioText(undefined);
    }
  }, [isDialogueSprint, activeNpcTurn?.ar, onSetDialogueAudioText]);

  // Point HintLadderBar at the active user turn during dialogue_sprint
  useEffect(() => {
    if (!onActiveDialogueHintChange) return;
    if (!isDialogueSprint || activeUserTurnIdx < 0) {
      onActiveDialogueHintChange(null);
      return;
    }
    const activeTurn = turns[activeUserTurnIdx] as
      | (NonNullable<ExerciseItem["dialogueTurns"]>[number] & { hint?: string })
      | undefined;
    onActiveDialogueHintChange(activeTurn?.hint ?? activeTurn?.tr ?? null);
  }, [isDialogueSprint, activeUserTurnIdx, turns, onActiveDialogueHintChange]);

  const liveMatch = useMemo(() => {
    if (!isTyping) return null;
    if (current.kind === "type_arabic" && !isArabicUsingArabizi) {
      return getPackForTrack(dialectId).matcher.matchNativeScript(
        current.expectedArabic,
        typedInput
      );
    }
    return getPackForTrack(dialectId).matcher.gradeTextInput({
      trackId: dialectId,
      userInput: typedInput,
      expectedTarget: current.expectedArabic,
      expectedTranslit: current.expectedTranslit,
      arabiziSettings,
      fuzzy: true,
    });
  }, [isTyping, current, isArabicUsingArabizi, typedInput, dialectId, arabiziSettings]);

  // Clitic slot definitions derived in canonical RTL reading order (neg_open rightmost -> neg_close leftmost)
  const cliticSlotDefs = useMemo(() => {
    if (!isCliticSurgery) return [];
    const chips = current.cliticSlots ?? [];
    const targetChips = chips.filter((c) => !c.isDistractor);
    const ordered = [...targetChips].sort(
      (a, b) =>
        CLITIC_ROLE_ORDER.indexOf(a.slotRole as CliticSlotRole) -
        CLITIC_ROLE_ORDER.indexOf(b.slotRole as CliticSlotRole)
    );
    return ordered.map((c, idx) => ({
      index: idx,
      role: c.slotRole as CliticSlotRole,
      label: c.label || CLITIC_ROLE_LABELS[c.slotRole as CliticSlotRole] || c.slotRole,
    }));
  }, [isCliticSurgery, current.cliticSlots]);

  const expectedCliticTexts = useMemo(
    () => (isCliticSurgery ? resolveCliticExpectedTexts(current) : []),
    [isCliticSurgery, current]
  );

  // Keyboard 1-4 support for active dialogue turn
  const activeDialogueOptions =
    isDialogueSprint && !feedback && !pendingNextTurn && activeUserTurnIdx >= 0
      ? turns[activeUserTurnIdx]?.options ?? []
      : [];

  const triggerTileFeedback = () => {
    onTileCue?.();
    if (!soundEffects || reducedMotion) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(8);
      } catch {
        // Vibration unavailable on desktop browsers
      }
    }
  };

  const handlePickDialogueOption = (opt: ExerciseOption) => {
    if (feedback || submitting || pendingNextTurn || activeUserTurnIdx < 0) return;
    const updatedChosen = { ...dialogueChosen, [activeUserTurnIdx]: opt };
    setDialogueChosen(updatedChosen);
    const nextAllCorrect = dialogueAllCorrect && opt.isCorrect;
    setDialogueAllCorrect(nextAllCorrect);

    const isLastUserTurn = dialogueStep + 1 >= userTurnIndices.length;
    if (isLastUserTurn) {
      const firstWrongOpt = userTurnIndices
        .map((turnIdx) => updatedChosen[turnIdx])
        .find((choice): choice is ExerciseOption => Boolean(choice && !choice.isCorrect));
      onFinishDialogue(
        firstWrongOpt ? (firstWrongOpt.arabic ?? firstWrongOpt.label) : (opt.arabic ?? opt.label),
        nextAllCorrect,
        firstWrongOpt?.trapReason ?? opt.trapReason
      );
      return;
    }

    onOutcomeCue?.(opt.isCorrect);
    if (opt.isCorrect) {
      advanceTimerRef.current = window.setTimeout(() => {
        setDialogueStep((s) => s + 1);
      }, 380);
    } else {
      setPendingNextTurn(true);
    }
  };

  useEffect(() => {
    if (!activeDialogueOptions.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (!["1", "2", "3", "4"].includes(e.key)) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const opt = activeDialogueOptions[Number(e.key) - 1];
      if (opt) {
        e.preventDefault();
        handlePickDialogueOption(opt);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDialogueOptions, dialogueStep, dialogueAllCorrect, pendingNextTurn, feedback, submitting]);

  const remainingTiles =
    current.tiles?.filter((t) => !pickedTileIds.includes(t.id)) ?? [];

  // Clitic tray chips not yet snapped into a slot
  const usedChipIds = useMemo(
    () => new Set(Object.values(cliticAssignments)),
    [cliticAssignments]
  );
  const availableCliticChips = useMemo(
    () => (current.cliticSlots ?? []).filter((c) => !usedChipIds.has(c.id)),
    [current.cliticSlots, usedChipIds]
  );

  const placeCliticChip = (chipId: string) => {
    if (feedback) return;
    triggerTileFeedback();
    let targetIdx = activeSlotIdx;
    if (
      targetIdx < 0 ||
      targetIdx >= cliticSlotDefs.length ||
      cliticAssignments[targetIdx] !== undefined
    ) {
      targetIdx = cliticSlotDefs.findIndex((s) => cliticAssignments[s.index] === undefined);
    }
    if (targetIdx < 0) return;
    const next = { ...cliticAssignments, [targetIdx]: chipId };
    onChangeCliticAssignments(next);
    const nextEmpty = cliticSlotDefs.findIndex(
      (s) => s.index > targetIdx && next[s.index] === undefined
    );
    if (nextEmpty >= 0) {
      setActiveSlotIdx(nextEmpty);
    } else {
      const anyEmpty = cliticSlotDefs.findIndex((s) => next[s.index] === undefined);
      setActiveSlotIdx(anyEmpty >= 0 ? anyEmpty : -1);
    }
  };

  const removeCliticSlot = (slotIdx: number) => {
    if (feedback) return;
    if (cliticAssignments[slotIdx] === undefined) {
      setActiveSlotIdx(slotIdx);
      return;
    }
    triggerTileFeedback();
    const next = { ...cliticAssignments };
    delete next[slotIdx];
    onChangeCliticAssignments(next);
    setActiveSlotIdx(slotIdx);
  };

  // --- DIALOGUE SPRINT ---
  if (isDialogueSprint) {
    const previewWords = current.dialoguePreviewVocab ?? [];
    if (previewWords.length > 0 && !dialoguePreviewDone && !feedback) {
      return (
        <div className="flex w-full max-w-[38rem] min-w-0 flex-col gap-4 animate-fade-up">
          <div className="text-center">
            <div className="text-[0.76rem] font-medium uppercase tracking-[0.1em] text-[var(--accent-strong)]">
              Before you listen
            </div>
            <h3 className="font-display-serif m-0 mt-1 text-[1.25rem] font-medium tracking-tight text-[var(--text)]">
              Key words you&apos;ll hear
            </h3>
          </div>
          <div className="surface-card flex flex-col divide-y divide-[var(--border)] rounded-[18px] border border-[var(--border)] bg-[var(--panel)]/70 px-4 py-1">
            {previewWords.map((w, idx) => (
              <div
                key={`${w.ar}:${idx}`}
                className="flex min-h-[3.5rem] items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[0.9rem] font-medium text-[var(--text)]">
                    <BidiText text={w.en} dir={dir} />
                  </div>
                  {showTranslit && w.tr && !fadeDialogueTr && (
                    <div className="mt-0.5 text-[0.76rem] text-[var(--muted)]">{w.tr}</div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`${dir === "rtl" ? "arabic-inline text-[1.2rem]" : "target-inline text-[1.02rem]"} font-semibold text-[var(--text)]`}
                    lang={htmlLang}
                    dir={dir}
                  >
                    {w.ar}
                  </span>
                  <SpeakButton text={w.ar} dialectId={dialectId} variant="icon" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onTapCue?.();
                setDialoguePreviewDone(true);
              }}
              className="button button--primary min-h-[3rem] w-full rounded-[12px] sm:w-auto sm:min-w-[12rem]"
            >
              Start dialogue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      );
    }

    const visibleUpTo =
      feedback || activeUserTurnIdx < 0 ? turns.length - 1 : activeUserTurnIdx;
    const allowTurnTr = showTranslit && (!fadeDialogueTr || dialogueTrPeeked || feedback);

    return (
      <div className="flex w-full max-w-[42rem] min-w-0 flex-col gap-4 animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[0.76rem] text-[var(--muted)] tabular-nums">
          <span>
            Turn {Math.min(dialogueStep + 1, Math.max(1, userTurnIndices.length))} /{" "}
            {Math.max(1, userTurnIndices.length)}
          </span>
          <div className="flex items-center gap-2">
            {showTranslit && fadeDialogueTr && !dialogueTrPeeked && !feedback && (
              <button
                type="button"
                onClick={() => {
                  onTapCue?.();
                  setDialogueTrPeeked(true);
                  onPeekTranslit?.();
                }}
                className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-3.5 text-[0.74rem] font-medium text-[var(--muted)] transition hover:border-[var(--accent-line)] hover:text-[var(--text)] sm:min-h-[2rem]"
              >
                Show tr
              </button>
            )}
            <span className="truncate">Pick the natural reply</span>
          </div>
        </div>

        <div className="surface-card flex flex-col gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--panel)]/65 p-4">
          {turns.slice(0, visibleUpTo + 1).map((turn, idx) => {
            if (turn.speaker === "npc") {
              const isCurrentNpc = activeNpcTurn === turn;
              const showTurnTr = Boolean(
                turn.tr &&
                  allowTurnTr &&
                  pack.scriptAdapter.normalizeForComparison(turn.tr) !==
                    pack.scriptAdapter.normalizeForComparison(turn.ar)
              );
              const isEnVisible = Boolean(feedback || revealedNpcEn[idx]);
              return (
                <div key={idx} className="flex flex-col items-start gap-1">
                  <span className="px-1 text-[11px] font-medium text-[var(--muted)]">
                    {turn.speakerName}
                  </span>
                  <div className="max-w-[88%] rounded-[14px] rounded-tl-sm border border-[var(--border-strong)] bg-[var(--panel-raised)] px-3.5 py-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <span
                        className={`${dir === "rtl" ? "arabic-inline text-right text-[1.22rem]" : "target-inline text-left text-[1.06rem]"} font-semibold text-[var(--text)]`}
                        lang={htmlLang}
                        dir={dir}
                      >
                        {turn.ar}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <SpeakButton text={turn.ar} dialectId={dialectId} variant="icon" />
                        {isCurrentNpc && (
                          <SpeakButton
                            text={turn.ar}
                            dialectId={dialectId}
                            slow
                            variant="icon"
                          />
                        )}
                      </div>
                    </div>
                    {(showTurnTr || (turn.en && isEnVisible)) && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.76rem] text-[var(--muted)]">
                        {showTurnTr && <span className="text-[0.76rem]">{turn.tr}</span>}
                        {turn.en && isEnVisible && (
                          <span>
                            {showTurnTr ? "· " : ""}
                            <BidiText text={turn.en} dir={dir} />
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {turn.en && !feedback && (
                    <button
                      type="button"
                      onClick={() => {
                        onTapCue?.();
                        setRevealedNpcEn((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      }}
                      aria-expanded={Boolean(revealedNpcEn[idx])}
                      className="inline-flex min-h-[44px] items-center px-2 text-[11px] font-medium text-[var(--muted)]/85 transition hover:text-[var(--text-soft)] sm:min-h-0 sm:px-1"
                    >
                      {revealedNpcEn[idx] ? "Hide" : "Show English"}
                    </button>
                  )}
                </div>
              );
            }

            const picked = dialogueChosen[idx];
            if (!picked) {
              return (
                <div key={idx} className="flex flex-col items-end gap-1">
                  <span className="px-1 text-[11px] font-medium text-[var(--accent)]">
                    You
                  </span>
                  <div className="rounded-[14px] rounded-tr-sm border border-dashed border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-2 text-[0.8rem] text-[var(--accent-strong)]">
                    Choose your reply below…
                  </div>
                </div>
              );
            }

            const showBetterTr = Boolean(
              turn.tr &&
                allowTurnTr &&
                pack.scriptAdapter.normalizeForComparison(turn.tr) !==
                  pack.scriptAdapter.normalizeForComparison(turn.ar)
            );

            return (
              <div key={idx} className="flex flex-col items-end gap-1">
                <span className="px-1 text-[11px] font-medium text-[var(--muted)]">
                  You
                </span>
                <div
                  className={`max-w-[88%] rounded-[14px] rounded-tr-sm border px-3.5 py-2.5 ${
                    picked.isCorrect
                      ? "border-[var(--correct-line)] bg-[var(--correct-soft)]"
                      : "border-[var(--error-line)] bg-[var(--error-soft)]"
                  }`}
                >
                  <div className="flex items-center justify-end gap-2">
                    {picked.arabic ? (
                      <span
                        className={`${dir === "rtl" ? "arabic-inline text-right text-[1.18rem]" : "target-inline text-left text-[1.05rem]"} font-semibold text-[var(--text)]`}
                        lang={htmlLang}
                        dir={dir}
                      >
                        {picked.arabic}
                      </span>
                    ) : (
                      <span className="text-[0.9rem] font-medium text-[var(--text)]">
                        {picked.label}
                      </span>
                    )}
                  </div>
                  {!picked.isCorrect && (
                    <div
                      className={`mt-1 text-[0.74rem] text-[var(--text-soft)] ${
                        dir === "rtl" ? "text-right" : "text-left"
                      }`}
                    >
                      Better:{" "}
                      <bdi
                        className={`${dir === "rtl" ? "arabic-inline" : "target-inline"} font-semibold text-[var(--correct)]`}
                        lang={htmlLang}
                        dir={dir}
                      >
                        {turn.ar}
                      </bdi>
                      {showBetterTr ? ` (${turn.tr})` : ""}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Active reply choices */}
        {activeDialogueOptions.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {activeDialogueOptions.map((opt, idx) => {
              const showOptSublabel = Boolean(
                opt.sublabel &&
                  (!opt.arabic ||
                    allowTurnTr ||
                    pack.scriptAdapter.normalizeForComparison(opt.sublabel) !==
                      pack.scriptAdapter.normalizeForComparison(opt.arabic))
              );
              return (
                <button
                  key={`${activeUserTurnIdx}:${opt.id}:${idx}`}
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePickDialogueOption(opt)}
                  className="surface-card nateq-card nateq-card-hover flex min-h-[3.25rem] w-full min-w-0 items-center justify-between gap-3 px-4 py-3 text-left transition active:scale-[0.99]"
                >
                  <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-black/40 text-[11px] tabular-nums text-[var(--muted)] sm:flex">
                    {idx + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    {opt.arabic ? (
                      <bdi
                        dir={dir}
                        lang={htmlLang}
                        className={`w-full font-semibold text-[var(--text)] ${
                          dir === "rtl"
                            ? "arabic-inline text-right text-[1.28rem]"
                            : "target-inline text-left text-[1.05rem]"
                        }`}
                      >
                        {opt.arabic}
                      </bdi>
                    ) : (
                      <span className="w-full break-words text-left text-[0.92rem] font-medium text-[var(--text)]">
                        {opt.label}
                      </span>
                    )}
                    {showOptSublabel && (
                      <span
                        className={`text-[0.76rem] text-[var(--muted)] ${
                          opt.arabic && dir === "rtl" ? "text-right" : "text-left"
                        }`}
                      >
                        {opt.sublabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {pendingNextTurn && !feedback && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onTapCue?.();
                setPendingNextTurn(false);
                setDialogueStep((s) => s + 1);
              }}
              className="button button--accent min-h-[3rem] w-full sm:w-auto sm:min-w-[10rem]"
            >
              Next turn <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- DICTATION (EAR-FIRST) ---
  if (isDictation) {
    const isArabiziDictation = current.kind === "dictation_arabizi";
    return (
      <div className="kb-compact-gap flex w-full max-w-[34rem] flex-col items-center gap-3.5 animate-fade-up">
        <VoiceOrbControls
          audioCue={audioCue}
          onTapCue={onTapCue}
          promptLabel={
            isArabiziDictation
              ? "Transcribe what you hear in Arabizi"
              : pack.features.hasTranslitMode
                ? `Listen and type in ${nativeScriptLabel} or ${pack.features.translitLabel ?? "Latin"}`
                : `Listen and type in ${nativeScriptLabel}`
          }
        />

        {audioCue.status === "error" && !feedback && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-center text-[0.78rem] text-[var(--muted)]">
            <span>
              {audioCue.hasSpeechFallback
                ? `Studio voice is unavailable — try device voice, peek the ${nativeScriptLabel}, or skip.`
                : `Audio is unavailable right now — peek the ${nativeScriptLabel} or skip this card.`}
            </span>
            {onSkipCard && (
              <button
                type="button"
                onClick={onSkipCard}
                className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-strong)] px-3.5 text-[0.76rem] font-medium text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:text-[var(--text)] sm:min-h-[2.4rem]"
              >
                Skip card
              </button>
            )}
          </div>
        )}

        {/* Hide target text behind a crisp curtain until answered or explicit peek */}
        <div className="flex min-h-[2.75rem] w-full items-center justify-center">
          {!feedback && !peekDictationArabic ? (
            <button
              type="button"
              onClick={() => {
                onTapCue?.();
                onPeekScript?.();
                setPeekDictationArabic(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-4 py-1.5 text-[0.78rem] font-medium text-[var(--muted)] transition hover:border-[var(--voice-line)] hover:text-[var(--text)] sm:min-h-[2.5rem]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Peek {nativeScriptLabel}</span>
            </button>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <div className="arabic-display-slot flex min-h-[3rem] items-center justify-center">
                <span
                  className={`${dir === "rtl" ? "arabic-display" : "target-display"} font-semibold text-[var(--text)]`}
                  lang={htmlLang}
                  dir={dir}
                >
                  {displayedArabic ?? current.expectedArabic}
                </span>
              </div>
              {!feedback && (
                <button
                  type="button"
                  onClick={() => setPeekDictationArabic(false)}
                  className="inline-flex min-h-[44px] items-center gap-1 text-[0.74rem] text-[var(--muted)] hover:text-[var(--text)] sm:min-h-0"
                >
                  <EyeOff className="h-3 w-3" /> Hide {nativeScriptLabel}
                </button>
              )}
            </div>
          )}
        </div>

        {(feedback || hintLevel >= 1) && current.promptEn && (
          <div className="text-[0.82rem] text-[var(--muted)]">
            Meaning: <span className="text-[var(--text-soft)]">{current.promptEn}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitTyped();
          }}
          className="kb-compact-form flex w-full max-w-[28rem] flex-col items-center gap-2.5"
        >
          <input
            ref={inputRef}
            type="text"
            dir={
              isArabiziDictation
                ? /[\u0600-\u06FF]/.test(typedInput)
                  ? "rtl"
                  : "ltr"
                : dir
            }
            lang={
              isArabiziDictation
                ? /[\u0600-\u06FF]/.test(typedInput)
                  ? "ar"
                  : "en"
                : htmlLang
            }
            inputMode="text"
            value={typedInput}
            disabled={feedback}
            onChange={(e) => onChangeTypedInput(e.target.value)}
            placeholder={
              isArabiziDictation
                ? "Type Arabizi…"
                : meta.prompts.typingPlaceholder ?? `Type in ${nativeScriptLabel}…`
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            style={
              /[\u0600-\u06FF]/.test(typedInput)
                ? { fontFamily: "var(--font-arabic)" }
                : undefined
            }
            className={`w-full rounded-[14px] border bg-white/[0.03] px-4 py-3 text-center text-[1.125rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isArabiziDictation ? "tracking-[0.02em]" : "tracking-normal"
            } ${
              !typedInput
                ? "border-white/[0.09] text-[var(--text)] focus:border-[var(--voice)]"
                : liveMatch?.complete
                  ? "border-[var(--correct)] text-[var(--text)]"
                  : !liveMatch || liveMatch.validPrefix
                    ? "border-[var(--accent-line)] text-[var(--text)]"
                    : "border-[var(--error-line)] text-[var(--error-strong)]"
            }`}
          />
          {liveMatch?.complete && !feedback && (
            <span className="text-[0.78rem] font-medium text-[var(--correct)]">
              Exact match<span className="hidden sm:inline"> — hit Enter</span>
            </span>
          )}
        </form>
      </div>
    );
  }

  // --- CLITIC SURGERY (RTL SLOT-BASED VISUAL BUILDER) ---
  if (isCliticSurgery) {
    return (
      <div className="flex w-full max-w-[44rem] flex-col items-center gap-4 animate-fade-up">
        <div className="text-center">
          <div className="text-[1.35rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.7rem]">
            {current.promptEn ? <BidiText text={current.promptEn} dir={dir} /> : null}
          </div>
          {current.morphMeta?.root && (
            <div className="mt-1 text-[0.8rem] text-[var(--muted)]">
              Root:{" "}
              <span className="arabic-inline text-[1.08rem] text-[var(--text-soft)]" lang="ar">
                {current.morphMeta.root}
              </span>
            </div>
          )}
        </div>

        {/* Horizontal RTL scrollable strip so Darja ما ... ش physically wraps the stem */}
        <div
          dir="rtl"
          lang="ar"
          className="surface-card flex w-full flex-nowrap items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-3.5 sm:flex-wrap sm:justify-center sm:overflow-visible"
        >
          {cliticSlotDefs.map((slot) => {
            const chipId = cliticAssignments[slot.index];
            const chip = chipId
              ? current.cliticSlots?.find((c) => c.id === chipId)
              : undefined;
            const isActive = !feedback && activeSlotIdx === slot.index;
            const expectedText = expectedCliticTexts[slot.index];
            const slotCorrect =
              feedback && chip && expectedText !== undefined
                ? chip.text === expectedText ||
                  cleanTileDisplay(chip.text, true) === cleanTileDisplay(expectedText, true)
                : false;

            const isNegCircumfix = slot.role === "neg_open" || slot.role === "neg_close";

            return (
              <button
                key={`${slot.role}:${slot.index}`}
                type="button"
                disabled={feedback}
                onClick={() => removeCliticSlot(slot.index)}
                className={`flex min-h-[4.25rem] min-w-[5.1rem] shrink-0 snap-center flex-col items-center justify-between gap-1 rounded-[12px] border px-2.5 py-2 transition active:scale-[0.98] sm:flex-1 sm:max-w-[7.8rem] ${
                  feedback
                    ? slotCorrect
                      ? "border-[var(--correct-line)] bg-[var(--correct-soft)]"
                      : "border-[var(--error-line)] bg-[var(--error-soft)]"
                    : chip
                      ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : isActive
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                        : isNegCircumfix
                          ? "border-dashed border-[var(--note-line)] bg-[var(--note-soft)]/40"
                          : "border-dashed border-[var(--border-strong)] bg-white/[0.02]"
                }`}
              >
                <div className="flex min-h-[1.85rem] items-center justify-center">
                  {chip ? (
                    <span
                      key={chip.id}
                      className="arabic-inline text-[1.25rem] font-semibold text-[var(--text)] animate-tile-snap"
                      lang="ar"
                    >
                      {cleanTileDisplay(chip.text, true)}
                    </span>
                  ) : (
                    <span className="text-[0.76rem] text-[var(--muted)]/50">
                      ···
                    </span>
                  )}
                </div>
                <span
                  dir="ltr"
                  className={`flex items-center gap-1 text-[10.5px] font-medium capitalize ${
                    feedback
                      ? slotCorrect
                        ? "text-[var(--correct)]"
                        : "text-[var(--error-strong)]"
                      : isNegCircumfix
                        ? "text-[var(--note)]"
                        : "text-[var(--muted)]"
                  }`}
                >
                  {feedback && slotCorrect && <Check className="h-3 w-3" />}
                  {slot.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Direction indicator + clear button */}
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 px-1 text-[0.76rem] text-[var(--muted)]">
          <span className="min-w-0">Right to left (←)</span>
          {Object.keys(cliticAssignments).length > 0 && !feedback && (
            <button
              type="button"
              onClick={() => {
                triggerTileFeedback();
                onChangeCliticAssignments({});
                setActiveSlotIdx(0);
              }}
              className="inline-flex min-h-[2.75rem] items-center gap-1 text-[var(--muted)] hover:text-[var(--text)] sm:min-h-0"
            >
              <RotateCcw className="h-3 w-3" /> Reset slots
            </button>
          )}
        </div>

        {/* Morpheme tray */}
        <div
          dir="rtl"
          lang="ar"
          className="flex w-full flex-wrap items-center justify-center gap-2"
        >
          {availableCliticChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              disabled={feedback}
              onClick={() => placeCliticChip(chip.id)}
              className="arabic-inline surface-card nateq-card nateq-card-hover min-h-[2.85rem] px-4 py-2 text-[1.25rem] font-medium text-[var(--text)] active:scale-95"
              lang="ar"
            >
              {cleanTileDisplay(chip.text, true)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // --- STANDARD TYPING, TILE BUILD & MORPHOLOGY SNAP ---
  return (
    <div className="flex w-full max-w-[42rem] flex-col items-center">
      {current.promptArabic && (
        <div
          key={current.id}
          className="kb-compact-gap my-2 flex w-full max-w-[40rem] flex-col items-center gap-2.5 animate-fade-up"
        >
          <div className="arabic-display-slot flex min-h-[4rem] w-full items-center justify-center">
            <InvisibleInk
              text={displayedArabic ?? ""}
              enabled={current.invisibleInkEligible && inkEnabled}
              concealed={!inkRevealed && !feedback}
              dialect={dialectId}
              dir={dir}
              lang={htmlLang}
            >
              {displayedArabic}
            </InvisibleInk>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <SpeakButton
              text={current.expectedArabic}
              dialectId={dialectId}
              label="Listen"
              className="min-h-[2.75rem] px-4 sm:min-h-[2.2rem]"
            />
            <SpeakButton
              text={current.expectedArabic}
              dialectId={dialectId}
              slow
              variant="icon"
              className="h-11 w-11 sm:h-8 sm:w-8"
            />
          </div>
        </div>
      )}

      {(current.kind === "tile_build" ||
        current.kind === "morphology_snap" ||
        current.kind === "free_translate" ||
        current.kind === "type_arabic" ||
        current.kind === "type_target") && (
        <div className="my-2 text-center">
          <div className="text-[1.4rem] font-semibold tracking-tight text-[var(--text)] sm:text-[1.75rem]">
            {current.promptEn ? <BidiText text={current.promptEn} dir={dir} /> : null}
          </div>
          {feedback &&
            current.kind === "free_translate" &&
            (current.grammarNote ?? current.memoryTip) && (
              <div className="mt-1 text-[0.8rem] text-[var(--muted)]">
                <BidiText text={current.grammarNote ?? current.memoryTip ?? ""} dir={dir} />
              </div>
            )}
          {current.morphMeta?.root && (
            <div className="mt-1 text-[0.8rem] text-[var(--muted)]">
              Root:{" "}
              <span className="arabic-inline text-[1.05rem] text-[var(--text-soft)]" lang="ar">
                {current.morphMeta.root}
              </span>
            </div>
          )}
          {feedback && current.kind === "morphology_snap" && current.memoryTip && (
            <div className="mt-1.5 text-[0.8rem] text-[var(--note)]">
              <BidiText text={current.memoryTip} dir={dir} />
            </div>
          )}
        </div>
      )}

      {/* Pack-directed Word-Tile Builder & Morphology Snap */}
      {(current.kind === "tile_build" || current.kind === "morphology_snap") && current.tiles && (
        <div className="mt-5 flex w-full flex-col gap-3">
          <div className="flex w-full items-center justify-between px-1 text-[0.76rem] text-[var(--muted)]">
            <span className="font-medium text-[var(--text-soft)]">
              {dir === "rtl" ? "← Start on the right (right to left)" : "Start on the left (left to right) →"}
            </span>
            {pickedTileIds.length > 0 && !feedback && (
              <button
                type="button"
                onClick={() => {
                  triggerTileFeedback();
                  for (const id of pickedTileIds) onRemoveTile(id);
                }}
                className="inline-flex min-h-[44px] items-center gap-1 text-[var(--muted)] hover:text-[var(--text)] sm:min-h-[2rem]"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
          </div>
          <div
            dir={dir}
            className="flex min-h-[4.25rem] flex-wrap items-center justify-center gap-2 rounded-[14px] border border-white/[0.07] bg-white/[0.035] p-3"
          >
            {pickedTileIds.length === 0 ? (
              <span className="text-[0.8rem] text-[var(--muted)]/65" dir="ltr">
                {dir === "rtl"
                  ? `← Tap ${nativeScriptLabel} pieces below right to left…`
                  : `Tap ${nativeScriptLabel} pieces below left to right… →`}
              </span>
            ) : (
              pickedTileIds.map((id) => {
                const tile = current.tiles!.find((t) => t.id === id);
                if (!tile) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={feedback}
                    onClick={() => {
                      triggerTileFeedback();
                      onRemoveTile(id);
                    }}
                    className={`${dir === "rtl" ? "arabic-inline text-[1.25rem]" : "target-inline text-[1.06rem]"} min-h-[2.85rem] rounded-[10px] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-2 font-semibold text-[var(--text)] animate-tile-snap active:scale-95`}
                    lang={htmlLang}
                    dir={dir}
                  >
                    {cleanTileDisplay(tile.text, current.kind === "morphology_snap")}
                  </button>
                );
              })
            )}
          </div>
          <div dir={dir} className="flex flex-wrap items-center justify-center gap-2">
            {remainingTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                disabled={feedback}
                onClick={() => {
                  triggerTileFeedback();
                  onPickTile(tile.id);
                }}
                className={`${dir === "rtl" ? "arabic-inline text-[1.25rem]" : "target-inline text-[1.06rem]"} surface-card nateq-card nateq-card-hover min-h-[2.85rem] px-3.5 py-2 font-medium text-[var(--text)] active:scale-95`}
                lang={htmlLang}
                dir={dir}
              >
                {cleanTileDisplay(tile.text, current.kind === "morphology_snap")}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Free Typing (>= 16px input to prevent mobile zoom) */}
      {(current.kind === "type_arabizi" ||
        current.kind === "type_arabic" ||
        current.kind === "type_target" ||
        current.kind === "free_translate") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitTyped();
          }}
          className="kb-compact-form mt-5 flex w-full max-w-[30rem] flex-col items-center gap-2.5"
        >
          {current.kind === "type_arabic" && pack.features.hasArabizi && !feedback && (
            <button
              type="button"
              onClick={() => {
                onTapCue?.();
                const next = isArabicUsingArabizi ? "arabic" : "arabizi";
                onToggleArabicInputScript?.(next);
                window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
              }}
              className="inline-flex min-h-[44px] touch-manipulation items-center rounded-full border border-[var(--border-strong)] bg-[var(--panel)] px-3.5 text-[0.76rem] font-medium text-[var(--text-soft)] transition hover:border-[var(--accent-line)] hover:text-[var(--text)]"
            >
              {isArabicUsingArabizi ? "Use Arabic keyboard" : "Use Arabizi instead"}
            </button>
          )}
          <input
            ref={inputRef}
            type="text"
            dir={
              current.kind === "type_arabic"
                ? isArabicUsingArabizi
                  ? "ltr"
                  : "rtl"
                : current.kind === "free_translate"
                  ? /[\u0600-\u06FF]/.test(typedInput)
                    ? "rtl"
                    : !pack.features.hasArabizi
                      ? dir
                      : "ltr"
                  : current.kind === "type_target"
                    ? dir
                    : "ltr"
            }
            lang={
              current.kind === "type_arabic"
                ? isArabicUsingArabizi
                  ? "en"
                  : "ar"
                : current.kind === "free_translate"
                  ? /[\u0600-\u06FF]/.test(typedInput)
                    ? "ar"
                    : !pack.features.hasArabizi
                      ? htmlLang
                      : "en"
                  : current.kind === "type_target"
                    ? htmlLang
                    : "en"
            }
            inputMode="text"
            value={typedInput}
            disabled={feedback}
            onChange={(e) => onChangeTypedInput(e.target.value)}
            placeholder={
              current.kind === "type_arabic"
                ? isArabicUsingArabizi
                  ? "Type Arabizi (3=ع, 7=ح, 9=ق)…"
                  : "اكتب هنا…"
                : current.kind === "type_target"
                  ? meta.prompts.typingPlaceholder ?? `Type in ${nativeScriptLabel}…`
                  : current.kind === "free_translate"
                    ? pack.features.hasArabizi
                      ? "Arabic or Arabizi…"
                      : meta.prompts.typingPlaceholder ?? `Type in ${nativeScriptLabel}…`
                    : "Type Arabizi…"
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            style={
              (current.kind === "type_arabic" && !isArabicUsingArabizi) ||
              (current.kind === "free_translate" && /[\u0600-\u06FF]/.test(typedInput))
                ? { fontFamily: "var(--font-arabic)" }
                : undefined
            }
            className={`w-full rounded-[14px] border bg-white/[0.03] px-4 py-3 text-center text-[1.1875rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              current.kind === "type_arabic" && !isArabicUsingArabizi
                ? ""
                : current.kind === "type_target" ||
                    (current.kind === "free_translate" && !pack.features.hasArabizi)
                  ? "tracking-normal"
                  : "tracking-[0.02em]"
            } ${
              !typedInput
                ? "border-white/[0.09] text-[var(--text)] focus:border-[var(--accent)]"
                : liveMatch?.complete
                  ? "border-[var(--correct)] text-[var(--text)]"
                  : !liveMatch || liveMatch.validPrefix || current.kind === "free_translate"
                    ? "border-[var(--accent-line)] text-[var(--text)]"
                    : "border-[var(--error-line)] text-[var(--error-strong)]"
            }`}
          />
          {isArabicUsingArabizi && current.arabiziLegend && current.arabiziLegend.length > 0 && !feedback && (
            <ArabiziLegendStrip entries={current.arabiziLegend} compact />
          )}
          {liveMatch?.complete && !feedback && (
            <span className="text-[0.78rem] font-medium text-[var(--correct)]">
              Exact match<span className="hidden sm:inline"> — hit Enter</span>
            </span>
          )}
        </form>
      )}
    </div>
  );
}
