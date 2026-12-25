import { stripArabicDiacritics } from "../../lib/arabic/translit";
import { ALGERIAN_EXPANSION_PART1, type RawExpansionLexeme } from "./expansion-part1";
import { ALGERIAN_EXPANSION_PART2 } from "./expansion-part2";
import type { LexemeInsert } from "./lexemes-types";

// Maps every Tier-2 expansion item (alg-x001..alg-x400) to its semantically matching
// skillId within the same unitId so Stage 3 / Spiral review can target skills cleanly.
const SKILL_GROUPS: Record<string, number[]> = {
  // Unit 1: s1 greetings, s2 pronouns/who's who, s3 politeness/repair, s4 first meeting flow
  "algerian-u01-s1": [1, 3, 8, 9, 10, 11, 12, 14, 24, 26, 28],
  "algerian-u01-s2": [34],
  "algerian-u01-s3": [2, 6, 15, 16, 17, 18, 19, 22, 27, 32, 33],
  "algerian-u01-s4": [4, 5, 7, 13, 20, 21, 23, 25, 29, 30, 31],

  // Unit 2: s1 rani copula, s2 have/exists, s3 wants/likes, s4 negation ma...ch / machi
  "algerian-u02-s1": [35, 36, 37, 38, 39, 40, 41, 61],
  "algerian-u02-s2": [52, 53, 57, 58, 59, 60],
  "algerian-u02-s3": [54, 55, 56],
  "algerian-u02-s4": [42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 62, 63, 64, 65, 66],

  // Unit 3: s1 action verbs n-, s2 talk/study/work/rest, s3 plural/motion, s4 daily time words
  "algerian-u03-s1": [67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 87, 88, 89, 90, 91],
  "algerian-u03-s2": [82, 83, 84, 85, 86, 93, 94, 95],
  "algerian-u03-s3": [92, 96],
  "algerian-u03-s4": [97, 98, 99, 100],

  // Unit 4: s1 questions, s2 directions/street, s3 taxi/transit, s4 price/errands survival
  "algerian-u04-s1": [132],
  "algerian-u04-s2": [101, 102, 103, 104, 105, 106, 107, 108, 133, 134],
  "algerian-u04-s3": [109, 110, 111, 112, 113, 126],
  "algerian-u04-s4": [114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 127, 128, 129, 130, 131],

  // Unit 5: s1 cafe culture, s2 food/bakery/snacks, s3 states/kitchen, s4 ordering/hosting
  "algerian-u05-s1": [135, 136, 141, 144, 165, 167, 168],
  "algerian-u05-s2": [146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164],
  "algerian-u05-s3": [137, 138, 139, 140, 142, 143, 145],
  "algerian-u05-s4": [166],

  // Unit 6: s1 possession, s2 family, s3 friends/people, s4 adjectives/agreement/clothes
  "algerian-u06-s1": [188],
  "algerian-u06-s2": [169, 170, 171, 172, 173, 174, 175, 176],
  "algerian-u06-s3": [198, 199, 200],
  "algerian-u06-s4": [177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 189, 190, 191, 192, 193, 194, 195, 196, 197],

  // Unit 7: s1 home/rooms, s2 French loans, s3 work/study/tech, s4 errands/neighborhood
  "algerian-u07-s1": [201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217],
  "algerian-u07-s2": [228, 229, 230, 231, 232],
  "algerian-u07-s3": [218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 233],
  "algerian-u07-s4": [234],

  // Unit 8: s1 regular past, s2 hollow/defective past, s3 negated past, s4 telling what happened
  "algerian-u08-s1": [235, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 248, 250, 251, 252, 253, 254, 255, 256],
  "algerian-u08-s2": [236, 247, 249, 257],
  "algerian-u08-s3": [264, 265, 266],
  "algerian-u08-s4": [258, 259, 260, 261, 262, 263],

  // Unit 9: s1 motion/state participles, s2 mental participles, s3 feelings/energy, s4 reactions
  "algerian-u09-s1": [272, 273, 274, 275, 276, 277, 284, 288],
  "algerian-u09-s2": [278, 279, 283],
  "algerian-u09-s3": [267, 268, 269, 270, 271, 280, 281, 282, 286, 292],
  "algerian-u09-s4": [285, 287, 289, 290, 291, 293, 294, 295, 296, 297, 298, 299, 300],

  // Unit 10: s1 future rah/ghadi, s2 weather/seasons, s3 making plans/travel, s4 postponing/time
  "algerian-u10-s1": [324, 325],
  "algerian-u10-s2": [308, 309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 330, 331, 332],
  "algerian-u10-s3": [301, 302, 303, 304, 305, 306, 307, 322, 326, 328, 329],
  "algerian-u10-s4": [323, 327, 333, 334],

  // Unit 11: s1 logical connectors, s2 quantifiers/degree, s3 filler/flow, s4 opinions/comparisons
  "algerian-u11-s1": [336, 337, 338, 339, 340, 362, 364, 365],
  "algerian-u11-s2": [366],
  "algerian-u11-s3": [335, 341, 342, 343, 344, 345, 348, 349, 350, 351, 352, 353, 363],
  "algerian-u11-s4": [346, 347, 354, 355, 356, 357, 358, 359, 360, 361],

  // Unit 12: s1 whatsapp/texting, s2 health/pharmacy/body, s3 politeness/culture, s4 capstone
  "algerian-u12-s1": [381, 382, 383, 384, 385, 386, 387, 388, 389, 390],
  "algerian-u12-s2": [367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 391],
  "algerian-u12-s3": [392, 393, 399, 400],
  "algerian-u12-s4": [394, 395, 396, 397, 398],
};

const EXPANSION_SKILL_MAP: Record<number, string> = {};
for (const [skillId, nums] of Object.entries(SKILL_GROUPS)) {
  for (const num of nums) {
    EXPANSION_SKILL_MAP[num] = skillId;
  }
}

function expandExpansion(items: RawExpansionLexeme[], startIdx = 1): LexemeInsert[] {
  return items.map((item, idx) => {
    const seq = startIdx + idx;
    const mappedSkill = EXPANSION_SKILL_MAP[seq] ?? `${item.unit}-s1`;
    return {
      id: `alg-x${String(seq).padStart(3, "0")}`,
      dialectId: "algerian",
      unitId: item.unit,
      skillId: mappedSkill,
      kind: item.kind,
      arabicVoweled: item.ar,
      arabicPlain: stripArabicDiacritics(item.ar),
      translit: item.tr,
      translationEn: item.en,
      translationDe: item.de,
      pos: item.pos,
      root: item.root ?? null,
      gender: item.gender ?? null,
      register: item.register ?? "spoken",
      regionNote: item.regionNote ?? null,
      grammarTag: item.grammarTag ?? null,
      exampleAr: item.exAr,
      examplePlain: stripArabicDiacritics(item.exAr),
      exampleTr: item.exTr,
      exampleEn: item.exEn,
      notes: item.notes ?? null,
      frequencyRank: 499 + seq, // 500..899
      a1Tier: 2,
      source: "speaq",
    };
  });
}

export const ALGERIAN_EXPANSION: LexemeInsert[] = expandExpansion(
  [...ALGERIAN_EXPANSION_PART1, ...ALGERIAN_EXPANSION_PART2],
  1
);
