import { describe, expect, it } from "vitest";
import { buildLiveBossSystemPrompt } from "@/lib/ai/gemini";
import {
  hasRtlScript,
  joinTranscriptChunk,
  sanitizeLiveTranscriptText,
} from "@/lib/ai/live-voice-transcript";
import { transliterateLiveText } from "@/lib/transliteration/live";

const SCREENSHOT_BUBBLE_1 =
  "مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. قُولِي، نَجِيبْلَك قَهْوَة هُمَا وَلَّا شَايْ؟ <LMDX>### ☕ Practice and Choice Don't worry about **practicing**, just tell me if you want **coffee** or tea.</LMDX> مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. قُولِي، نَجِيبْلَك قَهْوَة وَلَّا شَايْ؟ Ma3lich,bech-chouya";

const SCREENSHOT_BUBBLE_2_VISUAL =
  '☕ ###<LMDX> أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟ Greeting the Customer **Ahlan wa sahlan** is a warm welcome asking how you are doing today. ### 📏 Grammar Note **Wach rak** uses the masculine **rak** particle for "you are".</LMDX> أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟ ,Ahlanwasahlan? wachrak';

const SCREENSHOT_BUBBLE_2_LOGICAL =
  '<LMDX>### ☕ Greeting the Customer **Ahlan wa sahlan** is a warm welcome asking how you are doing today. ### 📏 Grammar Note **Wach rak** uses the masculine **rak** particle for "you are".</LMDX> أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟ Ahlanwasahlan, wachrak?';

describe("sanitizeLiveTranscriptText — real-world leaked LMDX screenshots", () => {
  it("strips <LMDX>, duplicate Arabic with stray word, and jammed Ma3lich echo from screenshot bubble 1", () => {
    const clean = sanitizeLiveTranscriptText(SCREENSHOT_BUBBLE_1, {
      trackId: "algerian",
      streaming: false,
    });

    expect(clean).toBe(
      "مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. قُولِي، نَجِيبْلَك قَهْوَة وَلَّا شَايْ؟"
    );
    expect(clean).not.toMatch(/LMDX|###|\*\*|☕|Practice|Ma3lich|bech-chouya|هُمَا/i);

    const translit = transliterateLiveText(clean, "algerian") ?? "";
    expect(translit).not.toMatch(/LMDX|###|\*\*|☕|Practice|bech-chouya/i);
    expect(translit.match(/ma3li/gi)?.length ?? 0).toBe(1);
  });

  it("strips emoji, ###, <LMDX>, and ,Ahlanwasahlan? wachrak echo from screenshot bubble 2 (visual order)", () => {
    const clean = sanitizeLiveTranscriptText(SCREENSHOT_BUBBLE_2_VISUAL, {
      trackId: "algerian",
      streaming: false,
    });

    expect(clean).toBe("أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟");
    expect(clean).not.toMatch(/LMDX|###|\*\*|☕|📏|Greeting|Grammar|Ahlanwasahlan|wachrak/i);

    const translit = transliterateLiveText(clean, "algerian") ?? "";
    expect(translit).not.toMatch(/LMDX|###|\*\*|☕|📏|Grammar|Ahlanwasahlan/i);
  });

  it("strips <LMDX>-first coaching block and unpunctuated Ahlanwasahlan echo (logical order)", () => {
    const clean = sanitizeLiveTranscriptText(SCREENSHOT_BUBBLE_2_LOGICAL, {
      trackId: "algerian",
      streaming: false,
    });

    expect(clean).toBe("أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟");
  });

  it("never flashes partial <LMDX> tags while streaming chunk-by-chunk", () => {
    const chunks = [
      "مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. ",
      "قُولِي، نَجِيبْلَك قَهْوَة هُمَا وَلَّا شَايْ؟ <",
      "LM",
      "DX>### ☕ Practice and Choice ",
      "Don't worry about **practicing**, just tell me if you want **coffee** or tea.</LM",
      "DX> مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. ",
      "قُولِي، نَجِيبْلَك قَهْوَة وَلَّا شَايْ؟ ",
      "Ma3lich,bech-chouya",
    ];

    let raw = "";
    for (let i = 0; i < chunks.length; i += 1) {
      raw += chunks[i]!;
      const partial = sanitizeLiveTranscriptText(raw, {
        trackId: "algerian",
        streaming: i < chunks.length - 1,
      });
      expect(partial).not.toMatch(/<|LMDX|###|\*\*|☕|Practice|don't worry|Ma3lich|bech-chouya/i);
    }

    const finalClean = sanitizeLiveTranscriptText(raw, {
      trackId: "algerian",
      streaming: false,
    });
    expect(finalClean).toBe(
      "مَعْلِيش، بِالشُّوَيَّة تَتْعَلَّم. قُولِي، نَجِيبْلَك قَهْوَة وَلَّا شَايْ؟"
    );
  });

  it("returns empty string while buffering an unclosed leading <LMDX> block", () => {
    expect(
      sanitizeLiveTranscriptText("<LMDX>### ☕ Greeting the Customer **Ahlan**", {
        trackId: "algerian",
        streaming: true,
      })
    ).toBe("");
    expect(
      sanitizeLiveTranscriptText("<LM", {
        trackId: "algerian",
        streaming: true,
      })
    ).toBe("");
    expect(
      sanitizeLiveTranscriptText('أَهْلًا <LMDX mode="coach', {
        trackId: "algerian",
        streaming: true,
      })
    ).toBe("أَهْلًا");
  });
});

describe("joinTranscriptChunk — streaming boundary spacing", () => {
  it("inserts spaces after sentence/clause punctuation and closing tags", () => {
    expect(joinTranscriptChunk("Ma3lich,", "bech-chouya")).toBe("Ma3lich, bech-chouya");
    expect(joinTranscriptChunk("Ahlan?", "wachrak")).toBe("Ahlan? wachrak");
    expect(joinTranscriptChunk("أَهْلًا،", "وَاشْرَاك")).toBe("أَهْلًا، وَاشْرَاك");
    expect(joinTranscriptChunk("</LMDX>", "أَهْلًا")).toBe("</LMDX> أَهْلًا");
    expect(joinTranscriptChunk("(warm)", "welcome")).toBe("(warm) welcome");
  });

  it("preserves subword splits, contractions, hyphens, numbers, and split XML tags", () => {
    expect(joinTranscriptChunk("hel", "lo")).toBe("hello");
    expect(joinTranscriptChunk("don'", "t")).toBe("don't");
    expect(joinTranscriptChunk("bech-", "chouya")).toBe("bech-chouya");
    expect(joinTranscriptChunk("1,", "500")).toBe("1,500");
    expect(joinTranscriptChunk("10:", "30")).toBe("10:30");
    expect(joinTranscriptChunk("3.", "14")).toBe("3.14");
    expect(joinTranscriptChunk("<LM", "DX>")).toBe("<LMDX>");
    expect(joinTranscriptChunk("</LM", "DX>")).toBe("</LMDX>");
    expect(joinTranscriptChunk("أَهْلًا ", "وَسَهْلًا")).toBe("أَهْلًا وَسَهْلًا");
  });

  it("restores spaces after jammed punctuation in non-echo Arabic and Latin replies", () => {
    expect(
      sanitizeLiveTranscriptText("أَهْلًا،وَاشْرَاك الْيَوْم؟", { trackId: "algerian" })
    ).toBe("أَهْلًا، وَاشْرَاك الْيَوْم؟");
    expect(
      sanitizeLiveTranscriptText("Hallo,wie geht's?", { trackId: "german" })
    ).toBe("Hallo, wie geht's?");
  });

  it("strips single-# markdown coaching headings on non-Latin tracks", () => {
    expect(
      sanitizeLiveTranscriptText(
        "# Greeting Note **Ahlan** means hello. أَهْلًا وَسَهْلًا!",
        { trackId: "algerian" }
      )
    ).toBe("أَهْلًا وَسَهْلًا!");
  });
});

describe("sanitizeLiveTranscriptText — edge cases & safety guards", () => {
  it("strips other control tags (<thought>, <thinking>, <analysis>, <system>, <noise>)", () => {
    expect(
      sanitizeLiveTranscriptText(
        "<thought>User asked for coffee.</thought> أَهْلًا! <noise> وَاشْ رَاك؟",
        { trackId: "algerian" }
      )
    ).toBe("أَهْلًا! وَاشْ رَاك؟");
  });

  it("strips bare markdown heading coaching blocks even without <LMDX> wrapper", () => {
    expect(
      sanitizeLiveTranscriptText(
        "أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟ ### 📏 Grammar Note **Wach rak** uses the masculine particle.",
        { trackId: "algerian" }
      )
    ).toBe("أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟");

    expect(
      sanitizeLiveTranscriptText(
        "### ☕ Greeting **Ahlan** is warm. أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟",
        { trackId: "algerian" }
      )
    ).toBe("أَهْلًا وَسَهْلًا، وَاشْرَاك الْيَوْم؟");
  });

  it("preserves legitimate English rescue turns and mixed hints", () => {
    expect(
      sanitizeLiveTranscriptText("That means how are you doing today!", {
        trackId: "algerian",
      })
    ).toBe("That means how are you doing today!");

    expect(
      sanitizeLiveTranscriptText("قهوة means coffee — what would you like?", {
        trackId: "algerian",
      })
    ).toBe("قهوة means coffee — what would you like?");

    expect(
      sanitizeLiveTranscriptText("وَاشْرَاك؟ How are you doing today?", {
        trackId: "algerian",
      })
    ).toBe("وَاشْرَاك؟ How are you doing today?");
  });

  it("protects short repeated interjections from aggressive deduplication", () => {
    expect(
      sanitizeLiveTranscriptText("لَا، لَا.", { trackId: "algerian" })
    ).toBe("لَا، لَا.");
  });

  it("cleans Latin-script tracks without deleting dialogue prose", () => {
    expect(
      sanitizeLiveTranscriptText(
        "Hallo, wie geht's? <LMDX>### ☕ Tip Say **wie geht's** casually.</LMDX> Hallo, wie geht's?",
        { trackId: "german" }
      )
    ).toBe("Hallo, wie geht's?");
  });

  it("lightly sanitizes learner STT and strips [noise], [inaudible], and (sighs) markers", () => {
    expect(
      sanitizeLiveTranscriptText("  <noise> قَهْوَة  ", {
        trackId: "algerian",
        isUser: true,
      })
    ).toBe("قَهْوَة");
    expect(
      sanitizeLiveTranscriptText("  [noise] وَاشْ رَاك [inaudible] (sighs) ", {
        trackId: "algerian",
        isUser: true,
      })
    ).toBe("وَاشْ رَاك");
  });

  it("preserves Darja French/numeric/unit/ordinal code-switching tokens and handles ,;: echoes", () => {
    expect(
      sanitizeLiveTranscriptText("نْتْلَاقَاو، 3h", { trackId: "algerian" })
    ).toBe("نْتْلَاقَاو، 3h");
    expect(
      sanitizeLiveTranscriptText("السُّوكْنَة، 2eme", { trackId: "algerian" })
    ).toBe("السُّوكْنَة، 2eme");
    expect(
      sanitizeLiveTranscriptText("عَنْدِي 5G", { trackId: "algerian" })
    ).toBe("عَنْدِي 5G");
    expect(
      sanitizeLiveTranscriptText("بْـ 200DA", { trackId: "algerian" })
    ).toBe("بْـ 200DA");
    expect(
      sanitizeLiveTranscriptText("نْرُوح، 12h30", { trackId: "algerian" })
    ).toBe("نْرُوح، 12h30");
    expect(
      sanitizeLiveTranscriptText("قَهْوَة: 9ahwa", { trackId: "algerian" })
    ).toBe("قَهْوَة");
    expect(
      sanitizeLiveTranscriptText("أَهْلًا،, Ahlan", { trackId: "algerian" })
    ).toBe("أَهْلًا");
  });

  it("deduplicates repeated unpunctuated phrase halves", () => {
    expect(
      sanitizeLiveTranscriptText("أهلا وسهلا واش راك أهلا وسهلا واش راك", {
        trackId: "algerian",
      })
    ).toBe("أهلا وسهلا واش راك");
  });

  it("detects RTL script accurately for bidi isolation", () => {
    expect(hasRtlScript("أَهْلًا وَسَهْلًا")).toBe(true);
    expect(hasRtlScript("That means hello.")).toBe(false);
  });
});

describe("buildLiveBossSystemPrompt — anti-LMDX guardrails", () => {
  it("explicitly forbids <LMDX>, XML/HTML tags, markdown headings, bold, emojis, and repeated replies", () => {
    const prompt = buildLiveBossSystemPrompt({
      dialectId: "algerian",
      scenarioContext: "Terrace Café in Algiers",
      mode: "scenario",
      registerMode: "natural",
      pace: "slow",
    });

    expect(prompt).toContain("<LMDX>");
    expect(prompt).toMatch(/markdown headings/i);
    expect(prompt).toMatch(/emojis/i);
    expect(prompt).toMatch(/transliteration/i);
    expect(prompt).toMatch(/ONCE/);
  });
});
