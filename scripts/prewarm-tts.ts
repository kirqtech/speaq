import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { inArray } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import type { DialectId } from "../src/db/schema";
import { ALGERIAN_LEXEMES } from "../src/data/algerian/lexemes";
import { ALGERIAN_SCENARIOS } from "../src/data/algerian/scenarios";
import { ALGERIAN_UNITS } from "../src/data/algerian/structure";
import { SHAMI_LEXEMES } from "../src/data/shami/lexemes";
import { SHAMI_SCENARIOS } from "../src/data/shami/scenarios";
import { SHAMI_UNITS } from "../src/data/shami/structure";
import { getMinimalPairsForDialect } from "../src/lib/arabic/minimal-pairs";
import {
  audioExtForMimeType,
  buildTtsCacheKey,
  defaultVoiceForDialect,
  normalizeTtsText,
  synthesizeArabicSpeech,
  type StaticTtsManifest,
} from "../src/lib/ai/tts";

type DialectFilter = DialectId | "all";

interface CliOptions {
  dialect: DialectFilter;
  tier: number | null; // null = all tiers
  unitRange: { min: number; max: number } | null;
  includeExamples: boolean;
  includeScenarios: boolean;
  includeMinimalPairs: boolean;
  exportStaticDir: string | null;
  limit: number;
  delayMs: number;
  dryRun: boolean;
}

interface CandidateClip {
  dialectId: DialectId;
  voiceName: string;
  textArabic: string;
  cacheKey: string;
  source: "lexeme" | "example" | "scenario" | "minimal_pair";
  label: string;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
}

function parseUnitRange(raw: string): { min: number; max: number } {
  const trimmed = raw.trim();
  const rangeMatch = trimmed.match(/^(\d+)\s*(?:\.\.|-)\s*(\d+)$/);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const single = Number(trimmed);
  if (Number.isInteger(single) && single >= 0) {
    return { min: single, max: single };
  }
  throw new Error(`Invalid --units="${raw}". Expected e.g. "0..5" or "0".`);
}

function parseArgs(argv: string[]): CliOptions {
  let dialect: DialectFilter = "all";
  let tier: number | null = 1;
  let unitRange: { min: number; max: number } | null = null;
  let includeExamples = false;
  let includeScenarios = false;
  let includeMinimalPairs = false;
  let exportStaticDir: string | null = null;
  let limit = 20;
  let delayMs = 21000; // 3 RPM safe spacing on Google AI Studio free tier
  let sawRun = false;
  let sawDryRun = false;

  for (const arg of argv) {
    if (arg.startsWith("--dialect=")) {
      const val = arg.slice("--dialect=".length).trim().toLowerCase();
      if (val === "algerian" || val === "shami" || val === "all") {
        dialect = val;
      } else {
        throw new Error(`Invalid --dialect="${val}". Expected algerian | shami | all.`);
      }
    } else if (arg.startsWith("--tier=")) {
      const val = arg.slice("--tier=".length).trim().toLowerCase();
      if (val === "all") {
        tier = null;
      } else {
        const parsed = Number(val);
        if (!Number.isInteger(parsed) || parsed < 1) {
          throw new Error(`Invalid --tier="${val}". Expected positive integer or "all".`);
        }
        tier = parsed;
      }
    } else if (arg.startsWith("--units=")) {
      unitRange = parseUnitRange(arg.slice("--units=".length));
    } else if (arg.startsWith("--export-static=")) {
      const dir = arg.slice("--export-static=".length).trim();
      if (!dir) throw new Error("Invalid --export-static path.");
      exportStaticDir = dir;
    } else if (arg === "--include-examples") {
      includeExamples = true;
    } else if (arg === "--include-scenarios") {
      includeScenarios = true;
    } else if (arg === "--include-minimal-pairs") {
      includeMinimalPairs = true;
    } else if (arg.startsWith("--limit=")) {
      limit = parsePositiveInt(arg.slice("--limit=".length), 20);
    } else if (arg.startsWith("--delay-ms=")) {
      delayMs = parsePositiveInt(arg.slice("--delay-ms=".length), 21000);
    } else if (arg === "--run") {
      sawRun = true;
    } else if (arg === "--dry-run") {
      sawDryRun = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        [
          "Usage: npx tsx scripts/prewarm-tts.ts [options]",
          "  --dialect=algerian|shami|all  (default: all)",
          "  --tier=1                      (default: 1; use 'all' for every tier)",
          "  --units=0..5                  (filter by display unitNumber, e.g. 0..5 for onboarding)",
          "  --include-examples            (also include lexeme exampleAr sentences)",
          "  --include-scenarios           (also include scenario turn lines)",
          "  --include-minimal-pairs       (also include minimal-pair a/b sides)",
          "  --export-static=public/audio/tts  (export already-cached DB clips to static files + manifest.json; 0 API calls)",
          "  --limit=20                    (max uncached clips to generate in --run mode)",
          "  --delay-ms=21000              (delay between API calls in ms; 21000 respects 3 RPM free tier)",
          "  --dry-run                     (default unless --run is explicitly passed)",
          "  --run                         (actually call TTS and write to tts_audio_cache)",
        ].join("\n")
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  // Default to dry-run for safety whenever --run is omitted or --dry-run is explicitly set.
  const dryRun = sawDryRun || !sawRun;

  return {
    dialect,
    tier,
    unitRange,
    includeExamples,
    includeScenarios,
    includeMinimalPairs,
    exportStaticDir,
    limit,
    delayMs,
    dryRun,
  };
}

function collectCandidates(options: CliOptions): CandidateClip[] {
  const byKey = new Map<string, CandidateClip>();

  const add = (
    dialectId: DialectId,
    rawText: string | null | undefined,
    source: CandidateClip["source"],
    label: string
  ) => {
    if (!rawText) return;
    const cleaned = normalizeTtsText(rawText);
    if (!cleaned) return;
    const voiceName = defaultVoiceForDialect(dialectId);
    const cacheKey = buildTtsCacheKey(dialectId, voiceName, cleaned);
    if (!byKey.has(cacheKey)) {
      byKey.set(cacheKey, {
        dialectId,
        voiceName,
        textArabic: cleaned,
        cacheKey,
        source,
        label,
      });
    }
  };

  const dialects: DialectId[] =
    options.dialect === "all" ? ["algerian", "shami"] : [options.dialect];

  for (const dialectId of dialects) {
    const units = dialectId === "algerian" ? ALGERIAN_UNITS : SHAMI_UNITS;
    const allowedUnitIds = options.unitRange
      ? new Set(
          units
            .filter(
              (u) => u.unitNumber >= options.unitRange!.min && u.unitNumber <= options.unitRange!.max
            )
            .map((u) => u.id)
        )
      : null;

    const lexemes = dialectId === "algerian" ? ALGERIAN_LEXEMES : SHAMI_LEXEMES;
    const filteredLexemes = lexemes.filter((lex) => {
      if (options.tier !== null && (lex.a1Tier ?? 1) > options.tier) return false;
      if (allowedUnitIds && (!lex.unitId || !allowedUnitIds.has(lex.unitId))) return false;
      return true;
    });

    for (const lex of filteredLexemes) {
      add(dialectId, lex.arabicVoweled, "lexeme", lex.id);
      if (options.includeExamples && lex.exampleAr) {
        add(dialectId, lex.exampleAr, "example", `${lex.id}:ex`);
      }
    }

    if (options.includeScenarios) {
      const scenarios = dialectId === "algerian" ? ALGERIAN_SCENARIOS : SHAMI_SCENARIOS;
      for (const sc of scenarios) {
        if (allowedUnitIds && (!sc.unitId || !allowedUnitIds.has(sc.unitId))) continue;
        for (const turn of sc.turns ?? []) {
          add(dialectId, turn.ar, "scenario", `${sc.slug}:${turn.id}`);
        }
      }
    }

    if (options.includeMinimalPairs) {
      for (const pair of getMinimalPairsForDialect(dialectId)) {
        add(dialectId, pair.a.ar, "minimal_pair", `${pair.id}:a`);
        add(dialectId, pair.b.ar, "minimal_pair", `${pair.id}:b`);
      }
    }
  }

  return Array.from(byKey.values());
}

async function fetchExistingCacheKeys(keys: string[]): Promise<Set<string>> {
  const db = getDb();
  const existing = new Set<string>();
  const chunkSize = 200;
  for (let i = 0; i < keys.length; i += chunkSize) {
    const chunk = keys.slice(i, i + chunkSize);
    const rows = await db
      .select({ cacheKey: schema.ttsAudioCache.cacheKey })
      .from(schema.ttsAudioCache)
      .where(inArray(schema.ttsAudioCache.cacheKey, chunk));
    for (const row of rows) {
      existing.add(row.cacheKey);
    }
  }
  return existing;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function exportStaticPack(outDir: string, keys: string[]): Promise<void> {
  const db = getDb();
  const absOut = path.resolve(process.cwd(), outDir);
  await fs.mkdir(absOut, { recursive: true });

  const entries: StaticTtsManifest["entries"] = {};
  const chunkSize = 100;
  let exported = 0;

  for (let i = 0; i < keys.length; i += chunkSize) {
    const chunk = keys.slice(i, i + chunkSize);
    const rows = await db
      .select({
        cacheKey: schema.ttsAudioCache.cacheKey,
        dialectId: schema.ttsAudioCache.dialectId,
        voiceName: schema.ttsAudioCache.voiceName,
        modelUsed: schema.ttsAudioCache.modelUsed,
        mimeType: schema.ttsAudioCache.mimeType,
        audioBase64: schema.ttsAudioCache.audioBase64,
      })
      .from(schema.ttsAudioCache)
      .where(inArray(schema.ttsAudioCache.cacheKey, chunk));

    for (const row of rows) {
      const ext = audioExtForMimeType(row.mimeType);
      const relFile = `${row.dialectId}/${row.cacheKey}.${ext}`;
      const absFile = path.join(absOut, relFile);
      await fs.mkdir(path.dirname(absFile), { recursive: true });
      await fs.writeFile(absFile, Buffer.from(row.audioBase64, "base64"));
      entries[row.cacheKey] = {
        file: relFile,
        mimeType: row.mimeType,
        voiceName: row.voiceName,
        modelUsed: row.modelUsed,
      };
      exported += 1;
    }
  }

  const manifest: StaticTtsManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    entries,
  };
  await fs.writeFile(path.join(absOut, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(`Exported ${exported} cached clip(s) + manifest.json to ${absOut}`);
  console.log(
    "Serve locally from public/audio/tts or upload this folder to R2/S3/CDN and set TTS_STATIC_BASE_URL."
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const candidates = collectCandidates(options);

  const unitsLabel = options.unitRange
    ? `${options.unitRange.min}..${options.unitRange.max}`
    : "all";
  console.log(
    `Prewarm TTS (${options.exportStaticDir && options.dryRun ? "EXPORT ONLY" : options.dryRun ? "DRY RUN" : "LIVE RUN"}) — dialect=${options.dialect} tier=${options.tier ?? "all"} units=${unitsLabel} examples=${options.includeExamples} scenarios=${options.includeScenarios} minimalPairs=${options.includeMinimalPairs} limit=${options.limit} delayMs=${options.delayMs}`
  );

  if (candidates.length === 0) {
    console.log("No candidate clips matched the provided filters.");
    return;
  }

  const existingKeys = await fetchExistingCacheKeys(candidates.map((c) => c.cacheKey));
  const missing = candidates.filter((c) => !existingKeys.has(c.cacheKey));

  const perDialect = new Map<DialectId, { total: number; cached: number; missing: number }>();
  for (const clip of candidates) {
    const entry = perDialect.get(clip.dialectId) ?? { total: 0, cached: 0, missing: 0 };
    entry.total += 1;
    if (existingKeys.has(clip.cacheKey)) entry.cached += 1;
    else entry.missing += 1;
    perDialect.set(clip.dialectId, entry);
  }

  for (const [dialectId, counts] of perDialect.entries()) {
    console.log(
      `  [${dialectId}] total=${counts.total} cached=${counts.cached} missing=${counts.missing}`
    );
  }
  const freeTierDays = missing.length > 0 ? Math.ceil(missing.length / 20) : 0;
  console.log(
    `Summary: ${candidates.length} unique clips | ${existingKeys.size} already cached | ${missing.length} missing` +
      (freeTierDays > 0
        ? ` (~${freeTierDays} day(s) at 20 uncached clips/day free tier, or instant with a billed key)`
        : "")
  );

  if (options.dryRun) {
    if (options.exportStaticDir) {
      await exportStaticPack(options.exportStaticDir, Array.from(existingKeys));
      return;
    }
    const preview = missing.slice(0, 10);
    if (preview.length > 0) {
      console.log("Sample missing clips (pass --run to synthesize):");
      for (const clip of preview) {
        console.log(`  - [${clip.dialectId}/${clip.source}] ${clip.label}: ${clip.textArabic}`);
      }
    }
    return;
  }

  if (missing.length === 0) {
    console.log("All selected clips are already cached. Nothing to synthesize.");
    return;
  }

  const batch = missing.slice(0, options.limit);
  console.log(`Synthesizing ${batch.length} of ${missing.length} missing clip(s)...`);

  let okCount = 0;
  let cachedCount = 0;
  let failCount = 0;

  // CLI-only offline static-asset generator: explicitly passes process.env.GEMINI_API_KEY.
  // The web app itself is pure BYOK and never reads GEMINI_API_KEY at runtime.
  const cliGeminiKey = process.env.GEMINI_API_KEY?.trim() || null;

  for (let i = 0; i < batch.length; i += 1) {
    const clip = batch[i]!;
    const result = await synthesizeArabicSpeech({
      userId: null,
      dialectId: clip.dialectId,
      textArabic: clip.textArabic,
      voiceName: clip.voiceName,
      apiKey: cliGeminiKey,
      keySource: cliGeminiKey ? "byok" : "none",
    });

    if (result.ok) {
      if (result.cached) cachedCount += 1;
      else okCount += 1;
      console.log(
        `  [${i + 1}/${batch.length}] ${result.cached ? "CACHE" : "OK"} (${result.modelUsed}) ${clip.dialectId}/${clip.label}`
      );
    } else {
      failCount += 1;
      console.error(
        `  [${i + 1}/${batch.length}] FAIL (${result.status}) ${clip.dialectId}/${clip.label}: ${result.error}`
      );
      if (result.quotaBlocked || result.status === 403 || result.status === 503) {
        console.error("Stopping early due to quota limit or missing GEMINI_API_KEY.");
        break;
      }
    }

    if (i < batch.length - 1 && options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  console.log(`Done: synthesized=${okCount} alreadyCached=${cachedCount} failed=${failCount}`);
  if (options.exportStaticDir) {
    const refreshedKeys = await fetchExistingCacheKeys(candidates.map((c) => c.cacheKey));
    await exportStaticPack(options.exportStaticDir, Array.from(refreshedKeys));
  }
  if (failCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("prewarm-tts failed:", err);
  process.exit(1);
});
