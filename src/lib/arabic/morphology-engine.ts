import type { DialectId } from "@/db/schema";
import { stripArabicDiacritics } from "./translit";

export type CliticSlotRole =
  | "neg_open"
  | "prefix"
  | "stem"
  | "object"
  | "indirect"
  | "neg_close";

export interface CliticSlot {
  id: string;
  label: string;
  slotRole: CliticSlotRole;
  text: string;
  isDistractor?: boolean;
}

export interface CliticSurgeryTemplate {
  id: string;
  dialectId: DialectId;
  promptEn: string;
  resultAr: string;
  resultPlain: string;
  resultTr: string;
  explanation: string;
  errorTagTarget: string;
  slots: CliticSlot[];
  expectedOrder: string[];
  unitMin: number;
}

function tpl(
  data: Omit<CliticSurgeryTemplate, "resultPlain">
): CliticSurgeryTemplate {
  return {
    ...data,
    resultPlain: stripArabicDiacritics(data.resultAr),
  };
}

export const CLITIC_SURGERY_TEMPLATES: readonly CliticSurgeryTemplate[] = [
  // =========================================================================
  // ALGERIAN DARJA — 26 authentic clitic surgery templates (20 A0–A1 + 6 A2)
  // =========================================================================
  tpl({
    id: "dz-cs-ma-na3rafch",
    dialectId: "algerian",
    promptEn: "I don't know",
    resultAr: "مَا نَعْرَفْش",
    resultTr: "ma na3rafch",
    explanation: "Darja wraps present verbs with مَا ... ش around the ن- 'I' form.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 1,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نَـ" },
      { id: "stem", label: "know", slotRole: "stem", text: "عْرَف" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "Shami I", slotRole: "prefix", text: "بَـ", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-3andich",
    dialectId: "algerian",
    promptEn: "I don't have",
    resultAr: "مَا عَنْدِيش",
    resultTr: "ma 3andich",
    explanation: "Pseudo-verb عَنْد takes -ي ('me') inside the مَا ... ش bracket.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 1,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "at/have", slotRole: "stem", text: "عَنْد" },
      { id: "obj", label: "me", slotRole: "object", text: "ـِي" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "noun neg", slotRole: "neg_open", text: "مَاشِي", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-ranich",
    dialectId: "algerian",
    promptEn: "I am not",
    resultAr: "مَا رَانِيش",
    resultTr: "ma ranich",
    explanation: "Present-state copula رَا- takes -نِي ('I') and wraps with مَا ... ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 1,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "copula", slotRole: "stem", text: "رَا" },
      { id: "obj", label: "I", slotRole: "object", text: "ـنِي" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "you (m)", slotRole: "object", text: "ـك", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-n9darch",
    dialectId: "algerian",
    promptEn: "I can't",
    resultAr: "مَا نَقْدَرْش",
    resultTr: "ma na9darch",
    explanation: "Attach Darja ن- ('I') to قْدَر and close negation with -ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نَـ" },
      { id: "stem", label: "be able", slotRole: "stem", text: "قْدَر" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "Shami neg", slotRole: "neg_open", text: "مِش", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem", "neg2"],
  }),
  tpl({
    id: "dz-cs-goul-li",
    dialectId: "algerian",
    promptEn: "Tell me!",
    resultAr: "قُولْلِي",
    resultTr: "goulli",
    explanation: "Indirect object marker لْـ + -ي ('to me') fuses directly onto the imperative قُول.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 2,
    slots: [
      { id: "stem", label: "say/tell", slotRole: "stem", text: "قُول" },
      { id: "ind", label: "to me", slotRole: "indirect", text: "ـلِي" },
      { id: "d1", label: "to him", slotRole: "indirect", text: "ـلُو", isDistractor: true },
      { id: "d2", label: "you (m)", slotRole: "object", text: "ـك", isDistractor: true },
    ],
    expectedOrder: ["stem", "ind"],
  }),
  tpl({
    id: "dz-cs-3tihalu",
    dialectId: "algerian",
    promptEn: "Give it (f) to him!",
    resultAr: "عْطِيهَالُو",
    resultTr: "3Tihalo",
    explanation: "Direct object (-هَا 'it f') ALWAYS snaps before indirect object (-لُو 'to him').",
    errorTagTarget: "word_order",
    unitMin: 4,
    slots: [
      { id: "stem", label: "give!", slotRole: "stem", text: "عْطِي" },
      { id: "obj", label: "it (f)", slotRole: "object", text: "ـهَا" },
      { id: "ind", label: "to him", slotRole: "indirect", text: "ـلُو" },
      { id: "d1", label: "to me", slotRole: "indirect", text: "ـلِي", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj", "ind"],
  }),
  tpl({
    id: "dz-cs-ma-goultlekch",
    dialectId: "algerian",
    promptEn: "I didn't tell you",
    resultAr: "مَا قُلْتْلَكْش",
    resultTr: "ma goultlekch",
    explanation: "Full Algiers clitic chain: neg open -> stem -> 'I' (-ت) -> 'to you' (-لَك) -> neg close (-ش).",
    errorTagTarget: "negation_sh_drop",
    unitMin: 5,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "told (root)", slotRole: "stem", text: "قُلْ" },
      { id: "obj", label: "I (past)", slotRole: "object", text: "ـت" },
      { id: "ind", label: "to you", slotRole: "indirect", text: "ـلَك" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "Shami neg", slotRole: "neg_open", text: "لَيْسَ", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "ind", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-cheftekch",
    dialectId: "algerian",
    promptEn: "I didn't see you",
    resultAr: "مَا شَفْتَكْش",
    resultTr: "ma cheftekch",
    explanation: "Keep the object suffix -ك inside the negation bracket before closing with -ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 4,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "saw (I)", slotRole: "stem", text: "شَفْت" },
      { id: "obj", label: "you", slotRole: "object", text: "ـَك" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "him", slotRole: "object", text: "ـو", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-rani",
    dialectId: "algerian",
    promptEn: "I am (right now)",
    resultAr: "رَانِي",
    resultTr: "rani",
    explanation: "The signature Algiers copula رَا- takes -نِي for 'I' before adjectives, places, or participles.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 1,
    slots: [
      { id: "stem", label: "copula", slotRole: "stem", text: "رَا" },
      { id: "obj", label: "I", slotRole: "object", text: "ـنِي" },
      { id: "d1", label: "you (m)", slotRole: "object", text: "ـك", isDistractor: true },
      { id: "d2", label: "he", slotRole: "object", text: "ـهُو", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "dz-cs-bghit",
    dialectId: "algerian",
    promptEn: "I want / wanted",
    resultAr: "بْغِيت",
    resultTr: "bghit",
    explanation: "Defective verb بْغَى shifts its final vowel to -يـ before the past 1st-person suffix -ت.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 2,
    slots: [
      { id: "pfx", label: "verb stem", slotRole: "prefix", text: "بْ" },
      { id: "stem", label: "want (root)", slotRole: "stem", text: "ـغِي" },
      { id: "obj", label: "I (past)", slotRole: "object", text: "ـت" },
      { id: "d1", label: "Shami want", slotRole: "stem", text: "بِدّ", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  tpl({
    id: "dz-cs-ncharji",
    dialectId: "algerian",
    promptEn: "I charge (my phone)",
    resultAr: "نْشَارْجِي",
    resultTr: "ncharji",
    explanation: "French loans plug straight into Algiers Arabic morphology: ن- prefix + loan stem + -ي ending.",
    errorTagTarget: "prefix_verb",
    unitMin: 3,
    slots: [
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نْـ" },
      { id: "stem", label: "charge (FR)", slotRole: "stem", text: "شَارْج" },
      { id: "obj", label: "loan ending", slotRole: "object", text: "ـِي" },
      { id: "d1", label: "Shami I", slotRole: "prefix", text: "بَـ", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  tpl({
    id: "dz-cs-tbricoli",
    dialectId: "algerian",
    promptEn: "You tinker / fix things",
    resultAr: "تْبْرِيكُولِي",
    resultTr: "tbricoli",
    explanation: "French 'bricoler' takes the Darja 2nd-person prefix تْـ and the defective loan ending -ي.",
    errorTagTarget: "prefix_verb",
    unitMin: 3,
    slots: [
      { id: "pfx", label: "you (present)", slotRole: "prefix", text: "تْـ" },
      { id: "stem", label: "bricoler (FR)", slotRole: "stem", text: "بْرِيكُول" },
      { id: "obj", label: "loan ending", slotRole: "object", text: "ـِي" },
      { id: "d1", label: "he", slotRole: "prefix", text: "يْـ", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  tpl({
    id: "dz-cs-ma-bghitch",
    dialectId: "algerian",
    promptEn: "I didn't want / don't want",
    resultAr: "مَا بْغِيتْش",
    resultTr: "ma bghitch",
    explanation: "Past-form بْغِيت ('I want/wanted') wraps cleanly inside مَا ... ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "want (stem)", slotRole: "stem", text: "بْغِي" },
      { id: "obj", label: "I (past)", slotRole: "object", text: "ـت" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "neg noun", slotRole: "neg_open", text: "مَاشِي", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-fhemtch",
    dialectId: "algerian",
    promptEn: "I didn't understand",
    resultAr: "مَا فْهَمْتْش",
    resultTr: "ma fhemtch",
    explanation: "Keep the past suffix -ت attached to the stem, then close with -ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "understood", slotRole: "stem", text: "فْهَم" },
      { id: "obj", label: "I (past)", slotRole: "object", text: "ـت" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "we (past)", slotRole: "object", text: "ـنَا", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-ndirhalek",
    dialectId: "algerian",
    promptEn: "I'll do it (f) for you",
    resultAr: "نْدِيرْهَالَك",
    resultTr: "ndirhalek",
    explanation: "Prefix نْـ ('I') + دِير ('do') + direct object -هَا ('it f') + indirect -لَك ('for you').",
    errorTagTarget: "word_order",
    unitMin: 5,
    slots: [
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نْـ" },
      { id: "stem", label: "do", slotRole: "stem", text: "دِير" },
      { id: "obj", label: "it (f)", slotRole: "object", text: "ـهَا" },
      { id: "ind", label: "for you", slotRole: "indirect", text: "ـلَك" },
      { id: "d1", label: "for him", slotRole: "indirect", text: "ـلُو", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj", "ind"],
  }),
  tpl({
    id: "dz-cs-ma-rakch",
    dialectId: "algerian",
    promptEn: "You (m) are not",
    resultAr: "مَا رَاكْش",
    resultTr: "ma rakch",
    explanation: "Masculine copula رَاك sits inside the مَا ... ش negation frame.",
    errorTagTarget: "gender_flip",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "copula", slotRole: "stem", text: "رَا" },
      { id: "obj", label: "you (m)", slotRole: "object", text: "ـك" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "you (f)", slotRole: "object", text: "ـكِي", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-ma-rakich",
    dialectId: "algerian",
    promptEn: "You (f) are not",
    resultAr: "مَا رَاكِيش",
    resultTr: "ma rakich",
    explanation: "Feminine copula keeps the -ي vowel (-كِي) before the closing -ش.",
    errorTagTarget: "gender_flip",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "copula", slotRole: "stem", text: "رَا" },
      { id: "obj", label: "you (f)", slotRole: "object", text: "ـكِي" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "you (m)", slotRole: "object", text: "ـك", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-chrito",
    dialectId: "algerian",
    promptEn: "I bought it (m)",
    resultAr: "شْرِيتُو",
    resultTr: "chrito",
    explanation: "Attach the masculine object suffix -و ('it/him') directly after the past-tense -ت.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 3,
    slots: [
      { id: "stem", label: "bought", slotRole: "stem", text: "شْرِي" },
      { id: "ind", label: "I (past)", slotRole: "indirect", text: "ـت" },
      { id: "obj", label: "it (m)", slotRole: "object", text: "ـو" },
      { id: "d1", label: "it (f)", slotRole: "object", text: "ـهَا", isDistractor: true },
    ],
    expectedOrder: ["stem", "ind", "obj"],
  }),
  tpl({
    id: "dz-cs-nabghik",
    dialectId: "algerian",
    promptEn: "I like / love you",
    resultAr: "نَبْغِيك",
    resultTr: "nabghik",
    explanation: "Present prefix نَـ ('I') pairs with direct object -ك ('you').",
    errorTagTarget: "prefix_verb",
    unitMin: 3,
    slots: [
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نَـ" },
      { id: "stem", label: "like/love", slotRole: "stem", text: "بْغِي" },
      { id: "obj", label: "you", slotRole: "object", text: "ـك" },
      { id: "d1", label: "Shami I", slotRole: "prefix", text: "بَـ", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  tpl({
    id: "dz-cs-yjibhalna",
    dialectId: "algerian",
    promptEn: "He brings it (f) to us",
    resultAr: "يْجِيبْهَالْنَا",
    resultTr: "yjibhalna",
    explanation: "Order is always: subject prefix (يْـ) + stem (جِيب) + direct object (-هَا) + indirect object (-لْنَا).",
    errorTagTarget: "word_order",
    unitMin: 6,
    slots: [
      { id: "pfx", label: "he (present)", slotRole: "prefix", text: "يْـ" },
      { id: "stem", label: "bring", slotRole: "stem", text: "جِيب" },
      { id: "obj", label: "it (f)", slotRole: "object", text: "ـهَا" },
      { id: "ind", label: "to us", slotRole: "indirect", text: "ـلْنَا" },
      { id: "d1", label: "to them", slotRole: "indirect", text: "ـلْهُم", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj", "ind"],
  }),
  // --- A2 Darja clitic surgery templates (unitMin: 16..20) ---
  tpl({
    id: "dz-cs-a2-ma-goultlhoumch",
    dialectId: "algerian",
    promptEn: "I didn't tell them",
    resultAr: "مَا قُلْتْلْهُمْش",
    resultTr: "ma goultlhoumch",
    explanation:
      "Attach the 3rd-person plural indirect clitic -لْهُم ('to them') to قُلْت ('I told'), then wrap the chain in مَا ... ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 16,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "I told", slotRole: "stem", text: "قُلْت" },
      { id: "ind", label: "to them", slotRole: "indirect", text: "ـلْهُم" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "to you", slotRole: "indirect", text: "ـلَك", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "ind", "neg2"],
  }),
  tpl({
    id: "dz-cs-a2-ma-n9adrouch",
    dialectId: "algerian",
    promptEn: "We can't",
    resultAr: "مَا نَقَدْرُوش",
    resultTr: "ma n9adrouch",
    explanation:
      "Algiers Darja marks 'we' with نَـ plus plural -و around قَدْر ('be able'), then clamps the whole verb with مَا ... ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 16,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "we (present)", slotRole: "prefix", text: "نَـ" },
      { id: "stem", label: "can (pl)", slotRole: "stem", text: "قَدْرُو" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "he (present)", slotRole: "prefix", text: "يَـ", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem", "neg2"],
  }),
  tpl({
    id: "dz-cs-a2-ma-3tithalouch",
    dialectId: "algerian",
    promptEn: "I didn't give it (f) to him",
    resultAr: "مَا عْطِيتْهَالُوش",
    resultTr: "ma 3Tithalouch",
    explanation:
      "Full double-clitic negation chain: مَا + past stem عْطِيت + direct object -هَا ('it f') + indirect object -لُو ('to him') + closing -ش.",
    errorTagTarget: "word_order",
    unitMin: 17,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "I gave", slotRole: "stem", text: "عْطِيت" },
      { id: "obj", label: "it (f)", slotRole: "object", text: "ـهَا" },
      { id: "ind", label: "to him", slotRole: "indirect", text: "ـلُو" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "to her", slotRole: "indirect", text: "ـلْهَا", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "ind", "neg2"],
  }),
  tpl({
    id: "dz-cs-a2-ma-khassnich",
    dialectId: "algerian",
    promptEn: "I don't need / I'm not missing",
    resultAr: "مَا خَصّْنِيش",
    resultTr: "ma khassnich",
    explanation:
      "Impersonal pseudo-verb خَصّ ('be missing/needed') takes -نِي ('me') directly inside the مَا ... ش negation frame.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 17,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "need/lack", slotRole: "stem", text: "خَصّ" },
      { id: "obj", label: "me", slotRole: "object", text: "ـنِي" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "you (m)", slotRole: "object", text: "ـَك", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj", "neg2"],
  }),
  tpl({
    id: "dz-cs-a2-ncharjih",
    dialectId: "algerian",
    promptEn: "I'll charge it (m)",
    resultAr: "نْشَارْجِيه",
    resultTr: "ncharjih",
    explanation:
      "French loan verbs take Arabic object clitics smoothly: نْـ ('I') + شَارْجِي ('charge') + -ه ('it m').",
    errorTagTarget: "suffix_pronoun",
    unitMin: 18,
    slots: [
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "نْـ" },
      { id: "stem", label: "charge (FR)", slotRole: "stem", text: "شَارْجِي" },
      { id: "obj", label: "it (m)", slotRole: "object", text: "ـه" },
      { id: "d1", label: "Shami I", slotRole: "prefix", text: "بَـ", isDistractor: true },
      { id: "d2", label: "it (f)", slotRole: "object", text: "ـهَا", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  tpl({
    id: "dz-cs-a2-ma-ncharjiwch",
    dialectId: "algerian",
    promptEn: "We don't charge / top up",
    resultAr: "مَا نْشَارْجِيُوش",
    resultTr: "ma ncharjiwch",
    explanation:
      "Algiers plural on French loan verbs combines نْـ + stem + -يُو (-iw) inside the مَا ... ش negation clamp.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 19,
    slots: [
      { id: "neg1", label: "neg open", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "we (present)", slotRole: "prefix", text: "نْـ" },
      { id: "stem", label: "charge (FR, pl)", slotRole: "stem", text: "شَارْجِيو" },
      { id: "neg2", label: "neg close", slotRole: "neg_close", text: "ـش" },
      { id: "d1", label: "noun neg", slotRole: "neg_open", text: "مَاشِي", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem", "neg2"],
  }),

  // =========================================================================
  // SHAMI (Levantine) — 20 authentic clitic surgery templates (16 A0–A1 + 4 A2)
  // =========================================================================
  tpl({
    id: "shami-cs-biddi",
    dialectId: "shami",
    promptEn: "I want",
    resultAr: "بِدِّي",
    resultTr: "biddi",
    explanation: "Shami pseudo-verb بِدّ ('want') attaches possessive suffixes — -ي marks 'I'.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 1,
    slots: [
      { id: "stem", label: "want", slotRole: "stem", text: "بِدّ" },
      { id: "obj", label: "my / I", slotRole: "object", text: "ـِي" },
      { id: "d1", label: "Darja want", slotRole: "stem", text: "بْغِيت", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-biddak",
    dialectId: "shami",
    promptEn: "You (m) want",
    resultAr: "بِدَّك",
    resultTr: "biddak",
    explanation: "Attach masculine -َك ('your/you m') onto بِدّ.",
    errorTagTarget: "gender_flip",
    unitMin: 1,
    slots: [
      { id: "stem", label: "want", slotRole: "stem", text: "بِدّ" },
      { id: "obj", label: "you (m)", slotRole: "object", text: "ـَك" },
      { id: "d1", label: "you (f)", slotRole: "object", text: "ـِك", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-biddik",
    dialectId: "shami",
    promptEn: "You (f) want",
    resultAr: "بِدِّك",
    resultTr: "biddik",
    explanation: "Use kasra (-ِك) on بِدّ when addressing a woman.",
    errorTagTarget: "gender_flip",
    unitMin: 1,
    slots: [
      { id: "stem", label: "want", slotRole: "stem", text: "بِدّ" },
      { id: "obj", label: "you (f)", slotRole: "object", text: "ـِك" },
      { id: "d1", label: "you (m)", slotRole: "object", text: "ـَك", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-biddo",
    dialectId: "shami",
    promptEn: "He wants",
    resultAr: "بِدّو",
    resultTr: "biddo",
    explanation: "In urban Shami, -و (-o) marks 'he / him' on pseudo-verbs and nouns.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 1,
    slots: [
      { id: "stem", label: "want", slotRole: "stem", text: "بِدّ" },
      { id: "obj", label: "he / him", slotRole: "object", text: "ـو" },
      { id: "d1", label: "she / her", slotRole: "object", text: "ـهَا", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-biddha",
    dialectId: "shami",
    promptEn: "She wants",
    resultAr: "بِدْهَا",
    resultTr: "biddha",
    explanation: "Attach -هَا ('she/her') directly onto the want pseudo-verb بِدّ.",
    errorTagTarget: "gender_flip",
    unitMin: 1,
    slots: [
      { id: "stem", label: "want", slotRole: "stem", text: "بِدْ" },
      { id: "obj", label: "she / her", slotRole: "object", text: "ـهَا" },
      { id: "d1", label: "he / him", slotRole: "object", text: "ـو", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-ma-ba3rif",
    dialectId: "shami",
    promptEn: "I don't know",
    resultAr: "مَا بِعْرِف",
    resultTr: "ma ba3rif",
    explanation: "Urban Shami negates verbs with plain مَا — never add Darja/Egyptian trailing -ش!",
    errorTagTarget: "negation_sh_drop",
    unitMin: 1,
    slots: [
      { id: "neg1", label: "negate", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "بِـ" },
      { id: "stem", label: "know", slotRole: "stem", text: "عْرِف" },
      { id: "d1", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
      { id: "d2", label: "Darja I", slotRole: "prefix", text: "نَـ", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem"],
  }),
  tpl({
    id: "shami-cs-qiltillak",
    dialectId: "shami",
    promptEn: "I told you (m)",
    resultAr: "قِلْتِلَّك",
    resultTr: "qiltillak",
    explanation: "Fuse past verb قِلْت ('I said') directly with indirect object -إِلَّك ('to you m').",
    errorTagTarget: "suffix_pronoun",
    unitMin: 4,
    slots: [
      { id: "stem", label: "said", slotRole: "stem", text: "قِلْ" },
      { id: "obj", label: "I (past)", slotRole: "object", text: "ـتِ" },
      { id: "ind", label: "to you (m)", slotRole: "indirect", text: "ـلَّك" },
      { id: "d1", label: "to her", slotRole: "indirect", text: "ـلْهَا", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj", "ind"],
  }),
  tpl({
    id: "shami-cs-3ateyto",
    dialectId: "shami",
    promptEn: "I gave him / it (m)",
    resultAr: "عَطِيتُو",
    resultTr: "3aTeyto",
    explanation: "Defective verb عَطَى takes -يْت ('I gave') plus masculine object clitic -و.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 4,
    slots: [
      { id: "stem", label: "give (root)", slotRole: "stem", text: "عَطِي" },
      { id: "ind", label: "I (past)", slotRole: "indirect", text: "ـت" },
      { id: "obj", label: "him / it (m)", slotRole: "object", text: "ـو" },
      { id: "d1", label: "her / it (f)", slotRole: "object", text: "ـهَا", isDistractor: true },
    ],
    expectedOrder: ["stem", "ind", "obj"],
  }),
  tpl({
    id: "shami-cs-ma-shiftak",
    dialectId: "shami",
    promptEn: "I didn't see you (m)",
    resultAr: "مَا شِفْتَك",
    resultTr: "ma shiftak",
    explanation: "Plain مَا negates past verbs in Shami — object suffix -َك sits right at the end with no -ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 3,
    slots: [
      { id: "neg1", label: "negate", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "saw (I)", slotRole: "stem", text: "شِفْت" },
      { id: "obj", label: "you (m)", slotRole: "object", text: "ـَك" },
      { id: "d1", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj"],
  }),
  tpl({
    id: "shami-cs-3am-ba7ki",
    dialectId: "shami",
    promptEn: "I am speaking right now",
    resultAr: "عَم بَحْكِي",
    resultTr: "3am ba7ki",
    explanation: "Progressive marker عَم sits before the ب-present verb to mean 'right now'.",
    errorTagTarget: "prefix_verb",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "prog (now)", slotRole: "prefix", text: "عَم" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "بَـ" },
      { id: "stem", label: "speak", slotRole: "stem", text: "حْكِي" },
      { id: "d1", label: "Darja now", slotRole: "prefix", text: "رَانِي", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem"],
  }),
  tpl({
    id: "shami-cs-ra7-aru7",
    dialectId: "shami",
    promptEn: "I am going to go",
    resultAr: "رَح أَرُوح",
    resultTr: "ra7 aruu7",
    explanation: "Future marker رَح takes the bare subjunctive (NO ب- prefix after رَح!).",
    errorTagTarget: "prefix_verb",
    unitMin: 3,
    slots: [
      { id: "fut", label: "future", slotRole: "prefix", text: "رَح" },
      { id: "pfx", label: "I (subj)", slotRole: "prefix", text: "أَ" },
      { id: "stem", label: "go", slotRole: "stem", text: "رُوح" },
      { id: "d1", label: "b-present", slotRole: "prefix", text: "بَـ", isDistractor: true },
      { id: "d2", label: "Fusha fut", slotRole: "prefix", text: "سَوْفَ", isDistractor: true },
    ],
    expectedOrder: ["fut", "pfx", "stem"],
  }),
  tpl({
    id: "shami-cs-fik",
    dialectId: "shami",
    promptEn: "You (m) can",
    resultAr: "فِيك",
    resultTr: "feek",
    explanation: "Shami uses the preposition فِي + pronoun suffix to express 'can / be able to'.",
    errorTagTarget: "suffix_pronoun",
    unitMin: 2,
    slots: [
      { id: "stem", label: "can (fii)", slotRole: "stem", text: "فِي" },
      { id: "obj", label: "you (m)", slotRole: "object", text: "ـك" },
      { id: "d1", label: "I / me", slotRole: "object", text: "ـنِي", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj"],
  }),
  tpl({
    id: "shami-cs-ma-3indi",
    dialectId: "shami",
    promptEn: "I don't have",
    resultAr: "مَا عِنْدِي",
    resultTr: "ma 3indi",
    explanation: "Negate pseudo-verb عِنْدِي with plain مَا — never add closing -ش in urban Shami.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 1,
    slots: [
      { id: "neg1", label: "negate", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "have", slotRole: "stem", text: "عِنْد" },
      { id: "obj", label: "my / I", slotRole: "object", text: "ـِي" },
      { id: "d1", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj"],
  }),
  tpl({
    id: "shami-cs-3am-bashrab",
    dialectId: "shami",
    promptEn: "I am drinking right now",
    resultAr: "عَم بَشْرَب",
    resultTr: "3am bashrab",
    explanation: "Stack عَم (progressive) + بَـ ('I') + verb stem to describe an action happening right now.",
    errorTagTarget: "prefix_verb",
    unitMin: 2,
    slots: [
      { id: "prog", label: "prog (now)", slotRole: "prefix", text: "عَم" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "بَـ" },
      { id: "stem", label: "drink", slotRole: "stem", text: "شْرَب" },
      { id: "d1", label: "Darja I", slotRole: "prefix", text: "نَـ", isDistractor: true },
    ],
    expectedOrder: ["prog", "pfx", "stem"],
  }),
  tpl({
    id: "shami-cs-ma-fini",
    dialectId: "shami",
    promptEn: "I can't",
    resultAr: "مَا فِينِي",
    resultTr: "ma feeni",
    explanation: "Pseudo-verb فِي takes -نِي for 'I' and negates with plain مَا (no -ش).",
    errorTagTarget: "negation_sh_drop",
    unitMin: 2,
    slots: [
      { id: "neg1", label: "negate", slotRole: "neg_open", text: "مَا" },
      { id: "stem", label: "can (fii)", slotRole: "stem", text: "فِي" },
      { id: "obj", label: "me / I", slotRole: "object", text: "ـنِي" },
      { id: "d1", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
    ],
    expectedOrder: ["neg1", "stem", "obj"],
  }),
  tpl({
    id: "shami-cs-ba3tik",
    dialectId: "shami",
    promptEn: "I'll give you (m)",
    resultAr: "بَعْطِيك",
    resultTr: "ba3Teek",
    explanation: "Combine Shami بَـ ('I') + عْطِي ('give') + object suffix -ك ('you').",
    errorTagTarget: "prefix_verb",
    unitMin: 3,
    slots: [
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "بَـ" },
      { id: "stem", label: "give", slotRole: "stem", text: "عْطِي" },
      { id: "obj", label: "you (m)", slotRole: "object", text: "ـك" },
      { id: "d1", label: "Darja I", slotRole: "prefix", text: "نَـ", isDistractor: true },
    ],
    expectedOrder: ["pfx", "stem", "obj"],
  }),
  // --- A2 Shami clitic surgery templates (unitMin: 16..20) ---
  tpl({
    id: "shami-cs-a2-2ultilkun",
    dialectId: "shami",
    promptEn: "I told you all",
    resultAr: "قُلْتِلْكُن",
    resultTr: "2ultilkun",
    explanation:
      "Fuse past-tense قُلْت ('I told') with the urban Shami plural indirect clitic -ِلْكُن ('to you all').",
    errorTagTarget: "suffix_pronoun",
    unitMin: 16,
    slots: [
      { id: "stem", label: "I told", slotRole: "stem", text: "قُلْت" },
      { id: "ind", label: "to you all", slotRole: "indirect", text: "ـِلْكُن" },
      { id: "d1", label: "to you (m)", slotRole: "indirect", text: "ـِلَّك", isDistractor: true },
      { id: "d2", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
    ],
    expectedOrder: ["stem", "ind"],
  }),
  tpl({
    id: "shami-cs-a2-ma-ba2dar",
    dialectId: "shami",
    promptEn: "I can't",
    resultAr: "مَا بَقْدَر",
    resultTr: "ma ba2dar",
    explanation:
      "Urban Shami negates modal verb بَقْدَر ('I can') with plain مَا — never add a Darja trailing -ش.",
    errorTagTarget: "negation_sh_drop",
    unitMin: 17,
    slots: [
      { id: "neg1", label: "negate", slotRole: "neg_open", text: "مَا" },
      { id: "pfx", label: "I (present)", slotRole: "prefix", text: "بَـ" },
      { id: "stem", label: "be able", slotRole: "stem", text: "قْدَر" },
      { id: "d1", label: "Darja -sh", slotRole: "neg_close", text: "ـش", isDistractor: true },
      { id: "d2", label: "Darja I", slotRole: "prefix", text: "نَـ", isDistractor: true },
    ],
    expectedOrder: ["neg1", "pfx", "stem"],
  }),
  tpl({
    id: "shami-cs-a2-3teehayaah",
    dialectId: "shami",
    promptEn: "Give it (m) to her!",
    resultAr: "عْطِيهَا يَّاه",
    resultTr: "3Teeha yyaah",
    explanation:
      "When Shami stacks two object pronouns, the recipient (-هَا 'to her') attaches to the verb and the direct item rides on the carrier يَّاه ('it m').",
    errorTagTarget: "word_order",
    unitMin: 18,
    slots: [
      { id: "stem", label: "give!", slotRole: "stem", text: "عْطِي" },
      { id: "obj", label: "to her", slotRole: "object", text: "ـهَا" },
      { id: "ind", label: "it (m, carrier)", slotRole: "indirect", text: "يَّاه" },
      { id: "d1", label: "to him", slotRole: "indirect", text: "ـلُو", isDistractor: true },
    ],
    expectedOrder: ["stem", "obj", "ind"],
  }),
  tpl({
    id: "shami-cs-a2-kan-yru7",
    dialectId: "shami",
    promptEn: "He used to go",
    resultAr: "كَان يْرُوح",
    resultTr: "kaan yroo7",
    explanation:
      "Form Shami past-habitual ('used to') with كَان plus the bare subjunctive يْرُوح — drop the ب- prefix after كَان.",
    errorTagTarget: "prefix_verb",
    unitMin: 20,
    slots: [
      { id: "aux", label: "was / used to", slotRole: "prefix", text: "كَان" },
      { id: "pfx", label: "he (subj)", slotRole: "prefix", text: "يْـ" },
      { id: "stem", label: "go", slotRole: "stem", text: "رُوح" },
      { id: "d1", label: "b-present", slotRole: "prefix", text: "بْـ", isDistractor: true },
      { id: "d2", label: "future", slotRole: "prefix", text: "رَح", isDistractor: true },
    ],
    expectedOrder: ["aux", "pfx", "stem"],
  }),
];

export function getCliticTemplatesForDialect(
  dialectId: DialectId,
  opts?: { errorTag?: string; maxUnit?: number }
): CliticSurgeryTemplate[] {
  return CLITIC_SURGERY_TEMPLATES.filter((t) => {
    if (t.dialectId !== dialectId) return false;
    if (opts?.errorTag && t.errorTagTarget !== opts.errorTag) return false;
    if (opts?.maxUnit !== undefined && t.unitMin > opts.maxUnit) return false;
    return true;
  });
}

export type VerbPronoun =
  | "ana"
  | "enta"
  | "enti"
  | "huwwe"
  | "hiyye"
  | "ehna"
  | "entu"
  | "hunne";

export const REQUIRED_PRONOUNS: readonly VerbPronoun[] = [
  "ana",
  "enta",
  "enti",
  "huwwe",
  "hiyye",
  "ehna",
  "entu",
  "hunne",
] as const;

export interface DarjaFrenchLoanParadigm {
  stem: string;
  meaningEn: string;
  present: Record<VerbPronoun, string>;
  past: Record<VerbPronoun, string>;
  negatedPresent: Record<VerbPronoun, string>;
  negatedPast: Record<VerbPronoun, string>;
}

/**
 * Conjugates an Algiers Darja French loanword verb on the productive
 * defective `-i` template (e.g. `charj` -> `ncharji`, `tcharji`, `ycharji`,
 * `ma ncharjich`).
 */
export function conjugateDarjaFrenchLoan(
  rawStem: string,
  meaningEn: string
): DarjaFrenchLoanParadigm {
  let stem = rawStem.trim().toLowerCase().replace(/^-+|-+$/g, "");
  if (stem.length > 4 && stem.endsWith("er")) {
    stem = stem.slice(0, -2);
  } else if (stem.length > 4 && stem.endsWith("i")) {
    stem = stem.slice(0, -1);
  }

  const present: Record<VerbPronoun, string> = {
    ana: `n${stem}i`,
    enta: `t${stem}i`,
    enti: `t${stem}i`,
    huwwe: `y${stem}i`,
    hiyye: `t${stem}i`,
    ehna: `n${stem}iw`,
    entu: `t${stem}iw`,
    hunne: `y${stem}iw`,
  };

  const past: Record<VerbPronoun, string> = {
    ana: `${stem}it`,
    enta: `${stem}it`,
    enti: `${stem}iti`,
    huwwe: `${stem}a`,
    hiyye: `${stem}at`,
    ehna: `${stem}ina`,
    entu: `${stem}itu`,
    hunne: `${stem}aw`,
  };

  const negate = (form: string) => `ma ${form}ch`;

  return {
    stem,
    meaningEn: meaningEn.trim(),
    present,
    past,
    negatedPresent: {
      ana: negate(present.ana),
      enta: negate(present.enta),
      enti: negate(present.enti),
      huwwe: negate(present.huwwe),
      hiyye: negate(present.hiyye),
      ehna: negate(present.ehna),
      entu: negate(present.entu),
      hunne: negate(present.hunne),
    },
    negatedPast: {
      ana: negate(past.ana),
      enta: negate(past.enta),
      enti: negate(past.enti),
      huwwe: negate(past.huwwe),
      hiyye: negate(past.hiyye),
      ehna: negate(past.ehna),
      entu: negate(past.entu),
      hunne: negate(past.hunne),
    },
  };
}

export interface VerbLike {
  id?: string;
  conjugations: Partial<
    Record<
      string,
      Record<string, { ar?: string; plain?: string; tr?: string } | undefined> | undefined
    >
  >;
}

export interface ParadigmIssue {
  tense: string;
  pronoun: string;
  field: "tense" | "form" | "ar" | "plain" | "tr";
  reason: string;
}

export interface ParadigmValidationResult {
  complete: boolean;
  missingTenses: string[];
  issues: ParadigmIssue[];
}

/**
 * Verifies that all 8 core pronouns (`ana, enta, enti, huwwe, hiyye, ehna,
 * entu, hunne`) exist in every required tense with non-empty `ar`, `plain`,
 * and `tr` strings.
 */
export function validateVerbParadigmCompleteness(
  verb: VerbLike,
  requiredTenses: readonly string[] = ["present", "past"]
): ParadigmValidationResult {
  const missingTenses: string[] = [];
  const issues: ParadigmIssue[] = [];

  for (const tense of requiredTenses) {
    const table = verb.conjugations[tense];
    if (!table) {
      missingTenses.push(tense);
      issues.push({
        tense,
        pronoun: "*",
        field: "tense",
        reason: `Missing required tense "${tense}".`,
      });
      continue;
    }

    for (const pronoun of REQUIRED_PRONOUNS) {
      const form = table[pronoun];
      if (!form) {
        issues.push({
          tense,
          pronoun,
          field: "form",
          reason: `Missing pronoun "${pronoun}" in tense "${tense}".`,
        });
        continue;
      }
      for (const field of ["ar", "plain", "tr"] as const) {
        const value = form[field];
        if (!value || value.trim().length === 0) {
          issues.push({
            tense,
            pronoun,
            field,
            reason: `Empty "${field}" for "${tense}.${pronoun}".`,
          });
        }
      }
    }
  }

  return {
    complete: missingTenses.length === 0 && issues.length === 0,
    missingTenses,
    issues,
  };
}
