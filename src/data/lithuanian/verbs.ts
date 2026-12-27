import type { ConjForm, verbParadigms } from "@/db/schema";

type VerbInsert = typeof verbParadigms.$inferInsert;

const f = (lt: string, tr: string): ConjForm => ({
  ar: lt,
  plain: lt,
  tr,
});

export const LITHUANIAN_VERBS: VerbInsert[] = [
  {
    id: "lt-v01",
    dialectId: "lithuanian",
    unitId: "lt-u00",
    lexemeId: null,
    lemmaAr: "būti",
    lemmaPlain: "būti",
    root: null,
    meaningEn: "to be",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 1,
    notes: "Notice the long 'ū' in the infinitive 'būti'. In Lithuanian, 3rd-person singular (jis/ji) and plural (jie/jos) are always identical ('yra').",
    conjugations: {
      present: {
        as: f("esu", "aš esu"),
        tu: f("esi", "tu esi"),
        jis_ji: f("yra", "jis/ji yra"),
        mes: f("esame", "mes esame"),
        jus: f("esate", "jūs esate"),
        jie_jos: f("yra", "jie/jos yra"),
      },
      past: {
        as: f("buvau", "aš buvau"),
        tu: f("buvai", "tu buvai"),
        jis_ji: f("buvo", "jis/ji buvo"),
        mes: f("buvome", "mes buvome"),
        jus: f("buvote", "jūs buvote"),
        jie_jos: f("buvo", "jie/jos buvo"),
      },
    },
  },
  {
    id: "lt-v02",
    dialectId: "lithuanian",
    unitId: "lt-u00",
    lexemeId: null,
    lemmaAr: "turėti",
    lemmaPlain: "turėti",
    root: null,
    meaningEn: "to have",
    meaningDe: null,
    verbClass: "regular",
    frequencyRank: 2,
    notes: "Keep the tight long 'ė' in 'turėti' and throughout its past tense ('turėjau', 'turėjo').",
    conjugations: {
      present: {
        as: f("turiu", "aš turiu"),
        tu: f("turi", "tu turi"),
        jis_ji: f("turi", "jis/ji turi"),
        mes: f("turime", "mes turime"),
        jus: f("turite", "jūs turite"),
        jie_jos: f("turi", "jie/jos turi"),
      },
      past: {
        as: f("turėjau", "aš turėjau"),
        tu: f("turėjai", "tu turėjai"),
        jis_ji: f("turėjo", "jis/ji turėjo"),
        mes: f("turėjome", "mes turėjome"),
        jus: f("turėjote", "jūs turėjote"),
        jie_jos: f("turėjo", "jie/jos turėjo"),
      },
    },
  },
  {
    id: "lt-v03",
    dialectId: "lithuanian",
    unitId: "lt-u00",
    lexemeId: null,
    lemmaAr: "eiti",
    lemmaPlain: "eiti",
    root: null,
    meaningEn: "to go (on foot)",
    meaningDe: null,
    verbClass: "irregular",
    frequencyRank: 3,
    notes: "Used for walking / heading somewhere. Note the vowel shift to long 'ė' in the past tense ('ėjau', 'ėjo').",
    conjugations: {
      present: {
        as: f("einu", "aš einu"),
        tu: f("eini", "tu eini"),
        jis_ji: f("eina", "jis/ji eina"),
        mes: f("einame", "mes einame"),
        jus: f("einate", "jūs einate"),
        jie_jos: f("eina", "jie/jos eina"),
      },
      past: {
        as: f("ėjau", "aš ėjau"),
        tu: f("ėjai", "tu ėjai"),
        jis_ji: f("ėjo", "jis/ji ėjo"),
        mes: f("ėjome", "mes ėjome"),
        jus: f("ėjote", "jūs ėjote"),
        jie_jos: f("ėjo", "jie/jos ėjo"),
      },
    },
  },
];
