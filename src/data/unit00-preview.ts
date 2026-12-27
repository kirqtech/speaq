import type { TrackId } from "@/lib/languages/types";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

export interface Unit00PreviewPhrase {
  id: string;
  dialectId: TrackId;
  kind: "word" | "phrase" | "chunk" | "sentence";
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
  id: TrackId;
  label: string;
  pillLabel: string;
  dotColor: string;
  subtitle: string;
  phrases: readonly Unit00PreviewPhrase[];
}

function makePhrase(
  input: Omit<Unit00PreviewPhrase, "arabicPlain">
): Unit00PreviewPhrase {
  const isArabic = input.dialectId === "algerian" || input.dialectId === "shami";
  return {
    ...input,
    arabicPlain: isArabic ? stripArabicDiacritics(input.arabicVoweled) : input.arabicVoweled,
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

export const UNIT00_PREVIEW_DATA: Record<TrackId, Unit00PreviewMeta> = {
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
  german: {
    id: "german",
    label: "German",
    pillLabel: "German",
    dotColor: "#cfae62",
    subtitle: "Modal particles, contractions & everyday Umgangssprache",
    phrases: [
      makePhrase({
        id: "de-l002",
        dialectId: "german",
        kind: "phrase",
        arabicVoweled: "Wie geht's?",
        translit: "wie geht's",
        literalGloss: "how goes it?",
        translationEn: "how's it going?",
        note: "Natural contraction of 'Wie geht es?'. Casual (du): 'Wie geht's dir?'. Polite (Sie): 'Wie geht es Ihnen?' or softer 'Wie geht's Ihnen?'.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "de-l003",
        dialectId: "german",
        kind: "phrase",
        arabicVoweled: "Alles klar",
        translit: "alles klar",
        literalGloss: "everything clear",
        translationEn: "alright / got it / all good",
        note: "One of the most versatile spoken chunks in Germany — works as a confirmation ('got it'), reassurance ('all good'), or even a quick check-in ('Alles klar?').",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "de-l005",
        dialectId: "german",
        kind: "phrase",
        arabicVoweled: "Passt schon",
        translit: "passt schon",
        literalGloss: "fits already",
        translationEn: "it's fine / works for me / no worries",
        note: "Very common spoken reassurance; 'schon' softens it to mean 'don't worry about it'. Even more common in southern Germany and Austria.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "de-l007",
        dialectId: "german",
        kind: "phrase",
        arabicVoweled: "Schauen wir mal",
        translit: "schauen wir mal",
        literalGloss: "look we once",
        translationEn: "let's see / we'll see",
        note: "Classic use of modal particle 'mal' to keep a suggestion relaxed. In fast speech often sounds like 'schaun wir mal'.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "de-l008",
        dialectId: "german",
        kind: "sentence",
        arabicVoweled: "Ich hab' keine Ahnung",
        translit: "ich hab' keine ahnung",
        literalGloss: "I have no inkling",
        translationEn: "I have no idea",
        note: "Spoken German drops the final -e on 'habe'. Far more natural than stiff 'Das weiß ich nicht' when you genuinely have no clue.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
    ],
  },
  bulgarian: {
    id: "bulgarian",
    label: "Bulgarian",
    pillLabel: "Bulgarian",
    dotColor: "#5ca37e",
    subtitle: "Cyrillic greetings, 2009 transliteration & everyday Sofia speech",
    phrases: [
      makePhrase({
        id: "bg-l001",
        dialectId: "bulgarian",
        kind: "word",
        arabicVoweled: "Здравей",
        translit: "zdravey",
        literalGloss: "be healthy (sg.)",
        translationEn: "hi (casual)",
        note: "Stress: zdra-VEY. Casual 'ти' greeting for friends, peers, and younger people.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "bg-l005",
        dialectId: "bulgarian",
        kind: "phrase",
        arabicVoweled: "Добре съм",
        translit: "dobre sam",
        literalGloss: "well I-am",
        translationEn: "I'm good",
        note: "Stress: do-BRE sam. Notice 'ъ' is transliterated as 'a' in the 2009 official system (pronounced like the 'u' in 'turn'/'but').",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "bg-l006",
        dialectId: "bulgarian",
        kind: "word",
        arabicVoweled: "Благодаря",
        translit: "blagodarya",
        literalGloss: "I give thanks",
        translationEn: "thank you",
        note: "Stress: bla-go-da-RYA. Standard polite/neutral thank-you everywhere.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "bg-l012",
        dialectId: "bulgarian",
        kind: "phrase",
        arabicVoweled: "Едно кафе, моля",
        translit: "edno kafe, molya",
        literalGloss: "one coffee, please",
        translationEn: "one coffee, please",
        note: "Stress: ed-NO ka-FE, MO-lya. 'кафе' is neuter, so it takes 'едно' (one).",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "bg-l013",
        dialectId: "bulgarian",
        kind: "phrase",
        arabicVoweled: "Няма проблем",
        translit: "nyama problem",
        literalGloss: "there-is-no problem",
        translationEn: "no problem",
        note: "Stress: NYA-ma prob-LEM. 'Няма' is the everyday negative of 'има' (there is).",
        noteLabel: "Note",
        sourceField: "notes",
      }),
    ],
  },
  lithuanian: {
    id: "lithuanian",
    label: "Lithuanian",
    pillLabel: "Lithuanian",
    dotColor: "#d89c46",
    subtitle: "Diacritics (ą č ę ė į š ų ū ž), tu/jūs & café genitive",
    phrases: [
      makePhrase({
        id: "lt-l004",
        dialectId: "lithuanian",
        kind: "phrase",
        arabicVoweled: "Kaip sekasi?",
        translit: "kaip sekasi",
        literalGloss: "how does-it-go?",
        translationEn: "how's it going?",
        note: "Natural everyday check-in — works neutrally without committing to 'tu' or 'jūs'.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "lt-l008",
        dialectId: "lithuanian",
        kind: "word",
        arabicVoweled: "Ačiū",
        translit: "ačiū",
        literalGloss: "thanks",
        translationEn: "thank you",
        note: "Watch both diacritics: č = 'ch' and ū = long 'oo'. 'Labai ačiū' or 'Ačiū labai' = thank you very much.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "lt-l009",
        dialectId: "lithuanian",
        kind: "word",
        arabicVoweled: "Prašom",
        translit: "prašom",
        literalGloss: "we ask / I ask",
        translationEn: "please / you're welcome",
        note: "Everyday spoken variant of 'prašau' — used when replying to 'Ačiū' or politely offering something. 'š' = 'sh'.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "lt-l012",
        dialectId: "lithuanian",
        kind: "phrase",
        arabicVoweled: "Galima kavos?",
        translit: "galima kavos",
        literalGloss: "is-it-possible of-coffee?",
        translationEn: "can I have a coffee?",
        note: "Natural café order using the partitive genitive 'kavos' (from nominative 'kava'). Far more natural than stiff textbook 'Norėčiau kavos' alone — though both work.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
      makePhrase({
        id: "lt-l016",
        dialectId: "lithuanian",
        kind: "phrase",
        arabicVoweled: "Viso gero",
        translit: "viso gero",
        literalGloss: "of-all good",
        translationEn: "goodbye (polite)",
        note: "Standard polite farewell in shops, cafés, and formal settings.",
        noteLabel: "Note",
        sourceField: "notes",
      }),
    ],
  },
};
