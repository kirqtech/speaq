import { NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { getPackForTrack, resolveTrackId } from "@/lib/languages/registry";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);
    const pack = getPackForTrack(dialectId);

    const db = getDb();

    const [passages, passageProg, verbs, rootsRaw, contrasts] = await Promise.all([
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
            .where(and(eq(schema.lexemes.dialectId, dialectId), sql`${schema.lexemes.root} is not null`))
            .orderBy(schema.lexemes.root, asc(schema.lexemes.frequencyRank))
        : Promise.resolve([]),
      pack.features.hasDialectContrast
        ? db.select().from(schema.contrastPairs).orderBy(asc(schema.contrastPairs.sortOrder))
        : Promise.resolve([]),
    ]);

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
      passages: passages.map((p) => ({
        ...p,
        progress: progMap.get(p.id) ?? null,
      })),
      verbs,
      rootFamilies,
      contrasts,
    });
  } catch (err) {
    console.error("library GET error:", err);
    return NextResponse.json({ error: "Failed to load library." }, { status: 500 });
  }
}
