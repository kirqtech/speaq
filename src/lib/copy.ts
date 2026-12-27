/**
 * Human Copy Dictionary — zero internal error codes, schema keys, or FSRS jargon in the UI.
 */

import {
  GENERIC_ERROR_TAG_LABELS,
  GENERIC_ERROR_TAG_TIPS,
} from "@/lib/languages/defaults";
import { getDiagnosticsForTrack } from "@/lib/languages/registry";

export const ERROR_TAG_LABELS = {
  negation_sh_drop: "Missing final -sh",
  guttural_mix: "Throat sounds (ح / ع)",
  emphatic_mix: "Heavy letters (ص / ط / ض)",
  shadda_miss: "Doubled consonants",
  vowel_length: "Vowel length",
  gender_flip: "Masculine vs feminine",
  prefix_verb: "Present-tense prefix",
  suffix_pronoun: "Pronoun endings",
  word_order: "Word order",
  fusha_leak: "Formal Arabic leak",
  dialect_leak: "Other dialect leak",
  vocab_recall: "Recall gap",
  other: "General slip",
} satisfies Record<string, string>;

const ERROR_TAG_TIPS = {
  negation_sh_drop: "Close negated verbs with a crisp -sh at the end.",
  guttural_mix: "Anchor ح and ع in the throat — don't soften them to h or a plain vowel.",
  emphatic_mix: "Drop the back of your tongue to make ص, ط, and ض sound darker.",
  shadda_miss: "Hold doubled consonants a beat longer so the meaning stays clear.",
  vowel_length: "Stretch long vowels clearly — short and long vowels change the word.",
  gender_flip: "Check who you're talking about and match the masculine or feminine ending.",
  prefix_verb: "Keep the spoken present-tense prefix attached right before the stem.",
  suffix_pronoun: "Match the attached ending to the person — my, your, his, her, or our.",
  word_order: "Put the main noun first, then let adjectives and possessives follow.",
  fusha_leak: "Swap the textbook phrasing for the word people say on the street.",
  dialect_leak: "Double-check you're using this dialect's everyday word, not the other one.",
  vocab_recall: "Pause a second before revealing — retrieving the word strengthens it.",
  other: "Compare your answer letter by letter with the spoken form.",
} satisfies Record<string, string>;

const MODE_LABELS: Record<string, string> = {
  nateq_drill: "Speed typing",
  reading_plain: "Plain reading",
  listening: "Listening",
  ear_pairs: "Ear & pairs",
  dialogue_sprint: "Dialogue sprint",
  mistakes: "Weak spots",
  review: "Smart review",
  verbs: "Verb practice",
  morphology: "Word builder",
  contrast: "Dialect traps",
  placement: "Unlock test",
  lesson: "Lesson",
};

const VERB_TENSE_LABELS: Record<string, string> = {
  present: "Present",
  past: "Past",
  negatedPresent: "Negated present",
  negatedPast: "Negated past",
  imperative: "Command",
  participle: "Participle",
};

const PASSAGE_FORMAT_LABELS: Record<string, string> = {
  menu_street: "Street Menu",
  voice_note: "Voice Note",
  whatsapp: "WhatsApp",
  dialogue: "Dialogue",
  story: "Story",
};

function humanizeFallback(raw: string): string {
  const spaced = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  if (!spaced) return "General";
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

export function friendlyErrorTag(
  tag: string | null | undefined,
  trackId?: string | null
): string {
  if (!tag) return ERROR_TAG_LABELS.other;
  if (trackId) {
    const diag = getDiagnosticsForTrack(trackId);
    if (tag in diag.errorTagLabels) return diag.errorTagLabels[tag]!;
    if (tag in GENERIC_ERROR_TAG_LABELS) return GENERIC_ERROR_TAG_LABELS[tag]!;
    return humanizeFallback(tag);
  }
  const labels: Record<string, string> = ERROR_TAG_LABELS;
  return labels[tag] ?? GENERIC_ERROR_TAG_LABELS[tag] ?? humanizeFallback(tag);
}

export function friendlyErrorTip(
  tag: string | null | undefined,
  trackId?: string | null
): string {
  if (!tag) return ERROR_TAG_TIPS.other;
  if (trackId) {
    const diag = getDiagnosticsForTrack(trackId);
    if (tag in diag.errorTagTips) return diag.errorTagTips[tag]!;
    if (tag in GENERIC_ERROR_TAG_TIPS) return GENERIC_ERROR_TAG_TIPS[tag]!;
    return "Slow down on this pattern and say it out loud once before moving on.";
  }
  const tips: Record<string, string> = ERROR_TAG_TIPS;
  return (
    tips[tag] ??
    GENERIC_ERROR_TAG_TIPS[tag] ??
    "Slow down on this pattern and say it out loud once before moving on."
  );
}

export function friendlyModeName(mode: string | null | undefined): string {
  if (!mode) return "Practice";
  return MODE_LABELS[mode] ?? humanizeFallback(mode);
}

export function friendlyVerbTense(tense: string | null | undefined): string {
  if (!tense) return "Form";
  return VERB_TENSE_LABELS[tense] ?? humanizeFallback(tense);
}

export function friendlyPassageFormat(format: string | null | undefined): string {
  if (!format) return "Reading";
  return PASSAGE_FORMAT_LABELS[format] ?? humanizeFallback(format);
}

export function friendlyMasteryLabel(
  stability: number,
  reps: number
): "New" | "Learning" | "Familiar" | "Solid" | "Mastered" {
  if (reps <= 0 || stability <= 0) return "New";
  if (stability < 3 || reps < 2) return "Learning";
  if (stability < 10) return "Familiar";
  if (stability < 28) return "Solid";
  return "Mastered";
}

export interface ParsedCulturalNote {
  note: string;
  keyWords: Array<{ ar: string; en: string }>;
}

/**
 * Separates concise cultural prose from trailing "Key words: ..." gloss lists
 * so index cards stay calm and the reader can render structured vocab chips.
 */
export function splitCulturalNote(raw: string | null | undefined): ParsedCulturalNote {
  if (!raw) return { note: "", keyWords: [] };
  const marker = /\s*(?:Key words(?:\s+here)?|Useful words|Handy words|Glosses):\s*/i;
  const match = marker.exec(raw);
  if (!match) return { note: raw.trim(), keyWords: [] };

  const note = raw.slice(0, match.index).trim();
  const tail = raw
    .slice(match.index + match[0].length)
    .replace(/\.\s*$/, "")
    .trim();

  const keyWords: Array<{ ar: string; en: string }> = [];
  for (const part of tail.split(/\s*·\s*/)) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const ar = part.slice(0, eqIdx).trim();
    const en = part.slice(eqIdx + 1).trim();
    if (ar && en) {
      keyWords.push({ ar, en });
    }
  }

  return { note, keyWords };
}
