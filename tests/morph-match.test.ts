import { describe, expect, it } from "vitest";
import { buildKnownLexicon, matchKnownToken } from "@/lib/curriculum/morph-match";

function makeLexicon() {
  return buildKnownLexicon(
    [
      { arabicPlain: "قهوة" },
      { arabicPlain: "دار" },
      { arabicPlain: "خدمة" },
      { arabicPlain: "مفتاح" },
      { arabicPlain: "طوموبيل" },
      { arabicPlain: "موجود" },
      { arabicPlain: "ساكن" },
      { arabicPlain: "كبير" },
      { arabicPlain: "ساعة" },
      { arabicPlain: "عند" },
      { arabicPlain: "في" },
      { arabicPlain: "مع" },
      { arabicPlain: "على" },
      { arabicPlain: "من" },
      { arabicPlain: "لا" },
      { arabicPlain: "ما" },
      { arabicPlain: "هو" },
    ],
    [
      {
        lemmaPlain: "راح",
        conjugations: {
          past: {
            ana: { plain: "رحت" },
            entu: { plain: "رحتو" },
          },
          present: {
            ana: { plain: "نروح" },
          },
        },
      },
      {
        lemmaPlain: "مد",
        conjugations: {
          past: {
            ana: { plain: "مديت" },
          },
        },
      },
      {
        lemmaPlain: "سحق",
        conjugations: {
          present: {
            enta: { plain: "تسحق" },
          },
        },
      },
    ]
  );
}

describe("morphology-aware i+1 matcher", () => {
  const lexicon = makeLexicon();

  it("matches exact introduced lexemes", () => {
    const res = matchKnownToken("قهوة", lexicon);
    expect(res.matched).toBe(true);
    expect(res.kind).toBe("exact");
  });

  it("matches conjugated forms of introduced verbs", () => {
    const res = matchKnownToken("رحتو", lexicon);
    expect(res.matched).toBe(true);
    expect(res.kind).toBe("verb_form");
    expect(res.matchedBase).toBe("رحتو");
  });

  it("matches Arabic proclitics on introduced stems", () => {
    expect(matchKnownToken("القهوة", lexicon).matched).toBe(true);
    expect(matchKnownToken("والطوموبيل", lexicon).matched).toBe(true);
    expect(matchKnownToken("بالدار", lexicon).matched).toBe(true);
    expect(matchKnownToken("للمفتاح", lexicon).matched).toBe(true);
    expect(matchKnownToken("فالمفتاح", lexicon).matched).toBe(true);
    expect(matchKnownToken("ولا", lexicon).matched).toBe(true);
    expect(matchKnownToken("وهو", lexicon).matched).toBe(true);
    expect(matchKnownToken("وما", lexicon).matched).toBe(true);
  });

  it("matches Darja circumfix negation ما...ش and trailing -ش", () => {
    expect(matchKnownToken("رحتوش", lexicon).matched).toBe(true);
    expect(matchKnownToken("مارحتش", lexicon).matched).toBe(true);
    expect(matchKnownToken("مانروحش", lexicon).matched).toBe(true);
    expect(matchKnownToken("ماعنديش", lexicon).matched).toBe(true);
    expect(matchKnownToken("عنديش", lexicon).matched).toBe(true);
  });

  it("matches possessive/object enclitics and ta-marbuta construct state", () => {
    expect(matchKnownToken("دارو", lexicon).matched).toBe(true);
    expect(matchKnownToken("دارك", lexicon).matched).toBe(true);
    expect(matchKnownToken("دارنا", lexicon).matched).toBe(true);
    expect(matchKnownToken("خدمتي", lexicon).matched).toBe(true);
    expect(matchKnownToken("خدمتك", lexicon).matched).toBe(true);
    expect(matchKnownToken("مديتهم", lexicon).matched).toBe(true);
    expect(matchKnownToken("تسحقهم", lexicon).matched).toBe(true);
  });

  it("matches preposition + pronoun clitics only when preposition is introduced", () => {
    expect(matchKnownToken("فيه", lexicon).matched).toBe(true);
    expect(matchKnownToken("فيها", lexicon).matched).toBe(true);
    expect(matchKnownToken("معاك", lexicon).matched).toBe(true);
    expect(matchKnownToken("عليك", lexicon).matched).toBe(true);
    expect(matchKnownToken("منو", lexicon).matched).toBe(true);

    const noPrepLexicon = buildKnownLexicon([{ arabicPlain: "قهوة" }]);
    expect(matchKnownToken("فيه", noPrepLexicon).matched).toBe(false);
    expect(matchKnownToken("معاك", noPrepLexicon).matched).toBe(false);
  });

  it("matches indirect-object (dative) and DO+IO enclitics on introduced verbs", () => {
    const verbLex = buildKnownLexicon(
      [{ arabicPlain: "علابالي" }],
      [
        {
          lemmaPlain: "بعث",
          conjugations: {
            past: { ana: { plain: "بعت" } },
            present: { ana: { plain: "نبعت" }, huwwe: { plain: "يبعت" } },
          },
        },
        {
          lemmaPlain: "جاب",
          conjugations: {
            imperative: { enta: { plain: "جيب" } },
          },
        },
        {
          lemmaPlain: "رجع",
          conjugations: {
            present: { ana: { plain: "نرجع" } },
          },
        },
      ]
    );
    expect(matchKnownToken("نبعتلك", verbLex).matched).toBe(true);
    expect(matchKnownToken("نبعتهالك", verbLex).matched).toBe(true);
    expect(matchKnownToken("ونبعتلك", verbLex).matched).toBe(true);
    expect(matchKnownToken("يبعتلي", verbLex).matched).toBe(true);
    expect(matchKnownToken("جيبهملي", verbLex).matched).toBe(true);
    expect(matchKnownToken("نرجعلك", verbLex).matched).toBe(true);
    expect(matchKnownToken("وماعلاباليش", verbLex).matched).toBe(true);
    // Unintroduced verb with dative/DO+IO enclitic MUST stay unseen
    expect(matchKnownToken("نعيطهالك", verbLex).matched).toBe(false);
    expect(matchKnownToken("يقولولك", verbLex).matched).toBe(false);
  });

  it("matches regular feminine and plural inflections of introduced words", () => {
    expect(matchKnownToken("موجودة", lexicon).matched).toBe(true);
    expect(matchKnownToken("موجودين", lexicon).matched).toBe(true);
    expect(matchKnownToken("ساكنين", lexicon).matched).toBe(true);
    expect(matchKnownToken("كبيرة", lexicon).matched).toBe(true);
    expect(matchKnownToken("ساعات", lexicon).matched).toBe(true);
  });

  it("rejects genuinely unknown words and unintroduced roots", () => {
    // Completely unintroduced words
    expect(matchKnownToken("شومبر", lexicon).matched).toBe(false);
    expect(matchKnownToken("السبالة", lexicon).matched).toBe(false);
    expect(matchKnownToken("الكوزينة", lexicon).matched).toBe(false);
    expect(matchKnownToken("بجاية", lexicon).matched).toBe(false);
    expect(matchKnownToken("شارجيت", lexicon).matched).toBe(false);
    expect(matchKnownToken("المشكل", lexicon).matched).toBe(false);
    expect(matchKnownToken("مطار", lexicon).matched).toBe(false);
    // Cliticized forms of unintroduced words MUST still be unseen
    expect(matchKnownToken("بالشومبر", lexicon).matched).toBe(false);
    expect(matchKnownToken("ومطاره", lexicon).matched).toBe(false);
    expect(matchKnownToken("ماشارجيتش", lexicon).matched).toBe(false);
  });

  it("does not over-match coincidental short stems", () => {
    const shortLex = buildKnownLexicon([{ arabicPlain: "با" }, { arabicPlain: "دم" }, { arabicPlain: "ش" }]);
    // Single-letter or 2-letter stems should not accept arbitrary single-letter affixes
    expect(matchKnownToken("بابا", shortLex).matched).toBe(false);
    expect(matchKnownToken("بدم", shortLex).matched).toBe(false);
    expect(matchKnownToken("دمك", shortLex).matched).toBe(false);
    expect(matchKnownToken("مش", shortLex).matched).toBe(false);
  });

  it("does not apply Darja negation -ش or 3ms -و when dialect is shami", () => {
    expect(matchKnownToken("رحتوش", lexicon, { dialect: "shami" }).matched).toBe(false);
    expect(matchKnownToken("دارو", lexicon, { dialect: "shami" }).matched).toBe(false);
  });
});
