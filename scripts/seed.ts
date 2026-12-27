import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { LANGUAGE_PACKS } from "../src/lib/languages/registry";
import type { CurriculumSeedBundle, LanguagePack } from "../src/lib/languages/types";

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
  console.log("Seeding Speaq (upsert mode — preserves all user progress)...");

  // 1. Registered dialects / tracks (with additive language_id and dir metadata)
  const dialectRows: Array<typeof schema.dialects.$inferInsert> = [];
  const loadedBundles: Array<{ pack: LanguagePack; bundle: CurriculumSeedBundle }> = [];

  for (const pack of LANGUAGE_PACKS) {
    for (const track of pack.tracks) {
      dialectRows.push({
        id: track.id,
        languageId: pack.id,
        dir: pack.dir,
        name: track.name,
        nativeName: track.nativeName,
        shortName: track.shortName,
        accentHex: track.accent,
        description: track.description,
        regionDefault: track.regionDefault,
        sortOrder: track.sortOrder,
      });
      const bundle = await pack.loadCurriculum(track.id);
      loadedBundles.push({ pack, bundle });
    }
  }

  await db
    .insert(schema.dialects)
    .values(dialectRows)
    .onConflictDoUpdate({
      target: schema.dialects.id,
      set: {
        languageId: sql`excluded.language_id`,
        dir: sql`excluded.dir`,
        name: sql`excluded.name`,
        nativeName: sql`excluded.native_name`,
        shortName: sql`excluded.short_name`,
        accentHex: sql`excluded.accent_hex`,
        description: sql`excluded.description`,
        regionDefault: sql`excluded.region_default`,
        sortOrder: sql`excluded.sort_order`,
      },
    });
  console.log(`  ✓ dialects: ${dialectRows.length}`);

  // 2. Units (two-phase unit_number shift prevents unique-index collisions when renumbering!)
  await db.execute(sql`UPDATE units SET unit_number = unit_number + 100 WHERE unit_number < 100`);
  const allUnits = loadedBundles.flatMap(({ bundle }) => bundle.units);
  await batchUpsert("units", allUnits, 25, (chunk) =>
    db
      .insert(schema.units)
      .values(chunk as Array<typeof schema.units.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.units.id,
        set: {
          unitNumber: sql`excluded.unit_number`,
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          subtitle: sql`excluded.subtitle`,
          cefrBand: sql`excluded.cefr_band`,
          goalSummary: sql`excluded.goal_summary`,
          icon: sql`excluded.icon`,
          isCheckpoint: sql`excluded.is_checkpoint`,
          sortOrder: sql`excluded.sort_order`,
        },
      })
  );

  // 3. Grammar Notes
  const allGrammar = loadedBundles.flatMap(({ bundle }) => bundle.grammarNotes);
  await batchUpsert("grammar_notes", allGrammar, 25, (chunk) =>
    db
      .insert(schema.grammarNotes)
      .values(chunk as Array<typeof schema.grammarNotes.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.grammarNotes.id,
        set: {
          unitId: sql`excluded.unit_id`,
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          summary: sql`excluded.summary`,
          germanHook: sql`excluded.german_hook`,
          englishHook: sql`excluded.english_hook`,
          rules: sql`excluded.rules`,
          pitfalls: sql`excluded.pitfalls`,
          contrastOtherDialect: sql`excluded.contrast_other_dialect`,
          sortOrder: sql`excluded.sort_order`,
        },
      })
  );

  // 4. Skills
  const allSkills = loadedBundles.flatMap(({ bundle }) => bundle.skills);
  await batchUpsert("skills", allSkills, 50, (chunk) =>
    db
      .insert(schema.skills)
      .values(chunk as Array<typeof schema.skills.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.skills.id,
        set: {
          unitId: sql`excluded.unit_id`,
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          description: sql`excluded.description`,
          skillType: sql`excluded.skill_type`,
          stageCount: sql`excluded.stage_count`,
          targetLexemeCount: sql`excluded.target_lexeme_count`,
          grammarNoteId: sql`excluded.grammar_note_id`,
          sortOrder: sql`excluded.sort_order`,
        },
      })
  );
  await db.update(schema.skills).set({ stageCount: 5 }).where(sql`${schema.skills.stageCount} < 5`);

  // 5. Curated Tier-1 / Tier-2 Lexemes (normalized via each pack's scriptAdapter)
  const curatedLexemes = loadedBundles.flatMap(({ pack, bundle }) =>
    bundle.lexemes.map((raw) => {
      const l = raw as Record<string, unknown>;
      const arabicVoweled = String(l.arabicVoweled ?? "");
      const existingPlain = typeof l.arabicPlain === "string" ? l.arabicPlain : "";
      return {
        ...l,
        arabicPlain: existingPlain || pack.scriptAdapter.stripDiacritics(arabicVoweled),
      };
    })
  );

  await batchUpsert("curated lexemes", curatedLexemes, 60, (chunk) =>
    db
      .insert(schema.lexemes)
      .values(chunk as Array<typeof schema.lexemes.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.lexemes.id,
        set: {
          unitId: sql`excluded.unit_id`,
          skillId: sql`excluded.skill_id`,
          kind: sql`excluded.kind`,
          arabicVoweled: sql`excluded.arabic_voweled`,
          arabicPlain: sql`excluded.arabic_plain`,
          translit: sql`excluded.translit`,
          translationEn: sql`excluded.translation_en`,
          translationDe: sql`excluded.translation_de`,
          pos: sql`excluded.pos`,
          root: sql`excluded.root`,
          gender: sql`excluded.gender`,
          register: sql`excluded.register`,
          regionNote: sql`excluded.region_note`,
          grammarTag: sql`excluded.grammar_tag`,
          exampleAr: sql`excluded.example_ar`,
          examplePlain: sql`excluded.example_plain`,
          exampleTr: sql`excluded.example_tr`,
          exampleEn: sql`excluded.example_en`,
          literalGloss: sql`excluded.literal_gloss`,
          notes: sql`excluded.notes`,
          frequencyRank: sql`excluded.frequency_rank`,
          a1Tier: sql`excluded.a1_tier`,
        },
      })
  );

  // 6. Nateq Levantine Corpus (gated cleanly on packs with hasNateqSync)
  const shamiEntry = loadedBundles.find(
    ({ pack, bundle }) => pack.features.hasNateqSync && bundle.trackId === "shami"
  );
  if (shamiEntry) {
    const shamiPlainSet = new Set(
      shamiEntry.bundle.lexemes.map((raw) => {
        const l = raw as { arabicPlain?: string; arabicVoweled?: string };
        return (
          l.arabicPlain || shamiEntry.pack.scriptAdapter.stripDiacritics(l.arabicVoweled ?? "")
        );
      })
    );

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

      const existingNateqRows = await db
        .select({ arabicPlain: schema.lexemes.arabicPlain })
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, "shami"), eq(schema.lexemes.source, "nateq")));
      const existingNateqPlain = new Set(existingNateqRows.map((r) => r.arabicPlain));

      const dedupedNateq = rawNateq
        .filter((e) => !shamiPlainSet.has(e.arabicPlain) && !existingNateqPlain.has(e.arabicPlain))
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

      if (dedupedNateq.length > 0) {
        await batchUpsert("new nateq levantine corpus", dedupedNateq, 100, (chunk) =>
          db
            .insert(schema.lexemes)
            .values(chunk as Array<typeof schema.lexemes.$inferInsert>)
            .onConflictDoNothing()
        );
      } else {
        console.log("  ✓ nateq levantine corpus: already up to date");
      }
    } else {
      console.warn("  ! nateq-levantine.json missing — run npm run curriculum:import-nateq first");
    }
  }

  // 7. Verb Paradigms
  const allVerbs = loadedBundles.flatMap(({ bundle }) => bundle.verbs);
  await batchUpsert("verb_paradigms", allVerbs, 25, (chunk) =>
    db
      .insert(schema.verbParadigms)
      .values(chunk as Array<typeof schema.verbParadigms.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.verbParadigms.id,
        set: {
          unitId: sql`excluded.unit_id`,
          lexemeId: sql`excluded.lexeme_id`,
          lemmaAr: sql`excluded.lemma_ar`,
          lemmaPlain: sql`excluded.lemma_plain`,
          root: sql`excluded.root`,
          meaningEn: sql`excluded.meaning_en`,
          meaningDe: sql`excluded.meaning_de`,
          verbClass: sql`excluded.verb_class`,
          frequencyRank: sql`excluded.frequency_rank`,
          conjugations: sql`excluded.conjugations`,
          notes: sql`excluded.notes`,
        },
      })
  );

  // 8. Scenarios
  const allScenarios = loadedBundles.flatMap(({ bundle }) => bundle.scenarios);
  await batchUpsert("scenarios", allScenarios, 15, (chunk) =>
    db
      .insert(schema.scenarios)
      .values(chunk as Array<typeof schema.scenarios.$inferInsert>)
      .onConflictDoUpdate({
        target: schema.scenarios.id,
        set: {
          unitId: sql`excluded.unit_id`,
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          setting: sql`excluded.setting`,
          difficulty: sql`excluded.difficulty`,
          objective: sql`excluded.objective`,
          roleplayPrompt: sql`excluded.roleplay_prompt`,
          turns: sql`excluded.turns`,
          vocabFocus: sql`excluded.vocab_focus`,
          sortOrder: sql`excluded.sort_order`,
        },
      })
  );

  // 9. Contrast Pairs (deduplicated across sibling dialect bundles)
  const seenContrastIds = new Set<string>();
  const allContrastPairs: Array<Record<string, unknown>> = [];
  for (const { bundle } of loadedBundles) {
    for (const pair of bundle.contrastPairs ?? []) {
      const id = String(pair.id ?? "");
      if (!id || seenContrastIds.has(id)) continue;
      seenContrastIds.add(id);
      allContrastPairs.push(pair);
    }
  }
  if (allContrastPairs.length > 0) {
    await batchUpsert("contrast_pairs", allContrastPairs, 40, (chunk) =>
      db
        .insert(schema.contrastPairs)
        .values(chunk as Array<typeof schema.contrastPairs.$inferInsert>)
        .onConflictDoUpdate({
          target: schema.contrastPairs.id,
          set: {
            concept: sql`excluded.concept`,
            category: sql`excluded.category`,
            shamiAr: sql`excluded.shami_ar`,
            shamiPlain: sql`excluded.shami_plain`,
            shamiTr: sql`excluded.shami_tr`,
            algerianAr: sql`excluded.algerian_ar`,
            algerianPlain: sql`excluded.algerian_plain`,
            algerianTr: sql`excluded.algerian_tr`,
            english: sql`excluded.english`,
            german: sql`excluded.german`,
            trapNote: sql`excluded.trap_note`,
            sortOrder: sql`excluded.sort_order`,
          },
        })
    );
  }

  // 10. Morphology Drills
  const allMorphology = loadedBundles.flatMap(({ bundle }) => bundle.morphologyDrills ?? []);
  if (allMorphology.length > 0) {
    await batchUpsert("morphology_drills", allMorphology, 40, (chunk) =>
      db
        .insert(schema.morphologyDrills)
        .values(chunk as Array<typeof schema.morphologyDrills.$inferInsert>)
        .onConflictDoUpdate({
          target: schema.morphologyDrills.id,
          set: {
            unitId: sql`excluded.unit_id`,
            skillId: sql`excluded.skill_id`,
            drillKind: sql`excluded.drill_kind`,
            root: sql`excluded.root`,
            promptEn: sql`excluded.prompt_en`,
            germanTip: sql`excluded.german_tip`,
            memoryTip: sql`COALESCE(excluded.memory_tip, morphology_drills.memory_tip)`,
            stemAr: sql`excluded.stem_ar`,
            morphemes: sql`excluded.morphemes`,
            distractors: sql`excluded.distractors`,
            resultAr: sql`excluded.result_ar`,
            resultPlain: sql`excluded.result_plain`,
            resultTr: sql`excluded.result_tr`,
            explanation: sql`excluded.explanation`,
            errorTagTarget: sql`excluded.error_tag_target`,
            sortOrder: sql`excluded.sort_order`,
          },
        })
    );
  }

  // 11. Graded Reading Passages
  const allPassages = loadedBundles.flatMap(({ bundle }) => bundle.readingPassages ?? []);
  if (allPassages.length > 0) {
    await batchUpsert("reading_passages", allPassages, 15, (chunk) =>
      db
        .insert(schema.readingPassages)
        .values(chunk as Array<typeof schema.readingPassages.$inferInsert>)
        .onConflictDoUpdate({
          target: schema.readingPassages.id,
          set: {
            unitId: sql`excluded.unit_id`,
            slug: sql`excluded.slug`,
            title: sql`excluded.title`,
            format: sql`excluded.format`,
            cefrBand: sql`excluded.cefr_band`,
            difficulty: sql`excluded.difficulty`,
            culturalNote: sql`excluded.cultural_note`,
            germanNote: sql`excluded.german_note`,
            lines: sql`excluded.lines`,
            questions: sql`excluded.questions`,
            sortOrder: sql`excluded.sort_order`,
          },
        })
    );
  }

  // 12. Backfill roots on lexemes linked to verb paradigms
  let rootsLinked = 0;
  for (const rawVerb of allVerbs) {
    const v = rawVerb as { root?: string | null; lexemeId?: string | null };
    if (!v.root || !v.lexemeId) continue;
    await db
      .update(schema.lexemes)
      .set({ root: v.root })
      .where(and(eq(schema.lexemes.id, v.lexemeId), sql`${schema.lexemes.root} is null`));
    rootsLinked += 1;
  }
  console.log(`  ✓ verb roots backfilled: ${rootsLinked}`);

  console.log("Done seeding Speaq.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
