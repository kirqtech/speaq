import type { ConjForm, verbParadigms } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { SHAMI_A2_VERBS } from "./a2-verbs-scenarios";

type VerbInsert = typeof verbParadigms.$inferInsert;

const f = (ar: string, tr: string): ConjForm => ({
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
});

const full8 = (
  ana: [string, string],
  enta: [string, string],
  enti: [string, string],
  huwwe: [string, string],
  hiyye: [string, string],
  ehna: [string, string],
  entu: [string, string],
  hunne: [string, string]
): Record<string, ConjForm> => ({
  ana: f(ana[0], ana[1]),
  enta: f(enta[0], enta[1]),
  enti: f(enti[0], enti[1]),
  huwwe: f(huwwe[0], huwwe[1]),
  hiyye: f(hiyye[0], hiyye[1]),
  ehna: f(ehna[0], ehna[1]),
  entu: f(entu[0], entu[1]),
  hunne: f(hunne[0], hunne[1]),
});

const imp3 = (
  enta: [string, string],
  enti: [string, string],
  entu: [string, string]
): Record<string, ConjForm> => ({
  enta: f(enta[0], enta[1]),
  enti: f(enti[0], enti[1]),
  entu: f(entu[0], entu[1]),
});

const part8 = (
  m: [string, string],
  fm: [string, string],
  pl: [string, string]
): Record<string, ConjForm> => ({
  ana: f(m[0], m[1]),
  enta: f(m[0], m[1]),
  enti: f(fm[0], fm[1]),
  huwwe: f(m[0], m[1]),
  hiyye: f(fm[0], fm[1]),
  ehna: f(pl[0], pl[1]),
  entu: f(pl[0], pl[1]),
  hunne: f(pl[0], pl[1]),
});

const negPrefix = (forms: Record<string, ConjForm>, prefixAr = "مَا ", prefixTr = "ma "): Record<string, ConjForm> => {
  const out: Record<string, ConjForm> = {};
  for (const [k, v] of Object.entries(forms)) {
    out[k] = f(`${prefixAr}${v.ar}`, `${prefixTr}${v.tr}`);
  }
  return out;
};

const biddiPresent = full8(
  ["بِدِّي", "biddi"],
  ["بِدَّك", "biddak"],
  ["بِدِّك", "biddik"],
  ["بِدّو", "biddo"],
  ["بِدَّها", "biddha"],
  ["بِدْنَا", "biddna"],
  ["بِدْكُن", "biddkon"],
  ["بِدْهُن", "biddhon"]
);

const biddiPast = full8(
  ["كَان بِدِّي", "kaan biddi"],
  ["كَان بِدَّك", "kaan biddak"],
  ["كَان بِدِّك", "kaan biddik"],
  ["كَان بِدّو", "kaan biddo"],
  ["كَان بِدَّها", "kaan biddha"],
  ["كَان بِدْنَا", "kaan biddna"],
  ["كَان بِدْكُن", "kaan biddkon"],
  ["كَان بِدْهُن", "kaan biddhon"]
);

const kaanPresent = full8(
  ["بَكُون", "bakoon"],
  ["بِتْكُون", "bitkoon"],
  ["بِتْكُونِي", "bitkooni"],
  ["بْيْكُون", "bykoon"],
  ["بِتْكُون", "bitkoon"],
  ["بْنْكُون", "bnkoon"],
  ["بِتْكُونُو", "bitkoonu"],
  ["بْيْكُونُو", "bykoonu"]
);

const kaanPast = full8(
  ["كِنْت", "kint"],
  ["كِنْت", "kint"],
  ["كِنْتِي", "kinti"],
  ["كَان", "kaan"],
  ["كَانِت", "kaanit"],
  ["كِنَّا", "kinna"],
  ["كِنْتُو", "kintu"],
  ["كَانُو", "kaanu"]
);

const raa7Present = full8(
  ["بْرُوح", "broo7"],
  ["بِتْرُوح", "bitroo7"],
  ["بِتْرُوحِي", "bitroo7i"],
  ["بْيْرُوح", "byroo7"],
  ["بِتْرُوح", "bitroo7"],
  ["بْنْرُوح", "bnroo7"],
  ["بِتْرُوحُو", "bitroo7u"],
  ["بْيْرُوحُو", "byroo7u"]
);

const raa7Past = full8(
  ["رِحْت", "ri7t"],
  ["رِحْت", "ri7t"],
  ["رِحْتِي", "ri7ti"],
  ["رَاح", "raa7"],
  ["رَاحِت", "raa7it"],
  ["رِحْنَا", "ri7na"],
  ["رِحْتُو", "ri7tu"],
  ["رَاحُو", "raa7u"]
);

const ijaPresent = full8(
  ["بِيجِي", "beeji"],
  ["بْتِيجِي", "bteeji"],
  ["بْتِيجِي", "bteeji"],
  ["بْيِيجِي", "byeeji"],
  ["بْتِيجِي", "bteeji"],
  ["بْنِيجِي", "bneeji"],
  ["بْتِيجُو", "bteeju"],
  ["بْيِيجُو", "byeeju"]
);

const ijaPast = full8(
  ["إِجِيت", "ijeet"],
  ["إِجِيت", "ijeet"],
  ["إِجِيتِي", "ijeeti"],
  ["إِجَا", "ija"],
  ["إِجِت", "ijit"],
  ["إِجِينَا", "ijeena"],
  ["إِجِيتُو", "ijeetu"],
  ["إِجُو", "iju"]
);

const qaalPresent = full8(
  ["بَقُول", "ba2ool"],
  ["بِتْقُول", "bit2ool"],
  ["بِتْقُولِي", "bit2ooli"],
  ["بْيْقُول", "by2ool"],
  ["بِتْقُول", "bit2ool"],
  ["بْنْقُول", "bn2ool"],
  ["بِتْقُولُو", "bit2oolu"],
  ["بْيْقُولُو", "by2oolu"]
);

const qaalPast = full8(
  ["قِلْت", "2ilt"],
  ["قِلْت", "2ilt"],
  ["قِلْتِي", "2ilti"],
  ["قَال", "2aal"],
  ["قَالِت", "2aalit"],
  ["قِلْنَا", "2ilna"],
  ["قِلْتُو", "2iltu"],
  ["قَالُو", "2aalu"]
);

const shaafPresent = full8(
  ["بْشُوف", "bshoof"],
  ["بِتْشُوف", "bitshoof"],
  ["بِتْشُوفِي", "bitshoofi"],
  ["بْيْشُوف", "byshoof"],
  ["بِتْشُوف", "bitshoof"],
  ["بْنْشُوف", "bnshoof"],
  ["بِتْشُوفُو", "bitshoofu"],
  ["بْيْشُوفُو", "byshoofu"]
);

const shaafPast = full8(
  ["شِفْت", "shift"],
  ["شِفْت", "shift"],
  ["شِفْتِي", "shifti"],
  ["شَاف", "shaaf"],
  ["شَافِت", "shaafit"],
  ["شِفْنَا", "shifna"],
  ["شِفْتُو", "shiftu"],
  ["شَافُو", "shaafu"]
);

const imilPresent = full8(
  ["بِعْمِل", "bi3mil"],
  ["بْتِعْمِل", "bti3mil"],
  ["بْتِعْمْلِي", "bti3mli"],
  ["بْيِعْمِل", "byi3mil"],
  ["بْتِعْمِل", "bti3mil"],
  ["بْنِعْمِل", "bni3mil"],
  ["بْتِعْمْلُو", "bti3mlu"],
  ["بْيِعْمْلُو", "byi3mlu"]
);

const imilPast = full8(
  ["عْمِلْت", "3milt"],
  ["عْمِلْت", "3milt"],
  ["عْمِلْتِي", "3milti"],
  ["عِمِل", "3imil"],
  ["عِمْلِت", "3imlit"],
  ["عْمِلْنَا", "3milna"],
  ["عْمِلْتُو", "3miltu"],
  ["عِمْلُو", "3imlu"]
);

const akhadPresent = full8(
  ["بَاخُد", "baakhod"],
  ["بْتَاخُد", "btaakhod"],
  ["بْتَاخْدِي", "btaakhdi"],
  ["بْيَاخُد", "byaakhod"],
  ["بْتَاخُد", "btaakhod"],
  ["بْنَاخُد", "bnaakhod"],
  ["بْتَاخْدُو", "btaakhdu"],
  ["بْيَاخْدُو", "byaakhdu"]
);

const akhadPast = full8(
  ["أَخَدْت", "akhadt"],
  ["أَخَدْت", "akhadt"],
  ["أَخَدْتِي", "akhadti"],
  ["أَخَد", "akhad"],
  ["أَخْدِت", "akhdit"],
  ["أَخَدْنَا", "akhadna"],
  ["أَخَدْتُو", "akhadtu"],
  ["أَخْدُو", "akhdu"]
);

const akalPresent = full8(
  ["بَاكُل", "baakol"],
  ["بْتَاكُل", "btaakol"],
  ["بْتَاكْلِي", "btaakli"],
  ["بْيَاكُل", "byaakol"],
  ["بْتَاكُل", "btaakol"],
  ["بْنَاكُل", "bnaakol"],
  ["بْتَاكْلُو", "btaaklu"],
  ["بْيَاكْلُو", "byaaklu"]
);

const akalPast = full8(
  ["أَكَلْت", "akalt"],
  ["أَكَلْت", "akalt"],
  ["أَكَلْتِي", "akalti"],
  ["أَكَل", "akal"],
  ["أَكْلِت", "aklit"],
  ["أَكَلْنَا", "akalna"],
  ["أَكَلْتُو", "akaltu"],
  ["أَكْلُو", "aklu"]
);

const shiribPresent = full8(
  ["بَشْرَب", "bashrab"],
  ["بْتِشْرَب", "btishrab"],
  ["بْتِشْرَبِي", "btishrabi"],
  ["بْيِشْرَب", "byishrab"],
  ["بْتِشْرَب", "btishrab"],
  ["بْنِشْرَب", "bnishrab"],
  ["بْتِشْرَبُو", "btishrabu"],
  ["بْيِشْرَبُو", "byishrabu"]
);

const shiribPast = full8(
  ["شْرِبْت", "shribt"],
  ["شْرِبْت", "shribt"],
  ["شْرِبْتِي", "shribti"],
  ["شِرِب", "shirib"],
  ["شِرْبِت", "shirbit"],
  ["شْرِبْنَا", "shribna"],
  ["شْرِبْتُو", "shribtu"],
  ["شِرْبُو", "shirbu"]
);

const habbPresent = full8(
  ["بْحِبّ", "b7ibb"],
  ["بِتْحِبّ", "bit7ibb"],
  ["بِتْحِبِّي", "bit7ibbi"],
  ["بْيْحِبّ", "by7ibb"],
  ["بِتْحِبّ", "bit7ibb"],
  ["بْنْحِبّ", "bn7ibb"],
  ["بِتْحِبُّو", "bit7ibbu"],
  ["بْيْحِبُّو", "by7ibbu"]
);

const habbPast = full8(
  ["حَبِّيت", "7abbeet"],
  ["حَبِّيت", "7abbeet"],
  ["حَبِّيتِي", "7abbeeti"],
  ["حَبّ", "7abb"],
  ["حَبِّت", "7abbit"],
  ["حَبِّينَا", "7abbeena"],
  ["حَبِّيتُو", "7abbeetu"],
  ["حَبُّو", "7abbu"]
);

const irifPresent = full8(
  ["بَعْرِف", "ba3rif"],
  ["بْتَعْرِف", "bta3rif"],
  ["بْتَعْرْفِي", "bta3rfi"],
  ["بْيَعْرِف", "bya3rif"],
  ["بْتَعْرِف", "bta3rif"],
  ["بْنَعْرِف", "bna3rif"],
  ["بْتَعْرْفُو", "bta3rfu"],
  ["بْيَعْرْفُو", "bya3rfu"]
);

const irifPast = full8(
  ["عْرِفْت", "3rift"],
  ["عْرِفْت", "3rift"],
  ["عْرِفْتِي", "3rifti"],
  ["عِرِف", "3irif"],
  ["عِرْفِت", "3irfit"],
  ["عْرِفْنَا", "3rifna"],
  ["عْرِفْتُو", "3riftu"],
  ["عِرْفُو", "3irfu"]
);

const fihimPresent = full8(
  ["بَفْهَم", "bafham"],
  ["بْتِفْهَم", "btifham"],
  ["بْتِفْهَمِي", "btifhami"],
  ["بْيِفْهَم", "byifham"],
  ["بْتِفْهَم", "btifham"],
  ["بْنِفْهَم", "bnifham"],
  ["بْتِفْهَمُو", "btifhamu"],
  ["بْيِفْهَمُو", "byifhamu"]
);

const fihimPast = full8(
  ["فْهِمْت", "fhimt"],
  ["فْهِمْت", "fhimt"],
  ["فْهِمْتِي", "fhimti"],
  ["فِهِم", "fihim"],
  ["فِهْمِت", "fihmit"],
  ["فْهِمْنَا", "fhimna"],
  ["فْهِمْتُو", "fhimtu"],
  ["فِهْمُو", "fihmu"]
);

const hakaPresent = full8(
  ["بَحْكِي", "ba7ki"],
  ["بْتِحْكِي", "bti7ki"],
  ["بْتِحْكِي", "bti7ki"],
  ["بْيِحْكِي", "byi7ki"],
  ["بْتِحْكِي", "bti7ki"],
  ["بْنِحْكِي", "bni7ki"],
  ["بْتِحْكُو", "bti7ku"],
  ["بْيِحْكُو", "byi7ku"]
);

const hakaPast = full8(
  ["حَكِيت", "7akeet"],
  ["حَكِيت", "7akeet"],
  ["حَكِيتِي", "7akeeti"],
  ["حَكَى", "7aka"],
  ["حَكِت", "7akit"],
  ["حَكِينَا", "7akeena"],
  ["حَكِيتُو", "7akeetu"],
  ["حَكُو", "7aku"]
);

const katabPresent = full8(
  ["بَكْتُب", "baktub"],
  ["بْتِكْتُب", "btiktub"],
  ["بْتِكْتْبِي", "btiktbi"],
  ["بْيِكْتُب", "byiktub"],
  ["بْتِكْتُب", "btiktub"],
  ["بْنِكْتُب", "bniktub"],
  ["بْتِكْتْبُو", "btiktbu"],
  ["بْيِكْتْبُو", "byiktbu"]
);

const katabPast = full8(
  ["كَتَبْت", "katabt"],
  ["كَتَبْت", "katabt"],
  ["كَتَبْتِي", "katabti"],
  ["كَتَب", "katab"],
  ["كَتَبِت", "katabit"],
  ["كَتَبْنَا", "katabna"],
  ["كَتَبْتُو", "katabtu"],
  ["كَتَبُو", "katabu"]
);

const qaraPresent = full8(
  ["بَقْرَا", "ba2ra"],
  ["بْتِقْرَا", "bti2ra"],
  ["بْتِقْرِي", "bti2ri"],
  ["بْيِقْرَا", "byi2ra"],
  ["بْتِقْرَا", "bti2ra"],
  ["بْنِقْرَا", "bni2ra"],
  ["بْتِقْرُو", "bti2ru"],
  ["بْيِقْرُو", "byi2ru"]
);

const qaraPast = full8(
  ["قَرِيت", "2areet"],
  ["قَرِيت", "2areet"],
  ["قَرِيتِي", "2areeti"],
  ["قَرَا", "2ara"],
  ["قَرِت", "2arit"],
  ["قَرِينَا", "2areena"],
  ["قَرِيتُو", "2areetu"],
  ["قَرُو", "2aru"]
);

const qa3adPresent = full8(
  ["بَقْعُد", "ba23od"],
  ["بْتِقْعُد", "bti23od"],
  ["بْتِقْعْدِي", "bti23di"],
  ["بْيِقْعُد", "byi23od"],
  ["بْتِقْعُد", "bti23od"],
  ["بْنِقْعُد", "bni23od"],
  ["بْتِقْعْدُو", "bti23du"],
  ["بْيِقْعْدُو", "byi23du"]
);

const qa3adPast = full8(
  ["قَعَدْت", "2a3adt"],
  ["قَعَدْت", "2a3adt"],
  ["قَعَدْتِي", "2a3adti"],
  ["قَعَد", "2a3ad"],
  ["قَعْدِت", "2a3dit"],
  ["قَعَدْنَا", "2a3adna"],
  ["قَعَدْتُو", "2a3adtu"],
  ["قَعْدُو", "2a3du"]
);

const naamPresent = full8(
  ["بْنَام", "bnaam"],
  ["بِتْنَام", "bitnaam"],
  ["بِتْنَامِي", "bitnaami"],
  ["بْيْنَام", "bynaam"],
  ["بِتْنَام", "bitnaam"],
  ["بْنْنَام", "bnnaam"],
  ["بِتْنَامُو", "bitnaamu"],
  ["بْيْنَامُو", "bynaamu"]
);

const naamPast = full8(
  ["نِمْت", "nimt"],
  ["نِمْت", "nimt"],
  ["نِمْتِي", "nimti"],
  ["نَام", "naam"],
  ["نَامِت", "naamit"],
  ["نِمْنَا", "nimna"],
  ["نِمْتُو", "nimtu"],
  ["نَامُو", "naamu"]
);

const Tili3Present = full8(
  ["بَطْلَع", "baTla3"],
  ["بْتِطْلَع", "btiTla3"],
  ["بْتِطْلَعِي", "btiTla3i"],
  ["بْيِطْلَع", "byiTla3"],
  ["بْتِطْلَع", "btiTla3"],
  ["بْنِطْلَع", "bniTla3"],
  ["بْتِطْلَعُو", "btiTla3u"],
  ["بْيِطْلَعُو", "byiTla3u"]
);

const Tili3Past = full8(
  ["طْلِعْت", "Tli3t"],
  ["طْلِعْت", "Tli3t"],
  ["طْلِعْتِي", "Tli3ti"],
  ["طِلِع", "Tili3"],
  ["طِلْعِت", "Til3it"],
  ["طْلِعْنَا", "Tli3na"],
  ["طْلِعْتُو", "Tli3tu"],
  ["طِلْعُو", "Til3u"]
);

const dafa3Present = full8(
  ["بَدْفَع", "badfa3"],
  ["بْتِدْفَع", "btidfa3"],
  ["بْتِدْفَعِي", "btidfa3i"],
  ["بْيِدْفَع", "byidfa3"],
  ["بْتِدْفَع", "btidfa3"],
  ["بْنِدْفَع", "bnidfa3"],
  ["بْتِدْفَعُو", "btidfa3u"],
  ["بْيِدْفَعُو", "byidfa3u"]
);

const dafa3Past = full8(
  ["دَفَعْت", "dafa3t"],
  ["دَفَعْت", "dafa3t"],
  ["دَفَعْتِي", "dafa3ti"],
  ["دَفَع", "dafa3"],
  ["دَفَعِت", "dafa3it"],
  ["دَفَعْنَا", "dafa3na"],
  ["دَفَعْتُو", "dafa3tu"],
  ["دَفَعُو", "dafa3u"]
);

export const SHAMI_VERBS: VerbInsert[] = [
  {
    id: "shami-v01",
    dialectId: "shami",
    unitId: "shami-u02",
    lexemeId: "shami-l035",
    lemmaAr: "بِدّ-",
    lemmaPlain: stripArabicDiacritics("بِدّ-"),
    root: "ب-د-د",
    meaningEn: "to want (pseudo-verb)",
    meaningDe: "wollen / möchten",
    verbClass: "pseudo_verb",
    frequencyRank: 1,
    conjugations: {
      present: biddiPresent,
      past: biddiPast,
      negatedPresent: negPrefix(biddiPresent),
      negatedPast: negPrefix(biddiPast),
    },
    notes:
      "Shami's #1 alternative to Fusha أُرِيدُ. Takes noun suffixes (-i, -ak, -ik, -o, -ha, -na, -kon, -hon). For past ('wanted'), place كَان before it — كَان doesn't even have to conjugate!",
  },
  {
    id: "shami-v02",
    dialectId: "shami",
    unitId: "shami-u08",
    lexemeId: "shami-l248",
    lemmaAr: "كَان",
    lemmaPlain: stripArabicDiacritics("كَان"),
    root: "ك-و-ن",
    meaningEn: "to be (past / future / habitual)",
    meaningDe: "sein (Vergangenheit / Zukunft)",
    verbClass: "hollow",
    frequencyRank: 2,
    conjugations: {
      present: kaanPresent,
      past: kaanPast,
      negatedPresent: negPrefix(kaanPresent),
      negatedPast: negPrefix(kaanPast),
      imperative: imp3(["كُون", "koon"], ["كُونِي", "kooni"], ["كُونُو", "koonu"]),
    },
    notes:
      "Skipped in positive present statements (أَنَا تَمَام). Needed for past (كِنْت), future (رَح كُون), and habitual statements (بَكُون). Amman leans كُنْت while Damascus/Beirut lean كِنْت. (Shami uses فِيه / مَوْجُود rather than an active participle.)",
  },
  {
    id: "shami-v03",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l069",
    lemmaAr: "رَاح",
    lemmaPlain: stripArabicDiacritics("رَاح"),
    root: "ر-و-ح",
    meaningEn: "to go",
    meaningDe: "gehen / fahren",
    verbClass: "hollow",
    frequencyRank: 3,
    conjugations: {
      present: raa7Present,
      past: raa7Past,
      negatedPresent: negPrefix(raa7Present),
      negatedPast: negPrefix(raa7Past),
      imperative: imp3(["رُوح", "roo7"], ["رُوحِي", "roo7i"], ["رُوحُو", "roo7u"]),
      participle: part8(["رَايِح", "raayi7"], ["رَايْحَة", "raay7a"], ["رَايْحِين", "raay7een"]),
    },
    notes:
      "Replaces Fusha ذَهَبَ completely. Use the active participle رَايِح for 'I'm going / heading right now'! Shortens to رِحْت (Damascus/Beirut) or رُحْت (Amman) in the past.",
  },
  {
    id: "shami-v04",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l070",
    lemmaAr: "إِجَا",
    lemmaPlain: stripArabicDiacritics("إِجَا"),
    root: "أ-ج-ي",
    meaningEn: "to come",
    meaningDe: "kommen",
    verbClass: "defective",
    frequencyRank: 4,
    conjugations: {
      present: ijaPresent,
      past: ijaPast,
      negatedPresent: negPrefix(ijaPresent),
      negatedPast: negPrefix(ijaPast),
      imperative: imp3(["تَعَال", "ta3aal"], ["تَعَالِي", "ta3aali"], ["تَعَالُو", "ta3aalu"]),
      participle: part8(["جَاي", "jaay"], ["جَايِي", "jaaye"], ["جَايِين", "jaayeen"]),
    },
    notes:
      "Suppletive imperative! Never build a command from إِجَا — always say تَعَال (m), تَعَالِي (f), تَعَالُو (pl). Participle جَاي ('coming / on my way') is constant in daily chat.",
  },
  {
    id: "shami-v05",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l076",
    lemmaAr: "قَال",
    lemmaPlain: stripArabicDiacritics("قَال"),
    root: "ق-و-ل",
    meaningEn: "to say / tell",
    meaningDe: "sagen",
    verbClass: "hollow",
    frequencyRank: 5,
    conjugations: {
      present: qaalPresent,
      past: qaalPast,
      negatedPresent: negPrefix(qaalPresent),
      negatedPast: negPrefix(qaalPast),
      imperative: imp3(["قُول", "2ool"], ["قُولِي", "2ooli"], ["قُولُو", "2oolu"]),
      participle: part8(["قَايِل", "2aayil"], ["قَايْلِة", "2aayle"], ["قَايْلِين", "2aayleen"]),
    },
    notes:
      "Urban Damascus/Beirut/Amman pronounce ق as glottal stop ' (2): 2aal, ba2ool, 2ilt. Notice how adding 'to me/you' compresses smoothly: قُلِّي (tell me), قِلْتْلَك (I told you).",
  },
  {
    id: "shami-v06",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l075",
    lemmaAr: "شَاف",
    lemmaPlain: stripArabicDiacritics("شَاف"),
    root: "ش-و-ف",
    meaningEn: "to see",
    meaningDe: "sehen",
    verbClass: "hollow",
    frequencyRank: 6,
    conjugations: {
      present: shaafPresent,
      past: shaafPast,
      negatedPresent: negPrefix(shaafPresent),
      negatedPast: negPrefix(shaafPast),
      imperative: imp3(["شُوف", "shoof"], ["شُوفِي", "shoofi"], ["شُوفُو", "shoofu"]),
      participle: part8(["شَايِف", "shaayif"], ["شَايْفِة", "shaayfe"], ["شَايْفِين", "shaayfeen"]),
    },
    notes:
      "One of the most iconic Levantine verbs (replaces Fusha رَأَى). Also means 'look!' (شُوف!), 'meet up' (بْشُوفَك), and 'think/find' (شَايِف إنّو...).",
  },
  {
    id: "shami-v07",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l071",
    lemmaAr: "عِمِل",
    lemmaPlain: stripArabicDiacritics("عِمِل"),
    root: "ع-م-ل",
    meaningEn: "to do / make",
    meaningDe: "machen / tun",
    verbClass: "regular",
    frequencyRank: 7,
    conjugations: {
      present: imilPresent,
      past: imilPast,
      negatedPresent: negPrefix(imilPresent),
      negatedPast: negPrefix(imilPast),
      imperative: imp3(["اعْمِل", "i3mil"], ["اعْمْلِي", "i3mli"], ["اعْمْلُو", "i3mlu"]),
      participle: part8(["عَامِل", "3aamil"], ["عَامْلِة", "3aamle"], ["عَامْلِين", "3aamleen"]),
    },
    notes:
      "The all-purpose Levantine workhorse verb (like Algerian دَار or English 'do/make'). Also asks 'how are you?' in casual speech: شُو عَامِل؟ (shu 3aamil?).",
  },
  {
    id: "shami-v08",
    dialectId: "shami",
    unitId: "shami-u05",
    lexemeId: "shami-l518",
    lemmaAr: "أَخَد",
    lemmaPlain: stripArabicDiacritics("أَخَد"),
    root: "أ-خ-ذ",
    meaningEn: "to take",
    meaningDe: "nehmen",
    verbClass: "hamzated",
    frequencyRank: 8,
    conjugations: {
      present: akhadPresent,
      past: akhadPast,
      negatedPresent: negPrefix(akhadPresent),
      negatedPast: negPrefix(akhadPast),
      imperative: imp3(["خُد", "khod"], ["خُدِي", "khodi"], ["خُدُو", "khodu"]),
      participle: part8(["آخِد", "aakhid"], ["آخْدِة", "aakhde"], ["آخْدِين", "aakhdeen"]),
    },
    notes:
      "Fusha ذ shifts cleanly to plain د in urban Shami! Note the short punchy imperative خُد ('take!'). In Beirut/Damascus the participle often appears as مَاخِد.",
  },
  {
    id: "shami-v09",
    dialectId: "shami",
    unitId: "shami-u05",
    lexemeId: "shami-l240",
    lemmaAr: "أَكَل",
    lemmaPlain: stripArabicDiacritics("أَكَل"),
    root: "أ-ك-ل",
    meaningEn: "to eat",
    meaningDe: "essen",
    verbClass: "hamzated",
    frequencyRank: 9,
    conjugations: {
      present: akalPresent,
      past: akalPast,
      negatedPresent: negPrefix(akalPresent),
      negatedPast: negPrefix(akalPast),
      imperative: imp3(["كُل", "kol"], ["كُلِي", "koli"], ["كُلُو", "kolu"]),
      participle: part8(["آكِل", "aakil"], ["آكْلِة", "aakle"], ["آكْلِين", "aakleen"]),
    },
    notes:
      "Just like أَخَد, the initial hamza drops in the imperative (كُل!) and lengthens to ā in the present (بَاكُل). In everyday speech you'll often hear مَاكِل ('have eaten') for the participle.",
  },
  {
    id: "shami-v10",
    dialectId: "shami",
    unitId: "shami-u05",
    lexemeId: "shami-l241",
    lemmaAr: "شِرِب",
    lemmaPlain: stripArabicDiacritics("شِرِب"),
    root: "ش-ر-ب",
    meaningEn: "to drink",
    meaningDe: "trinken",
    verbClass: "regular",
    frequencyRank: 10,
    conjugations: {
      present: shiribPresent,
      past: shiribPast,
      negatedPresent: negPrefix(shiribPresent),
      negatedPast: negPrefix(shiribPast),
      imperative: imp3(["اشْرَب", "ishrab"], ["اشْرَبِي", "ishrabi"], ["اشْرَبُو", "ishrabu"]),
      participle: part8(["شَارِب", "shaarib"], ["شَارْبِة", "shaarbe"], ["شَارْبِين", "shaarbeen"]),
    },
    notes:
      "Model i-i regular verb (like فِهِم and عِرِف). Notice the vowel melody shifts to -a- in the present (بَشْرَب / بْتِشْرَب) — pure Shami rhythm!",
  },
  {
    id: "shami-v11",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l072",
    lemmaAr: "حَبّ",
    lemmaPlain: stripArabicDiacritics("حَبّ"),
    root: "ح-ب-ب",
    meaningEn: "to love / like",
    meaningDe: "mögen / lieben",
    verbClass: "doubled",
    frequencyRank: 11,
    conjugations: {
      present: habbPresent,
      past: habbPast,
      negatedPresent: negPrefix(habbPresent),
      negatedPast: negPrefix(habbPast),
      imperative: imp3(["حِبّ", "7ibb"], ["حِبِّي", "7ibbi"], ["حِبُّو", "7ibbu"]),
      participle: part8(["حَابِب", "7aabib"], ["حَابِّي", "7aabbe"], ["حَابِّين", "7aabbeen"]),
    },
    notes:
      "Doubled (geminate) verbs insert -ee- in the past tense before consonant endings: حَبِّيت (I liked/loved). The participle حَابِب is a polite softener for 'I'd love to / feel like'.",
  },
  {
    id: "shami-v12",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l073",
    lemmaAr: "عِرِف",
    lemmaPlain: stripArabicDiacritics("عِرِف"),
    root: "ع-ر-ف",
    meaningEn: "to know",
    meaningDe: "wissen / kennen",
    verbClass: "regular",
    frequencyRank: 12,
    conjugations: {
      present: irifPresent,
      past: irifPast,
      negatedPresent: negPrefix(irifPresent),
      negatedPast: negPrefix(irifPast),
      imperative: imp3(["اعْرِف", "i3rif"], ["اعْرْفِي", "i3rfi"], ["اعْرْفُو", "i3rfu"]),
      participle: part8(["عَارِف", "3aarif"], ["عَارْفِة", "3aarfe"], ["عَارْفِين", "3aarfeen"]),
    },
    notes:
      "Unlike German wissen vs kennen, Shami uses عِرِف for both facts AND people. In the present, مَا بَعْرِف and مِش عَارِف are equally frequent — the participle sounds slightly softer.",
  },
  {
    id: "shami-v13",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l074",
    lemmaAr: "فِهِم",
    lemmaPlain: stripArabicDiacritics("فِهِم"),
    root: "ف-ه-م",
    meaningEn: "to understand",
    meaningDe: "verstehen",
    verbClass: "regular",
    frequencyRank: 13,
    conjugations: {
      present: fihimPresent,
      past: fihimPast,
      negatedPresent: negPrefix(fihimPresent),
      negatedPast: negPrefix(fihimPast),
      imperative: imp3(["افْهَم", "ifham"], ["افْهَمِي", "ifhami"], ["افْهَمُو", "ifhamu"]),
      participle: part8(["فَاهِم", "faahim"], ["فَاهْمِة", "faahme"], ["فَاهْمِين", "faahmeen"]),
    },
    notes:
      "Often paired with عَلَى for understanding a person: فَاهِم عَلِيك ('I follow you'), مَا فْهِمْت عَلِيك ('I didn't catch what you said').",
  },
  {
    id: "shami-v14",
    dialectId: "shami",
    unitId: "shami-u03",
    lexemeId: "shami-l077",
    lemmaAr: "حَكَى",
    lemmaPlain: stripArabicDiacritics("حَكَى"),
    root: "ح-ك-ي",
    meaningEn: "to speak / talk / chat",
    meaningDe: "sprechen / reden",
    verbClass: "defective",
    frequencyRank: 14,
    conjugations: {
      present: hakaPresent,
      past: hakaPast,
      negatedPresent: negPrefix(hakaPresent),
      negatedPast: negPrefix(hakaPast),
      imperative: imp3(["احْكِي", "i7ki"], ["احْكِي", "i7ki"], ["احْكُو", "i7ku"]),
      participle: part8(["حَاكِي", "7aaki"], ["حَاكْيِة", "7aakye"], ["حَاكْيِين", "7aakyeen"]),
    },
    notes:
      "The everyday Levantine verb for speaking a language (بَحْكِي عَرَبِي) AND calling/texting someone (بَحْكِيك بَعْدِين = 'I'll hit you up later').",
  },
  {
    id: "shami-v15",
    dialectId: "shami",
    unitId: "shami-u08",
    lexemeId: "shami-l245",
    lemmaAr: "كَتَب",
    lemmaPlain: stripArabicDiacritics("كَتَب"),
    root: "ك-ت-ب",
    meaningEn: "to write",
    meaningDe: "schreiben",
    verbClass: "regular",
    frequencyRank: 15,
    conjugations: {
      present: katabPresent,
      past: katabPast,
      negatedPresent: negPrefix(katabPresent),
      negatedPast: negPrefix(katabPast),
      imperative: imp3(["اكْتُب", "iktub"], ["اكْتْبِي", "iktbi"], ["اكْتْبُو", "iktbu"]),
      participle: part8(["كَاتِب", "kaatib"], ["كَاتْبِة", "kaatbe"], ["كَاتْبِين", "kaatbeen"]),
    },
    notes:
      "Classic root ك-ت-ب showcase for German speakers: like ablaut (schreiben/geschrieben), the root K-T-B generates كَتَب (wrote), مَكْتَب (office/desk), كِتَاب (book), and مَكْتُوب (message/written).",
  },
  {
    id: "shami-v16",
    dialectId: "shami",
    unitId: "shami-u08",
    lexemeId: "shami-l519",
    lemmaAr: "قَرَا",
    lemmaPlain: stripArabicDiacritics("قَرَا"),
    root: "ق-ر-أ",
    meaningEn: "to read",
    meaningDe: "lesen",
    verbClass: "defective",
    frequencyRank: 16,
    conjugations: {
      present: qaraPresent,
      past: qaraPast,
      negatedPresent: negPrefix(qaraPresent),
      negatedPast: negPrefix(qaraPast),
      imperative: imp3(["اقْرَا", "i2ra"], ["اقْرِي", "i2ri"], ["اقْرُو", "i2ru"]),
      participle: part8(["قَارِي", "2aari"], ["قَارْيِة", "2aarye"], ["قَارْيِين", "2aaryeen"]),
    },
    notes:
      "Spoken Shami drops the final hamza of Fusha قَرَأَ, turning it into a smooth defective verb like حَكَى: قَرِيت الرِّسَالِة ('I read the message').",
  },
  {
    id: "shami-v17",
    dialectId: "shami",
    unitId: "shami-u09",
    lexemeId: "shami-l520",
    lemmaAr: "قَعَد",
    lemmaPlain: stripArabicDiacritics("قَعَد"),
    root: "ق-ع-د",
    meaningEn: "to sit / stay / hang out",
    meaningDe: "sitzen / bleiben / abhängen",
    verbClass: "regular",
    frequencyRank: 17,
    conjugations: {
      present: qa3adPresent,
      past: qa3adPast,
      negatedPresent: negPrefix(qa3adPresent),
      negatedPast: negPrefix(qa3adPast),
      imperative: imp3(["اقْعُد", "i23od"], ["اقْعْدِي", "i23di"], ["اقْعْدُو", "i23du"]),
      participle: part8(["قَاعِد", "2aa3id"], ["قَاعْدِة", "2aa3de"], ["قَاعْدِين", "2aa3deen"]),
    },
    notes:
      "Super versatile: means 'sit down' (اقْعُد!), 'stay at home' (قَاعِد بِالْبَيْت), and in Amman/Palestine doubles as a progressive marker ('I'm currently eating' = قَاعِد بَاكُل).",
  },
  {
    id: "shami-v18",
    dialectId: "shami",
    unitId: "shami-u07",
    lexemeId: "shami-l229",
    lemmaAr: "نَام",
    lemmaPlain: stripArabicDiacritics("نَام"),
    root: "ن-و-م",
    meaningEn: "to sleep",
    meaningDe: "schlafen",
    verbClass: "hollow",
    frequencyRank: 18,
    conjugations: {
      present: naamPresent,
      past: naamPast,
      negatedPresent: negPrefix(naamPresent),
      negatedPast: negPrefix(naamPast),
      imperative: imp3(["نَام", "naam"], ["نَامِي", "naami"], ["نَامُو", "naamu"]),
      participle: part8(["نَايِم", "naayim"], ["نَايْمِة", "naayme"], ["نَايْمِين", "naaymeen"]),
    },
    notes:
      "Watch the rare ā-vowel in the present (بْنَام instead of oo/ee!). Participle نَايِم literally means 'asleep' (هُوَّ نَايِم هَلَّق = 'he's asleep right now').",
  },
  {
    id: "shami-v19",
    dialectId: "shami",
    unitId: "shami-u07",
    lexemeId: "shami-l246",
    lemmaAr: "طِلِع",
    lemmaPlain: stripArabicDiacritics("طِلِع"),
    root: "ط-ل-ع",
    meaningEn: "to go out / go up / leave",
    meaningDe: "rausgehen / hochgehen",
    verbClass: "regular",
    frequencyRank: 19,
    conjugations: {
      present: Tili3Present,
      past: Tili3Past,
      negatedPresent: negPrefix(Tili3Present),
      negatedPast: negPrefix(Tili3Past),
      imperative: imp3(["اطْلَع", "iTla3"], ["اطْلَعِي", "iTla3i"], ["اطْلَعُو", "iTla3u"]),
      participle: part8(["طَالِع", "Taali3"], ["طَالْعَة", "Taal3a"], ["طَالْعِين", "Taal3een"]),
    },
    notes:
      "Essential city verb: 'go out with friends' (نِطْلَع), 'head up to the mountain/flat' (بَطْلَع), and 'turn out to be' (طِلِع زَاكِي = 'it turned out delicious!').",
  },
  {
    id: "shami-v20",
    dialectId: "shami",
    unitId: "shami-u08",
    lexemeId: "shami-l244",
    lemmaAr: "دَفَع",
    lemmaPlain: stripArabicDiacritics("دَفَع"),
    root: "د-ف-ع",
    meaningEn: "to pay",
    meaningDe: "bezahlen",
    verbClass: "regular",
    frequencyRank: 20,
    conjugations: {
      present: dafa3Present,
      past: dafa3Past,
      negatedPresent: negPrefix(dafa3Present),
      negatedPast: negPrefix(dafa3Past),
      imperative: imp3(["ادْفَع", "idfa3"], ["ادْفَعِي", "idfa3i"], ["ادْفَعُو", "idfa3u"]),
      participle: part8(["دَافِع", "daafi3"], ["دَافْعَة", "daaf3a"], ["دَافْعِين", "daaf3een"]),
    },
    notes:
      "Classic guttural-ending regular verb (ends in ع). Useful in cafés and taxis: أَنَا بَدْفَع الْيُوم ('I'm paying today' — expect dramatic Levantine pushback!).",
  },
  ...SHAMI_A2_VERBS,
];
