import { z } from "zod";
import { createEmptyScriptProgress } from "./storage";
import type {
  ScriptProgressRecord,
  ScriptStageId,
  ScriptTrainerStorage,
} from "./types";

export const SCRIPT_KEY_REGEX = /^[a-z0-9_-]{1,32}$/;
const MAX_ID_LENGTH = 64;
const MAX_IDS_PER_LIST = 500;
const MAX_SCRIPTS_PER_BATCH = 16;

export const scriptKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SCRIPT_KEY_REGEX, "Invalid script key.");

export const scriptStageSchema = z.enum(["learn", "forms", "drill", "decode"]);

const idListSchema = z
  .array(z.string().min(1).max(MAX_ID_LENGTH))
  .max(MAX_IDS_PER_LIST)
  .transform((items) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of items) {
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
    return out;
  });

export const scriptProgressRecordSchema = z
  .object({
    seenEntryIds: idListSchema.default([]),
    masteredEntryIds: idListSchema.default([]),
    missedEntryIds: idListSchema.default([]),
    decodedWordIds: idListSchema.default([]),
    drillAttempts: z.number().int().min(0).max(1_000_000).default(0),
    drillCorrect: z.number().int().min(0).max(1_000_000).default(0),
    lastStage: scriptStageSchema.default("learn"),
    updatedAt: z.string().datetime({ offset: true }).optional(),
  })
  .refine((r) => r.drillCorrect <= r.drillAttempts, {
    message: "drillCorrect cannot exceed drillAttempts.",
    path: ["drillCorrect"],
  })
  .transform(
    (r): ScriptProgressRecord => ({
      ...r,
      updatedAt: r.updatedAt ?? new Date(0).toISOString(),
    })
  );

export const scriptTrainerPutBodySchema = z.union([
  z.object({
    scriptKey: scriptKeySchema,
    progress: scriptProgressRecordSchema,
  }),
  z.object({
    scripts: z
      .record(z.string(), scriptProgressRecordSchema)
      .refine((map) => Object.keys(map).length <= MAX_SCRIPTS_PER_BATCH, {
        message: `At most ${MAX_SCRIPTS_PER_BATCH} scripts per request.`,
      })
      .refine((map) => Object.keys(map).every((k) => SCRIPT_KEY_REGEX.test(k)), {
        message: "Invalid script key in scripts map.",
      }),
  }),
]);

export type ScriptTrainerPutBody = z.infer<typeof scriptTrainerPutBodySchema>;

function parseTimestamp(iso: string | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function unionStrings(a: readonly string[], b: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of a) {
    if (item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  for (const item of b) {
    if (item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/**
 * Deterministically merges two Script Trainer progress records without losing
 * progress on stale or out-of-order writes.
 *
 * - `seenEntryIds`, `masteredEntryIds`, `decodedWordIds`: set union.
 * - `missedEntryIds`: preserves misses from the newer record, plus misses from
 *   the older record that have NOT been mastered in the newer record.
 * - `drillAttempts` / `drillCorrect`: monotonic max (clamped so correct <= attempts).
 * - `lastStage`: taken from whichever record has the newer `updatedAt` (tie -> `incoming`).
 * - `updatedAt`: newer ISO timestamp.
 */
export function mergeScriptProgress(
  existing: ScriptProgressRecord,
  incoming: ScriptProgressRecord
): ScriptProgressRecord {
  const existingMs = parseTimestamp(existing.updatedAt);
  const incomingMs = parseTimestamp(incoming.updatedAt);

  const incomingIsNewer = incomingMs >= existingMs;
  const newer = incomingIsNewer ? incoming : existing;
  const older = incomingIsNewer ? existing : incoming;

  const newerMissed = new Set(newer.missedEntryIds);
  const newerMastered = new Set(newer.masteredEntryIds);
  const missedEntryIds = unionStrings(newer.missedEntryIds, older.missedEntryIds).filter(
    (id) => newerMissed.has(id) || !newerMastered.has(id)
  );

  const drillAttempts = Math.max(existing.drillAttempts, incoming.drillAttempts);
  const drillCorrect = Math.min(
    drillAttempts,
    Math.max(existing.drillCorrect, incoming.drillCorrect)
  );

  const maxMs = Math.max(existingMs, incomingMs);
  const updatedAt = maxMs > 0 ? new Date(maxMs).toISOString() : new Date(0).toISOString();

  return {
    seenEntryIds: unionStrings(existing.seenEntryIds, incoming.seenEntryIds),
    masteredEntryIds: unionStrings(existing.masteredEntryIds, incoming.masteredEntryIds),
    missedEntryIds,
    decodedWordIds: unionStrings(existing.decodedWordIds, incoming.decodedWordIds),
    drillAttempts,
    drillCorrect,
    lastStage: newer.lastStage,
    updatedAt,
  };
}

export function mergeScriptTrainerStorage(
  local: ScriptTrainerStorage,
  remote: ScriptTrainerStorage
): ScriptTrainerStorage {
  const keys = new Set([...Object.keys(remote.scripts), ...Object.keys(local.scripts)]);
  const scripts: Record<string, ScriptProgressRecord> = {};
  for (const key of keys) {
    const r = remote.scripts[key];
    const l = local.scripts[key];
    if (r && l) {
      scripts[key] = mergeScriptProgress(r, l);
    } else if (l) {
      scripts[key] = mergeScriptProgress(createEmptyScriptProgress(), l);
    } else if (r) {
      scripts[key] = mergeScriptProgress(createEmptyScriptProgress(), r);
    }
  }
  return { version: 1, scripts };
}

export function hasMeaningfulScriptProgress(record: ScriptProgressRecord): boolean {
  return (
    record.seenEntryIds.length > 0 ||
    record.masteredEntryIds.length > 0 ||
    record.missedEntryIds.length > 0 ||
    record.decodedWordIds.length > 0 ||
    record.drillAttempts > 0 ||
    record.lastStage !== "learn"
  );
}

function sameStringSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  for (const item of b) {
    if (!setA.has(item)) return false;
  }
  return true;
}

export function scriptProgressEquals(
  a: ScriptProgressRecord,
  b: ScriptProgressRecord
): boolean {
  return (
    a.drillAttempts === b.drillAttempts &&
    a.drillCorrect === b.drillCorrect &&
    a.lastStage === b.lastStage &&
    sameStringSet(a.seenEntryIds, b.seenEntryIds) &&
    sameStringSet(a.masteredEntryIds, b.masteredEntryIds) &&
    sameStringSet(a.missedEntryIds, b.missedEntryIds) &&
    sameStringSet(a.decodedWordIds, b.decodedWordIds)
  );
}

export function rowToScriptProgressRecord(row: {
  seenEntryIds: string[];
  masteredEntryIds: string[];
  missedEntryIds: string[];
  decodedWordIds: string[];
  drillAttempts: number;
  drillCorrect: number;
  lastStage: string;
  updatedAt: Date;
}): ScriptProgressRecord {
  const parsedStage = scriptStageSchema.safeParse(row.lastStage);
  const lastStage: ScriptStageId = parsedStage.success ? parsedStage.data : "learn";
  const drillAttempts = Math.max(0, Math.floor(row.drillAttempts));
  const drillCorrect = Math.min(drillAttempts, Math.max(0, Math.floor(row.drillCorrect)));
  return {
    seenEntryIds: row.seenEntryIds ?? [],
    masteredEntryIds: row.masteredEntryIds ?? [],
    missedEntryIds: row.missedEntryIds ?? [],
    decodedWordIds: row.decodedWordIds ?? [],
    drillAttempts,
    drillCorrect,
    lastStage,
    updatedAt: row.updatedAt.toISOString(),
  };
}
