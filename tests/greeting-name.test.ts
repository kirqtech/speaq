import { describe, expect, it } from "vitest";
import {
  DISPLAY_NAME_MAX_LENGTH,
  formatGreetingName,
  getLocalizedGreetingForHour,
} from "../src/lib/types-client";

describe("formatGreetingName", () => {
  it("capitalizes a lowercase username when no custom display name is set", () => {
    expect(formatGreetingName(null, "colin")).toBe("Colin");
    expect(formatGreetingName(undefined, "colin")).toBe("Colin");
    expect(formatGreetingName("", "colin")).toBe("Colin");
    expect(formatGreetingName("   ", "ahmed-ali")).toBe("Ahmed-ali");
  });

  it("capitalizes when displayName matches the lowercase username default", () => {
    expect(formatGreetingName("colin", "colin")).toBe("Colin");
    expect(formatGreetingName("  colin  ", "colin")).toBe("Colin");
  });

  it("preserves exact casing for custom display names", () => {
    expect(formatGreetingName("Colin", "colin")).toBe("Colin");
    expect(formatGreetingName("  Lina  ", "colin")).toBe("Lina");
    expect(formatGreetingName("mC", "colin")).toBe("mC");
    expect(formatGreetingName("maria", "colin")).toBe("maria");
    expect(formatGreetingName("أمين", "amine")).toBe("أمين");
  });

  it("returns empty string when both displayName and username are blank", () => {
    expect(formatGreetingName("", "")).toBe("");
    expect(formatGreetingName(null, "   ")).toBe("");
    expect(formatGreetingName(undefined, undefined)).toBe("");
  });

  it("keeps max display name length aligned with registration schema", () => {
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(40);
  });
});

describe("getLocalizedGreetingForHour", () => {
  it("returns localized morning, afternoon, and evening greetings for each track", () => {
    expect(getLocalizedGreetingForHour("algerian", 8)).toBe("Sabah l-khir");
    expect(getLocalizedGreetingForHour("algerian", 14)).toBe("Marhaba");
    expect(getLocalizedGreetingForHour("algerian", 20)).toBe("Masa l-khir");

    expect(getLocalizedGreetingForHour("shami", 11)).toBe("Sabah el-kheir");
    expect(getLocalizedGreetingForHour("shami", 12)).toBe("Marhaba");
    expect(getLocalizedGreetingForHour("shami", 18)).toBe("Masa el-kheir");

    expect(getLocalizedGreetingForHour("german", 7)).toBe("Guten Morgen");
    expect(getLocalizedGreetingForHour("german", 15)).toBe("Hallo");
    expect(getLocalizedGreetingForHour("german", 21)).toBe("Guten Abend");

    expect(getLocalizedGreetingForHour("bulgarian", 9)).toBe("Добро утро");
    expect(getLocalizedGreetingForHour("bulgarian", 13)).toBe("Здравей");
    expect(getLocalizedGreetingForHour("bulgarian", 19)).toBe("Добър вечер");

    expect(getLocalizedGreetingForHour("lithuanian", 6)).toBe("Labas rytas");
    expect(getLocalizedGreetingForHour("lithuanian", 17)).toBe("Labas");
    expect(getLocalizedGreetingForHour("lithuanian", 23)).toBe("Labas vakaras");
  });

  it("falls back to Marhaba for unknown tracks", () => {
    expect(getLocalizedGreetingForHour("unknown", 9)).toBe("Marhaba");
  });
});
