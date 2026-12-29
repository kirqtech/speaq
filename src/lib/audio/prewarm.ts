import {
  buildTtsCacheKey,
  defaultVoiceForDialect,
  normalizeTtsText,
} from "@/lib/ai/tts";
import { getMinimalPairsForDialect } from "@/lib/arabic/minimal-pairs";
import {
  getPackForTrack,
  isValidTrackId,
  listTracks,
  REGISTERED_TRACK_IDS,
} from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";

export type PrewarmDialectFilter = TrackId | "all";

export type PrewarmClipSource =
  | "lexeme"
  | "example"
  | "scenario"
  | "minimal_pair";

export interface PrewarmCandidate {
  dialectId: TrackId;
  voiceName: string;
  textArabic: string;
  cacheKey: string;
  source: PrewarmClipSource;
  label: string;
  estimatedBytes: number;
}

export interface PrewarmCliOptions {
  dialect: PrewarmDialectFilter;
  tier: number | null;
  units: number[] | null;
  includeExamples: boolean;
  includeScenarios: boolean;
  includeMinimalPairs: boolean;
  exportStaticDir: string | null;
  limit: number;
  delayMs: number;
  dryRun: boolean;
}

export interface PrewarmSummary {
  total: number;
  cached: number;
  missing: number;
  estimatedTotalBytes: number;
  estimatedMissingBytes: number;
  freeTierDays: number;
  perTrack: Array<{
    dialectId: TrackId;
    total: number;
    cached: number;
    missing: number;
    estimatedBytes: number;
  }>;
}

const DEFAULT_LIMIT = 20;
const DEFAULT_DELAY_MS = 21_000; // 3 RPM safe spacing on Google AI Studio free tier
const WAV_HEADER_BYTES = 44;
const PCM_24K_MONO_16BIT_BYTES_PER_SEC = 24_000 * 2;
const EST_SECONDS_PER_CHAR = 0.085;
const EST_MIN_SECONDS = 0.8;
const EST_MAX_SECONDS = 12;

function parsePositiveInt(value: string | undefined, flagName: string): number {
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing value for ${flagName}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid ${flagName}="${value}". Expected a non-negative integer.`);
  }
  return parsed;
}

/**
 * Parses comma-separated unit numbers (`0,1`), ranges (`0..5` or `0-5`),
 * or a single unit number (`0`) into a sorted, deduplicated array.
 */
export function parseUnitNumbers(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Invalid --units="". Expected e.g. "0,1", "0..5", or "0".');
  }

  const out = new Set<number>();
  const parts = trimmed.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error(`Invalid --units="${raw}". Expected e.g. "0,1", "0..5", or "0".`);
  }

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*(?:\.\.|-)\s*(\d+)$/);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      const min = Math.min(a, b);
      const max = Math.max(a, b);
      for (let u = min; u <= max; u += 1) {
        out.add(u);
      }
      continue;
    }

    if (/^\d+$/.test(part)) {
      out.add(Number(part));
      continue;
    }

    throw new Error(`Invalid --units="${raw}". Unexpected token "${part}".`);
  }

  return Array.from(out).sort((a, b) => a - b);
}

/**
 * Rough byte-size estimate for a 24 kHz 16-bit mono WAV TTS clip.
 */
export function estimateClipBytes(text: string): number {
  const cleaned = normalizeTtsText(text);
  const seconds = Math.min(
    EST_MAX_SECONDS,
    Math.max(EST_MIN_SECONDS, cleaned.length * EST_SECONDS_PER_CHAR)
  );
  return Math.round(WAV_HEADER_BYTES + seconds * PCM_24K_MONO_16BIT_BYTES_PER_SEC);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatPrewarmUsage(): string {
  const tracks = REGISTERED_TRACK_IDS.join("|");
  return [
    "Usage: npm run tts:prewarm -- [options]",
    `  --dialect <${tracks}|all>         (default: algerian)`,
    "  --units <0,1 | 0..5>              (comma-separated unit numbers or range)",
    "  --tier <n|all>                    (optional max a1Tier; default: all)",
    "  --include-examples                (also include lexeme exampleAr sentences)",
    "  --include-scenarios               (also include scenario turn lines)",
    "  --include-minimal-pairs           (also include minimal-pair a/b sides for Arabic tracks)",
    "  --export-static <dir>             (export cached DB clips to static files + manifest.json)",
    `  --limit <n>                       (max uncached clips to generate in --run mode; default: ${DEFAULT_LIMIT})`,
    `  --delay-ms <ms>                   (delay between API calls in ms; default: ${DEFAULT_DELAY_MS})`,
    "  --dry-run                         (default unless --run is explicitly passed; zero API key required)",
    "  --run                             (actually call TTS and write to tts_audio_cache)",
  ].join("\n");
}

function readFlagValue(
  argv: string[],
  index: number,
  flag: string
): { value: string; nextIndex: number } {
  const arg = argv[index]!;
  if (arg === flag) {
    const next = argv[index + 1];
    if (next === undefined || next.startsWith("-")) {
      throw new Error(`Missing value for ${flag}.`);
    }
    return { value: next, nextIndex: index + 1 };
  }
  return { value: arg.slice(flag.length + 1), nextIndex: index };
}

export function parsePrewarmArgs(argv: string[]): PrewarmCliOptions & { help?: boolean } {
  let dialect: PrewarmDialectFilter = "algerian";
  let tier: number | null = null;
  let units: number[] | null = null;
  let includeExamples = false;
  let includeScenarios = false;
  let includeMinimalPairs = false;
  let exportStaticDir: string | null = null;
  let limit = DEFAULT_LIMIT;
  let delayMs = DEFAULT_DELAY_MS;
  let sawRun = false;
  let sawDryRun = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--dialect" || arg.startsWith("--dialect=")) {
      const parsed = readFlagValue(argv, i, "--dialect");
      i = parsed.nextIndex;
      const val = parsed.value.trim().toLowerCase();
      if (val === "all") {
        dialect = "all";
      } else if (isValidTrackId(val)) {
        dialect = val;
      } else {
        throw new Error(
          `Invalid --dialect="${val}". Expected one of: ${REGISTERED_TRACK_IDS.join(", ")}, all.`
        );
      }
    } else if (arg === "--tier" || arg.startsWith("--tier=")) {
      const parsed = readFlagValue(argv, i, "--tier");
      i = parsed.nextIndex;
      const val = parsed.value.trim().toLowerCase();
      if (val === "all") {
        tier = null;
      } else {
        const n = parsePositiveInt(val, "--tier");
        if (n < 1) {
          throw new Error(`Invalid --tier="${val}". Expected positive integer or "all".`);
        }
        tier = n;
      }
    } else if (arg === "--units" || arg.startsWith("--units=")) {
      const parsed = readFlagValue(argv, i, "--units");
      i = parsed.nextIndex;
      units = parseUnitNumbers(parsed.value);
    } else if (arg === "--export-static" || arg.startsWith("--export-static=")) {
      const parsed = readFlagValue(argv, i, "--export-static");
      i = parsed.nextIndex;
      const dir = parsed.value.trim();
      if (!dir) throw new Error("Invalid --export-static path.");
      exportStaticDir = dir;
    } else if (arg === "--limit" || arg.startsWith("--limit=")) {
      const parsed = readFlagValue(argv, i, "--limit");
      i = parsed.nextIndex;
      limit = parsePositiveInt(parsed.value, "--limit");
    } else if (arg === "--delay-ms" || arg.startsWith("--delay-ms=")) {
      const parsed = readFlagValue(argv, i, "--delay-ms");
      i = parsed.nextIndex;
      delayMs = parsePositiveInt(parsed.value, "--delay-ms");
    } else if (arg === "--include-examples") {
      includeExamples = true;
    } else if (arg === "--include-scenarios") {
      includeScenarios = true;
    } else if (arg === "--include-minimal-pairs") {
      includeMinimalPairs = true;
    } else if (arg === "--run") {
      sawRun = true;
    } else if (arg === "--dry-run") {
      sawDryRun = true;
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  return {
    dialect,
    tier,
    units,
    includeExamples,
    includeScenarios,
    includeMinimalPairs,
    exportStaticDir,
    limit,
    delayMs,
    dryRun: sawDryRun || !sawRun,
    help,
  };
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Collects unique TTS candidate clips for one or all registered tracks
 * directly from the language registry's `loadCurriculum(trackId)` bundles.
 */
export async function collectPrewarmCandidates(
  options: Pick<
    PrewarmCliOptions,
    | "dialect"
    | "tier"
    | "units"
    | "includeExamples"
    | "includeScenarios"
    | "includeMinimalPairs"
  >
): Promise<PrewarmCandidate[]> {
  const byKey = new Map<string, PrewarmCandidate>();

  const add = (
    dialectId: TrackId,
    rawText: string | null | undefined,
    source: PrewarmClipSource,
    label: string
  ) => {
    if (!rawText) return;
    const cleaned = normalizeTtsText(rawText);
    if (!cleaned) return;
    const voiceName = defaultVoiceForDialect(dialectId);
    const cacheKey = buildTtsCacheKey(dialectId, voiceName, cleaned);
    if (byKey.has(cacheKey)) return;
    byKey.set(cacheKey, {
      dialectId,
      voiceName,
      textArabic: cleaned,
      cacheKey,
      source,
      label,
      estimatedBytes: estimateClipBytes(cleaned),
    });
  };

  const trackIds: TrackId[] =
    options.dialect === "all"
      ? listTracks().map((track) => track.id)
      : [options.dialect];
  const allowedUnitNumbers = options.units ? new Set(options.units) : null;

  for (const trackId of trackIds) {
    const pack = getPackForTrack(trackId);
    const bundle = await pack.loadCurriculum(trackId);

    const allowedUnitIds = allowedUnitNumbers
      ? new Set(
          bundle.units
            .filter((u) => {
              const num = asNumber(u.unitNumber);
              return num !== null && allowedUnitNumbers.has(num);
            })
            .map((u) => asString(u.id))
            .filter((id): id is string => id !== null)
        )
      : null;

    for (const lex of bundle.lexemes) {
      if (options.tier !== null && (asNumber(lex.a1Tier) ?? 1) > options.tier) {
        continue;
      }
      if (allowedUnitIds) {
        const unitId = asString(lex.unitId);
        if (!unitId || !allowedUnitIds.has(unitId)) continue;
      }

      const id = asString(lex.id) ?? "lexeme";
      add(trackId, asString(lex.arabicVoweled), "lexeme", id);
      if (options.includeExamples) {
        add(trackId, asString(lex.exampleAr), "example", `${id}:ex`);
      }
    }

    if (options.includeScenarios) {
      for (const sc of bundle.scenarios) {
        if (allowedUnitIds) {
          const unitId = asString(sc.unitId);
          if (!unitId || !allowedUnitIds.has(unitId)) continue;
        }
        const slug = asString(sc.slug) ?? asString(sc.id) ?? "scenario";
        const turns = Array.isArray(sc.turns) ? sc.turns : [];
        for (const turn of turns) {
          if (!turn || typeof turn !== "object") continue;
          const t = turn as Record<string, unknown>;
          const turnId = asString(t.id) ?? "turn";
          add(trackId, asString(t.ar), "scenario", `${slug}:${turnId}`);
        }
      }
    }

    if (options.includeMinimalPairs && pack.features.hasMinimalPairs) {
      if (trackId === "algerian" || trackId === "shami") {
        for (const pair of getMinimalPairsForDialect(trackId)) {
          add(trackId, pair.a.ar, "minimal_pair", `${pair.id}:a`);
          add(trackId, pair.b.ar, "minimal_pair", `${pair.id}:b`);
        }
      }
    }
  }

  return Array.from(byKey.values());
}

export function summarizePrewarmCandidates(
  candidates: PrewarmCandidate[],
  existingKeys: ReadonlySet<string> = new Set()
): PrewarmSummary {
  const byTrack = new Map<
    TrackId,
    { dialectId: TrackId; total: number; cached: number; missing: number; estimatedBytes: number }
  >();

  let cached = 0;
  let missing = 0;
  let estimatedTotalBytes = 0;
  let estimatedMissingBytes = 0;

  for (const clip of candidates) {
    const isCached = existingKeys.has(clip.cacheKey);
    estimatedTotalBytes += clip.estimatedBytes;
    if (isCached) cached += 1;
    else {
      missing += 1;
      estimatedMissingBytes += clip.estimatedBytes;
    }

    const entry = byTrack.get(clip.dialectId) ?? {
      dialectId: clip.dialectId,
      total: 0,
      cached: 0,
      missing: 0,
      estimatedBytes: 0,
    };
    entry.total += 1;
    entry.estimatedBytes += clip.estimatedBytes;
    if (isCached) entry.cached += 1;
    else entry.missing += 1;
    byTrack.set(clip.dialectId, entry);
  }

  return {
    total: candidates.length,
    cached,
    missing,
    estimatedTotalBytes,
    estimatedMissingBytes,
    freeTierDays: missing > 0 ? Math.ceil(missing / 20) : 0,
    perTrack: Array.from(byTrack.values()),
  };
}
