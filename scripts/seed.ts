import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { getDb, schema } from "../src/db";
import { SHAMI_UNITS, SHAMI_GRAMMAR_NOTES, SHAMI_SKILLS } from "../src/data/shami/structure";
import { SHAMI_LEXEMES } from "../src/data/shami/lexemes";
import { SHAMI_VERBS } from "../src/data/shami/verbs";
import { SHAMI_SCENARIOS } from "../src/data/shami/scenarios";
import {
  ALGERIAN_UNITS,
  ALGERIAN_GRAMMAR_NOTES,
  ALGERIAN_SKILLS,
} from "../src/data/algerian/structure";
import { ALGERIAN_LEXEMES } from "../src/data/algerian/lexemes";
import { ALGERIAN_EXPANSION } from "../src/data/algerian/expansion";
import { ALGERIAN_VERBS } from "../src/data/algerian/verbs";
import { ALGERIAN_SCENARIOS } from "../src/data/algerian/scenarios";
import { CONTRAST_PAIRS } from "../src/data/contrast-pairs";
import { MORPHOLOGY_DRILLS } from "../src/data/morphology";
import { READING_PASSAGES } from "../src/data/passages";
import { stripArabicDiacritics } from "../src/lib/arabic/translit";
import { and, eq, sql } from "drizzle-orm";

async function batchUpsert<T>(
  label: string,
  rows: T[],
  batchSize: number,
  fn: (chunk: T[]) => Promise<unknown>
) {
  let done = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    await fn(chunk);
    done += chunk.length;
  }
  console.log(`  ✓ ${label}: ${done}`);
}

async function main() {
  const db = getDb();
  console.log("Seeding Speaq into Neon Postgres...");

  // 1. Dialects
  await db
    .insert(schema.dialects)
    .values([
      {
        id: "shami",
        name: "Shami (Levantine)",
        nativeName: "شامي",
        shortName: "Shami",
        accentHex: "#10b981",
        description: "Urban Levantine spoken Arabic across Damascus, Beirut, and Amman.",
        regionDefault: "Damascus / Beirut / Amman neutral",
        sortOrder: 1,
      },
      {
        id: "algerian",
        name: "Algerian Darja",
        nativeName: "دارجة",
        shortName: "Darja",
        accentHex: "#38bdf8",
        description: "Authentic Algiers/central spoken Algerian Darja.",
        regionDefault: "Algiers / Central",
        sortOrder: 2,
      },
    ])
    .onConflictDoNothing();
  console.log("  ✓ dialects: 2");

  // 2. Units
  const allUnits = [...SHAMI_UNITS, ...ALGERIAN_UNITS];
  await batchUpsert("units", allUnits, 25, (chunk) =>
    db
      .insert(schema.units)
      .values(chunk as Array<typeof schema.units.$inferInsert>)
      .onConflictDoNothing()
  );

  // 3. Grammar Notes
  const allGrammar = [...SHAMI_GRAMMAR_NOTES, ...ALGERIAN_GRAMMAR_NOTES];
  await batchUpsert("grammar_notes", allGrammar, 25, (chunk) =>
    db
      .insert(schema.grammarNotes)
      .values(chunk as Array<typeof schema.grammarNotes.$inferInsert>)
      .onConflictDoNothing()
  );

  // 4. Skills
  const allSkills = [...SHAMI_SKILLS, ...ALGERIAN_SKILLS];
  await batchUpsert("skills", allSkills, 50, (chunk) =>
    db
      .insert(schema.skills)
      .values(chunk as Array<typeof schema.skills.$inferInsert>)
      .onConflictDoNothing()
  );
  await db.update(schema.skills).set({ stageCount: 5 }).where(sql`${schema.skills.stageCount} < 5`);

  // 5. Curated Tier-1 / Tier-2 Lexemes
  const shamiPlainSet = new Set(
    SHAMI_LEXEMES.map((l) => l.arabicPlain || stripArabicDiacritics(l.arabicVoweled))
  );

  const curatedLexemes = [...SHAMI_LEXEMES, ...ALGERIAN_LEXEMES, ...ALGERIAN_EXPANSION].map((l) => ({
    ...l,
    arabicPlain: l.arabicPlain || stripArabicDiacritics(l.arabicVoweled),
  }));

  await batchUpsert("curated lexemes", curatedLexemes, 60, (chunk) =>
    db
      .insert(schema.lexemes)
      .values(chunk as Array<typeof schema.lexemes.$inferInsert>)
      .onConflictDoNothing()
  );

  // 6. Nateq Levantine Corpus (deduplicated against curated Shami Tier-1!)
  const nateqPath = path.resolve(process.cwd(), "src/data/generated/nateq-levantine.json");
  if (fs.existsSync(nateqPath)) {
    const rawNateq = JSON.parse(fs.readFileSync(nateqPath, "utf8")) as Array<{
      id: string;
      dialectId: "shami";
      kind: "word" | "phrase";
      arabicVoweled: string;
      arabicPlain: string;
      translit: string[];
      translationEn: string;
      pos: string;
      a1Tier: 2 | 3;
      frequencyRank: number;
      source: "nateq";
      nateqKey: string;
    }>;

    const dedupedNateq = rawNateq
      .filter((e) => !shamiPlainSet.has(e.arabicPlain))
      .map((e) => ({
        id: e.id,
        dialectId: "shami" as const,
        unitId: null,
        skillId: null,
        kind: e.kind,
        arabicVoweled: e.arabicVoweled,
        arabicPlain: e.arabicPlain,
        translit: e.translit,
        translationEn: e.translationEn,
        pos: e.pos,
        a1Tier: e.a1Tier,
        frequencyRank: e.frequencyRank,
        source: "nateq" as const,
        nateqKey: e.nateqKey,
      }));

    await batchUpsert("nateq levantine corpus", dedupedNateq, 100, (chunk) =>
      db
        .insert(schema.lexemes)
        .values(chunk as Array<typeof schema.lexemes.$inferInsert>)
        .onConflictDoNothing()
    );
  } else {
    console.warn("  ! nateq-levantine.json missing — run npm run curriculum:import-nateq first");
  }

  // 7. Verb Paradigms
  const allVerbs = [...SHAMI_VERBS, ...ALGERIAN_VERBS];
  await batchUpsert("verb_paradigms", allVerbs, 25, (chunk) =>
    db
      .insert(schema.verbParadigms)
      .values(chunk as Array<typeof schema.verbParadigms.$inferInsert>)
      .onConflictDoNothing()
  );

  // 8. Scenarios
  const allScenarios = [...SHAMI_SCENARIOS, ...ALGERIAN_SCENARIOS];
  await batchUpsert("scenarios", allScenarios, 15, (chunk) =>
    db
      .insert(schema.scenarios)
      .values(chunk as Array<typeof schema.scenarios.$inferInsert>)
      .onConflictDoNothing()
  );

  // 9. Contrast Pairs
  await batchUpsert("contrast_pairs", CONTRAST_PAIRS, 40, (chunk) =>
    db
      .insert(schema.contrastPairs)
      .values(chunk as Array<typeof schema.contrastPairs.$inferInsert>)
      .onConflictDoNothing()
  );

  // 10. Morphology Drills (Suffix Surgery, Negation Wrap, Prefix Conjugation, Root Families)
  await batchUpsert("morphology_drills", MORPHOLOGY_DRILLS, 40, (chunk) =>
    db
      .insert(schema.morphologyDrills)
      .values(chunk as Array<typeof schema.morphologyDrills.$inferInsert>)
      .onConflictDoNothing()
  );

  // 11. Graded Reading Passages (12 Shami + 12 Algerian Darja)
  await batchUpsert("reading_passages", READING_PASSAGES, 15, (chunk) =>
    db
      .insert(schema.readingPassages)
      .values(chunk as Array<typeof schema.readingPassages.$inferInsert>)
      .onConflictDoNothing()
  );

  // 12. Backfill roots on lexemes linked to verb paradigms so Root Explorer is richly connected!
  let rootsLinked = 0;
  for (const v of allVerbs) {
    if (!v.root) continue;
    const targetId = v.lexemeId ?? null;
    if (targetId) {
      await db
        .update(schema.lexemes)
        .set({ root: v.root })
        .where(and(eq(schema.lexemes.id, targetId), sql`${schema.lexemes.root} is null`));
      rootsLinked += 1;
    }
    await db
      .update(schema.lexemes)
      .set({ root: v.root })
      .where(
        and(
          eq(schema.lexemes.dialectId, v.dialectId),
          eq(schema.lexemes.arabicPlain, v.lemmaPlain),
          sql`${schema.lexemes.root} is null`
        )
      );
  }
  console.log(`  ✓ verb roots backfilled: ${rootsLinked}`);

  console.log("Done seeding Speaq.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
