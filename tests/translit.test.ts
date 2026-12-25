import { describe, expect, it } from "vitest";
import {
  applyHarakatStage,
  buildProgressiveHints,
  getArabiziLegend,
  matchArabiziInput,
  matchArabicScript,
  stripArabicDiacritics,
} from "@/lib/arabic/translit";

describe("Nateq transliteration, sun-letter & hint engine", () => {
  it("strips harakat and tatweel cleanly", () => {
    expect(stripArabicDiacritics("بِدِّي هَلَّق")).toBe("بدي هلق");
    expect(stripArabicDiacritics("مَا نَعْرَفْش")).toBe("ما نعرفش");
  });

  it("fades harakat across stages 0 -> 1 -> 2", () => {
    const vow = "كِتَابًا مَكْتُوبٌ";
    const plain = stripArabicDiacritics(vow);
    expect(applyHarakatStage(vow, plain, 0, "adaptive")).toBe(vow);
    expect(applyHarakatStage(vow, plain, 1, "adaptive")).not.toContain("\u064E");
    expect(applyHarakatStage(vow, plain, 2, "adaptive")).toBe(plain);
    expect(applyHarakatStage(vow, plain, 2, "full")).toBe(vow);
    expect(applyHarakatStage(vow, plain, 0, "plain")).toBe(plain);
  });

  it("accepts flexible Shami Arabizi spellings and notes soft folds", () => {
    expect(matchArabiziInput("بِدِّي", ["baddi", "beddi"], "baddi", "shami").complete).toBe(true);
    const undoubled = matchArabiziInput("بِدِّي", ["baddi", "beddi"], "badi", "shami");
    expect(undoubled.complete).toBe(true);
    expect(undoubled.softNote).toContain("doubled consonant");

    const emphatic = matchArabiziInput("صَبَاح", ["Sabaa7"], "sabaa7", "shami");
    expect(emphatic.complete).toBe(true);
    expect(emphatic.softNote).toContain("S");

    expect(matchArabiziInput("هَلَّق", ["halla2", "halla'"], "halla2", "shami").complete).toBe(true);
    expect(matchArabiziInput("هَلَّق", ["halla2", "halla'"], "hala", "shami").validPrefix).toBe(true);
  });

  it("handles sun-letter assimilation and multi-word phrases without DFS truncation", () => {
    expect(matchArabiziInput("الشَّمْس", ["ish-shams", "ash-shams"], "ish-shams", "shami").complete).toBe(true);
    expect(matchArabiziInput("النُّور", ["in-noor"], "in-noor", "shami").complete).toBe(true);
    expect(matchArabiziInput("صَبَاح النُّور", ["Sabaa7 in-noor"], "sabaa7 in-noor", "shami").complete).toBe(true);
  });

  it("builds progressive hints and targeted Arabizi digit legends", () => {
    const hints = buildProgressiveHints({ arabicVoweled: "صَبَاح النُّور", translit: "Sabaa7 in-noor", dialectId: "shami" });
    expect(hints.nudge).toContain("Sa");
    expect(hints.nudge).toContain("2 words");
    expect(hints.skeleton).not.toBe(hints.full);

    const legend = getArabiziLegend("صَبَاح الْخَيْر", "Sabaa7 il-kheer");
    expect(legend.some((e) => e.symbol === "7")).toBe(true);
    expect(legend.some((e) => e.symbol === "S")).toBe(true);
  });

  it("accepts Algerian Arabizi conventions (ch, ou, 9, g)", () => {
    expect(matchArabiziInput("شْحَال", ["ch7al", "sh7al"], "ch7al", "algerian").complete).toBe(true);
    expect(matchArabiziInput("رُوح", ["rou7", "ro7"], "rou7", "algerian").complete).toBe(true);
    expect(matchArabiziInput("قَهْوَة", ["9ahwa", "qahwa"], "9ahwa", "algerian").complete).toBe(true);
    expect(matchArabiziInput("قَال", ["gal", "9al", "qal"], "gal", "algerian").complete).toBe(true);
    expect(matchArabiziInput("بْخِير", ["bkhir", "b5ir", "bkhayr"], "bkhir", "algerian", undefined, true).complete).toBe(true);
  });

  it("matches Arabic script forgiving alif/hamza/ta-marbuta variants", () => {
    expect(matchArabicScript("إِسْم", "اسم").complete).toBe(true);
    expect(matchArabicScript("قَهْوِة", "قهوه").complete).toBe(true);
    expect(matchArabicScript("كِتَابًا", "كتاب").complete).toBe(true);
  });
});
