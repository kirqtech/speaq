import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { inArray } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import type { DialectId } from "../src/db/schema";
import { ALGERIAN_LEXEMES } from "../src/data/algerian/lexemes";
import { ALGERIAN_SCENARIOS } from "../src/data/algerian/scenarios";
import { SHAMI_LEXEMES } from "../src/data/shami/lexemes";
import { SHAMI_SCENARIOS } from "../src/data/shami/scenarios";
import { getMinimalPairsForDialect } from "../src/lib/arabic/minimal-pairs";
import {
  buildTtsCacheKey,
  defaultVoiceForDialect,
  normalizeTtsText,
  synthesizeArabicSpeech,
} from "../src/lib/ai/tts";

type DialectFilter = DialectId | "all";

interface CliOptions {
  dialect: DialectFilter;
  tier: number | null; // null = all tiers
  includeExamples: boolean;
  includeScenarios: boolean;
  includeMinimalPairs: boolean;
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

function parseArgs(argv: string[]): CliOptions {
  let dialect: DialectFilter = "all";
  let tier: number | null = 1;
  let includeExamples = false;
  let includeScenarios = false;
  let includeMinimalPairs = false;
  let limit = 25;
  let delayMs = 400;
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
    } else if (arg === "--include-examples") {
      includeExamples = true;
    } else if (arg === "--include-scenarios") {
      includeScenarios = true;
    } else if (arg === "--include-minimal-pairs") {
      includeMinimalPairs = true;
    } else if (arg.startsWith("--limit=")) {
      limit = parsePositiveInt(arg.slice("--limit=".length), 25);
    } else if (arg.startsWith("--delay-ms=")) {
      delayMs = parsePositiveInt(arg.slice("--delay-ms=".length), 400);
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
          "  --include-examples            (also include lexeme exampleAr sentences)",
          "  --include-scenarios           (also include scenario turn lines)",
          "  --include-minimal-pairs       (also include minimal-pair a/b sides)",
          "  --limit=25                    (max uncached clips to generate in --run mode)",
          "  --delay-ms=400                (delay between API calls in ms)",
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
    includeExamples,
    includeScenarios,
    includeMinimalPairs,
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
    const lexemes = dialectId === "algerian" ? ALGERIAN_LEXEMES : SHAMI_LEXEMES;
    const filteredLexemes = lexemes.filter((lex) =>
      options.tier === null ? true : (lex.a1Tier ?? 1) <= options.tier
    );

    for (const lex of filteredLexemes) {
      add(dialectId, lex.arabicVoweled, "lexeme", lex.id);
      if (options.includeExamples && lex.exampleAr) {
        add(dialectId, lex.exampleAr, "example", `${lex.id}:ex`);
      }
    }

    if (options.includeScenarios) {
      const scenarios = dialectId === "algerian" ? ALGERIAN_SCENARIOS : SHAMI_SCENARIOS;
      for (const sc of scenarios) {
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

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const candidates = collectCandidates(options);

  console.log(
    `Prewarm TTS (${options.dryRun ? "DRY RUN" : "LIVE RUN"}) — dialect=${options.dialect} tier=${options.tier ?? "all"} examples=${options.includeExamples} scenarios=${options.includeScenarios} minimalPairs=${options.includeMinimalPairs} limit=${options.limit} delayMs=${options.delayMs}`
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
  console.log(
    `Summary: ${candidates.length} unique clips | ${existingKeys.size} already cached | ${missing.length} missing`
  );

  if (options.dryRun) {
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

  for (let i = 0; i < batch.length; i += 1) {
    const clip = batch[i]!;
    const result = await synthesizeArabicSpeech({
      userId: null,
      dialectId: clip.dialectId,
      textArabic: clip.textArabic,
      voiceName: clip.voiceName,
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
      if (result.quotaBlocked || result.status === 503) {
        console.error("Stopping early due to quota limit or missing GEMINI_API_KEY.");
        break;
      }
    }

    if (i < batch.length - 1 && options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  console.log(`Done: synthesized=${okCount} alreadyCached=${cachedCount} failed=${failCount}`);
  if (failCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("prewarm-tts failed:", err);
  process.exit(1);
});
