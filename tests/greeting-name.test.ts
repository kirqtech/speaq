import { describe, expect, it } from "vitest";
import { DISPLAY_NAME_MAX_LENGTH, formatGreetingName } from "../src/lib/types-client";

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
