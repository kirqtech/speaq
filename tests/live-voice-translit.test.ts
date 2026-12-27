import { describe, expect, it } from "vitest";
import {
  hasNonLatinText,
  isNonLatinTrack,
  transliterateArabicLive,
  transliterateBulgarianLive,
  transliterateLiveText,
} from "@/lib/transliteration/live";

describe("live voice non-Latin track detection", () => {
  it("flags Arabic and Bulgarian tracks as non-Latin and German/Lithuanian as Latin", () => {
    expect(isNonLatinTrack("algerian")).toBe(true);
    expect(isNonLatinTrack("shami")).toBe(true);
    expect(isNonLatinTrack("bulgarian")).toBe(true);
    expect(isNonLatinTrack("german")).toBe(false);
    expect(isNonLatinTrack("lithuanian")).toBe(false);
  });

  it("detects whether a live utterance actually contains non-Latin script", () => {
    expect(hasNonLatinText("واش راك؟", "algerian")).toBe(true);
    expect(hasNonLatinText("That means how are you!", "algerian")).toBe(false);
    expect(hasNonLatinText("Здравей, как си?", "bulgarian")).toBe(true);
    expect(hasNonLatinText("Hello there!", "bulgarian")).toBe(false);
    expect(hasNonLatinText("Hallo, wie geht's?", "german")).toBe(false);
    expect(transliterateLiveText("Hallo, wie geht's?", "german")).toBeNull();
    expect(transliterateLiveText("Kaip sekasi?", "lithuanian")).toBeNull();
  });
});

describe("Bulgarian live transliteration (2009 streamlined romanization)", () => {
  it("transliterates all distinctive Cyrillic letters accurately", () => {
    expect(transliterateBulgarianLive("абвгдежзийклмнопрстуфхцчшщъьюя")).toBe(
      "abvgdezhziyklmnoprstufhtschshshtayyuya"
    );
  });

  it("preserves casing including title case and ALL CAPS words", () => {
    expect(transliterateBulgarianLive("Здравей, София!")).toBe("Zdravey, Sofiya!");
    expect(transliterateBulgarianLive("Ще искам едно кафе.")).toBe("Shte iskam edno kafe.");
    expect(transliterateBulgarianLive("ЩАСТИЕ")).toBe("SHTASTIE");
    expect(transliterateBulgarianLive("Благодаря ви много!")).toBe("Blagodarya vi mnogo!");
  });

  it("strips combining acute stress marks before transliterating", () => {
    expect(transliterateBulgarianLive("кафе\u0301, мо\u0301ля")).toBe("kafe, molya");
  });

  it("returns Bulgarian transliteration via transliterateLiveText", () => {
    expect(transliterateLiveText("Как се казва това?", "bulgarian")).toBe(
      "Kak se kazva tova?"
    );
  });
});

describe("Arabic live transliteration (Algerian Darja & Shami)", () => {
  it("transliterates common unvoweled Algerian Darja utterances with punctuation preserved", () => {
    const out = transliterateArabicLive("واش راك اليوم؟ قهوة بلا سكر!", "algerian");
    expect(out).toBe("wash rak il-youm? qahwa bala sukkar!");
  });

  it("transliterates common unvoweled Shami utterances", () => {
    const out = transliterateArabicLive("مرحبا! شو بدك تشرب هلق؟", "shami");
    expect(out).toContain("mar7aba!");
    expect(out).toContain("shu");
    expect(out).toContain("baddak");
    expect(out).toContain("halla2?");
  });

  it("handles voweled Arabic, harakat, emphatic/throat letters, and sun-letter assimilation", () => {
    expect(transliterateArabicLive("الشَّمْس", "shami")).toBe("ish-shams");
    expect(transliterateArabicLive("الدَّار", "algerian")).toBe("d-daar");
    expect(transliterateArabicLive("خَبَر غَرِيب حُلْو", "shami")).toContain("kh");
    expect(transliterateArabicLive("خَبَر غَرِيب حُلْو", "shami")).toContain("gh");
    expect(transliterateArabicLive("خَبَر غَرِيب حُلْو", "shami")).toContain("7");
    expect(transliterateArabicLive("عَمِّي ذَهَب ثَلْج", "shami")).toContain("3");
    expect(transliterateArabicLive("عَمِّي ذَهَب ثَلْج", "shami")).toContain("dh");
    expect(transliterateArabicLive("عَمِّي ذَهَب ثَلْج", "shami")).toContain("th");
  });

  it("preserves inline English rescue text while transliterating Arabic words", () => {
    const out = transliterateLiveText("قهوة means coffee — مرحبا!", "algerian");
    expect(out).toBe("qahwa means coffee — mar7aba!");
  });

  it("returns null for pure English rescue turns in Arabic tracks", () => {
    expect(transliterateLiveText("That means I want water.", "shami")).toBeNull();
  });
});
