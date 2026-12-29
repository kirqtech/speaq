import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { inArray } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import {
  audioExtForMimeType,
  synthesizeArabicSpeech,
  type StaticTtsManifest,
} from "../src/lib/ai/tts";
import {
  collectPrewarmCandidates,
  formatBytes,
  formatPrewarmUsage,
  parsePrewarmArgs,
  summarizePrewarmCandidates,
} from "../src/lib/audio/prewarm";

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
  await fs.writeFile(
    path.join(absOut, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
  );
  console.log(`Exported ${exported} cached clip(s) + manifest.json to ${absOut}`);
  console.log(
    "Serve locally from public/audio/tts or upload this folder to R2/S3/CDN and set TTS_STATIC_BASE_URL."
  );
}

async function main() {
  const options = parsePrewarmArgs(process.argv.slice(2));
  if (options.help) {
    console.log(formatPrewarmUsage());
    return;
  }

  const candidates = await collectPrewarmCandidates(options);
  const unitsLabel = options.units ? options.units.join(",") : "all";
  const modeLabel =
    options.exportStaticDir && options.dryRun
      ? "EXPORT ONLY"
      : options.dryRun
        ? "DRY RUN"
        : "LIVE RUN";

  console.log(
    `Prewarm TTS (${modeLabel}) — dialect=${options.dialect} tier=${options.tier ?? "all"} units=${unitsLabel} examples=${options.includeExamples} scenarios=${options.includeScenarios} minimalPairs=${options.includeMinimalPairs} limit=${options.limit} delayMs=${options.delayMs}`
  );

  if (candidates.length === 0) {
    console.log("No candidate clips matched the provided filters.");
    return;
  }

  let existingKeys = new Set<string>();
  let checkedCache = false;
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

  if (hasDatabaseUrl) {
    try {
      existingKeys = await fetchExistingCacheKeys(candidates.map((c) => c.cacheKey));
      checkedCache = true;
    } catch (err) {
      if (!options.dryRun || options.exportStaticDir) {
        throw err;
      }
      console.warn(
        `Warning: could not query tts_audio_cache during dry run (${err instanceof Error ? err.message : String(err)}). Showing offline plan.`
      );
    }
  } else if (options.exportStaticDir || !options.dryRun) {
    throw new Error("DATABASE_URL is required for --run or --export-static.");
  } else {
    console.log("Note: DATABASE_URL not set — skipping cache lookup (offline dry run).");
  }

  const summary = summarizePrewarmCandidates(candidates, existingKeys);
  for (const track of summary.perTrack) {
    const cacheInfo = checkedCache
      ? `cached=${track.cached} missing=${track.missing}`
      : "cache=unknown";
    console.log(
      `  [${track.dialectId}] total=${track.total} ${cacheInfo} estSize=${formatBytes(track.estimatedBytes)}`
    );
  }

  const cacheSummary = checkedCache
    ? `${summary.cached} already cached | ${summary.missing} missing`
    : "cache lookup skipped (no DB)";
  console.log(
    `Summary: ${summary.total} unique clips | ${cacheSummary} | estSize=${formatBytes(summary.estimatedTotalBytes)}` +
      (checkedCache && summary.missing > 0
        ? ` | estMissing=${formatBytes(summary.estimatedMissingBytes)} (~${summary.freeTierDays} day(s) at 20 uncached clips/day free tier, or instant with a billed key)`
        : "")
  );

  const missing = candidates.filter((c) => !existingKeys.has(c.cacheKey));

  if (options.dryRun) {
    if (options.exportStaticDir) {
      await exportStaticPack(options.exportStaticDir, Array.from(existingKeys));
      return;
    }
    const preview = missing.slice(0, 10);
    if (preview.length > 0) {
      console.log("Sample clips (pass --run to synthesize into tts_audio_cache):");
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
