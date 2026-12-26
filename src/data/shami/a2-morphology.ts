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
// SHAMI A2 (Beirut / Damascus / Amman urban core) — Units 16–20 (m91..m110)
// ---------------------------------------------------------------------------

const SHAMI_A2_RAW: RawA2Drill[] = [
  // ---- Indirect objects & attached pronouns (u17) ----
  {
    id: "shami-m91",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s1",
    drillKind: "suffix_snap",
    root: "ق-و-ل",
    promptEn: "Build: 'I told you' (to a man)",
    memoryTip:
      "With 'tell', snap dative -illak (doubled ll!) onto 2ult — never bare -ak: 2ultillak.",
    stemAr: "قُلْت + ___",
    morphemes: ["قُلْت", "-ِلَّك"],
    distractors: ["-َك", "-لِي", "قَال"],
    resultAr: "قُلْتِلَّك",
    resultTr: "2ultillak",
    explanation:
      "Saying 'I told you' marks the recipient with dative -لـ (-l-), doubling into -ِلَّك (m.) or -ِلِّك (f.): قُلْتِلَّك (2ultillak) vs قُلْتِلِّك (2ultillik). Hollow قَال drops to قُلْ- before -ت.",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "shami-m92",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s2",
    drillKind: "suffix_snap",
    root: "ع-ط-ي",
    promptEn: "Build double-object chain: 'give it (m.) to her!'",
    memoryTip:
      "Levantine separates the second object: put the recipient (-ha) on the verb, then toss detached yaah ('it m.') after it.",
    stemAr: "عْطِي + ___ + ___",
    morphemes: ["عْطِي", "-هَا", "يَاه"],
    distractors: ["-و", "يَاهَا", "-لِي"],
    resultAr: "عْطِيهَا يَاه",
    resultTr: "3Teeha yaah",
    explanation:
      "Unlike Maghrebi chained suffixes, urban Shami attaches the recipient directly to imperative عْطِي (عْطِيهَا = 'give her', fuller form اعْطِيهَا) and expresses the direct object with detached يَا- (يَاه = 'it m.', يَاهَا = 'it f.').",
    errorTagTarget: "word_order",
  },
  {
    id: "shami-m93",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s1",
    drillKind: "negation_wrap",
    root: "ق-و-ل",
    promptEn: "Negate in urban Shami: 'I didn't tell you (m.)'",
    memoryTip:
      "Keep it clean in the Levant: ONE plain ma right before the whole clitic verb — leave Algerian -ch/-sh behind!",
    stemAr: "___ + قُلْتِلَّك",
    morphemes: ["مَا", "قُلْتِلَّك"],
    distractors: ["ش", "مِش", "لَمْ"],
    resultAr: "مَا قُلْتِلَّك",
    resultTr: "ma 2ultillak",
    explanation:
      "Urban Shami negates past verbs and their attached pronouns with single مَا: مَا قُلْتِلَّك ('I didn't tell you'). Never add Maghrebi/Egyptian -ش, predicate negator مِش, or Fusha لَمْ.",
    errorTagTarget: "dialect_leak",
  },
  {
    id: "shami-m94",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s3",
    drillKind: "suffix_snap",
    root: "ج-ي-ب",
    promptEn: "Build command: 'bring (it) for us!'",
    memoryTip:
      "Café MVP: snap dative -lna ('for us') straight onto short imperative jib -> jiblna.",
    stemAr: "جِبْ + ___",
    morphemes: ["جِبْ", "-لْنَا"],
    distractors: ["-نَا", "-لْهُن", "هَات"],
    resultAr: "جِبْلْنَا",
    resultTr: "jiblna",
    explanation:
      "Recipient 'for us' takes dative -لْنَا (-lna), not direct object -نَا (-na): جِبْلْنَا قَهْوَة ('bring us coffee!'). The long vowel of جِيب shortens in the closed syllable.",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "shami-m95",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s3",
    drillKind: "suffix_snap",
    root: "ب-ع-ت",
    promptEn: "Build: 'he sent to them'",
    memoryTip:
      "Classic Levant signature: th (ث) turns into crisp t (ت), and 'them' softens to -n in ba3atlhon (never Maghrebi -lhoum!).",
    stemAr: "بَعَتْ + ___",
    morphemes: ["بَعَتْ", "-لْهُن"],
    distractors: ["-لْهُم", "-هُن", "-لْنَا"],
    resultAr: "بَعَتْلْهُن",
    resultTr: "ba3atlhon",
    explanation:
      "Dative -لْهُن (-lhon, 'to them') snaps onto urban بَعَتْ (from classical بَعَثَ). Keep the Levantine -ن ending rather than Algerian -لْهُم.",
    errorTagTarget: "dialect_leak",
  },
  {
    id: "shami-m96",
    dialectId: "shami",
    unitId: "shami-u17",
    skillId: "shami-u17-s4",
    drillKind: "suffix_snap",
    root: "ع-ل-ي",
    promptEn: "Build: 'on you / your turn / you owe' (to a woman)",
    memoryTip:
      "Watch the preposition twist: after 3ala, feminine 'you' stretches into -ki (3aleeki), not short -ik!",
    stemAr: "عَلِيـ + ___",
    morphemes: ["عَلِيـ", "-كِي"],
    distractors: ["-َك", "-ِك", "-هَا"],
    resultAr: "عَلِيكِي",
    resultTr: "3aleeki",
    explanation:
      "On عَلَى ('on / against / owed by'), masculine 'you' is عَلَيْك (3aleek) while feminine 'you' takes long-vowel -كِي: عَلِيكِي (3aleeki). Never clip it to bare -ِك.",
    errorTagTarget: "gender_flip",
  },

  // ---- Wishes, obligations & modals (u18) ----
  {
    id: "shami-m97",
    dialectId: "shami",
    unitId: "shami-u18",
    skillId: "shami-u18-s2",
    drillKind: "negation_wrap",
    root: "ق-د-ر",
    promptEn: "Negate modal: 'I can't'",
    memoryTip:
      "Pair single ma with indicative ba2dar — unlike biddi/laazim, 'can' keeps its b- right after ma (ma ba2dar).",
    stemAr: "___ + ___",
    morphemes: ["مَا", "بَقْدَر"],
    distractors: ["مِش", "ش", "أَقْدَر"],
    resultAr: "مَا بَقْدَر",
    resultTr: "ma ba2dar",
    explanation:
      "Verbal 'I can't' is مَا بَقْدَر (ma ba2dar) — keep the بـ prefix and skip any closing -ش. Damascus and Beirut also widely use مَا فِيِّي ('I can't'), while Amman favors مَا فِينِي.",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m98",
    dialectId: "shami",
    unitId: "shami-u18",
    skillId: "shami-u18-s1",
    drillKind: "negation_wrap",
    root: "ل-ز-م",
    promptEn: "Negate obligation: 'no need / you don't have to'",
    memoryTip:
      "Treat laazim like an adjective in Shami: negate it with mish (Amman/Palestine) or mu (Damascus/Syria/Beirut) -> mish laazim / moo laazim.",
    stemAr: "___ + لَازِم",
    morphemes: ["مِش", "لَازِم"],
    distractors: ["ش", "لَا يَجِب", "بْلَازِم"],
    resultAr: "مِش لَازِم",
    resultTr: "mish laazim",
    explanation:
      "Spoken Shami says مِش لَازِم (Amman/Palestine) alongside مُو لَازِم (Damascus/Syria/Beirut) for 'no need / shouldn't', replacing stiff Fusha لَا يَجِب. Contrast with Maghrebi مَا لَازَمْش ('must NOT').",
    errorTagTarget: "fusha_leak",
  },
  {
    id: "shami-m99",
    dialectId: "shami",
    unitId: "shami-u18",
    skillId: "shami-u18-s2",
    drillKind: "prefix_conjugate",
    root: "م-ك-ن",
    promptEn: "Build modal + subjunctive: 'could I go / maybe I'll go'",
    memoryTip:
      "Rule of thumb after modals (biddi, laazim, mumkin): kick the habitual b- prefix right off the next verb!",
    stemAr: "مُمْكِن + ___",
    morphemes: ["مُمْكِن", "رُوح"],
    distractors: ["بْرُوح", "سَأَذْهَب", "ش"],
    resultAr: "مُمْكِن رُوح",
    resultTr: "mumkin roo7",
    explanation:
      "After modal مُمْكِن ('maybe / can I?'), urban Shami uses the bare subjunctive without بـ: مُمْكِن رُوح (or أَرُوح), never مُمْكِن بْرُوح or Fusha سَأَذْهَب.",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m100",
    dialectId: "shami",
    unitId: "shami-u18",
    skillId: "shami-u18-s3",
    drillKind: "suffix_snap",
    root: "ح-ب-ب",
    promptEn: "Build polite request: 'I'd like / I wanted to' (softer than biddi)",
    memoryTip:
      "Swap blunt biddi for warm 7abbeet ('I liked/wanted') — hold that doubled bb before long -eet!",
    stemAr: "___ + ___",
    morphemes: ["حَبّ-", "-ِيت"],
    distractors: ["حَب-", "-نَا", "أُرِيدُ"],
    resultAr: "حَبِّيت",
    resultTr: "7abbeet",
    explanation:
      "Doubled (geminate) root ح-ب-ب keeps its shadda on بّ and adds -ِيت (-eet) in the past: حَبِّيت قُلَّك ('I wanted to tell you'). For wishes/regrets ('if only'), pair it with يَا رَيْت.",
    errorTagTarget: "shadda_miss",
  },

  // ---- Street vs polite registers & everyday loans (u20) ----
  {
    id: "shami-m101",
    dialectId: "shami",
    unitId: "shami-u20",
    skillId: "shami-u20-s1",
    drillKind: "prefix_conjugate",
    root: null,
    promptEn: "Conjugate everyday loan verb: 'I check (messages/prices)'",
    memoryTip:
      "English 'check' morphs straight into Form II shayyak: snap Shami b- in front and bounce on the doubled yy -> bshayyik.",
    stemAr: "___ + ___",
    morphemes: ["بْـ", "شَيِّك"],
    distractors: ["نْـ", "شَيِك", "عَمِّل"],
    resultAr: "بْشَيِّك",
    resultTr: "bshayyik",
    explanation:
      "Everyday loan verbs like شَيَّك ('check') follow Form II (فَعَّل / بْفَعِّل) with a doubled middle consonant: بْشَيِّك ('I check'), never missing-shadda شَيِك or Maghrebi نْـ.",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m102",
    dialectId: "shami",
    unitId: "shami-u20",
    skillId: "shami-u20-s1",
    drillKind: "negation_wrap",
    root: null,
    promptEn: "Negate everyday loan verb: 'I don't cancel'",
    memoryTip:
      "Loan verbs obey full Shami rules: single ma right before bkansil ('cancel') — zero closing -sh!",
    stemAr: "___ + بْكَنْسِل",
    morphemes: ["مَا", "بْكَنْسِل"],
    distractors: ["ش", "مِش", "نْكَنْسِل"],
    resultAr: "مَا بْكَنْسِل",
    resultTr: "ma bkansil",
    explanation:
      "English 'cancel' becomes integrated verb كَنْسَل / بْكَنْسِل across Beirut, Damascus, and Amman. Negate it with plain مَا (never Maghrebi مَا ... ش or نْكَنْسِل).",
    errorTagTarget: "dialect_leak",
  },
  {
    id: "shami-m103",
    dialectId: "shami",
    unitId: "shami-u20",
    skillId: "shami-u20-s1",
    drillKind: "prefix_conjugate",
    root: null,
    promptEn: "Conjugate everyday loan verb: 'you (m.) save (a contact/file)'",
    memoryTip:
      "English 'save' turns into sayyaf: stack Shami habitual b- + 'you' t- up front -> btsayyif.",
    stemAr: "___ + سَيِّف",
    morphemes: ["بْتْـ", "سَيِّف"],
    distractors: ["بْـ", "نْـ", "تْـ"],
    resultAr: "بْتْسَيِّف",
    resultTr: "btsayyif",
    explanation:
      "Indicative 2sg masculine ('you save') combines Shami بْـ + تْـ before Form II stem سَيِّف: بْتْسَيِّف (btsayyif). Bare تْـ is only for subjunctive/after modals (بِدَّك تْسَيِّف).",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m104",
    dialectId: "shami",
    unitId: "shami-u20",
    skillId: "shami-u20-s4",
    drillKind: "suffix_snap",
    root: "ك-ر-م",
    promptEn: "Build polite Levantine reply: 'gladly / you got it!' (to a man)",
    memoryTip:
      "Upgrade blunt 'ok' to warm Levantine hospitality: literally 'may your eye be honored' — match -ak (m.) vs -ik (f.)!",
    stemAr: "تِكْرَم + عَيْن + ___",
    morphemes: ["تِكْرَم", "عَيْن", "-َك"],
    distractors: ["-ِك", "-و", "عَفْواً"],
    resultAr: "تِكْرَم عَيْنَك",
    resultTr: "tikram 3aynak",
    explanation:
      "Instead of flat street مَاشِي / أُوكِي, polite urban Shami responds with تِكْرَم عَيْنَك (to a man) or تِكْرَم عَيْنِك (to a woman) — warm, idiomatic, and universally appreciated.",
    errorTagTarget: "gender_flip",
  },

  // ---- Relative clauses, comparisons & opinions (u19) ----
  {
    id: "shami-m105",
    dialectId: "shami",
    unitId: "shami-u19",
    skillId: "shami-u19-s1",
    drillKind: "prefix_conjugate",
    root: "ع-ر-ف",
    promptEn: "Build relative clause: 'the one who knows'",
    memoryTip:
      "One invariable word (illi) replaces all six classical forms — then keep Shami's b- on bya3rif!",
    stemAr: "___ + ___",
    morphemes: ["الِّي", "بْيَعْرِف"],
    distractors: ["الَّذِي", "يَعْرَف", "الَّتِي"],
    resultAr: "الِّي بْيَعْرِف",
    resultTr: "illi bya3rif",
    explanation:
      "Spoken Shami uses invariable الِّي (also يَلِّي or spelled اللِّي) for 'who/which/that' — never Fusha الَّذِي or الَّتِي — and keeps habitual بْـ on the following verb (بْيَعْرِف, not Maghrebi يَعْرَف).",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m106",
    dialectId: "shami",
    unitId: "shami-u19",
    skillId: "shami-u19-s4",
    drillKind: "suffix_snap",
    root: "ر-أ-ي",
    promptEn: "Build opinion opener: 'in my opinion'",
    memoryTip:
      "Swap English 'IN my opinion' for Shami 'WITH my opinion': b- + ra2y + -i fuses straight into bra2yi!",
    stemAr: "___ + رَأْي + ___",
    morphemes: ["بْـ", "رَأْي", "-ِي"],
    distractors: ["فِي", "-َك", "عَنْ"],
    resultAr: "بْرَأْيِي",
    resultTr: "bra2yi",
    explanation:
      "Everyday Shami says بْرَأْيِي (bra2yi, 'in my opinion') with preposition بْـ + noun رَأْي + possessive -ِي, sounding far more natural than textbook فِي رَأْيِي.",
    errorTagTarget: "suffix_pronoun",
  },
  {
    id: "shami-m107",
    dialectId: "shami",
    unitId: "shami-u19",
    skillId: "shami-u19-s2",
    drillKind: "suffix_snap",
    root: "ك-ث-ر",
    promptEn: "Build comparison: 'more than'",
    memoryTip:
      "Shami keeps the opening a- but softens classical th (ث) to crisp t (ت): aktar min (not akthar, not clipped kter).",
    stemAr: "___ + مِن",
    morphemes: ["أَكْتَر", "مِن"],
    distractors: ["أَكْثَر", "كْتَر", "مِتْل"],
    resultAr: "أَكْتَر مِن",
    resultTr: "aktar min",
    explanation:
      "Urban Levantine pronounces comparative أَكْثَر as أَكْتَر (aktar) and links straight with مِن: أَكْتَر مِن مْبَارِح ('more than yesterday'). Leave Fusha أَكْثَر and Algerian كْتَر aside.",
    errorTagTarget: "fusha_leak",
  },
  {
    id: "shami-m108",
    dialectId: "shami",
    unitId: "shami-u19",
    skillId: "shami-u19-s4",
    drillKind: "suffix_snap",
    root: "ح-ق-ق",
    promptEn: "Build agreement phrase: 'you're right' (to a man)",
    memoryTip:
      "Levantine says 'with you is truth' (ma3ak 7a22) — bounce firmly on that doubled q/2 at the end!",
    stemAr: "___ + ___",
    morphemes: ["مَعَك", "حَقّ"],
    distractors: ["حَق", "عَنْدَك", "مَعِك"],
    resultAr: "مَعَك حَقّ",
    resultTr: "ma3ak 7a22",
    explanation:
      "Urban Shami agrees warmly with مَعَك حَقّ (m.) / مَعِك حَقّ (f.) — literally 'you have truth with you', keeping the shadda on قّ (never Algerian عَنْدَك الْحَقّ).",
    errorTagTarget: "shadda_miss",
  },

  // ---- Past storytelling & habitual chains (u16) ----
  {
    id: "shami-m109",
    dialectId: "shami",
    unitId: "shami-u16",
    skillId: "shami-u16-s1",
    drillKind: "prefix_conjugate",
    root: "ش-غ-ل",
    promptEn: "Build habitual past: 'I used to work'",
    memoryTip:
      "Match both verbs to 'I': past kunt ('I was') + bare ashtighil ('I work') — no b- needed after kunt!",
    stemAr: "___ + ___",
    morphemes: ["كُنْت", "أَشْتِغِل"],
    distractors: ["نَشْتِغِل", "رَح", "عَم"],
    resultAr: "كُنْت أَشْتِغِل",
    resultTr: "kunt ashtighil",
    explanation:
      "Habitual past pairs conjugated كَان (كُنْت = 'I was') directly with the bare subjunctive verb (أَشْتِغِل = 'I work') in Beirut/Damascus speech. For 'I was working (right then)', add عَم: كُنْت عَم بَشْتِغِل.",
    errorTagTarget: "prefix_verb",
  },
  {
    id: "shami-m110",
    dialectId: "shami",
    unitId: "shami-u16",
    skillId: "shami-u16-s1",
    drillKind: "prefix_conjugate",
    root: "ر-و-ح",
    promptEn: "Build habitual past: 'we used to go'",
    memoryTip:
      "Hold the doubled nn in kunna ('we were') and pair it with lean Levantine nroo7 — zero extra -ou tail!",
    stemAr: "___ + ___",
    morphemes: ["كُنَّا", "نْرُوح"],
    distractors: ["كُنَا", "نْرُوحُو", "رَح"],
    resultAr: "كُنَّا نْرُوح",
    resultTr: "kunna nroo7",
    explanation:
      "Keep the shadda on نّ in كُنَّا ('we were') and match person with Shami نْرُوح ('we go', no Maghrebi -و ending): كُنَّا نْرُوح عَ الْبَحْر كِلّ صَيْف ('we used to go to the beach every summer').",
    errorTagTarget: "shadda_miss",
  },
];

export const SHAMI_A2_MORPHOLOGY_DRILLS: MorphologyDrillSeed[] = makeA2Drills(
  SHAMI_A2_RAW,
  91
);
