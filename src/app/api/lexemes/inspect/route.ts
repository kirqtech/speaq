import { NextResponse } from "next/server";
import { and, eq, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { resolveTrackId } from "@/lib/languages/registry";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

function candidateStems(word: string): string[] {
  const clean = stripArabicDiacritics(word).replace(/[،؛؟,.!?()«»"':—–]/g, "").trim();
  if (!clean) return [];
  const out = new Set<string>([clean]);

  // Normalize alef/hamza/ya/ta-marbuta variants
  const norm = clean
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
  out.add(norm);

  const addVariants = (base: string) => {
    if (!base || base.length < 2) return;
    out.add(base);
    // Strip common prefixes (def article, prepositions, conjunctions, verb prefixes)
    for (const pfx of ["وال", "بال", "عال", "لل", "ال", "ما", "و", "ب", "ف", "ل", "ن", "ي", "ت", "م"]) {
      if (base.startsWith(pfx) && base.length - pfx.length >= 3) {
        out.add(base.slice(pfx.length));
      }
    }
    // Strip common trailing pronouns/negation/tanween alif/plural
    for (const sfx of ["كم", "كن", "هم", "هن", "ها", "ني", "نا", "وا", "ون", "ين", "ات", "ا", "ك", "ه", "ي", "ش"]) {
      if (base.endsWith(sfx) && base.length - sfx.length >= 3) {
        out.add(base.slice(0, -sfx.length));
      }
    }
    // Circumfix negation + verb prefix combo (e.g. ما نعرفش -> عرف)
    if (base.startsWith("ما") && base.endsWith("ش") && base.length >= 5) {
      const inner = base.slice(2, -1);
      out.add(inner);
      if (/^[نتيب]/.test(inner) && inner.length >= 4) out.add(inner.slice(1));
    }
  };

  addVariants(clean);
  addVariants(norm);
  // Also strip leading prefix then trailing suffix (e.g. يخدمك -> خدم)
  const snapshot = Array.from(out);
  for (const s of snapshot) {
    if (s.length >= 4) addVariants(s);
  }
  return Array.from(out).filter((s) => s.length >= 2).slice(0, 20);
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const rawWord = searchParams.get("q") ?? "";
    const dialectId = resolveTrackId(searchParams.get("dialect"));
    const stems = candidateStems(rawWord);

    if (!stems.length) {
      return NextResponse.json({ query: rawWord, primary: null, matches: [], rootSiblings: [], verb: null, contrasts: [], fsrsTracks: [] });
    }

    const db = getDb();
    const arrayLit = sql`ARRAY[${sql.join(stems.map((s) => sql`${s}`), sql`, `)}]::text[]`;
    const coreStem = stems.sort((a, b) => a.length - b.length).find((s) => s.length >= 3) ?? stems[0]!;

    const exactMatches = await db
      .select()
      .from(schema.lexemes)
      .where(
        and(
          eq(schema.lexemes.dialectId, dialectId),
          or(
            sql`${schema.lexemes.arabicPlain} = ANY(${arrayLit})`,
            sql`regexp_replace(regexp_replace(${schema.lexemes.arabicPlain}, '[أإآٱ]', 'ا', 'g'), 'ة$', 'ه') = ANY(${arrayLit})`,
            sql`${schema.lexemes.arabicPlain} ILIKE ${"%" + coreStem + "%"}`
          )
        )
      )
      .orderBy(
        sql`CASE WHEN ${schema.lexemes.arabicPlain} = ANY(${arrayLit}) THEN 0 ELSE 1 END`,
        schema.lexemes.a1Tier,
        sql`length(${schema.lexemes.arabicPlain})`,
        schema.lexemes.frequencyRank
      )
      .limit(6);

    const primary = exactMatches[0] ?? null;

    let rootSiblings: Array<typeof schema.lexemes.$inferSelect> = [];
    if (primary?.root) {
      rootSiblings = await db
        .select()
        .from(schema.lexemes)
        .where(
          and(
            eq(schema.lexemes.dialectId, dialectId),
            eq(schema.lexemes.root, primary.root),
            sql`${schema.lexemes.id} != ${primary.id}`
          )
        )
        .orderBy(schema.lexemes.frequencyRank)
        .limit(8);
    }

    let verb: typeof schema.verbParadigms.$inferSelect | null = null;
    if (primary) {
      const verbRows = await db
        .select()
        .from(schema.verbParadigms)
        .where(
          and(
            eq(schema.verbParadigms.dialectId, dialectId),
            or(
              eq(schema.verbParadigms.lexemeId, primary.id),
              eq(schema.verbParadigms.lemmaPlain, primary.arabicPlain),
              ...(primary.root ? [eq(schema.verbParadigms.root, primary.root)] : [])
            )
          )
        )
        .limit(1);
      verb = verbRows[0] ?? null;
    }

    const contrastCol = dialectId === "shami" ? schema.contrastPairs.shamiPlain : schema.contrastPairs.algerianPlain;
    const contrasts = await db
      .select()
      .from(schema.contrastPairs)
      .where(sql`${contrastCol} ILIKE ${"%" + coreStem + "%"}`)
      .limit(3);

    let fsrsTracks: Array<{ skill: string; stability: number; reps: number; lapses: number; harakatStage: number }> = [];
    if (primary) {
      fsrsTracks = await db
        .select({
          skill: schema.userFsrsCards.skill,
          stability: schema.userFsrsCards.stability,
          reps: schema.userFsrsCards.reps,
          lapses: schema.userFsrsCards.lapses,
          harakatStage: schema.userFsrsCards.harakatStage,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.lexemeId, primary.id)
          )
        );
    }

    return NextResponse.json({
      query: rawWord,
      dialectId,
      primary,
      matches: exactMatches,
      rootSiblings,
      verb,
      contrasts,
      fsrsTracks,
    });
  } catch (err) {
    console.error("lexemes/inspect error:", err);
    return NextResponse.json({ error: "Inspect failed." }, { status: 500 });
  }
}
