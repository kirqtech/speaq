import type {
  ScriptProgressRecord,
  ScriptStageId,
  ScriptTrainerStorage,
} from "./types";

export const SCRIPT_TRAINER_STORAGE_KEY = "speaq:script-trainer:v1";
export const SCRIPT_TRAINER_PENDING_RESET_KEY = "speaq:script-trainer:pending-reset:v1";

const VALID_STAGES = new Set<ScriptStageId>(["learn", "forms", "drill", "decode"]);

export function createEmptyScriptProgress(): ScriptProgressRecord {
  return {
    seenEntryIds: [],
    masteredEntryIds: [],
    missedEntryIds: [],
    decodedWordIds: [],
    drillAttempts: 0,
    drillCorrect: 0,
    lastStage: "learn",
    updatedAt: new Date(0).toISOString(),
  };
}

export function createEmptyStorage(): ScriptTrainerStorage {
  return {
    version: 1,
    scripts: {},
  };
}

function toUniqueStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeRecord(raw: unknown): ScriptProgressRecord {
  if (!raw || typeof raw !== "object") return createEmptyScriptProgress();
  const obj = raw as Record<string, unknown>;
  const stage =
    typeof obj.lastStage === "string" && VALID_STAGES.has(obj.lastStage as ScriptStageId)
      ? (obj.lastStage as ScriptStageId)
      : "learn";
  const drillAttempts =
    typeof obj.drillAttempts === "number" && Number.isFinite(obj.drillAttempts) && obj.drillAttempts >= 0
      ? Math.floor(obj.drillAttempts)
      : 0;
  const drillCorrect =
    typeof obj.drillCorrect === "number" && Number.isFinite(obj.drillCorrect) && obj.drillCorrect >= 0
      ? Math.min(drillAttempts, Math.floor(obj.drillCorrect))
      : 0;

  return {
    seenEntryIds: toUniqueStringArray(obj.seenEntryIds),
    masteredEntryIds: toUniqueStringArray(obj.masteredEntryIds),
    missedEntryIds: toUniqueStringArray(obj.missedEntryIds),
    decodedWordIds: toUniqueStringArray(obj.decodedWordIds),
    drillAttempts,
    drillCorrect,
    lastStage: stage,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date(0).toISOString(),
  };
}

/**
 * Parses and validates serialized JSON safely. Never throws on corrupt data.
 */
export function parseScriptTrainerStorage(raw: string | null | undefined): ScriptTrainerStorage {
  if (!raw) return createEmptyStorage();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createEmptyStorage();
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== 1 || !obj.scripts || typeof obj.scripts !== "object") {
      return createEmptyStorage();
    }
    const scripts: Record<string, ScriptProgressRecord> = {};
    for (const [key, value] of Object.entries(obj.scripts as Record<string, unknown>)) {
      if (key.trim().length > 0) {
        scripts[key] = sanitizeRecord(value);
      }
    }
    return { version: 1, scripts };
  } catch {
    return createEmptyStorage();
  }
}

export function loadScriptTrainerStorage(): ScriptTrainerStorage {
  if (typeof window === "undefined") return createEmptyStorage();
  try {
    const raw = window.localStorage.getItem(SCRIPT_TRAINER_STORAGE_KEY);
    return parseScriptTrainerStorage(raw);
  } catch {
    return createEmptyStorage();
  }
}

export function saveScriptTrainerStorage(storage: ScriptTrainerStorage): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(SCRIPT_TRAINER_STORAGE_KEY, JSON.stringify(storage));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears all local Script Trainer progress and pending-reset markers.
 * Call on sign-out or account switch to prevent cross-account localStorage leaks.
 */
export function clearScriptTrainerStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SCRIPT_TRAINER_STORAGE_KEY);
    window.localStorage.removeItem(SCRIPT_TRAINER_PENDING_RESET_KEY);
  } catch {
    // Ignore storage access errors (private browsing / quota).
  }
}

/**
 * Returns script keys whose server DELETE reset has not yet succeeded, mapped
 * to the epoch-ms timestamp when the local reset happened.
 */
export function getPendingScriptResets(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SCRIPT_TRAINER_PENDING_RESET_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (k.trim().length > 0 && typeof v === "number" && Number.isFinite(v) && v > 0) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function markPendingScriptReset(scriptKey: string, atMs = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    const current = getPendingScriptResets();
    current[scriptKey] = atMs;
    window.localStorage.setItem(SCRIPT_TRAINER_PENDING_RESET_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage access errors.
  }
}

export function clearPendingScriptReset(scriptKey: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = getPendingScriptResets();
    if (!(scriptKey in current)) return;
    delete current[scriptKey];
    if (Object.keys(current).length === 0) {
      window.localStorage.removeItem(SCRIPT_TRAINER_PENDING_RESET_KEY);
    } else {
      window.localStorage.setItem(SCRIPT_TRAINER_PENDING_RESET_KEY, JSON.stringify(current));
    }
  } catch {
    // Ignore storage access errors.
  }
}

export function getScriptProgress(
  storage: ScriptTrainerStorage,
  scriptKey: string
): ScriptProgressRecord {
  return storage.scripts[scriptKey] ?? createEmptyScriptProgress();
}

function updateScript(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  updater: (prev: ScriptProgressRecord) => ScriptProgressRecord
): ScriptTrainerStorage {
  const prev = getScriptProgress(storage, scriptKey);
  return {
    version: 1,
    scripts: {
      ...storage.scripts,
      [scriptKey]: {
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function markEntrySeen(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  entryId: string
): ScriptTrainerStorage {
  return updateScript(storage, scriptKey, (prev) => {
    if (prev.seenEntryIds.includes(entryId)) return prev;
    return { ...prev, seenEntryIds: [...prev.seenEntryIds, entryId] };
  });
}

export function toggleEntrySeen(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  entryId: string
): ScriptTrainerStorage {
  return updateScript(storage, scriptKey, (prev) => {
    const exists = prev.seenEntryIds.includes(entryId);
    return {
      ...prev,
      seenEntryIds: exists
        ? prev.seenEntryIds.filter((id) => id !== entryId)
        : [...prev.seenEntryIds, entryId],
    };
  });
}

export function recordDrillResult(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  entryId: string,
  correct: boolean
): ScriptTrainerStorage {
  return updateScript(storage, scriptKey, (prev) => {
    const seenEntryIds = prev.seenEntryIds.includes(entryId)
      ? prev.seenEntryIds
      : [...prev.seenEntryIds, entryId];
    const masteredEntryIds = correct
      ? prev.masteredEntryIds.includes(entryId)
        ? prev.masteredEntryIds
        : [...prev.masteredEntryIds, entryId]
      : prev.masteredEntryIds;
    const missedEntryIds = correct
      ? prev.missedEntryIds.filter((id) => id !== entryId)
      : prev.missedEntryIds.includes(entryId)
        ? prev.missedEntryIds
        : [...prev.missedEntryIds, entryId];

    return {
      ...prev,
      seenEntryIds,
      masteredEntryIds,
      missedEntryIds,
      drillAttempts: prev.drillAttempts + 1,
      drillCorrect: prev.drillCorrect + (correct ? 1 : 0),
    };
  });
}

export function markWordDecoded(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  wordId: string
): ScriptTrainerStorage {
  return updateScript(storage, scriptKey, (prev) => {
    if (prev.decodedWordIds.includes(wordId)) return prev;
    return { ...prev, decodedWordIds: [...prev.decodedWordIds, wordId] };
  });
}

export function setLastStage(
  storage: ScriptTrainerStorage,
  scriptKey: string,
  stage: ScriptStageId
): ScriptTrainerStorage {
  return updateScript(storage, scriptKey, (prev) => ({
    ...prev,
    lastStage: stage,
  }));
}

export function resetScriptProgress(
  storage: ScriptTrainerStorage,
  scriptKey: string
): ScriptTrainerStorage {
  const nextScripts = { ...storage.scripts };
  delete nextScripts[scriptKey];
  return {
    version: 1,
    scripts: nextScripts,
  };
}
