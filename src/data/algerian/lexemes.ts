import { ALGERIAN_EXTRA_LEXEMES } from "./extra-lexemes";
import { ALGERIAN_LEXEMES_PART1 } from "./lexemes-part1";
import { ALGERIAN_LEXEMES_PART2 } from "./lexemes-part2";
import { expandLexemes, type LexemeInsert } from "./lexemes-types";

export const ALGERIAN_LEXEMES: LexemeInsert[] = [
  ...expandLexemes(ALGERIAN_LEXEMES_PART1, 1),
  ...expandLexemes(ALGERIAN_LEXEMES_PART2, ALGERIAN_LEXEMES_PART1.length + 1),
  ...expandLexemes(
    ALGERIAN_EXTRA_LEXEMES,
    ALGERIAN_LEXEMES_PART1.length + ALGERIAN_LEXEMES_PART2.length + 1
  ),
];
