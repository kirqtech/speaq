import type { MorphologyDrillSeed } from "@/data/morphology";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type RawA2Drill = Omit<MorphologyDrillSeed, "resultPlain" | "sortOrder" | "germanTip"> & {
  memoryTip: string;
};

function makeA2Drills(rows: RawA2Drill[], startOrder: number): MorphologyDrillSeed[] {
  return rows.map((row, idx) => ({
    ...row,
    germanTip: null,
    resultPlain: stripArabicDiacritics(row.resultAr),
    sortOrder: startOrder + idx,
  }));
}

// ---------------------------------------------------------------------------
// ALGERIAN DARJA A2 (Algiers urban core) — Units 16–20 (m91..m110)
// ---------------------------------------------------------------------------

const ALGERIAN_A2_RAW: RawA2Drill[] = [
  // ---- Indirect object clitic chains (u17) ----
  {
    id: "algerian-m91",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s1",
    drillKind: "suffix_snap",
    root: "ق-و-ل",
    promptEn: "Build: 'I told you' (sg.)",
    memoryTip:
      "Snap indirect -lek ('to you') right after past -t: goult + -lek fuses into one brisk Algiers beat, goultlek.",
    stemAr: "قُلْتْ + ___",
    morphemes: ["قُلْتْ", "-لَك"],
    distractors: ["-َك", "-لِي", "قَالْ"],
    resultAr: "قُلْتْلَك",
    resultTr: "goultlek",
    explanation:
      "With 'say/tell', Algiers marks the recipient with dative -لْـ (-l-): قُلْتْلَك ('I told you'), never bare قُلْتَك. Hollow قَال drops to قُلْ- before -ت.",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "algerian-m92",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s2",
    drillKind: "suffix_snap",
    root: "ع-ط-ي",
    promptEn: "Build clitic chain: 'you (pl.) gave it (f.) to him'",
    memoryTip:
      "Unbreakable order in Darja chains: verb first, direct object (-ha 'it f.') second, indirect recipient (-lou 'to him') last.",
    stemAr: "عْطِيتُو + ___ + ___",
    morphemes: ["عْطِيتُو", "-هَا", "-لُو"],
    distractors: ["-لِي", "-هُو", "عْطَاهَا"],
    resultAr: "عْطِيتُوهَالُو",
    resultTr: "3Titouhalou",
    explanation:
      "Algiers packs an entire English sentence into one word: عْطِيتُو ('you pl. gave') + -هَا ('it f.') + -لُو ('to him'). Direct object always precedes indirect -لْـ.",
    errorTagTarget: "word_order",
  },
  {
    id: "algerian-m93",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s3",
    drillKind: "negation_wrap",
    root: "ق-و-ل",
    promptEn: "Wrap clitic chain: 'I didn't tell you'",
    memoryTip:
      "The French-style ma ... ch sandwich stretches to hug the ENTIRE clitic chain — close -ch on the very last syllable!",
    stemAr: "مَا ... ش (around قُلْتْلَك)",
    morphemes: ["مَا", "قُلْتْ", "-لَكْ", "ش"],
    distractors: ["مَاشِي", "لَمْ", "-نِي"],
    resultAr: "مَا قُلْتْلَكْش",
    resultTr: "ma goultlekch",
    explanation:
      "Never interrupt the verb and its indirect clitic with -ش: keep قُلْتْلَك intact inside مَا ... ش → مَا قُلْتْلَكْش ('I didn't tell you').",
    errorTagTarget: "negation_sh_drop",
  },
  {
    id: "algerian-m94",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s4",
    drillKind: "suffix_snap",
    root: "ج-ي-ب",
    promptEn: "Build command: 'bring (it) for us!'",
    memoryTip:
      "Glue -lna ('to/for us') straight onto imperative jib — essential for ordering rounds at an Algiers café!",
    stemAr: "جِيبْ + ___",
    morphemes: ["جِيبْ", "-لْنَا"],
    distractors: ["-نَا", "-لْهُم", "هَاتْ"],
    resultAr: "جِيبْلْنَا",
    resultTr: "jiblna",
    explanation:
      "Recipient 'for us' takes dative -لْنَا (-lna), not direct object -نَا (-na): جِيبْلْنَا قَهْوَة ('bring us coffee!').",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "algerian-m95",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s4",
    drillKind: "suffix_snap",
    root: "ب-ع-ت",
    promptEn: "Build: 'he sent to them' (or 'send to them!')",
    memoryTip:
      "Everyday Algiers turns classical th (ث) into crisp t (ت): b3at + -lhoum keeps that solid Maghrebi -m ending.",
    stemAr: "بْعَتْ + ___",
    morphemes: ["بْعَتْ", "-لْهُم"],
    distractors: ["-لْهُن", "-هُم", "-لْنَا"],
    resultAr: "بْعَتْلْهُم",
    resultTr: "b3atlhoum",
    explanation:
      "Dative -لْهُم (-lhoum, 'to them') snaps onto بْعَتْ (also written بْعَثْ). Never leak Levantine -لْهُن (-lhon).",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "algerian-m96",
    dialectId: "algerian",
    unitId: "algerian-u17",
    skillId: "algerian-u17-s2",
    drillKind: "suffix_snap",
    root: "د-و-ر",
    promptEn: "Build request: 'do it (f.) for me!'",
    memoryTip:
      "Stack direct -ha before dative -li on Darja's all-purpose verb dir: dirhali ('do me this solid!').",
    stemAr: "دِيرْ + ___ + ___",
    morphemes: ["دِيرْ", "-هَا", "-لِي"],
    distractors: ["-لَك", "-نِي", "اِعْمَلْ"],
    resultAr: "دِيرْهَالِي",
    resultTr: "dirhali",
    explanation:
      "Imperative دِيرْ ('do/make') takes direct object -هَا ('it f.') before indirect -لِي ('for me'): دِيرْهَالِي. Keep Darja د-و-ر, not Shami ع-م-ل.",
    errorTagTarget: "word_order",
  },

  // ---- Modal negations (u18) ----
  {
    id: "algerian-m97",
    dialectId: "algerian",
    unitId: "algerian-u18",
    skillId: "algerian-u18-s4",
    drillKind: "negation_wrap",
    root: "ق-د-ر",
    promptEn: "Wrap modal negation: 'I can't'",
    memoryTip:
      "Box Maghrebi n- verb ne9der inside ma ... ch — drop that closing -ch and Algiers hears half a sentence.",
    stemAr: "مَا ... ش (around نَقْدَرْ)",
    morphemes: ["مَا", "نَقْدَرْ", "ش"],
    distractors: ["مَاشِي", "فِينِي", "مِش"],
    resultAr: "مَا نَقْدَرْش",
    resultTr: "ma ne9derch",
    explanation:
      "Algerian expresses 'I can't' by wrapping نَقْدَرْ in مَا ... ش: مَا نَقْدَرْش (never Levantine مَا فِينِي). Follow with a bare ن- verb like مَا نَقْدَرْش نْجِي.",
    errorTagTarget: "negation_sh_drop",
  },
  {
    id: "algerian-m98",
    dialectId: "algerian",
    unitId: "algerian-u18",
    skillId: "algerian-u18-s1",
    drillKind: "negation_wrap",
    root: "ل-ز-م",
    promptEn: "Wrap modal negation: 'must not / shouldn't'",
    memoryTip:
      "Unlike English 'don't have to', ma lazemch is a firm 'must NOT / shouldn't' — snap -ch tight onto lazem.",
    stemAr: "مَا ... ش (around لَازَمْ)",
    morphemes: ["مَا", "لَازَمْ", "ش"],
    distractors: ["مَاشِي", "لَا يَجِب", "لَمْ"],
    resultAr: "مَا لَازَمْش",
    resultTr: "ma lazemch",
    explanation:
      "Modal لَازَمْ wraps inside مَا ... ش just like a verb: مَا لَازَمْش تَتْعَطَّل ('you mustn't be late'). Skip stiff textbook لَا يَجِب.",
    errorTagTarget: "negation_sh_drop",
  },
  {
    id: "algerian-m99",
    dialectId: "algerian",
    unitId: "algerian-u18",
    skillId: "algerian-u18-s1",
    drillKind: "negation_wrap",
    root: "خ-ص-ص",
    promptEn: "Wrap modal negation: 'I don't need / I'm not missing'",
    memoryTip:
      "Negating the participle خَاصْنِي ('I need') uses the short verbal stem خَصْنِي inside ma ... ch — snap -ch tight onto -ni.",
    stemAr: "مَا ... ش (around خَصْنِي)",
    morphemes: ["مَا", "خَصْنِي", "ش"],
    distractors: ["مَاشِي", "خَصِي", "بِدِّي"],
    resultAr: "مَا خَصْنِيش",
    resultTr: "ma khaSSnich",
    explanation:
      "Pseudo-verb خَصّ- takes object suffix -نِي ('me') inside مَا ... ش: مَا خَصْنِيش ('I don't need it / I lack nothing'). Visually the doubled صّ simplifies before -نِي.",
    errorTagTarget: "negation_sh_drop",
  },
  {
    id: "algerian-m100",
    dialectId: "algerian",
    unitId: "algerian-u18",
    skillId: "algerian-u18-s1",
    drillKind: "negation_wrap",
    root: "ل-ي-ق",
    promptEn: "Wrap modal negation: 'it's not right / shouldn't'",
    memoryTip:
      "Algiers' polite social brake: ma yli9ch ('that's not proper / you really shouldn't') pairs y- with the ma ... ch bracket.",
    stemAr: "مَا ... ش (around يْلِيقْ)",
    morphemes: ["مَا", "يْلِيقْ", "ش"],
    distractors: ["مَاشِي", "لَيْسَ", "تْلِيقْ"],
    resultAr: "مَا يْلِيقْش",
    resultTr: "ma yli9ch",
    explanation:
      "Impersonal يْلِيقْ ('it is fitting / one should') is a handy impersonal A2 modal alongside لَازَمْ and خَصْنِي (خَاصْنِي) — negate it with مَا ... ش: مَا يْلِيقْش تَقُول هَكَّا ('you shouldn't say that').",
    errorTagTarget: "negation_sh_drop",
  },

  // ---- French loan verb conjugation (u20) ----
  {
    id: "algerian-m101",
    dialectId: "algerian",
    unitId: "algerian-u20",
    skillId: "algerian-u20-s1",
    drillKind: "prefix_conjugate",
    root: null,
    promptEn: "Conjugate French loan: 'I charge (my phone) / load'",
    memoryTip:
      "French 'charger' drops straight into Arabic armor: Darja n- prefix up front, -i loan ending at the back -> ncharji.",
    stemAr: "___ + شَارْج + ___",
    morphemes: ["نْـ", "شَارْج", "-ِي"],
    distractors: ["بَـ", "ـو", "مَا"],
    resultAr: "نْشَارْجِي",
    resultTr: "ncharji",
    explanation:
      "French -er verbs borrow seamlessly as defective -ِي verbs in Algiers Darja: نْشَارْجِي ('I charge/load'), تْشَارْجِي ('you charge'), and plural -iw as in نْشَارْجِيو ('we charge', ncharjiw).",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "algerian-m102",
    dialectId: "algerian",
    unitId: "algerian-u20",
    skillId: "algerian-u20-s1",
    drillKind: "negation_wrap",
    root: null,
    promptEn: "Negate French loan verb: 'I don't charge / load'",
    memoryTip:
      "Borrowed verbs play by full Darja rules: snap closing -ch directly onto the long -i of ncharji -> ma ncharjich.",
    stemAr: "مَا ... ش (around نْشَارْجِي)",
    morphemes: ["مَا", "نْشَارْجِي", "ش"],
    distractors: ["مَاشِي", "نْشَارْج", "بَشَارْجِي"],
    resultAr: "مَا نْشَارْجِيش",
    resultTr: "ma ncharjich",
    explanation:
      "Integrated French verbs take مَا ... ش (never standalone مَاشِي, which is for borrowed adjectives like مَاشِي نُورْمَال).",
    errorTagTarget: "negation_sh_drop",
  },
  {
    id: "algerian-m103",
    dialectId: "algerian",
    unitId: "algerian-u20",
    skillId: "algerian-u20-s2",
    drillKind: "prefix_conjugate",
    root: null,
    promptEn: "Conjugate French loan: 'you (m.) tinker / DIY-fix'",
    memoryTip:
      "Take French 'bricoler', swap -er for -i, and snap on Darja 2sg t- -> tbricoli (no extra Levant b-!).",
    stemAr: "___ + بْرِيكُول + ___",
    morphemes: ["تْـ", "بْرِيكُول", "-ِي"],
    distractors: ["بْتِـ", "نْـ", "يْـ"],
    resultAr: "تْبْرِيكُولِي",
    resultTr: "tbricoli",
    explanation:
      "Darja marks 2sg masculine 'you' (and 3sg 'she') with bare تْـ: تْبْرِيكُولِي ('you tinker / patch things up').",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "algerian-m104",
    dialectId: "algerian",
    unitId: "algerian-u20",
    skillId: "algerian-u20-s1",
    drillKind: "prefix_conjugate",
    root: null,
    promptEn: "Conjugate French loan: 'I validate / pass (an exam or ticket)'",
    memoryTip:
      "Campus Algiers MVP: French 'valider' + Maghrebi n- + -i = nfalidi ('I pass the module / confirm my ticket').",
    stemAr: "___ + فَالِيد + ___",
    morphemes: ["نْـ", "فَالِيد", "-ِي"],
    distractors: ["بَـ", "تْـ", "ـو"],
    resultAr: "نْفَالِيدِي",
    resultTr: "nfalidi",
    explanation:
      "Algiers writes French 'v' with ف (often pronounced /v/ by bilingual speakers) and conjugates it with نْـ ... -ِي: نْفَالِيدِي الْعَام ('I'll pass the year').",
    errorTagTarget: "prefix_verb",
  },

  // ---- Relative & comparison builds (u19) ----
  {
    id: "algerian-m105",
    dialectId: "algerian",
    unitId: "algerian-u19",
    skillId: "algerian-u19-s1",
    drillKind: "suffix_snap",
    root: null,
    promptEn: "Build relative linker: 'who / which / that' (invariable!)",
    memoryTip:
      "One Darja word replaces all six classical forms (alladhi/allati/...): lli. Hold the doubled ll — texts often clip it to الي or لي.",
    stemAr: "الـ + ___",
    morphemes: ["الـ", "لِّي"],
    distractors: ["الَّذِي", "الَّتِي", "مَا"],
    resultAr: "اللِّي",
    resultTr: "lli",
    explanation:
      "Spoken Algiers uses invariable اللِّي (also casually typed الِّي) for 'who / which / that' regardless of gender or number — never textbook الَّذِي or الَّتِي.",
    errorTagTarget: "shadda_miss",
  },
  {
    id: "algerian-m106",
    dialectId: "algerian",
    unitId: "algerian-u19",
    skillId: "algerian-u19-s1",
    drillKind: "prefix_conjugate",
    root: "ع-ر-ف",
    promptEn: "Build relative clause: 'the one who knows'",
    memoryTip:
      "Glue invariable lli straight in front of bare Darja ya3ref — zero extra b- prefix like Shami bya3rif.",
    stemAr: "اللِّي + ___",
    morphemes: ["اللِّي", "يَعْرَف"],
    distractors: ["الَّذِي", "بْيَعْرِف", "تَعْرَف"],
    resultAr: "اللِّي يَعْرَف",
    resultTr: "lli ya3ref",
    explanation:
      "Relative clauses in Darja pair invariable اللِّي directly with the regular verb (يَعْرَف = 'he knows', no Levantine بـ prefix).",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "algerian-m107",
    dialectId: "algerian",
    unitId: "algerian-u19",
    skillId: "algerian-u19-s2",
    drillKind: "suffix_snap",
    root: "ك-ث-ر",
    promptEn: "Build comparison: 'more than'",
    memoryTip:
      "Algiers softens classical 'akthar min' into snappy kter men — drop the opening a- and keep the comparative short and punchy.",
    stemAr: "___ + مِن",
    morphemes: ["كْثَر", "مِن"],
    distractors: ["أَكْثَر", "شْوِيَّة", "تَاع"],
    resultAr: "كْثَر مِن",
    resultTr: "kter men",
    explanation:
      "Comparatives in Algiers clip the opening vowel and link straight with مِن: كْثَر مِن الْبَارَح ('more than yesterday'). In speech ث sounds like /t/ (kter).",
    errorTagTarget: "dialect_leak",
  },
  {
    id: "algerian-m108",
    dialectId: "algerian",
    unitId: "algerian-u19",
    skillId: "algerian-u19-s4",
    drillKind: "suffix_snap",
    root: "ح-ق-ق",
    promptEn: "Build agreement phrase: 'you're right'",
    memoryTip:
      "Literally 'you have the right' — bounce hard on the doubled q/9 at the end of l7a99 (don't clip the shadda!).",
    stemAr: "عَنْدَك + ___",
    morphemes: ["عَنْدَك", "الْحَقّ"],
    distractors: ["الْحَق", "مَعَك", "مْلِيح"],
    resultAr: "عَنْدَك الْحَقّ",
    resultTr: "3andek l7a99",
    explanation:
      "Algiers agrees warmly with عَنْدَك الْحَقّ ('you're right!'). Keep the shadda on قّ (double 9) and bright Darja 3andek (not Levantine مَعَك حَقّ).",
    errorTagTarget: "shadda_miss",
  },

  // ---- Habitual past (u16) ----
  {
    id: "algerian-m109",
    dialectId: "algerian",
    unitId: "algerian-u16",
    skillId: "algerian-u16-s1",
    drillKind: "prefix_conjugate",
    root: "خ-د-م",
    promptEn: "Build habitual past: 'I used to work'",
    memoryTip:
      "Formula for 'used to': put past kount ('I was') in front of present nakhdem ('I work') — both wear the 'I' marker!",
    stemAr: "___ + نَخْدَم",
    morphemes: ["كُنْت", "نَخْدَم"],
    distractors: ["رَانِي", "رَاح", "بَخْدَم"],
    resultAr: "كُنْت نَخْدَم",
    resultTr: "kount nakhdem",
    explanation:
      "Past كَان + present verb builds both habitual ('used to work') and continuous ('was working') past. Keep Maghrebi نَـ on نَخْدَم (never Shami بـ).",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "algerian-m110",
    dialectId: "algerian",
    unitId: "algerian-u16",
    skillId: "algerian-u16-s1",
    drillKind: "prefix_conjugate",
    root: "ر-و-ح",
    promptEn: "Build habitual past: 'we used to go'",
    memoryTip:
      "Two matching 'we' badges: kounna fuses kount + -na into a doubled nn, and nrou7ou keeps the classic n-...-ou frame.",
    stemAr: "___ + نْرُوحُو",
    morphemes: ["كُنَّا", "نْرُوحُو"],
    distractors: ["كُنَا", "رَانَا", "مْنْرُوح"],
    resultAr: "كُنَّا نْرُوحُو",
    resultTr: "kounna nrou7ou",
    explanation:
      "Hold the doubled نّ in كُنَّا ('we were') and match person with نْرُوحُو ('we go'): كُنَّا نْرُوحُو لَلْبْحَر كُلّ صَيْف ('we used to go to the beach every summer').",
    errorTagTarget: "shadda_miss",
  },
];

export const ALGERIAN_A2_MORPHOLOGY_DRILLS: MorphologyDrillSeed[] = makeA2Drills(
  ALGERIAN_A2_RAW,
  91
);
