import type { ConjForm, verbParadigms } from "@/db/schema";

type VerbInsert = typeof verbParadigms.$inferInsert;

const f = (text: string, tr: string): ConjForm => ({
  ar: text,
  plain: text,
  tr,
});

export const GERMAN_VERBS: VerbInsert[] = [
  {
    id: "de-v01",
    dialectId: "german",
    unitId: "de-u00",
    lexemeId: null,
    lemmaAr: "sein",
    lemmaPlain: "sein",
    root: null,
    meaningEn: "to be",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 1,
    notes: "Highest-frequency German verb. In everyday speech, the spoken Perfekt (ich bin gewesen) is usually preferred over Präteritum, though 'ich war' is also very common and even shorter for 'sein'.",
    conjugations: {
      present: {
        ich: f("bin", "ich bin"),
        du: f("bist", "du bist"),
        er_sie_es: f("ist", "er/sie/es ist"),
        wir: f("sind", "wir sind"),
        ihr: f("seid", "ihr seid"),
        sie_Sie: f("sind", "sie/Sie sind"),
      },
      past: {
        ich: f("war", "ich war"),
        du: f("warst", "du warst"),
        er_sie_es: f("war", "er/sie/es war"),
        wir: f("waren", "wir waren"),
        ihr: f("wart", "ihr wart"),
        sie_Sie: f("waren", "sie/Sie waren"),
      },
    },
  },
  {
    id: "de-v02",
    dialectId: "german",
    unitId: "de-u00",
    lexemeId: null,
    lemmaAr: "haben",
    lemmaPlain: "haben",
    root: null,
    meaningEn: "to have",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 2,
    notes: "In casual spoken German, 'ich habe' almost always contracts to 'ich hab''. Like 'sein', the short simple past 'hatte' is super natural in everyday speech.",
    conjugations: {
      present: {
        ich: f("habe (hab')", "ich hab'"),
        du: f("hast", "du hast"),
        er_sie_es: f("hat", "er/sie/es hat"),
        wir: f("haben", "wir haben"),
        ihr: f("habt", "ihr habt"),
        sie_Sie: f("haben", "sie/Sie haben"),
      },
      past: {
        ich: f("hatte", "ich hatte"),
        du: f("hattest", "du hattest"),
        er_sie_es: f("hatte", "er/sie/es hatte"),
        wir: f("hatten", "wir hatten"),
        ihr: f("hattet", "ihr hattet"),
        sie_Sie: f("hatten", "sie/Sie hatten"),
      },
    },
  },
  {
    id: "de-v03",
    dialectId: "german",
    unitId: "de-u00",
    lexemeId: null,
    lemmaAr: "gehen",
    lemmaPlain: "gehen",
    root: null,
    meaningEn: "to go",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 3,
    notes: "Also powers 'Wie geht's?' (literally 'How does it go?'). Spoken German uses the Perfekt ('bin gegangen') rather than literary 'ging'.",
    conjugations: {
      present: {
        ich: f("gehe (geh')", "ich geh'"),
        du: f("gehst", "du gehst"),
        er_sie_es: f("geht", "er/sie/es geht"),
        wir: f("gehen", "wir gehen"),
        ihr: f("geht", "ihr geht"),
        sie_Sie: f("gehen", "sie/Sie gehen"),
      },
      past: {
        ich: f("bin gegangen", "ich bin gegangen"),
        du: f("bist gegangen", "du bist gegangen"),
        er_sie_es: f("ist gegangen", "er/sie/es ist gegangen"),
        wir: f("sind gegangen", "wir sind gegangen"),
        ihr: f("seid gegangen", "ihr seid gegangen"),
        sie_Sie: f("sind gegangen", "sie/Sie sind gegangen"),
      },
    },
  },
];
