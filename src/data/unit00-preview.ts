import type { DialectId } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

export interface Unit00PreviewPhrase {
  id: string;
  dialectId: DialectId;
  kind: "word" | "phrase";
  arabicVoweled: string;
  arabicPlain: string;
  translit: string;
  literalGloss: string;
  translationEn: string;
  note: string;
  noteLabel: "Fusha contrast" | "Note";
  sourceField: "notes" | "regionNote";
}

export interface Unit00PreviewMeta {
  id: DialectId;
  label: string;
  pillLabel: string;
  dotColor: string;
  subtitle: string;
  phrases: readonly Unit00PreviewPhrase[];
}

function makePhrase(
  input: Omit<Unit00PreviewPhrase, "arabicPlain">
): Unit00PreviewPhrase {
  return {
    ...input,
    arabicPlain: stripArabicDiacritics(input.arabicVoweled),
  };
}

/**
 * Returns voweled or unvoweled Arabic script for a preview card, reusing the
 * canonical harakat stripper from `src/lib/arabic/translit.ts`.
 */
export function getPreviewArabicText(
  phrase: Pick<Unit00PreviewPhrase, "arabicVoweled" | "arabicPlain">,
  showHarakat: boolean
): string {
  return showHarakat
    ? phrase.arabicVoweled
    : phrase.arabicPlain || stripArabicDiacritics(phrase.arabicVoweled);
}

/**
 * Removes lightweight inline markdown delimiters (`*`, `` ` ``) from seed notes
 * so they read cleanly in the zero-account preview card.
 */
export function formatPreviewNote(note: string): string {
  return note.replace(/[`*]/g, "").trim();
}

export const UNIT00_PREVIEW_DATA: Record<DialectId, Unit00PreviewMeta> = {
  algerian: {
    id: "algerian",
    label: "Algiers Darja",
    pillLabel: "Algiers · Darja",
    dotColor: "#df7d54",
    subtitle: "Throat letters, vowel drops & Algiers politeness",
    phrases: [
      makePhrase({
        id: "alg-l483",
        dialectId: "algerian",
        kind: "word",
        arabicVoweled: "قَلْب",
        translit: "9elb",
        literalGloss: "heart",
        translationEn: "heart",
        note: "Arabizi `9` = ق: deep throat /q/ in Algiers urban speech, often hard /g/ (`galb`) in rural/interior accents.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "alg-l491",
        dialectId: "algerian",
        kind: "word",
        arabicVoweled: "كْتَاب",
        translit: "ktab",
        literalGloss: "book",
        translationEn: "book",
        note: "Textbook Darja vowel drop: classical *kitab* squeezes down to one punchy syllable `ktab`.",
        noteLabel: "Fusha contrast",
        sourceField: "notes",
      }),
      makePhrase({
        id: "alg-l504",
        dialectId: "algerian",
        kind: "word",
        arabicVoweled: "يْعَيِّشَك",
        translit: "y3aychek",
        literalGloss: "may He keep you alive",
        translationEn: "please / thank you (classic Algiers)",
        note: "Warm, respectful, and unmistakably Algiers — works both before a request and as a heartfelt thank-you.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "alg-l508",
        dialectId: "algerian",
        kind: "phrase",
        arabicVoweled: "مَا عْلِيش",
        translit: "ma 3lich",
        literalGloss: "there is nothing upon it",
        translationEn: "it's okay / never mind / no worries",
        note: "One of the highest-frequency comfort phrases in Algiers.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "alg-l509",
        dialectId: "algerian",
        kind: "phrase",
        arabicVoweled: "بْالصَّحَّة",
        translit: "bSSa77a",
        literalGloss: "with health",
        translationEn: "cheers / enjoy / nice one!",
        note: "General version without `-tek`; reply with اللَّه يْسَلْمَك or صَحِّيت.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
    ],
  },
  shami: {
    id: "shami",
    label: "Levantine Shami",
    pillLabel: "Damascus · Beirut",
    dotColor: "#1ea67a",
    subtitle: "Throat letters, sun assimilation & survival words",
    phrases: [
      makePhrase({
        id: "shami-l405",
        dialectId: "shami",
        kind: "word",
        arabicVoweled: "حَبِيبِي",
        translit: "7abeebi",
        literalGloss: "my beloved",
        translationEn: "my dear / friend / bro",
        note: "Arabizi 7 = ح: crisp breathy h from the middle throat. Feminine form: حَبِيبْتِي (7abeebti). Also teaches long ee (ي).",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "shami-l407",
        dialectId: "shami",
        kind: "word",
        arabicVoweled: "قَلْب",
        translit: "2alb",
        literalGloss: "heart",
        translationEn: "heart",
        note: "Arabizi 2 = urban ق (glottal stop, like the break in 'uh-oh'). Rural/older speakers sometimes keep deep uvular q.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "shami-l416",
        dialectId: "shami",
        kind: "word",
        arabicVoweled: "الشَّمْس",
        translit: "ish-shams",
        literalGloss: "the-sun",
        translationEn: "the sun",
        note: "Sun letter ش absorbs the l: say ish-shams, NEVER il-shams.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "shami-l426",
        dialectId: "shami",
        kind: "word",
        arabicVoweled: "أَيْوَا",
        translit: "aywa",
        literalGloss: "yes",
        translationEn: "yes / yeah",
        note: "Universal warm spoken 'yes' across Amman, Damascus, and Beirut (alongside crisp إِي in Unit 1). Skip stiff Fusha نَعَمْ.",
        noteLabel: "Fusha contrast",
        sourceField: "regionNote",
      }),
      makePhrase({
        id: "shami-l429",
        dialectId: "shami",
        kind: "word",
        arabicVoweled: "كْتِير",
        translit: "kteer",
        literalGloss: "much / very",
        translationEn: "very / a lot / many",
        note: "Never Fusha كَثِير or Algerian بَزَّاف! Urban Shami turns ث into crisp ت (kteer).",
        noteLabel: "Fusha contrast",
        sourceField: "regionNote",
      }),
    ],
  },
};
