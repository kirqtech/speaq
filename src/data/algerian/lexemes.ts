import { ALGERIAN_A2_BAND1_LEXEMES } from "./a2-band1";
import { ALGERIAN_A2_BAND2_LEXEMES } from "./a2-band2";
import { ALGERIAN_A2_BRIDGE_LEXEMES } from "./a2-bridge-lexemes";
import { ALGERIAN_EXTRA_LEXEMES } from "./extra-lexemes";
import { ALGERIAN_LEXEMES_PART1 } from "./lexemes-part1";
import { ALGERIAN_LEXEMES_PART2 } from "./lexemes-part2";
import { expandLexemes, type LexemeInsert } from "./lexemes-types";

const ALGERIAN_A2_VERB_LEMMAS: LexemeInsert[] = expandLexemes(
  [
    {
      id: "alg-l796",
      skill: "algerian-u19-s4",
      kind: "word",
      ar: "نَطْلُب",
      tr: ["naTloub", "netleb"],
      en: "I ask for / order / request",
      de: "",
      pos: "verb",
      tier: 2,
      root: "ط-ل-ب",
      grammarTag: "present_n",
      exAr: "نَطْلُب مِنْك حَاجَة صْغِيرَة بَرْك.",
      exTr: "naTloub mennek 7aja Sghira berk.",
      exEn: "I just ask one small thing from you.",
      notes: "Past طْلَب (Tleb); common for favors, orders, and paperwork requests.",
    },
    {
      id: "alg-l797",
      skill: "algerian-u20-s1",
      kind: "word",
      ar: "نْرِيفِيزِي",
      tr: ["nrivizi", "nrefizi"],
      en: "I revise / study (for an exam)",
      de: "",
      pos: "verb",
      tier: 2,
      grammarTag: "present_n",
      exAr: "اللِّيلَة رَانِي نْرِيفِيزِي لَلْإِقْزَامَان.",
      exTr: "llila rani nrivizi l legzaman.",
      exEn: "Tonight I'm revising for the exam.",
      notes: "Classic Algiers French-loan verb from réviser; plural -iw: نْرِيفِيزِيو (nriviziw).",
    },
    {
      id: "alg-l798",
      skill: "algerian-u21-s3",
      kind: "word",
      ar: "نْحِلّ",
      tr: ["n7ell", "n7ill"],
      en: "I open / turn on / solve",
      de: "",
      pos: "verb",
      tier: 2,
      root: "ح-ل-ل",
      grammarTag: "present_n",
      exAr: "نْحِلّ التَّاقَة وَلَّا نْسَكَّرْهَا؟",
      exTr: "n7ell tta9a wella nsekkerha?",
      exEn: "Should I open the window or close it?",
      notes: "Geminate verb حَلّ (7all); opposite of سَكَّر (sekker).",
    },
  ],
  796
);

export const ALGERIAN_LEXEMES: LexemeInsert[] = [
  ...expandLexemes(ALGERIAN_LEXEMES_PART1, 1),
  ...expandLexemes(ALGERIAN_LEXEMES_PART2, ALGERIAN_LEXEMES_PART1.length + 1),
  ...expandLexemes(
    ALGERIAN_EXTRA_LEXEMES,
    ALGERIAN_LEXEMES_PART1.length + ALGERIAN_LEXEMES_PART2.length + 1
  ),
  ...ALGERIAN_A2_BAND1_LEXEMES,
  ...ALGERIAN_A2_BAND2_LEXEMES,
  ...ALGERIAN_A2_VERB_LEMMAS,
  ...ALGERIAN_A2_BRIDGE_LEXEMES,
];
