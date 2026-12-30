import type { TrackId } from "@/lib/languages/types";

/**
 * Deterministic syllable-count estimator for short Elicited Imitation (EIT) items.
 *
 * Methodology by script:
 * - Arabizi / Latin transliteration (preferred when available for Arabic tracks because
 *   spoken dialect vowel reduction/epenthesis is explicit in the Romanization):
 *   Counts contiguous Latin vowel nuclei (`a, e, i, o, u, y` plus accented Latin vowels),
 *   treating standard spoken digraphs (`oo`, `ee`, `aa`, `ou`, `au`, `ai`, `ay`, `ei`, `ey`, `ie`)
 *   as a single vowel nucleus and clamping single-word non-empty tokens to >= 1 syllable.
 * - Bulgarian (Cyrillic): Counts Bulgarian vowel letters (`а, е, и, о, у, ъ, ю, я`).
 * - Lithuanian (Latin): Counts vowel/diphthong nuclei including `ą, ę, ė, į, ų, ū`.
 * - German (Latin): Counts vowel/diphthong nuclei including `ä, ö, ü` and common diphthongs
 *   (`ei, ie, eu, äu, au`), treating a trailing unstressed `-e` as a syllable except after `i`.
 * - Vocalized Arabic fallback (if no transliteration is supplied): Counts short/long vowel
 *   harakat (`\u064E\u064F\u0650\u0670` and unvoweled `اوي` glides) with a minimum of 1 per word.
 */

const ARABIC_DIACRITIC_VOWELS = /[\u064E\u064F\u0650\u0670]/g;
const BULGARIAN_VOWEL_GROUP = /[аеиоуъюя]+/gi;
const LITHUANIAN_NUCLEI =
  /(?:ie|uo|ai|au|ei|ui|eu|iu|oi|[aąeęėiįouųūy]+)/gi;
const GERMAN_NUCLEI = /(?:äu|eu|ei|ie|au|ai|[aäeioöuüy]+)/gi;
const LATIN_TRANSLIT_NUCLEI =
  /(?:aa|ee|oo|ou|au|ai|ay|ei|ey|ie|ua|uo|[aeiouyàáâäèéêëìíîïòóôöùúûü]+)/gi;

function splitWords(text: string): string[] {
  return text
    .trim()
    .replace(/[—–\-.,!?;:()"'«»„“”]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function countLatinTranslitWord(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-zà-ü]/g, "");
  if (!cleaned) return 0;
  // Arabizi digit vowels don't exist (2,3,5,7,8,9 are consonants); count letter nuclei only.
  const matches = cleaned.match(LATIN_TRANSLIT_NUCLEI);
  return matches ? Math.max(1, matches.length) : 1;
}

function countArabicWord(word: string): number {
  const stripped = word.replace(/[^\u0621-\u065F\u0670]/g, "");
  if (!stripped) return 0;
  const harakat = stripped.match(ARABIC_DIACRITIC_VOWELS);
  if (harakat && harakat.length > 0) {
    return harakat.length;
  }
  const longVowels = stripped.match(/[اويى]+/g);
  return Math.max(1, longVowels?.length ?? 1);
}

function countBulgarianWord(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^а-яъьюя]/g, "");
  if (!cleaned) return 0;
  const matches = cleaned.match(BULGARIAN_VOWEL_GROUP);
  return matches ? Math.max(1, matches.length) : 1;
}

function countLithuanianWord(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-ząčęėįšųūž]/g, "");
  if (!cleaned) return 0;
  const matches = cleaned.match(LITHUANIAN_NUCLEI);
  return matches ? Math.max(1, matches.length) : 1;
}

function countGermanWord(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-zäöüß]/g, "");
  if (!cleaned) return 0;
  const matches = cleaned.match(GERMAN_NUCLEI);
  return matches ? Math.max(1, matches.length) : 1;
}

/**
 * Estimate syllable count for an utterance.
 * For Arabic tracks (`algerian`, `shami`), pass the spoken transliteration (`translit`)
 * for the most accurate spoken-dialect syllable count.
 */
export function estimateSyllables(
  text: string,
  trackId: TrackId,
  options?: { isTranslit?: boolean }
): number {
  const words = splitWords(text);
  if (words.length === 0) return 0;

  let total = 0;
  for (const word of words) {
    if (options?.isTranslit) {
      total += countLatinTranslitWord(word);
      continue;
    }
    switch (trackId) {
      case "bulgarian":
        total += countBulgarianWord(word);
        break;
      case "lithuanian":
        total += countLithuanianWord(word);
        break;
      case "german":
        total += countGermanWord(word);
        break;
      case "algerian":
      case "shami":
      default:
        total += /[\u0600-\u06FF]/.test(word)
          ? countArabicWord(word)
          : countLatinTranslitWord(word);
        break;
    }
  }
  return total;
}

export const EIT_MAX_SYLLABLES = 14;
export const EIT_TARGET_MIN_SYLLABLES = 6;
