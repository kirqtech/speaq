import type {
  ConjForm,
  ScenarioTurn,
  ScenarioTurnChoice,
  VerbConjugations,
  scenarios,
  verbParadigms,
} from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type VerbInsert = typeof verbParadigms.$inferInsert;
type ScenarioInsert = typeof scenarios.$inferInsert;

const f = (ar: string, tr: string): ConjForm => ({
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
});

type RawA2Verb = {
  id: string;
  unitId: string;
  lexemeId: string | null;
  lemmaAr: string;
  root: string;
  meaningEn: string;
  meaningDe: string;
  verbClass: string;
  frequencyRank: number;
  notes: string;
  present: [string, string][];
  past: [string, string][];
  negatedPresent: [string, string][];
  negatedPast: [string, string][];
  imperative: [string, string][]; // enta, enti, entu
  participle: [string, string][];
};

const KEYS = ["ana", "enta", "enti", "huwwe", "hiyye", "ehna", "entu", "hunne"] as const;
const IMP_KEYS = ["enta", "enti", "entu"] as const;

function buildMap(keys: readonly string[], entries: [string, string][]): Record<string, ConjForm> {
  const out: Record<string, ConjForm> = {};
  keys.forEach((k, i) => {
    const pair = entries[i]!;
    out[k] = f(pair[0], pair[1]);
  });
  return out;
}

const negPrefix = (forms: [string, string][]): [string, string][] =>
  forms.map(([ar, tr]) => [`مَا ${ar}`, `ma ${tr}`]);

const RAW_A2_VERBS: RawA2Verb[] = [
  {
    id: "shami-v21",
    unitId: "shami-u16",
    lexemeId: "shami-l717",
    lemmaAr: "سَافَر",
    root: "س-ف-ر",
    meaningEn: "to travel",
    meaningDe: "",
    verbClass: "form_iii",
    frequencyRank: 21,
    notes:
      "Form III (long ā after the first root letter). Urban Shami conjugates present with the بـ prefix (بَسَافِر / بِتْسَافِر / بْيْسَافِر) and negates strictly with مَا (مَا بَسَافِر).",
    present: [
      ["بَسَافِر", "basaafir"],
      ["بِتْسَافِر", "bitsaafir"],
      ["بِتْسَافْرِي", "bitsaafri"],
      ["بْيْسَافِر", "bysaafir"],
      ["بِتْسَافِر", "bitsaafir"],
      ["بْنْسَافِر", "bnsaafir"],
      ["بِتْسَافْرُو", "bitsaafru"],
      ["بْيْسَافْرُو", "bysaafru"],
    ],
    past: [
      ["سَافَرْت", "saafart"],
      ["سَافَرْت", "saafart"],
      ["سَافَرْتِي", "saafarti"],
      ["سَافَر", "saafar"],
      ["سَافَرِت", "saafarit"],
      ["سَافَرْنَا", "saafarna"],
      ["سَافَرْتُو", "saafartu"],
      ["سَافَرُو", "saafaru"],
    ],
    negatedPresent: negPrefix([
      ["بَسَافِر", "basaafir"],
      ["بِتْسَافِر", "bitsaafir"],
      ["بِتْسَافْرِي", "bitsaafri"],
      ["بْيْسَافِر", "bysaafir"],
      ["بِتْسَافِر", "bitsaafir"],
      ["بْنْسَافِر", "bnsaafir"],
      ["بِتْسَافْرُو", "bitsaafru"],
      ["بْيْسَافْرُو", "bysaafru"],
    ]),
    negatedPast: negPrefix([
      ["سَافَرْت", "saafart"],
      ["سَافَرْت", "saafart"],
      ["سَافَرْتِي", "saafarti"],
      ["سَافَر", "saafar"],
      ["سَافَرِت", "saafarit"],
      ["سَافَرْنَا", "saafarna"],
      ["سَافَرْتُو", "saafartu"],
      ["سَافَرُو", "saafaru"],
    ]),
    imperative: [
      ["سَافِر", "saafir"],
      ["سَافْرِي", "saafri"],
      ["سَافْرُو", "saafru"],
    ],
    participle: [
      ["مْسَافِر", "msaafir"],
      ["مْسَافِر", "msaafir"],
      ["مْسَافْرِة", "msaafre"],
      ["مْسَافِر", "msaafir"],
      ["مْسَافْرِة", "msaafre"],
      ["مْسَافْرِين", "msaafreen"],
      ["مْسَافْرِين", "msaafreen"],
      ["مْسَافْرِين", "msaafreen"],
    ],
  },
  {
    id: "shami-v22",
    unitId: "shami-u16",
    lexemeId: "shami-l263",
    lemmaAr: "نِسِي",
    root: "ن-س-ي",
    meaningEn: "to forget",
    meaningDe: "",
    verbClass: "defective",
    frequencyRank: 22,
    notes:
      "Defective i-i verb: past shifts to -ee- before consonant endings (نْسِيت 'I forgot'), while present carries -a- (بَنْسَى). Alongside participle نَاسِي, you'll often hear نِسْيَان ('forgetful / having forgotten') across Beirut, Damascus, and Amman.",
    present: [
      ["بَنْسَى", "bansa"],
      ["بْتِنْسَى", "btinsa"],
      ["بْتِنْسِي", "btinsi"],
      ["بْيِنْسَى", "byinsa"],
      ["بْتِنْسَى", "btinsa"],
      ["بْنِنْسَى", "bninsa"],
      ["بْتِنْسُو", "btinsu"],
      ["بْيِنْسُو", "byinsu"],
    ],
    past: [
      ["نْسِيت", "nseet"],
      ["نْسِيت", "nseet"],
      ["نْسِيتِي", "nseeti"],
      ["نِسِي", "nisi"],
      ["نِسْيِت", "nisyit"],
      ["نْسِينَا", "nseena"],
      ["نْسِيتُو", "nseetu"],
      ["نِسْيُو", "nisyu"],
    ],
    negatedPresent: negPrefix([
      ["بَنْسَى", "bansa"],
      ["بْتِنْسَى", "btinsa"],
      ["بْتِنْسِي", "btinsi"],
      ["بْيِنْسَى", "byinsa"],
      ["بْتِنْسَى", "btinsa"],
      ["بْنِنْسَى", "bninsa"],
      ["بْتِنْسُو", "btinsu"],
      ["بْيِنْسُو", "byinsu"],
    ]),
    negatedPast: negPrefix([
      ["نْسِيت", "nseet"],
      ["نْسِيت", "nseet"],
      ["نْسِيتِي", "nseeti"],
      ["نِسِي", "nisi"],
      ["نِسْيِت", "nisyit"],
      ["نْسِينَا", "nseena"],
      ["نْسِيتُو", "nseetu"],
      ["نِسْيُو", "nisyu"],
    ]),
    imperative: [
      ["انْسَى", "insa"],
      ["انْسِي", "insi"],
      ["انْسُو", "insu"],
    ],
    participle: [
      ["نَاسِي", "naasi"],
      ["نَاسِي", "naasi"],
      ["نَاسْيِة", "naasye"],
      ["نَاسِي", "naasi"],
      ["نَاسْيِة", "naasye"],
      ["نَاسْيِين", "naasyeen"],
      ["نَاسْيِين", "naasyeen"],
      ["نَاسْيِين", "naasyeen"],
    ],
  },
  {
    id: "shami-v23",
    unitId: "shami-u16",
    lexemeId: "shami-l718",
    lemmaAr: "مَرّ",
    root: "م-ر-ر",
    meaningEn: "to pass by / drop in",
    meaningDe: "",
    verbClass: "doubled",
    frequencyRank: 23,
    notes:
      "Doubled (geminate) verb just like حَبّ: inserts -ee- before consonant endings in the past (مَرِّيت 'I passed by'). Often paired with عَلَى (مَرّ عَلَيِّ 'drop by mine'). In Beirut and Damascus, مَرَق (participle مَارِق) is an equally common street synonym.",
    present: [
      ["بْمُرّ", "bmurr"],
      ["بِتْمُرّ", "bitmurr"],
      ["بِتْمُرِّي", "bitmurri"],
      ["بْيْمُرّ", "bymurr"],
      ["بِتْمُرّ", "bitmurr"],
      ["بْنْمُرّ", "bnmurr"],
      ["بِتْمُرُّو", "bitmurru"],
      ["بْيْمُرُّو", "bymurru"],
    ],
    past: [
      ["مَرِّيت", "marreet"],
      ["مَرِّيت", "marreet"],
      ["مَرِّيتِي", "marreeti"],
      ["مَرّ", "marr"],
      ["مَرِّت", "marrit"],
      ["مَرِّينَا", "marreena"],
      ["مَرِّيتُو", "marreetu"],
      ["مَرُّو", "marru"],
    ],
    negatedPresent: negPrefix([
      ["بْمُرّ", "bmurr"],
      ["بِتْمُرّ", "bitmurr"],
      ["بِتْمُرِّي", "bitmurri"],
      ["بْيْمُرّ", "bymurr"],
      ["بِتْمُرّ", "bitmurr"],
      ["بْنْمُرّ", "bnmurr"],
      ["بِتْمُرُّو", "bitmurru"],
      ["بْيْمُرُّو", "bymurru"],
    ]),
    negatedPast: negPrefix([
      ["مَرِّيت", "marreet"],
      ["مَرِّيت", "marreet"],
      ["مَرِّيتِي", "marreeti"],
      ["مَرّ", "marr"],
      ["مَرِّت", "marrit"],
      ["مَرِّينَا", "marreena"],
      ["مَرِّيتُو", "marreetu"],
      ["مَرُّو", "marru"],
    ]),
    imperative: [
      ["مُرّ", "murr"],
      ["مُرِّي", "murri"],
      ["مُرُّو", "murru"],
    ],
    participle: [
      ["مَارِر", "maarir"],
      ["مَارِر", "maarir"],
      ["مَارَّة", "maarra"],
      ["مَارِر", "maarir"],
      ["مَارَّة", "maarra"],
      ["مَارِّين", "maarreen"],
      ["مَارِّين", "maarreen"],
      ["مَارِّين", "maarreen"],
    ],
  },
  {
    id: "shami-v24",
    unitId: "shami-u16",
    lexemeId: "shami-l719",
    lemmaAr: "جَاب",
    root: "ج-ي-ب",
    meaningEn: "to bring / fetch",
    meaningDe: "",
    verbClass: "hollow",
    frequencyRank: 24,
    notes:
      "Hollow y-verb (unlike u-hollow رَاح/شَاف). Keeps -ee- in the present (بَجِيب) and shortens to -i- in the past (جِبْت). Super handy with indirect clitics: جِبْتْلَك ('I brought for you'), جِبْلِي ('bring me').",
    present: [
      ["بَجِيب", "bajeeb"],
      ["بِتْجِيب", "bitjeeb"],
      ["بِتْجِيبِي", "bitjeebi"],
      ["بْيْجِيب", "byjeeb"],
      ["بِتْجِيب", "bitjeeb"],
      ["بْنْجِيب", "bnjeeb"],
      ["بِتْجِيبُو", "bitjeebu"],
      ["بْيْجِيبُو", "byjeebu"],
    ],
    past: [
      ["جِبْت", "jibt"],
      ["جِبْت", "jibt"],
      ["جِبْتِي", "jibti"],
      ["جَاب", "jaab"],
      ["جَابِت", "jaabit"],
      ["جِبْنَا", "jibna"],
      ["جِبْتُو", "jibtu"],
      ["جَابُو", "jaabu"],
    ],
    negatedPresent: negPrefix([
      ["بَجِيب", "bajeeb"],
      ["بِتْجِيب", "bitjeeb"],
      ["بِتْجِيبِي", "bitjeebi"],
      ["بْيْجِيب", "byjeeb"],
      ["بِتْجِيب", "bitjeeb"],
      ["بْنْجِيب", "bnjeeb"],
      ["بِتْجِيبُو", "bitjeebu"],
      ["بْيْجِيبُو", "byjeebu"],
    ]),
    negatedPast: negPrefix([
      ["جِبْت", "jibt"],
      ["جِبْت", "jibt"],
      ["جِبْتِي", "jibti"],
      ["جَاب", "jaab"],
      ["جَابِت", "jaabit"],
      ["جِبْنَا", "jibna"],
      ["جِبْتُو", "jibtu"],
      ["جَابُو", "jaabu"],
    ]),
    imperative: [
      ["جِيب", "jeeb"],
      ["جِيبِي", "jeebi"],
      ["جِيبُو", "jeebu"],
    ],
    participle: [
      ["جَايِب", "jaayib"],
      ["جَايِب", "jaayib"],
      ["جَايْبِة", "jaaybe"],
      ["جَايِب", "jaayib"],
      ["جَايْبِة", "jaaybe"],
      ["جَايْبِين", "jaaybeen"],
      ["جَايْبِين", "jaaybeen"],
      ["جَايْبِين", "jaaybeen"],
    ],
  },
  {
    id: "shami-v25",
    unitId: "shami-u17",
    lexemeId: "shami-l256",
    lemmaAr: "بَعَت",
    root: "ب-ع-ث",
    meaningEn: "to send",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 25,
    notes:
      "Fusha ث shifts cleanly to plain ت in urban Shami! Final ت merges with past suffix -ت into doubled تّ (بَعَتّ 'I sent'). Pair with لـ for indirect objects: بَعَتْلِي رِسَالِة ('he sent me a message').",
    present: [
      ["بَبْعَت", "bab3at"],
      ["بْتِبْعَت", "btib3at"],
      ["بْتِبْعَتِي", "btib3ati"],
      ["بْيِبْعَت", "byib3at"],
      ["بْتِبْعَت", "btib3at"],
      ["بْنِبْعَت", "bnib3at"],
      ["بْتِبْعَتُو", "btib3atu"],
      ["بْيِبْعَتُو", "byib3atu"],
    ],
    past: [
      ["بَعَتّ", "ba3att"],
      ["بَعَتّ", "ba3att"],
      ["بَعَتِّي", "ba3atti"],
      ["بَعَت", "ba3at"],
      ["بَعَتِت", "ba3atit"],
      ["بَعَتْنَا", "ba3atna"],
      ["بَعَتُّو", "ba3attu"],
      ["بَعَتُو", "ba3atu"],
    ],
    negatedPresent: negPrefix([
      ["بَبْعَت", "bab3at"],
      ["بْتِبْعَت", "btib3at"],
      ["بْتِبْعَتِي", "btib3ati"],
      ["بْيِبْعَت", "byib3at"],
      ["بْتِبْعَت", "btib3at"],
      ["بْنِبْعَت", "bnib3at"],
      ["بْتِبْعَتُو", "btib3atu"],
      ["بْيِبْعَتُو", "byib3atu"],
    ]),
    negatedPast: negPrefix([
      ["بَعَتّ", "ba3att"],
      ["بَعَتّ", "ba3att"],
      ["بَعَتِّي", "ba3atti"],
      ["بَعَت", "ba3at"],
      ["بَعَتِت", "ba3atit"],
      ["بَعَتْنَا", "ba3atna"],
      ["بَعَتُّو", "ba3attu"],
      ["بَعَتُو", "ba3atu"],
    ]),
    imperative: [
      ["ابْعَت", "ib3at"],
      ["ابْعَتِي", "ib3ati"],
      ["ابْعَتُو", "ib3atu"],
    ],
    participle: [
      ["بَاعِت", "baa3it"],
      ["بَاعِت", "baa3it"],
      ["بَاعْتِة", "baa3te"],
      ["بَاعِت", "baa3it"],
      ["بَاعْتِة", "baa3te"],
      ["بَاعْتِين", "baa3teen"],
      ["بَاعْتِين", "baa3teen"],
      ["بَاعْتِين", "baa3teen"],
    ],
  },
  {
    id: "shami-v26",
    unitId: "shami-u17",
    lexemeId: "shami-l512",
    lemmaAr: "سَاعَد",
    root: "س-ع-د",
    meaningEn: "to help",
    meaningDe: "",
    verbClass: "form_iii",
    frequencyRank: 26,
    notes:
      "Form III partner to سَافَر! Takes direct object clitics right on the end: سَاعِدْنِي ('help me'), بَسَاعْدَك ('I'll help you'), فِينَك تْسَاعِدْنِي؟ ('can you help me?').",
    present: [
      ["بَسَاعِد", "basaa3id"],
      ["بِتْسَاعِد", "bitsaa3id"],
      ["بِتْسَاعْدِي", "bitsaa3di"],
      ["بْيْسَاعِد", "bysaa3id"],
      ["بِتْسَاعِد", "bitsaa3id"],
      ["بْنْسَاعِد", "bnsaa3id"],
      ["بِتْسَاعْدُو", "bitsaa3du"],
      ["بْيْسَاعْدُو", "bysaa3du"],
    ],
    past: [
      ["سَاعَدْت", "saa3adt"],
      ["سَاعَدْت", "saa3adt"],
      ["سَاعَدْتِي", "saa3adti"],
      ["سَاعَد", "saa3ad"],
      ["سَاعَدِت", "saa3adit"],
      ["سَاعَدْنَا", "saa3adna"],
      ["سَاعَدْتُو", "saa3adtu"],
      ["سَاعَدُو", "saa3adu"],
    ],
    negatedPresent: negPrefix([
      ["بَسَاعِد", "basaa3id"],
      ["بِتْسَاعِد", "bitsaa3id"],
      ["بِتْسَاعْدِي", "bitsaa3di"],
      ["بْيْسَاعِد", "bysaa3id"],
      ["بِتْسَاعِد", "bitsaa3id"],
      ["بْنْسَاعِد", "bnsaa3id"],
      ["بِتْسَاعْدُو", "bitsaa3du"],
      ["بْيْسَاعْدُو", "bysaa3du"],
    ]),
    negatedPast: negPrefix([
      ["سَاعَدْت", "saa3adt"],
      ["سَاعَدْت", "saa3adt"],
      ["سَاعَدْتِي", "saa3adti"],
      ["سَاعَد", "saa3ad"],
      ["سَاعَدِت", "saa3adit"],
      ["سَاعَدْنَا", "saa3adna"],
      ["سَاعَدْتُو", "saa3adtu"],
      ["سَاعَدُو", "saa3adu"],
    ]),
    imperative: [
      ["سَاعِد", "saa3id"],
      ["سَاعْدِي", "saa3di"],
      ["سَاعْدُو", "saa3du"],
    ],
    participle: [
      ["مْسَاعِد", "msaa3id"],
      ["مْسَاعِد", "msaa3id"],
      ["مْسَاعْدِة", "msaa3de"],
      ["مْسَاعِد", "msaa3id"],
      ["مْسَاعْدِة", "msaa3de"],
      ["مْسَاعْدِين", "msaa3deen"],
      ["مْسَاعْدِين", "msaa3deen"],
      ["مْسَاعْدِين", "msaa3deen"],
    ],
  },
  {
    id: "shami-v27",
    unitId: "shami-u17",
    lexemeId: "shami-l720",
    lemmaAr: "لَاقَى",
    root: "ل-ق-ي",
    meaningEn: "to find / meet up with",
    meaningDe: "",
    verbClass: "defective",
    frequencyRank: 27,
    notes:
      "Form III defective with urban glottal ق = 2 (laa2a, blaa2i). Covers both 'find' (مَا لَاقِيت الْمَفَاتِيح) and 'meet up' (بْلَاقِيك بِالْقَهْوَة). You'll also hear shorter Form I لِقِي (l2eet) for finding lost things.",
    present: [
      ["بْلَاقِي", "blaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بْيْلَاقِي", "bylaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بْنْلَاقِي", "bnlaa2i"],
      ["بِتْلَاقُو", "bitlaa2u"],
      ["بْيْلَاقُو", "bylaa2u"],
    ],
    past: [
      ["لَاقِيت", "laa2eet"],
      ["لَاقِيت", "laa2eet"],
      ["لَاقِيتِي", "laa2eeti"],
      ["لَاقَى", "laa2a"],
      ["لَاقِت", "laa2it"],
      ["لَاقِينَا", "laa2eena"],
      ["لَاقِيتُو", "laa2eetu"],
      ["لَاقُو", "laa2u"],
    ],
    negatedPresent: negPrefix([
      ["بْلَاقِي", "blaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بْيْلَاقِي", "bylaa2i"],
      ["بِتْلَاقِي", "bitlaa2i"],
      ["بْنْلَاقِي", "bnlaa2i"],
      ["بِتْلَاقُو", "bitlaa2u"],
      ["بْيْلَاقُو", "bylaa2u"],
    ]),
    negatedPast: negPrefix([
      ["لَاقِيت", "laa2eet"],
      ["لَاقِيت", "laa2eet"],
      ["لَاقِيتِي", "laa2eeti"],
      ["لَاقَى", "laa2a"],
      ["لَاقِت", "laa2it"],
      ["لَاقِينَا", "laa2eena"],
      ["لَاقِيتُو", "laa2eetu"],
      ["لَاقُو", "laa2u"],
    ]),
    imperative: [
      ["لَاقِي", "laa2i"],
      ["لَاقِي", "laa2i"],
      ["لَاقُو", "laa2u"],
    ],
    participle: [
      ["مْلَاقِي", "mlaa2i"],
      ["مْلَاقِي", "mlaa2i"],
      ["مْلَاقْيِة", "mlaa2ye"],
      ["مْلَاقِي", "mlaa2i"],
      ["مْلَاقْيِة", "mlaa2ye"],
      ["مْلَاقْيِين", "mlaa2yeen"],
      ["مْلَاقْيِين", "mlaa2yeen"],
      ["مْلَاقْيِين", "mlaa2yeen"],
    ],
  },
  {
    id: "shami-v28",
    unitId: "shami-u18",
    lexemeId: "shami-l721",
    lemmaAr: "غَيَّر",
    root: "غ-ي-ر",
    meaningEn: "to change / swap",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 28,
    notes:
      "Form II with shadda on يّ. The everyday Levantine verb for changing plans, clothes, or your mind: غَيَّرْت رَأْيِي ('I changed my mind'). Synonym بَدَّل is also widely used when swapping items.",
    present: [
      ["بْغَيِّر", "bghayyir"],
      ["بِتْغَيِّر", "bitghayyir"],
      ["بِتْغَيِّرِي", "bitghayyiri"],
      ["بْيْغَيِّر", "byghayyir"],
      ["بِتْغَيِّر", "bitghayyir"],
      ["بْنْغَيِّر", "bnghayyir"],
      ["بِتْغَيِّرُو", "bitghayyiru"],
      ["بْيْغَيِّرُو", "byghayyiru"],
    ],
    past: [
      ["غَيَّرْت", "ghayyart"],
      ["غَيَّرْت", "ghayyart"],
      ["غَيَّرْتِي", "ghayyarti"],
      ["غَيَّر", "ghayyar"],
      ["غَيَّرِت", "ghayyarit"],
      ["غَيَّرْنَا", "ghayyarna"],
      ["غَيَّرْتُو", "ghayyartu"],
      ["غَيَّرُو", "ghayyaru"],
    ],
    negatedPresent: negPrefix([
      ["بْغَيِّر", "bghayyir"],
      ["بِتْغَيِّر", "bitghayyir"],
      ["بِتْغَيِّرِي", "bitghayyiri"],
      ["بْيْغَيِّر", "byghayyir"],
      ["بِتْغَيِّر", "bitghayyir"],
      ["بْنْغَيِّر", "bnghayyir"],
      ["بِتْغَيِّرُو", "bitghayyiru"],
      ["بْيْغَيِّرُو", "byghayyiru"],
    ]),
    negatedPast: negPrefix([
      ["غَيَّرْت", "ghayyart"],
      ["غَيَّرْت", "ghayyart"],
      ["غَيَّرْتِي", "ghayyarti"],
      ["غَيَّر", "ghayyar"],
      ["غَيَّرِت", "ghayyarit"],
      ["غَيَّرْنَا", "ghayyarna"],
      ["غَيَّرْتُو", "ghayyartu"],
      ["غَيَّرُو", "ghayyaru"],
    ]),
    imperative: [
      ["غَيِّر", "ghayyir"],
      ["غَيِّرِي", "ghayyiri"],
      ["غَيِّرُو", "ghayyiru"],
    ],
    participle: [
      ["مْغَيِّر", "mghayyir"],
      ["مْغَيِّر", "mghayyir"],
      ["مْغَيِّرِة", "mghayyire"],
      ["مْغَيِّر", "mghayyir"],
      ["مْغَيِّرِة", "mghayyire"],
      ["مْغَيِّرِين", "mghayyireen"],
      ["مْغَيِّرِين", "mghayyireen"],
      ["مْغَيِّرِين", "mghayyireen"],
    ],
  },
  {
    id: "shami-v29",
    unitId: "shami-u18",
    lexemeId: "shami-l286",
    lemmaAr: "فَكَّر",
    root: "ف-ك-ر",
    meaningEn: "to think / suppose",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 29,
    notes:
      "Form II with shadda on كّ. In Shami, فَكَّر covers both 'think/ponder' (بْفَكِّر بِالْمَوْضُوع) and 'assume/thought' (فَكَّرْتَك رِحْت = 'I thought you left!'). Contrast with Maghrebi Darja, which uses خَمَّم for 'think' and فَكَّر for 'remind'!",
    present: [
      ["بْفَكِّر", "bfakkir"],
      ["بِتْفَكِّر", "bitfakkir"],
      ["بِتْفَكِّرِي", "bitfakkiri"],
      ["بْيْفَكِّر", "byfakkir"],
      ["بِتْفَكِّر", "bitfakkir"],
      ["بْنْفَكِّر", "bnfakkir"],
      ["بِتْفَكِّرُو", "bitfakkiru"],
      ["بْيْفَكِّرُو", "byfakkiru"],
    ],
    past: [
      ["فَكَّرْت", "fakkart"],
      ["فَكَّرْت", "fakkart"],
      ["فَكَّرْتِي", "fakkarti"],
      ["فَكَّر", "fakkar"],
      ["فَكَّرِت", "fakkarit"],
      ["فَكَّرْنَا", "fakkarna"],
      ["فَكَّرْتُو", "fakkartu"],
      ["فَكَّرُو", "fakkaru"],
    ],
    negatedPresent: negPrefix([
      ["بْفَكِّر", "bfakkir"],
      ["بِتْفَكِّر", "bitfakkir"],
      ["بِتْفَكِّرِي", "bitfakkiri"],
      ["بْيْفَكِّر", "byfakkir"],
      ["بِتْفَكِّر", "bitfakkir"],
      ["بْنْفَكِّر", "bnfakkir"],
      ["بِتْفَكِّرُو", "bitfakkiru"],
      ["بْيْفَكِّرُو", "byfakkiru"],
    ]),
    negatedPast: negPrefix([
      ["فَكَّرْت", "fakkart"],
      ["فَكَّرْت", "fakkart"],
      ["فَكَّرْتِي", "fakkarti"],
      ["فَكَّر", "fakkar"],
      ["فَكَّرِت", "fakkarit"],
      ["فَكَّرْنَا", "fakkarna"],
      ["فَكَّرْتُو", "fakkartu"],
      ["فَكَّرُو", "fakkaru"],
    ]),
    imperative: [
      ["فَكِّر", "fakkir"],
      ["فَكِّرِي", "fakkiri"],
      ["فَكِّرُو", "fakkiru"],
    ],
    participle: [
      ["مْفَكِّر", "mfakkir"],
      ["مْفَكِّر", "mfakkir"],
      ["مْفَكِّرِة", "mfakkire"],
      ["مْفَكِّر", "mfakkir"],
      ["مْفَكِّرِة", "mfakkire"],
      ["مْفَكِّرِين", "mfakkireen"],
      ["مْفَكِّرِين", "mfakkireen"],
      ["مْفَكِّرِين", "mfakkireen"],
    ],
  },
  {
    id: "shami-v30",
    unitId: "shami-u18",
    lexemeId: "shami-l722",
    lemmaAr: "طَلَب",
    root: "ط-ل-ب",
    meaningEn: "to order / ask for / request",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 30,
    notes:
      "Regular a-u verb with emphatic ط (T). Use at restaurants (طَلَبْنَا أَكِل), shops, or with مِن for favors (طَلَبْت مِنُّه يْسَاعِدْنِي). Note the participle طَالِب also doubles as the noun 'student'.",
    present: [
      ["بَطْلُب", "baTlub"],
      ["بْتِطْلُب", "btiTlub"],
      ["بْتِطْلْبِي", "btiTlbi"],
      ["بْيِطْلُب", "byiTlub"],
      ["بْتِطْلُب", "btiTlub"],
      ["بْنِطْلُب", "bniTlub"],
      ["بْتِطْلْبُو", "btiTlbu"],
      ["بْيِطْلْبُو", "byiTlbu"],
    ],
    past: [
      ["طَلَبْت", "Talabt"],
      ["طَلَبْت", "Talabt"],
      ["طَلَبْتِي", "Talabti"],
      ["طَلَب", "Talab"],
      ["طَلَبِت", "Talabit"],
      ["طَلَبْنَا", "Talabna"],
      ["طَلَبْتُو", "Talabtu"],
      ["طَلَبُو", "Talabu"],
    ],
    negatedPresent: negPrefix([
      ["بَطْلُب", "baTlub"],
      ["بْتِطْلُب", "btiTlub"],
      ["بْتِطْلْبِي", "btiTlbi"],
      ["بْيِطْلُب", "byiTlub"],
      ["بْتِطْلُب", "btiTlub"],
      ["بْنِطْلُب", "bniTlub"],
      ["بْتِطْلْبُو", "btiTlbu"],
      ["بْيِطْلْبُو", "byiTlbu"],
    ]),
    negatedPast: negPrefix([
      ["طَلَبْت", "Talabt"],
      ["طَلَبْت", "Talabt"],
      ["طَلَبْتِي", "Talabti"],
      ["طَلَب", "Talab"],
      ["طَلَبِت", "Talabit"],
      ["طَلَبْنَا", "Talabna"],
      ["طَلَبْتُو", "Talabtu"],
      ["طَلَبُو", "Talabu"],
    ]),
    imperative: [
      ["اطْلُب", "iTlub"],
      ["اطْلْبِي", "iTlbi"],
      ["اطْلْبُو", "iTlbu"],
    ],
    participle: [
      ["طَالِب", "Taalib"],
      ["طَالِب", "Taalib"],
      ["طَالْبِة", "Taalbe"],
      ["طَالِب", "Taalib"],
      ["طَالْبِة", "Taalbe"],
      ["طَالْبِين", "Taalbeen"],
      ["طَالْبِين", "Taalbeen"],
      ["طَالْبِين", "Taalbeen"],
    ],
  },
  {
    id: "shami-v31",
    unitId: "shami-u19",
    lexemeId: "shami-l723",
    lemmaAr: "سَكَن",
    root: "س-ك-ن",
    meaningEn: "to live / reside",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 31,
    notes:
      "Regular a-u verb like كَتَب and طَلَب. In everyday urban chat, the active participle سَاكِن ('living / residing') is even more common than the present tense: وِين سَاكِن؟ ('where do you live?'). Notice 1p past merges the two نs into نَّا: سَكَنَّا.",
    present: [
      ["بَسْكُن", "baskun"],
      ["بْتِسْكُن", "btiskun"],
      ["بْتِسْكْنِي", "btiskni"],
      ["بْيِسْكُن", "byiskun"],
      ["بْتِسْكُن", "btiskun"],
      ["بْنِسْكُن", "bniskun"],
      ["بْتِسْكْنُو", "btisknu"],
      ["بْيِسْكْنُو", "byisknu"],
    ],
    past: [
      ["سَكَنْت", "sakant"],
      ["سَكَنْت", "sakant"],
      ["سَكَنْتِي", "sakanti"],
      ["سَكَن", "sakan"],
      ["سَكَنِت", "sakanit"],
      ["سَكَنَّا", "sakanna"],
      ["سَكَنْتُو", "sakantu"],
      ["سَكَنُو", "sakanu"],
    ],
    negatedPresent: negPrefix([
      ["بَسْكُن", "baskun"],
      ["بْتِسْكُن", "btiskun"],
      ["بْتِسْكْنِي", "btiskni"],
      ["بْيِسْكُن", "byiskun"],
      ["بْتِسْكُن", "btiskun"],
      ["بْنِسْكُن", "bniskun"],
      ["بْتِسْكْنُو", "btisknu"],
      ["بْيِسْكْنُو", "byisknu"],
    ]),
    negatedPast: negPrefix([
      ["سَكَنْت", "sakant"],
      ["سَكَنْت", "sakant"],
      ["سَكَنْتِي", "sakanti"],
      ["سَكَن", "sakan"],
      ["سَكَنِت", "sakanit"],
      ["سَكَنَّا", "sakanna"],
      ["سَكَنْتُو", "sakantu"],
      ["سَكَنُو", "sakanu"],
    ]),
    imperative: [
      ["اسْكُن", "iskun"],
      ["اسْكْنِي", "iskni"],
      ["اسْكْنُو", "isknu"],
    ],
    participle: [
      ["سَاكِن", "saakin"],
      ["سَاكِن", "saakin"],
      ["سَاكْنِة", "saakne"],
      ["سَاكِن", "saakin"],
      ["سَاكْنِة", "saakne"],
      ["سَاكْنِين", "saakneen"],
      ["سَاكْنِين", "saakneen"],
      ["سَاكْنِين", "saakneen"],
    ],
  },
  {
    id: "shami-v32",
    unitId: "shami-u19",
    lexemeId: "shami-l724",
    lemmaAr: "تَعَرَّف",
    root: "ع-ر-ف",
    meaningEn: "to get to know / meet (someone)",
    meaningDe: "",
    verbClass: "form_v",
    frequencyRank: 32,
    notes:
      "Form V built directly from root ع-ر-ف ('know', v12 عِرِف). Always pairs with عَلَى: تْعَرَّفْت عَلِيه ('I got to know him'). Remember urban present keeps the بـ prefix right before تـ: بِتْعَرَّف / بْتِتْعَرَّف.",
    present: [
      ["بِتْعَرَّف", "bit3arraf"],
      ["بْتِتْعَرَّف", "btit3arraf"],
      ["بْتِتْعَرَّفِي", "btit3arrafi"],
      ["بْيِتْعَرَّف", "byit3arraf"],
      ["بْتِتْعَرَّف", "btit3arraf"],
      ["بْنِتْعَرَّف", "bnit3arraf"],
      ["بْتِتْعَرَّفُو", "btit3arrafu"],
      ["بْيِتْعَرَّفُو", "byit3arrafu"],
    ],
    past: [
      ["تْعَرَّفْت", "t3arraft"],
      ["تْعَرَّفْت", "t3arraft"],
      ["تْعَرَّفْتِي", "t3arrafti"],
      ["تَعَرَّف", "ta3arraf"],
      ["تْعَرَّفِت", "t3arrafit"],
      ["تْعَرَّفْنَا", "t3arrafna"],
      ["تْعَرَّفْتُو", "t3arraftu"],
      ["تْعَرَّفُو", "t3arrafu"],
    ],
    negatedPresent: negPrefix([
      ["بِتْعَرَّف", "bit3arraf"],
      ["بْتِتْعَرَّف", "btit3arraf"],
      ["بْتِتْعَرَّفِي", "btit3arrafi"],
      ["بْيِتْعَرَّف", "byit3arraf"],
      ["بْتِتْعَرَّف", "btit3arraf"],
      ["بْنِتْعَرَّف", "bnit3arraf"],
      ["بْتِتْعَرَّفُو", "btit3arrafu"],
      ["بْيِتْعَرَّفُو", "byit3arrafu"],
    ]),
    negatedPast: negPrefix([
      ["تْعَرَّفْت", "t3arraft"],
      ["تْعَرَّفْت", "t3arraft"],
      ["تْعَرَّفْتِي", "t3arrafti"],
      ["تَعَرَّف", "ta3arraf"],
      ["تْعَرَّفِت", "t3arrafit"],
      ["تْعَرَّفْنَا", "t3arrafna"],
      ["تْعَرَّفْتُو", "t3arraftu"],
      ["تْعَرَّفُو", "t3arrafu"],
    ]),
    imperative: [
      ["تْعَرَّف", "t3arraf"],
      ["تْعَرَّفِي", "t3arrafi"],
      ["تْعَرَّفُو", "t3arrafu"],
    ],
    participle: [
      ["مِتْعَرِّف", "mit3arrif"],
      ["مِتْعَرِّف", "mit3arrif"],
      ["مِتْعَرِّفِة", "mit3arrife"],
      ["مِتْعَرِّف", "mit3arrif"],
      ["مِتْعَرِّفِة", "mit3arrife"],
      ["مِتْعَرِّفِين", "mit3arrifeen"],
      ["مِتْعَرِّفِين", "mit3arrifeen"],
      ["مِتْعَرِّفِين", "mit3arrifeen"],
    ],
  },
  {
    id: "shami-v33",
    unitId: "shami-u20",
    lexemeId: "shami-l725",
    lemmaAr: "اسْتَنَّى",
    root: "أ-ن-ي",
    meaningEn: "to wait (for)",
    meaningDe: "",
    verbClass: "form_x",
    frequencyRank: 33,
    notes:
      "Form X defective verb — one of the single most frequent verbs in Levantine daily life! Attach the object straight on: اسْتَنَّانِي ('wait for me'), اسْتَنَّى شْوَيّ ('hold on a second'). Past takes -ee- just like حَكَى (اسْتَنِّيت).",
    present: [
      ["بَسْتَنَّى", "bastanna"],
      ["بْتِسْتَنَّى", "btistanna"],
      ["بْتِسْتَنِّي", "btistanni"],
      ["بْيِسْتَنَّى", "byistanna"],
      ["بْتِسْتَنَّى", "btistanna"],
      ["بْنِسْتَنَّى", "bnistanna"],
      ["بْتِسْتَنُّو", "btistannu"],
      ["بْيِسْتَنُّو", "byistannu"],
    ],
    past: [
      ["اسْتَنِّيت", "istanneet"],
      ["اسْتَنِّيت", "istanneet"],
      ["اسْتَنِّيتِي", "istanneeti"],
      ["اسْتَنَّى", "istanna"],
      ["اسْتَنِّت", "istannit"],
      ["اسْتَنِّينَا", "istanneena"],
      ["اسْتَنِّيتُو", "istanneetu"],
      ["اسْتَنُّو", "istannu"],
    ],
    negatedPresent: negPrefix([
      ["بَسْتَنَّى", "bastanna"],
      ["بْتِسْتَنَّى", "btistanna"],
      ["بْتِسْتَنِّي", "btistanni"],
      ["بْيِسْتَنَّى", "byistanna"],
      ["بْتِسْتَنَّى", "btistanna"],
      ["بْنِسْتَنَّى", "bnistanna"],
      ["بْتِسْتَنُّو", "btistannu"],
      ["بْيِسْتَنُّو", "byistannu"],
    ]),
    negatedPast: negPrefix([
      ["اسْتَنِّيت", "istanneet"],
      ["اسْتَنِّيت", "istanneet"],
      ["اسْتَنِّيتِي", "istanneeti"],
      ["اسْتَنَّى", "istanna"],
      ["اسْتَنِّت", "istannit"],
      ["اسْتَنِّينَا", "istanneena"],
      ["اسْتَنِّيتُو", "istanneetu"],
      ["اسْتَنُّو", "istannu"],
    ]),
    imperative: [
      ["اسْتَنَّى", "istanna"],
      ["اسْتَنِّي", "istanni"],
      ["اسْتَنُّو", "istannu"],
    ],
    participle: [
      ["مِسْتَنِّي", "mistanni"],
      ["مِسْتَنِّي", "mistanni"],
      ["مِسْتَنِّيِة", "mistanniyye"],
      ["مِسْتَنِّي", "mistanni"],
      ["مِسْتَنِّيِة", "mistanniyye"],
      ["مِسْتَنِّيِين", "mistanniyeen"],
      ["مِسْتَنِّيِين", "mistanniyeen"],
      ["مِسْتَنِّيِين", "mistanniyeen"],
    ],
  },
  {
    id: "shami-v34",
    unitId: "shami-u20",
    lexemeId: "shami-l378",
    lemmaAr: "رَنّ",
    root: "ر-ن-ن",
    meaningEn: "to call (phone) / ring",
    meaningDe: "",
    verbClass: "doubled",
    frequencyRank: 34,
    notes:
      "Doubled geminate verb (like حَبّ and مَرّ). Urban Shami uses رَنّ عَلَى (or لـ) constantly for phoning someone: بْرِنِّلَّك بَعْدِين ('I'll give you a ring later'). More casual than اتَّصَل; in Lebanon you'll also hear تَلْفَن.",
    present: [
      ["بْرِنّ", "brinn"],
      ["بِتْرِنّ", "bitrinn"],
      ["بِتْرِنِّي", "bitrinni"],
      ["بْيْرِنّ", "byrinn"],
      ["بِتْرِنّ", "bitrinn"],
      ["بْنْرِنّ", "bnrinn"],
      ["بِتْرِنُّو", "bitrinnu"],
      ["بْيْرِنُّو", "byrinnu"],
    ],
    past: [
      ["رَنِّيت", "ranneet"],
      ["رَنِّيت", "ranneet"],
      ["رَنِّيتِي", "ranneeti"],
      ["رَنّ", "rann"],
      ["رَنِّت", "rannit"],
      ["رَنِّينَا", "ranneena"],
      ["رَنِّيتُو", "ranneetu"],
      ["رَنُّو", "rannu"],
    ],
    negatedPresent: negPrefix([
      ["بْرِنّ", "brinn"],
      ["بِتْرِنّ", "bitrinn"],
      ["بِتْرِنِّي", "bitrinni"],
      ["بْيْرِنّ", "byrinn"],
      ["بِتْرِنّ", "bitrinn"],
      ["بْنْرِنّ", "bnrinn"],
      ["بِتْرِنُّو", "bitrinnu"],
      ["بْيْرِنُّو", "byrinnu"],
    ]),
    negatedPast: negPrefix([
      ["رَنِّيت", "ranneet"],
      ["رَنِّيت", "ranneet"],
      ["رَنِّيتِي", "ranneeti"],
      ["رَنّ", "rann"],
      ["رَنِّت", "rannit"],
      ["رَنِّينَا", "ranneena"],
      ["رَنِّيتُو", "ranneetu"],
      ["رَنُّو", "rannu"],
    ]),
    imperative: [
      ["رِنّ", "rinn"],
      ["رِنِّي", "rinni"],
      ["رِنُّو", "rinnu"],
    ],
    participle: [
      ["رَانِن", "raanin"],
      ["رَانِن", "raanin"],
      ["رَانَّة", "raanna"],
      ["رَانِن", "raanin"],
      ["رَانَّة", "raanna"],
      ["رَانِّين", "raanneen"],
      ["رَانِّين", "raanneen"],
      ["رَانِّين", "raanneen"],
    ],
  },
  {
    id: "shami-v35",
    unitId: "shami-u21",
    lexemeId: "shami-l726",
    lemmaAr: "فَتَح",
    root: "ف-ت-ح",
    meaningEn: "to open / turn on",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 35,
    notes:
      "Regular a-a verb (like دَفَع). Covers doors, windows, shops, and even lights/taps/apps (افْتَح الْبَاب / افْتَح الضَّوّ). Active participle فَاتِح means 'open' for a shop: الدُّكَّان فَاتِح هَلَّق؟",
    present: [
      ["بَفْتَح", "bafta7"],
      ["بْتِفْتَح", "btifta7"],
      ["بْتِفْتَحِي", "btifta7i"],
      ["بْيِفْتَح", "byifta7"],
      ["بْتِفْتَح", "btifta7"],
      ["بْنِفْتَح", "bnifta7"],
      ["بْتِفْتَحُو", "btifta7u"],
      ["بْيِفْتَحُو", "byifta7u"],
    ],
    past: [
      ["فَتَحْت", "fata7t"],
      ["فَتَحْت", "fata7t"],
      ["فَتَحْتِي", "fata7ti"],
      ["فَتَح", "fata7"],
      ["فَتَحِت", "fata7it"],
      ["فَتَحْنَا", "fata7na"],
      ["فَتَحْتُو", "fata7tu"],
      ["فَتَحُو", "fata7u"],
    ],
    negatedPresent: negPrefix([
      ["بَفْتَح", "bafta7"],
      ["بْتِفْتَح", "btifta7"],
      ["بْتِفْتَحِي", "btifta7i"],
      ["بْيِفْتَح", "byifta7"],
      ["بْتِفْتَح", "btifta7"],
      ["بْنِفْتَح", "bnifta7"],
      ["بْتِفْتَحُو", "btifta7u"],
      ["بْيِفْتَحُو", "byifta7u"],
    ]),
    negatedPast: negPrefix([
      ["فَتَحْت", "fata7t"],
      ["فَتَحْت", "fata7t"],
      ["فَتَحْتِي", "fata7ti"],
      ["فَتَح", "fata7"],
      ["فَتَحِت", "fata7it"],
      ["فَتَحْنَا", "fata7na"],
      ["فَتَحْتُو", "fata7tu"],
      ["فَتَحُو", "fata7u"],
    ]),
    imperative: [
      ["افْتَح", "ifta7"],
      ["افْتَحِي", "ifta7i"],
      ["افْتَحُو", "ifta7u"],
    ],
    participle: [
      ["فَاتِح", "faati7"],
      ["فَاتِح", "faati7"],
      ["فَاتْحَة", "faat7a"],
      ["فَاتِح", "faati7"],
      ["فَاتْحَة", "faat7a"],
      ["فَاتْحِين", "faat7een"],
      ["فَاتْحِين", "faat7een"],
      ["فَاتْحِين", "faat7een"],
    ],
  },
  {
    id: "shami-v36",
    unitId: "shami-u21",
    lexemeId: "shami-l727",
    lemmaAr: "سَكَّر",
    root: "س-ك-ر",
    meaningEn: "to close / lock / turn off",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 36,
    notes:
      "Form II opposite of فَتَح — used for doors, shops, phones, lights, and water valves (سَكِّر الْمَحْبَس 'shut the valve!'). Watch the vowel contrast on the participle: active مْسَكِّر (msakkir, 'closing') vs passive مْسَكَّر (msakkar, 'closed', e.g., الْمَحَلّ مْسَكَّر).",
    present: [
      ["بْسَكِّر", "bsakkir"],
      ["بِتْسَكِّر", "bitsakkir"],
      ["بِتْسَكِّرِي", "bitsakkiri"],
      ["بْيْسَكِّر", "bysakkir"],
      ["بِتْسَكِّر", "bitsakkir"],
      ["بْنْسَكِّر", "bnsakkir"],
      ["بِتْسَكِّرُو", "bitsakkiru"],
      ["بْيْسَكِّرُو", "bysakkiru"],
    ],
    past: [
      ["سَكَّرْت", "sakkart"],
      ["سَكَّرْت", "sakkart"],
      ["سَكَّرْتِي", "sakkarti"],
      ["سَكَّر", "sakkar"],
      ["سَكَّرِت", "sakkarit"],
      ["سَكَّرْنَا", "sakkarna"],
      ["سَكَّرْتُو", "sakkartu"],
      ["سَكَّرُو", "sakkaru"],
    ],
    negatedPresent: negPrefix([
      ["بْسَكِّر", "bsakkir"],
      ["بِتْسَكِّر", "bitsakkir"],
      ["بِتْسَكِّرِي", "bitsakkiri"],
      ["بْيْسَكِّر", "bysakkir"],
      ["بِتْسَكِّر", "bitsakkir"],
      ["بْنْسَكِّر", "bnsakkir"],
      ["بِتْسَكِّرُو", "bitsakkiru"],
      ["بْيْسَكِّرُو", "bysakkiru"],
    ]),
    negatedPast: negPrefix([
      ["سَكَّرْت", "sakkart"],
      ["سَكَّرْت", "sakkart"],
      ["سَكَّرْتِي", "sakkarti"],
      ["سَكَّر", "sakkar"],
      ["سَكَّرِت", "sakkarit"],
      ["سَكَّرْنَا", "sakkarna"],
      ["سَكَّرْتُو", "sakkartu"],
      ["سَكَّرُو", "sakkaru"],
    ]),
    imperative: [
      ["سَكِّر", "sakkir"],
      ["سَكِّرِي", "sakkiri"],
      ["سَكِّرُو", "sakkiru"],
    ],
    participle: [
      ["مْسَكِّر", "msakkir"],
      ["مْسَكِّر", "msakkir"],
      ["مْسَكِّرِة", "msakkire"],
      ["مْسَكِّر", "msakkir"],
      ["مْسَكِّرِة", "msakkire"],
      ["مْسَكِّرِين", "msakkireen"],
      ["مْسَكِّرِين", "msakkireen"],
      ["مْسَكِّرِين", "msakkireen"],
    ],
  },
];

export const SHAMI_A2_VERBS: VerbInsert[] = RAW_A2_VERBS.map((v) => {
  const conjugations: VerbConjugations = {
    present: buildMap(KEYS, v.present),
    past: buildMap(KEYS, v.past),
    negatedPresent: buildMap(KEYS, v.negatedPresent),
    negatedPast: buildMap(KEYS, v.negatedPast),
    imperative: buildMap(IMP_KEYS, v.imperative),
    participle: buildMap(KEYS, v.participle),
  };
  return {
    id: v.id,
    dialectId: "shami",
    unitId: v.unitId,
    lexemeId: v.lexemeId,
    lemmaAr: v.lemmaAr,
    lemmaPlain: stripArabicDiacritics(v.lemmaAr),
    root: v.root,
    meaningEn: v.meaningEn,
    meaningDe: v.meaningDe,
    verbClass: v.verbClass,
    frequencyRank: v.frequencyRank,
    conjugations,
    notes: v.notes,
  };
});

// ---------------------------------------------------------------------------
// 8 Branching A2 Urban Shami Scenarios (shami-sc14..shami-sc21)
// ---------------------------------------------------------------------------

function c(
  id: string,
  ar: string,
  tr: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice {
  return {
    id,
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    isBest,
    feedback,
    ...(nextTurnId ? { nextTurnId } : {}),
  };
}

function npc(
  id: string,
  speakerName: string,
  ar: string,
  tr: string,
  en: string,
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "npc",
    speakerName,
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    ...(hint ? { hint } : {}),
  };
}

function user(
  id: string,
  ar: string,
  tr: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "user",
    speakerName: "You",
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    choices,
    ...(hint ? { hint } : {}),
  };
}

export const SHAMI_A2_SCENARIOS: ScenarioInsert[] = [
  // 14. Unit 16 — Past storytelling + kaan (chaotic weekend trip)
  {
    id: "shami-sc14",
    dialectId: "shami",
    unitId: "shami-u16",
    slug: "chaotic-weekend-byblos-story",
    title: "A Chaotic Weekend Trip to Byblos",
    setting: "Sunday morning coffee at a neighborhood café after a wild weekend trip to Byblos (Jbeil).",
    difficulty: 2,
    objective:
      "Chain past-tense events using كَان / كِنَّا / مَا كَان, سَافَرْنَا, مَرَّيْنَا, نْسِيت, and جَاب across branching plot twists.",
    roleplayPrompt:
      "You are Tarek catching up with a friend over morning coffee. React warmly in neutral urban Shami as their weekend story goes sideways.",
    vocabFocus: ["سَافَرْنَا", "كِنَّا", "كَانِت", "مَا كَان فِيه", "نْسِيت", "مَرَّيْنَا"],
    sortOrder: 14,
    turns: [
      npc(
        "t1",
        "Tarek",
        "صَبَاح الْخِير يَا زَلَمِة! سَافَرْتُو عَ جْبِيل بِالْوِيك إِنْد وَلَّا مَا رِحْتُو؟",
        "Sabaa7 il-kheer ya zalame! saafartu 3a jbeel bil-week end walla ma ri7tu?",
        "Morning man! Did you guys head up to Byblos for the weekend or didn't you go?"
      ),
      user(
        "t2",
        "سَافَرْنَا، بَسّ السَّيَّارَة خِرْبِت مَعْنَا عَ الطَّرِيق!",
        "saafarna, bas is-sayyaara khirbit ma3na 3aT-Taree2!",
        "We went, but the car broke down on us along the way!",
        [
          c(
            "c1",
            "سَافَرْنَا، بَسّ السَّيَّارَة خِرْبِت مَعْنَا عَ الطَّرِيق!",
            "saafarna, bas is-sayyaara khirbit ma3na 3aT-Taree2!",
            "We went, but the car broke down on us along the way!",
            true,
            "Pure Levantine storytelling! سَافَرْنَا + خِرْبِت مَعْنَا ('broke down on us') sets the scene effortlessly.",
            "t3a"
          ),
          c(
            "c2",
            "إِي سَافَرْنَا، بَسّ رَاح عَلِينَا أَوَّل بَاص الصُّبْح!",
            "ee saafarna, bas raa7 3aleena awwal baaS iS-Sub7!",
            "Yeah we went, but we missed the first morning bus!",
            false,
            "Great idiom too! رَاح عَلِينَا ('got away from us / we missed it') opens the bus branch.",
            "t3b"
          ),
          c(
            "c3",
            "سَافَرْنَا، بَسّ نْسِيت الْهَوِيِّة وَالْجِزْدَان بِالْبَيْت!",
            "saafarna, bas nseet il-hawiyye wil-jizdaan bil-bayt!",
            "We went, but I forgot my ID and wallet at home!",
            false,
            "Fun chaos branch! Watch how نْسِيت pairs with authentic urban جِزْدَان (wallet).",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Tarek",
        "يَا حَرَام! وَكِيف دَبَّرْتُو حَالْكُن؟ كَان فِيه إِرْسَال لَتْرِنُّو عَ حَدَا؟",
        "ya 7araam! w keef dabbartu 7aalkon? kaan fee irsaal latrinnu 3a 7ada?",
        "Oh no! And how did you manage? Was there signal to call someone?"
      ),
      user(
        "t4a",
        "مَا كَان فِيه إِرْسَال، بَسّ شَبّ سَاعَدْنَا وَأَخَدْنَا بِسَيَّارْتُه.",
        "ma kaan fee irsaal, bas shabb saa3adna w akhadna bsayyaarto.",
        "There wasn't any signal, but a guy helped us and gave us a ride in his car.",
        [
          c(
            "c1",
            "مَا كَان فِيه إِرْسَال، بَسّ شَبّ سَاعَدْنَا وَأَخَدْنَا بِسَيَّارْتُه.",
            "ma kaan fee irsaal, bas shabb saa3adna w akhadna bsayyaarto.",
            "There wasn't any signal, but a guy helped us and gave us a ride in his car.",
            true,
            "Textbook past existential negation: مَا كَان فِيه — clean, zero suffix needed!",
            "t5"
          ),
          c(
            "c2",
            "مَا فِيه إِرْسَال مْبَارِح بَالْمَرَّة، فَمْشِينَا كْتِير عَ الْأَجْدَام لَلْمَحَطَّة.",
            "ma fee irsaal mbaari7 bil-marra, famsheena kteer 3al-ajdaam lal-ma7aTTa.",
            "There isn't signal yesterday at all, so we walked a lot on foot to the station.",
            false,
            "Careful with tense! For past 'there wasn't', place كَان right after مَا: مَا كَان فِيه.",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Tarek",
        "يَا سَاتِر! وَالْبَاص التَّانِي كَان مْنِيح وَلَّا مَعْجُوق؟",
        "ya saatir! wil-baaS it-taani kaan mnee7 walla ma3joo2?",
        "Yikes! And was the second bus decent or jammed full?"
      ),
      user(
        "t4b",
        "كَان مَعْجُوق عَ الْآخِر، ضَلِّينَا وَاقْفِين سَاعَة كَامْلِة!",
        "kaan ma3joo2 3al-aakhir, Dalleena waa2feen saa3a kaamle!",
        "It was totally packed, we stayed standing for a whole hour!",
        [
          c(
            "c1",
            "كَان مَعْجُوق عَ الْآخِر، ضَلِّينَا وَاقْفِين سَاعَة كَامْلِة!",
            "kaan ma3joo2 3al-aakhir, Dalleena waa2feen saa3a kaamle!",
            "It was totally packed, we stayed standing for a whole hour!",
            true,
            "Native urban rhythm! ضَلِّينَا + participle (وَاقْفِين) means 'we kept on standing'.",
            "t5"
          ),
          c(
            "c2",
            "كِنَّا مْتْدَايْقِين شْوَيّ، بَسّ الْحَمْدُ لِلَّه وَصَلْنَا بِالْآخِر عَ الْوَقْت.",
            "kinna mtdaay2een shwayy, bas il-7amdulillah waSalna bil-aakhir 3al-wa2t.",
            "We were a bit annoyed, but thank God we arrived in the end on time.",
            false,
            "Also crisp! Nice use of كِنَّا + plural adjective مْتْدَايْقِين.",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Tarek",
        "وَلَاك! وَرَفِيقَك كَان مَعُه مَصَارِي وَلَّا ضَلِّيتُو بْلَا كَاش؟",
        "walaak! w rafee2ak kaan ma3o maSaari walla Dalleetu bla kaash?",
        "Whoa! And did your friend have money on him or were you stuck without cash?"
      ),
      user(
        "t4c",
        "الْحَمْدُ لِلَّه كَان مَعُه مَصَارِي وَدَفَع كُلّ إِشِي!",
        "il-7amdu lillaah kaan ma3o maSaari w dafa3 kill ishi!",
        "Thank God he had cash on him and paid for everything!",
        [
          c(
            "c1",
            "الْحَمْدُ لِلَّه كَان مَعُه مَصَارِي وَدَفَع كُلّ إِشِي!",
            "il-7amdu lillaah kaan ma3o maSaari w dafa3 kill ishi!",
            "Thank God he had cash on him and paid for everything!",
            true,
            "Spot on! كَان مَعُه ('he had on him') is even more natural than عِنْدُه for carrying cash.",
            "t5"
          ),
          c(
            "c2",
            "مَا كَان مَعْنَا كْتِير، بَسّ عَطَانِي وَدَبَّرْنَا حَالْنَا.",
            "ma kaan ma3na kteer, bas 3aTaani w dabbarna 7aalna.",
            "We didn't have much on us, but he gave me some and we sorted ourselves out.",
            false,
            "Smooth مَا كَان مَعْنَا plus authentic دَبَّرْنَا حَالْنَا ('we figured it out').",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Tarek",
        "وَلَمَّا وَصَلْتُو عَ جْبِيل، كِيف كَان الْجَوّ هُنِيك؟",
        "w lamma waSaltu 3a jbeel, keef kaan il-jaww huneek?",
        "And when you got to Byblos, how was the vibe there?"
      ),
      user(
        "t6",
        "الطَّقْس كَان بْيِجَنِّن وَأَكَلْنَا سَمَك قُدَّام الْبَحْر!",
        "iT-Ta2s kaan byjannin w akalna samak 2uddaam il-ba7r!",
        "The weather was gorgeous and we ate fish right by the sea!",
        [
          c(
            "c1",
            "الطَّقْس كَان بْيِجَنِّن وَأَكَلْنَا سَمَك قُدَّام الْبَحْر!",
            "iT-Ta2s kaan byjannin w akalna samak 2uddaam il-ba7r!",
            "The weather was gorgeous and we ate fish right by the sea!",
            true,
            "Awesome past-habitual vibe: كَان + بْيِجَنِّن ('was breathtaking')!",
            "t7a"
          ),
          c(
            "c2",
            "بَسّ شَتَّت الدِّنْيَا فَجْأَة وَقَعَدْنَا بِمَقْهَى صْغِير جَمْب الْبَحَر!",
            "bas shattit id-dinya faj2a w 2a3adna bma2ha Sagheer jamb il-ba7ar!",
            "Only it suddenly started pouring rain and we hung out in a little café by the sea!",
            false,
            "Love the idiomatic weather line شَتَّت الدِّنْيَا! Let's take the rainy branch.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Tarek",
        "صَحْتِين! جْبِيل بْتِسْتَاهِل وَاللَّه. خَلَاص نْسِيتُو التَّعَب كُلُّه؟",
        "sa7teen! jbeel btistaahil walla. khalaaS nseetu it-ta3ab kullo?",
        "Good for you! Byblos is honestly worth it. Did you forget all the exhaustion?"
      ),
      user(
        "t8a",
        "عَلَى قَلْبَك! إِي وَاللَّه نْسِينَا كُلّ إِشِي، الطَّلْعَة طِلْعِت بْتِجَنِّن!",
        "3ala 2albak! ee walla nseena kill ishi, iT-Tal3a Til3it btjannin!",
        "Thanks (echo)! Yeah honestly we forgot everything, the outing turned out amazing!",
        [
          c(
            "c1",
            "عَلَى قَلْبَك! إِي وَاللَّه نْسِينَا كُلّ إِشِي، الطَّلْعَة طِلْعِت بْتِجَنِّن!",
            "3ala 2albak! ee walla nseena kill ishi, iT-Tal3a Til3it btjannin!",
            "Thanks (echo)! Yeah honestly we forgot everything, the outing turned out amazing!",
            true,
            "You echoed صَحْتِين with عَلَى قَلْبَك AND nailed طِلْعِت ('it turned out')!",
            "t9"
          ),
          c(
            "c2",
            "إِي وَاللَّه، نِمْنَا كْتِير لَمَّا رَجَعْنَا عَ الْبَيْت، بَسّ انْبَسَطْنَا كْتِير كْتِير.",
            "ee walla, nimna kteer lamma raja3na 3al-beet, bas inbasaTna kteer kteer.",
            "Yeah honestly, we slept a ton when we got back home, though we had so much fun.",
            false,
            "Natural and accurate — remember to echo صَحْتِين with عَلَى قَلْبَك next time!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Tarek",
        "أَحْلَى إِشِي! قَعْدِة الْمَقْهَى وَقْت الشِّتِي غِير شَكْل.",
        "a7la ishi! 2a3dit il-ma2ha wa2t ish-shiti gheer shakl.",
        "Even better! Sitting at a café in the rain hits differently."
      ),
      user(
        "t8b",
        "مَضْبُوط، ضْحِكْنَا وَحَكِينَا حَتَّى نْسِينَا التَّوَتُّر كُلُّه!",
        "maZbooT, D7ikna w 7akeena 7atta nseena it-tawattur kullo!",
        "Right, we laughed and chatted until we forgot all the stress!",
        [
          c(
            "c1",
            "مَضْبُوط، ضْحِكْنَا وَحَكِينَا حَتَّى نْسِينَا التَّوَتُّر كُلُّه!",
            "maZbooT, D7ikna w 7akeena 7atta nseena it-tawattur kullo!",
            "Right, we laughed and chatted until we forgot all the stress!",
            true,
            "Smooth narrative chain: ضْحِكْنَا + حَكِينَا + حَتَّى نْسِينَا!",
            "t9"
          ),
          c(
            "c2",
            "إِي وَاللَّه، وَالْقَهْوَة كَانِت زَاكْيِة كْتِير مَع الرِّفْقَة وَالْجَوّ حِلْو.",
            "ee walla, wil-2ahwe kaanit zaakye kteer ma3 ir-rif2a wil-jaww 7ilo.",
            "Yeah honestly, and the coffee was super delicious with the friends and nice vibe.",
            false,
            "Clean feminine agreement: الْقَهْوَة كَانِت زَاكْيِة!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Tarek",
        "الْمَرَّة الْجَايِة مَرّ عَلَيِّ وَرِنِّلِّي! بَجِيب سَيَّارْتِي مَعِي وَبْنِرْتَاح.",
        "il-marra il-jaaye marr 3alayyi w rinnilli! bajeeb sayyaarti ma3i w bnirtaa7.",
        "Next time drop by mine and call me! I'll bring my car and we'll relax."
      ),
      user(
        "t10",
        "اتَّفَقْنَا! إِنْ شَاءَ اللَّه بْنْزَبِّطْهَا وَمَا بْنِنْسَاك!",
        "ittafa2na! inshaa alla bnzabbiTha w ma bninsaak!",
        "Deal! God willing we'll arrange it and we won't forget you!",
        [
          c(
            "c1",
            "اتَّفَقْنَا! إِنْ شَاءَ اللَّه بْنْزَبِّطْهَا وَمَا بْنِنْسَاك!",
            "ittafa2na! inshaa alla bnzabbiTha w ma bninsaak!",
            "Deal! God willing we'll arrange it and we won't forget you!",
            true,
            "Huge A2 finish: negated defective + clitic مَا بْنِنْسَاك ('we won't forget you')!"
          ),
          c(
            "c2",
            "تَمَام، مَا فِيه مُشْكِلِة، بْرِنِّلَّك قَبْل الْوِيك إِنْد بْيُومَيْن!",
            "tamaam, ma fee mushkile, brinnillak 2abl il-week end byoomayn!",
            "Sure, no problem, I'll call you two days before the weekend!",
            false,
            "Warm and correct — try squeezing in مَا بْنِنْسَاك on your next run."
          ),
          c(
            "c3",
            "مِش بْنِنْسَاك!",
            "mish bninsaak!",
            "Not we-forget-you (wrong negator)!",
            false,
            "Watch the negation rule: ب- verbs always take مَا (مَا بْنِنْسَاك), never مِش!"
          ),
        ]
      ),
    ],
  },

  // 15. Unit 17 — Indirect & double object clitics (lending keys & money)
  {
    id: "shami-sc15",
    dialectId: "shami",
    unitId: "shami-u17",
    slug: "lending-keys-money-cousin",
    title: "Lending Keys & Cash to Your Cousin",
    setting: "In the hallway of your apartment building as your cousin Fadi rushes past asking for a quick favor.",
    difficulty: 3,
    objective:
      "Chain direct and indirect object clitics cleanly using Shami's يَا- carrier (عَطِينِي يَاهُن, بَعَتْهَالِي, جِبْلِي يَاهُن, قِلْتْلَك).",
    roleplayPrompt:
      "You are Fadi, a friendly but disorganized cousin in Amman asking to borrow keys and cash using fast everyday Shami clitics.",
    vocabFocus: ["قِلْتْلَك", "بَعَتْلِي", "سَاعِدْنِي", "لَاقِيت", "الْمَفَاتِيح", "يَاهَا"],
    sortOrder: 15,
    turns: [
      npc(
        "t1",
        "Fadi",
        "يَا خَيِّي أَنَا مِسْتَعْجِل! مَعَك مَفَاتِيح السَّيَّارَة وَلَّا عَطِيتْهُن لَأَخُوك؟",
        "ya khayyi ana mista3jil! ma3ak mafaatee7 is-sayyaara walla 3aTeethon l-akhook?",
        "Bro I'm in a rush! Do you have the car keys or did you give them to your brother?"
      ),
      user(
        "t2",
        "مَا قِلْتْلَك؟ هُنِّ مَعِي، بَسّ لِيش بِدَّك يَاهُن؟",
        "ma 2iltlak? hunne ma3i, bas leesh biddak yaahon?",
        "Didn't I tell you? I have them, though why do you want them?",
        [
          c(
            "c1",
            "مَا قِلْتْلَك؟ هُنِّ مَعِي، بَسّ لِيش بِدَّك يَاهُن؟",
            "ma 2iltlak? hunne ma3i, bas leesh biddak yaahon?",
            "Didn't I tell you? I have them, though why do you want them?",
            true,
            "Crisp Shami! مَا قِلْتْلَك + بِدَّك يَاهُن (plural carrier يَاهُن) nails Unit 17.",
            "t3a"
          ),
          c(
            "c2",
            "خُدْهُن، بَسّ هَلَّق بَفْهَم مِنَّك وِين رَايِح فِيهُن!",
            "khudhon, bas halla2 bafham minnak ween raayi7 feehon!",
            "Take them, though now tell me where you're headed with them!",
            false,
            "Generous move! Let's hear Fadi's excuse in branch B.",
            "t3b"
          ),
          c(
            "c3",
            "وَمَفَاتِيح الْبَيْت كَمَان مَعِي، بِدَّك أَعْطِيك يَاهُن؟",
            "w mafaatee7 il-bayt kamaan ma3i, biddak a3Teek yaahon?",
            "I have the house keys too, want me to give them to you?",
            false,
            "Super authentic double-object construction: أَعْطِيك + يَاهُن! Let's see branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Fadi",
        "خَالِي بَعَتْلِي رِسَالِة: نِسِي الشَّنْتَايَة تَبَعُه عِنْدَك، وَلَازِم أَوَصِّلْلُه يَاهَا!",
        "khaali ba3atli risaale: nisi ish-shantaaye taba3o 3andak, w laazim awaSSillo yaaha!",
        "My uncle texted me: he left his bag at yours, and I have to drop it off to him!"
      ),
      user(
        "t4a",
        "طَيِّب، خُد الْمَفَاتِيح وَعَطِيه يَاهَا بِسُرْعَة قَبْل مَا يِطْلَع!",
        "Tayyib, khod il-mafaatee7 w 3aTeeh yaaha bsur3a 2abl ma yiTla3!",
        "Okay, take the keys and hand it to him fast before he heads out!",
        [
          c(
            "c1",
            "طَيِّب، خُد الْمَفَاتِيح وَعَطِيه يَاهَا بِسُرْعَة قَبْل مَا يِطْلَع!",
            "Tayyib, khod il-mafaatee7 w 3aTeeh yaaha bsur3a 2abl ma yiTla3!",
            "Okay, take the keys and hand it to him fast before he heads out!",
            true,
            "Gold-standard Levantine double object: عَطِيه ('give him') + يَاهَا ('it, f.' = the bag)!",
            "t5"
          ),
          c(
            "c2",
            "عَطِيه الشَّنْتَايَة تَبَعُه هَلَّق، بَسّ دِير بَالَك لَا تِتْأَخَّر عَ الْبَيْت.",
            "3aTeeh ish-shantaaye taba3o halla2, bas deer baalak la tit2akhkhar 3al-beet.",
            "Give him his bag now, just watch out don't be late getting home.",
            false,
            "Correct, though replacing the repeated noun with يَاهَا sounds way smoother.",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Fadi",
        "وَاللَّه لَازِم أَجِيب مَصَارِي لَأُمِّي، وَالدُّكَّان طِلِع بْعِيد.",
        "walla laazim ajeeb maSaari l-ummi, wid-dukkaan Tili3 b3eed.",
        "Honestly I need to bring money to mom, and the shop turned out far."
      ),
      user(
        "t4b",
        "مَعِي عِشْرِين دِينَار، خُدْهُن وَعَطِيهَا يَاهُن مِنِّي!",
        "ma3i 3ishreen deenaar, khudhon w 3aTeeha yaahon minni!",
        "I have twenty dinars on me, take them and give them to her from me!",
        [
          c(
            "c1",
            "مَعِي عِشْرِين دِينَار، خُدْهُن وَعَطِيهَا يَاهُن مِنِّي!",
            "ma3i 3ishreen deenaar, khudhon w 3aTeeha yaahon minni!",
            "I have twenty dinars on me, take them and give them to her from me!",
            true,
            "Brilliant! عَطِيهَا ('give her') + يَاهُن ('them' = the dinars)!",
            "t5"
          ),
          c(
            "c2",
            "سَاعِدْنِي إِنْتَ هَلَّق وَخَلِّيهَا تِطْلُب مِنِّي بَعْدِين إِذَا لِزِم.",
            "saa3idni enta halla2 w khalleeha tiTlub minni ba3deen iza lizim.",
            "Help me out now and let her ask me later if needed.",
            false,
            "Clean imperative + clitics, though lending the cash fits the moment even better.",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Fadi",
        "يَسْلَمُو! خَالْتِي بَعَتِتْلِي أَجِيب مَفَاتِيح الْبَيْت إِذَا نْسِيتْهُن.",
        "yislamu! khaalti ba3atitli ajeeb mafaatee7 il-bayt iza nseethon.",
        "Thanks! My aunt texted me to grab the house keys in case I forgot them."
      ),
      user(
        "t4c",
        "تَمَام، مَا لَاقِيت غِير هَاد الْحَلّ — خُدْهُن وَرَجِّعْلِي يَاهُن بُكْرَا!",
        "tamaam, ma laa2eet gheer haad il-7all — khudhon w rajji3li yaahon bukra!",
        "Alright, I didn't find any other solution — take them and return them to me tomorrow!",
        [
          c(
            "c1",
            "تَمَام، مَا لَاقِيت غِير هَاد الْحَلّ — خُدْهُن وَرَجِّعْلِي يَاهُن بُكْرَا!",
            "tamaam, ma laa2eet gheer haad il-7all — khudhon w rajji3li yaahon bukra!",
            "Alright, I didn't find any other solution — take them and return them to me tomorrow!",
            true,
            "Nailed negated لَاقَى + double clitic رَجِّعْلِي يَاهُن ('return them to me')!",
            "t5"
          ),
          c(
            "c2",
            "بَسّ لَا تِضَيِّعْهُن عَ الطَّرِيق، أَنَا بْسَاعْدَك هَالْمَرَّة بَسّ يَا أَخِي!",
            "bas la tDayyi3hon 3aT-Taree2, ana bsaa3dak hal-marra bas ya akhi!",
            "Just don't lose them on the way, I'm only helping you this once brother!",
            false,
            "Playful cousin warning with authentic clitic تِضَيِّعْهُن!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Fadi",
        "وَأَنَا بَبْعَتْلَك مَصَارِي الْبَنْزِين بَسّ أَرْجَع، بْتُوصَلَك بِالْحَال!",
        "w ana bab3atlak maSaari il-banzeen bas arja3, btooSalak bil-7aal!",
        "And I'll send you the gas money as soon as I'm back, it'll reach you right away!"
      ),
      user(
        "t6",
        "مَا بَيْنَّا يَا زَلَمِة! بَسّ جِبْلِي مَعَك خُبِز وَلَبْنِة.",
        "ma baynna ya zalame! bas jibli ma3ak khubiz w labne.",
        "Not between us man! Just bring me bread and labneh on your way.",
        [
          c(
            "c1",
            "مَا بَيْنَّا يَا زَلَمِة! بَسّ جِبْلِي مَعَك خُبِز وَلَبْنِة.",
            "ma baynna ya zalame! bas jibli ma3ak khubiz w labne.",
            "Not between us man! Just bring me bread and labneh on your way.",
            true,
            "Warm family idiom مَا بَيْنَّا ('nothing between us') + جِبْلِي!",
            "t7a"
          ),
          c(
            "c2",
            "مْنِيح، بَسّ ابْعَتْلِي الْمَوْقِع عَ الْوَاتْسَاب بَسّ تُوصَل!",
            "mnee7, bas ib3atli il-maw2i3 3al-waatsaab bas tooSal!",
            "Good, just send me the location on WhatsApp as soon as you arrive!",
            false,
            "Smart move! Let's take the location-pin branch.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Fadi",
        "عَ رَاسِي! بَجِيبْلَك الْخُبِز طَازَة مِن الْفُرْن.",
        "3a raasi! bajeeblak il-khubiz Taaza min il-furn.",
        "On my head (happy to)! I'll grab you fresh bread right from the bakery."
      ),
      user(
        "t8a",
        "يَسْلَمُو إِيدِيك! وَلَا تِنْسَى تْجِيبْلِي كِيس قَهْوَة كَمَان.",
        "yislamu eedeek! wala tinsa tjeebli kees 2ahwe kamaan.",
        "Bless your hands! And don't forget to bring me a bag of coffee too.",
        [
          c(
            "c1",
            "يَسْلَمُو إِيدِيك! وَلَا تِنْسَى تْجِيبْلِي كِيس قَهْوَة كَمَان.",
            "yislamu eedeek! wala tinsa tjeebli kees 2ahwe kamaan.",
            "Bless your hands! And don't forget to bring me a bag of coffee too.",
            true,
            "Crisp subjunctive after لَا تِنْسَى: تْجِيبْلِي (zero بـ prefix!).",
            "t9"
          ),
          c(
            "c2",
            "مُمْتَاز، مَرّ عَ الْبِقَالِة وَاسْأَل عَن الْجِبْنِة وَالْخُبِز كَمَان.",
            "mumtaaz, marr 3al-bi2aale w is2al 3an il-jibne wil-khubiz kamaan.",
            "Awesome, stop by the corner store and ask about cheese and bread too.",
            false,
            "Smooth imperative chain using مَرّ عَ ('drop by').",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Fadi",
        "أَكِيد، أَوَّل مَا أُوصَل بَبْعَتْلَك يَاه وَبَرِنِّلَّك!",
        "akeed, awwal ma ooSal bab3atlak yaah w barinnillak!",
        "Of course, the second I get there I'll send it to you and give you a ring!"
      ),
      user(
        "t8b",
        "تَمَام، هِيك بْتِطَمِّنِّي — بَسّ تْخَلِّص رِنِّلِّي!",
        "tamaam, heek btiTamminni — bas tkhalliS rinnilli!",
        "Great, that reassures me — as soon as you finish, call me!",
        [
          c(
            "c1",
            "تَمَام، هِيك بْتِطَمِّنِّي — بَسّ تْخَلِّص رِنِّلِّي!",
            "tamaam, heek btiTamminni — bas tkhalliS rinnilli!",
            "Great, that reassures me — as soon as you finish, call me!",
            true,
            "Super fluent! Notice بَسّ ('as soon as') takes subjunctive تْخَلِّص with no بـ prefix!",
            "t9"
          ),
          c(
            "c2",
            "يَلَّا دِير بَالَك عَ السَّيَّارَة وَبْنِحْكِي بَعْدِين.",
            "yalla deer baalak 3as-sayyaara w bni7ki ba3deen.",
            "Alright take care of the car and we'll talk later.",
            false,
            "Warm everyday sign-off with دِير بَالَك ('be careful / look after').",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Fadi",
        "يَعْطِيك الْعَافْيِة! اللَّه يْخَلِّيلِي يَاك، مَا بْتِقَصِّر مَعِي أَبَداً.",
        "ya3Teek il-3aafye! alla ykhalleeli yaak, ma bti2aSSir ma3i abadan.",
        "Thanks man! May God keep you for me, you never let me down."
      ),
      user(
        "t10",
        "اللَّه يْعَافِيك! مَا قِلْتْلَك لِسَّا — سُوق شْوَيّ شْوَيّ!",
        "alla y3aafeek! ma 2iltlak lissa — soo2 shwayy shwayy!",
        "And to you! Oh I didn't tell you yet — drive slowly!",
        [
          c(
            "c1",
            "اللَّه يْعَافِيك! مَا قِلْتْلَك لِسَّا — سُوق شْوَيّ شْوَيّ!",
            "alla y3aafeek! ma 2iltlak lissa — soo2 shwayy shwayy!",
            "And to you! Oh I didn't tell you yet — drive slowly!",
            true,
            "Nailed the echo (يَعْطِيك الْعَافْيِة → اللَّه يْعَافِيك) + indirect clitic مَا قِلْتْلَك!"
          ),
          c(
            "c2",
            "اللَّه يْعَافِيك، مَا بْتِقْلَق، بْسُوق بِالْمَهْل!",
            "alla y3aafeek, ma bti2la2, bsoo2 bil-mahl!",
            "And to you, don't worry, I drive carefully!",
            false,
            "Careful with pronouns: YOU aren't driving Fadi's car — switch to imperative سُوق شْوَيّ شْوَيّ."
          ),
          c(
            "c3",
            "وَلَا يْهِمَّك، عَطِي الْمَفَاتِيح لِلْجَار بَسّ تِرْجَع.",
            "wala yhimmak, 3aTi il-mafaatee7 lil-jaar bas tirja3.",
            "No worries, give the keys to the neighbor when you're back.",
            false,
            "Missed the يَعْطِيك الْعَافْيِة → اللَّه يْعَافِيك echo, and clitic عَطِيهُن لِلْجَار sounds cleaner."
          ),
        ]
      ),
    ],
  },

  // 16. Unit 18 — Rescheduling dinner politely (plans, conditionals & softeners)
  {
    id: "shami-sc16",
    dialectId: "shami",
    unitId: "shami-u18",
    slug: "rescheduling-dinner-politely",
    title: "Rescheduling Dinner Politely",
    setting: "A late-afternoon phone call with your friend Nour when your evening suddenly falls apart.",
    difficulty: 2,
    objective:
      "Change plans warmly using غَيَّر, فَكَّر, طَلَب, رَح future, and إِذَا / لَمَّا clauses without sounding blunt.",
    roleplayPrompt:
      "You are Nour, looking forward to dinner tonight in Beirut/Damascus. Respond warmly but playfully when your friend has to reschedule.",
    vocabFocus: ["غَيَّر", "فَكَّرْت", "طَلَب", "بْدُون زَعَل", "رَح", "إِذَا"],
    sortOrder: 16,
    turns: [
      npc(
        "t1",
        "Nour",
        "مَرْحَبَا! كُلّ إِشِي جَاهِز لَلْعَشَا اللِّيلِة عَ التَّمَانْيِة؟",
        "mar7aba! kill ishi jaahiz lal-3asha il-leile 3at-tamaanye?",
        "Hey! Is everything still set for dinner tonight at eight?"
      ),
      user(
        "t2",
        "بْدُون زَعَل يَا نُور، الْمُدِير طَلَب مِنِّي أَخَلِّص شُغِل طَارِئ!",
        "bdoon za3al ya Noor, il-mudeer Talab minni akhalliS shughil Taari2!",
        "Please don't be upset Nour, my boss asked me to finish an urgent task!",
        [
          c(
            "c1",
            "بْدُون زَعَل يَا نُور، الْمُدِير طَلَب مِنِّي أَخَلِّص شُغِل طَارِئ!",
            "bdoon za3al ya Noor, il-mudeer Talab minni akhalliS shughil Taari2!",
            "Please don't be upset Nour, my boss asked me to finish an urgent task!",
            true,
            "Textbook Levantine softener بْدُون زَعَل + طَلَب مِنِّي + bare subjunctive أَخَلِّص!",
            "t3a"
          ),
          c(
            "c2",
            "وَاللَّه آسِف كْتِير، فَجْأَة حَسِّيت بِتَعَب وَصُدَاع قَوِيّ وَمَا قْدِرْت أَطْلَع!",
            "walla aasif kteer, faj2a 7asseet bta3ab w Sudaa3 2awi w ma 2dirt aTla3!",
            "Honestly I'm so sorry, suddenly I felt exhausted with a strong headache and couldn't go out!",
            false,
            "Polite and human! Let's hear Nour worry about you in branch B.",
            "t3b"
          ),
          c(
            "c3",
            "لَا تِزْعَلِي، إِجُونَا ضْيُوف عَ الْغَفْلِة مِن بَرَّا!",
            "la tiz3ali, ijoona Dyoof 3al-ghafle min barra!",
            "Don't be upset (f), surprise guests just dropped in on us from out of town!",
            false,
            "Super authentic idiom عَ الْغَفْلِة ('unexpectedly')! Let's take branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Nour",
        "يَعْنِي مَا رَح تِلَحِّق؟ أَدِّيش بْيَاخُد مَعَك الشُّغِل؟",
        "ya3ni ma ra7 tila77i2? 2addeesh byaakhod ma3ak ish-shughil?",
        "So you won't make it? How long is the work going to take you?"
      ),
      user(
        "t4a",
        "عَ الْأَغْلَب بْيَاخُد سَاعْتِين، بْشُوف إِنِّي مَا رَح أَلَحِّق عَ التَّمَانْيِة.",
        "3al-aghlab byaakhod saa3teen, bshoof inni ma ra7 ala77i2 3at-tamaanye.",
        "Most likely it'll take two hours, I don't think I'll make eight o'clock.",
        [
          c(
            "c1",
            "عَ الْأَغْلَب بْيَاخُد سَاعْتِين، بْشُوف إِنِّي مَا رَح أَلَحِّق عَ التَّمَانْيِة.",
            "3al-aghlab byaakhod saa3teen, bshoof inni ma ra7 ala77i2 3at-tamaanye.",
            "Most likely it'll take two hours, I don't think I'll make eight o'clock.",
            true,
            "Smooth hedging! عَ الْأَغْلَب + بْشُوف إِنِّي + مَا رَح أَلَحِّق (no بـ after رَح!).",
            "t5"
          ),
          c(
            "c2",
            "بْدُون شَكّ مِش رَح بَلَحِّق، آسِف.",
            "bdoon shakk mish ra7 bala77i2, aasif.",
            "Without doubt not will I-make-it (double prefix), sorry.",
            false,
            "Two traps: never put بـ after رَح (say رَح أَلَحِّق), and negate رَح with مَا (مَا رَح).",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Nour",
        "يَا حَرَام، سَلَامْتَك! إِذَا هِيك ارْتَاح بِالْبَيْت وَلَا تِطْلَع.",
        "ya 7araam, salaamtak! iza heek irtaa7 bil-bayt wala tiTla3.",
        "Oh no, get well soon! If so, rest at home and don't go out."
      ),
      user(
        "t4b",
        "اللَّه يْسَلِّمِك! إِذَا صِرْت أَحْسَن بُكْرَا، بْنْغَيِّر الْمَوْعِد.",
        "alla ysallimik! iza Sirt a7san bukra, bnghayyir il-maw3id.",
        "God keep you safe (f)! If I feel better tomorrow, we'll move the plan.",
        [
          c(
            "c1",
            "اللَّه يْسَلِّمِك! إِذَا صِرْت أَحْسَن بُكْرَا، بْنْغَيِّر الْمَوْعِد.",
            "alla ysallimik! iza Sirt a7san bukra, bnghayyir il-maw3id.",
            "God keep you safe (f)! If I feel better tomorrow, we'll move the plan.",
            true,
            "Nailed the feminine echo سَلَامْتَك → اللَّه يْسَلِّمِك plus clean إِذَا conditional!",
            "t5"
          ),
          c(
            "c2",
            "يَسْلَمُو كْتِير، أَنَا فَكَّرْت نْغَيِّر الْمَوْعِد لِبُكْرَا الْمَسَا إِذَا فِيكِي.",
            "yislamu kteer, ana fakkart nghayyir il-maw3id lbukra il-masa iza feeki.",
            "Thanks a lot, I thought we could move the plan to tomorrow evening if you can.",
            false,
            "Good grammar (فَكَّرْت نْغَيِّر), just don't skip the echo اللَّه يْسَلِّمِك after سَلَامْتَك!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Nour",
        "هَاهَا، عَادِي وَلَوْ! الضُّيُوف بَرَكِة، رَح تِيجِي لَعِنْدْنَا يُوم تَانِي؟",
        "haaha, 3aadi walaw! iD-Dyoof barake, ra7 teeji la3indna yoom taani?",
        "Haha, totally normal! Guests are a blessing, will you come by another day?"
      ),
      user(
        "t4c",
        "أَكِيد، مَا بِدِّي أَغَيِّر الْخُطَّة بِالْمَرَّة — بَسّ نْأَجِّلْهَا شْوَيّ!",
        "akeed, ma biddi aghayyir il-khuTTa bil-marra — bas n2ajjilha shwayy!",
        "Of course, I don't want to cancel the plan completely — just postpone it a bit!",
        [
          c(
            "c1",
            "أَكِيد، مَا بِدِّي أَغَيِّر الْخُطَّة بِالْمَرَّة — بَسّ نْأَجِّلْهَا شْوَيّ!",
            "akeed, ma biddi aghayyir il-khuTTa bil-marra — bas n2ajjilha shwayy!",
            "Of course, I don't want to cancel the plan completely — just postpone it a bit!",
            true,
            "Pure native nuance: أَغَيِّر vs نْأَجِّلْهَا ('postpone it') + بِالْمَرَّة ('at all / completely')!",
            "t5"
          ),
          c(
            "c2",
            "وَلَا يْهِمِّك، بْنِطْلُب أَكِل سَوَا عَ الْبَيْت لَمَّا يْرُوحُو الضْيُوف!",
            "wala yhimmik, bniTlub akil sawa 3al-beet lamma yroo7u iD-Dyuuf!",
            "No worries (f), we'll order food together to the house when the guests leave!",
            false,
            "Awesome feminine suffix (-ik) and clean لَمَّا clause!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Nour",
        "طَيِّب، خَلِّينَا نِتَّفِق عَ يُوم جْدِيد. إِيمْتَى بْيِنَاسْبَك هَاد الْأُسْبُوع؟",
        "Tayyib, khalleena nittifi2 3a yoom jdeed. eemta bynaasbak haad il-usboo3?",
        "Okay, let's agree on a new day. When suits you this week?"
      ),
      user(
        "t6",
        "إِذَا فَاضْيِة يُوم الْخَمِيس الْمَسَا، بْنِرُوح عَ الْمَطْعَم الْجْدِيد!",
        "iza faaDye yoom il-khamees il-masa, bnroo7 3al-maT3am il-jdeed!",
        "If you're free (f) Thursday evening, we'll go to the new restaurant!",
        [
          c(
            "c1",
            "إِذَا فَاضْيِة يُوم الْخَمِيس الْمَسَا، بْنِرُوح عَ الْمَطْعَم الْجْدِيد!",
            "iza faaDye yoom il-khamees il-masa, bnroo7 3al-maT3am il-jdeed!",
            "If you're free (f) Thursday evening, we'll go to the new restaurant!",
            true,
            "Spot-on feminine فَاضْيِة + clean إِذَا conditional!",
            "t7a"
          ),
          c(
            "c2",
            "شُو رَأْيِك نِتْغَدَّى بُكْرَا بِسُرْعَة قَرِيب مِن الْمَكْتَب قَبْل الرَّجْعِة؟",
            "shu ra2yik nitghadda bukra bsur3a 2areeb min il-maktab 2abl ir-raj3a?",
            "What do you think (f) about grabbing a quick lunch tomorrow near the office before heading back?",
            false,
            "Smooth suggestion with شُو رَأْيِك! Let's check the lunch branch.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Nour",
        "يُوم الْخَمِيس مُمْتَاز! بَسّ هَالْمَرَّة الْحِسَاب عَلَيِّ، بْلَا نِقَاش!",
        "yoom il-khamees mumtaaz! bas hal-marra il-7saab 3alayyi, bla ni2aash!",
        "Thursday is awesome! Only this time the bill is on me, no arguing!"
      ),
      user(
        "t8a",
        "وَلَا يُمْكِن! أَنَا اللِّي غَيَّرْت الْمَوْعِد، يَعْنِي أَنَا بَعْزِمِك.",
        "wala yumkin! ana illi ghayyart il-maw3id, ya3ni ana ba3zimik.",
        "No way! I'm the one who changed the plan, so I'm treating you (f).",
        [
          c(
            "c1",
            "وَلَا يُمْكِن! أَنَا اللِّي غَيَّرْت الْمَوْعِد، يَعْنِي أَنَا بَعْزِمِك.",
            "wala yumkin! ana illi ghayyart il-maw3id, ya3ni ana ba3zimik.",
            "No way! I'm the one who changed the plan, so I'm treating you (f).",
            true,
            "Iconic Levantine bill-fighting! أَنَا اللِّي غَيَّرْت + بَعْزِمِك ('I'm inviting/treating you').",
            "t9"
          ),
          c(
            "c2",
            "خَلَاص بْنِدْفَع نُصّ بِنُصّ وَبْنِطْلُب مَازَة كْتِير وَأَكِل طَيِّب هَالْمَرَّة!",
            "khalaaS bnidfa3 nuSS bnuSS w bniTlub maaze kteer w akil Tayyib hal-marra!",
            "Fine let's split half and half and order tons of mezze and tasty food this time!",
            false,
            "Practical compromise with crisp نُصّ بِنُصّ and بْنِطْلُب!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Nour",
        "فِكْرَة حِلْوِة! أَنَا طَالْعَة عَ السَّاعَة وَحْدِة، بْتِنَاسْبَك؟",
        "fikra 7ilwe! ana Taal3a 3as-saa3a wa7de, btnaasbak?",
        "Cute idea! I'm heading out at one o'clock, does that suit you?"
      ),
      user(
        "t8b",
        "مَضْبُوط، بْلَاقِيكِي قُدَّام الْمَطْعَم عَ الْوَحْدِة تَمَام!",
        "maZbooT, blaa2eeki 2uddaam il-maT3am 3al-wa7de tamaam!",
        "Perfect, I'll meet you (f) in front of the restaurant at one sharp!",
        [
          c(
            "c1",
            "مَضْبُوط، بْلَاقِيكِي قُدَّام الْمَطْعَم عَ الْوَحْدِة تَمَام!",
            "maZbooT, blaa2eeki 2uddaam il-maT3am 3al-wa7de tamaam!",
            "Perfect, I'll meet you (f) in front of the restaurant at one sharp!",
            true,
            "Spot-on لَاقَى with feminine object clitic: بْلَاقِيكِي + عَ الْوَحْدِة تَمَام!",
            "t9"
          ),
          c(
            "c2",
            "إِي أَكِيد، رَح أَسْتَنَّاكِي جُوَّا، طُلْبِي أَيّ طَاوْلِة عَ الْبَلْكُون.",
            "ee akeed, ra7 astannaaki juwwa, Tulbi ayy Taawle 3al-balkoon.",
            "Yeah sure, I'll wait for you (f) inside, grab any table on the balcony.",
            false,
            "Smooth future رَح أَسْتَنَّاكِي! (Just watch the imperative: اطْلْبِي with leading hamza.)",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Nour",
        "اتَّفَقْنَا! بَسّ أُوصَل رَح أَبْعَتْلَك مِسِّج، لَا تِغَيِّر رَأْيَك مَرَّة تَانْيِة!",
        "ittafa2na! bas ooSal ra7 ab3atlak missij, la tghayyir ra2yak marra taanye!",
        "Deal! Once I get there I'll text you, don't change your mind again!"
      ),
      user(
        "t10",
        "عَ ضَمَانْتِي، مَا رَح أَغَيِّر رَأْيِي — بْشُوفِك وَيَسْلَمُو!",
        "3a Damaanti, ma ra7 aghayyir ra2yi — bshoofik w yislamu!",
        "My word on it, I won't change my mind — see you (f) and thanks!",
        [
          c(
            "c1",
            "عَ ضَمَانْتِي، مَا رَح أَغَيِّر رَأْيِي — بْشُوفِك وَيَسْلَمُو!",
            "3a Damaanti, ma ra7 aghayyir ra2yi — bshoofik w yislamu!",
            "My word on it, I won't change my mind — see you (f) and thanks!",
            true,
            "Native-level warmth! عَ ضَمَانْتِي ('my guarantee') + مَا رَح أَغَيِّر + feminine بْشُوفِك!"
          ),
          c(
            "c2",
            "مَا بِفَكِّر أَغَيِّر رَأْيِي، بْشُوفَك بُكْرَا!",
            "ma bfakkir aghayyir ra2yi, bshoofak bukra!",
            "I don't think I'll change my mind, see you (m) tomorrow!",
            false,
            "Close! Swap masculine بْشُوفَك for feminine بْشُوفِك when speaking to Nour."
          ),
          c(
            "c3",
            "مَا رَح بْغَيِّر رَأْيِي أَبَداً!",
            "ma ra7 bghayyir ra2yi abadan!",
            "I won't change my mind (extra بـ after رَح)!",
            false,
            "Tiny slip: drop بـ after future رَح → مَا رَح أَغَيِّر!"
          ),
        ]
      ),
    ],
  },

  // 17. Unit 19 — Debating neighborhoods (comparatives & opinions)
  {
    id: "shami-sc17",
    dialectId: "shami",
    unitId: "shami-u19",
    slug: "debating-best-neighborhood",
    title: "Debating the Best Neighborhood",
    setting: "A breezy balcony chat with your flatmate Mira comparing quiet hilltop living with buzzing downtown streets.",
    difficulty: 2,
    objective:
      "Compare places and defend your opinion using سَكَن, تَعَرَّف, comparatives (أَهْدَى, أَقْرَب, أَغْلَى, أَحْسَن), and مِتْل / بِالْعَكْس.",
    roleplayPrompt:
      "You are Mira, an opinionated urbanite debating which neighborhood to rent next in Amman or Beirut using sharp everyday Shami.",
    vocabFocus: ["سَاكِن", "تْعَرَّفْت", "أَهْدَى", "أَقْرَب", "أَغْلَى", "بِالْعَكْس"],
    sortOrder: 17,
    turns: [
      npc(
        "t1",
        "Mira",
        "بِرَأْيَك نْضَلّ سَاكْنِين هُون بِالْجَبَل وَلَّا نِنْقُل عَ وَسَط الْبَلَد؟",
        "bra2yak nDall saakneen hoon bil-jabal walla nin2ul 3a wasaT il-balad?",
        "In your opinion should we stay living up here on the hill or move downtown?"
      ),
      user(
        "t2",
        "أَنَا بْرَأْيِي الْجَبَل أَهْدَى وَأَنْضَف كْتِير مِن وَسَط الْبَلَد.",
        "ana bra2yi il-jabal ahda w anDaf kteer min wasaT il-balad.",
        "In my opinion the hill is way quieter and cleaner than downtown.",
        [
          c(
            "c1",
            "أَنَا بْرَأْيِي الْجَبَل أَهْدَى وَأَنْضَف كْتِير مِن وَسَط الْبَلَد.",
            "ana bra2yi il-jabal ahda w anDaf kteer min wasaT il-balad.",
            "In my opinion the hill is way quieter and cleaner than downtown.",
            true,
            "Crisp comparatives! Notice أَهْدَى ('quieter') and أَنْضَف ('cleaner') stay invariable before مِن!",
            "t3a"
          ),
          c(
            "c2",
            "بِالْعَكْس، وَسَط الْبَلَد أَقْرَب لِلشُّغِل وَالْمَقَاهِي وَالْحَيَاة!",
            "bil-3aks, wasaT il-balad a2rab lish-shughil wil-ma2aahi wil-7ayaa!",
            "On the contrary, downtown is closer to work, cafés, and the buzz!",
            false,
            "Strong case with بِالْعَكْس + أَقْرَب! Let's take Mira's reaction in branch B.",
            "t3b"
          ),
          c(
            "c3",
            "أَنَا بَفَضِّل مَنْطِقَة بِالنُّصّ — لَا كْتِير مَعْجُوقَة وَلَا بْعِيدِة!",
            "ana bfaDDil manTi2a bin-nuSS — la kteer ma3joo2a wala b3eede!",
            "I prefer a neighborhood in the middle — neither too crowded nor too far!",
            false,
            "Smart diplomatic pick using لَا ... وَلَا! Let's hear branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Mira",
        "مَعَك حَقّ إِنُّه أَهْدَى، بَسّ الطَّرِيق بِالْعَصْر عَجْقِة مِش طَبِيعِيِّة!",
        "ma3ak 7a22 inno ahda, bas iT-Taree2 bil-3aSr 3aj2a mish Tabee3iyye!",
        "You're right that it's quieter, though the afternoon traffic is unreal!"
      ),
      user(
        "t4a",
        "صَحّ، بَسّ بِوَسَط الْبَلَد الْإِيجَار أَغْلَى بْكْتِير وَمَا فِيه مَصَفّ.",
        "sa77, bas bwasaT il-balad il-eejaar aghla bkteer w ma fee maSaff.",
        "True, though downtown the rent is way more expensive and there's no parking.",
        [
          c(
            "c1",
            "صَحّ، بَسّ بِوَسَط الْبَلَد الْإِيجَار أَغْلَى بْكْتِير وَمَا فِيه مَصَفّ.",
            "sa77, bas bwasaT il-balad il-eejaar aghla bkteer w ma fee maSaff.",
            "True, though downtown the rent is way more expensive and there's no parking.",
            true,
            "Native debate style: أَغْلَى بْكْتِير ('much more expensive') + practical مَصَفّ!",
            "t5"
          ),
          c(
            "c2",
            "عَجْقِة أَهْوَن مِن ضَجِّة الشَّارِع كِلّ اللِّيل.",
            "3aj2a ahwan min Dajjit ish-shaari3 kill il-leil.",
            "Traffic is easier to handle than street noise all night.",
            false,
            "Love the natural comparative أَهْوَن مِن ('more bearable than')!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Mira",
        "هَاد الْحَكِي! وَكَمَان هُنِيك بْتِتْعَرَّف عَ نَاس جْدَاد بِسُهُولِة أَكْتَر.",
        "haad il-7aki! w kamaan huneek btit3arraf 3a naas jdaad bsuhoole aktar.",
        "Now you're talking! Plus there you meet new people much more easily."
      ),
      user(
        "t4b",
        "مَضْبُوط، مِش مِتْل فُوق اللِّي مَا بْتْشُوف فِيه حَدَا بَعْد التِّسْعَة.",
        "maZbooT, mish mitl foo2 illi ma btshoof fee 7ada ba3d it-tis3a.",
        "Exactly, not like up top where you don't see a soul after nine.",
        [
          c(
            "c1",
            "مَضْبُوط، مِش مِتْل فُوق اللِّي مَا بْتْشُوف فِيه حَدَا بَعْد التِّسْعَة.",
            "maZbooT, mish mitl foo2 illi ma btshoof fee 7ada ba3d it-tis3a.",
            "Exactly, not like up top where you don't see a soul after nine.",
            true,
            "Flawless relative clause + مِش مِتْل ('not like')!",
            "t5"
          ),
          c(
            "c2",
            "أَنَا تْعَرَّفْت عَ أَحْسَن صْحَابِي بِمَقْهَى تَحْت.",
            "ana t3arraft 3a a7san S7aabi bma2ha ta7t.",
            "I met my best friends at a café downtown.",
            false,
            "Clean Form V تْعَرَّفْت عَ + superlative أَحْسَن!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Mira",
        "فِكْرَة ذَكِيِّة! بَسّ هَالْمَنَاطِق صَارِت أَغْلَى مِن قَبْل بْكْتِير.",
        "fikra zakiyye! bas hal-manaaTi2 Saarit aghla min 2abl bkteer.",
        "Smart idea! Only those neighborhoods have gotten way pricier than before."
      ),
      user(
        "t4c",
        "بَسّ إِذَا لَاقِينَا شَقَّة أَصْغَر شْوَيّ، السِّعْر بْيْصِير مَنْطِقِي.",
        "bas iza laa2eena sha22a aSghar shwayy, is-si3r bySeer manTi2i.",
        "Though if we find a slightly smaller flat, the price becomes reasonable.",
        [
          c(
            "c1",
            "بَسّ إِذَا لَاقِينَا شَقَّة أَصْغَر شْوَيّ، السِّعْر بْيْصِير مَنْطِقِي.",
            "bas iza laa2eena sha22a aSghar shwayy, is-si3r bySeer manTi2i.",
            "Though if we find a slightly smaller flat, the price becomes reasonable.",
            true,
            "Clean trade-off phrasing with لَاقِينَا + أَصْغَر شْوَيّ + بْيْصِير!",
            "t5"
          ),
          c(
            "c2",
            "صَحّ، بَسّ عَ الْأَقَلّ فِينَا نْمْشِي عَ الشُّغِل بْلَا تَكْسِي!",
            "sa77, bas 3al-a2all feena nmshi 3ash-shughil bla taksi!",
            "True, though at least we can walk to work with no taxi!",
            false,
            "Great urban combo: عَ الْأَقَلّ + فِينَا نْمْشِي!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Mira",
        "سُؤَال صَرِيح: شُو أَهَمّ إِشِي عِنْدَك إِنْتَ بِالْمَنْطِقَة؟",
        "su2aal Saree7: shu ahamm ishi 3andak enta bil-manTi2a?",
        "Honest question: what's the most important thing for you in a neighborhood?"
      ),
      user(
        "t6",
        "أَهَمّ إِشِي أَقْدَر أَمْشِي لِكُلّ مَكَان وَأَتْعَرَّف عَ الْجِيرَان!",
        "ahamm ishi a2dar amshi lkill makaan w at3arraf 3al-jeeraan!",
        "Most important thing is being able to walk everywhere and get to know the neighbors!",
        [
          c(
            "c1",
            "أَهَمّ إِشِي أَقْدَر أَمْشِي لِكُلّ مَكَان وَأَتْعَرَّف عَ الْجِيرَان!",
            "ahamm ishi a2dar amshi lkill makaan w at3arraf 3al-jeeraan!",
            "Most important thing is being able to walk everywhere and get to know the neighbors!",
            true,
            "Awesome! Bare subjunctives أَقْدَر أَمْشِي وَأَتْعَرَّف chain seamlessly!",
            "t7a"
          ),
          c(
            "c2",
            "الْأَهَمّ عِنْدِي الْهُدُوء بِاللِّيل وَالسِّعْر يْكُون أَرْخَص.",
            "il-ahamm 3andi il-hudoo2 bil-leil wis-si3r ykoon arkhaS.",
            "What matters most to me is peace at night and cheaper rent.",
            false,
            "Super clear preference using الْأَهَمّ + أَرْخَص! Let's take branch B.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Mira",
        "يَعْنِي الشَّارِع اللِّي فِيه دَكَاكِين وَمَقَاهِي هُوَّ الْأَنْسَب إِلَك!",
        "ya3ni ish-shaari3 illi fee dakaakeen w ma2aahi huwwe il-ansab ilak!",
        "So a street with little shops and cafés is the best fit for you!"
      ),
      user(
        "t8a",
        "مَضْبُوط، مِتْل شَارِعْكُم الْقَدِيم اللِّي زُرْتُه الشَّهْر الْمَاضِي.",
        "maZbooT, mitl shaari3kon il-2adeem illi zurto ish-shahr il-maaDi.",
        "Exactly, like your old street that I visited last month.",
        [
          c(
            "c1",
            "مَضْبُوط، مِتْل شَارِعْكُم الْقَدِيم اللِّي زُرْتُه الشَّهْر الْمَاضِي.",
            "maZbooT, mitl shaari3kon il-2adeem illi zurto ish-shahr il-maaDi.",
            "Exactly, like your old street that I visited last month.",
            true,
            "Textbook resumptive pronoun in the relative clause: اللِّي زُرْتُه ('that I visited it')!",
            "t9"
          ),
          c(
            "c2",
            "إِي، هُنِيك كَان أَدْفَى وَأَلْطَف مِن هُون.",
            "ee, huneek kaan adfa w alTaf min hoon.",
            "Yes, there it felt warmer and friendlier than here.",
            false,
            "Smooth comparative duo: أَدْفَى وَأَلْطَف!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Mira",
        "أَنَا كَمَان بْحِبّ أَنَام بِهُدُوء، مَا بْتْحَمَّل صُوت السَّيَّارَات!",
        "ana kamaan b7ibb anaam bhudoo2, ma bt7ammal Soot is-sayyaaraat!",
        "I also love sleeping in peace, I can't stand car noise!"
      ),
      user(
        "t8b",
        "خَلَاص مَعْنَاتْهَا بْنْشُوف شَارِع فَرْعِي جَنْب وَسَط الْبَلَد.",
        "khalaaS ma3naatha bnshoof shaari3 far3i janb wasaT il-balad.",
        "Then that means we'll check a side street right next to downtown.",
        [
          c(
            "c1",
            "خَلَاص مَعْنَاتْهَا بْنْشُوف شَارِع فَرْعِي جَنْب وَسَط الْبَلَد.",
            "khalaaS ma3naatha bnshoof shaari3 far3i janb wasaT il-balad.",
            "Then that means we'll check a side street right next to downtown.",
            true,
            "Love the natural transition مَعْنَاتْهَا ('in that case / that means')!",
            "t9"
          ),
          c(
            "c2",
            "يَلَّا، نِسْأَل السِّمْسَار إِذَا عِنْدُه إِشِي أَهْدَى.",
            "yalla, nis2al is-simsaar iza 3ando ishi ahda.",
            "Let's go, we'll ask the agent if he has something quieter.",
            false,
            "Crisp practical vocab: السِّمْسَار (rental agent) + أَهْدَى!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Mira",
        "يَلَّا بُكْرَا بْنِمُرّ عَ الْمَنْطِقَتِين وَبْنْشُوف أَيّ وَحْدِة أَحْسَن إِلْنَا.",
        "yalla bukra bnimurr 3al-manTi2ateen w bnshoof ayy wa7de a7san ilna.",
        "Come on, tomorrow we'll pass by both areas and see which one is better for us."
      ),
      user(
        "t10",
        "اتَّفَقْنَا! رَح أَتْعَرَّف عَ الْأَحْيَاء قَبْل مَا نِسْكُن بِوَاحِد.",
        "ittafa2na! ra7 at3arraf 3al-a7yaa2 2abl ma niskun bwaa7id.",
        "Deal! I'll get to know the neighborhoods before we settle in one.",
        [
          c(
            "c1",
            "اتَّفَقْنَا! رَح أَتْعَرَّف عَ الْأَحْيَاء قَبْل مَا نِسْكُن بِوَاحِد.",
            "ittafa2na! ra7 at3arraf 3al-a7yaa2 2abl ma niskun bwaa7id.",
            "Deal! I'll get to know the neighborhoods before we settle in one.",
            true,
            "A2 gold: future رَح أَتْعَرَّف + قَبْل مَا + subjunctive نِسْكُن!"
          ),
          c(
            "c2",
            "مْنِيح، مَعْنَاتْهَا الْجَبَل أَكْتَر غَالِي مِن وَسَط الْبَلَد.",
            "mnee7, ma3naatha il-jabal aktar ghaali min wasaT il-balad.",
            "Good, so the hill is 'more expensive' (awkward comparative).",
            false,
            "Skip 'أَكْتَر غَالِي'! Use the single-word comparative أَغْلَى (just like English 'cheaper', never 'more cheap')."
          ),
          c(
            "c3",
            "مَا بِنْحِبّ نِسْكُن هُون، فَبْنْشُوف غِيرُه.",
            "ma bin7ibb niskun hoon, fabnshoof gheero.",
            "We don't like living here, so we'll check another.",
            false,
            "Grammatically okay, though too blunt — Mira wanted to compare both areas first!"
          ),
        ]
      ),
    ],
  },

  // 18. Unit 20 — Phone & internet shop code-switching
  {
    id: "shami-sc18",
    dialectId: "shami",
    unitId: "shami-u20",
    slug: "phone-internet-shop-codeswitch",
    title: "Phone & Internet Shop Code-Switching",
    setting: "A busy mobile and Wi-Fi shop in Hamra or Abdali where the clerk weaves everyday English/French tech words into urban Shami.",
    difficulty: 2,
    objective:
      "Handle phone, SIM, Wi-Fi, and charger problems smoothly using اسْتَنَّى, رَنّ, بَعَت, and authentic Levantine tech code-switching.",
    roleplayPrompt:
      "You are Karim behind the counter at a bustling phone shop, mixing crisp Beirut/Amman Arabic with everyday tech loans (واي فاي, راوتر, باقة, شاحن, ريستارت).",
    vocabFocus: ["اسْتَنَّى", "رَنّ", "شَاحِن", "بَاقَة", "رَاوْتَر", "فَصَل"],
    sortOrder: 18,
    turns: [
      npc(
        "t1",
        "Karim",
        "أَهْلَا وَسَهْلَا! تْفَضَّل، شُو الْقِصَّة بِمُوبَايْلَك أَوْ بِالْوَاي فَاي؟",
        "ahla w sahla! tfaDDal, shu il-2iSSa bmoobaaylak aw bil-waay faay?",
        "Welcome! Go ahead, what's going on with your phone or Wi-Fi?"
      ),
      user(
        "t2",
        "مَرْحَبَا! الْوَاي فَاي بِالْبَيْت عَم يِفْصِل كِلّ عَشَر دَقَايِق!",
        "mar7aba! il-waay faay bil-bayt 3am yifSil kill 3ashar da2aayi2!",
        "Hi! The Wi-Fi at home keeps disconnecting every ten minutes!",
        [
          c(
            "c1",
            "مَرْحَبَا! الْوَاي فَاي بِالْبَيْت عَم يِفْصِل كِلّ عَشَر دَقَايِق!",
            "mar7aba! il-waay faay bil-bayt 3am yifSil kill 3ashar da2aayi2!",
            "Hi! The Wi-Fi at home keeps disconnecting every ten minutes!",
            true,
            "100% street accurate! عَم يِفْصِل ('keeps cutting out') is the exact verb every tech shop uses.",
            "t3a"
          ),
          c(
            "c2",
            "خَلَصِت بَاقِة الْإِنْتَرْنِت عَ الْخَطّ، بِدِّي أَعَبِّي رَصِيد!",
            "khalaSit baa2it il-intarnit 3al-khaTT, biddi a3abbi raSeed!",
            "The data bundle on my line ran out, I want to top up credit!",
            false,
            "Authentic Levantine SIM phrase: أَعَبِّي رَصِيد ('top up credit')! Let's take branch B.",
            "t3b"
          ),
          c(
            "c3",
            "الشَّاحِن خِرِب، وَالْبَطَّارِيِّة عَم تِخْلَص بِسُرْعَة كْتِير!",
            "ish-shaa7in khirib, wil-baTTaariyye 3am tikhlaS bsur3a kteer!",
            "My charger broke, and the battery is draining way too fast!",
            false,
            "Spot-on everyday vocab (شَاحِن / خِرِب / عَم تِخْلَص)! Let's hear branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Karim",
        "بَسِيطَة! جَرَّبْت تْعْمِل رِيسْتَارْت لِلرَّاوْتَر وَلَّا مَا جَرَّبْت؟",
        "baseeTa! jarrabt t3mil reestaart lir-raawtar walla ma jarrabt?",
        "Easy! Did you try restarting the router or not?"
      ),
      user(
        "t4a",
        "جَرَّبْت مَرَّتِين، بَسّ الرَّقَم السِّرِّي وَالْكُونِيكْشِن ضَلُّو ضْعَاف.",
        "jarrabt marrateen, bas ir-ra2am is-sirri wil-koonekshn Dallu D3aaf.",
        "I tried twice, but the password and connection stayed weak.",
        [
          c(
            "c1",
            "جَرَّبْت مَرَّتِين، بَسّ الرَّقَم السِّرِّي وَالْكُونِيكْشِن ضَلُّو ضْعَاف.",
            "jarrabt marrateen, bas ir-ra2am is-sirri wil-koonekshn Dallu D3aaf.",
            "I tried twice, but the password and connection stayed weak.",
            true,
            "Natural urban code-switching! Notice Arabic plural adjective ضْعَاف agrees with the compound subject.",
            "t5"
          ),
          c(
            "c2",
            "اسْتَنِّيت نُصّ سَاعَة بَعْد الرِّيسْتَارْت، وَمَا زَبَط.",
            "istanneet nuSS saa3a ba3d ir-reestaart, w ma zabaT.",
            "I waited half an hour after the restart, and it didn't work.",
            false,
            "Pure Levantine idiom: مَا زَبَط ('it didn't work out') + اسْتَنِّيت!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Karim",
        "تَمَام، عَطِينِي رَقَمَك! بِدَّك بَاقِة عَشَرَة جِيغَا وَلَّا شَهْرِيِّة؟",
        "tamaam, 3aTeeni ra2mak! biddak baa2it 3ashara jeegha walla shahriyye?",
        "Cool, give me your number! Do you want a 10 GB bundle or a monthly one?"
      ),
      user(
        "t4b",
        "بِدِّي الشَّهْرِيِّة، بَسّ أَدِّيش بِتْكَلِّف هَالْأَيَّام؟",
        "biddi ish-shahriyye, bas 2addeesh bitkallif hal-ayyaam?",
        "I want the monthly one, though how much does it cost these days?",
        [
          c(
            "c1",
            "بِدِّي الشَّهْرِيِّة، بَسّ أَدِّيش بِتْكَلِّف هَالْأَيَّام؟",
            "biddi ish-shahriyye, bas 2addeesh bitkallif hal-ayyaam?",
            "I want the monthly one, though how much does it cost these days?",
            true,
            "Clean and crisp! أَدِّيش بِتْكَلِّف ('how much does it cost?') is the go-to phrase.",
            "t5"
          ),
          c(
            "c2",
            "عَشَرَة جِيغَا بْتِكْفِينِي، عَبِّيلِي يَاهَا هَلَّق لَوْ سَمَحْت.",
            "3ashara jeegha btikfeeni, 3abbeeli yaaha halla2 law sama7t.",
            "Ten GB is enough for me, load it for me now please.",
            false,
            "Awesome double clitic عَبِّيلِي يَاهَا ('load it for me')!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Karim",
        "آهْ، هَاد الْكَيْبِل تِجَارِي! فِيه عِنْدِي أَصْلِي بْيِشْحَن فَاسْت فَاسْت.",
        "aah, haad il-keybil tijaari! fee 3andi aSli byish7an faast faast.",
        "Ah, this cable is a knockoff! I've got an original one that charges super fast."
      ),
      user(
        "t4c",
        "مْنِيح، خَلِّينِي أَجَرِّبُه هُون عَ الْمُوبَايْل قَبْل مَا أَدْفَع.",
        "mnee7, khalleeni ajarribo hoon 3al-moobaayl 2abl ma adfa3.",
        "Nice, let me test it here on the phone before I pay.",
        [
          c(
            "c1",
            "مْنِيح، خَلِّينِي أَجَرِّبُه هُون عَ الْمُوبَايْل قَبْل مَا أَدْفَع.",
            "mnee7, khalleeni ajarribo hoon 3al-moobaayl 2abl ma adfa3.",
            "Nice, let me test it here on the phone before I pay.",
            true,
            "Smart shopper Arabic! خَلِّينِي أَجَرِّبُه + قَبْل مَا أَدْفَع!",
            "t5"
          ),
          c(
            "c2",
            "بَسّ تَأَكَّد إِنُّه مْنِيح، أَنَا مَا بِدِّي أَرْجَع بُكْرَا.",
            "bas ta2akkad inno mnee7, ana ma biddi arja3 bukra.",
            "Just make sure it's good, I don't want to come back tomorrow.",
            false,
            "Smooth everyday warning with تَأَكَّد إِنُّه!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Karim",
        "اسْتَنَّى دَقِيقَة! عَم أَشَيِّك السِّيسْتِم، بِتْحِبّ أَبْعَتْلَك الْكُود عَ الْإِس إِم إِس؟",
        "istanna da2ee2a! 3am ashayyik is-seestim, bit7ibb ab3atlak il-kood 3al-es em es?",
        "Hold on a minute! I'm checking the system, want me to text you the code by SMS?"
      ),
      user(
        "t6",
        "إِي لَوْ سَمَحْت، ابْعَتُه عَ رَقَمِي وَأَنَا بَسْتَنَّاه.",
        "ee law sama7t, ib3ato 3a ra2mi w ana bastannaah.",
        "Yes please, send it to my number and I'll wait for it.",
        [
          c(
            "c1",
            "إِي لَوْ سَمَحْت، ابْعَتُه عَ رَقَمِي وَأَنَا بَسْتَنَّاه.",
            "ee law sama7t, ib3ato 3a ra2mi w ana bastannaah.",
            "Yes please, send it to my number and I'll wait for it.",
            true,
            "Spot-on! ابْعَتُه + بَسْتَنَّاه ('I'm waiting for it')!",
            "t7a"
          ),
          c(
            "c2",
            "الشَّبَكِة عِنْدِي ضْعِيفِة، اكْتُبْلِي الْكُود عَ وَرَقَة!",
            "ish-shabake 3andi D3eefe, iktubli il-kood 3a wara2a!",
            "My signal's weak, write the code down for me on paper!",
            false,
            "Practical backup plan! Let's hear Karim react in branch B.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Karim",
        "خَلَاص بَعَتُّه! إِذَا مَا وَصَلَك، رِنّ عَلَى هَاد الرَّقَم بَعْد شْوَيّ.",
        "khalaaS ba3atto! iza ma waSalak, rinn 3ala haad ir-ra2am ba3d shwayy.",
        "Done, sent it! If it doesn't reach you, call this number in a bit."
      ),
      user(
        "t8a",
        "وَصَل الْحَمْدُ لِلَّه! مَا ضَلّ عَلَيّ غِير إِنِّي أَشَغِّلُه.",
        "waSal il-7amdu lillaah! ma Dall 3alayy gheer inni ashaghghilo.",
        "It arrived, thank God! All that's left is for me to activate it.",
        [
          c(
            "c1",
            "وَصَل الْحَمْدُ لِلَّه! مَا ضَلّ عَلَيّ غِير إِنِّي أَشَغِّلُه.",
            "waSal il-7amdu lillaah! ma Dall 3alayy gheer inni ashaghghilo.",
            "It arrived, thank God! All that's left is for me to activate it.",
            true,
            "Crisp Shami idiom + Form II tech verb أَشَغِّلُه ('turn it on / activate it')!",
            "t9"
          ),
          c(
            "c2",
            "تَمَام، وَإِذَا عَلَّق مَرَّة تَانْيِة بْرِنِّلَّك دُغْرِي.",
            "tamaam, w iza 3alla2 marra taanye brinnillak dughri.",
            "Great, and if it freezes again I'll call you straight away.",
            false,
            "Super authentic tech slang: عَلَّق ('froze / hung') + بْرِنِّلَّك!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Karim",
        "تْفَضَّل، كَتَبْتْلَك يَاه بِخَطّ وَاضِح! وَبَرِنِّلَّك بَعْد الْعَصْر لَأَتْطَمَّن.",
        "tfaDDal, katabtlak yaah bkhaTT waaDi7! w barinnillak ba3d il-3aSr la-atTamman.",
        "Here you go, wrote it clearly for you! I'll also ring you later this afternoon to check in."
      ),
      user(
        "t8b",
        "يَسْلَمُو إِيدِيك! كْتِير مْغَلِّبَك الْيُوم.",
        "yislamu eedeek! kteer mghallibak il-yoom.",
        "Bless your hands! I'm really putting you through trouble today.",
        [
          c(
            "c1",
            "يَسْلَمُو إِيدِيك! كْتِير مْغَلِّبَك الْيُوم.",
            "yislamu eedeek! kteer mghallibak il-yoom.",
            "Bless your hands! I'm really putting you through trouble today.",
            true,
            "Super warm Levantine politeness! (Expect Karim to bounce back with وَلَوْ / غَلَبَتَك رَاحَة!)",
            "t9"
          ),
          c(
            "c2",
            "شُكْراً كْتِير، مِش رَح أَنْسَى الْبَاسْوُورْد هَالْمَرَّة!",
            "shukran kteer, mish ra7 ansa il-baaswoord hal-marra!",
            "Thanks a lot, I won't forget the password this time!",
            false,
            "Fun line — remember to prefer مَا رَح أَنْسَى over مِش رَح in pure urban Shami!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Karim",
        "وَلَوْ، مَا فِيه أَيّ غَلَبِة! جَرِّب بِالْبَيْت وَخَبِّرْنِي إِذَا صَار مْنِيح.",
        "walaw, ma fee ayy ghalabe! jarrib bil-bayt w khabbirni iza Saar mnee7.",
        "No way, zero trouble! Test it at home and let me know if it's working smoothly."
      ),
      user(
        "t10",
        "تَمَام، يَعْطِيك الْعَافْيِة! إِذَا فِيه مُشْكِلِة بَرِنِّلَّك.",
        "tamaam, ya3Teek il-3aafye! iza fee mushkile barinnillak.",
        "Awesome, take care! If there's an issue I'll give you a ring.",
        [
          c(
            "c1",
            "تَمَام، يَعْطِيك الْعَافْيِة! إِذَا فِيه مُشْكِلِة بَرِنِّلَّك.",
            "tamaam, ya3Teek il-3aafye! iza fee mushkile barinnillak.",
            "Awesome, take care! If there's an issue I'll give you a ring.",
            true,
            "Clean urban exit! يَعْطِيك الْعَافْيِة + conditional + بَرِنِّلَّك."
          ),
          c(
            "c2",
            "يَعْطِيك الْعَافْيِة، أَنَا مَا اسْتَنَّا الرِّيسْتَارْت.",
            "ya3Teek il-3aafye, ana ma istanna ir-reestaart.",
            "Take care, I didn't wait (wrong conjugation).",
            false,
            "Watch the past tense of defective اسْتَنَّى: 'I didn't wait' is مَا اسْتَنِّيت!"
          ),
          c(
            "c3",
            "خَلَاص طَيِّب، بْحَكِيك!",
            "khalaaS Tayyib, b7akeek!",
            "Alright okay, I'll talk to you!",
            false,
            "Casual and friendly — adding يَعْطِيك الْعَافْيِة seals the politeness in a shop!"
          ),
        ]
      ),
    ],
  },

  // 19. Unit 21 — Landlord leak & power cut (urgent problem-solving)
  {
    id: "shami-sc19",
    dialectId: "shami",
    unitId: "shami-u21",
    slug: "landlord-leak-power-cut",
    title: "Calling Your Landlord About a Leak",
    setting: "An urgent evening call to your landlord Abu Samer when water starts dripping in the kitchen and the power trips.",
    difficulty: 3,
    objective:
      "Report urgent apartment problems and handle fast instructions using فَتَح, سَكَّر, رَنّ, مِن شَان, and فَوْراً.",
    roleplayPrompt:
      "You are Abu Samer, a reassuring but slightly old-school landlord giving fast step-by-step instructions over the phone in crisp urban Shami.",
    vocabFocus: ["فَتَح", "سَكَّر", "رَنّ", "مِن شَان", "الْكَهْرَبَا", "فَوْراً"],
    sortOrder: 19,
    turns: [
      npc(
        "t1",
        "Abu Samer",
        "أَلُو، أَهْلَا ابْنِي! خِير إِنْ شَاءَ اللَّه، لِيش عَم تْرِنّ بِهَالْوَقْت؟",
        "alu, ahla ibni! kheer inshaa alla, leesh 3am trinn bhal-wa2t?",
        "Hello, hey son! Hope all is well, why are you calling at this hour?"
      ),
      user(
        "t2",
        "آسِف عَ الْإِزْعَاج يَا عَمِّي، فِيه مَيّ عَم تِنَقِّط تَحْت مَجْلَى الْمَطْبَخ!",
        "aasif 3al-iz3aaj ya 3ammi, fee mayy 3am tna22iT ta7t majla l-maTbakh!",
        "Sorry to bother you uncle, water is dripping under the kitchen sink!",
        [
          c(
            "c1",
            "آسِف عَ الْإِزْعَاج يَا عَمِّي، فِيه مَيّ عَم تِنَقِّط تَحْت مَجْلَى الْمَطْبَخ!",
            "aasif 3al-iz3aaj ya 3ammi, fee mayy 3am tna22iT ta7t majla l-maTbakh!",
            "Sorry to bother you uncle, water is dripping under the kitchen sink!",
            true,
            "Textbook polite urgency! يَا عَمِّي + فِيه مَيّ عَم تِنَقِّط ('water is dripping') wins instant cooperation.",
            "t3a"
          ),
          c(
            "c2",
            "مَرْحَبَا يَا عَمِّي، الْكَهْرَبَا قَطَعِت عِنْدِي فَجْأَة وَكُلّ إِشِي طَفَى بِالْبَيْت!",
            "mar7aba ya 3ammi, il-kahraba 2aTa3it 3andi faj2a w kill ishi Tafa bil-beet!",
            "Hi uncle, my power suddenly went out and everything shut off in the house!",
            false,
            "Super authentic Levantine phrase: الْكَهْرَبَا قَطَعِت! Let's take the power-cut branch.",
            "t3b"
          ),
          c(
            "c3",
            "عَمِّي، سَكَّرْنَا الْمَيّ وَالْكَهْرَبَا قَطَعِت مَع بَعْض، شُو أَعْمِل؟",
            "3ammi, sakkarna il-mayy wil-kahraba 2aTa3it ma3 ba3D, shu a3mil?",
            "Uncle, we shut off the water and the power cut out together, what should I do?",
            false,
            "Double crisis branch! Notice crisp Form II سَكَّرْنَا and bare subjunctive شُو أَعْمِل؟.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Abu Samer",
        "لَا تِقْلَق! سَكِّر الْمَحْبَس تَحْت الْمَجْلَى فَوْراً، وَجِيب سَطْل تَحْتُه.",
        "la ti2la2! sakkir il-ma7bas ta7t il-majla fawran, w jeeb saTl ta7to.",
        "Don't worry! Shut the valve under the sink right away, and put a bucket under it."
      ),
      user(
        "t4a",
        "سَكَّرْتُه عَ الْآخِر، بَسّ لِسَّا فِيه نَقْطَة خَفِيفِة عَم تِنْزِل.",
        "sakkarto 3al-aakhir, bas lissa fee na2Ta khafeefe 3am tinzil.",
        "I shut it all the way, though there's still a small drip coming down.",
        [
          c(
            "c1",
            "سَكَّرْتُه عَ الْآخِر، بَسّ لِسَّا فِيه نَقْطَة خَفِيفِة عَم تِنْزِل.",
            "sakkarto 3al-aakhir, bas lissa fee na2Ta khafeefe 3am tinzil.",
            "I shut it all the way, though there's still a small drip coming down.",
            true,
            "Clear update! سَكَّرْتُه عَ الْآخِر ('shut it tight') + لِسَّا فِيه ('there is still').",
            "t5"
          ),
          c(
            "c2",
            "مَا فَتَحْت الْحَنَفِيِّة، بَسّ رَح أَسَكِّر الْبَاب.",
            "ma fata7t il-7anafiyye, bas ra7 asakkir il-baab.",
            "I didn't open the tap, though I'll close the door.",
            false,
            "Wrong verb and fix — closing the kitchen door won't stop a leaking valve (سَكَّرْت الْمَحْبَس)!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Abu Samer",
        "بَسِيطَة! افْتَح عِلْبِة الْقَوَاطِع جَنْب الْبَاب وَارْفَع الْقَاطِع اللِّي نَازِل.",
        "baseeTa! ifta7 3ilbit il-2awaaTi3 janb il-baab w irfa3 il-2aaTi3 illi naazil.",
        "Easy! Open the breaker box by the door and flip up the breaker that's down."
      ),
      user(
        "t4b",
        "فَتَحْت الْعِلْبِة، بَسّ الْقَاطِع بْيِنْزِل مَرَّة تَانْيِة لَمَّا أَرْفَعُه!",
        "fata7t il-3ilbe, bas il-2aaTi3 byinzil marra taanye lamma arfa3o!",
        "I opened the box, though the breaker drops again when I flip it up!",
        [
          c(
            "c1",
            "فَتَحْت الْعِلْبِة، بَسّ الْقَاطِع بْيِنْزِل مَرَّة تَانْيِة لَمَّا أَرْفَعُه!",
            "fata7t il-3ilbe, bas il-2aaTi3 byinzil marra taanye lamma arfa3o!",
            "I opened the box, though the breaker drops again when I flip it up!",
            true,
            "Sharp, exact report! فَتَحْت + بْيِنْزِل مَرَّة تَانْيِة + لَمَّا أَرْفَعُه!",
            "t5"
          ),
          c(
            "c2",
            "طَفِّيت السَّخَّان وَهَلَّق فَتَحْت الْقَاطِع الرَّئِيسِي — الضَّوّ رَجَع الْحَمْدُ لِلَّه!",
            "Taffeet is-sakhkhaan w halla2 fata7t il-2aaTi3 ir-ra2eesi — iD-Daww raja3 il-7amdulillah!",
            "I turned off the water heater and flipped the main breaker — the light came back thank God!",
            false,
            "Classic Levantine apartment fix! طَفِّيت السَّخَّان + الضَّوّ رَجَع!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Abu Samer",
        "يَا لَطِيف! افْتَح الْفْلَاش تَبَع الْمُوبَايْل وَخَلِّي الْمَحْبَس مْسَكَّر تَمَام!",
        "ya laTeef! ifta7 il-flaash taba3 il-moobaayl w khalli il-ma7bas msakkar tamaam!",
        "Oh dear! Turn on your phone flashlight and keep the valve completely shut!"
      ),
      user(
        "t4c",
        "تَمَام، الْفْلَاش فَاتِح وَالْمَحْبَس مْسَكَّر، بَسّ الْمَطْبَخ صَار بْحِيرِة.",
        "tamaam, il-flaash faati7 wil-ma7bas msakkar, bas il-maTbakh Saar b7eere.",
        "Got it, the flashlight is on and the valve is shut, though the kitchen turned into a lake.",
        [
          c(
            "c1",
            "تَمَام، الْفْلَاش فَاتِح وَالْمَحْبَس مْسَكَّر، بَسّ الْمَطْبَخ صَار بْحِيرِة.",
            "tamaam, il-flaash faati7 wil-ma7bas msakkar, bas il-maTbakh Saar b7eere.",
            "Got it, the flashlight is on and the valve is shut, though the kitchen turned into a lake.",
            true,
            "Look at that active vs passive pair: فَاتِح ('on/open') vs مْسَكَّر ('shut/closed')!",
            "t5"
          ),
          c(
            "c2",
            "حَطِّيت مَنَاشِف كْتِير عَ الْأَرْض مِن شَان مَا تْفُوت الْمَيّ عَ الصَّالُون وَالْغُرَف.",
            "7aTTeet manaashif kteer 3al-arD min shaan ma tfoot il-mayy 3aS-Saaloon wil-ghuraf.",
            "I put lots of towels on the floor so the water doesn't get into the living room and bedrooms.",
            false,
            "Natural urgent phrasing with مِن شَان ('so that') + bare subjunctive!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Abu Samer",
        "عِنْدِي رَقَم الْمُوَاسِرْجِي، تْحِبّ يِيجِي اللِّيلِة وَلَّا بُكْرَا الصُّبْح بَكِّير؟",
        "3andi ra2am il-muwaasirji, t7ibb yeeji il-leile walla bukra iS-Sub7 bakkeer?",
        "I have the plumber's number, do you want him to come tonight or early tomorrow morning?"
      ),
      user(
        "t6",
        "إِذَا بْيِقْدَر يِيجِي اللِّيلِة، أَحْسَن مِن شَان مَا نِضَلّ بْلَا مَيّ!",
        "iza byi2dar yeeji il-leile, a7san min shaan ma niDall bla mayy!",
        "If he can come tonight, better so we don't stay without water!",
        [
          c(
            "c1",
            "إِذَا بْيِقْدَر يِيجِي اللِّيلِة، أَحْسَن مِن شَان مَا نِضَلّ بْلَا مَيّ!",
            "iza byi2dar yeeji il-leile, a7san min shaan ma niDall bla mayy!",
            "If he can come tonight, better so we don't stay without water!",
            true,
            "Firm yet respectful! مِن شَان مَا نِضَلّ ('so that we don't remain') is pure A2 Shami.",
            "t7a"
          ),
          c(
            "c2",
            "خَلِّيه بُكْرَا الصُّبْح بَكِّير، بَسّ أَخَلِّي الْمَحْبَس مْسَكَّر اللِّيلِة.",
            "khalleeh bukra iS-Sub7 bakkeer, bas akhalli il-ma7bas msakkar il-leile.",
            "Leave him for early tomorrow morning, I'll just keep the valve closed tonight.",
            false,
            "Calm, realistic choice using passive مْسَكَّر! Let's take branch B.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Abu Samer",
        "عَ رَاسِي، هَلَّق بَرِنِّلُّه وَبَخَلِّيه يِبْعَتْلَك رِسَالِة قَبْل مَا يْطْلَع.",
        "3a raasi, halla2 barinnillo w bakhalleeh yib3atlak risaale 2abl ma yiTla3.",
        "Right away, I'll call him now and have him text you before he heads over."
      ),
      user(
        "t8a",
        "يَسْلَمُو إِيدِيك يَا عَمِّي، وَأَنَا رَح أَبْقَى فَاتِح الْمُوبَايْل.",
        "yislamu eedeek ya 3ammi, w ana ra7 ab2a faati7 il-moobaayl.",
        "Thank you uncle, and I'll keep my phone on.",
        [
          c(
            "c1",
            "يَسْلَمُو إِيدِيك يَا عَمِّي، وَأَنَا رَح أَبْقَى فَاتِح الْمُوبَايْل.",
            "yislamu eedeek ya 3ammi, w ana ra7 ab2a faati7 il-moobaayl.",
            "Thank you uncle, and I'll keep my phone on.",
            true,
            "Native touch: أَبْقَى فَاتِح ('stay with it open/on')!",
            "t9"
          ),
          c(
            "c2",
            "تَمَام يَا عَمِّي، رِنِّلِّي إِذَا مَا رَدّ عَلِيك مِن شَان نْشُوف غِيرُه بِسُرْعَة.",
            "tamaam ya 3ammi, rinnilli iza ma radd 3aleek min shaan nshoof gheero bsur3a.",
            "Okay uncle, ring me if he doesn't answer you so we find someone else quickly.",
            false,
            "Smooth follow-up combining imperative رِنِّلِّي + مِن شَان!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Abu Samer",
        "أَحْسَن وَاللَّه، الصُّبْح بْيِفْتَحُو الْمَحَلَّات وَبْيْجِيب الْقِطْعَة الْأَصْلِيِّة.",
        "a7san walla, iS-Sub7 byifta7u il-ma7allaat w byjeeb il-2iT3a il-aSliyye.",
        "Better honestly, in the morning shops open and he'll bring the original part."
      ),
      user(
        "t8b",
        "مَضْبُوط! فَتَحْت كَشَّاف الْمُوبَايْل وَصَار الْوَضْع تَحْت السَّيْطَرَة.",
        "maZbooT! fata7t kashshaaf il-moobaayl w Saar il-waD3 ta7t is-sayTara.",
        "Right! I turned on the phone torch and things are under control.",
        [
          c(
            "c1",
            "مَضْبُوط! فَتَحْت كَشَّاف الْمُوبَايْل وَصَار الْوَضْع تَحْت السَّيْطَرَة.",
            "maZbooT! fata7t kashshaaf il-moobaayl w Saar il-waD3 ta7t is-sayTara.",
            "Right! I turned on the phone torch and things are under control.",
            true,
            "Composed A2 reporting: صَار الْوَضْع تَحْت السَّيْطَرَة!",
            "t9"
          ),
          c(
            "c2",
            "مْنِيح كْتِير، بَسّ ابْعَتْلِي رَقَمُه هَلَّق مِن شَان أَتَابِع مَعُه الصُّبْح بَكِّير.",
            "mnee7 kteer, bas ib3atli ra2mo halla2 min shaan ataabi3 ma3o iS-Sub7 bakkeer.",
            "Really nice, just send me his number now so I can follow up with him early in the morning.",
            false,
            "Practical and sharp with أَتَابِع مَعُه ('follow up with him')!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Abu Samer",
        "بُكْرَا عَ التِّسْعَة بْيِطْلَع لَعِنْدَك. وَإِذَا حْتَجْت أَيّ إِشِي اللِّيلِة رِنّ، لَا تِسْتِحِي!",
        "bukra 3at-tis3a byiTla3 la3indak. w iza 7tajt ayy ishi il-leile rinn, la tisti7i!",
        "Tomorrow at nine he'll come up to yours. And if you need anything tonight call, don't be shy!"
      ),
      user(
        "t10",
        "اللَّه يْخَلِّيك يَا عَمِّي، وَتِصْبَح عَ خِير!",
        "alla ykhalleek ya 3ammi, w tiSba7 3a kheer!",
        "God bless you uncle, and good night!",
        [
          c(
            "c1",
            "اللَّه يْخَلِّيك يَا عَمِّي، وَتِصْبَح عَ خِير!",
            "alla ykhalleek ya 3ammi, w tiSba7 3a kheer!",
            "God bless you uncle, and good night!",
            true,
            "Respectful Levantine close — expect وَإِنْتَ مِن أَهْلُه back!"
          ),
          c(
            "c2",
            "الْبَاب مْسَكِّرِة، مَرْحَبَا!",
            "il-baab msakkire, mar7aba!",
            "The door is closing (f), hello!",
            false,
            "Three slips: بَاب is masculine, passive 'closed' is مْسَكَّر (not active مْسَكِّر), and مَرْحَبَا is a greeting!"
          ),
          c(
            "c3",
            "تَمَام، سَكَّرْنَا الْحَدِيث.",
            "tamaam, sakkarna il-7adeeth.",
            "Okay, we closed the conversation.",
            false,
            "Way too cold for an elderly landlord who just helped you at night — say اللَّه يْخَلِّيك + تِصْبَح عَ خِير!"
          ),
        ]
      ),
    ],
  },

  // 20. Unit 22 — Hosting banter over tea & Arabic coffee
  {
    id: "shami-sc20",
    dialectId: "shami",
    unitId: "shami-u22",
    slug: "hosting-banter-tea-coffee",
    title: "Hosting Banter Over Tea & Coffee",
    setting: "Your living room balcony hosting your colleague Rami and his sister Yasmin with cardamom coffee, sage tea, and warm Levantine teasing.",
    difficulty: 2,
    objective:
      "Lead genuine hospitality banter with echoes, gentle insistence, and playful humor using تْفَضَّلُو, لَا تِسْتِحُو, زَاكِي, and مَا فِيه حَرَج.",
    roleplayPrompt:
      "You are Rami (with your sister Yasmin) visiting a friend's apartment in Beirut or Amman. Tease lightly and play along with classic Levantine hospitality ping-pong.",
    vocabFocus: ["نَوَّرْتُو", "مَرَمِّيِّة", "لَا تِسْتِحُو", "عَلَى رَاسِي", "تْفَضَّلُو", "دَايْمِة"],
    sortOrder: 20,
    turns: [
      npc(
        "t1",
        "Rami",
        "مَرْحَبَا! هَا إِجِينَا، إِنْ شَاءَ اللَّه مَا غَلَّبْنَاك وَلَا جِينَا بِوَقْت غَلَط!",
        "mar7aba! ha ijeena, inshaa alla ma ghallabnaak wala jeena bwa2t ghalaT!",
        "Hi! Here we are, hope we didn't inconvenience you or come at a bad time!"
      ),
      user(
        "t2",
        "يَا مِيت أَهْلَا وَسَهْلَا! نَوَّرْتُو الْبَيْت — تْفَضَّلُو، قَهْوَة عَرَبِيِّة؟",
        "ya meet ahla w sahla! nawwartu il-bayt — tfaDDalu, 2ahwe 3arabiyye?",
        "A hundred welcomes! You lit up the house — come in (pl), Arabic coffee?",
        [
          c(
            "c1",
            "يَا مِيت أَهْلَا وَسَهْلَا! نَوَّرْتُو الْبَيْت — تْفَضَّلُو، قَهْوَة عَرَبِيِّة؟",
            "ya meet ahla w sahla! nawwartu il-bayt — tfaDDalu, 2ahwe 3arabiyye?",
            "A hundred welcomes! You lit up the house — come in (pl), Arabic coffee?",
            true,
            "Pure Levantine host energy! يَا مِيت أَهْلَا + plural نَوَّرْتُو / تْفَضَّلُو!",
            "t3a"
          ),
          c(
            "c2",
            "أَهْلَا فِيكُن! الْبَيْت بَيْتْكُن — بَعْمِلْلْكُن شَاي بِالْمَرَمِّيِّة!",
            "ahla feekon! il-bayt baytkon — ba3millkon shaay bil-maramiyye!",
            "Welcome! Make yourselves at home — I'll make you sage tea!",
            false,
            "Authentic Amman/Palestine signature: شَاي بِالْمَرَمِّيِّة (sage tea)! Let's take branch B.",
            "t3b"
          ),
          c(
            "c3",
            "فُوتُو فُوتُو! قَبْل أَيّ إِشِي جِبْتِلْكُن عَصِير بَارِد وَمَيّ!",
            "footu footu! 2abl ayy ishi jibtilkon 3aSeer baarid w mayy!",
            "Come on in! Before anything else I brought you cold juice and water!",
            false,
            "Playful warm welcome using فُوتُو + جِبْتِلْكُن! Let's hear branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Rami",
        "اللَّه يِنَوِّر عَلِيك! يَا رِيت وَسَط، وَلَا تِتْعِب حَالَك كْتِير!",
        "alla ynawwir 3aleek! ya reet wasaT, wala tit3ib 7aalak kteer!",
        "Thanks (echo)! Medium-sweet would be lovely, and don't trouble yourself!"
      ),
      user(
        "t4a",
        "وَلَا تَعَب وَلَا إِشِي! تَعَبْكُن رَاحَة، فِنْجَان وَرَا التَّانِي.",
        "wala ta3ab wala ishi! ta3abkon raa7a, finjaan wara it-taani.",
        "Zero trouble! Serving you is a pleasure, cup after cup.",
        [
          c(
            "c1",
            "وَلَا تَعَب وَلَا إِشِي! تَعَبْكُن رَاحَة، فِنْجَان وَرَا التَّانِي.",
            "wala ta3ab wala ishi! ta3abkon raa7a, finjaan wara it-taani.",
            "Zero trouble! Serving you is a pleasure, cup after cup.",
            true,
            "Native proverb-level hospitality: تَعَبْكُن رَاحَة ('your trouble is comfort')!",
            "t5"
          ),
          c(
            "c2",
            "يَلَّا هَلَّق بْتِطْلَع الْقَهْوَة مْعَ الْهِيل — رِيحِتْهَا بْتِجَنِّن!",
            "yalla halla2 btiTla3 il-2ahwe m3a il-heel — ree7itha btjannin!",
            "Hang on, the coffee with cardamom is coming right up — its smell is unreal!",
            false,
            "Love that sensory warmth with مْعَ الْهِيل ('with cardamom')!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Rami",
        "يَا سَلَام، شَاي بِالْمَرَمِّيِّة! هَاد بْيِجِي مْعَ قَعْدِة طَوِيلِة!",
        "ya salaam, shaay bil-maramiyye! haad byiji m3a 2a3de Taweele!",
        "Oh yes, sage tea! That always calls for a long chat!"
      ),
      user(
        "t4b",
        "عَ الْآخِر! مَا فِيه حَرَج بَيْنَّا، اقْعُدُو وَارْتَاحُو.",
        "3al-aakhir! ma fee 7araj baynna, i23udu w irtaa7u.",
        "Totally! No formality between us, sit down and relax (pl).",
        [
          c(
            "c1",
            "عَ الْآخِر! مَا فِيه حَرَج بَيْنَّا، اقْعُدُو وَارْتَاحُو.",
            "3al-aakhir! ma fee 7araj baynna, i23udu w irtaa7u.",
            "Totally! No formality between us, sit down and relax (pl).",
            true,
            "Warm plural imperatives اقْعُدُو وَارْتَاحُو + مَا فِيه حَرَج ('no awkwardness')!",
            "t5"
          ),
          c(
            "c2",
            "تَمَام، خَبِّرُونِي شُو آخِر الْأَخْبَار وَوِين سَافَرْتُو؟",
            "tamaam, khabbirooni shu aakhir il-akhbaar w ween saafartu?",
            "Great, tell me (pl) the latest news and where you traveled!",
            false,
            "Smooth host pivot to keep the banter flowing!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Rami",
        "يَسْلَمُو إِيدِيك! وَاللَّه الْجَوّ شُوب، هَاد الْعَصِير بِوَقْتُه!",
        "yislamu eedeek! walla il-jaww shoob, haad il-3aSeer bwa2to!",
        "Bless your hands! Honestly it's hot out, this juice hits right on time!"
      ),
      user(
        "t4c",
        "صَحْتِين وَهَنَا! وَالْقَهْوَة وَالشَّاي جَايِّين بِالطَّرِيق كَمَان.",
        "sa7teen w hana! wil-2ahwe wish-shaay jaayyeen biT-Taree2 kamaan.",
        "Cheers and enjoy! And the coffee and tea are on their way too.",
        [
          c(
            "c1",
            "صَحْتِين وَهَنَا! وَالْقَهْوَة وَالشَّاي جَايِّين بِالطَّرِيق كَمَان.",
            "sa7teen w hana! wil-2ahwe wish-shaay jaayyeen biT-Taree2 kamaan.",
            "Cheers and enjoy! And the coffee and tea are on their way too.",
            true,
            "Crisp plural participle جَايِّين agreeing with coffee + tea!",
            "t5"
          ),
          c(
            "c2",
            "الْبَيْت دَايْماً مَفْتُوح إِلْكُن — كُلّ مَا تْمُرُّو اشْرَبُو عِنْدِي!",
            "il-bayt daayman maftoo7 ilkon — kill ma tmurru ishrabu 3andi!",
            "My door is always open to you (pl) — whenever you pass by, drink at mine!",
            false,
            "Heartfelt Levantine invitation combining مَفْتُوح + مَرّ!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Rami",
        "جِبْنَا كْنَافِة صْغِيرِة، بَسّ يَاسْمِين بْتِسْتِحِي تَاكُل قُدَّام النَّاس!",
        "jibna knaafe Sagheere, bas Yaasmeen btisti7i taakul 2uddaam in-naas!",
        "We brought a little knafeh, though Yasmin is shy to eat in front of people!"
      ),
      user(
        "t6",
        "وَلَوْ يَا يَاسْمِين، لَا تِسْتِحِي! مَا فِيه غَرِيب، يَلَّا دُوقِي!",
        "walaw ya Yaasmeen, la tisti7i! ma fee ghareeb, yalla doo2i!",
        "Come on Yasmin, don't be shy (f)! No strangers here, go on taste it!",
        [
          c(
            "c1",
            "وَلَوْ يَا يَاسْمِين، لَا تِسْتِحِي! مَا فِيه غَرِيب، يَلَّا دُوقِي!",
            "walaw ya Yaasmeen, la tisti7i! ma fee ghareeb, yalla doo2i!",
            "Come on Yasmin, don't be shy (f)! No strangers here, go on taste it!",
            true,
            "Exact gender switch! Masculine/plural earlier, now feminine لَا تِسْتِحِي + دُوقِي for Yasmin!",
            "t7a"
          ),
          c(
            "c2",
            "يَسْلَمُو، لِيش غَلَّبْتُو حَالْكُن؟ خَلَاص الْمَرَّة الْجَايِة الْعَشَا عِنْدِي!",
            "yislamu, leesh ghallabtu 7aalkon? khalaaS il-marra il-jaaye il-3asha 3andi!",
            "Thanks, why did you trouble yourselves? Next time dinner is at mine!",
            false,
            "Classic hospitality ping-pong! Let's hear Rami push back in branch B.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Rami",
        "هَاهَا خَلَاص أَقْنَعْتْهَا! يَعْنِي الشَّبّ أَكْرَم مِنَّا وَاللَّه يَا يَاسْمِين.",
        "haaha khalaaS a2na3tha! ya3ni ish-shabb akram minna walla ya Yaasmeen.",
        "Haha okay you convinced her! Honestly this guy is more generous than us, Yasmin."
      ),
      user(
        "t8a",
        "حَاشَا وَاللَّه، أَنَا بَسّ تَعَلَّمْت الْكَرَم مِن أَصْحَابِي هُون!",
        "7aasha walla, ana bas ta3allamt il-karam min aS7aabi hoon!",
        "Never, I just learned generosity from my friends here!",
        [
          c(
            "c1",
            "حَاشَا وَاللَّه، أَنَا بَسّ تَعَلَّمْت الْكَرَم مِن أَصْحَابِي هُون!",
            "7aasha walla, ana bas ta3allamt il-karam min aS7aabi hoon!",
            "Never, I just learned generosity from my friends here!",
            true,
            "Unbelievable charm! Humble deflection + compliment right back at them.",
            "t9"
          ),
          c(
            "c2",
            "الْعَفُو، الْكْنَافِة مْن عِنْدْكُن طِلْعِت أَزْكَى وَأَطْيَب مِن كِلّ شِي ذِقْتُه!",
            "il-3afu, il-knaafe min 3indkon Til3it azka w aTyab min kill shi zi2to!",
            "Not at all, the knafeh from you guys turned out tastier than anything I've tried!",
            false,
            "Smooth comparative أَزْكَى + طِلْعِت!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Rami",
        "لَأ لَأ، هَالْمَرَّة دُورْنَا! عِنْدِي أَكْلَات رَح تْعْجِبَك أَكْتَر مِن الْكْنَافِة!",
        "la2 la2, hal-marra doorna! 3andi aklaat ra7 t3jibak aktar min il-knaafe!",
        "No no, this time it's our turn! I've got dishes you'll love even more than knafeh!"
      ),
      user(
        "t8b",
        "بِرَافُو، مَا بْرُفُض أَكِل زَاكِي! بَسّ قُولُولِي إِيمْتَى وَبَجِيب الْحِلُو!",
        "braavo, ma brufuD akil zaaki! bas 2oolooli eemta w bajeeb il-7ilu!",
        "Bravo, I never turn down good food! Just tell me (pl) when and I'll bring dessert!",
        [
          c(
            "c1",
            "بِرَافُو، مَا بْرُفُض أَكِل زَاكِي! بَسّ قُولُولِي إِيمْتَى وَبَجِيب الْحِلُو!",
            "braavo, ma brufuD akil zaaki! bas 2oolooli eemta w bajeeb il-7ilu!",
            "Bravo, I never turn down good food! Just tell me (pl) when and I'll bring dessert!",
            true,
            "Playful mastery! Plural imperative + indirect clitic قُولُولِي ('tell me, you all')!",
            "t9"
          ),
          c(
            "c2",
            "خَلَاص، عَ الْخَمِيس بْنِتْعَشَّى سَوَا وَمَا فِيه اعْتِذَار!",
            "khalaaS, 3al-khamees bnit3ashsha sawa w ma fee i3tizaar!",
            "Deal, on Thursday we'll have dinner together and no excuses!",
            false,
            "Confident, funny banter with authentic بْنِتْعَشَّى!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Rami",
        "قَهْوَة دَايْمِة يَا رَبّ! يَلَّا صِرْنَا مِتْأَخِّرِين، بِخَاطْرَك!",
        "2ahwe daayme ya rabb! yalla Sirna mit2akhkhireen, bkhaaTrak!",
        "May your coffee always be served (bless your home)! Alright we're running late, goodbye!"
      ),
      user(
        "t10",
        "تْدُوم أَيَّامْكُن! مَعَ السَّلَامِة وَدَايْماً مَرُّو عَلَيْنَا!",
        "tdoom ayyaamkon! ma3 is-salaame w daayman marru 3aleena!",
        "May your days last (echo)! Goodbye and always drop by ours (pl)!",
        [
          c(
            "c1",
            "تْدُوم أَيَّامْكُن! مَعَ السَّلَامِة وَدَايْماً مَرُّو عَلَيْنَا!",
            "tdoom ayyaamkon! ma3 is-salaame w daayman marru 3aleena!",
            "May your days last (echo)! Goodbye and always drop by ours (pl)!",
            true,
            "Hall-of-fame Levantine echo! قَهْوَة دَايْمِة → تْدُوم أَيَّامْكُن + plural مَرُّو عَلَيْنَا!"
          ),
          c(
            "c2",
            "مَعَ السَّلَامِة، شُكْراً لِلزِّيَارَة.",
            "ma3 is-salaame, shukran liz-ziyaara.",
            "Goodbye, thanks for the visit.",
            false,
            "Polite, though a bit plain — echo قَهْوَة دَايْمِة with تْدُوم أَيَّامْكُن (or دَام عِزَّك)!"
          ),
          c(
            "c3",
            "صَحْتِين! تْدُوم أَيَّامَك.",
            "sa7teen! tdoom ayyaamak.",
            "Bon appétit! May your days last (sg).",
            false,
            "Watch plural agreement! Two guests are leaving (Rami + Yasmin), so use تْدُوم أَيَّامْكُن!"
          ),
        ]
      ),
    ],
  },

  // 21. Unit 23 — A2 checkpoint café interview
  {
    id: "shami-sc21",
    dialectId: "shami",
    unitId: "shami-u23",
    slug: "a2-checkpoint-cafe-interview",
    title: "A2 Checkpoint: Café Podcast Interview",
    setting: "A sunlit outdoor café where local podcast host Dana interviews you live about life, travel, and speaking Levantine Arabic.",
    difficulty: 3,
    objective:
      "Pull together A2 Levantine effortlessly: past storytelling, بـ / عَم / رَح switching, comparatives, double clitics, and urban A2 verbs.",
    roleplayPrompt:
      "You are Dana, a warm, curious Levantine podcast host running a relaxed café interview covering travel, learning Arabic, funny moments, and favorite local rituals.",
    vocabFocus: ["سَافَرْت", "سَاكِن", "تْعَرَّفْت", "بِتْحَسّ", "رَح", "فَكَّرْت"],
    sortOrder: 21,
    turns: [
      npc(
        "t1",
        "Dana",
        "أَهْلَا فِيك بِالْحَلْقَة! خَبِّرْنَا بِاخْتِصَار: لِيش قَرَّرْت تْسَافِر وَتِسْكُن هُون؟",
        "ahla feek bil-7al2a! khabbirna bikhtiSaar: leesh 2arrart tsaafir w tiskun hoon?",
        "Welcome to the episode! Tell us briefly: why did you decide to travel and live here?"
      ),
      user(
        "t2",
        "بِصَرَاحَة، سَافَرْت أَوَّل مَرَّة زِيَارَة، وَحَبِّيت النَّاس فَقَرَّرْت أَسْكُن!",
        "biSaraa7a, saafart awwal marra ziyaara, w 7abbeet in-naas fa2arrart askun!",
        "Honestly, I first traveled for a visit, loved the people, and decided to live here!",
        [
          c(
            "c1",
            "بِصَرَاحَة، سَافَرْت أَوَّل مَرَّة زِيَارَة، وَحَبِّيت النَّاس فَقَرَّرْت أَسْكُن!",
            "biSaraa7a, saafart awwal marra ziyaara, w 7abbeet in-naas fa2arrart askun!",
            "Honestly, I first traveled for a visit, loved the people, and decided to live here!",
            true,
            "Fluent A2 narrative arc: past سَافَرْت → حَبِّيت → قَرَّرْت + bare subjunctive أَسْكُن!",
            "t3a"
          ),
          c(
            "c2",
            "بِالْأَوَّل كِنْت عَم أَتَعَلَّم عَرَبِي مِن الْبَيْت، بَعْدِين إِجِيت أَحْكِي مْعَ النَّاس!",
            "bil-awwal kint 3am ata3allam 3arabi min il-bayt, ba3deen ijeet a7ki m3a in-naas!",
            "At first I was learning Arabic from home, then I came to speak with people!",
            false,
            "Awesome past progressive: كِنْت عَم أَتَعَلَّم! Let's take Dana's language branch.",
            "t3b"
          ),
          c(
            "c3",
            "قَرَّرْت أَجِي أُسْبُوع، بَسّ ضَيَّعْت الشَّنْتَايَة وَتْعَرَّفْت عَ نَاس بْيِجَنِّنُو!",
            "2arrart aji usboo3, bas Dayya3t ish-shantaaye w t3arraft 3a naas byjanninu!",
            "I decided to come for a week, lost my suitcase, and met amazing people!",
            false,
            "Hilarious podcast hook combining ضَيَّعْت + تْعَرَّفْت عَ! Let's hear branch C.",
            "t3c"
          ),
        ]
      ),
      npc(
        "t3a",
        "Dana",
        "يَا سَلَام! وَشُو أَكْتَر إِشِي عَجَبَك لَمَّا سَكَنْت هُون؟",
        "ya salaam! w shu aktar ishi 3ajabak lamma sakant hoon?",
        "Lovely! And what impressed you most once you moved here?"
      ),
      user(
        "t4a",
        "إِنُّه النَّاس بْيْسَاعْدُوك قَبْل مَا تِطْلُب، مِش مِتْل أَيّ مَكَان تَانِي.",
        "inno in-naas bysaa3dook 2abl ma tiTlub, mish mitl ayy makaan taani.",
        "That people help you before you even ask, unlike anywhere else.",
        [
          c(
            "c1",
            "إِنُّه النَّاس بْيْسَاعْدُوك قَبْل مَا تِطْلُب، مِش مِتْل أَيّ مَكَان تَانِي.",
            "inno in-naas bysaa3dook 2abl ma tiTlub, mish mitl ayy makaan taani.",
            "That people help you before you even ask, unlike anywhere else.",
            true,
            "Seamless blend of habitual بْيْسَاعْدُوك + قَبْل مَا تِطْلُب + مِش مِتْل!",
            "t5"
          ),
          c(
            "c2",
            "الْقَعْدِة عَ الْبَلْكُون الْمَسَا أَحْلَى وَأَهْدَى كْتِير مِن الْحَيَاة هُنِيك.",
            "il-2a3de 3al-balkoon il-masa a7la w ahda kteer min il-7ayaa huneek.",
            "Hanging on the balcony in the evening is sweeter and way calmer than life back there.",
            false,
            "Warm comparative reflection: أَحْلَى وَأَهْدَى مِن!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3b",
        "Dana",
        "وَكِيف فَرَقِت مْعَك اللَّهْجِة الشَّامِيِّة عَن الْكُتُب؟",
        "w keef fara2it m3ak il-lahje ish-shaamiyye 3an il-kutub?",
        "And how did spoken Levantine differ for you from textbooks?"
      ),
      user(
        "t4b",
        "الْكُتُب مَا بِتْعَلِّمَك «عَم» وَ«بِدِّي»، وَالشَّارِع أَسْرَع وَأَمْتَع بْكْتِير!",
        "il-kutub ma bit3allimak '3am' w 'biddi', wish-shaari3 asra3 w amta3 bkteer!",
        "Textbooks don't teach you '3am' and 'biddi', and the street is way faster and more fun!",
        [
          c(
            "c1",
            "الْكُتُب مَا بِتْعَلِّمَك «عَم» وَ«بِدِّي»، وَالشَّارِع أَسْرَع وَأَمْتَع بْكْتِير!",
            "il-kutub ma bit3allimak '3am' w 'biddi', wish-shaari3 asra3 w amta3 bkteer!",
            "Textbooks don't teach you '3am' and 'biddi', and the street is way faster and more fun!",
            true,
            "Quote-worthy podcast soundbite with sharp comparatives أَسْرَع وَأَمْتَع!",
            "t5"
          ),
          c(
            "c2",
            "أَوَّل مَا سِمِعْت «يَعْطِيك الْعَافْيِة» فَكَّرْتُهُن عَم يِدْعُو لَمَرِيض أَوْ حَدَا تَعْبَان!",
            "awwal ma simi3t 'ya3Teek il-3aafye' fakkarton 3am yid3u lmareeD aw 7ada ta3baan!",
            "The first time I heard 'ya3Teek il-3aafye' I thought they were praying for a sick or tired person!",
            false,
            "Laugh-out-loud learner moment using فَكَّرْتُهُن + عَم يِدْعُو!",
            "t5"
          ),
        ]
      ),
      npc(
        "t3c",
        "Dana",
        "هَاهَا، أَحْلَى بِدَايِة! وَلَاقِيت الشَّنْتَايَة بِالْآخِر وَلَّا رَاحِت؟",
        "haaha, a7la bidaaye! w laa2eet ish-shantaaye bil-aakhir walla raa7it?",
        "Haha, best beginning ever! And did you find the suitcase in the end or was it gone?"
      ),
      user(
        "t4c",
        "لَاقِيتْهَا بَعْد يُومِين، وَصَاحِب الْفُنْدُق رَنِّلِّي وَبَعَتْلِي يَاهَا!",
        "laa2eetha ba3d yoomeen, w Saa7ib il-fundu2 rannilli w ba3atli yaaha!",
        "I found it two days later, and the hotel owner called me and sent it over to me!",
        [
          c(
            "c1",
            "لَاقِيتْهَا بَعْد يُومِين، وَصَاحِب الْفُنْدُق رَنِّلِّي وَبَعَتْلِي يَاهَا!",
            "laa2eetha ba3d yoomeen, w Saa7ib il-fundu2 rannilli w ba3atli yaaha!",
            "I found it two days later, and the hotel owner called me and sent it over to me!",
            true,
            "Capstone combo: لَاقِيتْهَا + رَنِّلِّي + double clitic بَعَتْلِي يَاهَا!",
            "t5"
          ),
          c(
            "c2",
            "إِي، رَجَّعُوهَا وَعَزَمُونِي عَ فِنْجَان قَهْوَة كَمَان.",
            "ee, rajja3ooha w 3azamooni 3a finjaan 2ahwe kamaan.",
            "Yeah, they returned it and treated me to a cup of coffee too.",
            false,
            "Smooth plural past verbs with object clitics: رَجَّعُوهَا + عَزَمُونِي!",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Dana",
        "طَيِّب، إِذَا عِنْدَك وِيك إِنْد فَاضِي الْأُسْبُوع الْجَاي، كِيف رَح تِقْضِيه؟",
        "Tayyib, iza 3andak week end faaDi il-usboo3 il-jaay, keef ra7 ti2Deeh?",
        "Okay, if you've got a free weekend next week, how are you going to spend it?"
      ),
      user(
        "t6",
        "بَفَكِّر أَسَافِر عَ الْجَبَل أَوْ عَ الْبَحْر مَع أَصْحَابِي!",
        "bfakkir asaafir 3al-jabal aw 3al-ba7r ma3 aS7aabi!",
        "I'm thinking of traveling to the mountains or the sea with my friends!",
        [
          c(
            "c1",
            "بَفَكِّر أَسَافِر عَ الْجَبَل أَوْ عَ الْبَحْر مَع أَصْحَابِي!",
            "bfakkir asaafir 3al-jabal aw 3al-ba7r ma3 aS7aabi!",
            "I'm thinking of traveling to the mountains or the sea with my friends!",
            true,
            "Great plan phrasing! بَفَكِّر + bare subjunctive أَسَافِر (zero بـ!).",
            "t7a"
          ),
          c(
            "c2",
            "رَح أَضَلّ بِالْمَدِينِة، أَفِيق عَ رَوَاق وَأَمُرّ عَ مَقْهَى الْحَيّ!",
            "ra7 aDall bil-madeene, afee2 3a rawaa2 w amurr 3a ma2ha il-7ayy!",
            "I'll stay in the city, wake up chill, and drop by the neighborhood café!",
            false,
            "Classic urban weekend mood (عَ رَوَاق = relaxed/unrushed)! Let's take branch B.",
            "t7b"
          ),
        ]
      ),
      npc(
        "t7a",
        "Dana",
        "يَا رِيت مَرَّة تَانْيِة تِبْعَتْلَنَا صُوَر مِن الْجَبَل عَ الصَّفْحَة!",
        "ya reet marra taanye tib3atlna Suwar min il-jabal 3aS-Saf7a!",
        "Hope next time you send us photos from the mountains on the page!"
      ),
      user(
        "t8a",
        "أَكِيد، مَا بَنْسَى! بَسّ نُوصَل بَبْعَتْلِك يَاهُن دُغْرِي.",
        "akeed, ma bansa! bas nooSal bab3atlik yaahon dughri.",
        "Of course, I won't forget! Once we arrive I'll send them to you (f) straight away.",
        [
          c(
            "c1",
            "أَكِيد، مَا بَنْسَى! بَسّ نُوصَل بَبْعَتْلِك يَاهُن دُغْرِي.",
            "akeed, ma bansa! bas nooSal bab3atlik yaahon dughri.",
            "Of course, I won't forget! Once we arrive I'll send them to you (f) straight away.",
            true,
            "Flawless! مَا بَنْسَى + feminine بَبْعَتْلِك + plural carrier يَاهُن!",
            "t9"
          ),
          c(
            "c2",
            "مِن عْيُونِي، وَإِذَا فَاضْيِة تَعَالِي مَعْنَا!",
            "min 3yooni, w iza faaDye ta3aali ma3na!",
            "Happily (literally 'from my eyes'), and if you're free (f) come with us!",
            false,
            "Iconic Levantine generosity + suppletive feminine imperative تَعَالِي!",
            "t9"
          ),
        ]
      ),
      npc(
        "t7b",
        "Dana",
        "بِرَأْيِي هَاد أَحْلَى جَوّ! شُو أَوَّل طَلَب بِتِطْلُبُه الصُّبْح؟",
        "bra2yi haad a7la jaww! shu awwal Talab btiTlubo iS-Sub7?",
        "In my view that's the best vibe! What's your very first order in the morning?"
      ),
      user(
        "t8b",
        "دَايْماً بَطْلُب قَهْوَة وَسَط وَمَنْقُوشِة زَعْتَر طَازَة!",
        "daayman baTlub 2ahwe wasaT w man2ooshet za3tar Taaza!",
        "I always order a medium-sweet coffee and a fresh zaatar flatbread!",
        [
          c(
            "c1",
            "دَايْماً بَطْلُب قَهْوَة وَسَط وَمَنْقُوشِة زَعْتَر طَازَة!",
            "daayman baTlub 2ahwe wasaT w man2ooshet za3tar Taaza!",
            "I always order a medium-sweet coffee and a fresh zaatar flatbread!",
            true,
            "Timeless Levant breakfast — crisp habitual بَطْلُب paired with دَايْماً!",
            "t9"
          ),
          c(
            "c2",
            "إِذَا بَكِّير بَشْرَب شَاي بِالنَّعْنَع، وَالْقَهْوَة بَعْد الضُّهُر.",
            "iza bakkeer bashrab shaay bin-na3na3, wil-2ahwe ba3d iD-Duhr.",
            "If it's early I drink mint tea, and coffee in the afternoon.",
            false,
            "Natural rhythm combining إِذَا + habitual بَشْرَب!",
            "t9"
          ),
        ]
      ),
      npc(
        "t9",
        "Dana",
        "يَسْلَمُو كْتِير عَ هَالْحَلْقَة الْحِلْوِة! آخِر نَصِيحَة لِحَدَا عَم يْبَلِّش يِتْعَلَّم شَامِي؟",
        "yislamu kteer 3a hal-7al2a il-7ilwe! aakhir naSee7a l7ada 3am yballish yit3allam shaami?",
        "Thank you so much for this lovely episode! One last tip for someone just starting to learn Shami?"
      ),
      user(
        "t10",
        "لَا تْخَاف تِغْلَط! احْكِي كِلّ يُوم وَاسْمَع النَّاس، وَمَا تِسْتِحِي!",
        "la tkhaaf tighlaT! i7ki kill yoom w isma3 in-naas, w ma tisti7i!",
        "Don't be scared to make mistakes! Speak every day, listen to people, and don't be shy!",
        [
          c(
            "c1",
            "لَا تْخَاف تِغْلَط! احْكِي كِلّ يُوم وَاسْمَع النَّاس، وَمَا تِسْتِحِي!",
            "la tkhaaf tighlaT! i7ki kill yoom w isma3 in-naas, w ma tisti7i!",
            "Don't be scared to make mistakes! Speak every day, listen to people, and don't be shy!",
            true,
            "A2 checkpoint complete! Crisp negative + positive imperatives (لَا تْخَاف / احْكِي / اسْمَع / مَا تِسْتِحِي)!"
          ),
          c(
            "c2",
            "بَسّ تِتْعَلَّم الْفِعْل، ارْبُطُه بِجُمْلِة حَقِيقِيِّة وَلَا تِسْتَنَّى الْكَمَال!",
            "bas tit3allam il-fi3l, urbuTo bjumle 7a2ee2iyye wala tistanna il-kamaal!",
            "Once you learn a verb, tie it to a real sentence and don't wait for perfection!",
            false,
            "Solid advice too! Adding everyday street listening takes it to 10/10."
          ),
          c(
            "c3",
            "لَا بْتِخَاف! احْكِي كِلّ يُوم.",
            "la btikhaaf! i7ki kill yoom.",
            "Don't you-fear (extra بـ in prohibitive)!",
            false,
            "One last classic trap: drop the بـ prefix after prohibitive لَا → لَا تْخَاف!"
          ),
        ]
      ),
    ],
  },
];
