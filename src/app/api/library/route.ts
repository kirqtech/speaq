import { NextResponse } from "next/server";
import { and, asc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { READING_PASSAGES } from "@/data/passages";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  isPassageFluencyEligible,
  resolvePassageStrand,
} from "@/lib/curriculum/passage-coverage";
import { getPackForTrack, resolveTrackId } from "@/lib/languages/registry";
import type { PassageStrand } from "@/lib/types-curriculum";

const PASSAGE_STRAND_BY_ID = new Map<string, PassageStrand>(
  READING_PASSAGES.map((p) => [p.id, resolvePassageStrand(p.strand)])
);

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);
    const pack = getPackForTrack(dialectId);

    const db = getDb();

    const [passages, passageProg, verbs, rootsRaw, contrasts, unitLexCounts, userIntroducedRows] =
      await Promise.all([
        db
          .select()
          .from(schema.readingPassages)
          .where(eq(schema.readingPassages.dialectId, dialectId))
          .orderBy(asc(schema.readingPassages.difficulty), asc(schema.readingPassages.sortOrder)),
        db
          .select()
          .from(schema.userPassageProgress)
          .where(
            and(
              eq(schema.userPassageProgress.userId, user.id),
              eq(schema.userPassageProgress.dialectId, dialectId)
            )
          ),
        db
          .select()
          .from(schema.verbParadigms)
          .where(eq(schema.verbParadigms.dialectId, dialectId))
          .orderBy(asc(schema.verbParadigms.frequencyRank)),
        pack.features.hasMorphologyLab
          ? db
              .select({
                root: schema.lexemes.root,
                id: schema.lexemes.id,
                ar: schema.lexemes.arabicVoweled,
                plain: schema.lexemes.arabicPlain,
                tr: schema.lexemes.translit,
                en: schema.lexemes.translationEn,
                pos: schema.lexemes.pos,
              })
              .from(schema.lexemes)
              .where(
                and(eq(schema.lexemes.dialectId, dialectId), sql`${schema.lexemes.root} is not null`)
              )
              .orderBy(schema.lexemes.root, asc(schema.lexemes.frequencyRank))
          : Promise.resolve([]),
        pack.features.hasDialectContrast
          ? db.select().from(schema.contrastPairs).orderBy(asc(schema.contrastPairs.sortOrder))
          : Promise.resolve([]),
        db
          .select({
            unitId: schema.lexemes.unitId,
            total: sql<number>`count(*)::int`,
          })
          .from(schema.lexemes)
          .where(
            and(
              eq(schema.lexemes.dialectId, dialectId),
              isNotNull(schema.lexemes.unitId),
              eq(schema.lexemes.a1Tier, 1),
              ne(schema.lexemes.source, "ai_saved")
            )
          )
          .groupBy(schema.lexemes.unitId),
        db
          .select({
            unitId: schema.lexemes.unitId,
            introduced: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId})::int`,
          })
          .from(schema.userFsrsCards)
          .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
          .where(
            and(
              eq(schema.userFsrsCards.userId, user.id),
              eq(schema.userFsrsCards.dialectId, dialectId),
              eq(schema.lexemes.dialectId, dialectId),
              isNotNull(schema.userFsrsCards.lexemeId),
              isNotNull(schema.lexemes.unitId),
              eq(schema.lexemes.a1Tier, 1),
              ne(schema.lexemes.source, "ai_saved")
            )
          )
          .groupBy(schema.lexemes.unitId),
      ]);

    const introducedByUnit = new Map<string, number>();
    for (const row of userIntroducedRows) {
      if (row.unitId) introducedByUnit.set(row.unitId, row.introduced);
    }
    const introducedUnitIds = new Set<string>();
    for (const row of unitLexCounts) {
      if (!row.unitId || row.total <= 0) continue;
      if ((introducedByUnit.get(row.unitId) ?? 0) >= row.total) {
        introducedUnitIds.add(row.unitId);
      }
    }

    const progMap = new Map(passageProg.map((p) => [p.passageId, p]));

    // Group words into Root Families (only roots with 2+ related entries!)
    const rootBuckets = new Map<
      string,
      Array<{ id: string; ar: string; plain: string; tr: string; en: string; pos: string }>
    >();
    for (const r of rootsRaw) {
      if (!r.root) continue;
      const list = rootBuckets.get(r.root) ?? [];
      list.push({
        id: r.id,
        ar: r.ar,
        plain: r.plain,
        tr: r.tr[0] ?? "",
        en: r.en,
        pos: r.pos,
      });
      rootBuckets.set(r.root, list);
    }
    const rootFamilies = Array.from(rootBuckets.entries())
      .filter(([, members]) => members.length >= 2)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 48)
      .map(([root, members]) => ({ root, members }));

    return NextResponse.json({
      dialectId,
      passages: passages.map((p) => {
        const strand = PASSAGE_STRAND_BY_ID.get(p.id) ?? "input";
        return {
          ...p,
          strand,
          fluencyEligible: isPassageFluencyEligible(
            { strand, unitId: p.unitId },
            introducedUnitIds
          ),
          progress: progMap.get(p.id) ?? null,
        };
      }),
      verbs,
      rootFamilies,
      contrasts,
    });
  } catch (err) {
    console.error("library GET error:", err);
    return NextResponse.json({ error: "Failed to load library." }, { status: 500 });
  }
}
