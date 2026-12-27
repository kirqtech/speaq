import type { ConjForm, verbParadigms } from "@/db/schema";

type VerbInsert = typeof verbParadigms.$inferInsert;

const f = (bg: string, tr: string): ConjForm => ({
  ar: bg,
  plain: bg,
  tr,
});

export const BULGARIAN_VERBS: VerbInsert[] = [
  {
    id: "bg-v01",
    dialectId: "bulgarian",
    unitId: "bg-u00",
    lexemeId: null,
    lemmaAr: "съм",
    lemmaPlain: "съм",
    root: null,
    meaningEn: "to be",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 1,
    notes: "Present-tense forms of 'съм' are clitics — they usually cannot stand at the very start of a sentence (say 'Добре съм', not 'Съм добре'). Subject pronouns are optional.",
    conjugations: {
      present: {
        az: f("съм", "sam"),
        ti: f("си", "si"),
        toy_tya_to: f("е", "e"),
        nie: f("сме", "sme"),
        vie: f("сте", "ste"),
        te: f("са", "sa"),
      },
      past: {
        az: f("бях", "byah"),
        ti: f("беше", "beshe"),
        toy_tya_to: f("беше", "beshe"),
        nie: f("бяхме", "byahme"),
        vie: f("бяхте", "byahte"),
        te: f("бяха", "byaha"),
      },
    },
  },
  {
    id: "bg-v02",
    dialectId: "bulgarian",
    unitId: "bg-u00",
    lexemeId: null,
    lemmaAr: "имам",
    lemmaPlain: "имам",
    root: null,
    meaningEn: "to have",
    meaningDe: null,
    verbClass: "regular",
    frequencyRank: 2,
    notes: "3rd-person 'има' also means 'there is / there are'; its negative is 'няма' ('there isn't', as in 'Няма проблем').",
    conjugations: {
      present: {
        az: f("имам", "imam"),
        ti: f("имаш", "imash"),
        toy_tya_to: f("има", "ima"),
        nie: f("имаме", "imame"),
        vie: f("имате", "imate"),
        te: f("имат", "imat"),
      },
      past: {
        az: f("имах", "imah"),
        ti: f("имаше", "imashe"),
        toy_tya_to: f("имаше", "imashe"),
        nie: f("имахме", "imahme"),
        vie: f("имахте", "imahte"),
        te: f("имаха", "imaha"),
      },
    },
  },
  {
    id: "bg-v03",
    dialectId: "bulgarian",
    unitId: "bg-u00",
    lexemeId: null,
    lemmaAr: "искам",
    lemmaPlain: "искам",
    root: null,
    meaningEn: "to want",
    meaningDe: null,
    verbClass: "regular",
    frequencyRank: 3,
    notes: "Connects to another verb with a да-clause instead of an infinitive: 'Искам да поръчам' (I want to order).",
    conjugations: {
      present: {
        az: f("искам", "iskam"),
        ti: f("искаш", "iskash"),
        toy_tya_to: f("иска", "iska"),
        nie: f("искаме", "iskame"),
        vie: f("искате", "iskate"),
        te: f("искат", "iskat"),
      },
      past: {
        az: f("исках", "iskah"),
        ti: f("искаше", "iskashe"),
        toy_tya_to: f("искаше", "iskashe"),
        nie: f("искахме", "iskahme"),
        vie: f("искахте", "iskahte"),
        te: f("искаха", "iskaha"),
      },
    },
  },
];
