import { describe, expect, it } from "vitest";
import {
  applyHarakatStage,
  matchArabiziInput,
  matchArabicScript,
  stripArabicDiacritics,
} from "@/lib/arabic/translit";

describe("Nateq transliteration & matching port", () => {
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

  it("accepts flexible Shami Arabizi spellings", () => {
    expect(matchArabiziInput("بِدِّي", ["baddi", "beddi"], "baddi", "shami").complete).toBe(true);
    expect(matchArabiziInput("بِدِّي", ["baddi", "beddi"], "badi", "shami").complete).toBe(true);
    expect(matchArabiziInput("هَلَّق", ["halla2", "halla'"], "halla2", "shami").complete).toBe(true);
    expect(matchArabiziInput("هَلَّق", ["halla2", "halla'"], "hala", "shami").validPrefix).toBe(true);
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
