import type { TrackId } from "@/lib/languages/types";
import type {
  ScriptDecodeWord,
  ScriptDrillMode,
  ScriptDrillQuestion,
  ScriptEntry,
  ScriptMasterySummary,
  ScriptProgressRecord,
  ScriptTrainerPack,
} from "./types";

/**
 * Deterministic PRNG (Mulberry32) so drill generation is reproducible in tests
 * and balanced across sessions without `Math.random()` flakiness.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function optionValue(entry: ScriptEntry, mode: ScriptDrillMode): string {
  if (mode === "glyph_to_sound") {
    return (entry.drillSound ?? entry.sound).trim();
  }
  return (entry.alphabetLetter ?? entry.glyph).trim();
}

function normalizeOption(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export function getEntriesByFamily(
  pack: ScriptTrainerPack,
  familyId: string
): ScriptEntry[] {
  return pack.entries.filter((entry) => entry.familyId === familyId);
}

/**
 * Returns entries appropriate for the Forms explorer stage:
 * - For contextual joined scripts (Arabic): letters/ligatures with `forms`.
 * - For case/italic scripts (Cyrillic): false friends, variant/italic forms, and signature letters.
 */
export function getFormExplorerEntries(pack: ScriptTrainerPack): ScriptEntry[] {
  if (pack.formMode === "contextual") {
    return pack.entries.filter((entry) => Boolean(entry.forms));
  }
  const highlighted = pack.entries.filter(
    (entry) => entry.isFalseFriend || Boolean(entry.variant) || entry.badge === "Signature"
  );
  return highlighted.length > 0 ? highlighted : pack.entries.filter((e) => e.kind === "letter");
}

/**
 * Returns Unit 00–01 decode words for a specific track, falling back to all
 * words in the pack if a sibling/future track shares the same script.
 */
export function getDecodeWordsForTrack(
  pack: ScriptTrainerPack,
  trackId: TrackId | string
): ScriptDecodeWord[] {
  const exact = pack.decodeWords.filter((w) => w.trackId === trackId);
  return exact.length > 0 ? exact : pack.decodeWords;
}

export interface GenerateDrillOptions {
  /** Number of questions to generate (default 6). */
  count?: number;
  /** Seed for deterministic shuffling (default 42). */
  seed?: number;
  /** Optional subset of entry IDs to focus on (e.g. missed retry queue). */
  focusEntryIds?: readonly string[];
  /** Number of choices per question (default 4). */
  optionCount?: number;
  /** Optional active trackId so explanations can surface dialect notes. */
  trackId?: TrackId;
}

const DRILL_MODES: readonly ScriptDrillMode[] = [
  "glyph_to_sound",
  "sound_to_glyph",
  "name_to_glyph",
];

function pickDistractors(
  target: ScriptEntry,
  pool: readonly ScriptEntry[],
  mode: ScriptDrillMode,
  needed: number,
  rng: () => number
): ScriptEntry[] {
  const usedValues = new Set<string>([normalizeOption(optionValue(target, mode))]);
  const chosen: ScriptEntry[] = [];

  const buckets: ScriptEntry[][] = [
    pool.filter(
      (c) =>
        c.id !== target.id &&
        target.confusionGroup &&
        c.confusionGroup === target.confusionGroup
    ),
    pool.filter((c) => c.id !== target.id && c.familyId === target.familyId),
    pool.filter((c) => c.id !== target.id),
  ];

  // Prefer distractors whose option length is close to the target to avoid
  // longest-answer giveaways.
  const targetLen = optionValue(target, mode).length;

  for (const bucket of buckets) {
    if (chosen.length >= needed) break;
    const shuffled = shuffleWithRng(bucket, rng).sort((a, b) => {
      if (mode !== "glyph_to_sound") return 0;
      const diffA = Math.abs(optionValue(a, mode).length - targetLen);
      const diffB = Math.abs(optionValue(b, mode).length - targetLen);
      return diffA - diffB;
    });

    for (const candidate of shuffled) {
      if (chosen.length >= needed) break;
      const val = normalizeOption(optionValue(candidate, mode));
      if (!val || usedValues.has(val)) continue;
      usedValues.add(val);
      chosen.push(candidate);
    }
  }

  return chosen;
}

function buildExplanation(entry: ScriptEntry, trackId?: TrackId): string {
  const dialectNote = trackId ? entry.dialectNotes?.[trackId] : undefined;
  const base = `${entry.glyph} (${entry.name}) = ${entry.sound}.`;
  if (dialectNote) return `${base} ${dialectNote}`;
  if (entry.example && entry.exampleTr && entry.exampleEn) {
    return `${base} Example: ${entry.example} (${entry.exampleTr} — ${entry.exampleEn}).`;
  }
  return base;
}

/**
 * Generates balanced, deterministic recognition & discrimination drill items
 * from any `ScriptTrainerPack` with zero duplicate/empty options.
 */
export function generateScriptDrills(
  pack: ScriptTrainerPack,
  options: GenerateDrillOptions = {}
): ScriptDrillQuestion[] {
  const {
    count = 6,
    seed = 42,
    focusEntryIds,
    optionCount = 4,
    trackId,
  } = options;

  const pool = pack.entries.filter((e) => e.drillable !== false && e.glyph.trim().length > 0);
  if (pool.length < 2) return [];

  const rng = createRng(seed);
  const focusSet = focusEntryIds && focusEntryIds.length > 0 ? new Set(focusEntryIds) : null;
  const focusEntries = focusSet ? pool.filter((e) => focusSet.has(e.id)) : [];
  const remaining = pool.filter((e) => !focusSet?.has(e.id));

  // Prioritize confusion-group & false-friend letters in general runs.
  const prioritized = shuffleWithRng(
    pool.filter((e) => e.isFalseFriend || Boolean(e.confusionGroup)),
    rng
  );
  const orderedCandidates = focusSet
    ? [...shuffleWithRng(focusEntries, rng), ...shuffleWithRng(remaining, rng)]
    : [
        ...prioritized,
        ...shuffleWithRng(
          pool.filter((e) => !e.isFalseFriend && !e.confusionGroup),
          rng
        ),
      ];

  const targetCount = Math.min(Math.max(1, count), orderedCandidates.length);
  const questions: ScriptDrillQuestion[] = [];

  for (let i = 0; i < targetCount; i++) {
    const entry = orderedCandidates[i]!;
    const mode = DRILL_MODES[i % DRILL_MODES.length]!;
    const targetText = optionValue(entry, mode);
    if (!targetText) continue;

    const distractors = pickDistractors(entry, pool, mode, Math.max(1, optionCount - 1), rng);
    if (distractors.length === 0) continue;

    const rawOptions = [
      { text: targetText, isCorrect: true },
      ...distractors.map((d) => ({ text: optionValue(d, mode), isCorrect: false })),
    ];
    const shuffledOptions = shuffleWithRng(rawOptions, rng);
    const answerIndex = shuffledOptions.findIndex((o) => o.isCorrect);

    let prompt: string;
    let glyph: string | undefined;
    let optionsAreGlyph = false;

    if (mode === "glyph_to_sound") {
      prompt = "What sound does this character make?";
      glyph = entry.alphabetLetter ?? entry.glyph;
      optionsAreGlyph = false;
    } else if (mode === "sound_to_glyph") {
      prompt = `Pick the character for: ${entry.drillSound ?? entry.sound}`;
      optionsAreGlyph = true;
    } else {
      prompt = `Which character is named “${entry.name}”?`;
      optionsAreGlyph = true;
    }

    questions.push({
      id: `${pack.key}-drill-${seed}-${i}-${entry.id}`,
      entryId: entry.id,
      familyId: entry.familyId,
      mode,
      prompt,
      glyph,
      glyphDir: pack.dir,
      glyphLang: pack.htmlLang,
      options: shuffledOptions.map((o) => o.text),
      optionsAreGlyph,
      answerIndex,
      explanation: buildExplanation(entry, trackId),
      ttsText: entry.ttsText,
    });
  }

  return questions;
}

export function getScriptMasterySummary(
  pack: ScriptTrainerPack,
  progress: ScriptProgressRecord,
  trackId?: TrackId
): ScriptMasterySummary {
  const validEntryIds = new Set(pack.entries.map((e) => e.id));
  const words = trackId ? getDecodeWordsForTrack(pack, trackId) : pack.decodeWords;
  const validWordIds = new Set(words.map((w) => w.id));

  const seenCount = progress.seenEntryIds.filter((id) => validEntryIds.has(id)).length;
  const masteredCount = progress.masteredEntryIds.filter((id) => validEntryIds.has(id)).length;
  const decodedCount = progress.decodedWordIds.filter((id) => validWordIds.has(id)).length;
  const missedCount = progress.missedEntryIds.filter((id) => validEntryIds.has(id)).length;

  const totalEntries = pack.entries.length;
  const totalWords = words.length;
  const totalUnits = totalEntries + totalWords;
  const completedUnits = Math.min(seenCount, totalEntries) + Math.min(decodedCount, totalWords);

  const accuracyPct =
    progress.drillAttempts > 0
      ? Math.round((progress.drillCorrect / progress.drillAttempts) * 100)
      : 0;
  const completionPct =
    totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  return {
    seenCount,
    totalEntries,
    masteredCount,
    decodedCount,
    totalWords,
    accuracyPct,
    completionPct,
    missedCount,
  };
}
