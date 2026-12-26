import type { DialectId } from "@/db/schema";
import { stripArabicDiacritics } from "./translit";

export type MinimalPairErrorTag =
  | "guttural_mix"
  | "emphatic_mix"
  | "shadda_miss"
  | "vowel_length"
  | "gender_flip";

export interface MinimalPairSide {
  ar: string;
  plain: string;
  tr: string;
  en: string;
}

export interface MinimalPairItem {
  id: string;
  dialectId: DialectId;
  errorTag: MinimalPairErrorTag;
  contrastLabel: string;
  focusRule: string;
  pairHint: string;
  a: MinimalPairSide;
  b: MinimalPairSide;
}

function side(ar: string, tr: string, en: string): MinimalPairSide {
  return {
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
  };
}

export const MINIMAL_PAIRS: readonly MinimalPairItem[] = [
  // =========================================================================
  // SHAMI (Damascus / Beirut / Amman) — 22 minimal pairs
  // =========================================================================
  {
    id: "shami-gut-1",
    dialectId: "shami",
    errorTag: "guttural_mix",
    contrastLabel: "7 (ح) vs h (ه)",
    focusRule: "ح is a sharp, breathy throat h; ه is soft like English 'hat'.",
    pairHint: "Feel the friction tighten mid-throat on 7abb vs relaxed air on habb.",
    a: side("حَبّ", "7abb", "he loved / seeds"),
    b: side("هَبّ", "habb", "it blew (wind) / flared up"),
  },
  {
    id: "shami-gut-2",
    dialectId: "shami",
    errorTag: "guttural_mix",
    contrastLabel: "7 (ح) vs h (ه)",
    focusRule: "Medial ح stays crisp and airy; medial ه sounds light and slack.",
    pairHint: "Contrast pre-dawn suhoor (sa7ar) with staying up late (sahar).",
    a: side("سَحَر", "sa7ar", "pre-dawn / bewitched"),
    b: side("سَهَر", "sahar", "he stayed up late"),
  },
  {
    id: "shami-gut-3",
    dialectId: "shami",
    errorTag: "guttural_mix",
    contrastLabel: "3 (ع) vs 2 / vowel (أ)",
    focusRule: "ع is a voiced consonant squeezed deep in the throat — never reduce it to a plain vowel.",
    pairHint: "Drop into the throat for 3amal (work); start cleanly with a glottal stop for amal (hope).",
    a: side("عَمَل", "3amal", "work / deed"),
    b: side("أَمَل", "amal", "hope"),
  },
  {
    id: "shami-gut-4",
    dialectId: "shami",
    errorTag: "guttural_mix",
    contrastLabel: "q (ق) vs k (ك)",
    focusRule: "ق sits far back (uvular q or urban Shami glottal stop '); ك is ordinary front k.",
    pairHint: "Classic Arabic pair: mixing ق and ك turns 'heart' into 'dog'!",
    a: side("قَلْب", "qalb", "heart"),
    b: side("كَلْب", "kalb", "dog"),
  },
  {
    id: "shami-gut-5",
    dialectId: "shami",
    errorTag: "guttural_mix",
    contrastLabel: "kh (خ) vs 7 (ح)",
    focusRule: "خ scrapes against the upper throat like 'loch'; ح is smooth friction lower down.",
    pairHint: "Listen for the raspy scrape on khaal (maternal uncle) vs smooth 7aal (state).",
    a: side("خَال", "khaal", "maternal uncle"),
    b: side("حَال", "7aal", "state / self"),
  },
  {
    id: "shami-emp-1",
    dialectId: "shami",
    errorTag: "emphatic_mix",
    contrastLabel: "S (ص) vs s (س)",
    focusRule: "ص pulls the tongue back and darkens the following vowel.",
    pairHint: "Sayf (summer) has a deeper, fuller diphthong than light sayf (sword).",
    a: side("صَيْف", "Sayf", "summer"),
    b: side("سَيْف", "sayf", "sword"),
  },
  {
    id: "shami-emp-2",
    dialectId: "shami",
    errorTag: "emphatic_mix",
    contrastLabel: "S (ص) vs s (س)",
    focusRule: "Emphatic ص rounds and lowers the oo vowel compared to light س.",
    pairHint: "Everyday distinction: photo/picture (Suura) vs Quran chapter (suura).",
    a: side("صُورَة", "Suura", "picture / photo"),
    b: side("سُورَة", "suura", "Quran chapter"),
  },
  {
    id: "shami-emp-3",
    dialectId: "shami",
    errorTag: "emphatic_mix",
    contrastLabel: "D (ض) vs d (د)",
    focusRule: "ض is heavy and pharyngealized; د is crisp behind the upper teeth.",
    pairHint: "The vowel after ض sounds dark and back (Darb) vs bright front (darb).",
    a: side("ضَرْب", "Darb", "hitting / multiplication"),
    b: side("دَرْب", "darb", "path / lane"),
  },
  {
    id: "shami-emp-4",
    dialectId: "shami",
    errorTag: "emphatic_mix",
    contrastLabel: "T (ط) vs t (ت)",
    focusRule: "ط is heavy emphatic t; ت is light and slightly aspirated.",
    pairHint: "Iconic Levantine pair: mud (Teen) vs figs (teen).",
    a: side("طِين", "Teen", "mud / clay"),
    b: side("تِين", "teen", "figs"),
  },
  {
    id: "shami-emp-5",
    dialectId: "shami",
    errorTag: "emphatic_mix",
    contrastLabel: "Z (ظ) vs z (ز)",
    focusRule: "ظ carries emphatic back-tongue resonance; ز is a bright plain z.",
    pairHint: "Hear the heavier resonance on Zaahir (apparent) vs bright zaahir (blooming).",
    a: side("ظَاهِر", "Zaahir", "apparent / visible"),
    b: side("زَاهِر", "zaahir", "blooming / bright"),
  },
  {
    id: "shami-shadda-1",
    dialectId: "shami",
    errorTag: "shadda_miss",
    contrastLabel: "r (ر) vs rr (رّ)",
    focusRule: "Shadda doubles the consonant duration and turns a noun/Form I verb into causative Form II.",
    pairHint: "Hold the r twice as long: fara7 (joy) -> farra7 (made someone happy).",
    a: side("فَرَح", "fara7", "joy / wedding"),
    b: side("فَرَّح", "farra7", "he made someone happy"),
  },
  {
    id: "shami-shadda-2",
    dialectId: "shami",
    errorTag: "shadda_miss",
    contrastLabel: "r (ر) vs rr (رّ)",
    focusRule: "Doubling the middle root letter shifts 'study' (Form I) to 'teach' (Form II).",
    pairHint: "Same vowels, double beat on r: daras vs darras.",
    a: side("دَرَس", "daras", "he studied"),
    b: side("دَرَّس", "darras", "he taught"),
  },
  {
    id: "shami-shadda-3",
    dialectId: "shami",
    errorTag: "shadda_miss",
    contrastLabel: "s (س) vs ss (سّ)",
    focusRule: "Shadda adds intensity or repetition in Form II verbs.",
    pairHint: "Break once (kasar) vs smash into pieces (kassar).",
    a: side("كَسَر", "kasar", "he broke"),
    b: side("كَسَّر", "kassar", "he smashed to pieces"),
  },
  {
    id: "shami-shadda-4",
    dialectId: "shami",
    errorTag: "shadda_miss",
    contrastLabel: "d (د) vs dd (دّ)",
    focusRule: "Hold the consonant before releasing — shadda distinguishes nouns from Form II verbs.",
    pairHint: "Short d gives 'foot' (qadam); doubled dd gives 'offered / applied' (qaddam).",
    a: side("قَدَم", "qadam", "foot"),
    b: side("قَدَّم", "qaddam", "he offered / applied"),
  },
  {
    id: "shami-vlen-1",
    dialectId: "shami",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "A long alif doubles the vowel beat and shifts Form I to reciprocal Form III.",
    pairHint: "Quick 'ka' (katab) vs stretched 'kaa' (kaatab).",
    a: side("كَتَب", "katab", "he wrote"),
    b: side("كَاتَب", "kaatab", "he corresponded with"),
  },
  {
    id: "shami-vlen-2",
    dialectId: "shami",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Vowel length changes a noun into a conjugated past-tense verb.",
    pairHint: "Short sa- in safar (travel) vs stretched saa- in saafar (he traveled).",
    a: side("سَفَر", "safar", "travel / trip"),
    b: side("سَافَر", "saafar", "he traveled"),
  },
  {
    id: "shami-vlen-3",
    dialectId: "shami",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Stretching the first vowel turns a short verb into its active participle.",
    pairHint: "Listen for the beat length: marr (passed by) vs maarr (passerby).",
    a: side("مَرّ", "marr", "he passed by"),
    b: side("مَارّ", "maarr", "passing by / passerby"),
  },
  {
    id: "shami-vlen-4",
    dialectId: "shami",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Short vowel keeps the action snappy; long aa doubles the syllable weight.",
    pairHint: "shamm (smelled) vs shaam (Damascus / the Levant).",
    a: side("شَمّ", "shamm", "he smelled"),
    b: side("شَام", "shaam", "Damascus / the Levant"),
  },
  {
    id: "shami-gen-1",
    dialectId: "shami",
    errorTag: "gender_flip",
    contrastLabel: "-ak (masc) vs -ik (fem)",
    focusRule: "In urban Shami, -ak addresses a man and -ik addresses a woman on nouns and pseudo-verbs.",
    pairHint: "Do you have? 3indak (to a man) vs 3indik (to a woman).",
    a: side("عِنْدَك", "3indak", "you (m) have"),
    b: side("عِنْدِك", "3indik", "you (f) have"),
  },
  {
    id: "shami-gen-2",
    dialectId: "shami",
    errorTag: "gender_flip",
    contrastLabel: "-ak (masc) vs -ik (fem)",
    focusRule: "Keep the final vowel crisp on بِدّ- so you don't misgender your listener.",
    pairHint: "What do you want? biddak (m) vs biddik (f).",
    a: side("بِدَّك", "biddak", "you (m) want"),
    b: side("بِدِّك", "biddik", "you (f) want"),
  },
  {
    id: "shami-gen-3",
    dialectId: "shami",
    errorTag: "gender_flip",
    contrastLabel: "-ak (masc) vs -ik (fem)",
    focusRule: "Possessive suffix switches gender purely through fatha vs kasra.",
    pairHint: "What's your name? ismak (m) vs ismik (f).",
    a: side("اسْمَك", "ismak", "your (m) name"),
    b: side("اسْمِك", "ismik", "your (f) name"),
  },
  {
    id: "shami-gen-4",
    dialectId: "shami",
    errorTag: "gender_flip",
    contrastLabel: "-ak (masc) vs -ik (fem)",
    focusRule: "Greetings take the same -ak / -ik split on the very first turn.",
    pairHint: "How are you? keefak (m) vs keefik (f).",
    a: side("كِيفَك", "keefak", "how are you (m)?"),
    b: side("كِيفِك", "keefik", "how are you (f)?"),
  },

  // =========================================================================
  // ALGERIAN DARJA (Algiers / Central) — 22 minimal pairs
  // =========================================================================
  {
    id: "dz-gut-1",
    dialectId: "algerian",
    errorTag: "guttural_mix",
    contrastLabel: "7 (ح) vs h (ه)",
    focusRule: "ح (7) is sharp throat breath; ه (h) is soft like English/French breathy h.",
    pairHint: "In Darja, 7abb means 'he loved / wanted' while habb means 'the wind blew'.",
    a: side("حَبّ", "7abb", "he loved / wanted"),
    b: side("هَبّ", "habb", "it blew (wind)"),
  },
  {
    id: "dz-gut-2",
    dialectId: "algerian",
    errorTag: "guttural_mix",
    contrastLabel: "7 (ح) vs h (ه)",
    focusRule: "Keep ح crisp between consonants so it never dissolves into ه.",
    pairHint: "Pre-dawn meal / magic (sa7ar) vs staying up late (sahar).",
    a: side("سَحَر", "sa7ar", "pre-dawn / magic"),
    b: side("سَهَر", "sahar", "he stayed up late"),
  },
  {
    id: "dz-gut-3",
    dialectId: "algerian",
    errorTag: "guttural_mix",
    contrastLabel: "3 (ع) vs vowel (أ)",
    focusRule: "ع (3) is voiced deep in the throat — Algiers Arabic preserves it strongly.",
    pairHint: "Squeeze the throat for 3amal (work); start cleanly for amal (hope).",
    a: side("عَمَل", "3amal", "work / action"),
    b: side("أَمَل", "amal", "hope"),
  },
  {
    id: "dz-gut-4",
    dialectId: "algerian",
    errorTag: "guttural_mix",
    contrastLabel: "9 / q (ق) vs k (ك)",
    focusRule: "Algiers Darja keeps ق deep (9/q, or g in some words) — never flatten it to front k.",
    pairHint: "High-stakes pair: 9alb (heart) vs kalb (dog).",
    a: side("قَلْب", "9alb", "heart"),
    b: side("كَلْب", "kalb", "dog"),
  },
  {
    id: "dz-gut-5",
    dialectId: "algerian",
    errorTag: "guttural_mix",
    contrastLabel: "kh / 5 (خ) vs 7 (ح)",
    focusRule: "خ (5/kh) has a raspy upper-throat scrape; ح (7) is smooth and tense.",
    pairHint: "khaal (maternal uncle) vs 7aal (weather / state — used in 'el-7al').",
    a: side("خَال", "khaal", "maternal uncle"),
    b: side("حَال", "7aal", "weather / state"),
  },
  {
    id: "dz-emp-1",
    dialectId: "algerian",
    errorTag: "emphatic_mix",
    contrastLabel: "S (ص) vs s (س)",
    focusRule: "ص pulls the tongue back and lowers the color of the vowel after it.",
    pairHint: "Warm summer (Sayf) vs sharp sword (sayf).",
    a: side("صَيْف", "Sayf", "summer"),
    b: side("سَيْف", "sayf", "sword"),
  },
  {
    id: "dz-emp-2",
    dialectId: "algerian",
    errorTag: "emphatic_mix",
    contrastLabel: "S (ص) vs s (س)",
    focusRule: "Emphatic ص darkens the following ou vowel compared to light س.",
    pairHint: "Photo (Soura) vs Quran chapter (soura).",
    a: side("صُورَة", "Soura", "photo / picture"),
    b: side("سُورَة", "soura", "Quran chapter"),
  },
  {
    id: "dz-emp-3",
    dialectId: "algerian",
    errorTag: "emphatic_mix",
    contrastLabel: "D (ض) vs d (د)",
    focusRule: "ض is heavy and backed; د is light right behind the teeth.",
    pairHint: "Hear the dark vowel in Darb (hitting) vs bright darb (alley / path).",
    a: side("ضَرْب", "Darb", "hitting"),
    b: side("دَرْب", "darb", "lane / alley"),
  },
  {
    id: "dz-emp-4",
    dialectId: "algerian",
    errorTag: "emphatic_mix",
    contrastLabel: "T (ط) vs t (ت)",
    focusRule: "ط is heavy emphatic t; ت is light and crisp.",
    pairHint: "Mud (Tin) vs figs (tin) — also watch Tab (cooked/ripe) vs tab (repented).",
    a: side("طَاب", "Tab", "got cooked / ripe"),
    b: side("تَاب", "tab", "repented / quit a habit"),
  },
  {
    id: "dz-emp-5",
    dialectId: "algerian",
    errorTag: "emphatic_mix",
    contrastLabel: "Z (ظ) vs z (ز)",
    focusRule: "ظ carries heavy back-tongue resonance; ز is a light bright z.",
    pairHint: "Zahir (obvious/apparent) vs zahir (lucky / thriving, tied to Darja 'zhar').",
    a: side("ظَاهِر", "Zahir", "obvious / apparent"),
    b: side("زَاهِر", "zahir", "lucky / thriving"),
  },
  {
    id: "dz-shadda-1",
    dialectId: "algerian",
    errorTag: "shadda_miss",
    contrastLabel: "r (ر) vs rr (رّ)",
    focusRule: "Shadda holds the consonant twice as long and turns states into causative actions.",
    pairHint: "fara7 (joy / wedding) vs farra7 (made someone happy).",
    a: side("فَرَح", "fara7", "joy / wedding"),
    b: side("فَرَّح", "farra7", "he made someone happy"),
  },
  {
    id: "dz-shadda-2",
    dialectId: "algerian",
    errorTag: "shadda_miss",
    contrastLabel: "b (ب) vs bb (بّ)",
    focusRule: "Dropping shadda collapses 'enlarge / turn up' into 'grow up'.",
    pairHint: "kbar (grew up / got big) vs kabbar (enlarged / amplified).",
    a: side("كَبَر", "kabar", "he grew up / got big"),
    b: side("كَبَّر", "kabbar", "he enlarged / magnified"),
  },
  {
    id: "dz-shadda-3",
    dialectId: "algerian",
    errorTag: "shadda_miss",
    contrastLabel: "r (ر) vs rr (رّ)",
    focusRule: "Holding the doubled r shifts Form I 'study' to Form II 'teach'.",
    pairHint: "dras / daras (studied) vs darras (taught).",
    a: side("دَرَس", "daras", "he studied"),
    b: side("دَرَّس", "darras", "he taught"),
  },
  {
    id: "dz-shadda-4",
    dialectId: "algerian",
    errorTag: "shadda_miss",
    contrastLabel: "d (د) vs dd (دّ)",
    focusRule: "Shadda distinguishes 'foot' from the everyday verb 'brought forward / presented'.",
    pairHint: "9adam (foot) vs 9addam (presented / offered).",
    a: side("قَدَم", "9adam", "foot"),
    b: side("قَدَّم", "9addam", "he presented / offered"),
  },
  {
    id: "dz-vlen-1",
    dialectId: "algerian",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Long alif keeps its full beat even when Algiers Darja reduces unstressed short vowels.",
    pairHint: "Short katab (wrote) vs stretched kaatab (corresponded with).",
    a: side("كَتَب", "katab", "he wrote"),
    b: side("كَاتَب", "kaatab", "he corresponded with"),
  },
  {
    id: "dz-vlen-2",
    dialectId: "algerian",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Long aa separates the verb 'traveled' from the noun 'trip / travel'.",
    pairHint: "Short safar (trip) vs stretched saafar (he traveled).",
    a: side("سَفَر", "safar", "trip / travel"),
    b: side("سَافَر", "saafar", "he traveled"),
  },
  {
    id: "dz-vlen-3",
    dialectId: "algerian",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Vowel length separates the past verb from the active participle.",
    pairHint: "marr (passed by) vs maarr (passerby / passing through).",
    a: side("مَرّ", "marr", "he passed by"),
    b: side("مَارّ", "maarr", "passing by / passerby"),
  },
  {
    id: "dz-vlen-4",
    dialectId: "algerian",
    errorTag: "vowel_length",
    contrastLabel: "a (َ) vs aa (َا)",
    focusRule: "Keep the vowel tight in Form I and stretched when long alif is written.",
    pairHint: "shamm (smelled) vs shaam (the Levant / Damascus).",
    a: side("شَمّ", "shamm", "he smelled"),
    b: side("شَام", "shaam", "the Levant / Damascus"),
  },
  {
    id: "dz-gen-1",
    dialectId: "algerian",
    errorTag: "gender_flip",
    contrastLabel: "-∅ (masc) vs -i (fem)",
    focusRule: "In Algiers Darja, noun suffixes like -ek neutralize for gender, while copula raak/raaki always marks it with -i.",
    pairHint: "You are (right now): raak (to a man) vs raaki (to a woman).",
    a: side("رَاك", "raak", "you (m) are"),
    b: side("رَاكِي", "raaki", "you (f) are"),
  },
  {
    id: "dz-gen-2",
    dialectId: "algerian",
    errorTag: "gender_flip",
    contrastLabel: "-a (masc) vs -i (fem)",
    focusRule: "The standalone 'you' pronoun always ends in -i for feminine in Algiers Darja.",
    pairHint: "nta (you, m) vs nti (you, f).",
    a: side("نْتَا", "nta", "you (m)"),
    b: side("نْتِي", "nti", "you (f)"),
  },
  {
    id: "dz-gen-3",
    dialectId: "algerian",
    errorTag: "gender_flip",
    contrastLabel: "-∅ (masc) vs -i (fem)",
    focusRule: "Imperative verbs add -i when speaking to a woman (unlike masculine zero-ending).",
    pairHint: "Go! rou7 (to a man) vs rou7i (to a woman).",
    a: side("رُوح", "rou7", "go! (m)"),
    b: side("رُوحِي", "rou7i", "go! (f)"),
  },
  {
    id: "dz-gen-4",
    dialectId: "algerian",
    errorTag: "gender_flip",
    contrastLabel: "-∅ (masc) vs -i (fem)",
    focusRule: "Add -i on every singular feminine command in Algiers Darja.",
    pairHint: "Look! chouf (m) vs choufi (f).",
    a: side("شُوف", "chouf", "look! (m)"),
    b: side("شُوفِي", "choufi", "look! (f)"),
  },
];

export function getMinimalPairsForDialect(
  dialectId: DialectId,
  errorTag?: string
): MinimalPairItem[] {
  return MINIMAL_PAIRS.filter(
    (p) => p.dialectId === dialectId && (!errorTag || p.errorTag === errorTag)
  );
}

export function pickMinimalPairForError(
  dialectId: DialectId,
  errorTag: string,
  seedIndex = 0
): MinimalPairItem | null {
  const matches = getMinimalPairsForDialect(dialectId, errorTag);
  if (matches.length === 0) return null;
  const idx = Math.abs(Math.trunc(seedIndex)) % matches.length;
  return matches[idx]!;
}
