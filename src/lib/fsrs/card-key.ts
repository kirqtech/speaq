import { z } from "zod";

/**
 * Canonical polymorphic FSRS card kinds.
 * - `lexeme`: vocabulary, phrase, or sentence backed by a `lexemes` row (legacy compatible).
 * - `drill`: non-lexeme interactive drills (`morphology_snap`, `clitic_surgery`, `minimal_pair_snipe`, `contrast_pick`, `register_swap`, `verb_drill`, or custom future-course drills).
 * - `pattern`: reusable grammar, phonological, or conjugation patterns across courses.
 * - `scenario`: multi-turn dialogues (`dialogue_sprint`) or standalone scenario items.
 */
export const FSRS_CARD_KINDS = ["lexeme", "drill", "pattern", "scenario"] as const;
export type FsrsCardKind = (typeof FSRS_CARD_KINDS)[number];

export const fsrsCardKindSchema = z.enum(FSRS_CARD_KINDS);

/**
 * Known built-in non-lexeme drill subtypes. Future course packs may also supply
 * any valid snake_case subtype matching `SUBTYPE_RE` without modifying core.
 */
export const FSRS_DRILL_SUBTYPES = [
  "morphology_snap",
  "clitic_surgery",
  "minimal_pair_snipe",
  "contrast_pick",
  "register_swap",
  "verb_drill",
] as const;
export type FsrsDrillSubtype = (typeof FSRS_DRILL_SUBTYPES)[number];

export const FSRS_SCENARIO_SUBTYPES = ["dialogue_sprint", "scenario", "turn"] as const;
export type FsrsScenarioSubtype = (typeof FSRS_SCENARIO_SUBTYPES)[number];

/** Max serialized card key length (keeps DB indexes compact & rejects abuse). */
export const MAX_CARD_KEY_LENGTH = 200;

/** Valid snake_case subtype identifier for drill/pattern/scenario namespaces. */
const SUBTYPE_RE = /^[a-z][a-z0-9_]{1,39}$/;

/** Valid reference ID characters (matches existing curriculum IDs; rejects `/`, `..`, whitespace, `:`). */
const REF_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,140}$/;

function isSafeRefId(value: string): boolean {
  if (!value || value.length > 141) return false;
  if (value.includes("..")) return false;
  return REF_ID_RE.test(value);
}

function isSafeSubtype(value: string): boolean {
  return SUBTYPE_RE.test(value);
}

export interface ParsedFsrsCardKey {
  cardKind: FsrsCardKind;
  subtype: string | null;
  refId: string;
  /** Canonical serialized key stored in `user_fsrs_cards.card_key` and `review_logs.card_key`. */
  cardKey: string;
  /** True when the input was an unprefixed legacy lexeme ID (e.g. `alg-hi-01`). */
  isLegacyLexeme: boolean;
}

export interface FsrsCardRef {
  cardKind: FsrsCardKind;
  cardKey: string;
  /** Populated ONLY for `cardKind === "lexeme"`; `null` for non-lexeme drills/patterns/scenarios. */
  lexemeId: string | null;
  subtype: string | null;
  refId: string;
}

/**
 * Formats a canonical FSRS card key for a lexeme.
 * Keeps legacy bare ID format (e.g. `"alg-hi-01"`) for 100% backward compatibility
 * with existing `user_fsrs_cards` rows and indexes.
 */
export function formatLexemeCardKey(refId: string): string {
  const trimmed = refId.trim();
  if (!isSafeRefId(trimmed)) {
    throw new Error(`Invalid lexeme card refId: "${refId}"`);
  }
  return trimmed;
}

/**
 * Formats a canonical FSRS card key for a non-lexeme drill:
 * `drill:<subtype>:<refId>` (e.g. `drill:morphology_snap:alg-morph-01`).
 */
export function formatDrillCardKey(subtype: string, refId: string): string {
  const normSub = subtype.trim().toLowerCase();
  const trimmedRef = refId.trim();
  if (!isSafeSubtype(normSub)) {
    throw new Error(`Invalid drill card subtype: "${subtype}"`);
  }
  if (!isSafeRefId(trimmedRef)) {
    throw new Error(`Invalid drill card refId: "${refId}"`);
  }
  const key = `drill:${normSub}:${trimmedRef}`;
  if (key.length > MAX_CARD_KEY_LENGTH) {
    throw new Error(`Card key exceeds max length (${MAX_CARD_KEY_LENGTH}): "${key}"`);
  }
  return key;
}

/**
 * Formats a canonical FSRS card key for a reusable grammar/phonology pattern:
 * `pattern:<subtype>:<refId>` (e.g. `pattern:negation:alg-ma-sh`).
 */
export function formatPatternCardKey(subtype: string, refId: string): string {
  const normSub = subtype.trim().toLowerCase();
  const trimmedRef = refId.trim();
  if (!isSafeSubtype(normSub)) {
    throw new Error(`Invalid pattern card subtype: "${subtype}"`);
  }
  if (!isSafeRefId(trimmedRef)) {
    throw new Error(`Invalid pattern card refId: "${refId}"`);
  }
  const key = `pattern:${normSub}:${trimmedRef}`;
  if (key.length > MAX_CARD_KEY_LENGTH) {
    throw new Error(`Card key exceeds max length (${MAX_CARD_KEY_LENGTH}): "${key}"`);
  }
  return key;
}

/**
 * Formats a canonical FSRS card key for a scenario or dialogue sprint:
 * `scenario:<subtype>:<refId>` (e.g. `scenario:dialogue_sprint:alg-sc-cafe`).
 */
export function formatScenarioCardKey(subtype: string, refId: string): string {
  const normSub = subtype.trim().toLowerCase();
  const trimmedRef = refId.trim();
  if (!isSafeSubtype(normSub)) {
    throw new Error(`Invalid scenario card subtype: "${subtype}"`);
  }
  if (!isSafeRefId(trimmedRef)) {
    throw new Error(`Invalid scenario card refId: "${refId}"`);
  }
  const key = `scenario:${normSub}:${trimmedRef}`;
  if (key.length > MAX_CARD_KEY_LENGTH) {
    throw new Error(`Card key exceeds max length (${MAX_CARD_KEY_LENGTH}): "${key}"`);
  }
  return key;
}

/**
 * Generic formatter covering all polymorphic card kinds.
 */
export function formatCardKey(
  input:
    | { cardKind: "lexeme"; refId: string; subtype?: null }
    | { cardKind: "drill" | "pattern" | "scenario"; subtype: string; refId: string }
): string {
  if (input.cardKind === "lexeme") {
    return formatLexemeCardKey(input.refId);
  }
  if (input.cardKind === "drill") {
    return formatDrillCardKey(input.subtype, input.refId);
  }
  if (input.cardKind === "pattern") {
    return formatPatternCardKey(input.subtype, input.refId);
  }
  return formatScenarioCardKey(input.subtype, input.refId);
}

/**
 * Strictly parses a raw card key string without throwing.
 * Accepts:
 *  - Legacy bare lexeme IDs: `"alg-hi-01"` -> `{ cardKind: "lexeme", subtype: null, refId: "alg-hi-01", cardKey: "alg-hi-01", isLegacyLexeme: true }`
 *  - Explicit lexeme keys: `"lexeme:alg-hi-01"` -> `{ cardKind: "lexeme", subtype: null, refId: "alg-hi-01", cardKey: "alg-hi-01", isLegacyLexeme: false }`
 *  - Non-lexeme keys: `"<drill|pattern|scenario>:<subtype>:<refId>"`
 * Returns `null` on any malformed input.
 */
export function parseCardKey(raw: string | null | undefined): ParsedFsrsCardKey | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_CARD_KEY_LENGTH) return null;

  if (!trimmed.includes(":")) {
    if (!isSafeRefId(trimmed)) return null;
    return {
      cardKind: "lexeme",
      subtype: null,
      refId: trimmed,
      cardKey: trimmed,
      isLegacyLexeme: true,
    };
  }

  const parts = trimmed.split(":");
  const kind = parts[0];

  if (kind === "lexeme") {
    if (parts.length !== 2) return null;
    const refId = parts[1] ?? "";
    if (!isSafeRefId(refId)) return null;
    return {
      cardKind: "lexeme",
      subtype: null,
      refId,
      cardKey: refId,
      isLegacyLexeme: false,
    };
  }

  if (kind === "drill" || kind === "pattern" || kind === "scenario") {
    if (parts.length !== 3) return null;
    const subtype = parts[1] ?? "";
    const refId = parts[2] ?? "";
    if (!isSafeSubtype(subtype) || !isSafeRefId(refId)) return null;
    return {
      cardKind: kind,
      subtype,
      refId,
      cardKey: `${kind}:${subtype}:${refId}`,
      isLegacyLexeme: false,
    };
  }

  return null;
}

export function assertValidCardKey(raw: string): ParsedFsrsCardKey {
  const parsed = parseCardKey(raw);
  if (!parsed) {
    throw new Error(`Invalid FSRS card key: "${raw}"`);
  }
  return parsed;
}

export function isValidCardKey(raw: string | null | undefined): raw is string {
  return parseCardKey(raw) !== null;
}

export function isNonLexemeCardKey(raw: string | null | undefined): boolean {
  const parsed = parseCardKey(raw);
  return parsed !== null && parsed.cardKind !== "lexeme";
}

export const fsrsCardKeySchema = z
  .string()
  .min(1)
  .max(MAX_CARD_KEY_LENGTH)
  .refine((val) => parseCardKey(val) !== null, {
    message:
      "Invalid FSRS card key. Expected a lexeme ID or <drill|pattern|scenario>:<subtype>:<refId>.",
  });

/**
 * Resolves the canonical card key from a DB row, falling back to `lexemeId`
 * for legacy rows where `cardKey` is still null.
 */
export function cardKeyFromRow(row: {
  cardKey?: string | null;
  lexemeId?: string | null;
}): string | null {
  if (typeof row.cardKey === "string" && row.cardKey.length > 0) return row.cardKey;
  if (typeof row.lexemeId === "string" && row.lexemeId.length > 0) return row.lexemeId;
  return null;
}

/**
 * Infers the default non-lexeme `cardKind` & `subtype` for an exercise kind when
 * no matching `lexemes` row exists. Returns `null` for lexeme-only exercises.
 */
export function inferNonLexemeDescriptor(
  exerciseKind: string
): { cardKind: "drill" | "scenario"; subtype: string } | null {
  switch (exerciseKind) {
    case "morphology_snap":
    case "clitic_surgery":
    case "minimal_pair_snipe":
    case "contrast_pick":
    case "register_swap":
    case "verb_drill":
      return { cardKind: "drill", subtype: exerciseKind };
    case "dialogue_sprint":
      return { cardKind: "scenario", subtype: "dialogue_sprint" };
    default:
      return null;
  }
}

export type ResolveCardRefResult =
  | { ok: true; cardRef: FsrsCardRef }
  | { ok: false; reason: "not_schedulable" | "invalid_key" | "kind_mismatch"; message: string };

/**
 * Resolves a session answer or completion item into a validated, canonical
 * `FsrsCardRef` without ad-hoc string concatenation.
 *
 * Precedence:
 * 1. Explicit `cardKey` (validated; rejects if `cardKind` disagrees).
 * 2. Explicit non-lexeme `cardKind` (`drill` | `pattern` | `scenario`) + `cardSubtype` (or inferred subtype).
 * 3. Existing `lexemes` row (`hasLexemeRow === true`) -> `{ cardKind: "lexeme", lexemeId: refId, cardKey: refId }`.
 * 4. Inferred non-lexeme exercise kind (`morphology_snap`, `clitic_surgery`, `minimal_pair_snipe`, `contrast_pick`, `register_swap`, `verb_drill`, `dialogue_sprint`).
 * 5. Otherwise `{ ok: false, reason: "not_schedulable" }` so stale/unknown lexeme IDs never pollute FSRS.
 */
export function resolveCardRef(params: {
  exerciseKind?: string;
  lexemeId?: string | null;
  cardKind?: FsrsCardKind;
  cardSubtype?: string;
  cardKey?: string;
  hasLexemeRow: boolean;
}): ResolveCardRefResult {
  const { exerciseKind = "", lexemeId, cardKind, cardSubtype, cardKey, hasLexemeRow } = params;

  // 1. Explicit cardKey takes precedence
  if (cardKey !== undefined) {
    const parsed = parseCardKey(cardKey);
    if (!parsed) {
      return {
        ok: false,
        reason: "invalid_key",
        message: `Invalid cardKey: "${cardKey}".`,
      };
    }
    if (cardKind && parsed.cardKind !== cardKind) {
      return {
        ok: false,
        reason: "kind_mismatch",
        message: `cardKind "${cardKind}" does not match cardKey "${cardKey}" (${parsed.cardKind}).`,
      };
    }
    if (parsed.cardKind === "lexeme" && !hasLexemeRow) {
      return {
        ok: false,
        reason: "not_schedulable",
        message: `Lexeme "${parsed.refId}" does not exist.`,
      };
    }
    return {
      ok: true,
      cardRef: {
        cardKind: parsed.cardKind,
        cardKey: parsed.cardKey,
        lexemeId: parsed.cardKind === "lexeme" ? parsed.refId : null,
        subtype: parsed.subtype,
        refId: parsed.refId,
      },
    };
  }

  const trimmedId = typeof lexemeId === "string" ? lexemeId.trim() : "";

  // 2. Explicit non-lexeme cardKind
  if (cardKind && cardKind !== "lexeme") {
    const inferred = inferNonLexemeDescriptor(exerciseKind);
    const subtype = cardSubtype?.trim().toLowerCase() || inferred?.subtype || cardKind;
    if (!isSafeSubtype(subtype)) {
      return {
        ok: false,
        reason: "invalid_key",
        message: `Invalid cardSubtype: "${subtype}".`,
      };
    }
    if (!isSafeRefId(trimmedId)) {
      return {
        ok: false,
        reason: "invalid_key",
        message: `Invalid refId for ${cardKind} card: "${trimmedId}".`,
      };
    }
    const formatted = formatCardKey({ cardKind, subtype, refId: trimmedId });
    return {
      ok: true,
      cardRef: {
        cardKind,
        cardKey: formatted,
        lexemeId: null,
        subtype,
        refId: trimmedId,
      },
    };
  }

  // 3. Backed by an existing lexeme row
  if (hasLexemeRow && isSafeRefId(trimmedId)) {
    return {
      ok: true,
      cardRef: {
        cardKind: "lexeme",
        cardKey: formatLexemeCardKey(trimmedId),
        lexemeId: trimmedId,
        subtype: null,
        refId: trimmedId,
      },
    };
  }

  // 4. Explicit cardKind === "lexeme" with missing row is not schedulable
  if (cardKind === "lexeme") {
    return {
      ok: false,
      reason: "not_schedulable",
      message: `Lexeme "${trimmedId}" does not exist.`,
    };
  }

  // 5. Fallback: infer non-lexeme drill/scenario from exerciseKind
  const inferred = inferNonLexemeDescriptor(exerciseKind);
  if (inferred && isSafeRefId(trimmedId)) {
    const subtype = cardSubtype?.trim().toLowerCase() || inferred.subtype;
    if (!isSafeSubtype(subtype)) {
      return {
        ok: false,
        reason: "invalid_key",
        message: `Invalid cardSubtype: "${subtype}".`,
      };
    }
    const formatted = formatCardKey({
      cardKind: inferred.cardKind,
      subtype,
      refId: trimmedId,
    });
    return {
      ok: true,
      cardRef: {
        cardKind: inferred.cardKind,
        cardKey: formatted,
        lexemeId: null,
        subtype,
        refId: trimmedId,
      },
    };
  }

  return {
    ok: false,
    reason: "not_schedulable",
    message: `Item "${trimmedId}" is not backed by a lexeme or known non-lexeme drill kind.`,
  };
}

export interface DrillResultPayloadItem {
  cardKind: "drill" | "pattern" | "scenario";
  cardSubtype: string;
  cardKey: string;
  refId: string;
  exerciseKind: string;
  fsrsSkill: "recognition" | "production" | "reading_plain" | "listening";
  hintLevelUsed?: number;
  responseMs?: number;
  wasCorrect: boolean;
}

/**
 * Builds a canonical `drillResults[]` payload item for `POST /api/session/complete`
 * from a non-lexeme exercise or standalone scenario. Returns `null` for lexeme-only
 * exercise kinds or unsafe ref IDs.
 */
export function buildDrillResultPayload(params: {
  exerciseKind: string;
  refId: string | null | undefined;
  fsrsSkill?: "recognition" | "production" | "reading_plain" | "listening";
  hintLevelUsed?: number;
  responseMs?: number;
  wasCorrect: boolean;
  cardKind?: "drill" | "pattern" | "scenario";
  cardSubtype?: string;
}): DrillResultPayloadItem | null {
  const inferred = params.cardKind
    ? {
        cardKind: params.cardKind,
        subtype: (params.cardSubtype ?? params.exerciseKind).trim().toLowerCase(),
      }
    : inferNonLexemeDescriptor(params.exerciseKind);
  if (!inferred) return null;

  const trimmedRef = typeof params.refId === "string" ? params.refId.trim() : "";
  if (!isSafeRefId(trimmedRef) || !isSafeSubtype(inferred.subtype)) return null;

  const cardKey = formatCardKey({
    cardKind: inferred.cardKind,
    subtype: inferred.subtype,
    refId: trimmedRef,
  });

  const clampedHint =
    typeof params.hintLevelUsed === "number" && Number.isFinite(params.hintLevelUsed)
      ? Math.max(0, Math.min(3, Math.round(params.hintLevelUsed)))
      : undefined;
  const clampedMs =
    typeof params.responseMs === "number" && Number.isFinite(params.responseMs)
      ? Math.max(0, Math.min(300000, Math.round(params.responseMs)))
      : undefined;

  return {
    cardKind: inferred.cardKind,
    cardSubtype: inferred.subtype,
    cardKey,
    refId: trimmedRef,
    exerciseKind: params.exerciseKind,
    fsrsSkill: params.fsrsSkill ?? "production",
    ...(clampedHint !== undefined ? { hintLevelUsed: clampedHint } : {}),
    ...(clampedMs !== undefined ? { responseMs: clampedMs } : {}),
    wasCorrect: params.wasCorrect,
  };
}
