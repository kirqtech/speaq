import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { hasNonLatinText, isNonLatinTrack, transliterateLiveText } from "@/lib/transliteration/live";
import type { TrackId } from "@/lib/languages/types";

const CONTROL_TAG_NAMES = [
  "lmdx",
  "thought",
  "thinking",
  "analysis",
  "scratchpad",
  "reasoning",
  "internal",
  "system",
  "metadata",
  "coach",
  "mdx",
  "tool_call",
  "tool_response",
].join("|");

const PAIRED_CONTROL_TAG_RE = new RegExp(
  `<(${CONTROL_TAG_NAMES})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`,
  "gi"
);

const UNCLOSED_CONTROL_TAG_RE = new RegExp(
  `<(${CONTROL_TAG_NAMES})\\b[^>]*>[\\s\\S]*$`,
  "i"
);

const ORPHAN_CONTROL_CLOSE_RE = new RegExp(
  `<\\/(?:${CONTROL_TAG_NAMES})\\s*>`,
  "gi"
);

const GENERIC_TAG_RE = /<\/?[A-Za-z][A-Za-z0-9_:-]*(?:\s+[^<>]*)?\/?>/g;
const STREAMING_PARTIAL_TAG_RE = /<\/?[A-Za-z][A-Za-z0-9_:-]*(?:\s+[^<>]*)?$|<$/;
const BIDI_CONTROL_RE = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const EMOJI_RE = /(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+/gu;
const UNCLOSED_OPEN_TAG_TAIL_RE = /<\/?[A-Za-z][A-Za-z0-9_:-]*(?:\s+[^<>]*)?$/;
const WORD_ENDING_PUNCT_RE = /[.,?!؟؛،:;…]$/;
const LETTER_START_RE = /^[\p{L}]/u;
const WORD_START_RE = /^[\p{L}\p{N}]/u;
const CLOSING_DELIM_TAIL_RE = /[)\]}»”]$/;
const JAMMED_LETTER_PUNCT_GLOBAL_RE = /([\p{L}])([,?!؟؛،;])([\p{L}])/gu;

const NON_LATIN_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0400-\u04FF]/;
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const ENGLISH_HELPER_WORDS_RE =
  /\b(?:means|meaning|literally|try|say|saying|asking|want|repeat|slower|english|hello|hi|welcome|sorry|please|good|great|job|well|done|coffee|tea|water|that|this|you|your|how|what|where|when|why|who|can|could|would|should|don't|do|did|is|are|was|were|it|it's|in|for|with|and|or|to|the|a|an)\b/i;

const USER_NOISE_MARKER_RE =
  /\[(?:noise|inaudible|unintelligible|silence|music|laughter|laughs?|sighs?|coughs?|applause|crosstalk|static|background(?:\s+noise)?)\]|\((?:noise|inaudible|unintelligible|silence|music|laughter|laughs?|sighs?|coughs?|chuckles?|giggles?|sniffs?|yawns?|clears?\s+throat|applause|crosstalk|static)\)/gi;

const NON_ARABIZI_UNIT_OR_ORDINAL_RE =
  /^\d+(?:h(?:\d{0,2})?|min|sec|ms|s|km|cm|mm|m|kg|mg|g|ml|cl|dl|l|da|dzd|dh|mad|tnd|eur|usd|gbp|am|pm|er|re|eme|ème|e|st|nd|rd|th|d|k|mb|gb|tb|x|c|f)$/i;
const ARABIZI_WORD_DIGIT_RE =
  /[A-Za-z][2356789][A-Za-z]|[A-Za-z]{2,}[2356789]|[2356789][A-Za-z]{2,}/;
const LEADING_PUNCT_ECHO_RE = /^[,;:]\s*[A-Za-z]/;
const JAMMED_LATIN_PUNCT_RE = /[A-Za-z][,;!?][A-Za-z]/;

function hasArabiziEchoToken(trailing: string): boolean {
  const tokens = trailing.split(/[^A-Za-z0-9À-ÿ'-]+/).filter(Boolean);
  for (const tok of tokens) {
    if (NON_ARABIZI_UNIT_OR_ORDINAL_RE.test(tok)) continue;
    if (ARABIZI_WORD_DIGIT_RE.test(tok)) return true;
  }
  return false;
}

function foldPhoneticSkeleton(text: string): string {
  return text
    .toLowerCase()
    .replace(/ch/g, "sh")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/ou|oo/g, "u")
    .replace(/ee|ie/g, "i")
    .replace(/3/g, "a")
    .replace(/7/g, "h")
    .replace(/9/g, "q")
    .replace(/2/g, "a")
    .replace(/5/g, "k")
    .replace(/8/g, "g")
    .replace(/q/g, "k")
    .replace(/[^a-z]/g, "")
    .replace(/([a-z])\1+/g, "$1");
}

function getBigrams(str: string): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < str.length - 1; i += 1) {
    out.add(str.slice(i, i + 2));
  }
  return out;
}

function bigramRecall(needle: string, haystack: string): number {
  if (needle.length < 4 || haystack.length < 4) return 0;
  const nGrams = getBigrams(needle);
  const hGrams = getBigrams(haystack);
  if (nGrams.size === 0) return 0;
  let hits = 0;
  for (const gram of nGrams) {
    if (hGrams.has(gram)) hits += 1;
  }
  return hits / nGrams.size;
}

function matchesTransliterationEcho(
  prefixNonLatin: string,
  trailingLatin: string,
  trackId: TrackId
): boolean {
  const translit = transliterateLiveText(prefixNonLatin, trackId);
  if (!translit) return false;
  const hay = foldPhoneticSkeleton(translit);
  if (hay.length < 4) return false;

  const tailTokens = trailingLatin
    .split(/[^A-Za-z0-9'-]+/)
    .map((t) => foldPhoneticSkeleton(t))
    .filter((t) => t.length >= 4);
  if (tailTokens.length === 0) return false;

  let matchedCount = 0;
  for (const tok of tailTokens) {
    if (hay.includes(tok) || bigramRecall(tok, hay) >= 0.65) {
      matchedCount += 1;
    }
  }
  return matchedCount / tailTokens.length >= 0.6;
}

function stripTrailingTranslitEcho(text: string, trackId?: TrackId): string {
  if (!trackId || !isNonLatinTrack(trackId) || !hasNonLatinText(text, trackId)) {
    return text;
  }

  let lastNonLatinIdx = -1;
  for (let i = text.length - 1; i >= 0; i -= 1) {
    if (NON_LATIN_CHAR_RE.test(text[i]!)) {
      lastNonLatinIdx = i;
      break;
    }
  }
  if (lastNonLatinIdx < 0) return text;

  // Keep immediate closing punctuation attached to the non-Latin utterance.
  let splitIdx = lastNonLatinIdx + 1;
  while (splitIdx < text.length && /[.?!؟؛…،,;:"'»)\]]/.test(text[splitIdx]!)) {
    splitIdx += 1;
  }

  const prefix = text.slice(0, splitIdx);
  const boundaryPunct = text.slice(lastNonLatinIdx + 1, splitIdx);
  const rawTrailing = text.slice(splitIdx);
  const trailing = rawTrailing.trim();
  if (!trailing) return text;

  const hasArabizi = hasArabiziEchoToken(trailing);
  const hasLeadingPunct =
    LEADING_PUNCT_ECHO_RE.test(trailing) ||
    (/[,;:]/.test(boundaryPunct) &&
      !ARABIC_CHAR_RE.test(boundaryPunct) &&
      /^[A-Za-z]/.test(trailing) &&
      !ENGLISH_HELPER_WORDS_RE.test(trailing));
  const hasJammedPunct = JAMMED_LATIN_PUNCT_RE.test(trailing);
  const hasEnglishHelper = ENGLISH_HELPER_WORDS_RE.test(trailing);
  const cleanEchoPrefix = () => prefix.replace(/[,;:،؛\s]+$/, "").trimEnd();

  if (hasArabizi || hasLeadingPunct) {
    return cleanEchoPrefix();
  }

  // Only treat jammed punctuation as an echo when there is no natural English framing.
  if (hasJammedPunct && !hasEnglishHelper) {
    return cleanEchoPrefix();
  }

  if (!hasEnglishHelper && matchesTransliterationEcho(prefix, trailing, trackId)) {
    return cleanEchoPrefix();
  }

  return text;
}

/**
 * Joins two consecutive streaming transcript chunks while inserting a space at
 * obvious word boundaries (after sentence/clause punctuation, closing tags, or
 * closing brackets) without splitting subword tokens, contractions, hyphens,
 * numbers (`1,500`, `10:30`), or partial XML tags (`<LM` + `DX>`).
 */
export function joinTranscriptChunk(existing: string, incoming: string): string {
  if (!existing) return incoming;
  if (!incoming) return existing;

  // Already separated by whitespace
  if (/\s$/.test(existing) || /^\s/.test(incoming)) {
    return existing + incoming;
  }

  // Keep split XML/control tags intact (e.g. "<LM" + "DX>", "</LM" + "DX>")
  if (existing.endsWith("<") || existing.endsWith("</") || UNCLOSED_OPEN_TAG_TAIL_RE.test(existing)) {
    return existing + incoming;
  }

  // Keep closing punctuation, contractions, and hyphen continuations attached
  if (/^[.,?!؟؛،:;)\]}>'’\-…]/u.test(incoming)) {
    return existing + incoming;
  }

  // Space after closing XML tag when followed by a word token
  if (existing.endsWith(">") && WORD_START_RE.test(incoming)) {
    return `${existing} ${incoming}`;
  }

  // Space after closing delimiter when followed by a word token
  if (CLOSING_DELIM_TAIL_RE.test(existing) && WORD_START_RE.test(incoming)) {
    return `${existing} ${incoming}`;
  }

  // Space after clause/sentence punctuation followed by a letter (preserves 1,500 / 10:30 / 3.14)
  if (WORD_ENDING_PUNCT_RE.test(existing) && LETTER_START_RE.test(incoming)) {
    return `${existing} ${incoming}`;
  }

  return existing + incoming;
}

function stripBareMarkdownCoachingBlocks(text: string, trackId?: TrackId): string {
  if (!/#{1,6}\s*/.test(text)) return text;

  const nonLatin = Boolean(trackId && isNonLatinTrack(trackId) && hasNonLatinText(text, trackId));
  if (!nonLatin) {
    // On Latin tracks, only remove heading hashes without dropping dialogue prose.
    return text.replace(/#{1,6}\s*/g, " ");
  }

  // Split on bare markdown heading markers (e.g. "### Grammar Note ..." or "# Tip ...")
  const chunks = text.split(/(?=#{1,6}\s*)/);
  const kept: string[] = [];

  for (const chunk of chunks) {
    if (!/^#{1,6}\s*/.test(chunk)) {
      kept.push(chunk);
      continue;
    }

    // If a bare heading block precedes a non-Latin sentence (no </LMDX> boundary),
    // discard the heading + English coaching prose and keep the non-Latin sentence.
    const body = chunk.replace(/^#{1,6}\s*/, "");
    const firstNonLatin = body.search(NON_LATIN_CHAR_RE);
    if (firstNonLatin < 0) {
      continue;
    }
    const before = body.slice(0, firstNonLatin);
    const hasEnglishProse = /[A-Za-z]{3,}/.test(before) || /\*\*|__/.test(before);
    if (hasEnglishProse) {
      kept.push(body.slice(firstNonLatin));
    } else {
      kept.push(body);
    }
  }

  return kept.join(" ");
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*([\s\S]*?)\*\*/g, "$1")
    .replace(/__([\s\S]*?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(^|\s)\*([^\s*][^*]*?)\*(?=$|\s|[.,!?؛،؟])/g, "$1$2")
    .replace(/\*\*|__/g, "")
    .replace(/(?:^|\s)#{1,6}(?=\s|$)/g, " ")
    .replace(/(?:^|\n)\s*[-*•]\s+/g, " ");
}

function normalizeForDedup(sentence: string, trackId?: TrackId): string {
  let s = sentence;
  if (trackId === "algerian" || trackId === "shami" || ARABIC_CHAR_RE.test(s)) {
    s = stripArabicDiacritics(s)
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي");
  }
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeNormalized(norm: string): string[] {
  return norm ? norm.split(" ").filter(Boolean) : [];
}

function areDuplicateSegments(a: string, b: string, trackId?: TrackId): boolean {
  const na = normalizeForDedup(a, trackId);
  const nb = normalizeForDedup(b, trackId);
  if (!na || !nb) return false;

  const ta = tokenizeNormalized(na);
  const tb = tokenizeNormalized(nb);
  // Protect short repeated interjections like "لا، لا" or "إيه، إيه".
  if (Math.min(na.length, nb.length) < 8 && Math.min(ta.length, tb.length) < 2) {
    return false;
  }

  if (na === nb) return true;

  if (ta.length >= 3 && tb.length >= 3) {
    const setA = new Set(ta);
    const setB = new Set(tb);
    let shared = 0;
    for (const tok of setA) {
      if (setB.has(tok)) shared += 1;
    }
    const maxSize = Math.max(setA.size, setB.size);
    if (maxSize > 0 && shared / maxSize >= 0.72) {
      return true;
    }
  }

  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 10 && longer.includes(shorter) && shorter.length / longer.length >= 0.78) {
    return true;
  }

  return false;
}

function splitIntoSentences(text: string): string[] {
  const matches = text.match(/[^.?!؟؛\n]+[.?!؟؛\n]*/g);
  if (!matches) return text.trim() ? [text.trim()] : [];
  return matches.map((s) => s.trim()).filter(Boolean);
}

function deduplicateRepeatedText(
  text: string,
  trackId: TrackId | undefined,
  preferLater: boolean
): string {
  const sentences = splitIntoSentences(text);

  if (sentences.length >= 2) {
    // Check for repeated contiguous utterance blocks (e.g. [S1, S2, S1', S2']).
    let working = sentences;
    let collapsedBlock = true;
    while (collapsedBlock && working.length >= 2) {
      collapsedBlock = false;
      const maxBlock = Math.floor(working.length / 2);
      for (let k = maxBlock; k >= 1; k -= 1) {
        let allMatch = true;
        for (let i = 0; i < k; i += 1) {
          if (!areDuplicateSegments(working[i]!, working[i + k]!, trackId)) {
            allMatch = false;
            break;
          }
        }
        if (allMatch) {
          const first = working.slice(0, k);
          const second = working.slice(k, k * 2);
          const firstWords = first.join(" ").split(/\s+/).length;
          const secondWords = second.join(" ").split(/\s+/).length;
          const keepSecond = preferLater || secondWords <= firstWords;
          const rest = working.slice(k * 2);
          working = [...(keepSecond ? second : first), ...rest];
          collapsedBlock = true;
          break;
        }
      }
    }

    // Remove remaining adjacent/near-duplicate repeated sentences.
    const deduped: string[] = [];
    for (const sent of working) {
      const prevIdx = deduped.findIndex((existing) => areDuplicateSegments(existing, sent, trackId));
      if (prevIdx >= 0) {
        const existingWords = deduped[prevIdx]!.split(/\s+/).length;
        const nextWords = sent.split(/\s+/).length;
        if (preferLater || nextWords < existingWords) {
          deduped[prevIdx] = sent;
        }
      } else {
        deduped.push(sent);
      }
    }
    return deduped.join(" ");
  }

  // Fallback for duplicated phrase halves without sentence punctuation.
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 4 && words.length % 2 === 0) {
    const half = words.length / 2;
    const firstHalf = words.slice(0, half).join(" ");
    const secondHalf = words.slice(half).join(" ");
    if (areDuplicateSegments(firstHalf, secondHalf, trackId)) {
      return preferLater ? secondHalf : firstHalf;
    }
  }

  return text;
}

export interface SanitizeLiveTranscriptOptions {
  trackId?: TrackId;
  /** True while chunks are still streaming in so unclosed tags never flash. */
  streaming?: boolean;
  /** Light sanitization for learner STT (never drops short valid replies). */
  isUser?: boolean;
}

/**
 * Cleans Gemini Live voice output/input transcripts before display, transliteration,
 * or post-call debrief persistence:
 * - strips `<LMDX>...</LMDX>` and other control/thought tags (including unclosed streaming tags)
 * - strips leaked markdown headings (`###`), bold/italic markers (`**`/`__`), and emojis
 * - strips trailing jammed Latin transliteration echoes appended after non-Latin replies
 * - deduplicates repeated or near-duplicate utterance copies emitted around control blocks
 */
export function sanitizeLiveTranscriptText(
  raw: string,
  options: SanitizeLiveTranscriptOptions = {}
): string {
  if (!raw) return "";
  const { trackId, streaming = false, isUser = false } = options;

  let text = raw.replace(/\r\n/g, "\n").replace(BIDI_CONTROL_RE, "");

  let hadControlBlock = false;
  text = text.replace(PAIRED_CONTROL_TAG_RE, () => {
    hadControlBlock = true;
    return " ";
  });

  if (UNCLOSED_CONTROL_TAG_RE.test(text)) {
    hadControlBlock = true;
    text = text.replace(UNCLOSED_CONTROL_TAG_RE, " ");
  }

  text = text.replace(ORPHAN_CONTROL_CLOSE_RE, () => {
    hadControlBlock = true;
    return " ";
  });

  text = text.replace(GENERIC_TAG_RE, " ");

  if (streaming) {
    text = text.replace(STREAMING_PARTIAL_TAG_RE, "");
  }

  if (isUser) {
    return text
      .replace(USER_NOISE_MARKER_RE, " ")
      .replace(EMOJI_RE, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  text = text.replace(EMOJI_RE, " ");
  text = stripBareMarkdownCoachingBlocks(text, trackId);
  text = stripMarkdownFormatting(text);
  text = text.replace(/\s+/g, " ").trim();

  // Strip stray leading punctuation left after removing control/heading prefixes.
  text = text.replace(/^[,;:•·—–\-]+\s*/, "").trim();

  if (!text) return "";

  text = stripTrailingTranslitEcho(text, trackId);
  text = deduplicateRepeatedText(text, trackId, hadControlBlock);
  // Restore spaces after punctuation jammed between two letters (e.g. "أهلا،واش" -> "أهلا، واش")
  text = text.replace(JAMMED_LETTER_PUNCT_GLOBAL_RE, "$1$2 $3");

  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([.?!؟،,;:])/g, "$1")
    .replace(/^[,;:•·—–\-]+\s*/, "")
    .trim();
}

/**
 * True if `text` contains any RTL (Arabic-script) letter.
 */
export function hasRtlScript(text: string): boolean {
  return ARABIC_CHAR_RE.test(text);
}
