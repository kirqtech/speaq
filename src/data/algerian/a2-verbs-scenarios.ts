import type {
  ConjForm,
  ScenarioTurn,
  ScenarioTurnChoice,
  VerbConjugations,
  scenarios,
  verbParadigms,
} from "@/db/schema";
import { stripArabicDiacritics } from "../../lib/arabic/translit";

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

const RAW_A2_VERBS: RawA2Verb[] = [
  {
    id: "algerian-v21",
    unitId: "algerian-u16",
    lexemeId: "alg-x252",
    lemmaAr: "سَافَر",
    root: "س-ف-ر",
    meaningEn: "to travel",
    meaningDe: "",
    verbClass: "form_iii",
    frequencyRank: 21,
    notes:
      "Form III (long ā after the first consonant). Past takes a crisp vowel reduction in 3fs/3p: سَافْرَت / سَافْرُو (safret / safrou).",
    present: [
      ["نْسَافَر", "nsafer"],
      ["تْسَافَر", "tsafer"],
      ["تْسَافْرِي", "tsafri"],
      ["يْسَافَر", "ysafer"],
      ["تْسَافَر", "tsafer"],
      ["نْسَافْرُو", "nsafrou"],
      ["تْسَافْرُو", "tsafrou"],
      ["يْسَافْرُو", "ysafrou"],
    ],
    past: [
      ["سَافَرْت", "safert"],
      ["سَافَرْت", "safert"],
      ["سَافَرْتِي", "saferti"],
      ["سَافَر", "safer"],
      ["سَافْرَت", "safret"],
      ["سَافَرْنَا", "saferna"],
      ["سَافَرْتُو", "safertou"],
      ["سَافْرُو", "safrou"],
    ],
    negatedPresent: [
      ["مَا نْسَافَرْش", "ma nsaferch"],
      ["مَا تْسَافَرْش", "ma tsaferch"],
      ["مَا تْسَافْرِيش", "ma tsafrich"],
      ["مَا يْسَافَرْش", "ma ysaferch"],
      ["مَا تْسَافَرْش", "ma tsaferch"],
      ["مَا نْسَافْرُوش", "ma nsafrouch"],
      ["مَا تْسَافْرُوش", "ma tsafrouch"],
      ["مَا يْسَافْرُوش", "ma ysafrouch"],
    ],
    negatedPast: [
      ["مَا سَافَرْتْش", "ma safertch"],
      ["مَا سَافَرْتْش", "ma safertch"],
      ["مَا سَافَرْتِيش", "ma safertich"],
      ["مَا سَافَرْش", "ma saferch"],
      ["مَا سَافْرَتْش", "ma safretch"],
      ["مَا سَافَرْنَاش", "ma safernach"],
      ["مَا سَافَرْتُوش", "ma safertouch"],
      ["مَا سَافْرُوش", "ma safrouch"],
    ],
    imperative: [
      ["سَافَر", "safer"],
      ["سَافْرِي", "safri"],
      ["سَافْرُو", "safrou"],
    ],
    participle: [
      ["مْسَافَر", "msafer"],
      ["مْسَافَر", "msafer"],
      ["مْسَافْرَة", "msafra"],
      ["مْسَافَر", "msafer"],
      ["مْسَافْرَة", "msafra"],
      ["مْسَافْرِين", "msafrin"],
      ["مْسَافْرِين", "msafrin"],
      ["مْسَافْرِين", "msafrin"],
    ],
  },
  {
    id: "algerian-v22",
    unitId: "algerian-u16",
    lexemeId: "alg-x098",
    lemmaAr: "فَات",
    root: "ف-و-ت",
    meaningEn: "to pass by / drop in / pass (time)",
    meaningDe: "",
    verbClass: "hollow",
    frequencyRank: 22,
    notes:
      "Classic Maghrebi hollow verb. Means 'pass by a place' (نْفُوت عَلِيك) and 'go well' in stories (فَاتَت هَايْلَة). Final ت merges with past suffix -ت into geminate تّ: فُتّ (foutt).",
    present: [
      ["نْفُوت", "nfout"],
      ["تْفُوت", "tfout"],
      ["تْفُوتِي", "tfouti"],
      ["يْفُوت", "yfout"],
      ["تْفُوت", "tfout"],
      ["نْفُوتُو", "nfoutou"],
      ["تْفُوتُو", "tfoutou"],
      ["يْفُوتُو", "yfoutou"],
    ],
    past: [
      ["فُتّ", "foutt"],
      ["فُتّ", "foutt"],
      ["فُتِّي", "foutti"],
      ["فَات", "fat"],
      ["فَاتَت", "fatet"],
      ["فُتْنَا", "foutna"],
      ["فُتُّو", "fouttou"],
      ["فَاتُو", "fatou"],
    ],
    negatedPresent: [
      ["مَا نْفُوتْش", "ma nfoutch"],
      ["مَا تْفُوتْش", "ma tfoutch"],
      ["مَا تْفُوتِيش", "ma tfoutich"],
      ["مَا يْفُوتْش", "ma yfoutch"],
      ["مَا تْفُوتْش", "ma tfoutch"],
      ["مَا نْفُوتُوش", "ma nfoutouch"],
      ["مَا تْفُوتُوش", "ma tfoutouch"],
      ["مَا يْفُوتُوش", "ma yfoutouch"],
    ],
    negatedPast: [
      ["مَا فُتّْش", "ma fouttch"],
      ["مَا فُتّْش", "ma fouttch"],
      ["مَا فُتِّيش", "ma fouttich"],
      ["مَا فَاتْش", "ma fatch"],
      ["مَا فَاتَتْش", "ma fatetch"],
      ["مَا فُتْنَاش", "ma foutnach"],
      ["مَا فُتُّوش", "ma fouttouch"],
      ["مَا فَاتُوش", "ma fatouch"],
    ],
    imperative: [
      ["فُوت", "fout"],
      ["فُوتِي", "fouti"],
      ["فُوتُو", "foutou"],
    ],
    participle: [
      ["فَايَت", "fayet"],
      ["فَايَت", "fayet"],
      ["فَايْتَة", "fayta"],
      ["فَايَت", "fayet"],
      ["فَايْتَة", "fayta"],
      ["فَايْتِين", "faytin"],
      ["فَايْتِين", "faytin"],
      ["فَايْتِين", "faytin"],
    ],
  },
  {
    id: "algerian-v23",
    unitId: "algerian-u16",
    lexemeId: "alg-x085",
    lemmaAr: "نْسَى",
    root: "ن-س-ي",
    meaningEn: "to forget",
    meaningDe: "",
    verbClass: "defective",
    frequencyRank: 23,
    notes:
      "Defective -a verb just like قْرَا: present ends in -a/-ay/-aw (نَنْسَى / تَنْسَاي / نَنْسَاو), past takes -it (نْسِيت). Super common with object clitics: نْسِيتْهَا (I forgot it).",
    present: [
      ["نَنْسَى", "nensa"],
      ["تَنْسَى", "tensa"],
      ["تَنْسَاي", "tensay"],
      ["يَنْسَى", "yensa"],
      ["تَنْسَى", "tensa"],
      ["نَنْسَاو", "nensaw"],
      ["تَنْسَاو", "tensaw"],
      ["يَنْسَاو", "yensaw"],
    ],
    past: [
      ["نْسِيت", "nsit"],
      ["نْسِيت", "nsit"],
      ["نْسِيتِي", "nsiti"],
      ["نْسَى", "nsa"],
      ["نْسَات", "nsat"],
      ["نْسِينَا", "nsina"],
      ["نْسِيتُو", "nsitou"],
      ["نْسَاو", "nsaw"],
    ],
    negatedPresent: [
      ["مَا نَنْسَاش", "ma nensach"],
      ["مَا تَنْسَاش", "ma tensach"],
      ["مَا تَنْسَايْش", "ma tensaych"],
      ["مَا يَنْسَاش", "ma yensach"],
      ["مَا تَنْسَاش", "ma tensach"],
      ["مَا نَنْسَاوْش", "ma nensawch"],
      ["مَا تَنْسَاوْش", "ma tensawch"],
      ["مَا يَنْسَاوْش", "ma yensawch"],
    ],
    negatedPast: [
      ["مَا نْسِيتْش", "ma nsitch"],
      ["مَا نْسِيتْش", "ma nsitch"],
      ["مَا نْسِيتِيش", "ma nsitich"],
      ["مَا نْسَاش", "ma nsach"],
      ["مَا نْسَاتْش", "ma nsatch"],
      ["مَا نْسِينَاش", "ma nsinach"],
      ["مَا نْسِيتُوش", "ma nsitouch"],
      ["مَا نْسَاوْش", "ma nsawch"],
    ],
    imperative: [
      ["انْسَى", "ansa"],
      ["انْسَاي", "ansay"],
      ["انْسَاو", "ansaw"],
    ],
    participle: [
      ["نَاسِي", "nasi"],
      ["نَاسِي", "nasi"],
      ["نَاسْيَة", "nasya"],
      ["نَاسِي", "nasi"],
      ["نَاسْيَة", "nasya"],
      ["نَاسْيِين", "nasyin"],
      ["نَاسْيِين", "nasyin"],
      ["نَاسْيِين", "nasyin"],
    ],
  },
  {
    id: "algerian-v24",
    unitId: "algerian-u17",
    lexemeId: "alg-x257",
    lemmaAr: "لْقَى",
    root: "ل-ق-ي",
    meaningEn: "to find",
    meaningDe: "",
    verbClass: "defective",
    frequencyRank: 24,
    notes:
      "Algiers pronounces ق as /9/ (or /g/ in casual speech: l9a / lga). Same defective pattern as نْسَى. Pairs everywhere with مَا...ش: مَا لْقِيتْش بْلَاصَة (I didn't find a spot).",
    present: [
      ["نَلْقَى", "nel9a"],
      ["تَلْقَى", "tel9a"],
      ["تَلْقَاي", "tel9ay"],
      ["يَلْقَى", "yel9a"],
      ["تَلْقَى", "tel9a"],
      ["نَلْقَاو", "nel9aw"],
      ["تَلْقَاو", "tel9aw"],
      ["يَلْقَاو", "yel9aw"],
    ],
    past: [
      ["لْقِيت", "l9it"],
      ["لْقِيت", "l9it"],
      ["لْقِيتِي", "l9iti"],
      ["لْقَى", "l9a"],
      ["لْقَات", "l9at"],
      ["لْقِينَا", "l9ina"],
      ["لْقِيتُو", "l9itou"],
      ["لْقَاو", "l9aw"],
    ],
    negatedPresent: [
      ["مَا نَلْقَاش", "ma nel9ach"],
      ["مَا تَلْقَاش", "ma tel9ach"],
      ["مَا تَلْقَايْش", "ma tel9aych"],
      ["مَا يَلْقَاش", "ma yel9ach"],
      ["مَا تَلْقَاش", "ma tel9ach"],
      ["مَا نَلْقَاوْش", "ma nel9awch"],
      ["مَا تَلْقَاوْش", "ma tel9awch"],
      ["مَا يَلْقَاوْش", "ma yel9awch"],
    ],
    negatedPast: [
      ["مَا لْقِيتْش", "ma l9itch"],
      ["مَا لْقِيتْش", "ma l9itch"],
      ["مَا لْقِيتِيش", "ma l9itich"],
      ["مَا لْقَاش", "ma l9ach"],
      ["مَا لْقَاتْش", "ma l9atch"],
      ["مَا لْقِينَاش", "ma l9inach"],
      ["مَا لْقِيتُوش", "ma l9itouch"],
      ["مَا لْقَاوْش", "ma l9awch"],
    ],
    imperative: [
      ["الْقَى", "al9a"],
      ["الْقَاي", "al9ay"],
      ["الْقَاو", "al9aw"],
    ],
    participle: [
      ["لَاقِي", "la9i"],
      ["لَاقِي", "la9i"],
      ["لَاقْيَة", "la9ya"],
      ["لَاقِي", "la9i"],
      ["لَاقْيَة", "la9ya"],
      ["لَاقْيِين", "la9yin"],
      ["لَاقْيِين", "la9yin"],
      ["لَاقْيِين", "la9yin"],
    ],
  },
  {
    id: "algerian-v25",
    unitId: "algerian-u17",
    lexemeId: "alg-l644",
    lemmaAr: "بْعَت",
    root: "ب-ع-ث",
    meaningEn: "to send",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 25,
    notes:
      "Algiers fronts Classical ث to crisp /t/: بْعَت (b3at). Some people spell it بعث online while still saying b3at. Core indirect-clitic verb: بْعَتْلِي / بْعَتْهَالُه (send me / send it to him).",
    present: [
      ["نَبْعَت", "neb3at"],
      ["تَبْعَت", "teb3at"],
      ["تَبَعْتِي", "teb3ti"],
      ["يَبْعَت", "yeb3at"],
      ["تَبْعَت", "teb3at"],
      ["نَبَعْتُو", "neb3tou"],
      ["تَبَعْتُو", "teb3tou"],
      ["يَبَعْتُو", "yeb3tou"],
    ],
    past: [
      ["بْعَتّ", "b3att"],
      ["بْعَتّ", "b3att"],
      ["بْعَتِّي", "b3atti"],
      ["بْعَت", "b3at"],
      ["بَعْتَت", "ba3tet"],
      ["بْعَتْنَا", "b3atna"],
      ["بْعَتُّو", "b3attou"],
      ["بَعْتُو", "ba3tou"],
    ],
    negatedPresent: [
      ["مَا نَبْعَتْش", "ma neb3atch"],
      ["مَا تَبْعَتْش", "ma teb3atch"],
      ["مَا تَبَعْتِيش", "ma teb3tich"],
      ["مَا يَبْعَتْش", "ma yeb3atch"],
      ["مَا تَبْعَتْش", "ma teb3atch"],
      ["مَا نَبَعْتُوش", "ma neb3touch"],
      ["مَا تَبَعْتُوش", "ma teb3touch"],
      ["مَا يَبَعْتُوش", "ma yeb3touch"],
    ],
    negatedPast: [
      ["مَا بْعَتّْش", "ma b3attch"],
      ["مَا بْعَتّْش", "ma b3attch"],
      ["مَا بْعَتِّيش", "ma b3attich"],
      ["مَا بْعَتْش", "ma b3atch"],
      ["مَا بَعْتَتْش", "ma ba3tetch"],
      ["مَا بْعَتْنَاش", "ma b3atnach"],
      ["مَا بْعَتُّوش", "ma b3attouch"],
      ["مَا بَعْتُوش", "ma ba3touch"],
    ],
    imperative: [
      ["ابْعَت", "ab3at"],
      ["ابَعْتِي", "ab3ti"],
      ["ابَعْتُو", "ab3tou"],
    ],
    participle: [
      ["بَاعَت", "ba3et"],
      ["بَاعَت", "ba3et"],
      ["بَاعْتَة", "ba3ta"],
      ["بَاعَت", "ba3et"],
      ["بَاعْتَة", "ba3ta"],
      ["بَاعْتِين", "ba3tin"],
      ["بَاعْتِين", "ba3tin"],
      ["بَاعْتِين", "ba3tin"],
    ],
  },
  {
    id: "algerian-v26",
    unitId: "algerian-u17",
    lexemeId: "alg-l594",
    lemmaAr: "عَاوَن",
    root: "ع-و-ن",
    meaningEn: "to help",
    meaningDe: "",
    verbClass: "form_iii",
    frequencyRank: 26,
    notes:
      "Form III everyday rescue verb (different from Levantine سَاعَد). Direct object attaches right on: عَاوْنِّي / عَاوْنُونَا (help me / help us [pl.]!).",
    present: [
      ["نْعَاوَن", "n3awen"],
      ["تْعَاوَن", "t3awen"],
      ["تْعَاوْنِي", "t3awni"],
      ["يْعَاوَن", "y3awen"],
      ["تْعَاوَن", "t3awen"],
      ["نْعَاوْنُو", "n3awnou"],
      ["تْعَاوْنُو", "t3awnou"],
      ["يْعَاوْنُو", "y3awnou"],
    ],
    past: [
      ["عَاوَنْت", "3awent"],
      ["عَاوَنْت", "3awent"],
      ["عَاوَنْتِي", "3awenti"],
      ["عَاوَن", "3awen"],
      ["عَاوْنَت", "3awnet"],
      ["عَاوَنَّا", "3awenna"],
      ["عَاوَنْتُو", "3awentou"],
      ["عَاوْنُو", "3awnou"],
    ],
    negatedPresent: [
      ["مَا نْعَاوَنْش", "ma n3awench"],
      ["مَا تْعَاوَنْش", "ma t3awench"],
      ["مَا تْعَاوْنِيش", "ma t3awnich"],
      ["مَا يْعَاوَنْش", "ma y3awench"],
      ["مَا تْعَاوَنْش", "ma t3awench"],
      ["مَا نْعَاوْنُوش", "ma n3awnouch"],
      ["مَا تْعَاوْنُوش", "ma t3awnouch"],
      ["مَا يْعَاوْنُوش", "ma y3awnouch"],
    ],
    negatedPast: [
      ["مَا عَاوَنْتْش", "ma 3awentch"],
      ["مَا عَاوَنْتْش", "ma 3awentch"],
      ["مَا عَاوَنْتِيش", "ma 3awentich"],
      ["مَا عَاوَنْش", "ma 3awench"],
      ["مَا عَاوْنَتْش", "ma 3awnetch"],
      ["مَا عَاوَنَّاش", "ma 3awennach"],
      ["مَا عَاوَنْتُوش", "ma 3awentouch"],
      ["مَا عَاوْنُوش", "ma 3awnouch"],
    ],
    imperative: [
      ["عَاوَن", "3awen"],
      ["عَاوْنِي", "3awni"],
      ["عَاوْنُو", "3awnou"],
    ],
    participle: [
      ["مْعَاوَن", "m3awen"],
      ["مْعَاوَن", "m3awen"],
      ["مْعَاوْنَة", "m3awna"],
      ["مْعَاوَن", "m3awen"],
      ["مْعَاوْنَة", "m3awna"],
      ["مْعَاوْنِين", "m3awnin"],
      ["مْعَاوْنِين", "m3awnin"],
      ["مْعَاوْنِين", "m3awnin"],
    ],
  },
  {
    id: "algerian-v27",
    unitId: "algerian-u18",
    lexemeId: "alg-l397",
    lemmaAr: "بَدَّل",
    root: "ب-د-ل",
    meaningEn: "to change / swap",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 27,
    notes:
      "Form II with shadda on دّ. Essential for rescheduling (نْبَدْلُو الرُّونْدِيفُو) and idioms like بَدَّلْت رَايِي ('I changed my mind').",
    present: [
      ["نْبَدَّل", "nbeddel"],
      ["تْبَدَّل", "tbeddel"],
      ["تْبَدْلِي", "tbedli"],
      ["يْبَدَّل", "ybeddel"],
      ["تْبَدَّل", "tbeddel"],
      ["نْبَدْلُو", "nbedlou"],
      ["تْبَدْلُو", "tbedlou"],
      ["يْبَدْلُو", "ybedlou"],
    ],
    past: [
      ["بَدَّلْت", "beddelt"],
      ["بَدَّلْت", "beddelt"],
      ["بَدَّلْتِي", "beddelti"],
      ["بَدَّل", "beddel"],
      ["بَدْلَت", "bedlet"],
      ["بَدَّلْنَا", "beddelna"],
      ["بَدَّلْتُو", "beddeltou"],
      ["بَدْلُو", "bedlou"],
    ],
    negatedPresent: [
      ["مَا نْبَدَّلْش", "ma nbeddelch"],
      ["مَا تْبَدَّلْش", "ma tbeddelch"],
      ["مَا تْبَدْلِيش", "ma tbedlich"],
      ["مَا يْبَدَّلْش", "ma ybeddelch"],
      ["مَا تْبَدَّلْش", "ma tbeddelch"],
      ["مَا نْبَدْلُوش", "ma nbedlouch"],
      ["مَا تْبَدْلُوش", "ma tbedlouch"],
      ["مَا يْبَدْلُوش", "ma ybedlouch"],
    ],
    negatedPast: [
      ["مَا بَدَّلْتْش", "ma beddeltch"],
      ["مَا بَدَّلْتْش", "ma beddeltch"],
      ["مَا بَدَّلْتِيش", "ma beddeltich"],
      ["مَا بَدَّلْش", "ma beddelch"],
      ["مَا بَدْلَتْش", "ma bedletch"],
      ["مَا بَدَّلْنَاش", "ma beddelnach"],
      ["مَا بَدَّلْتُوش", "ma beddeltouch"],
      ["مَا بَدْلُوش", "ma bedlouch"],
    ],
    imperative: [
      ["بَدَّل", "beddel"],
      ["بَدْلِي", "bedli"],
      ["بَدْلُو", "bedlou"],
    ],
    participle: [
      ["مْبَدَّل", "mbeddel"],
      ["مْبَدَّل", "mbeddel"],
      ["مْبَدْلَة", "mbedla"],
      ["مْبَدَّل", "mbeddel"],
      ["مْبَدْلَة", "mbedla"],
      ["مْبَدْلِين", "mbedlin"],
      ["مْبَدْلِين", "mbedlin"],
      ["مْبَدْلِين", "mbedlin"],
    ],
  },
  {
    id: "algerian-v28",
    unitId: "algerian-u18",
    lexemeId: "alg-l360",
    lemmaAr: "فَكَّر",
    root: "ف-ك-ر",
    meaningEn: "to remind",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 28,
    notes:
      "Form II فَكَّر means 'remind someone' (فَكَّرْنِي غُدْوَا = remind me tomorrow!). Add reflexive تـ to get 'remember': تْفَكَّرْت / نَتْفَكَّر.",
    present: [
      ["نْفَكَّر", "nfekker"],
      ["تْفَكَّر", "tfekker"],
      ["تْفَكْرِي", "tfekri"],
      ["يْفَكَّر", "yfekker"],
      ["تْفَكَّر", "tfekker"],
      ["نْفَكْرُو", "nfekrou"],
      ["تْفَكْرُو", "tfekrou"],
      ["يْفَكْرُو", "yfekrou"],
    ],
    past: [
      ["فَكَّرْت", "fekkert"],
      ["فَكَّرْت", "fekkert"],
      ["فَكَّرْتِي", "fekkerti"],
      ["فَكَّر", "fekker"],
      ["فَكْرَت", "fekret"],
      ["فَكَّرْنَا", "fekkerna"],
      ["فَكَّرْتُو", "fekkertou"],
      ["فَكْرُو", "fekrou"],
    ],
    negatedPresent: [
      ["مَا نْفَكَّرْش", "ma nfekkerch"],
      ["مَا تْفَكَّرْش", "ma tfekkerch"],
      ["مَا تْفَكْرِيش", "ma tfekrich"],
      ["مَا يْفَكَّرْش", "ma yfekkerch"],
      ["مَا تْفَكَّرْش", "ma tfekkerch"],
      ["مَا نْفَكْرُوش", "ma nfekrouch"],
      ["مَا تْفَكْرُوش", "ma tfekrouch"],
      ["مَا يْفَكْرُوش", "ma yfekrouch"],
    ],
    negatedPast: [
      ["مَا فَكَّرْتْش", "ma fekkertch"],
      ["مَا فَكَّرْتْش", "ma fekkertch"],
      ["مَا فَكَّرْتِيش", "ma fekkertich"],
      ["مَا فَكَّرْش", "ma fekkerch"],
      ["مَا فَكْرَتْش", "ma fekretch"],
      ["مَا فَكَّرْنَاش", "ma fekkernach"],
      ["مَا فَكَّرْتُوش", "ma fekkertouch"],
      ["مَا فَكْرُوش", "ma fekrouch"],
    ],
    imperative: [
      ["فَكَّر", "fekker"],
      ["فَكْرِي", "fekri"],
      ["فَكْرُو", "fekrou"],
    ],
    participle: [
      ["مْفَكَّر", "mfekker"],
      ["مْفَكَّر", "mfekker"],
      ["مْفَكْرَة", "mfekra"],
      ["مْفَكَّر", "mfekker"],
      ["مْفَكْرَة", "mfekra"],
      ["مْفَكْرِين", "mfekrin"],
      ["مْفَكْرِين", "mfekrin"],
      ["مْفَكْرِين", "mfekrin"],
    ],
  },
  {
    id: "algerian-v29",
    unitId: "algerian-u19",
    lexemeId: "alg-x083",
    lemmaAr: "خَمَّم",
    root: "خ-م-م",
    meaningEn: "to think over / ponder",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 29,
    notes:
      "Pure Maghrebi signature verb (where eastern Arabic uses فَكَّر). Watch the double م collapse in vowel-final forms: نْخَمُّو (nkhammou), خَمَّت (khammet), مَا تْخَمَّمْش ('don't overthink/worry').",
    present: [
      ["نْخَمَّم", "nkhammem"],
      ["تْخَمَّم", "tkhammem"],
      ["تْخَمِّي", "tkhammi"],
      ["يْخَمَّم", "ykhammem"],
      ["تْخَمَّم", "tkhammem"],
      ["نْخَمُّو", "nkhammou"],
      ["تْخَمُّو", "tkhammou"],
      ["يْخَمُّو", "ykhammou"],
    ],
    past: [
      ["خَمَّمْت", "khammemt"],
      ["خَمَّمْت", "khammemt"],
      ["خَمَّمْتِي", "khammemti"],
      ["خَمَّم", "khammem"],
      ["خَمَّت", "khammet"],
      ["خَمَّمْنَا", "khammemna"],
      ["خَمَّمْتُو", "khammemtou"],
      ["خَمُّو", "khammou"],
    ],
    negatedPresent: [
      ["مَا نْخَمَّمْش", "ma nkhammemch"],
      ["مَا تْخَمَّمْش", "ma tkhammemch"],
      ["مَا تْخَمِّيش", "ma tkhammich"],
      ["مَا يْخَمَّمْش", "ma ykhammemch"],
      ["مَا تْخَمَّمْش", "ma tkhammemch"],
      ["مَا نْخَمُّوش", "ma nkhammouch"],
      ["مَا تْخَمُّوش", "ma tkhammouch"],
      ["مَا يْخَمُّوش", "ma ykhammouch"],
    ],
    negatedPast: [
      ["مَا خَمَّمْتْش", "ma khammemtch"],
      ["مَا خَمَّمْتْش", "ma khammemtch"],
      ["مَا خَمَّمْتِيش", "ma khammemtich"],
      ["مَا خَمَّمْش", "ma khammemch"],
      ["مَا خَمَّتْش", "ma khammetch"],
      ["مَا خَمَّمْنَاش", "ma khammemnach"],
      ["مَا خَمَّمْتُوش", "ma khammemtouch"],
      ["مَا خَمُّوش", "ma khammouch"],
    ],
    imperative: [
      ["خَمَّم", "khammem"],
      ["خَمِّي", "khammi"],
      ["خَمُّو", "khammou"],
    ],
    participle: [
      ["مْخَمَّم", "mkhammem"],
      ["مْخَمَّم", "mkhammem"],
      ["مْخَمَّة", "mkhamma"],
      ["مْخَمَّم", "mkhammem"],
      ["مْخَمَّة", "mkhamma"],
      ["مْخَمِّين", "mkhammin"],
      ["مْخَمِّين", "mkhammin"],
      ["مْخَمِّين", "mkhammin"],
    ],
  },
  {
    id: "algerian-v30",
    unitId: "algerian-u19",
    lexemeId: "alg-l796",
    lemmaAr: "طْلَب",
    root: "ط-ل-ب",
    meaningEn: "to ask for / order / request",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 30,
    notes:
      "Regular triliteral with emphatic ط (T). Use with مِن for who you ask: طْلَبْت مِنُّو (I asked him for it).",
    present: [
      ["نَطْلَب", "naTleb"],
      ["تَطْلَب", "taTleb"],
      ["تَطَلْبِي", "taTelbi"],
      ["يَطْلَب", "yaTleb"],
      ["تَطْلَب", "taTleb"],
      ["نَطَلْبُو", "naTelbou"],
      ["تَطَلْبُو", "taTelbou"],
      ["يَطَلْبُو", "yaTelbou"],
    ],
    past: [
      ["طْلَبْت", "Tlebt"],
      ["طْلَبْت", "Tlebt"],
      ["طْلَبْتِي", "Tlebti"],
      ["طْلَب", "Tleb"],
      ["طَلْبَت", "Talbet"],
      ["طْلَبْنَا", "Tlebna"],
      ["طْلَبْتُو", "Tlebtou"],
      ["طَلْبُو", "Talbou"],
    ],
    negatedPresent: [
      ["مَا نَطْلَبْش", "ma naTlebch"],
      ["مَا تَطْلَبْش", "ma taTlebch"],
      ["مَا تَطَلْبِيش", "ma taTelbich"],
      ["مَا يَطْلَبْش", "ma yaTlebch"],
      ["مَا تَطْلَبْش", "ma taTlebch"],
      ["مَا نَطَلْبُوش", "ma naTelbouch"],
      ["مَا تَطَلْبُوش", "ma taTelbouch"],
      ["مَا يَطَلْبُوش", "ma yaTelbouch"],
    ],
    negatedPast: [
      ["مَا طْلَبْتْش", "ma Tlebtch"],
      ["مَا طْلَبْتْش", "ma Tlebtch"],
      ["مَا طْلَبْتِيش", "ma Tlebtich"],
      ["مَا طْلَبْش", "ma Tlebch"],
      ["مَا طَلْبَتْش", "ma Talbetch"],
      ["مَا طْلَبْنَاش", "ma Tlebnach"],
      ["مَا طْلَبْتُوش", "ma Tlebtouch"],
      ["مَا طَلْبُوش", "ma Talbouch"],
    ],
    imperative: [
      ["اطْلَب", "aTleb"],
      ["اطَلْبِي", "aTelbi"],
      ["اطَلْبُو", "aTelbou"],
    ],
    participle: [
      ["طَالَب", "Taleb"],
      ["طَالَب", "Taleb"],
      ["طَالْبَة", "Talba"],
      ["طَالَب", "Taleb"],
      ["طَالْبَة", "Talba"],
      ["طَالْبِين", "Talbin"],
      ["طَالْبِين", "Talbin"],
      ["طَالْبِين", "Talbin"],
    ],
  },
  {
    id: "algerian-v31",
    unitId: "algerian-u20",
    lexemeId: "alg-l700",
    lemmaAr: "شَارْجَا",
    root: "— (fr: charger)",
    meaningEn: "to charge (phone) / top up credit",
    meaningDe: "",
    verbClass: "french_loan",
    frequencyRank: 31,
    notes:
      "Algiers French -er loan verb pattern: conjugate just like a defective -i/-a verb (نْشَارْجِي, شَارْجِيت, شَارْجَا, مْشَارْجِي). Used daily for both phone batteries and prepaid credit (كْرِيدِي).",
    present: [
      ["نْشَارْجِي", "ncharji"],
      ["تْشَارْجِي", "tcharji"],
      ["تْشَارْجِي", "tcharji"],
      ["يْشَارْجِي", "ycharji"],
      ["تْشَارْجِي", "tcharji"],
      ["نْشَارْجِيو", "ncharjiw"],
      ["تْشَارْجِيو", "tcharjiw"],
      ["يْشَارْجِيو", "ycharjiw"],
    ],
    past: [
      ["شَارْجِيت", "charjit"],
      ["شَارْجِيت", "charjit"],
      ["شَارْجِيتِي", "charjiti"],
      ["شَارْجَا", "charja"],
      ["شَارْجَات", "charjat"],
      ["شَارْجِينَا", "charjina"],
      ["شَارْجِيتُو", "charjitou"],
      ["شَارْجَاو", "charjaw"],
    ],
    negatedPresent: [
      ["مَا نْشَارْجِيش", "ma ncharjich"],
      ["مَا تْشَارْجِيش", "ma tcharjich"],
      ["مَا تْشَارْجِيش", "ma tcharjich"],
      ["مَا يْشَارْجِيش", "ma ycharjich"],
      ["مَا تْشَارْجِيش", "ma tcharjich"],
      ["مَا نْشَارْجِيوش", "ma ncharjiwch"],
      ["مَا تْشَارْجِيوش", "ma tcharjiwch"],
      ["مَا يْشَارْجِيوش", "ma ycharjiwch"],
    ],
    negatedPast: [
      ["مَا شَارْجِيتْش", "ma charjitch"],
      ["مَا شَارْجِيتْش", "ma charjitch"],
      ["مَا شَارْجِيتِيش", "ma charjitich"],
      ["مَا شَارْجَاش", "ma charjach"],
      ["مَا شَارْجَاتْش", "ma charjatch"],
      ["مَا شَارْجِينَاش", "ma charjinach"],
      ["مَا شَارْجِيتُوش", "ma charjitouch"],
      ["مَا شَارْجَاوْش", "ma charjawch"],
    ],
    imperative: [
      ["شَارْجِي", "charji"],
      ["شَارْجِي", "charji"],
      ["شَارْجِيو", "charjiw"],
    ],
    participle: [
      ["مْشَارْجِي", "mcharji"],
      ["مْشَارْجِي", "mcharji"],
      ["مْشَارْجْيَة", "mcharjya"],
      ["مْشَارْجِي", "mcharji"],
      ["مْشَارْجْيَة", "mcharjya"],
      ["مْشَارْجْيِين", "mcharjyin"],
      ["مْشَارْجْيِين", "mcharjyin"],
      ["مْشَارْجْيِين", "mcharjyin"],
    ],
  },
  {
    id: "algerian-v32",
    unitId: "algerian-u20",
    lexemeId: "alg-l797",
    lemmaAr: "رِيفِيزَا",
    root: "— (fr: réviser)",
    meaningEn: "to revise / study for an exam",
    meaningDe: "",
    verbClass: "french_loan",
    frequencyRank: 32,
    notes:
      "Second Algiers French -er loan template (Arabic ف represents French /v/, just like فِيزَا). Identical conjugation to شَارْجَا: نْرِيفِيزِي / رِيفِيزِيت / مْرِيفِيزِي. Heard on every uni campus in Algiers!",
    present: [
      ["نْرِيفِيزِي", "nrivizi"],
      ["تْرِيفِيزِي", "trivizi"],
      ["تْرِيفِيزِي", "trivizi"],
      ["يْرِيفِيزِي", "yrivizi"],
      ["تْرِيفِيزِي", "trivizi"],
      ["نْرِيفِيزِيو", "nriviziw"],
      ["تْرِيفِيزِيو", "triviziw"],
      ["يْرِيفِيزِيو", "yriviziw"],
    ],
    past: [
      ["رِيفِيزِيت", "rivizit"],
      ["رِيفِيزِيت", "rivizit"],
      ["رِيفِيزِيتِي", "riviziti"],
      ["رِيفِيزَا", "riviza"],
      ["رِيفِيزَات", "rivizat"],
      ["رِيفِيزِينَا", "rivizina"],
      ["رِيفِيزِيتُو", "rivizitou"],
      ["رِيفِيزَاو", "rivizaw"],
    ],
    negatedPresent: [
      ["مَا نْرِيفِيزِيش", "ma nrivizich"],
      ["مَا تْرِيفِيزِيش", "ma trivizich"],
      ["مَا تْرِيفِيزِيش", "ma trivizich"],
      ["مَا يْرِيفِيزِيش", "ma yrivizich"],
      ["مَا تْرِيفِيزِيش", "ma trivizich"],
      ["مَا نْرِيفِيزِيوش", "ma nriviziwch"],
      ["مَا تْرِيفِيزِيوش", "ma triviziwch"],
      ["مَا يْرِيفِيزِيوش", "ma yriviziwch"],
    ],
    negatedPast: [
      ["مَا رِيفِيزِيتْش", "ma rivizitch"],
      ["مَا رِيفِيزِيتْش", "ma rivizitch"],
      ["مَا رِيفِيزِيتِيش", "ma rivizitich"],
      ["مَا رِيفِيزَاش", "ma rivizach"],
      ["مَا رِيفِيزَاتْش", "ma rivizatch"],
      ["مَا رِيفِيزِينَاش", "ma rivizinach"],
      ["مَا رِيفِيزِيتُوش", "ma rivizitouch"],
      ["مَا رِيفِيزَاوْش", "ma rivizawch"],
    ],
    imperative: [
      ["رِيفِيزِي", "rivizi"],
      ["رِيفِيزِي", "rivizi"],
      ["رِيفِيزِيو", "riviziw"],
    ],
    participle: [
      ["مْرِيفِيزِي", "mrivizi"],
      ["مْرِيفِيزِي", "mrivizi"],
      ["مْرِيفِيزْيَة", "mrivizya"],
      ["مْرِيفِيزِي", "mrivizi"],
      ["مْرِيفِيزْيَة", "mrivizya"],
      ["مْرِيفِيزْيِين", "mrivizyin"],
      ["مْرِيفِيزْيِين", "mrivizyin"],
      ["مْرِيفِيزْيِين", "mrivizyin"],
    ],
  },
  {
    id: "algerian-v33",
    unitId: "algerian-u21",
    lexemeId: "alg-l602",
    lemmaAr: "سْكَن",
    root: "س-ك-ن",
    meaningEn: "to live / reside",
    meaningDe: "",
    verbClass: "regular",
    frequencyRank: 33,
    notes:
      "Notice the rounded damma in present (نَسْكُن, neskoun/naskoun) vs fatha in past (سْكَنْت, skent). Participle سَاكَن is super natural for 'I live in...': رَانِي سَاكَن فِي بَاب الْوَاد.",
    present: [
      ["نَسْكُن", "neskoun"],
      ["تَسْكُن", "teskoun"],
      ["تَسَكْنِي", "tesekni"],
      ["يَسْكُن", "yeskoun"],
      ["تَسْكُن", "teskoun"],
      ["نَسَكْنُو", "neseknou"],
      ["تَسَكْنُو", "teseknou"],
      ["يَسَكْنُو", "yeseknou"],
    ],
    past: [
      ["سْكَنْت", "skent"],
      ["سْكَنْت", "skent"],
      ["سْكَنْتِي", "skenti"],
      ["سْكَن", "sken"],
      ["سَكْنَت", "seknet"],
      ["سْكَنَّا", "skenna"],
      ["سْكَنْتُو", "skentou"],
      ["سَكْنُو", "seknou"],
    ],
    negatedPresent: [
      ["مَا نَسْكُنْش", "ma neskounch"],
      ["مَا تَسْكُنْش", "ma teskounch"],
      ["مَا تَسَكْنِيش", "ma teseknich"],
      ["مَا يَسْكُنْش", "ma yeskounch"],
      ["مَا تَسْكُنْش", "ma teskounch"],
      ["مَا نَسَكْنُوش", "ma neseknouch"],
      ["مَا تَسَكْنُوش", "ma teseknouch"],
      ["مَا يَسَكْنُوش", "ma yeseknouch"],
    ],
    negatedPast: [
      ["مَا سْكَنْتْش", "ma skentch"],
      ["مَا سْكَنْتْش", "ma skentch"],
      ["مَا سْكَنْتِيش", "ma skentich"],
      ["مَا سْكَنْش", "ma skench"],
      ["مَا سَكْنَتْش", "ma seknetch"],
      ["مَا سْكَنَّاش", "ma skennach"],
      ["مَا سْكَنْتُوش", "ma skentouch"],
      ["مَا سَكْنُوش", "ma seknouch"],
    ],
    imperative: [
      ["اسْكُن", "eskoun"],
      ["اسَكْنِي", "esekni"],
      ["اسَكْنُو", "eseknou"],
    ],
    participle: [
      ["سَاكَن", "saken"],
      ["سَاكَن", "saken"],
      ["سَاكْنَة", "sakna"],
      ["سَاكَن", "saken"],
      ["سَاكْنَة", "sakna"],
      ["سَاكْنِين", "saknin"],
      ["سَاكْنِين", "saknin"],
      ["سَاكْنِين", "saknin"],
    ],
  },
  {
    id: "algerian-v34",
    unitId: "algerian-u21",
    lexemeId: "alg-l798",
    lemmaAr: "حَلّ",
    root: "ح-ل-ل",
    meaningEn: "to open / turn on / solve",
    meaningDe: "",
    verbClass: "geminate",
    frequencyRank: 34,
    notes:
      "Geminate twin to حَبّ! Algiers prefers حَلّ over فْتَح for doors, taps, shops, and problems (حَلّ الْبَاب, حَلّ الْمُشْكِل). Passive participle مَحْلُول = 'open' (e.g. a shop).",
    present: [
      ["نْحَلّ", "n7all"],
      ["تْحَلّ", "t7all"],
      ["تْحَلِّي", "t7alli"],
      ["يْحَلّ", "y7all"],
      ["تْحَلّ", "t7all"],
      ["نْحَلُّو", "n7allou"],
      ["تْحَلُّو", "t7allou"],
      ["يْحَلُّو", "y7allou"],
    ],
    past: [
      ["حَلِّيت", "7allit"],
      ["حَلِّيت", "7allit"],
      ["حَلِّيتِي", "7alliti"],
      ["حَلّ", "7all"],
      ["حَلَّت", "7allet"],
      ["حَلِّينَا", "7allina"],
      ["حَلِّيتُو", "7allitou"],
      ["حَلُّو", "7allou"],
    ],
    negatedPresent: [
      ["مَا نْحَلّْش", "ma n7allch"],
      ["مَا تْحَلّْش", "ma t7allch"],
      ["مَا تْحَلِّيش", "ma t7allich"],
      ["مَا يْحَلّْش", "ma y7allch"],
      ["مَا تْحَلّْش", "ma t7allch"],
      ["مَا نْحَلُّوش", "ma n7allouch"],
      ["مَا تْحَلُّوش", "ma t7allouch"],
      ["مَا يْحَلُّوش", "ma y7allouch"],
    ],
    negatedPast: [
      ["مَا حَلِّيتْش", "ma 7allitch"],
      ["مَا حَلِّيتْش", "ma 7allitch"],
      ["مَا حَلِّيتِيش", "ma 7allitich"],
      ["مَا حَلّْش", "ma 7allch"],
      ["مَا حَلَّتْش", "ma 7alletch"],
      ["مَا حَلِّينَاش", "ma 7allinach"],
      ["مَا حَلِّيتُوش", "ma 7allitouch"],
      ["مَا حَلُّوش", "ma 7allouch"],
    ],
    imperative: [
      ["حَلّ", "7all"],
      ["حَلِّي", "7alli"],
      ["حَلُّو", "7allou"],
    ],
    participle: [
      ["حَالّ", "7all"],
      ["حَالّ", "7all"],
      ["حَالَّة", "7alla"],
      ["حَالّ", "7all"],
      ["حَالَّة", "7alla"],
      ["حَالِّين", "7allin"],
      ["حَالِّين", "7allin"],
      ["حَالِّين", "7allin"],
    ],
  },
  {
    id: "algerian-v35",
    unitId: "algerian-u21",
    lexemeId: "alg-x074",
    lemmaAr: "سَكَّر",
    root: "س-ك-ر",
    meaningEn: "to close / lock / shut off",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 35,
    notes:
      "Form II opposite of حَلّ (also heard as غْلَق in Algiers). Use for doors, windows, shops, and shutting off water/gas valves: سَكَّر السَّبَالَة. Participle مْسَكَّر = closed/shut.",
    present: [
      ["نْسَكَّر", "nsekker"],
      ["تْسَكَّر", "tsekker"],
      ["تْسَكْرِي", "tsekri"],
      ["يْسَكَّر", "ysekker"],
      ["تْسَكَّر", "tsekker"],
      ["نْسَكْرُو", "nsekrou"],
      ["تْسَكْرُو", "tsekrou"],
      ["يْسَكْرُو", "ysekrou"],
    ],
    past: [
      ["سَكَّرْت", "sekkert"],
      ["سَكَّرْت", "sekkert"],
      ["سَكَّرْتِي", "sekkerti"],
      ["سَكَّر", "sekker"],
      ["سَكْرَت", "sekret"],
      ["سَكَّرْنَا", "sekkerna"],
      ["سَكَّرْتُو", "sekkertou"],
      ["سَكْرُو", "sekrou"],
    ],
    negatedPresent: [
      ["مَا نْسَكَّرْش", "ma nsekkerch"],
      ["مَا تْسَكَّرْش", "ma tsekkerch"],
      ["مَا تْسَكْرِيش", "ma tsekrich"],
      ["مَا يْسَكَّرْش", "ma ysekkerch"],
      ["مَا تْسَكَّرْش", "ma tsekkerch"],
      ["مَا نْسَكْرُوش", "ma nsekrouch"],
      ["مَا تْسَكْرُوش", "ma tsekrouch"],
      ["مَا يْسَكْرُوش", "ma ysekrouch"],
    ],
    negatedPast: [
      ["مَا سَكَّرْتْش", "ma sekkertch"],
      ["مَا سَكَّرْتْش", "ma sekkertch"],
      ["مَا سَكَّرْتِيش", "ma sekkertich"],
      ["مَا سَكَّرْش", "ma sekkerch"],
      ["مَا سَكْرَتْش", "ma sekretch"],
      ["مَا سَكَّرْنَاش", "ma sekkernach"],
      ["مَا سَكَّرْتُوش", "ma sekkertouch"],
      ["مَا سَكْرُوش", "ma sekrouch"],
    ],
    imperative: [
      ["سَكَّر", "sekker"],
      ["سَكْرِي", "sekri"],
      ["سَكْرُو", "sekrou"],
    ],
    participle: [
      ["مْسَكَّر", "msekker"],
      ["مْسَكَّر", "msekker"],
      ["مْسَكْرَة", "msekra"],
      ["مْسَكَّر", "msekker"],
      ["مْسَكْرَة", "msekra"],
      ["مْسَكْرِين", "msekrin"],
      ["مْسَكْرِين", "msekrin"],
      ["مْسَكْرِين", "msekrin"],
    ],
  },
  {
    id: "algerian-v36",
    unitId: "algerian-u22",
    lexemeId: "alg-l442",
    lemmaAr: "عَيَّط",
    root: "ع-ي-ط",
    meaningEn: "to call (phone) / call out",
    meaningDe: "",
    verbClass: "form_ii",
    frequencyRank: 36,
    notes:
      "Form II with emphatic ط (T). With لـ it means 'phone someone' (عَيَّطْلِي = call me!); with عَلَى it means 'call out / yell at'. Watch the vowel-final reduction: نْعَيْطُو (n3ayTou).",
    present: [
      ["نْعَيَّط", "n3ayyeT"],
      ["تْعَيَّط", "t3ayyeT"],
      ["تْعَيْطِي", "t3ayTi"],
      ["يْعَيَّط", "y3ayyeT"],
      ["تْعَيَّط", "t3ayyeT"],
      ["نْعَيْطُو", "n3ayTou"],
      ["تْعَيْطُو", "t3ayTou"],
      ["يْعَيْطُو", "y3ayTou"],
    ],
    past: [
      ["عَيَّطْت", "3ayyeTt"],
      ["عَيَّطْت", "3ayyeTt"],
      ["عَيَّطْتِي", "3ayyeTti"],
      ["عَيَّط", "3ayyeT"],
      ["عَيْطَت", "3ayTet"],
      ["عَيَّطْنَا", "3ayyeTna"],
      ["عَيَّطْتُو", "3ayyeTtou"],
      ["عَيْطُو", "3ayTou"],
    ],
    negatedPresent: [
      ["مَا نْعَيَّطْش", "ma n3ayyeTch"],
      ["مَا تْعَيَّطْش", "ma t3ayyeTch"],
      ["مَا تْعَيْطِيش", "ma t3ayTich"],
      ["مَا يْعَيَّطْش", "ma y3ayyeTch"],
      ["مَا تْعَيَّطْش", "ma t3ayyeTch"],
      ["مَا نْعَيْطُوش", "ma n3ayTouch"],
      ["مَا تْعَيْطُوش", "ma t3ayTouch"],
      ["مَا يْعَيْطُوش", "ma y3ayTouch"],
    ],
    negatedPast: [
      ["مَا عَيَّطْتْش", "ma 3ayyeTtch"],
      ["مَا عَيَّطْتْش", "ma 3ayyeTtch"],
      ["مَا عَيَّطْتِيش", "ma 3ayyeTtich"],
      ["مَا عَيَّطْش", "ma 3ayyeTch"],
      ["مَا عَيْطَتْش", "ma 3ayTetch"],
      ["مَا عَيَّطْنَاش", "ma 3ayyeTnach"],
      ["مَا عَيَّطْتُوش", "ma 3ayyeTtouch"],
      ["مَا عَيْطُوش", "ma 3ayTouch"],
    ],
    imperative: [
      ["عَيَّط", "3ayyeT"],
      ["عَيْطِي", "3ayTi"],
      ["عَيْطُو", "3ayTou"],
    ],
    participle: [
      ["مْعَيَّط", "m3ayyeT"],
      ["مْعَيَّط", "m3ayyeT"],
      ["مْعَيْطَة", "m3ayTa"],
      ["مْعَيَّط", "m3ayyeT"],
      ["مْعَيْطَة", "m3ayTa"],
      ["مْعَيْطِين", "m3ayTin"],
      ["مْعَيْطِين", "m3ayTin"],
      ["مْعَيْطِين", "m3ayTin"],
    ],
  },
];

export const ALGERIAN_A2_VERBS: VerbInsert[] = RAW_A2_VERBS.map((v) => {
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
    dialectId: "algerian",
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
// 8 Branching A2 Algiers Darja Scenarios (algerian-sc14..algerian-sc21)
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
    nextTurnId,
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
    hint,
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
    hint,
    choices,
  };
}

export const ALGERIAN_A2_SCENARIOS: ScenarioInsert[] = [
  // 14. Unit 16 — Past storytelling + kan (chaotic weekend trip)
  {
    id: "algerian-sc14",
    dialectId: "algerian",
    unitId: "algerian-u16",
    slug: "chaotic-weekend-trip-kan",
    title: "A Chaotic Weekend Trip to Béjaïa",
    setting: "Back at an Algiers café on Sunday morning telling your friend Walid how your weekend went off the rails.",
    difficulty: 2,
    objective: "Chain past-tense events using كَان / كُنَّا / مَا كَانْش, سَافَرْنَا, فَاتَت, and نْسِيت across branching plot twists.",
    roleplayPrompt:
      "You are Walid in Algiers reacting expressively to a friend's chaotic weekend trip to Béjaïa using natural Darja past tense and kan.",
    vocabFocus: ["سَافَرْنَا", "كُنَّا", "كَانَت", "مَا كَانْش", "فَاتَت", "نْسِيت"],
    sortOrder: 14,
    turns: [
      npc(
        "t1",
        "Walid",
        "صَبَاح الْخِير خُويَا! سَافَرْتُو لْبْجَايَة الْوِيكَاند وَلَّا مَا رُحْتُوش؟",
        "sba7 lkhir khouya! safertou l bjaya lweekend wella ma rou7touch?",
        "Morning bro! Did you guys travel to Béjaïa for the weekend or didn't you go?"
      ),
      user(
        "t2",
        "سَافَرْنَا، بَصَّح الطُّومُوبِيل تَاعْنَا طَاحَت أُون بَان فِي الطْرِيق!",
        "saferna, bassa7 TToumoubil ta3na Ta7et on pan f TTri9!",
        "We traveled, but our car broke down on the road!",
        [
          c("c1", "سَافَرْنَا، بَصَّح الطُّومُوبِيل تَاعْنَا طَاحَت أُون بَان فِي الطْرِيق!", "saferna, bassa7 TToumoubil ta3na Ta7et on pan f TTri9!", "We traveled, but our car broke down on the road!", true, "Native Algiers storytelling! سَافَرْنَا + طَاحَت أُون بَان nails the vibe.", "t3a"),
          c("c2", "إِيه سَافَرْنَا الصَّبَاح بْكَرِي، بَصَّح رَاطِينَا الْبُوس الأَوَّل فِي لَاقَار!", "ih saferna SSba7 bekri, bassa7 raTina lbous l'awwel f lagar!", "Yeah we traveled early morning, but we missed the first bus at the station!", false, "Also great Algiers Darja (رَاطِينَا from French rater)! Let's play the bus branch.", "t3b"),
          c("c3", "سَافَرْنَا، بَصَّح نْسِيت لَاكَارْت تَاعِي وَالْبُورْتَفُوي فِي الدَّار!", "saferna, bassa7 nsit lakart ta3i w lpourtfouy f ddar!", "We went, but I forgot my ID card and wallet at home!", false, "Valid chaos branch too — watch how نْسِيت triggers a whole new twist!", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Walid",
        "يَا لَطِيف! وَكِيفَاش دَرْتُو؟ كَان كَايْن رِيزُو بَاش تْعَيْطُو؟",
        "ya laTif! w kifach dertou? kan kayen rizou bach t3ayTou?",
        "Oh man! And how did you manage? Was there signal to call?"
      ),
      user(
        "t4a",
        "مَا كَانْش كَايْن رِيزُو، بَصَّح وَاحَد عَاوَنَّا بَالطُّومُوبِيل تَاعُو.",
        "ma kanch kayen rizou, bassa7 wa7ed 3awenna b TToumoubil ta3ou.",
        "There wasn't any signal, but someone helped us with his car.",
        [
          c("c1", "مَا كَانْش كَايْن رِيزُو، بَصَّح وَاحَد عَاوَنَّا بَالطُّومُوبِيل تَاعُو.", "ma kanch kayen rizou, bassa7 wa7ed 3awenna b TToumoubil ta3ou.", "There wasn't any signal, but someone helped us with his car.", true, "Textbook past existential negation: مَا كَانْش كَايْن + عَاوَنَّا!", "t5"),
          c("c2", "مَا كَان رِيزُو قَاع فِي الطْرِيق، مَشِينَا عْلَى رَجْلِينَا حَتَّى لَلْقَار.", "ma kan rizou ga3 f TTri9, mchina 3la rejlina 7etta l lgar.", "There was no signal at all on the road, we walked on foot to the station.", false, "Watch out: always close negated كَان with -ش → مَا كَانْش.", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Walid",
        "مْسَاكِن! وَالْبُوس الزَّاوَج كَان مْلِيح وَلَّا مْعَمَّر؟",
        "msakin! w lbous zzawej kan mli7 wella m3ammer?",
        "Poor guys! And was the second bus decent or packed?"
      ),
      user(
        "t4b",
        "كَان مْعَمَّر بَزَّاف، قْعَدْنَا وَاقْفِين سَاعَة كَامْلَة!",
        "kan m3ammer bezzaf, 93adna wa9fin sa3a kamla!",
        "It was super packed, we stayed standing a whole hour!",
        [
          c("c1", "كَان مْعَمَّر بَزَّاف، قْعَدْنَا وَاقْفِين سَاعَة كَامْلَة!", "kan m3ammer bezzaf, 93adna wa9fin sa3a kamla!", "It was super packed, we stayed standing a whole hour!", true, "Classic Algiers idiom: قْعَدْنَا وَاقْفِين ('we stayed standing') with كَان!", "t5"),
          c("c2", "كُنَّا مْقَلْقِين بَزَّاف، بَصَّح الْحَمْدُ لِلَّه وَصَلْنَا فِي اللَّخَّر.", "kounna m9el9in bezzaf, bassa7 l7amdoullah wSalna f llakhkhar.", "We were super annoyed, but thank God we arrived in the end.", false, "Great use of كُنَّا + plural participle!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Walid",
        "آهْ لَا! وَخُوك كَان عَنْدُو الصَّرْف وَلَّا قْعَدْتُو بْلَا دْرَاهَم؟",
        "ah la! w khouk kan 3andou SSarf wella 93adtou bla drahem?",
        "Oh no! And did your brother have cash or were you stuck without money?"
      ),
      user(
        "t4c",
        "الْحَمْدُ لِلَّه كَان عَنْدُو دْرَاهَم وَخَلَّص كُلّ شِي!",
        "l7amdoullah kan 3andou drahem w khalles koul chi!",
        "Thank God he had money and paid for everything!",
        [
          c("c1", "الْحَمْدُ لِلَّه كَان عَنْدُو دْرَاهَم وَخَلَّص كُلّ شِي!", "l7amdoullah kan 3andou drahem w khalles koul chi!", "Thank God he had money and paid for everything!", true, "Clean past possession كَان عَنْدُو + خَلَّص!", "t5"),
          c("c2", "مَا كَانْش عَنْدْنَا بَزَّاف دْرَاهَم، بَصَّح هُوَّ سَلَّفْلِي شْوِيَّة.", "ma kanch 3andna bezzaf drahem, bassa7 houwa sellefli chwiya.", "We didn't have much money, but he lent me some.", false, "Spot-on مَا كَانْش عَنْدْنَا and سَلَّفْلِي ('he lent me')!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Walid",
        "وَكِي وَصَلْتُو لْبْجَايَة، كِيفَاش كَانَت الْحَالَة تَمَّا؟",
        "w ki wSaltou l bjaya, kifach kanet l7ala temma?",
        "And when you reached Béjaïa, how was the vibe there?"
      ),
      user(
        "t6",
        "الْجَوّ كَان هَايْل وَكْلِينَا الْحُوت قُدَّام الْبْحَر!",
        "ljaww kan hayel w klina l7out 9oudam lb7ar!",
        "The weather was awesome and we ate fish by the sea!",
        [
          c("c1", "الْجَوّ كَان هَايْل وَكْلِينَا الْحُوت قُدَّام الْبْحَر!", "ljaww kan hayel w klina l7out 9oudam lb7ar!", "The weather was awesome and we ate fish by the sea!", true, "Warm contrast with the messy trip — كَان هَايْل + كْلِينَا!", "t7a"),
          c("c2", "الْحَاجَة الْوَحِيدَة: طَاحَت الشْتَا وَقْعَدْنَا فِي قَهْوَة!", "l7aja lwa7ida: Ta7et cchta w 93adna f 9ahwa!", "The one catch: rain poured and we stayed in a café!", false, "Hilarious rainy-day twist! Let's hear Walid react.", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Walid",
        "بْصَحَّتْكُم! بْجَايَة تْشَهِّي الصَّرَاحَة. صَافِي نْسِيتُو لَعْيَا؟",
        "bsa7tkoum! bjaya tchahhi SSara7a. safi nsitou la3ya?",
        "Lucky you! Béjaïa's stunning honestly. So you forgot the exhaustion?"
      ),
      user(
        "t8a",
        "إِيه اللَّه يْسَلَّمَك، نْسِينَا كُلّ شِي — فَاتَت هَايْلَة!",
        "ih llah ysellmek, nsina koul chi — fatet hayla!",
        "Yeah thanks, we forgot everything — it turned out amazing!",
        [
          c("c1", "إِيه اللَّه يْسَلَّمَك، نْسِينَا كُلّ شِي — فَاتَت هَايْلَة!", "ih llah ysellmek, nsina koul chi — fatet hayla!", "Yeah thanks, we forgot everything — it turned out amazing!", true, "Perfect! Reply to بْصَحَّتْكُم + نْسِينَا + فَاتَت هَايْلَة!", "t9"),
          c("c2", "إِيه، غِير رْقَدْنَا دِيرِيكْت كِي رْجَعْنَا لَلدَّار بَصَّح عَجْبَتْنَا بَزَّاف.", "ih, ghir r9adna direkt ki rja3na l ddar bassa7 3ejbetna bezzaf.", "Yeah, we just crashed straight away when we got back home, though we loved it a lot.", false, "Super natural Algiers rhythm too!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Walid",
        "هَاكْدَاك! الْقَهْوَة كِي تْطِيح الشْتَا تَاعْهَا بَنَّة وَحْدُخْرَى.",
        "hakdak! l9ahwa ki tTi7 cchta ta3ha benna wa7doukhra.",
        "Still works! Café in the rain hits differently."
      ),
      user(
        "t8b",
        "عَنْدَك الْحَقّ، ضْحَكْنَا حَتَّى نْسِينَا الْقَلَق!",
        "3andek l7a9, D7akna 7etta nsina l9ala9!",
        "You're right, we laughed until we forgot the stress!",
        [
          c("c1", "عَنْدَك الْحَقّ، ضْحَكْنَا حَتَّى نْسِينَا الْقَلَق!", "3andek l7a9, D7akna 7etta nsina l9ala9!", "You're right, we laughed until we forgot the stress!", true, "Pure gold: عَنْدَك الْحَقّ + حَتَّى نْسِينَا!", "t9"),
          c("c2", "إِيه وَلَّه، كَانَت هَايْلَة بَزَّاف مْعَا الصُّحَاب وَضْحَكْنَا كَامَل.", "ih wellah, kanet hayla bezzaf m3a SS7ab w D7akna kamel.", "Yeah honestly, it was super awesome with the crew and we all laughed.", false, "Love the Algiers slang الصُّحَاب ('the guys/friends')!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Walid",
        "الْمَرَّة الْجَايَّة عَيِّطْلِي نْرُوح مْعَاكُم، بَصَّح نْجِيب الطُّومُوبِيل تَاعِي!",
        "lmarra ljayya 3ayyeTli nrou7 m3akoum, bassa7 njib TToumoubil ta3i!",
        "Next time call me to come with you, though I'm bringing my car!"
      ),
      user(
        "t10",
        "صَافِي، إِنْ شَاءَ اللَّه نْخَطَّطُوهَا وَمَا نَنْسَاوْكْش!",
        "safi, nchallah nkhaTTouha w ma nensawkch!",
        "Deal, God willing we'll plan it and we won't forget you!",
        [
          c("c1", "صَافِي، إِنْ شَاءَ اللَّه نْخَطَّطُوهَا وَمَا نَنْسَاوْكْش!", "safi, nchallah nkhaTTouha w ma nensawkch!", "Deal, God willing we'll plan it and we won't forget you!", true, "Huge A2 win: negated defective + clitic مَا نَنْسَاوْكْش!"),
          c("c2", "مَاكَايْنْش مُشْكِل خُويَا، نْعَيَّطْلَك قْبَل الْوِيكَاند بْيُومَيْن!", "makaynch mouchkil khouya, n3ayyeTlek 9bel lweekend b youmayn!", "No problem brother, I'll call you two days before the weekend!", false, "Warm and clean! Try squeezing in مَا نَنْسَاوْكْش next run."),
          c("c3", "مَا نَنْسَاك.", "ma nensak.", "I won't forget you.", false, "Missing the closing -ش! Always close negated verbs: مَا نَنْسَاكْش."),
        ]
      ),
    ],
  },

  // 15. Unit 17 — Indirect & double clitics (lending keys & money)
  {
    id: "algerian-sc15",
    dialectId: "algerian",
    unitId: "algerian-u17",
    slug: "lending-keys-money-cousin",
    title: "Lending Keys & Cash to Your Cousin",
    setting: "In the hallway of your apartment building as your cousin Sofiane asks for a quick favor.",
    difficulty: 3,
    objective: "Chain direct + indirect object clitics accurately (عْطِيهَالُه, مَا قُلْتْلَكْش, بْعَتْهَالِي, جِيبْهُمْلِي).",
    roleplayPrompt:
      "You are Sofiane, a charming but scatterbrained Algiers cousin asking to borrow keys and money using fast Algiers clitic chains.",
    vocabFocus: ["عْطِيهَالُه", "قُلْتْلَك", "بْعَتْهَالِي", "الْمْفَاتَح", "عَاوْنِّي", "مَا تَنْسَاهْش"],
    sortOrder: 15,
    turns: [
      npc(
        "t1",
        "Sofiane",
        "خُويَا رَانِي مَقْلَق! عَنْدَك الْمْفَاتَح تَاع الطُّومُوبِيل وَلَّا مَدِّيتْهُم لْخُوك؟",
        "khouya rani me9le9! 3andek lmfate7 ta3 TToumoubil wella maddithoum l khouk?",
        "Bro I'm in a rush! Do you have the car keys or did you give them to your brother?"
      ),
      user(
        "t2",
        "مَا قُلْتْلَكْش؟ رَاهُم عَنْدِي، بَصَّح عْلَاش تَسْحَقْهُم؟",
        "ma 9oultlekch? rahoum 3andi, bassa7 3lach tes7a9houm?",
        "Didn't I tell you? I have them, though why do you need them?",
        [
          c("c1", "مَا قُلْتْلَكْش؟ رَاهُم عَنْدِي، بَصَّح عْلَاش تَسْحَقْهُم؟", "ma 9oultlekch? rahoum 3andi, bassa7 3lach tes7a9houm?", "Didn't I tell you? I have them, though why do you need them?", true, "Crisp negated indirect clitic: مَا قُلْتْلَكْش + رَاهُم عَنْدِي!", "t3a"),
          c("c2", "هَاك، دِيهُم، بَصَّح دُرْك رَانِي نَحَبّ نَفْهَم وَيْن رَاك رَايَح!", "hak, dihoum, bassa7 dourk rani n7ebb nefhem win rak raye7!", "Here, take them, though now I wanna know where you're going!", false, "Generous cousin! Let's hear his story in branch B.", "t3b"),
          c("c3", "عَنْدِي مْفَاتَح تَاع الدَّار ثَانِي، تَحَبّ نْعْطِيهُمْلَك؟", "3andi mfate7 ta3 ddar thani, t7ebb n3Tihoumlek?", "I also have the house keys, want me to give them to you?", false, "Super natural double clitic نْعْطِيهُمْلَك! Let's see how he reacts.", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Sofiane",
        "خَالِي بْعَتْلِي مِيسَاج: نْسَى الْكَابَا تَاعُو عَنْدَك، لَازَم نْدِيهَالُه!",
        "khali b3atli misaj: nsa lkaba ta3ou 3andek, lazem ndihalu!",
        "My uncle sent me a message: he left his bag at yours, I gotta take it to him!"
      ),
      user(
        "t4a",
        "صَافِي، هَاك الْمْفَاتَح وَعْطِيهَالُه بْسُرْعَة قْبَل مَا يَخْرُج!",
        "safi, hak lmfate7 w 3Tihalu b sour3a 9bel ma yakhrouj!",
        "Okay, here are the keys and give it to him quickly before he leaves!",
        [
          c("c1", "صَافِي، هَاك الْمْفَاتَح وَعْطِيهَالُه بْسُرْعَة قْبَل مَا يَخْرُج!", "safi, hak lmfate7 w 3Tihalu b sour3a 9bel ma yakhrouj!", "Okay, here are the keys and give it to him quickly before he leaves!", true, "Gold-medal double clitic: عْطِي + هَا (bag, f.) + لُه (to him)!", "t5"),
          c("c2", "عْطِي لُه الْكَابَا تَاعُو دُرْك، بَصَّح عْلَى بَالَك مَا تْعَطَّلْش عْلَى الدَّار.", "3Ti luh lkaba ta3ou dourk, bassa7 3la balek ma t3aTTelch 3la ddar.", "Give him his bag now, though watch out don't be late getting home.", false, "Works, though Algiers glues the pronouns together: عْطِيهَالُه.", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Sofiane",
        "وَلَّه غِير لَازَم نْجِيب الصَّرْف لْيَمَّا وَلْقِيت الْمَحَلّ بْعِيد.",
        "wellah ghir lazem njib SSarf l yemma w l9it lma7all b3id.",
        "Honestly I need to bring cash to mom and the shop turned out far."
      ),
      user(
        "t4b",
        "عَنْدِي أَلْفَيْن دِينَار، خُودْهُم وَعْطِيهُمْلْهَا مْن عَنْدِي!",
        "3andi alfayn dinar, khoudhoum w 3Tihoumlha men 3andi!",
        "I have two thousand dinars, take them and give them to her from me!",
        [
          c("c1", "عَنْدِي أَلْفَيْن دِينَار، خُودْهُم وَعْطِيهُمْلْهَا مْن عَنْدِي!", "3andi alfayn dinar, khoudhoum w 3Tihoumlha men 3andi!", "I have two thousand dinars, take them and give them to her from me!", true, "Double-clitic flex: عْطِي + هُم (them) + لْهَا (to her)!", "t5"),
          c("c2", "رَانِي عْطِيتْلَك الصَّرْف كَامَل، بَصَّح عَفَاك مَا تْضَيَّعُوش فِي الطْرِيق!", "rani 3Titlek SSarf kamel, bassa7 3afak ma TDayy3ouch f TTri9!", "I gave you all the cash, though please don't lose it on the way!", false, "Smooth! Love the negated clitic مَا تْضَيَّعُوش.", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Sofiane",
        "إِيه وَاللَّه! نْسِيت دُوسْيِي عَنْدَك الْبَارَح — لَازَم نَدْخُل نْدِيه.",
        "ih wellah! nsit dousyi 3andek lbare7 — lazem nedkhoul ndih.",
        "Yes please! I forgot a folder at yours yesterday — I gotta pop in and grab it."
      ),
      user(
        "t4c",
        "مَاكَايْنْش مُشْكِل، حَلّ الْبَاب بْشْوِيَّة وَسَكْرُه كِي تَخْرُج!",
        "makaynch mouchkil, 7all lbab bchwiya w sekkrou ki takhrouj!",
        "No problem, open the door gently and lock it when you leave!",
        [
          c("c1", "مَاكَايْنْش مُشْكِل، حَلّ الْبَاب بْشْوِيَّة وَسَكْرُه كِي تَخْرُج!", "makaynch mouchkil, 7all lbab bchwiya w sekkrou ki takhrouj!", "No problem, open the door gently and lock it when you leave!", true, "Clean pair of A2 verbs: حَلّ + سَكْرُه (with -ه 'it')!", "t5"),
          c("c2", "إِيه عْطِيتْلَك الْمْفَاتَح، خَلِّيهُم عْلَى الطَّابْلَة مِنْ بَعْد.", "ih 3Titlek lmfate7, khallihoum 3la TTabla men ba3d.", "Yeah I gave you the keys, leave them on the table after.", false, "Accurate clitic chain on both verbs!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Sofiane",
        "يَعْطِيك الصَّحَّة خُويَا! كْثَر عْلِيَّا الْقَلَق — وَكِيفَاش نْبَعَتْلَك لَالُوكَالِيزَاسْيُون؟",
        "ya3Tik ssa77a khouya! kther 3liya l9ala9 — w kifach neb3atlek laloukalizasyoun?",
        "Bless you bro! Stress piled up — and how should I send you my location?"
      ),
      user(
        "t6",
        "بْعَتْهَالِي فِي وَاتْسَاب وَكِي تَوْصَل عَيَّطْلِي.",
        "b3athali f watsab w ki tawSal 3ayyeTli.",
        "Send it to me on WhatsApp and when you arrive call me.",
        [
          c("c1", "بْعَتْهَالِي فِي وَاتْسَاب وَكِي تَوْصَل عَيَّطْلِي.", "b3athali f watsab w ki tawSal 3ayyeTli.", "Send it to me on WhatsApp and when you arrive call me.", true, "Textbook Algiers clitic stack: بْعَت + هَا + لِي (send it to me)!", "t7a"),
          c("c2", "خَلِّي التَّلِيفُون مَحْلُول — نْعَيَّطْلَك أَنَا مْن بَعْد!", "khalli ttilifoun ma7loul — n3ayyeTlek ana men ba3d!", "Keep your phone on — I'll call you myself later!", false, "Nice alternative using مَحْلُول ('on/open') + نْعَيَّطْلَك!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Sofiane",
        "صَافِي، نْبَعَتْهَالَك دُرْك قْبَل مَا نْسُوق، مَا تْخَمَّمْش!",
        "safi, neb3athalek dourk 9bel ma nsou9, ma tkhammemch!",
        "Deal, I'll send it to you right now before driving, don't worry!"
      ),
      user(
        "t8a",
        "هَاهَا مْلِيح، وَكِي تْكَمَّل جِيبْهُمْلِي قْبَل الثَّمَانْيَة!",
        "haha mli7, w ki tkemmel jibhoumli 9bel tthmenya!",
        "Haha good, and when you finish bring them to me before eight!",
        [
          c("c1", "هَاهَا مْلِيح، وَكِي تْكَمَّل جِيبْهُمْلِي قْبَل الثَّمَانْيَة!", "haha mli7, w ki tkemmel jibhoumli 9bel tthmenya!", "Haha good, and when you finish bring them to me before eight!", true, "Double clitic nailed: جِيب + هُم + لِي!", "t9"),
          c("c2", "مَاكَايْنْش مُشْكِل، رَجَّعْهُمْلِي غُدْوَا الصَّبَاح بْكَرِي قْبَل الْخْدْمَة.", "makaynch mouchkil, rejja3houmli ghoudwa SSba7 bekri 9bel lkhedma.", "No problem, bring them back to me early tomorrow morning before work.", false, "Also killer double clitic: رَجَّعْهُمْلِي!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Sofiane",
        "وَلَّه غِير رَاك سَلَّكْتْنِي الْيُوم! خَلِّي رَانِي نْرَجَّعْلَك الدْرَاهَم غُدْوَا.",
        "wellah ghir rak sellektni lyoum! khalli rani nrejja3lek ddrahem ghoudwa.",
        "Honestly you're saving me today! I'll return the money to you tomorrow."
      ),
      user(
        "t8b",
        "مَا بَيْنَاتْنَاش خُويَا، غِير رَجَّعْهُمْلِي كِي تْلْقَى الْوَقْت!",
        "ma baynatnach khouya, ghir rejja3houmli ki tel9a lwa9t!",
        "Don't mention it bro, just return them to me when you find time!",
        [
          c("c1", "مَا بَيْنَاتْنَاش خُويَا، غِير رَجَّعْهُمْلِي كِي تْلْقَى الْوَقْت!", "ma baynatnach khouya, ghir rejja3houmli ki tel9a lwa9t!", "Don't mention it bro, just return them to me when you find time!", true, "Pure Algiers warmth: مَا بَيْنَاتْنَاش + رَجَّعْهُمْلِي!", "t9"),
          c("c2", "اللَّه يْعَيَّشَك خُويَا، بَصَّح مَا تَنْسَاش الْمْفَاتَح عْلَى الطَّابْلَة تَمَّا!", "llah y3aychek khouya, bassa7 ma tensach lmfate7 3la TTabla temma!", "Bless you brother, just don't forget the keys on the table there!", false, "Funny & authentic family banter!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Sofiane",
        "صَافِي وَعْد! أَمَالَا رَانِي رَايَح، كَايْن حَاجَة وَحْدُخْرَى؟",
        "safi wa3d! amala rani raye7, kayen 7aja wa7doukhra?",
        "Deal, promise! So I'm off — anything else?"
      ),
      user(
        "t10",
        "غِير الْبَطَّارِيَّة — شَارْجِي تْلِيفُونَك وَمَا تَنْسَاهْش عَنْد خَالِي!",
        "ghir lbaTTariya — charji tilifounek w ma tensahch 3and khali!",
        "Just the battery — charge your phone and don't forget it at my uncle's!",
        [
          c("c1", "غِير الْبَطَّارِيَّة — شَارْجِي تْلِيفُونَك وَمَا تَنْسَاهْش عَنْد خَالِي!", "ghir lbaTTariya — charji tilifounek w ma tensahch 3and khali!", "Just the battery — charge your phone and don't forget it at my uncle's!", true, "Combo win: French loan شَارْجِي + masculine negated clitic مَا تَنْسَاهْش!"),
          c("c2", "طْرِيق السَّلَامَة خُويَا، كِي تَوْصَل لْخَالِي عَيَّطْلِي وَطَمَّنِّي عَلِيك!", "Tri9 ssalama khouya, ki tawSal l khali 3ayyeTli w Tammenni 3lik!", "Safe drive brother, when you reach my uncle's call me and let me know you're okay!", false, "Warm Algiers send-off with عَيَّطْلِي + Form I تَوْصَل!"),
          c("c3", "مَا تَنْسَاه.", "ma tensah.", "Don't forget it.", false, "Missing the closing -ش! Negated imperative needs مَا تَنْسَاهْش."),
        ]
      ),
    ],
  },

  // 16. Unit 18 — Modals (canceling & rescheduling dinner politely)
  {
    id: "algerian-sc16",
    dialectId: "algerian",
    unitId: "algerian-u18",
    slug: "rescheduling-dinner-politely",
    title: "Canceling & Rescheduling Dinner Politely",
    setting: "Calling your friend Ines two hours before your planned dinner in Hydra to politely shift plans.",
    difficulty: 3,
    objective: "Soften cancellations naturally using لَازَم, مَا قْدَرْتْش, يُمْكِن, نَقْدَر, and بَدَّل / فَكَّر.",
    roleplayPrompt:
      "You are Ines in Algiers answering a phone call from a friend trying to reschedule dinner — warm, slightly teasing, flexible.",
    vocabFocus: ["لَازَم", "مَا قْدَرْتْش", "يُمْكِن", "نْبَدْلُو", "سْمَحْلِي", "فَكَّرْنِي"],
    sortOrder: 16,
    turns: [
      npc(
        "t1",
        "Ines",
        "أَلُو السَّلَام! رَانِي مْوَجّْدَة رُوحِي لَلْعْشَا — وَاش رَاك قْرِيب؟",
        "alou ssalam! rani mwajjda rou7i l l3cha — wach rak 9rib?",
        "Hello peace! I'm getting ready for dinner — are you close?"
      ),
      user(
        "t2",
        "سْمَحْلِي بَزَّاف إِينَاس، لَازَم نْكَمَّل خْدْمَة عَاجْلَة وَمَا قْدَرْتْش نَخْرُج!",
        "sma7li bezzaf inas, lazem nkemmel khedma 3ajla w ma 9dertch nakhrouj!",
        "So sorry Ines, I have to finish urgent work and I couldn't get out!",
        [
          c("c1", "سْمَحْلِي بَزَّاف إِينَاس، لَازَم نْكَمَّل خْدْمَة عَاجْلَة وَمَا قْدَرْتْش نَخْرُج!", "sma7li bezzaf inas, lazem nkemmel khedma 3ajla w ma 9dertch nakhrouj!", "So sorry Ines, I have to finish urgent work and I couldn't get out!", true, "Textbook Algiers modal stack: لَازَم + bare subjunctive نْكَمَّل, then مَا قْدَرْتْش نَخْرُج!", "t3a"),
          c("c2", "سْمَحْلِي بَزَّاف، الْوَالِدَة سَحْقَتْنِي فِي الدَّار — مَا نَقْدَرْش نْجِي اللِّيلَة.", "sma7li bezzaf, lwalida sa79etni f ddar — ma ne9derch nji llila.", "So sorry, mom needed me at home — I can't come tonight.", false, "Very authentic Algiers reason! Let's hear her warm reply.", "t3b"),
          c("c3", "سْمَحْلِي، مَا نْجِيش اللِّيلَة، خَلِّي نَهْدْرُو غُدْوَا.", "sma7li, ma njich llila, khalli nehdrou ghoudwa.", "Sorry, I'm not coming tonight, let's talk tomorrow.", false, "A bit abrupt without لَازَم/مَا قْدَرْتْش — watch Ines tease you for details!", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Ines",
        "آهْ مَاكَايْنْش مُشْكِل، الْخْدْمَة قْبَل كُلّ شِي! وَتَقْدَر تْجِي شْوِيَّة مْتْأَخَّر؟",
        "ah makaynch mouchkil, lkhedma 9bel koul chi! w te9der tji chwiya mte'akhkher?",
        "Oh no problem, work comes first! Could you make it a bit later?"
      ),
      user(
        "t4a",
        "صْعِيبَة الْيُوم، بَصَّح يُمْكِن نْكَمَّل عْلَى الْعَشْرَة — مَا نَحَبّْش نْعَطْلَك!",
        "S3iba lyoum, bassa7 yemken nkemmel 3la l3achra — ma n7ebbch n3aTTlek!",
        "Tough today, though maybe I'll finish at ten — I don't want to keep you waiting!",
        [
          c("c1", "صْعِيبَة الْيُوم، بَصَّح يُمْكِن نْكَمَّل عْلَى الْعَشْرَة — مَا نَحَبّْش نْعَطْلَك!", "S3iba lyoum, bassa7 yemken nkemmel 3la l3achra — ma n7ebbch n3aTTlek!", "Tough today, though maybe I'll finish at ten — I don't want to keep you waiting!", true, "So polite and real: يُمْكِن + مَا نَحَبّْش نْعَطْلَك!", "t5"),
          c("c2", "لَالَا وَلَّه مَا نَقْدَرْش اللِّيلَة، خَلِّيهَا لْيُوم آخَر نْكُون فِيه فَارَغ يْعَيِّشَك.", "lala wellah ma ne9derch llila, khalliha l youm akher nkoun fih faragh y3ayychek.", "No honestly I can't tonight, let's leave it for another day when I'm free please.", false, "Clean polite decline using مَا نَقْدَرْش + Algiers يْعَيِّشَك!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Ines",
        "مَاعْلِيش، الْوَالِدَة قْبَل كُلّ شِي! سَلِّم عَلِيهَا بَزَّاف.",
        "ma3lich, lwalida 9bel koul chi! sellem 3liha bezzaf.",
        "It's totally fine, mom comes first! Send her lots of greetings."
      ),
      user(
        "t4b",
        "يَبْلَغ اللَّه يْخَلِّيك! نْبَدْلُو الرُّونْدِيفُو وَنْعَوْضْهَالَك قْرِيب!",
        "yeblegh llah ykhallik! nbedlou rroundivou w n3awDhalek 9rib!",
        "Will do, bless you! Let's move the date and I'll make it up to you soon!",
        [
          c("c1", "يَبْلَغ اللَّه يْخَلِّيك! نْبَدْلُو الرُّونْدِيفُو وَنْعَوْضْهَالَك قْرِيب!", "yeblegh llah ykhallik! nbedlou rroundivou w n3awDhalek 9rib!", "Will do, bless you! Let's move the date and I'll make it up to you soon!", true, "High-level Algiers grace: يَبْلَغ + نْبَدْلُو الرُّونْدِيفُو + نْعَوْضْهَالَك!", "t5"),
          c("c2", "إِيه أَكِيد نْعَوْضْهَالَك بْقَهْوَة وَلَّا عْشَا زَيْن وَيْن مَا تَحَبِّي نْتِيا.", "ih akid n3awDhalek b 9ahwa wella 3cha zayn win ma t7ebbi ntiya.", "Yeah definitely I'll make it up with coffee or a nice dinner wherever you want.", false, "Super warm follow-up — matches feminine تَحَبِّي!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Ines",
        "وْشْبِيك؟ هَكَّا فَجْأَة! وَاش صْرَا، مَا تَقْدَرْش تْقُولِّي السَّبَب؟",
        "w chbik? hekka faj'a! wach Sra, ma te9derch t9oulli ssabab?",
        "What's up with you? So suddenly! What happened, can't you tell me why?"
      ),
      user(
        "t4c",
        "حَقَّك عَلِيَّا، مَا قْدَرْتْش نَخْرُج خَاطَر جَا ضَيْف بْلَا مَا نَعْرَف!",
        "7a99ek 3liya, ma 9dertch nakhrouj khater ja Dayf bla ma na3ref!",
        "You're right, my bad — I couldn't leave because a surprise guest came!",
        [
          c("c1", "حَقَّك عَلِيَّا، مَا قْدَرْتْش نَخْرُج خَاطَر جَا ضَيْف بْلَا مَا نَعْرَف!", "7a99ek 3liya, ma 9dertch nakhrouj khater ja Dayf bla ma na3ref!", "You're right, my bad — I couldn't leave because a surprise guest came!", true, "Textbook Algiers apology repair: حَقَّك عَلِيَّا + خَاطَر!", "t5"),
          c("c2", "سْمَحْلِي بَزَّاف، كَان لَازَم نْعَيَّطْلَك بْكَرِي كْتَر قْبَل مَا تْوَجْدِي رُوحَك.", "sma7li bezzaf, kan lazem n3ayyeTlek bekri kter 9bel ma twajdi rou7ek.", "So sorry, I should have called you much earlier before you got ready.", false, "Awesome past modal: كَان لَازَم ('I should have')!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Ines",
        "صَافِي مْسَامْحِين! وَقْتَاش يُمْكِن نْتْلَاقَاو بَاش نْعَوْضُوهَا؟",
        "safi msam7in! wa9tach yemken netla9aw bach n3awDouha?",
        "Alright forgiven! When could we meet to make it up?"
      ),
      user(
        "t6",
        "الْجُمْعَة فِي اللِّيل تْوَاتِيك؟ وَلَّا يُمْكِن السَّبْت الصَّبَاح.",
        "ljem3a f llil twatik? wella yemken ssebt SSba7.",
        "Does Friday night work for you? Or maybe Saturday morning.",
        [
          c("c1", "الْجُمْعَة فِي اللِّيل تْوَاتِيك؟ وَلَّا يُمْكِن السَّبْت الصَّبَاح.", "ljem3a f llil twatik? wella yemken ssebt SSba7.", "Does Friday night work for you? Or maybe Saturday morning.", true, "Effortless Algiers scheduling: تْوَاتِيك + يُمْكِن!", "t7a"),
          c("c2", "خَلِّي نْدِيرُوهَا قَهْوَة خْفِيفَة السَّبْت الصَّبَاح فِي دِيدُوش مَرَاد!", "khalli ndirouha 9ahwa khfifa ssebt SSba7 f didouch mourad!", "Let's make it a quick coffee Saturday morning on Didouche Mourad!", false, "Fun pivot to a casual daytime terrace coffee!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Ines",
        "الْجُمْعَة فِي اللِّيل هَايْلَة! بَصَّح مَا تْبَدَّلْش رَايَك هَاد الْمَرَّة!",
        "ljem3a f llil hayla! bassa7 ma tbeddelch rayek had lmarra!",
        "Friday night is great! Just don't change your mind this time!"
      ),
      user(
        "t8a",
        "مَا تْخَمِّيش، هَاد الْمَرَّة مَا نْغِيبْش وَالْعْشَا عَلِيَّا!",
        "ma tkhammich, had lmarra ma nghibch w l3cha 3liya!",
        "Don't worry, this time I won't flake and dinner's on me!",
        [
          c("c1", "مَا تْخَمِّيش، هَاد الْمَرَّة مَا نْغِيبْش وَالْعْشَا عَلِيَّا!", "ma tkhammich, had lmarra ma nghibch w l3cha 3liya!", "Don't worry, this time I won't flake and dinner's on me!", true, "Feminine مَا تْخَمِّيش + وَالْعْشَا عَلِيَّا ('dinner's on me')!", "t9"),
          c("c2", "وَعْد عَلِيَّا، إِنْ شَاءَ اللَّه نْكُون قْبَلَك تَمَّا وَالْقَهْوَة عَلِيَّا!", "wa3d 3liya, nchallah nkoun 9belek temma w l9ahwa 3liya!", "Promise, God willing I'll be there before you and coffee's on me!", false, "Strong promise with نْكُون!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Ines",
        "فِكْرَة هَايْلَة! قَهْوَة وَكْرُوَاسُون الصَّبَاح مَاكَايْنْش كِيفْهَا.",
        "fikra hayla! 9ahwa w krwasoun SSba7 makaynch kifha.",
        "Awesome idea! Morning coffee and croissant can't be beat."
      ),
      user(
        "t8b",
        "صَافِي، غِير فَكْرِينِي لْجُمْعَة فِي اللِّيل بْمِيسَاج!",
        "safi, ghir fekrini ljem3a f llil b misaj!",
        "Deal, just remind me Friday night with a text!",
        [
          c("c1", "صَافِي، غِير فَكْرِينِي لْجُمْعَة فِي اللِّيل بْمِيسَاج!", "safi, ghir fekrini ljem3a f llil b misaj!", "Deal, just remind me Friday night with a text!", true, "Spot-on feminine imperative فَكْرِينِي ('remind me', speaking to Ines)!", "t9"),
          c("c2", "غِير فَكْرِينِي غُدْوَا الصَّبَاح وَنْتَأَكَّدْلَك الْوَقْت وَالْبْلَاصَة!", "ghir fekrini ghoudwa SSba7 w net'ekkedlek lwa9t w lblaSa!", "Just remind me tomorrow morning and I'll confirm the time and place with you!", false, "Also very natural Algiers phrasing with فَكْرِينِي + نْتَأَكَّدْلَك!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Ines",
        "صَافِي مُتَّفْقِين! كَمَّل خْدْمْتَك وَمَا تْغَلَّبْش رُوحَك.",
        "safi mouttaf9in! kemmel khedmtek w ma tghallebch rou7ek.",
        "Alright agreed! Finish your work and don't wear yourself out."
      ),
      user(
        "t10",
        "رَبِّي يْخَلِّيك إِينَاس، يَعْطِيك الصَّحَّة، تَبْقَاي عَلَى خِير!",
        "rabbi ykhallik inas, ya3Tik ssa77a, teb9ay 3la khir!",
        "May God keep you Ines, bless you, take care!",
        [
          c("c1", "رَبِّي يْخَلِّيك إِينَاس، يَعْطِيك الصَّحَّة، تَبْقَاي عَلَى خِير!", "rabbi ykhallik inas, ya3Tik ssa77a, teb9ay 3la khir!", "May God keep you Ines, bless you, take care!", true, "Feminine تَبْقَاي عَلَى خِير — authentic Algiers warmth!"),
          c("c2", "صَحِّيتِي إِينَاس، يَعْطِيك الصَّحَّة وَنَتْلَاقَاو قْرِيب إِنْ شَاءَ اللَّه!", "sa77iti inas, ya3Tik ssa77a w netla9aw 9rib nchallah!", "Thanks Ines, bless you and see you soon God willing!", false, "Great feminine صَحِّيتِي too!"),
          c("c3", "تَبْقَى عَلَى خِير.", "teb9a 3la khir.", "Take care (m.).", false, "Ines is feminine — add -ي: تَبْقَاي عَلَى خِير!"),
        ]
      ),
    ],
  },

  // 17. Unit 19 — Opinions, relatives & comparatives (debating Algiers neighborhoods)
  {
    id: "algerian-sc17",
    dialectId: "algerian",
    unitId: "algerian-u19",
    slug: "debating-algiers-neighborhoods",
    title: "Debating the Best Algiers Neighborhood",
    setting: "A lively evening café debate with your Algiers friend Mehdi over where to rent an apartment.",
    difficulty: 3,
    objective: "Defend opinions using لِّي, كْتَر مِن, أَحْسَن مِن, عَنْدَك الْحَقّ, and خَمَّم / طْلَب.",
    roleplayPrompt:
      "You are Mehdi passionately defending your favorite Algiers neighborhood using lli, comparatives, and friendly banter.",
    vocabFocus: ["لِّي", "كْتَر مِن", "عَنْدَك الْحَقّ", "أَحْسَن مِن", "بَاب الْوَاد", "حَيْدْرَة"],
    sortOrder: 17,
    turns: [
      npc(
        "t1",
        "Mehdi",
        "قُلِّي، كُون تَسْكُن فِي الدْزَايَر: وَاش الْكَرْتْيِي لِّي يَعْجْبَك كْتَر؟",
        "9oulli, koun teskoun f ddzayer: wach lkartiyi lli ya3jbek kter?",
        "Tell me, if you live in Algiers: which neighborhood do you like most?"
      ),
      user(
        "t2",
        "عْلَى رَايِي، بَاب الْوَاد هُوَّ لِّي فِيه الْحَيَاة كْتَر مِن حَيْدْرَة!",
        "3la rayi, bab lwad houwa lli fih l7ayat kter men 7aydra!",
        "In my opinion, Bab El Oued is the one with more life than Hydra!",
        [
          c("c1", "عْلَى رَايِي، بَاب الْوَاد هُوَّ لِّي فِيه الْحَيَاة كْتَر مِن حَيْدْرَة!", "3la rayi, bab lwad houwa lli fih l7ayat kter men 7aydra!", "In my opinion, Bab El Oued is the one with more life than Hydra!", true, "Powerhouse A2 grammar: عْلَى رَايِي + لِّي + كْتَر مِن!", "t3a"),
          c("c2", "أَنَا نْفَضَّل حَيْدْرَة، خَاطَر كَالْم كْتَر وَمْرَتْبَة!", "ana nfaDDal 7aydra, khater kalm kter w mrattba!", "I prefer Hydra, because it's calmer and tidier!", false, "Smooth Algiers French-flavored opinion (كَالْم)! Let's play Hydra branch.", "t3b"),
          c("c3", "الْحَقّ، مَا نَعْرَفْش بَزَّاف، مَازَال رَانِي نْخَمَّم وِين نَسْكُن.", "l7a9, ma na3refch bezzaf, mazal rani nkhammem win neskoun.", "Honestly I don't know much, I'm still thinking where to live.", false, "Nice use of مَازَال + نْخَمَّم! Let Mehdi pitch his pick.", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Mehdi",
        "بَاب الْوَاد هَايْل وَالْبْحَر قْرِيب، بَصَّح مَاشِي الْحَالَة ضَيِّقَة وَمْعَمْرَة؟",
        "bab lwad hayel w lb7ar 9rib, bassa7 machi l7ala Dayy9a w m3amra?",
        "Bab El Oued is awesome and the sea's close, though isn't it tight and crowded?"
      ),
      user(
        "t4a",
        "عَنْدَك الْحَقّ، بَصَّح النَّاس تَمَّا ضُرِيفِين كْتَر مِن أَي بْلَاصَة!",
        "3andek l7a9, bassa7 nnas temma Drifin kter men ay blaSa!",
        "You're right, though the people there are nicer than anywhere!",
        [
          c("c1", "عَنْدَك الْحَقّ، بَصَّح النَّاس تَمَّا ضُرِيفِين كْتَر مِن أَي بْلَاصَة!", "3andek l7a9, bassa7 nnas temma Drifin kter men ay blaSa!", "You're right, though the people there are nicer than anywhere!", true, "Classic concession: عَنْدَك الْحَقّ, بَصَّح + كْتَر مِن!", "t5"),
          c("c2", "إِيه صَحّ، بَصَّح الْجَوّ تَاعُه أَحْسَن مِن السُّونْتْر.", "ih sa77, bassa7 ljaww ta3ou a7sen men ssountr.", "Yeah true, though its vibe is better than downtown.", false, "Great comparative أَحْسَن مِن!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Mehdi",
        "حَيْدْرَة شَابَّة، بَصَّح الْكْرَا تَاعْهَا غَالِي كْتَر مِن بَزَّاف كَرْتْيِيَات!",
        "7aydra chabba, bassa7 lkra ta3ha ghali kter men bezzaf kartiyat!",
        "Hydra's gorgeous, though its rent is pricier than most neighborhoods!"
      ),
      user(
        "t4b",
        "عَنْدَك الْحَقّ! الْفِكْرَة لِّي عَنْدِي هِيَّ الْقُبَّة — قْرِيبَة وَمَاشِي غَالْيَة.",
        "3andek l7a9! lfikra lli 3andi hiya l9oubba — 9riba w machi ghalya.",
        "You're right! My idea is Kouba — close and not expensive.",
        [
          c("c1", "عَنْدَك الْحَقّ! الْفِكْرَة لِّي عَنْدِي هِيَّ الْقُبَّة — قْرِيبَة وَمَاشِي غَالْيَة.", "3andek l7a9! lfikra lli 3andi hiya l9oubba — 9riba w machi ghalya.", "You're right! My idea is Kouba — close and not expensive.", true, "Real Algiers geography + لِّي relative clause + مَاشِي negation!", "t5"),
          c("c2", "صَحّ غَالْيَة، بَصَّح الْبْلَايَص لِّي فِيهَا يْخَلُّوك تَخْرُج عْلَى رَجْلِيك.", "sa77 ghalya, bassa7 lblayeS lli fiha ykhallouk takhrouj 3la rejlik.", "True pricey, though the spots there let you walk everywhere.", false, "Awesome natural Algiers plural الْبْلَايَص ('places')!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Mehdi",
        "أَمَالَا اسْمَع: شُوف الْكَرْتْيِي لِّي قْرِيب مْن الْخْدْمَة تَاعَك قْبَل كُلّ شِي.",
        "amala asma3: chouf lkartiyi lli 9rib mel khedma ta3ek 9bel koul chi.",
        "Then listen: look for the neighborhood close to your job first."
      ),
      user(
        "t4c",
        "وَلَّه عَنْدَك الْحَقّ، السِّيرْكُولَاسْيُون هِيَّ أَصْعَب حَاجَة هْنَا!",
        "wellah 3andek l7a9, ssirkoulasyoun hiya aS3ab 7aja hna!",
        "Honestly you're right, traffic is the hardest thing here!",
        [
          c("c1", "وَلَّه عَنْدَك الْحَقّ، السِّيرْكُولَاسْيُون هِيَّ أَصْعَب حَاجَة هْنَا!", "wellah 3andek l7a9, ssirkoulasyoun hiya aS3ab 7aja hna!", "Honestly you're right, traffic is the hardest thing here!", true, "Superlative أَصْعَب حَاجَة — instant Algiers street cred!", "t5"),
          c("c2", "إِيه صَحّ، الْوَاحَد يَضَيَّع نُصّ نْهَارُه فِي الطْرِيق.", "ih sa77, lwa7ed yDayye3 nouSS nharou f TTri9.", "Yeah true, you waste half your day on the road.", false, "So idiomatic! الْوَاحَد ('a person / one').", "t5"),
        ]
      ),
      npc(
        "t5",
        "Mehdi",
        "وَفِي الْعْشَا وَالْقَهَاوِي، وَاش أَحْسَن مْن جِيهْتَك؟",
        "w f l3cha w l9hawi, wach a7sen men jihtek?",
        "And for dinner and cafés, what beats your side of town?"
      ),
      user(
        "t6",
        "فِي الْمِيتْرُو تْلْقَى دِيدُوش: الْقَهَاوِي لِّي تَمَّا أَحْسَن مْن تَاع السَّاحْل!",
        "f lmitrou tel9a didouch: l9hawi lli temma a7sen men ta3 ssa7el!",
        "By the metro you get Didouche: the cafés there are better than the coast's!",
        [
          c("c1", "فِي الْمِيتْرُو تْلْقَى دِيدُوش: الْقَهَاوِي لِّي تَمَّا أَحْسَن مْن تَاع السَّاحْل!", "f lmitrou tel9a didouch: l9hawi lli temma a7sen men ta3 ssa7el!", "By the metro you get Didouche: the cafés there are better than the coast's!", true, "Natural double link: لِّي + أَحْسَن مْن تَاع!", "t7a"),
          c("c2", "الْمَاكْلَة فِي بَاب الْوَاد بْنِينَة كْتَر وَأَرْخَص بَزَّاف!", "lmakla f bab lwad bnina kter w arkhaS bezzaf!", "The food in Bab El Oued is tastier and way cheaper!", false, "Sharp argument! Let's hear Mehdi challenge the budget.", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Mehdi",
        "هَاكْدَاك! بَصَّح مَا تَنْسَاش تَلْقَى بْلَاصَة لَلْطُّومُوبِيل فِي دِيدُوش مُحَال!",
        "hakdak! bassa7 ma tensach tel9a blaSa l TToumoubil f didouch mou7al!",
        "True! Just don't forget finding parking on Didouche is impossible!"
      ),
      user(
        "t8a",
        "عْلَى هَاكْدَا كِي تْسْكُن قْرِيب لَلْمِيتْرُو، هَادَا الْحَلّ لِّي يَرْبَح كُلّ شِي!",
        "3la hakda ki teskoun 9rib l lmitrou, hada l7all lli yerba7 koul chi!",
        "That's why living close to the metro is the solution that wins everything!",
        [
          c("c1", "عْلَى هَاكْدَا كِي تْسْكُن قْرِيب لَلْمِيتْرُو، هَادَا الْحَلّ لِّي يَرْبَح كُلّ شِي!", "3la hakda ki teskoun 9rib l lmitrou, hada l7all lli yerba7 koul chi!", "That's why living close to the metro is the solution that wins everything!", true, "Sharp closing argument with عْلَى هَاكْدَا + لِّي!", "t9"),
          c("c2", "صَحّ، بَصَّح عْلَى رَجْلِيَّا أَحْسَن مْن السِّيرْكُولَاسْيُون.", "sa77, bassa7 3la rejliya a7sen men ssirkoulasyoun.", "True, though walking is better than traffic.", false, "Clean comparative comeback!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Mehdi",
        "مْن جِيهَة السُّومَة مَاكَايْنْش هَدْرَة! اتَّافَقْت مْعَاك مْيَة بَالْمْيَة.",
        "men jihet ssouma makaynch hedra! ttafe9t m3ak mya b lmya.",
        "On prices nobody can argue! I agree with you a hundred percent."
      ),
      user(
        "t8b",
        "شُفْت كِيفَاش؟ الْوَاحَد يَطْلَب الْبَنَّة وَالسُّومَة لِّي تْوَاتِي الْجِيب!",
        "chouft kifach? lwa7ed yaTleb lbenna w ssouma lli twati ljib!",
        "See how? A person asks for taste and a price that fits the pocket!",
        [
          c("c1", "شُفْت كِيفَاش؟ الْوَاحَد يَطْلَب الْبَنَّة وَالسُّومَة لِّي تْوَاتِي الْجِيب!", "chouft kifach? lwa7ed yaTleb lbenna w ssouma lli twati ljib!", "See how? A person asks for taste and a price that fits the pocket!", true, "Idiomatic gem: يَطْلَب + لِّي تْوَاتِي الْجِيب!", "t9"),
          c("c2", "وَلَّه غِير الصَّحّ، عَنْدَك الْحَقّ فِي كُلّ كَلْمَة!", "wellah ghir SSa77, 3andek l7a9 f koul kelma!", "Honestly true, you're right in every word!", false, "Warm agreement!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Mehdi",
        "الْحَاصُول، نْزِيدُو نْخَمُّو وَالْجُمْعَة نْدُورُو ف الْقُبَّة وَنْشُوفُو دْيَار!",
        "l7aSoul, nzidou nkhammou w ljem3a ndourou f l9oubba w nchoufou dyar!",
        "Anyway, let's think more and Friday we'll walk around Kouba and see flats!"
      ),
      user(
        "t10",
        "فِكْرَة تْشَهِّي! الدْزَايَر كُلّ جِيهَة لِّي فِيهَا عَنْدْهَا سِحْرْهَا.",
        "fikra tchahhi! ddzayer koul jiha lli fiha 3andha si7rha.",
        "Awesome idea! Every corner of Algiers has its own charm.",
        [
          c("c1", "فِكْرَة تْشَهِّي! الدْزَايَر كُلّ جِيهَة لِّي فِيهَا عَنْدْهَا سِحْرْهَا.", "fikra tchahhi! ddzayer koul jiha lli fiha 3andha si7rha.", "Awesome idea! Every corner of Algiers has its own charm.", true, "Poetic and 100% Darja — great lli clause!"),
          c("c2", "صَافِي، خَلِّي نْشُوفُو أَحْسَن مْن الْبَارَح وَنَقَرْرُو!", "safi, khalli nchoufou a7sen men lbare7 w n9arrrou!", "Deal, let's look better than yesterday and decide!", false, "Natural comparative close!"),
          c("c3", "عَنْدَك الْحَقّ، كُلّ شِي أَكْتَر مِن مْلِيح.", "3andek l7a9, koul chi akter men mli7.", "You're right, everything is more than good.", false, "Quick tip: for 'better', use أَحْسَن مِن, not أَكْتَر مِن مْلِيح."),
        ]
      ),
    ],
  },

  // 18. Unit 20 — Honest Algiers French code-switching (phone / internet shop)
  {
    id: "algerian-sc18",
    dialectId: "algerian",
    unitId: "algerian-u20",
    slug: "phone-internet-shop-code-switch",
    title: "Phone & Internet Trouble in Algiers",
    setting: "Inside a bustling phone-repair and top-up shop near Place Audin.",
    difficulty: 3,
    objective: "Handle real Algiers Arabic-French code-switching naturally (شَارْجِيت, كْرِيدِي, لَاكُونِيكْسْيُون, رِيزُو, شَارْجُور, كَابْل).",
    roleplayPrompt:
      "You run a phone repair and mobile credit shop in Algiers Centre, speaking authentic Algiers Darja blended naturally with everyday French tech terms.",
    vocabFocus: ["شَارْجِيت", "لَاكُونِيكْسْيُون", "رِيزُو", "كْرِيدِي", "الشَّارْجُور", "لَاكَارْت سِيم"],
    sortOrder: 18,
    turns: [
      npc(
        "t1",
        "Technicien",
        "السَّلَام خُويَا، مَرْحْبَا بِيك! وَاش الْمُشْكِل ف التِّلِيفُون تَاعَك؟",
        "ssalam khouya, mar7ba bik! wach lmouchkil f ttilifoun ta3ek?",
        "Peace brother, welcome! What's the issue with your phone?"
      ),
      user(
        "t2",
        "شَارْجِيت كْرِيدِي الصَّبَاح، بَصَّح لَاكُونِيكْسْيُون مَا حَبَّتْش تَمْشِي!",
        "charjit kridi SSba7, bassa7 lakouniksyoun ma 7abbetch temchi!",
        "I topped up credit this morning, but the internet refuses to work!",
        [
          c("c1", "شَارْجِيت كْرِيدِي الصَّبَاح، بَصَّح لَاكُونِيكْسْيُون مَا حَبَّتْش تَمْشِي!", "charjit kridi SSba7, bassa7 lakouniksyoun ma 7abbetch temchi!", "I topped up credit this morning, but the internet refuses to work!", true, "Indistinguishable from a real Algiers counter! مَا حَبَّتْش تَمْشِي ('it wouldn't work')!", "t3a"),
          c("c2", "التِّلِيفُون مَا رَاهُوش يْشَارْجِي قَاع — يُمْكِن الشَّارْجُور تْفَسَّد!", "ttilifoun ma rahouch ycharji ga3 — yemken chcharjour tfessed!", "The phone isn't charging at all — maybe the charger broke!", false, "Smooth hardware branch with قَاع + يُمْكِن!", "t3b"),
          c("c3", "الرِّيزُو مَبْلُوكِي وَلَّا مَا عَرَفْتْش وَاش صْرَا فِيه.", "rrizou mablouki wella ma 3raftch wach Sra fih.", "The signal is blocked or I didn't know what happened to it.", false, "Natural Algiers French participle مَبْلُوكِي! Let the tech diagnose.", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Technicien",
        "آهْ، هَاتْلِي نْشُوف! فَعَّلْت لُوفْر وَلَّا خَلِّيت الكْرِيدِي نُورْمَال؟",
        "ah, hatli nchouf! fa33alt l'oufr wella khallit lkridi nourmal?",
        "Oh, hand it here let me check! Did you activate the data bundle or leave regular credit?"
      ),
      user(
        "t4a",
        "لَا، شَارْجِيت فْلِيكْسِي بَصَّح نْسِيت نَأَكْتِيفِي لَا كَاطْر جِي!",
        "la, charjit fliksi bassa7 nsit n'aktivi la kaTr ji!",
        "No, I got flexy credit but forgot to activate 4G!",
        [
          c("c1", "لَا، شَارْجِيت فْلِيكْسِي بَصَّح نْسِيت نَأَكْتِيفِي لَا كَاطْر جِي!", "la, charjit fliksi bassa7 nsit n'aktivi la kaTr ji!", "No, I got flexy credit but forgot to activate 4G!", true, "Peak Algiers authenticity: فْلِيكْسِي (prepaid top-up) + نَأَكْتِيفِي!", "t5"),
          c("c2", "مَا عَرَفْتْش كِيفَاش نْدِير لُوفْر — عَاوْنِّي تْعَيَّش!", "ma 3raftch kifach ndir l'oufr — 3awenni t3ayyech!", "I didn't know how to do the bundle — help me please!", false, "Natural everyday request using عَاوْنِّي + Algiers تْعَيَّش!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Technicien",
        "جَرَّبُولِي بْهَاذ الْكَابْل أُورِيجِينَال... إِيه، رَاهُو يْشَارْجِي مْلِيح!",
        "jerrebouli b had lkabl ourijinal... ih, rahou ycharji mli7!",
        "Try it with this original cable... yep, it's charging normally!"
      ),
      user(
        "t4b",
        "الْحَمْدُ لِلَّه مَاشِي التِّلِيفُون! شْحَال يَدِير الْكَابْل لِّي مْلِيح؟",
        "l7amdoullah machi ttilifoun! ch7al ydir lkabl lli mli7?",
        "Thank God it's not the phone! How much is a good cable?",
        [
          c("c1", "الْحَمْدُ لِلَّه مَاشِي التِّلِيفُون! شْحَال يَدِير الْكَابْل لِّي مْلِيح؟", "l7amdoullah machi ttilifoun! ch7al ydir lkabl lli mli7?", "Thank God it's not the phone! How much is a good cable?", true, "So Algiers! شْحَال يَدِير ('how much does it cost') + لِّي مْلِيح!", "t5"),
          c("c2", "هَايْل، أَعْطِينِي كَابْل جْدِيد لِّي يَدُوم بَزَّاف دِير مْزِيَّة.", "hayel, a3Tini kabl jdid lli ydoum bezzaf dir mziya.", "Awesome, give me a new cable that lasts a long time please.", false, "Great relative clause لِّي يَدُوم + Algiers دِير مْزِيَّة!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Technicien",
        "بَالَاك لَاكَارْت سِيم تْحَرْكَت! نْحَلْهَا وَنْشُوفْلَك دُرْك.",
        "balak lakart sim t7arket! n7allha w nchouflek dourk.",
        "Maybe the SIM card shifted! Let me open it and check for you right now."
      ),
      user(
        "t4c",
        "صَافِي، خَاطَر رَانِي نْرِيفِيزِي لْإِكْزَامَان وَمَا نَقْدَرْش نَبْقَى بْلَا وِيفِي!",
        "safi, khater rani nrivizi l'ikzaman w ma ne9derch neb9a bla wifi!",
        "Great, because I'm revising for my exam and can't stay without Wi-Fi!",
        [
          c("c1", "صَافِي، خَاطَر رَانِي نْرِيفِيزِي لْإِكْزَامَان وَمَا نَقْدَرْش نَبْقَى بْلَا وِيفِي!", "safi, khater rani nrivizi l'ikzaman w ma ne9derch neb9a bla wifi!", "Great, because I'm revising for my exam and can't stay without Wi-Fi!", true, "Total Algiers uni student sentence: نْرِيفِيزِي لْإِكْزَامَان!", "t5"),
          c("c2", "مَاكَايْنْش مُشْكِل، لَازَم غِير يَرْجَع الرِّيزُو الْيُوم.", "makaynch mouchkil, lazem ghir yerja3 rrizou lyoum.", "No problem, the signal just needs to come back today.", false, "Crisp and calm under tech stress!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Technicien",
        "فْوَالَا صَافِي تْرِيقْلَت! تَحَبّ نْزِيدْلَك شَارْج كْرِيدِي وَلَّا صَافِي؟",
        "vwala safi triglet! t7ebb nzidlek charj kridi wella safi?",
        "Voilà, sorted! Want me to add credit top-up or are you all set?"
      ),
      user(
        "t6",
        "نْجَرَّبُو قُدَّامَك دُرْك بَاش نْتَأَكَّد، وَمِنْ بَعْد نْخَلَّصَك!",
        "njerrebou 9oudamek dourk bach net'ekked, w men ba3d nkhalleSek!",
        "Let me test it in front of you right now to be sure, then I'll pay you!",
        [
          c("c1", "نْجَرَّبُو قُدَّامَك دُرْك بَاش نْتَأَكَّد، وَمِنْ بَعْد نْخَلَّصَك!", "njerrebou 9oudamek dourk bach net'ekked, w men ba3d nkhalleSek!", "Let me test it in front of you right now to be sure, then I'll pay you!", true, "Street-smart Algiers phrasing: م. نْجَرَّبُو (for the phone/cable) + بَاش نْتَأَكَّد + نْخَلَّصَك!", "t7a"),
          c("c2", "شْحَال لَازَم نْخَلَّصَك؟ وَعْلَى قَدَّاش تَسَكْرُو كِي نْرْجَع؟", "ch7al lazem nkhalleSek? w 3la 9eddach tsekrou ki nerja3?", "How much do I owe you? And what time do you close if I come back?", false, "Super practical errand branch with تَسَكْرُو!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Technicien",
        "خُذ رَاحْتَك خُويَا، شُوف الكُونِيكْسْيُون كِيفَاش تَجْرِي!",
        "khoud ra7tek khouya, chouf lkouniksyoun kifach tejri!",
        "Take your time brother, look how fast the connection flies!"
      ),
      user(
        "t8a",
        "وَلَّه غِير رَاهِي هَايْلَة! شْحَال كُلّ شِي خُويَا؟",
        "wellah ghir rahi hayla! ch7al koul chi khouya?",
        "Honestly it's flying! How much is everything brother?",
        [
          c("c1", "وَلَّه غِير رَاهِي هَايْلَة! شْحَال كُلّ شِي خُويَا؟", "wellah ghir rahi hayla! ch7al koul chi khouya?", "Honestly it's flying! How much is everything brother?", true, "Clean feminine رَاهِي هَايْلَة matching لَاكُونِيكْسْيُون!", "t9"),
          c("c2", "هَايْلَة، يَعْطِيك الصَّحَّة! هَاك دْرَاهْمَك.", "hayla, ya3Tik ssa77a! hak drahmek.", "Awesome, bless you! Here's your money.", false, "Natural Algiers payment phrase with هَاك!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Technicien",
        "نْسَكْرُو عْلَى الثَّمَانْيَة — إِلَى صْرَا كَاش مُشْكِل أَرْوَاح الصَّبَاح!",
        "nsekrou 3la tthmenya — ila Sra kach mouchkil arwa7 SSba7!",
        "We close at eight — if any issue happens just swing by tomorrow morning!"
      ),
      user(
        "t8b",
        "صَافِي، إِنْ شَاءَ اللَّه مَا نَسْحَقْش نْرْجَع! يَعْطِيك الصَّحَّة.",
        "safi, nchallah ma nes7a9ch nerja3! ya3Tik ssa77a.",
        "Deal, God willing I won't need to come back! Bless you.",
        [
          c("c1", "صَافِي، إِنْ شَاءَ اللَّه مَا نَسْحَقْش نْرْجَع! يَعْطِيك الصَّحَّة.", "safi, nchallah ma nes7a9ch nerja3! ya3Tik ssa77a.", "Deal, God willing I won't need to come back! Bless you.", true, "Funny and super authentic: مَا نَسْحَقْش نْرْجَع!", "t9"),
          c("c2", "صَحِّيت، خَلِّي عَنْدِي نُومِيرُوك إِلَى حَبِّيت نْعَيَّطْلَك!", "sa77it, khalli 3andi noumirouk ila 7abbit n3ayyeTlek!", "Thanks, let me keep your number if I need to call you!", false, "Smooth Algiers French loan نُومِيرُوك!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Technicien",
        "بْلَا مَزِيَّة خُويَا، رَبِّي يْعَاوْنَك فِي لْإِكْزَامَان تَاعَك!",
        "bla mziya khouya, rabbi y3awnek f l'ikzaman ta3ek!",
        "No problem at all bro, may God help you in your exam!"
      ),
      user(
        "t10",
        "آمِين رَبِّي يْخَلِّيك، إِنْ شَاءَ اللَّه نْجِيبُو مْلِيح! نَهَارَك مَبْرُوك.",
        "amin rabbi ykhallik, nchallah njibou mli7! nharek mebrouk.",
        "Amen God keep you, hopefully I'll crush it! Have a blessed day.",
        [
          c("c1", "آمِين رَبِّي يْخَلِّيك، إِنْ شَاءَ اللَّه نْجِيبُو مْلِيح! نَهَارَك مَبْرُوك.", "amin rabbi ykhallik, nchallah njibou mli7! nharek mebrouk.", "Amen God keep you, hopefully I'll crush it! Have a blessed day.", true, "Gold-standard Algiers prayer exchange: آمِين رَبِّي يْخَلِّيك + نَهَارَك مَبْرُوك!"),
          c("c2", "يَعْطِيك الصَّحَّة خُويَا، تَبْقَى عَلَى خِير!", "ya3Tik ssa77a khouya, teb9a 3la khir!", "Bless you bro, take care!", false, "Warm and accurate sign-off!"),
          c("c3", "عَفْوًا، بَاسْلَامَة.", "3afwan, bsalama.", "You're welcome, bye.", false, "عَفْوًا means 'you're welcome' — reply to رَبِّي يْعَاوْنَك with آمِين / رَبِّي يْخَلِّيك!"),
        ]
      ),
    ],
  },

  // 19. Unit 21 — Housing & errands (leaking sink / electricity cut)
  {
    id: "algerian-sc19",
    dialectId: "algerian",
    unitId: "algerian-u21",
    slug: "calling-landlord-leak-power",
    title: "Calling Your Landlord About a Leak",
    setting: "An urgent phone call to your Algiers landlord, Si Mourad, from your Kouba apartment.",
    difficulty: 3,
    objective: "Report home emergencies clearly using السَّبَالَة, التِّرِيسِيتِي, حَلّ, سَكَّر, لْبْلُومْبِي, and لَكْرَا.",
    roleplayPrompt:
      "You are Si Mourad, a polite older Algiers landlord dealing calmly with an apartment repair call in pure Darja.",
    vocabFocus: ["السَّبَالَة", "التِّرِيسِيتِي", "تْقَطَّر", "سَكَّر", "لْبْلُومْبِي", "الْكْرَا"],
    sortOrder: 19,
    turns: [
      npc(
        "t1",
        "Si Mourad",
        "أَلُو السَّلَام وْلِيدِي، كِيفَاش رَاك؟ عَنْدَك مُشْكِل فِي الدَّار؟",
        "alou ssalam wlidi, kifach rak? 3andek mouchkil f ddar?",
        "Hello peace my son, how are you? Do you have an issue in the flat?"
      ),
      user(
        "t2",
        "السَّلَام عَمِّي مُرَاد، السَّبَالَة تَاع الْكُوزِينَة رَاهِي تْقَطَّر بَزَّاف!",
        "ssalam 3ammi mourad, ssabala ta3 lkouzina rahi t9aTTer bezzaf!",
        "Peace uncle Mourad, the kitchen sink tap is leaking a lot!",
        [
          c("c1", "السَّلَام عَمِّي مُرَاد، السَّبَالَة تَاع الْكُوزِينَة رَاهِي تْقَطَّر بَزَّاف!", "ssalam 3ammi mourad, ssabala ta3 lkouzina rahi t9aTTer bezzaf!", "Peace uncle Mourad, the kitchen sink tap is leaking a lot!", true, "Respectful عَمِّي مُرَاد + Algiers السَّبَالَة + رَاهِي تْقَطَّر!", "t3a"),
          c("c2", "سْمَحْلِي عَمِّي، التِّرِيسِيتِي طَاحَت فِي نُصّ الدَّار مِن الصَّبَاح!", "sma7li 3ammi, ttrisiti Ta7et f nouSS ddar men SSba7!", "Sorry uncle, electricity went out in half the flat since morning!", false, "Pure Algiers power-cut phrasing: التِّرِيسِيتِي طَاحَت!", "t3b"),
          c("c3", "عَمِّي مُرَاد، الدَّار فِيهَا الْمَا — مَا عَرَفْتْش وِين نْسَكَّرُه!", "3ammi mourad, ddar fiha lma — ma 3raftch win nsekkerou!", "Uncle Mourad, there's water in the flat — I didn't know where to shut it off!", false, "Realistic panic branch! Watch Si Mourad walk you through shutting the valve.", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Si Mourad",
        "يَا رَبِّي! سَكَّر الفَان الْكْبِيرَة لِّي تَحْت السَّبَالَة دُرْك، وْمَا تْحَلْهَاش!",
        "ya rabbi! sekker lvan lkbira lli ta7t ssabala dourk, w ma t7allhach!",
        "Oh dear! Shut off the big valve under the sink right now, and don't open it!"
      ),
      user(
        "t4a",
        "صَافِي، سَكَّرْتْهَا دُرْك! وَمَاعْلَابَالِيش وَقْتَاش يْجِي لْبْلُومْبِي.",
        "safi, sekkert'ha dourk! w ma 3labalich wa9tach yji lbloumbi.",
        "Okay, I closed it right now! And I don't know when the plumber's coming.",
        [
          c("c1", "صَافِي، سَكَّرْتْهَا دُرْك! وَمَاعْلَابَالِيش وَقْتَاش يْجِي لْبْلُومْبِي.", "safi, sekkert'ha dourk! w ma 3labalich wa9tach yji lbloumbi.", "Okay, I closed it right now! And I don't know when the plumber's coming.", true, "Killer Algiers bonus idiom: مَاعْلَابَالِيش ('I have no idea') + سَكَّرْتْهَا!", "t5"),
          c("c2", "شُفْت كُلّ شِي وَغْلَقْت السَّبَالَة مْلِيح — بَصَّح لَازَم تْتْصَلَّح الْيُوم.", "chouft koul chi w ghla9t ssabala mli7 — bassa7 lazem tetSella7 lyoum.", "I checked everything and shut the tap well — though it has to be fixed today.", false, "Natural synonym غْلَقْت alongside سَكَّرْتْهَا!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Si Mourad",
        "شُوف الدِيجُونْكْتُور قُدَّام الْبَاب — كِي يْطِيح لَازَم تْطَلْعُه بْيَدَّك.",
        "chouf ddijounktour 9oudam lbab — ki yTi7 lazem tTall3ou b yeddek.",
        "Check the breaker box by the door — when it trips you have to flip it up."
      ),
      user(
        "t4b",
        "طَلَّعْتُه مَرَّتَيْن وَيْعَاوَد يْطِيح، لَازَمْلْنَا إِيلِكْتْرِيسْيَان!",
        "Talla3tou merrtayn w y3awed yTi7, lazemlna iliktrisiyan!",
        "I flipped it up twice and it trips again, we need an electrician!",
        [
          c("c1", "طَلَّعْتُه مَرَّتَيْن وَيْعَاوَد يْطِيح، لَازَمْلْنَا إِيلِكْتْرِيسْيَان!", "Talla3tou merrtayn w y3awed yTi7, lazemlna iliktrisiyan!", "I flipped it up twice and it trips again, we need an electrician!", true, "Pure Algiers household fluency: يْعَاوَد يْطِيح + لَازَمْلْنَا!", "t5"),
          c("c2", "مَا قْدَرْتْش نْشَعَّل الضَّوّ فِي الْبِيت وَالكُوزِينَة، عَيَّطْلُه يْعَيِّشَك!", "ma 9dertch ncha33el DDaw f lbit w lkouzina, 3ayyeTlou y3ayychek!", "I couldn't turn on the light in the room and kitchen, call him please!", false, "Clean housing vocab (نْشَعَّل الضَّوّ) + عَيَّطْلُه يْعَيِّشَك!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Si Mourad",
        "مَا تْخَفْش وْلِيدِي! ادْخُل لَلْكُولْوَار، تْلْقَى الرُّوبِينِي الْكْبِير عْلَى لِيمِين — دَوْرُه!",
        "ma tkhafch wlidi! edkhoul l lkoulwar, tel9a rroubini lkbir 3la limin — dawrou!",
        "Don't panic my son! Go into the hallway, you'll find the main valve on the right — turn it!"
      ),
      user(
        "t4c",
        "آهْ لْقِيتُه! دَوَرْتُه وَحْبَس الْمَا الْحَمْدُ لِلَّه!",
        "ah l9itou! dawartou w 7bes lma l7amdoullah!",
        "Ah I found it! I turned it and the water stopped thank God!",
        [
          c("c1", "آهْ لْقِيتُه! دَوَرْتُه وَحْبَس الْمَا الْحَمْدُ لِلَّه!", "ah l9itou! dawartou w 7bes lma l7amdoullah!", "Ah I found it! I turned it and the water stopped thank God!", true, "Crisis averted in smooth A2 Darja: لْقِيتُه + دَوَرْتُه + حْبَس الْمَا!", "t5"),
          c("c2", "الْحَمْدُ لِلَّه، دُرْك سَكَّرْتُه — عَاوْنِّي بْلْبْلُومْبِي دِير مْزِيَّة!", "l7amdoullah, dourk sekkertou — 3awenni b lbloumbi dir mziya!", "Thank God, I shut it off now — help me with the plumber please!", false, "Polite and direct with Algiers دِير مْزِيَّة!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Si Mourad",
        "هَايْل! عَنْدِي بْلُومْبِي يَسْكُن قْرِيب، نْعَيَّطْلُه وَلَّا تْعَرَف وَاحَد نْتَا؟",
        "hayel! 3andi bloumbi yeskoun 9rib, n3ayyeTlou wella ta3ref wa7ed nta?",
        "Great! I have a plumber who lives nearby, shall I call him or do you know one?"
      ),
      user(
        "t6",
        "عَيَّطْلُه نْتَا عَمِّي، وَكِي يْكَمَّل نَخَلْصُوه وَلَّا تْنَقَّص السُّومَة مْن الْكْرَا؟",
        "3ayyeTlou nta 3ammi, w ki ykemmel nkhallsouh wella tna99eS ssouma mel kra?",
        "You call him uncle, and when he finishes do we pay him or deduct the cost from rent?",
        [
          c("c1", "عَيَّطْلُه نْتَا عَمِّي، وَكِي يْكَمَّل نَخَلْصُوه وَلَّا تْنَقَّص السُّومَة مْن الْكْرَا؟", "3ayyeTlou nta 3ammi, w ki ykemmel nkhallsouh wella tna99eS ssouma mel kra?", "You call him uncle, and when he finishes do we pay him or deduct the cost from rent?", true, "Spot-on tenant negotiation in Darja: نَخَلْصُوه / تْنَقَّص السُّومَة مْن الْكْرَا!", "t7a"),
          c("c2", "جَارِي يَعْرَف بْلُومْبِي هَايْل وَثِقَة، خَلِّي نْعَيَّطْلُه وَنَبْعَتْلَك السُّومَة دُرْك!", "jari ya3ref bloumbi hayel w thi9a, khalli n3ayyeTlou w neb3atlek ssouma dourk!", "My neighbor knows a great, reliable plumber, let me call him and send you the price now!", false, "Proactive neighbor-network branch!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Si Mourad",
        "مَا تْخَمَّمْش وْلِيدِي، أَنَا نْخَلَّصُه دِيرِيكْت — الْحَاجَة لِّي ف الدَّار عَلِيَّا.",
        "ma tkhammemch wlidi, ana nkhallSou direkt — l7aja lli f ddar 3liya.",
        "Don't worry my son, I'll pay him directly — house repairs are on me."
      ),
      user(
        "t8a",
        "يَعْطِيك الصَّحَّة عَمِّي مُرَاد، رَانِي قَاعَد فِي الدَّار حَتَّى لَلْخَمْسَة.",
        "ya3Tik ssa77a 3ammi mourad, rani 9a3ed f ddar 7etta l lkhamsa.",
        "Bless you uncle Mourad, I'm staying home until five.",
        [
          c("c1", "يَعْطِيك الصَّحَّة عَمِّي مُرَاد، رَانِي قَاعَد فِي الدَّار حَتَّى لَلْخَمْسَة.", "ya3Tik ssa77a 3ammi mourad, rani 9a3ed f ddar 7etta l lkhamsa.", "Bless you uncle Mourad, I'm staying home until five.", true, "Super natural رَانِي قَاعَد ('I'm staying around') + حَتَّى لْـ!", "t9"),
          c("c2", "رَبِّي يْخَلِّيك عَمِّي، عَيَّطْلِي قْبَل مَا يَجِي بَاش نْحَلّ لُه الْبَاب دِيرِيكْت!", "rabbi ykhallik 3ammi, 3ayyeTli 9bel ma yji bach n7all lou lbab direkt!", "God keep you uncle, call me before he comes so I can open the door right away!", false, "Clean singular نْحَلّ لُه ('I open for him') + عَيَّطْلِي!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Si Mourad",
        "هَايْل، قُلُّو يَبْعَتْلِي الفَاكْتُور وْمْن الْكْرَا تَاع الشَّهْر الْجَاي نَنْقَصُوهَا!",
        "hayel, 9oullou yeb3atli lfaktour w mel kra ta3 cchhar ljay nen9Souha!",
        "Great, tell him to send me the invoice and we'll deduct it from next month's rent!"
      ),
      user(
        "t8b",
        "صَافِي، دُرْك نْعَيَّطْلُه وَنَبْعَتْلَك الْوَرْقَة فِي وَاتْسَاب!",
        "safi, dourk n3ayyeTlou w neb3atlek lwar9a f watsab!",
        "Deal, I'll call him now and send you the receipt on WhatsApp!",
        [
          c("c1", "صَافِي، دُرْك نْعَيَّطْلُه وَنَبْعَتْلَك الْوَرْقَة فِي وَاتْسَاب!", "safi, dourk n3ayyeTlou w neb3atlek lwar9a f watsab!", "Deal, I'll call him now and send you the receipt on WhatsApp!", true, "Clean double indirect-verb sequence: نْعَيَّطْلُه + نَبْعَتْلَك!", "t9"),
          c("c2", "مُتَّفْقِين عَمِّي مُرَاد، يَعْطِيك الصَّحَّة بَزَّاف عَلَى تَعَاوُنَك مْعَايَا!", "mouttaf9in 3ammi mourad, ya3Tik ssa77a bezzaf 3la ta3awnek m3aya!", "Agreed uncle Mourad, thank you so much for cooperating with me!", false, "Very polite and warm!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Si Mourad",
        "بَارَك اللَّه فِيك وْلِيدِي، كِي يَخْرُج قُلِّي وَاش دَار!",
        "barak llah fik wlidi, ki yakhrouj 9oulli wach dar!",
        "God bless you my son, when he leaves tell me what he did!"
      ),
      user(
        "t10",
        "إِيه أَكِيد عَمِّي، نْعَيَّطْلَك دِيرِيكْت! تَبْقَى عَلَى خِير.",
        "ih akid 3ammi, n3ayyeTlek direkt! teb9a 3la khir.",
        "Yes of course uncle, I'll call you straight away! Take care.",
        [
          c("c1", "إِيه أَكِيد عَمِّي، نْعَيَّطْلَك دِيرِيكْت! تَبْقَى عَلَى خِير.", "ih akid 3ammi, n3ayyeTlek direkt! teb9a 3la khir.", "Yes of course uncle, I'll call you straight away! Take care.", true, "Flawless Algiers register with an older landlord!"),
          c("c2", "وَفِيك بَارَك اللَّه عَمِّي مُرَاد، نَبْعَتْلَك مِيسَاج كِي يْكَمَّل كُلّ شِي!", "w fik barak llah 3ammi mourad, neb3atlek misaj ki ykemmel koul chi!", "And blessings to you uncle Mourad, I'll text you when he finishes everything!", false, "Bonus: وَفِيك بَارَك اللَّه is the exact classic reply to بَارَك اللَّه فِيك!"),
          c("c3", "أُوكِي بَاي.", "ouki bay.", "Okay bye.", false, "Way too casual for an older Algiers landlord like Si Mourad — use تَبْقَى عَلَى خِير!"),
        ]
      ),
    ],
  },

  // 20. Unit 22 — Etiquette, humor & warm idioms (mint tea banter with family)
  {
    id: "algerian-sc20",
    dialectId: "algerian",
    unitId: "algerian-u22",
    slug: "mint-tea-banter-family-host",
    title: "Mint Tea & Banter With a Friend's Family",
    setting: "An afternoon terrace tea at your friend Ryad's parents' home in El Biar — warm jokes, sweets, and unstoppable hospitality.",
    difficulty: 3,
    objective: "Master classic Algiers blessing loops, gentle humor, and polite refusal idioms (رَبِّي يْخَلِّيك, يْعَيَّشَك, خُذ رَاحْتَك, عْلَى رَاسِي).",
    roleplayPrompt:
      "You are Hajja Noura, Ryad's hilarious, big-hearted Algiers grandmother insisting a guest drink a third glass of mint tea and eat more makrout.",
    vocabFocus: ["يْعَيَّشَك", "رَبِّي يْخَلِّيك", "عْلَى رَاسِي", "مَقْرُوط", "شَبْعَان", "بَارَك اللَّه فِيك"],
    sortOrder: 20,
    turns: [
      npc(
        "t1",
        "Hajja Noura",
        "مَرْحْبَا بْوْلِيدِي! أَقْعَد خُذ رَاحْتَك — الأَتَاي بِالنَّعْنَاع وَالْمَقْرُوط رَاهُم وَاجْدِين!",
        "mar7ba b wlidi! a93ed khoud ra7tek — latay b nna3na3 w lma9rouT rahoum wajdin!",
        "Welcome my son! Sit, make yourself at home — mint tea and makrout are ready!"
      ),
      user(
        "t2",
        "رَبِّي يْخَلِّيك يَا الْحَاجَّة، عْلَى رَاسِي وَعَيْنِيَّا! رِيحَة الأَتَاي تْشَهِّي!",
        "rabbi ykhallik ya l7ajja, 3la rasi w 3ayniya! ri7et latay tchahhi!",
        "May God keep you Hajja, with all pleasure! The tea smells incredible!",
        [
          c("c1", "رَبِّي يْخَلِّيك يَا الْحَاجَّة، عْلَى رَاسِي وَعَيْنِيَّا! رِيحَة الأَتَاي تْشَهِّي!", "rabbi ykhallik ya l7ajja, 3la rasi w 3ayniya! ri7et latay tchahhi!", "May God keep you Hajja, with all pleasure! The tea smells incredible!", true, "Absolute heart-melter! يَا الْحَاجَّة + عْلَى رَاسِي + تْشَهِّي!", "t3a"),
          c("c2", "يْعَيَّشَك خَالْتِي! بَصَّح عْلَى بَالِي مَا تْخَلِّينِيش نَخْرُج بْلَا ثْلَاثَة كِيسَان!", "y3aychek khalti! bassa7 3la bali ma tkhallinich nakhrouj bla tlata kisan!", "Bless you auntie! Though I know you won't let me leave without three glasses!", false, "Cheeky Algerian grandma humor — she's going to LOVE this!", "t3b"),
          c("c3", "صَحَّا، بَصَّح مَا نَحَبّْش الْحَلْوَة بَزَّاف.", "sa77a, bassa7 ma n7ebbch l7alwa bezzaf.", "Thanks, though I don't like sweets much.", false, "Bold move in front of Hajja Noura — brace for affectionate scolding!", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Hajja Noura",
        "هَادَا هُوَّ الْكَلَام الْمْلِيح! رَبِّي يَحَفْظَك، ذُوق الْمَقْرُوط — دَرْتُه بْيَدِّي الصَّبَاح!",
        "hada houwa lklam lmli7! rabbi y7afDek, dhou9 lma9rouT — dertou b yeddi SSba7!",
        "Now that's sweet talk! God protect you, try the makrout — I made it myself this morning!"
      ),
      user(
        "t4a",
        "بِسْمِ اللَّه! وَلَّه غِير ذَايَب فِي الْفُم، يَعْطِيك الصَّحَّة يَا الْحَاجَّة!",
        "bismillah! wellah ghir dhayeb f lfoumm, ya3Tik ssa77a ya l7ajja!",
        "Bismillah! Honestly it melts in the mouth, bless you Hajja!",
        [
          c("c1", "بِسْمِ اللَّه! وَلَّه غِير ذَايَب فِي الْفُم، يَعْطِيك الصَّحَّة يَا الْحَاجَّة!", "bismillah! wellah ghir dhayeb f lfoumm, ya3Tik ssa77a ya l7ajja!", "Bismillah! Honestly it melts in the mouth, bless you Hajja!", true, "Native-level food compliment: ذَايَب فِي الْفُم ('melts in the mouth')!", "t5"),
          c("c2", "بْنِين بَزَّاف يَا الْحَاجَّة، عْطِينِي السِّرّ تَاع الْعَسَل وَالسْمِيد رَبِّي يْخَلِّيك!", "bnin bezzaf ya l7ajja, 3Tini ssirr ta3 l3asel w ssmid rabbi ykhallik!", "So delicious Hajja, give me the honey and semolina secret God keep you!", false, "She'll talk about semolina and honey for an hour — pure gold!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Hajja Noura",
        "هَاهَا! وَاش قَالْلَك رِيَاض؟ عَنْدِي قَانُون: الْكَاس الأَوَّل بَالْمَحَبَّة، الزَّاوَج لَازَم، وَالثَّالَث بَاش تَرْضَى الْحَاجَّة!",
        "haha! wach 9allek riyaD? 3andi 9anoun: lkas l'awwel b lm7abba, zzawej lazem, w tthaleth bach terDa l7ajja!",
        "Haha! Did Ryad warn you? I have a rule: glass one is with love, two is mandatory, and three is to keep Hajja happy!"
      ),
      user(
        "t4b",
        "صَافِي سَلَّمْت! رَانِي قَابَل قَانُونَك يَا الْحَاجَّة!",
        "safi sellemt! rani 9abel 9anounek ya l7ajja!",
        "Alright I surrender! I accept your law Hajja!",
        [
          c("c1", "صَافِي سَلَّمْت! رَانِي قَابَل قَانُونَك يَا الْحَاجَّة!", "safi sellemt! rani 9abel 9anounek ya l7ajja!", "Alright I surrender! I accept your law Hajja!", true, "Top-tier Algiers banter! رَانِي قَابَل ('I accept') + humor!", "t5"),
          c("c2", "بَصَّح مْعَا الْمَقْرُوط لَازَمْلِي نَمْشِي عْشْرَة كِيلُو غُدْوَا!", "bassa7 m3a lma9rouT lazemli nemchi 3achra kilou ghoudwa!", "Though with the makrout I'll have to walk ten kilos tomorrow!", false, "Playful modal لَازَمْلِي — instant laughs at the table!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Hajja Noura",
        "آهْ يَا وْلِيدِي مَا تْحْشَمْش! فِي الدْزَايَر الْمَقْرُوط مَاشِي حَلْوَة — رَاهُو تَرْبِيَة!",
        "ah ya wlidi ma t7chemch! f ddzayer lma9rouT machi 7alwa — rahou tarbiya!",
        "Oh my son don't be shy! In Algiers makrout isn't a sweet — it's upbringing!"
      ),
      user(
        "t4c",
        "هَاهَا حَقَّك عَلِيَّا، نْذُوق وَحْدَة لْخَاطْرَك يَا الْحَاجَّة!",
        "haha 7a99ek 3liya, ndhou9 wa7da l khaTrek ya l7ajja!",
        "Haha you win, I'll taste one just for you Hajja!",
        [
          c("c1", "هَاهَا حَقَّك عَلِيَّا، نْذُوق وَحْدَة لْخَاطْرَك يَا الْحَاجَّة!", "haha 7a99ek 3liya, ndhou9 wa7da l khaTrek ya l7ajja!", "Haha you win, I'll taste one just for you Hajja!", true, "Magical Algiers idiom: لْخَاطْرَك ('for your sake / to please you')!", "t5"),
          c("c2", "سْمَحْلِي، مَاشِي قَصْدِي — هَانِي كْلِيت وَحْدَة وَوَلَّه بْنِينَة!", "sma7li, machi 9aSdi — hani klit wa7da w wellah bnina!", "Sorry, I didn't mean it — here I ate one and honestly it's tasty!", false, "Smooth recovery using مَاشِي قَصْدِي + هَانِي!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Hajja Noura",
        "وَالدَّارْجَة تَاعَك مَا شَاءَ اللَّه! وِين تْعَلَّمْت تَهْدَر هَكَّا مْلِيح؟",
        "w ddarja ta3ek machallah! win t3allemt tehder hekka mli7?",
        "And your Darja — ma sha Allah! Where did you learn to speak this well?"
      ),
      user(
        "t6",
        "رَبِّي يْخَلِّيك! نَسْمَع وَنْهْدَر مْعَا رِيَاض وَالْجْمَاعَة كُلّ يُوم.",
        "rabbi ykhallik! nesma3 w nehder m3a riyaD w ljma3a koul youm.",
        "God keep you! I listen and talk with Ryad and the crew every day.",
        [
          c("c1", "رَبِّي يْخَلِّيك! نَسْمَع وَنْهْدَر مْعَا رِيَاض وَالْجْمَاعَة كُلّ يُوم.", "rabbi ykhallik! nesma3 w nehder m3a riyaD w ljma3a koul youm.", "God keep you! I listen and talk with Ryad and the crew every day.", true, "Humble, natural Algiers reply to مَا شَاءَ اللَّه!", "t7a"),
          c("c2", "كُلّ يُوم نْرِيفِيزِي شْوِيَّة وَالْجَزَايْرِيِّين يْعَاوْنُونِي بَزَّاف!", "koul youm nrivizi chwiya w ljazayriyin y3awnouni bezzaf!", "Every day I revise a bit and Algerians help me a ton!", false, "Awesome combo: نْرِيفِيزِي + يْعَاوْنُونِي!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Hajja Noura",
        "أَيْوَاه، هَكْدَا تْتْعَلَّم! بَصَّح عْلَاش نْتَا سَاكِت، مَا زِدْتْش كَاس؟",
        "aywah, hekda tet3allem! bassa7 3lach nta saket, ma zedtch kas?",
        "Aha, that's how you learn! Though why are you quiet, didn't you take another glass?"
      ),
      user(
        "t8a",
        "وَلَّه الْحَمْدُ لِلَّه رَانِي شَبْعَان وَشْرَبْت زُوج — كَرْشِي مَا تَقْدَرْش تْزِيد!",
        "wellah l7amdoullah rani cheb3an w chrebt zouj — kerchi ma te9derch tzid!",
        "Honestly thank God I'm full and drank two — my stomach can't take more!",
        [
          c("c1", "وَلَّه الْحَمْدُ لِلَّه رَانِي شَبْعَان وَشْرَبْت زُوج — كَرْشِي مَا تَقْدَرْش تْزِيد!", "wellah l7amdoullah rani cheb3an w chrebt zouj — kerchi ma te9derch tzid!", "Honestly thank God I'm full and drank two — my stomach can't take more!", true, "Warm, funny, culturally spot-on refusal that makes the whole room laugh!", "t9"),
          c("c2", "صَافِي يْكْفِي الْحَمْدُ لِلَّه يَا الْحَاجَّة، دَايْمَا الْقَعْدَة تَاعْكُم مْحَلَّاة وَشَابَّة!", "safi yekfi l7amdoullah ya l7ajja, dayma l9a3da ta3koum m7alla w chabba!", "That's plenty thank God Hajja, your hangout is always so sweet and lovely!", false, "High-register warmth: دَايْمَا + الْقَعْدَة تَاعْكُم مْحَلَّاة!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Hajja Noura",
        "إِيه الدْزَايْرِيِّين قَلْبْهُم كْبِير! زِيد شْوِيَّة لْخَاطْر الدَّار — مَا تْكُونْش غْرِيب.",
        "ih ddzayriyin 9albhoum kbir! zid chwiya l khaTr ddar — ma tkounch ghrib.",
        "Yes Algerians have big hearts! Have a bit more for the house — don't be a stranger."
      ),
      user(
        "t8b",
        "مَا نْحَسّْش رُوحِي غْرِيب قَاع، دَارْكُم كِي دَارِي — بَارَك اللَّه فِيك!",
        "ma n7essch rou7i ghrib ga3, darkoum ki dari — barak llah fik!",
        "I don't feel like a stranger at all, your home feels like mine — blessings!",
        [
          c("c1", "مَا نْحَسّْش رُوحِي غْرِيب قَاع، دَارْكُم كِي دَارِي — بَارَك اللَّه فِيك!", "ma n7essch rou7i ghrib ga3, darkoum ki dari — barak llah fik!", "I don't feel like a stranger at all, your home feels like mine — blessings!", true, "10/10 Algerian hospitality fluency with كِي دَارِي ('just like my home')!", "t9"),
          c("c2", "صَافِي كِي دَارِي وَلَّه يَا الْحَاجَّة، كَرْشِي فَرْحَت قْبَل قَلْبِي الْيُوم!", "safi ki dari wellah ya l7ajja, kerchi fer7et 9bel 9albi lyoum!", "Totally like my own home honestly Hajja, my stomach smiled before my heart today!", false, "Pure comedy gold with كِي دَارِي!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Hajja Noura",
        "بَارَك اللَّه فِيك وْلِيدِي! سَلِّم عْلَى الْوَالِد وَالْوَالِدَة، وَعَاوَد زُورْنَا!",
        "barak llah fik wlidi! sellem 3la lwalid w lwalida, w 3awed zourna!",
        "God bless you my son! Say hi to your father and mother, and visit us again!"
      ),
      user(
        "t10",
        "وَفِيك بَارَك اللَّه يَا الْحَاجَّة، يَبْلَغ إِنْ شَاءَ اللَّه! تَبْقَاو عَلَى خِير!",
        "w fik barak llah ya l7ajja, yeblegh nchallah! teb9aw 3la khir!",
        "And blessings to you Hajja, will pass it on God willing! Take care everyone!",
        [
          c("c1", "وَفِيك بَارَك اللَّه يَا الْحَاجَّة، يَبْلَغ إِنْ شَاءَ اللَّه! تَبْقَاو عَلَى خِير!", "w fik barak llah ya l7ajja, yeblegh nchallah! teb9aw 3la khir!", "And blessings to you Hajja, will pass it on God willing! Take care everyone!", true, "Complete Algiers blessing symphony: وَفِيك بَارَك اللَّه + يَبْلَغ + plural تَبْقَاو!"),
          c("c2", "رَبِّي يْخَلِّيكُم كَامَل يَا الْحَاجَّة، نْجِي الْوِيكَاند الْجَاي وَنْجِيب الْحَلْوَة مْعَايَا!", "rabbi ykhallikoum kamel ya l7ajja, nji lweekend ljay w njib l7alwa m3aya!", "May God keep you all Hajja, I'll come next weekend and bring sweets with me!", false, "Spoken like a true Algiers adopted family member!"),
          c("c3", "شُكْرًا، تَبْقَى عَلَى خِير.", "choukran, teb9a 3la khir.", "Thanks, take care (sg. m.).", false, "Use plural تَبْقَاو عَلَى خِير when leaving a whole household!"),
        ]
      ),
    ],
  },

  // 21. Unit 23 — Full A2 Algiers street recap / café checkpoint interview
  {
    id: "algerian-sc21",
    dialectId: "algerian",
    unitId: "algerian-u23",
    slug: "a2-algiers-cafe-checkpoint",
    title: "A2 Algiers Terrace Recap Interview",
    setting: "A sunlit seafront terrace café with your friend Nawel celebrating your first full month living in Algiers.",
    difficulty: 4,
    objective: "Weave together all A2 Algiers tools: past + كَان, double clitics, modals, relatives/comparatives, French code-switching, and warm idioms.",
    roleplayPrompt:
      "You are Nawel interviewing a foreign friend in pure urban Algiers Darja about how their month in Algiers went — witty, encouraging, natural.",
    vocabFocus: ["كُنْت", "سَافَرْت", "بْعَتْهَالُه", "لَازَم", "أَحْسَن مِن", "نْرِيفِيزِي"],
    sortOrder: 21,
    turns: [
      npc(
        "t1",
        "Nawel",
        "بْصَحَّتَك شَهْر فِي الدْزَايَر! كِيفَاش فَاتَت هَاد الْمُدَّة مْعَاك؟",
        "bsa7tek chhar f ddzayer! kifach fatet had lmoudda m3ak?",
        "Congrats on a month in Algiers! How did this stretch go for you?"
      ),
      user(
        "t2",
        "اللَّه يْسَلَّمَك! فِي الأَوَّل كُنْت مْقَلَّق شْوِيَّة، بَصَّح دُرْك وَلَّيْت نَعْرَف نْدَبَّر رَاسِي!",
        "llah ysellmek! f l'awwel kount m9elle9 chwiya, bassa7 dourk wellit na3ref ndebber rasi!",
        "Thanks! At first I was a bit stressed, though now I know how to fend for myself!",
        [
          c("c1", "اللَّه يْسَلَّمَك! فِي الأَوَّل كُنْت مْقَلَّق شْوِيَّة، بَصَّح دُرْك وَلَّيْت نَعْرَف نْدَبَّر رَاسِي!", "llah ysellmek! f l'awwel kount m9elle9 chwiya, bassa7 dourk wellit na3ref ndebber rasi!", "Thanks! At first I was a bit stressed, though now I know how to fend for myself!", true, "Checkpoint perfection: كُنْت + وَلَّيْت + نْدَبَّر رَاسِي ('manage on my own')!", "t3a"),
          c("c2", "فَاتَت هَايْلَة! رَانِي نْرِيفِيزِي الدَّارْجَة كُلّ يُوم وَنَخْرُج مْعَا لِيكِيب.", "fatet hayla! rani nrivizi ddarja koul youm w nakhrouj m3a likip.", "It went awesome! I'm revising Darja every day and hanging out with the crew.", false, "Love the French-loan نْرِيفِيزِي + لِيكِيب ('the squad') routine branch!", "t3b"),
          c("c3", "الْحَقّ مَا كُنْتْش نَفْهَم السُّرْعَة، بَصَّح شْوِيَّة شْوِيَّة سَلَّكْت!", "l7a9 ma kountch nefhem ssour3a, bassa7 chwiya chwiya sellekt!", "Honestly I didn't understand the speed, though little by little I managed!", false, "Authentic Algiers past-progressive: مَا كُنْتْش نَفْهَم + سَلَّكْت!", "t3c"),
        ]
      ),
      npc(
        "t3a",
        "Nawel",
        "بْرَافُو! وَوَاش هِيَّ أَكْبَر غَلْبَة صْرَاتْلَك هَاد الشَّهْر — مَثَلًا ف الدَّار وَلَّا مْعَا التِّلِيفُون؟",
        "bravou! w wach hiya akbar ghalba Sratlek had cchhar — mathalan f ddar wella m3a ttilifoun?",
        "Bravo! And what was the biggest headache you had this month — like with the flat or phone?"
      ),
      user(
        "t4a",
        "السَّبَالَة قْعَدَت تْقَطَّر وَمَا عَرَفْتْش نْسَكَّرْهَا — بْعَتّ مِيسَاج لْجَارِي وَعَاوَنِّي!",
        "ssabala 93adet t9aTTer w ma 3raftch nsekkerha — b3att misaj l jari w 3awenni!",
        "The tap kept leaking and I didn't know how to shut it — I sent a text to my neighbor and he helped me!",
        [
          c("c1", "السَّبَالَة قْعَدَت تْقَطَّر وَمَا عَرَفْتْش نْسَكَّرْهَا — بْعَتّ مِيسَاج لْجَارِي وَعَاوَنِّي!", "ssabala 93adet t9aTTer w ma 3raftch nsekkerha — b3att misaj l jari w 3awenni!", "The tap kept leaking and I didn't know how to shut it — I sent a text to my neighbor and he helped me!", true, "Stacked A2 verbs: قْعَدَت تْقَطَّر + مَا عَرَفْتْش نْسَكَّرْهَا + بْعَتّ + عَاوَنِّي!", "t5"),
          c("c2", "شَارْجِيت فْلِيكْسِي وَبْعَتُّو غَلَط لْنُومِيرُو آخَر — ضْحَكْنَا بَزَّاف!", "charjit fliksi w b3attou ghalaT l noumirou akher — D7akna bezzaf!", "I topped up flexy and sent it by mistake to another number — we laughed tons!", false, "Hilarious Algiers classic with masculine clitic بْعَتُّو matching فْلِيكْسِي!", "t5"),
        ]
      ),
      npc(
        "t3b",
        "Nawel",
        "وَكِي تْهْدَر بْالدَّارْجَة ف الْقَهْوَة وَلَّا مْعَا مُولْ الْحَانُوت، وَاش يْقُولُولَك؟",
        "w ki tehder b ddarja f l9ahwa wella m3a moul l7anout, wach y9ouloulek?",
        "And when you speak Darja at the café or with the corner-shop guy, what do they tell you?"
      ),
      user(
        "t4b",
        "يْفَرْحُو بَزَّاف وَيْقُولُولِي مَا شَاءَ اللَّه، بَصَّح لَازَم نْكَثَّر التَّمْرِين!",
        "yfer7ou bezzaf w y9oulouli machallah, bassa7 lazem nketther ttamrin!",
        "They get super happy and tell me ma sha Allah, though I gotta practice more!",
        [
          c("c1", "يْفَرْحُو بَزَّاف وَيْقُولُولِي مَا شَاءَ اللَّه، بَصَّح لَازَم نْكَثَّر التَّمْرِين!", "yfer7ou bezzaf w y9oulouli machallah, bassa7 lazem nketther ttamrin!", "They get super happy and tell me ma sha Allah, though I gotta practice more!", true, "Rich 3p indirect clitic يْقُولُولِي + modal لَازَم!", "t5"),
          c("c2", "دَايْمَا يْزِيدُولِي الْحْلِيب وَلَّا النَّعْنَاع كِي يَسْمْعُونِي نْقُول يَعْطِيك الصَّحَّة!", "dayma yzidouli l7lib wella nna3na3 ki yesm3ouni n9oul ya3Tik ssa77a!", "They always add extra milk or mint when they hear me say ya3Tik ssa77a!", false, "100% real Algiers life!", "t5"),
        ]
      ),
      npc(
        "t3c",
        "Nawel",
        "أَمَالَا السِّرّ تَاعَك هُوَّ الصَّبْر! وَاش أَحْسَن نْصِيحَة تْعْطِيهَا لْوَاحَد جْدِيد هْنَا؟",
        "amala ssirr ta3ek houwa SSabr! wach a7sen nSi7a ta3Tiha l wa7ed jdid hna?",
        "So your secret is patience! What's the best advice you'd give someone new here?"
      ),
      user(
        "t4c",
        "مَا تْخَمَّمْش عْلَى الْغَلَط — سَقْسِي وَحَلّ الْهَدْرَة مْعَا النَّاس!",
        "ma tkhammemch 3la lghalaT — sa9si w 7all lhadra m3a nnas!",
        "Don't stress about mistakes — ask and open up conversation with people!",
        [
          c("c1", "مَا تْخَمَّمْش عْلَى الْغَلَط — سَقْسِي وَحَلّ الْهَدْرَة مْعَا النَّاس!", "ma tkhammemch 3la lghalaT — sa9si w 7all lhadra m3a nnas!", "Don't stress about mistakes — ask and open up conversation with people!", true, "Pure wisdom + pure Algiers: مَا تْخَمَّمْش + سَقْسِي + حَلّ الْهَدْرَة!", "t5"),
          c("c2", "قُول مِن فَضْلَك وَيْعَيَّشَك، وْتَلْقَى كُلّ الْبِيبَان مَحْلُولَة قُدَّامَك!", "9oul men faDlek w y3aychek, w tel9a koul lbiban ma7loula 9oudamek!", "Say please and bless you, and you'll find every door open before you!", false, "Poetry with مَحْلُولَة (broken plural الْبِيبَان takes f.sg. agreement)!", "t5"),
        ]
      ),
      npc(
        "t5",
        "Nawel",
        "وَكِي تْقَارَن الدْزَايَر بْبْلَادَك: وَاش الْحَاجَة لِّي عَجْبَتَك كْتَر؟",
        "w ki t9aren ddzayer b bladek: wach l7aja lli 3ejbetek kter?",
        "And when you compare Algiers to your country: what's the thing you liked more?"
      ),
      user(
        "t6",
        "الدِّفْء تَاع النَّاس وَالْقَهَاوِي لِّي حَدَا الْبْحَر أَحْسَن مْن أَي مَكَان!",
        "ddif' ta3 nnas w l9hawi lli 7da lb7ar a7sen men ay makan!",
        "The warmth of the people and the cafés by the sea are better than anywhere!",
        [
          c("c1", "الدِّفْء تَاع النَّاس وَالْقَهَاوِي لِّي حَدَا الْبْحَر أَحْسَن مْن أَي مَكَان!", "ddif' ta3 nnas w l9hawi lli 7da lb7ar a7sen men ay makan!", "The warmth of the people and the cafés by the sea are better than anywhere!", true, "Textbook A2 combo: لِّي + حَدَا + أَحْسَن مْن!", "t7a"),
          c("c2", "وَلَّه الضِّيَافَة وَالْمَاكْلَة — بَصَّح السِّيرْكُولَاسْيُون مَا نَتْوَحَّشْهَاش!", "wellah DDyafa w lmakla — bassa7 ssirkoulasyoun ma netwa77achhach!", "Honestly the hospitality and food — though I won't miss the traffic!", false, "Hilarious negated clitic: مَا نَتْوَحَّشْهَاش ('I won't miss it')!", "t7b"),
        ]
      ),
      npc(
        "t7a",
        "Nawel",
        "وَلَّه كَلَامَك يْفَرَّح الْقَلْب! وَف الْوِيكَاند الْجَاي وَيْن رَاك نَاوِي تْسَافَر؟",
        "wellah klamak yferre7 l9alb! w f lweekend ljay win rak nawi tsafer?",
        "Honestly your words warm the heart! And next weekend where are you planning to travel?"
      ),
      user(
        "t8a",
        "يُمْكِن نْسَافَر لْتِيبَازَا — سَمَعْت الْبْحَر تَمَّا كْتَر مْن هَايْل!",
        "yemken nsafer l tibaza — sma3t lb7ar temma kter men hayel!",
        "Maybe I'll travel to Tipaza — I heard the sea there is beyond awesome!",
        [
          c("c1", "يُمْكِن نْسَافَر لْتِيبَازَا — سَمَعْت الْبْحَر تَمَّا كْتَر مْن هَايْل!", "yemken nsafer l tibaza — sma3t lb7ar temma kter men hayel!", "Maybe I'll travel to Tipaza — I heard the sea there is beyond awesome!", true, "Modal يُمْكِن + سَافَر + Algiers exaggeration كْتَر مْن هَايْل!", "t9"),
          c("c2", "مَازَال مَا قَرَّرْتْش، بَصَّح لَازَم نْبَدَّل الْجَوّ شْوِيَّة!", "mazal ma 9arrartch, bassa7 lazem nbeddel ljaww chwiya!", "Haven't decided yet, though I need a change of scenery!", false, "Idiom unlock: نْبَدَّل الْجَوّ ('change the vibe / getaway')!", "t9"),
        ]
      ),
      npc(
        "t7b",
        "Nawel",
        "هَاهَا مَا كَانْش جَزَايْرِي يَتْوَحَّش السِّيرْكُولَاسْيُون! صَافِي وَلَّيْت وَاحَد مِنَّا.",
        "haha ma kanch jazayri yetwa77ach ssirkoulasyoun! safi wellit wa7ed menna.",
        "Haha no Algerian misses traffic! You've officially become one of us."
      ),
      user(
        "t8b",
        "هَادِي أَكْبَر مَجَامَلَة! نْخَلُّوهَا تِيبَازَا وَلَّا وَهْرَان الْمَرَّة الْجَايَّة؟",
        "hadi akbar moujamala! nkhallouha tibaza wella wahran lmarra ljayya?",
        "That's the biggest compliment! Shall we make it Tipaza or Oran next time?",
        [
          c("c1", "هَادِي أَكْبَر مَجَامَلَة! نْخَلُّوهَا تِيبَازَا وَلَّا وَهْرَان الْمَرَّة الْجَايَّة؟", "hadi akbar moujamala! nkhallouha tibaza wella wahran lmarra ljayya?", "That's the biggest compliment! Shall we make it Tipaza or Oran next time?", true, "Superlative أَكْبَر + inclusive نْخَلُّوهَا!", "t9"),
          c("c2", "رَبِّي يْخَلِّيك! نْجِيبُو كَرِيم وَنْدِيرُو رِحْلَة مَا تْتْنْسَاش!", "rabbi ykhallik! njibou karim w ndirou ri7la ma tetnsach!", "God keep you! We'll bring Karim and do an unforgettable trip!", false, "Love the passive phrase رِحْلَة مَا تْتْنْسَاش!", "t9"),
        ]
      ),
      npc(
        "t9",
        "Nawel",
        "هَاك الأَتَاي بْصَحَّتَك! وَقْت مَا تَسْحَق كَاش حَاجَة، عَيَّطْلِي وَنْعَاوْنَك.",
        "hak latay bsa7tek! wa9t ma tes7a9 kach 7aja, 3ayyeTli w n3awnek.",
        "Here's the tea, enjoy! Whenever you need anything, call me and I'll help you."
      ),
      user(
        "t10",
        "اللَّه يْسَلَّمَك نَوَال، يَعْطِيك الصَّحَّة — مَا نَنْسَاش خِيرَك وَلَا هَاد الشَّهْر!",
        "llah ysellmek nawal, ya3Tik ssa77a — ma nensach khirek w la had cchhar!",
        "God keep you Nawel, bless you — I won't forget your kindness or this month!",
        [
          c("c1", "اللَّه يْسَلَّمَك نَوَال، يَعْطِيك الصَّحَّة — مَا نَنْسَاش خِيرَك وَلَا هَاد الشَّهْر!", "llah ysellmek nawal, ya3Tik ssa77a — ma nensach khirek w la had cchhar!", "God keep you Nawel, bless you — I won't forget your kindness or this month!", true, "A2 Algiers graduation line! Blessing reply + negated defective مَا نَنْسَاش + warm closer!"),
          c("c2", "رَبِّي يْخَلِّيك، غِير فَكْرِينِي قْبَل الْوِيكَاند وَمَا نْغِيبْش إِنْ شَاءَ اللَّه!", "rabbi ykhallik, ghir fekrini 9bel lweekend w ma nghibch nchallah!", "May God keep you, just remind me before the weekend and I won't miss it God willing!", false, "Clean feminine imperative فَكْرِينِي + warm closer!"),
          c("c3", "شُكْرًا نَوَال، مَا نَنْسَى هَاد الشَّهْر.", "choukran nawal, ma nensa had cchhar.", "Thanks Nawel, I don't forget this month.", false, "Almost! Remember to close negated verbs with -ش: مَا نَنْسَاش."),
        ]
      ),
    ],
  },
];
