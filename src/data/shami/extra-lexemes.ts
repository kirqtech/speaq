import type { lexemes } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type LexemeInsert = typeof lexemes.$inferInsert;

interface ExtraLexSeed {
  id: string;
  unitId: string;
  skillId: string;
  kind?: "word" | "chunk" | "phrase" | "sentence";
  ar: string;
  tr: string[];
  en: string;
  de: string;
  lit?: string;
  pos: string;
  root?: string;
  gender?: string;
  register?: string;
  regionNote?: string;
  grammarTag?: string;
  exAr: string;
  exTr: string;
  exEn: string;
  notes?: string;
  rank: number;
}

const L = (s: ExtraLexSeed): LexemeInsert => ({
  id: s.id,
  dialectId: "shami",
  unitId: s.unitId,
  skillId: s.skillId,
  kind: s.kind ?? (s.ar.includes(" ") ? "phrase" : "word"),
  arabicVoweled: s.ar,
  arabicPlain: stripArabicDiacritics(s.ar),
  translit: s.tr,
  translationEn: s.en,
  translationDe: s.de,
  pos: s.pos,
  ...(s.root ? { root: s.root } : {}),
  ...(s.gender ? { gender: s.gender } : {}),
  register: s.register ?? "spoken",
  ...(s.regionNote ? { regionNote: s.regionNote } : {}),
  ...(s.grammarTag ? { grammarTag: s.grammarTag } : {}),
  ...(s.lit ? { literalGloss: s.lit } : {}),
  exampleAr: s.exAr,
  examplePlain: stripArabicDiacritics(s.exAr),
  exampleTr: s.exTr,
  exampleEn: s.exEn,
  ...(s.notes ? { notes: s.notes } : {}),
  frequencyRank: s.rank,
  a1Tier: 1,
  source: "speaq",
});

export const SHAMI_EXTRA_LEXEMES: LexemeInsert[] = [
  // =========================================================================
  // UNIT 0: Sounds, Arabizi & First Words
  // (shami-l339 بَسّ, shami-l019 لَأ, shami-l020 شُكْراً are MOVED here in lexemes.ts!)
  // =========================================================================
  // shami-u00-s1: Throat & Arabizi Sounds (6)
  L({
    id: "shami-l405", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "حَبِيبِي", tr: ["7abeebi", "habibi", "7abibi"], en: "my dear / friend / bro", de: "mein Lieber / Freund",
    lit: "my beloved", pos: "noun", root: "ح-ب-ب", gender: "m", grammarTag: "guttural_mix",
    notes: "Arabizi 7 = ح: crisp breathy h from the middle throat. Feminine form: حَبِيبْتِي (7abeebti). Also teaches long ee (ي).",
    exAr: "يَا حَبِيبِي، شُكْراً كْتِير!", exTr: "ya 7abeebi, shukran kteer!", exEn: "My friend, thanks a lot!", rank: 1,
  }),
  L({
    id: "shami-l406", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "عَرَبِي", tr: ["3arabi", "arabi", "3arabee"], en: "Arabic / Arab", de: "Arabisch / Araber",
    lit: "Arabic", pos: "adj", root: "ع-ر-ب", gender: "m", grammarTag: "guttural_mix",
    notes: "Arabizi 3 = ع: a gentle squeeze deep in the throat — never drop it to a plain 'a'.",
    exAr: "شْوَيّ عَرَبِي، لَوْ سَمَحْت.", exTr: "shwayy 3arabi, law sama7t.", exEn: "A little Arabic, please.", rank: 2,
  }),
  L({
    id: "shami-l407", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "قَلْب", tr: ["2alb", "qalb", "alb"], en: "heart", de: "Herz",
    lit: "heart", pos: "noun", root: "ق-ل-ب", gender: "m", grammarTag: "guttural_mix",
    notes: "Arabizi 2 = urban ق (glottal stop, like the break in 'uh-oh'). Rural/older speakers sometimes keep deep uvular q.",
    exAr: "عَلَى قَلْبَك يَا حَبِيبِي!", exTr: "3ala 2albak ya 7abeebi!", exEn: "To your heart, my friend!", rank: 3,
  }),
  L({
    id: "shami-l408", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "خَبَر", tr: ["khabar", "5abar", "7'abar"], en: "news / piece of news", de: "Nachricht / Neuigkeit",
    lit: "news item", pos: "noun", root: "خ-ب-ر", gender: "m", grammarTag: "guttural_mix",
    notes: "Arabizi kh (or 5) = خ: scrapes like German ch in 'Bach' — same root as شُو أَخْبَارَك!",
    exAr: "هَاد خَبَر حِلُو كْتِير!", exTr: "haad khabar 7ilu kteer!", exEn: "That's really great news!", rank: 4,
  }),
  L({
    id: "shami-l409", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "غَرِيب", tr: ["ghareeb", "gharib", "5areeb"], en: "strange / weird / unfamiliar", de: "seltsam / fremd",
    lit: "strange", pos: "adj", root: "غ-ر-ب", gender: "m", grammarTag: "guttural_mix",
    notes: "Arabizi gh = غ: smooth gargled French 'r' right behind the palate.",
    exAr: "هَاد شْوَيّ غَرِيب، بَسّ عَادِي.", exTr: "haad shwayy ghareeb, bas 3aadi.", exEn: "That's a bit strange, but it's fine.", rank: 5,
  }),
  L({
    id: "shami-l410", unitId: "shami-u00", skillId: "shami-u00-s1", kind: "word",
    ar: "هِيك", tr: ["heek", "hek", "haik"], en: "like this / so / that way", de: "so / auf diese Weise",
    lit: "thus / like this", pos: "adv",
    notes: "Soft ه (h) is just an easy English 'h' — contrast with sharp throat ح (7) in حَبِيبِي! One of Shami's top daily words.",
    exAr: "أَيْوَا، هِيك تَمَام!", exTr: "aywa, heek tamaam!", exEn: "Yeah, just like that — perfect!", rank: 6,
  }),

  // shami-u00-s2: Heavy (Emphatic) Letters (5)
  L({
    id: "shami-l411", unitId: "shami-u00", skillId: "shami-u00-s2", kind: "word",
    ar: "صُوت", tr: ["Soot", "sout", "sot"], en: "voice / sound", de: "Stimme / Ton",
    lit: "sound / voice", pos: "noun", root: "ص-و-ت", gender: "m", grammarTag: "emphatic_mix",
    notes: "Capital S = ص (heavy emphatic s). Drop the back of your tongue so 'oo' sounds deeper than light س.",
    exAr: "الشَّارِع فِيه صُوت كْتِير.", exTr: "ish-shaari3 fee Soot kteer.", exEn: "There's a lot of noise on the street.", rank: 7,
  }),
  L({
    id: "shami-l412", unitId: "shami-u00", skillId: "shami-u00-s2", kind: "word",
    ar: "ضَوّ", tr: ["Daww", "daw", "Daw"], en: "light / lamp", de: "Licht / Lampe",
    lit: "light", pos: "noun", root: "ض-و-ء", gender: "m", grammarTag: "emphatic_mix",
    notes: "Capital D = ض (heavy d). Spoken Shami drops formal final hamza (ضَوْء → ضَوّ).",
    exAr: "ضَوّ الشَّمْس كْتِير حِلُو.", exTr: "Daww ish-shams kteer 7ilu.", exEn: "The sunlight is really nice.", rank: 8,
  }),
  L({
    id: "shami-l413", unitId: "shami-u00", skillId: "shami-u00-s2", kind: "word",
    ar: "طَرِيق", tr: ["Tareeq", "Taree2", "tareeq"], en: "road / way", de: "Weg / Straße",
    lit: "way / road", pos: "noun", root: "ط-ر-ق", gender: "f", grammarTag: "emphatic_mix",
    notes: "Capital T = ط (heavy t) paired with urban glottal ق (2). Grammatically feminine in Shami!",
    exAr: "أَنَا فِي الطَّرِيق!", exTr: "ana fiT-Tareeq!", exEn: "I'm on the way!", rank: 9,
  }),
  L({
    id: "shami-l414", unitId: "shami-u00", skillId: "shami-u00-s2", kind: "word",
    ar: "ظَرْف", tr: ["Zarf", "zarf", "DHarf"], en: "envelope / circumstance", de: "Umschlag / Umstand",
    lit: "envelope", pos: "noun", root: "ظ-ر-ف", gender: "m", grammarTag: "emphatic_mix",
    notes: "Capital Z = ظ (heavy voiced z in urban Shami). Pull tongue back to hear the darker 'a' vowel vs light ز.",
    exAr: "هَاد ظَرْف مَعَ اسْمِي.", exTr: "haad Zarf ma3 ismi.", exEn: "This is an envelope with my name.", rank: 10,
  }),
  L({
    id: "shami-l415", unitId: "shami-u00", skillId: "shami-u00-s2", kind: "word",
    ar: "صَحِيح", tr: ["Sa7ee7", "sa7i7", "saheeh"], en: "true / right / by the way", de: "stimmt / übrigens",
    lit: "correct / sound", pos: "adv", root: "ص-ح-ح", grammarTag: "emphatic_mix",
    notes: "Combines heavy ص (S) AND two sharp ح (7) consonants — great ear workout! Also opens topic changes ('Oh, by the way...').",
    exAr: "صَحِيح، أَنَا مَعَك!", exTr: "Sa7ee7, ana ma3ak!", exEn: "Right, I'm with you!", rank: 11,
  }),

  // shami-u00-s3: The Article il- & Sun Letters (5)
  L({
    id: "shami-l416", unitId: "shami-u00", skillId: "shami-u00-s3", kind: "word",
    ar: "الشَّمْس", tr: ["ish-shams", "esh-shams", "ishshams"], en: "the sun", de: "die Sonne",
    lit: "the-sun", pos: "noun", gender: "f", grammarTag: "sun-assimilation",
    notes: "Sun letter ش absorbs the l: say ish-shams, NEVER il-shams.",
    exAr: "الشَّمْس الْيُوم كْتِير حِلْوِة.", exTr: "ish-shams il-yoom kteer 7ilwe.", exEn: "The sun today is really nice.", rank: 12,
  }),
  L({
    id: "shami-l417", unitId: "shami-u00", skillId: "shami-u00-s3", kind: "word",
    ar: "النُّور", tr: ["in-noor", "en-nour", "innoor"], en: "the light", de: "das Licht",
    lit: "the-light", pos: "noun", root: "ن-و-ر", gender: "m", grammarTag: "sun-assimilation",
    notes: "Sun letter ن absorbs the l → in-noor. You'll hear this instantly in صَبَاح النُّور!",
    exAr: "صَبَاح النُّور يَا حَبِيبِي!", exTr: "Sabaa7 in-noor ya 7abeebi!", exEn: "Good morning (lit. morning of light), my friend!", rank: 13,
  }),
  L({
    id: "shami-l418", unitId: "shami-u00", skillId: "shami-u00-s3", kind: "word",
    ar: "السَّلَام", tr: ["is-salaam", "es-salam", "issalaam"], en: "the peace / greeting", de: "der Frieden / Gruß",
    lit: "the-peace", pos: "noun", root: "س-ل-م", gender: "m", grammarTag: "sun-assimilation",
    notes: "Sun letter س assimilates l → is-salaam (same pattern in مَعَ السَّلَامِة).",
    exAr: "السَّلَام عَلَيْكُم!", exTr: "is-salaam 3alaykum!", exEn: "Peace be upon you!", rank: 14,
  }),
  L({
    id: "shami-l419", unitId: "shami-u00", skillId: "shami-u00-s3", kind: "word",
    ar: "الْقَمَر", tr: ["il-2amar", "el-qamar", "il2amar"], en: "the moon", de: "der Mond",
    lit: "the-moon", pos: "noun", root: "ق-م-ر", gender: "m", grammarTag: "sun-assimilation",
    notes: "Moon letter ق keeps the l clear: say il-2amar. Contrast directly with sun letter الشَّمْس!",
    exAr: "الْقَمَر كْتِير حِلُو فِي اللِّيل.", exTr: "il-2amar kteer 7ilu fil-layl.", exEn: "The moon is really pretty at night.", rank: 15,
  }),
  L({
    id: "shami-l420", unitId: "shami-u00", skillId: "shami-u00-s3", kind: "word",
    ar: "الْبَيْت", tr: ["il-bayt", "el-beit", "ilbeet"], en: "the house / home", de: "das Haus / Zuhause",
    lit: "the-house", pos: "noun", root: "ب-ي-ت", gender: "m", grammarTag: "sun-assimilation",
    notes: "Moon letter ب keeps il- crisp: il-bayt (also pronounced il-beet in parts of Lebanon/Syria).",
    exAr: "أَنَا فِي الْبَيْت مَع حَبِيبِي.", exTr: "ana fil-bayt ma3 7abeebi.", exEn: "I'm at home with my friend.", rank: 16,
  }),

  // shami-u00-s4: Core Connectors & Tiny Glue Words (5 new + moved shami-l339 بَسّ = 6!)
  L({
    id: "shami-l421", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "وَ", tr: ["w", "wa", "we"], en: "and", de: "und",
    lit: "and", pos: "conj",
    notes: "In Arabic writing, وَ glues straight onto the next word (وَأَنَا = w ana, no space). Spoken as a quick 'w' or 'u'.",
    exAr: "أَنَا وَإِنْتَ فِي الْبَيْت.", exTr: "ana w enta fil-bayt.", exEn: "Me and you are at home.", rank: 17,
  }),
  L({
    id: "shami-l422", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "فِي", tr: ["fee", "fi", "b"], en: "in / inside / at", de: "in / drinnen",
    lit: "in", pos: "prep",
    notes: "Don't mix up فِي (in) with فِيه (there is — has final ه, Unit 2)! In fast speech, فِي often blends into بـ (bil-bayt).",
    exAr: "أَنَا فِي الْبَيْت.", exTr: "ana fil-bayt.", exEn: "I'm in the house.", rank: 18,
  }),
  L({
    id: "shami-l423", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "مِن", tr: ["min", "men", "mn"], en: "from", de: "aus / von",
    lit: "from", pos: "prep",
    notes: "Super high-frequency preposition. With 'me/you', double the n: مِنِّي (minni), مِنَّك (minnak).",
    exAr: "هَاد مِن الْبَيْت.", exTr: "haad min il-bayt.", exEn: "This is from home.", rank: 19,
  }),
  L({
    id: "shami-l424", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "عَلَى", tr: ["3ala", "ala", "3a"], en: "on / upon / to", de: "auf / nach / zu",
    lit: "on / upon", pos: "prep",
    notes: "Before الْـ, spoken Shami nearly always clips عَلَى to عَ (3a): عَ الْبَيْت (3al-bayt = home / to the house).",
    exAr: "عَلَى قَلْبَك!", exTr: "3ala 2albak!", exEn: "To your heart!", rank: 20,
  }),
  L({
    id: "shami-l425", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "مَع", tr: ["ma3", "ma", "ma3a"], en: "with", de: "mit",
    lit: "with", pos: "prep",
    notes: "Also powers 'having on your person' in Unit 2 (مَعِي = with me / I have it on me).",
    exAr: "أَنَا مَع حَبِيبِي فِي الْبَيْت.", exTr: "ana ma3 7abeebi fil-bayt.", exEn: "I'm with my friend at home.", rank: 21,
  }),

  // shami-u00-s5: First Instant Survival Words (4 new + moved shami-l019 لَأ & shami-l020 شُكْراً = 6!)
  L({
    id: "shami-l426", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "أَيْوَا", tr: ["aywa", "aiwa", "aywah"], en: "yes / yeah", de: "ja / ja klar",
    lit: "yes", pos: "particle",
    regionNote: "Universal warm spoken 'yes' across Amman, Damascus, and Beirut (alongside crisp إِي in Unit 1). Skip stiff Fusha نَعَمْ.",
    exAr: "أَيْوَا، صَحِيح!", exTr: "aywa, Sa7ee7!", exEn: "Yeah, that's right!", rank: 22,
  }),
  L({
    id: "shami-l427", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "آسِف", tr: ["aasif", "asef", "2aasif"], en: "sorry (m; f: aasfe)", de: "tut mir leid (m)",
    lit: "sorry / regretful", pos: "interj", gender: "m",
    notes: "To apologize as a woman, add -e: آسْفِة (aasfe). For softer 'no big deal / my bad', Shami also loves مَعْلِش.",
    exAr: "آسِف كْتِير يَا حَبِيبِي!", exTr: "aasif kteer ya 7abeebi!", exEn: "I'm really sorry, my friend!", rank: 23,
  }),
  L({
    id: "shami-l428", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "يَا", tr: ["ya", "yaa", "ya-"], en: "hey / oh (calling someone)", de: "hey / oh (Anrede)",
    lit: "vocative 'O'", pos: "particle",
    notes: "Put يَا right before a name or friendly noun to get someone's attention warmly: يَا حَبِيبِي, يَا صَاحْبِي, يَا لَيْلَى!",
    exAr: "يَا حَبِيبِي، شُكْراً!", exTr: "ya 7abeebi, shukran!", exEn: "Hey friend, thank you!", rank: 24,
  }),
  L({
    id: "shami-l429", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "كْتِير", tr: ["kteer", "ktir", "ktheer"], en: "very / a lot / many", de: "sehr / viel",
    lit: "much / very", pos: "adv",
    regionNote: "Never Fusha كَثِير or Algerian بَزَّاف! Urban Shami turns ث into crisp ت (kteer).",
    exAr: "شُكْراً كْتِير!", exTr: "shukran kteer!", exEn: "Thank you very much!", rank: 25,
  }),

  // =========================================================================
  // UNIT 13 (unitNumber 4): Numbers, Prices & Clock Time (30 items)
  // =========================================================================
  // shami-u13-s1: Numbers 0 to 5 (6)
  L({
    id: "shami-l430", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "صِفْر", tr: ["Sifr", "sefr", "sifr"], en: "zero", de: "null",
    lit: "zero", pos: "number", grammarTag: "emphatic_mix",
    notes: "Heavy ص (S) — useful for phone numbers and street addresses.",
    exAr: "رَقَمِي بِبَلِّش بِصِفْر سَبْعَة.", exTr: "ra2ami biballish bSifr sab3a.", exEn: "My number starts with zero seven.", rank: 103,
  }),
  L({
    id: "shami-l431", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "وَاحِد", tr: ["waa7id", "wa7ed", "wahed"], en: "one (m; f: wa7de)", de: "eins",
    lit: "one", pos: "number", gender: "m",
    notes: "With a feminine noun, say وَحْدِة (wa7de): قَهْوَة وَحْدِة ('one coffee').",
    exAr: "بِدِّي شَاي وَاحِد، لَوْ سَمَحْت.", exTr: "biddi shaay waa7id, law sama7t.", exEn: "I'd like one tea, please.", rank: 104,
  }),
  L({
    id: "shami-l432", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "تْنَيْن", tr: ["tneen", "tnayn", "itneen"], en: "two", de: "zwei",
    lit: "two", pos: "number",
    regionNote: "Never Fusha اثْنَان — Damascus/Beirut say تْنَيْن; Amman often adds a light front vowel (إِتْنَيْن).",
    exAr: "بِدْنَا تْنَيْن قَهْوَة، وَحْدِة وَسَط.", exTr: "biddna tneen 2ahwe, wa7de wasaT.", exEn: "We want two coffees, one medium.", rank: 105,
  }),
  L({
    id: "shami-l433", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "تْلَاتِة", tr: ["tlaate", "tlate", "tlaata"], en: "three", de: "drei",
    lit: "three", pos: "number",
    notes: "Short form before plural nouns: تْلَت (tlat) — e.g. تْلَت دَقَايِق ('three minutes').",
    exAr: "عِنْدِي تْلَاتِة مِفْتَاح هُون.", exTr: "3andi tlaate miftaa7 hoon.", exEn: "I have three keys here (casual).", rank: 106,
  }),
  L({
    id: "shami-l434", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "أَرْبَعَة", tr: ["arba3a", "arb3a", "2arba3a"], en: "four", de: "vier",
    lit: "four", pos: "number",
    notes: "Before nouns, drop ة: أَرْبَع (arba3) — أَرْبَع سَاعَات ('four hours').",
    exAr: "السَّاعَة أَرْبَعَة هَلَّق.", exTr: "is-saa3a arba3a halla2.", exEn: "It's four o'clock right now.", rank: 107,
  }),
  L({
    id: "shami-l435", unitId: "shami-u13", skillId: "shami-u13-s1", kind: "word",
    ar: "خَمْسِة", tr: ["khamse", "5amse", "khamsa"], en: "five", de: "fünf",
    lit: "five", pos: "number",
    notes: "Short construct form before nouns: خَمْس (khams) — خَمْس دَقَايِق ('five minutes').",
    exAr: "بِعْمِلْهَا بِخَمْس دَقَايِق!", exTr: "bi3milha bkhams da2aayi2!", exEn: "I'll do it in five minutes!", rank: 108,
  }),

  // shami-u13-s2: Numbers 6 to 10 & Hundred (6)
  L({
    id: "shami-l436", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "سِتِّة", tr: ["sitte", "sitt", "sitta"], en: "six", de: "sechs",
    lit: "six", pos: "number",
    notes: "Short form before nouns: سِتّ (sitt). Mind the crisp doubled t (ّ)!",
    exAr: "بْفِيق السَّاعَة سِتِّة الصُّبْح.", exTr: "bfee2 is-saa3a sitte iS-Sub7.", exEn: "I wake up at six in the morning.", rank: 109,
  }),
  L({
    id: "shami-l437", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "سَبْعَة", tr: ["sab3a", "saba3", "sab3aa"], en: "seven", de: "sieben",
    lit: "seven", pos: "number",
    notes: "Short form before nouns: سَبْع (sab3).",
    exAr: "الْيُوم فِيه سَبْع سَاعَات شُغِل.", exTr: "il-yoom fee sab3 saa3aat shughil.", exEn: "Today there are seven hours of work.", rank: 110,
  }),
  L({
    id: "shami-l438", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "تْمَانْيِة", tr: ["tmaanye", "tmaane", "tmanye"], en: "eight", de: "acht",
    lit: "eight", pos: "number",
    regionNote: "Short form before nouns: تْمَن (tman). Never Fusha ثَمَانِيَة.",
    exAr: "مْنِطْلَع السَّاعَة تْمَانْيِة الْمَسَا.", exTr: "mniTla3 is-saa3a tmaanye il-masa.", exEn: "We head out at eight in the evening.", rank: 111,
  }),
  L({
    id: "shami-l439", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "تِسْعَة", tr: ["tis3a", "tes3a", "tis3"], en: "nine", de: "neun",
    lit: "nine", pos: "number",
    notes: "Short form before nouns: تِسْع (tis3).",
    exAr: "بِرُوح السَّاعَة تِسْعَة الصُّبْح.", exTr: "broo7 is-saa3a tis3a iS-Sub7.", exEn: "I go at nine in the morning.", rank: 112,
  }),
  L({
    id: "shami-l440", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "عَشْرَة", tr: ["3ashara", "3ashra", "ashara"], en: "ten", de: "zehn",
    lit: "ten", pos: "number",
    notes: "Before nouns, say عَشْر (3ashr): عَشْر دَقَايِق ('ten minutes').",
    exAr: "عَم بِسْتَنَّى عَشْر دَقَايِق بَسّ.", exTr: "3am bistanna 3ashr da2aayi2 bas.", exEn: "I'm only waiting ten minutes.", rank: 113,
  }),
  L({
    id: "shami-l441", unitId: "shami-u13", skillId: "shami-u13-s2", kind: "word",
    ar: "مِيِّة", tr: ["miyye", "miye", "meet"], en: "one hundred", de: "einhundert",
    lit: "hundred", pos: "number",
    notes: "Before a singular noun, ة becomes -t-: مِيت لِيرَة ('100 lira').",
    exAr: "الْحِسَاب مِيت لِيرَة تَقْرِيباً.", exTr: "il-7saab meet leera ta2reeban.", exEn: "The bill is about a hundred lira.", rank: 114,
  }),

  // shami-u13-s3: Tens, Thousand & Fractions (6)
  L({
    id: "shami-l442", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "عِشْرِين", tr: ["3ishreen", "3eshreen", "ishreen"], en: "twenty", de: "zwanzig",
    lit: "twenty", pos: "number",
    notes: "From 11 upward, keep the counted noun SINGULAR: عِشْرِين دَقِيقَة ('20 minutes').",
    exAr: "بِدّو عِشْرِين دَقِيقَة بَسّ.", exTr: "biddo 3ishreen da2ee2a bas.", exEn: "It only takes twenty minutes.", rank: 115,
  }),
  L({
    id: "shami-l443", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "تْلَاتِين", tr: ["tlaateen", "tlatin", "tlaatin"], en: "thirty", de: "dreißig",
    lit: "thirty", pos: "number",
    exAr: "بِرُوح بَعْد تْلَاتِين دَقِيقَة.", exTr: "broo7 ba3d tlaateen da2ee2a.", exEn: "I'm leaving in thirty minutes.", rank: 116,
  }),
  L({
    id: "shami-l444", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "خَمْسِين", tr: ["khamseen", "5amseen", "khamsin"], en: "fifty", de: "fünfzig",
    lit: "fifty", pos: "number",
    exAr: "مَعِي خَمْسِين دِينَار بَسّ.", exTr: "ma3i khamseen deenaar bas.", exEn: "I only have fifty dinars on me.", rank: 117,
  }),
  L({
    id: "shami-l445", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "أَلْف", tr: ["alf", "2alf", "alef"], en: "one thousand", de: "eintausend",
    lit: "thousand", pos: "number",
    notes: "Essential in Lebanon and Syria where prices run in thousands of lira!",
    exAr: "أَلْف شُكْر يَا حَبِيبِي!", exTr: "alf shukr ya 7abeebi!", exEn: "A thousand thanks, my friend!", rank: 118,
  }),
  L({
    id: "shami-l446", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "نُصّ", tr: ["nuSS", "noss", "nuss"], en: "half", de: "halb / Hälfte",
    lit: "half", pos: "number", grammarTag: "emphatic_mix",
    notes: "Spoken contraction of نِصْف. Huge in clock times, kilos, and recipes.",
    exAr: "بِدِّي نُصّ سَاعَة بَسّ.", exTr: "biddi nuSS saa3a bas.", exEn: "I just need half an hour.", rank: 119,
  }),
  L({
    id: "shami-l447", unitId: "shami-u13", skillId: "shami-u13-s3", kind: "word",
    ar: "رُبْع", tr: ["rub3", "rob3", "ruba3"], en: "quarter", de: "Viertel",
    lit: "quarter", pos: "number",
    exAr: "بَعْد رُبْع سَاعَة بِيجِي.", exTr: "ba3d rub3 saa3a beeji.", exEn: "I'll come in a quarter of an hour.", rank: 120,
  }),

  // shami-u13-s4: Asking & Telling Time (6)
  L({
    id: "shami-l448", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "word",
    ar: "سَاعَة", tr: ["saa3a", "sa3a", "saa3ah"], en: "hour / clock / watch", de: "Stunde / Uhr",
    lit: "hour / watch", pos: "noun", gender: "f",
    exAr: "عِنْدِي سَاعَة وَحْدِة بَسّ.", exTr: "3andi saa3a wa7de bas.", exEn: "I only have one hour.", rank: 121,
  }),
  L({
    id: "shami-l449", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "word",
    ar: "دَقِيقَة", tr: ["da2ee2a", "da2i2a", "daqeeqa"], en: "minute", de: "Minute",
    lit: "minute", pos: "noun", gender: "f",
    notes: "Plural: دَقَايِق (da2aayi2). Two minutes = دَقِيقْتِين (da2ee2teen)!",
    exAr: "مُمْكِن دَقِيقَة، لَوْ سَمَحْت؟", exTr: "mumkin da2ee2a, law sama7t?", exEn: "Could I have a minute, please?", rank: 122,
  }),
  L({
    id: "shami-l450", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "phrase",
    ar: "أَدِّيش السَّاعَة", tr: ["2addeesh is-saa3a", "addeesh issa3a", "qaddeesh is-saa3a"], en: "what time is it?", de: "wie spät ist es?",
    lit: "how-much the-hour", pos: "sentence",
    regionNote: "Standard urban Levantine spelling أَدِّيش (Amman/written texts also use قَدِّيش).",
    exAr: "لَوْ سَمَحْت، أَدِّيش السَّاعَة هَلَّق؟", exTr: "law sama7t, 2addeesh is-saa3a halla2?", exEn: "Excuse me, what time is it now?", rank: 123,
  }),
  L({
    id: "shami-l451", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "phrase",
    ar: "وَرُبْع", tr: ["w rub3", "w rob3", "warub3"], en: "quarter past (:15)", de: "Viertel nach",
    lit: "and a-quarter", pos: "phrase",
    notes: "Place right after the hour: خَمْسِة وَرُبْع = 5:15.",
    exAr: "السَّاعَة تْلَاتِة وَرُبْع.", exTr: "is-saa3a tlaate w rub3.", exEn: "It's quarter past three (3:15).", rank: 124,
  }),
  L({
    id: "shami-l452", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "phrase",
    ar: "وَنُصّ", tr: ["w nuSS", "w noss", "wanuSS"], en: "half past (:30)", de: "halb (nach der Stunde)",
    lit: "and a-half", pos: "phrase",
    notes: "Remember: Arabic names the hour already passed — أَرْبَعَة وَنُصّ = 4:30 (NOT 3:30 like German!).",
    exAr: "الْيُوم بِيجِي السَّاعَة أَرْبَعَة وَنُصّ.", exTr: "il-yoom beeji is-saa3a arba3a w nuSS.", exEn: "Today I'll come at four thirty.", rank: 125,
  }),
  L({
    id: "shami-l453", unitId: "shami-u13", skillId: "shami-u13-s4", kind: "phrase",
    ar: "إِلَّا رُبْع", tr: ["illa rub3", "ela rob3", "illa ruba3"], en: "quarter to (:45)", de: "Viertel vor",
    lit: "except a-quarter", pos: "phrase",
    notes: "Works for minutes too! سَبْعَة إِلَّا عَشْرَة = 6:50 ('7 minus 10').",
    exAr: "السَّاعَة سِتِّة إِلَّا رُبْع.", exTr: "is-saa3a sitte illa rub3.", exEn: "It's quarter to six (5:45).", rank: 126,
  }),

  // shami-u13-s5: Quantities, Currency & Prices (6)
  L({
    id: "shami-l454", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "شْوَيِّة", tr: ["shwayyet", "shwayye", "chwayyet"], en: "a little bit of", de: "ein bisschen (von)",
    lit: "a little of", pos: "noun",
    notes: "Construct form right before a noun: شْوَيِّة وَقْت ('a bit of time').",
    exAr: "بِدِّي شْوَيِّة وَقْت بَسّ.", exTr: "biddi shwayyet wa2t bas.", exEn: "I just need a little bit of time.", rank: 127,
  }),
  L({
    id: "shami-l455", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "حَبِّة", tr: ["7abbe", "habbe", "7abba"], en: "one piece / item (of)", de: "ein Stück (von)",
    lit: "grain / piece", pos: "noun", gender: "f",
    notes: "Essential counting word for fruit, pastries, pills, or eggs: تْلَت حَبَّات ('three pieces').",
    exAr: "أَعْطِينِي حَبِّة وَحْدِة بَسّ.", exTr: "a3Teeni 7abbe wa7de bas.", exEn: "Give me just one piece.", rank: 128,
  }),
  L({
    id: "shami-l456", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "بِأَدِّيش", tr: ["b2addeesh", "baddeesh", "b'addeesh"], en: "for how much? / how much is it?", de: "für wie viel? / was kostet?",
    lit: "for how-much", pos: "question",
    regionNote: "Pairs بـ ('for/at') with أَدِّيش (in Jordan also بْقَدِّيش).",
    exAr: "بِأَدِّيش هَاد، لَوْ سَمَحْت؟", exTr: "b2addeesh haad, law sama7t?", exEn: "How much is this, please?", rank: 129,
  }),
  L({
    id: "shami-l457", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "لِيرَة", tr: ["leera", "lira", "leerah"], en: "lira / pound (Lebanon & Syria)", de: "Lira / Pfund (Libanon/Syrien)",
    lit: "lira", pos: "noun", gender: "f",
    exAr: "هَاد بْخَمْسِين أَلْف لِيرَة.", exTr: "haad bkhamseen alf leera.", exEn: "This is fifty thousand lira.", rank: 130,
  }),
  L({
    id: "shami-l458", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "دِينَار", tr: ["deenaar", "dinar", "deenar"], en: "dinar (Jordan)", de: "Dinar (Jordanien)",
    lit: "dinar", pos: "noun", gender: "m",
    notes: "For two dinars use dual دِينَارِين (deenaareen). Plural: دَنَانِير (danaaneer).",
    exAr: "بِتْلَاتِة دَنَانِير بَسّ.", exTr: "btlaate danaaneer bas.", exEn: "Only three dinars.", rank: 131,
  }),
  L({
    id: "shami-l459", unitId: "shami-u13", skillId: "shami-u13-s5", kind: "word",
    ar: "مَصَارِي", tr: ["maSaari", "masari", "maSaree"], en: "money / cash", de: "Geld / Bargeld",
    lit: "money (pl)", pos: "noun", gender: "pl", grammarTag: "emphatic_mix",
    notes: "Plural noun! Replaces formal نُقُود / فُلُوس (Egyptian) across Syria, Lebanon, Jordan, and Palestine.",
    exAr: "مَا مَعِي مَصَارِي كْتِير الْيُوم.", exTr: "ma ma3i maSaari kteer il-yoom.", exEn: "I don't have much money on me today.", rank: 132,
  }),

  // =========================================================================
  // UNIT 14 (unitNumber 8): Days, Months, Colors & Clothes (28 items)
  // =========================================================================
  // shami-u14-s1: Weekdays: Mon to Thu (5)
  L({
    id: "shami-l460", unitId: "shami-u14", skillId: "shami-u14-s1", kind: "word",
    ar: "أُسْبُوع", tr: ["usboo3", "osbou3", "isboo3"], en: "week", de: "Woche",
    lit: "week", pos: "noun", gender: "m",
    exAr: "عِنْدِي شُغِل كْتِير هَاد الْأُسْبُوع.", exTr: "3andi shughil kteer haad il-usboo3.", exEn: "I have lots of work this week.", rank: 239,
  }),
  L({
    id: "shami-l461", unitId: "shami-u14", skillId: "shami-u14-s1", kind: "word",
    ar: "التِّنَيْن", tr: ["it-tneen", "el-tnein", "il-itneen"], en: "Monday", de: "Montag",
    lit: "the-second", pos: "noun", gender: "m", grammarTag: "sun-assimilation",
    regionNote: "Written formally الْإِثْنَيْن, spoken urban Shami it-tneen / it-tnayn.",
    exAr: "يُوم التِّنَيْن بَرْجَع عَ الْمَكْتَب.", exTr: "yoom it-tneen barja3 3al-maktab.", exEn: "On Monday I'm back at the office.", rank: 240,
  }),
  L({
    id: "shami-l462", unitId: "shami-u14", skillId: "shami-u14-s1", kind: "word",
    ar: "التَّلَاتَا", tr: ["it-talaata", "it-tlaata", "et-talata"], en: "Tuesday", de: "Dienstag",
    lit: "the-third", pos: "noun", gender: "m", grammarTag: "sun-assimilation",
    notes: "Skip Fusha الثُّلَاثَاء — spoken Shami uses soft ت: it-talaata.",
    exAr: "فَاضِي يُوم التَّلَاتَا الْمَسَا؟", exTr: "faaDi yoom it-talaata il-masa?", exEn: "Free Tuesday evening?", rank: 241,
  }),
  L({
    id: "shami-l463", unitId: "shami-u14", skillId: "shami-u14-s1", kind: "word",
    ar: "الْأَرْبْعَا", tr: ["il-arb3a", "el-arba3a", "il-arba3"], en: "Wednesday", de: "Mittwoch",
    lit: "the-fourth", pos: "noun", gender: "m",
    exAr: "عِنْدِي اجْتِمَاع يُوم الْأَرْبْعَا.", exTr: "3andi ijtimaa3 yoom il-arb3a.", exEn: "I have a meeting on Wednesday.", rank: 242,
  }),
  L({
    id: "shami-l464", unitId: "shami-u14", skillId: "shami-u14-s1", kind: "word",
    ar: "الْخَمِيس", tr: ["il-khamees", "el-khamis", "il5amees"], en: "Thursday", de: "Donnerstag",
    lit: "the-fifth", pos: "noun", gender: "m",
    notes: "Feels like 'Friday night' across much of the Levant (weekend kicks off Thursday evening!).",
    exAr: "الْخَمِيس الْمَسَا مْنِطْلَع سَوَا.", exTr: "il-khamees il-masa mniTla3 sawa.", exEn: "Thursday evening we'll go out together.", rank: 243,
  }),

  // shami-u14-s2: Weekend, Month & Year (5)
  L({
    id: "shami-l465", unitId: "shami-u14", skillId: "shami-u14-s2", kind: "word",
    ar: "الْجُمْعَة", tr: ["il-jum3a", "el-jom3a", "iljim3a"], en: "Friday (also: the week)", de: "Freitag",
    lit: "the-gathering", pos: "noun", gender: "f",
    regionNote: "In Beirut and Damascus, جُمْعَة can also mean 'a week'!",
    exAr: "بْنِتْغَدَّى مَع الْأَهِل يُوم الْجُمْعَة.", exTr: "bnitghadda ma3 il-ahil yoom il-jum3a.", exEn: "We have lunch with family on Friday.", rank: 244,
  }),
  L({
    id: "shami-l466", unitId: "shami-u14", skillId: "shami-u14-s2", kind: "word",
    ar: "السَّبْت", tr: ["is-sabt", "es-sabt", "issabt"], en: "Saturday", de: "Samstag",
    lit: "the-Sabbath", pos: "noun", gender: "m", grammarTag: "sun-assimilation",
    exAr: "يُوم السَّبْت بَفِيق مْتَأَخِّر.", exTr: "yoom is-sabt bafee2 mt2akhkhir.", exEn: "On Saturday I wake up late.", rank: 245,
  }),
  L({
    id: "shami-l467", unitId: "shami-u14", skillId: "shami-u14-s2", kind: "word",
    ar: "الْأَحَد", tr: ["il-a7ad", "el-a7ad", "il7ad"], en: "Sunday", de: "Sonntag",
    lit: "the-first", pos: "noun", gender: "m",
    exAr: "السُّوق فَاضِي يُوم الْأَحَد.", exTr: "is-soo2 faaDi yoom il-a7ad.", exEn: "The market is quiet on Sunday.", rank: 246,
  }),
  L({
    id: "shami-l468", unitId: "shami-u14", skillId: "shami-u14-s2", kind: "word",
    ar: "شَهْر", tr: ["shahr", "shaher", "chahr"], en: "month", de: "Monat",
    lit: "month", pos: "noun", gender: "m",
    notes: "Plural: أَشْهُر / شْهُور (shhoor). Two months: شَهْرِين (shahreen).",
    exAr: "بُكْرَا بِبَلِّش شَهْر جْدِيد.", exTr: "bukra biballish shahr jdeed.", exEn: "Tomorrow a new month starts.", rank: 247,
  }),
  L({
    id: "shami-l469", unitId: "shami-u14", skillId: "shami-u14-s2", kind: "word",
    ar: "سَنِة", tr: ["sane", "sine", "sana"], en: "year", de: "Jahr",
    lit: "year", pos: "noun", gender: "f",
    notes: "Plural: سْنِين (sneen). With number: تْلَت سْنِين ('three years').",
    exAr: "صَارْلِي سَنِة عَايِش هُون.", exTr: "Saarli sane 3aayish hoon.", exEn: "I've been living here for a year.", rank: 248,
  }),

  // shami-u14-s3: Core Colors (6)
  L({
    id: "shami-l470", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَبْيَض", tr: ["abyaD", "abyad", "2abyaD"], en: "white (f: bayDa)", de: "weiß",
    lit: "white", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Color pattern أَفْعَل → فَعْلَا! Feminine: بَيْضَا (bayDa), plural: بِيض (beeD).",
    exAr: "عِنْدِي قَمِيص أَبْيَض نْضِيف.", exTr: "3andi 2ameeS abyaD nDeef.", exEn: "I have a clean white shirt.", rank: 249,
  }),
  L({
    id: "shami-l471", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَسْوَد", tr: ["aswad", "2aswad", "aswed"], en: "black (f: sooda)", de: "schwarz",
    lit: "black", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Feminine: سُودَا (sooda). Plural: سُود (sood).",
    exAr: "هَيْ الْجَاكِيت سُودَا كْتِير حِلْوِة.", exTr: "hayy il-jaakeet sooda kteer 7ilwe.", exEn: "This black jacket is really nice.", rank: 250,
  }),
  L({
    id: "shami-l472", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَحْمَر", tr: ["a7mar", "ahmar", "2a7mar"], en: "red (f: 7amra)", de: "rot",
    lit: "red", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Feminine: حَمْرَا (7amra). Plural: حُمُر (7umr).",
    exAr: "بِدِّي فُسْتَان أَحْمَر.", exTr: "biddi fustaan a7mar.", exEn: "I want a red dress.", rank: 251,
  }),
  L({
    id: "shami-l473", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَخْضَر", tr: ["akhDar", "a5dar", "akhdar"], en: "green (f: khaDra)", de: "grün",
    lit: "green", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Feminine: خَضْرَا (khaDra). Plural: خُضُر (khuDr).",
    exAr: "الزَّيْتُون الْأَخْضَر زَاكِي كْتِير.", exTr: "iz-zaytoon il-akhDar zaaki kteer.", exEn: "The green olives are really tasty.", rank: 252,
  }),
  L({
    id: "shami-l474", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَزْرَق", tr: ["azra2", "azraq", "azra'"], en: "blue (f: zar2a)", de: "blau",
    lit: "blue", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Feminine: زَرْقَا (zar2a). Plural: زُرُق (zur2).",
    exAr: "هَاد الْبَنْطَلُون الْأَزْرَق حِلُو.", exTr: "haad il-banTaloon il-azra2 7ilu.", exEn: "These blue pants are nice.", rank: 253,
  }),
  L({
    id: "shami-l475", unitId: "shami-u14", skillId: "shami-u14-s3", kind: "word",
    ar: "أَصْفَر", tr: ["aSfar", "asfar", "2aSfar"], en: "yellow (f: Safra)", de: "gelb",
    lit: "yellow", pos: "adj", gender: "m", grammarTag: "fem-agreement",
    notes: "Feminine: صَفْرَا (Safra). Plural: صُفُر (Sufr).",
    exAr: "الْكَنْدَرَة الصَّفْرَا كْتِير حِلْوِة.", exTr: "il-kandara iS-Safra kteer 7ilwe.", exEn: "The yellow shoes are really cute.", rank: 254,
  }),

  // shami-u14-s4: Everyday Clothes & Sizes (6)
  L({
    id: "shami-l476", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "قَمِيص", tr: ["2ameeS", "qameeS", "amees"], en: "shirt / button-up", de: "Hemd",
    lit: "shirt", pos: "noun", gender: "m",
    exAr: "فِيه هَاد الْقَمِيص بِأَبْيَض؟", exTr: "fee haad il-2ameeS b2abyaD?", exEn: "Do you have this shirt in white?", rank: 255,
  }),
  L({
    id: "shami-l477", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "بَنْطَلُون", tr: ["banTaloon", "bantalon", "banTaloun"], en: "pants / trousers", de: "Hose",
    lit: "pants", pos: "noun", gender: "m",
    notes: "Masculine singular in Arabic! Compare Algerian سَرْوَال.",
    exAr: "الْبَنْطَلُون الْأَسْوَد نْضِيف.", exTr: "il-banTaloon il-aswad nDeef.", exEn: "The black pants are clean.", rank: 256,
  }),
  L({
    id: "shami-l478", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "جَاكِيت", tr: ["jaakeet", "jaket", "jacket"], en: "jacket", de: "Jacke",
    lit: "jacket", pos: "noun", gender: "f",
    notes: "Usually feminine in Shami: جَاكِيت سُودَا / جَاكِيت خَفِيفِة.",
    exAr: "خُد جَاكِيت، فِيه هَوَا بَرَّا.", exTr: "khod jaakeet, fee hawa barra.", exEn: "Take a jacket, it's breezy outside.", rank: 257,
  }),
  L({
    id: "shami-l479", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "فُسْتَان", tr: ["fustaan", "fostan", "fustan"], en: "dress", de: "Kleid",
    lit: "dress", pos: "noun", gender: "m",
    notes: "Grammatically masculine (فُسْتَان أَحْمَر)!",
    exAr: "هَاد الْفُسْتَان الْأَخْضَر كْتِير حِلُو.", exTr: "haad il-fustaan il-akhDar kteer 7ilu.", exEn: "This green dress is really pretty.", rank: 258,
  }),
  L({
    id: "shami-l480", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "كَنْدَرَة", tr: ["kandara", "kundara", "kandara"], en: "shoes / pair of shoes", de: "Schuhe / Schuh",
    lit: "shoe (pair)", pos: "noun", gender: "f",
    regionNote: "Classic urban Levantine (Turkish loanword). Compare Algerian صَبَّاط.",
    exAr: "بِدِّي كَنْدَرَة سُودَا مَقَاس أَرْبَعِين.", exTr: "biddi kandara sooda ma2aas arba3een.", exEn: "I want black shoes, size forty.", rank: 259,
  }),
  L({
    id: "shami-l481", unitId: "shami-u14", skillId: "shami-u14-s4", kind: "word",
    ar: "مَقَاس", tr: ["ma2aas", "maqaas", "ma2as"], en: "size (clothes / shoes)", de: "Größe (Kleidung/Schuhe)",
    lit: "measurement / size", pos: "noun", root: "ق-ي-س", gender: "m",
    regionNote: "In Beirut/Damascus you'll also hear قِيَاس (2iyaas).",
    exAr: "فِيه مَقَاس أَكْبَر مِن هَاد؟", exTr: "fee ma2aas akbar min haad?", exEn: "Is there a bigger size than this?", rank: 260,
  }),

  // shami-u14-s5: Clean, Easy & Quality Adjectives (6)
  L({
    id: "shami-l482", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "نْضِيف", tr: ["nDeef", "ndif", "nDiif"], en: "clean (f: nDeefe)", de: "sauber",
    lit: "clean", pos: "adj", root: "ن-ظ-ف", gender: "m", grammarTag: "emphatic_mix",
    notes: "Spoken Shami shifts ظ to emphatic ض (nDeef). Pairs with جْدِيد/قَدِيم from Unit 7!",
    exAr: "الْقَمِيص نْضِيف وَجَاهِز.", exTr: "il-2ameeS nDeef w jaahiz.", exEn: "The shirt is clean and ready.", rank: 261,
  }),
  L({
    id: "shami-l483", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "وِسِخ", tr: ["wisikh", "wese5", "wasikh"], en: "dirty (f: wiskha)", de: "schmutzig / dreckig",
    lit: "dirty", pos: "adj", gender: "m",
    exAr: "الْكَنْدَرَة وِسْخَة بَعْد الْمَطَر.", exTr: "il-kandara wiskha ba3d il-maTar.", exEn: "The shoes are dirty after the rain.", rank: 262,
  }),
  L({
    id: "shami-l484", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "سَهِل", tr: ["sahil", "sahel", "sahl"], en: "easy / simple (f: sahle)", de: "einfach / leicht",
    lit: "easy", pos: "adj", gender: "m",
    exAr: "الشَّامِي سَهِل مَع الْوَقْت!", exTr: "ish-shaami sahil ma3 il-wa2t!", exEn: "Shami is easy with time!", rank: 263,
  }),
  L({
    id: "shami-l485", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "صَعْب", tr: ["Sa3b", "sa3b", "Sa3eb"], en: "hard / difficult (f: Sa3be)", de: "schwer / schwierig",
    lit: "difficult", pos: "adj", gender: "m", grammarTag: "emphatic_mix",
    exAr: "بِالْأَوَّل كَان صَعْب شْوَيّ.", exTr: "bil-awwal kaan Sa3b shwayy.", exEn: "At first it was a bit difficult.", rank: 264,
  }),
  L({
    id: "shami-l486", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "خَفِيف", tr: ["khafeef", "5afeef", "khafif"], en: "light (weight / mild; f: khafeefe)", de: "leicht (Gewicht / mild)",
    lit: "light", pos: "adj", gender: "m",
    exAr: "بِدِّي جَاكِيت خَفِيفِة لَلْمَسَا.", exTr: "biddi jaakeet khafeefe lal-masa.", exEn: "I want a light jacket for the evening.", rank: 265,
  }),
  L({
    id: "shami-l487", unitId: "shami-u14", skillId: "shami-u14-s5", kind: "word",
    ar: "تْقِيل", tr: ["t2eel", "tqeil", "t'eel"], en: "heavy (f: t2eele)", de: "schwer (Gewicht)",
    lit: "heavy", pos: "adj", gender: "m",
    notes: "Fusha ثَقِيل softens to تْقِيل (t2eel) in urban Levantine.",
    exAr: "الشَّنْتَايَة تْقِيلِة كْتِير!", exTr: "ish-shantaaye t2eele kteer!", exEn: "The bag is really heavy!", rank: 266,
  }),

  // =========================================================================
  // UNIT 15 (unitNumber 15): Work, Study, Countries, Travel & Emergencies (30 items)
  // =========================================================================
  // shami-u15-s1: Languages & Countries (6)
  L({
    id: "shami-l488", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "إِنْغْلِيزِي", tr: ["ingleezi", "injleezi", "inglizi"], en: "English (language / person)", de: "Englisch",
    lit: "English", pos: "adj",
    regionNote: "Often pronounced and written إِنْجِلِيزِي (injleezi) across Jordan/Syria/Palestine.",
    exAr: "بْتِحْكِي إِنْغْلِيزِي أَوْ عَرَبِي؟", exTr: "bti7ki ingleezi aw 3arabi?", exEn: "Do you speak English or Arabic?", rank: 405,
  }),
  L({
    id: "shami-l489", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "أَلْمَانِي", tr: ["almaani", "almani", "2almaani"], en: "German (language / person)", de: "Deutsch / Deutscher",
    lit: "German", pos: "adj", gender: "m",
    notes: "Feminine nationality: أَلْمَانِيِّة (almaaniyye).",
    exAr: "أَنَا أَلْمَانِي، بَسّ بْتْعَلَّم شَامِي.", exTr: "ana almaani, bas bat3allam shaami.", exEn: "I'm German, but I'm learning Shami.", rank: 406,
  }),
  L({
    id: "shami-l490", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "أَلْمَانْيَا", tr: ["almaanya", "almanya", "2almaanya"], en: "Germany", de: "Deutschland",
    lit: "Germany", pos: "noun", gender: "f",
    exAr: "أَهْلِي عَايْشِين بِأَلْمَانْيَا.", exTr: "ahli 3aaysheen b2almaanya.", exEn: "My family lives in Germany.", rank: 407,
  }),
  L({
    id: "shami-l491", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "سُورِيَا", tr: ["soorya", "sourya", "suriya"], en: "Syria", de: "Syrien",
    lit: "Syria", pos: "noun", gender: "f",
    notes: "Nationality: سُورِي (m) / سُورِيِّة (f).",
    exAr: "صَاحْبِي مِن سُورِيَا.", exTr: "Saa7bi min soorya.", exEn: "My friend is from Syria.", rank: 408,
  }),
  L({
    id: "shami-l492", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "لُبْنَان", tr: ["lubnaan", "libnaan", "lebnen"], en: "Lebanon", de: "Libanon",
    lit: "Lebanon", pos: "noun", gender: "m",
    notes: "Nationality: لُبْنَانِي (m) / لُبْنَانِيِّة (f).",
    exAr: "الْأَكِل بِـ لُبْنَان كْتِير طَيِّب.", exTr: "il-akil blubnaan kteer Tayyib.", exEn: "The food in Lebanon is really delicious.", rank: 409,
  }),
  L({
    id: "shami-l493", unitId: "shami-u15", skillId: "shami-u15-s1", kind: "word",
    ar: "الْأُرْدُنّ", tr: ["il-urdunn", "el-ordon", "ilordun"], en: "Jordan", de: "Jordanien",
    lit: "the-Jordan", pos: "noun", gender: "m",
    notes: "Always takes الْـ! Nationality: أُرْدُنِّي (m) / أُرْدُنِّيِّة (f). Note also فِلَسْطِين (falasTeen, Palestine).",
    exAr: "رِحْت عَ الْأُرْدُنّ الصَّيْف الْمَاضِي.", exTr: "ri7t 3al-urdunn iS-Sayf il-maaDi.", exEn: "I went to Jordan last summer.", rank: 410,
  }),

  // shami-u15-s2: Jobs & Study (6)
  L({
    id: "shami-l494", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "مُعَلِّم", tr: ["m3allim", "m3allem", "mu3allim"], en: "teacher (f: m3allme)", de: "Lehrer",
    lit: "teacher", pos: "noun", root: "ع-ل-م", gender: "m",
    notes: "Also friendly street address for a master craftsman or café boss ('ya m3allim!').",
    exAr: "مُعَلِّمْتِي كْتِير لَطِيفِة.", exTr: "m3allimti kteer laTeefe.", exEn: "My teacher (f) is really kind.", rank: 411,
  }),
  L({
    id: "shami-l495", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "طَالِب", tr: ["Taalib", "taleb", "Taaleb"], en: "student (f: Taalbe)", de: "Student / Schüler",
    lit: "seeker / student", pos: "noun", root: "ط-ل-ب", gender: "m",
    exAr: "أَنَا طَالِب بِالْجَامْعَة.", exTr: "ana Taalib bil-jaam3a.", exEn: "I'm a university student.", rank: 412,
  }),
  L({
    id: "shami-l496", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "مُهَنْدِس", tr: ["muhandis", "mhandes", "mohandes"], en: "engineer (f: muhandise)", de: "Ingenieur",
    lit: "engineer", pos: "noun", gender: "m",
    exAr: "أَخِي بِشْتِغِل مُهَنْدِس.", exTr: "akhi bishtighil muhandis.", exEn: "My brother works as an engineer.", rank: 413,
  }),
  L({
    id: "shami-l497", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "مُوَظَّف", tr: ["mwaZZaf", "mwazzaf", "muwaZZaf"], en: "employee / office worker", de: "Angestellter / Mitarbeiter",
    lit: "appointed worker", pos: "noun", gender: "m",
    exAr: "هُوَّ مُوَظَّف بْشَرِكِة كْبِيرِة.", exTr: "huwwe mwaZZaf bsharike kbeere.", exEn: "He's an employee at a big company.", rank: 414,
  }),
  L({
    id: "shami-l498", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "مُدِير", tr: ["mudeer", "modir", "mdeer"], en: "manager / boss / director", de: "Chef / Manager / Direktor",
    lit: "director", pos: "noun", gender: "m",
    exAr: "بِدِّي إِحْكِي مَع الْمُدِير.", exTr: "biddi i7ki ma3 il-mudeer.", exEn: "I'd like to speak with the manager.", rank: 415,
  }),
  L({
    id: "shami-l499", unitId: "shami-u15", skillId: "shami-u15-s2", kind: "word",
    ar: "امْتِحَان", tr: ["imti7aan", "emte7an", "imti7an"], en: "exam / test", de: "Prüfung / Klausur",
    lit: "exam", pos: "noun", gender: "m",
    exAr: "عِنْدِي امْتِحَان بُكْرَا الصُّبْح.", exTr: "3andi imti7aan bukra iS-Sub7.", exEn: "I have an exam tomorrow morning.", rank: 416,
  }),

  // shami-u15-s3: Airport, Travel & Hotel (6)
  L({
    id: "shami-l500", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "word",
    ar: "مَطَار", tr: ["maTaar", "matar", "maTar"], en: "airport", de: "Flughafen",
    lit: "place of flying", pos: "noun", root: "ط-ي-ر", gender: "m",
    exAr: "بِدِّي تَاكْسِي عَ الْمَطَار!", exTr: "biddi taksi 3al-maTaar!", exEn: "I need a taxi to the airport!", rank: 417,
  }),
  L({
    id: "shami-l501", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "phrase",
    ar: "جَوَاز سَفَر", tr: ["jawaaz safar", "jawaz safar", "gawaz safar"], en: "passport", de: "Reisepass",
    lit: "permit of travel", pos: "noun", gender: "m",
    exAr: "تْفَضَّل، هَاد جَوَاز سَفَرِي.", exTr: "tfaDDal, haad jawaaz safari.", exEn: "Here you go, this is my passport.", rank: 418,
  }),
  L({
    id: "shami-l502", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "word",
    ar: "تَذْكِرَة", tr: ["tazkara", "tazkire", "tadhkira"], en: "ticket", de: "Ticket / Fahrkarte",
    lit: "ticket", pos: "noun", gender: "f",
    regionNote: "In Beirut/Amman you'll also hear تِيكِت (tikit) for flights/concerts.",
    exAr: "مَعِي التَّذْكِرَة عَ التِّلِيفُون.", exTr: "ma3i it-tazkara 3at-tileefoon.", exEn: "I have the ticket on my phone.", rank: 419,
  }),
  L({
    id: "shami-l503", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "word",
    ar: "فُنْدُق", tr: ["fundu2", "fondoq", "funduq"], en: "hotel (also أُوتِيل)", de: "Hotel",
    lit: "hotel", pos: "noun", gender: "m",
    exAr: "الْفُنْدُق قَرِيب مِن الْمَطَار؟", exTr: "il-fundu2 2areeb min il-maTaar?", exEn: "Is the hotel close to the airport?", rank: 420,
  }),
  L({
    id: "shami-l504", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "word",
    ar: "حَجْز", tr: ["7ajz", "7ajez", "hajz"], en: "reservation / booking", de: "Reservierung / Buchung",
    lit: "booking", pos: "noun", root: "ح-ج-ز", gender: "m",
    exAr: "مَرْحَبَا، عِنْدِي حَجْز بِاسْم كُولِين.", exTr: "mar7aba, 3andi 7ajz b-ism Colin.", exEn: "Hi, I have a reservation under Colin.", rank: 421,
  }),
  L({
    id: "shami-l505", unitId: "shami-u15", skillId: "shami-u15-s3", kind: "word",
    ar: "شَنْتَايَة", tr: ["shantaaye", "shantaye", "shanta"], en: "bag / suitcase", de: "Tasche / Koffer",
    lit: "bag / suitcase", pos: "noun", gender: "f",
    regionNote: "Classic Levantine! Damascus/Amman also say شَنْتِة / شَنْطَة.",
    exAr: "ضَيَّعْت الشَّنْتَايَة بِالْمَطَار!", exTr: "Dayya3t ish-shantaaye bil-maTaar!", exEn: "I lost my suitcase at the airport!", rank: 422,
  }),

  // shami-u15-s4: Body Parts (6)
  L({
    id: "shami-l506", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "عَيْن", tr: ["3ayn", "3een", "ain"], en: "eye (feminine!)", de: "Auge (feminin!)",
    lit: "eye", pos: "noun", gender: "f", grammarTag: "fem-agreement",
    notes: "Paired body part = grammatically feminine! Say عَيْنِي بْتُوجَعْنِي.",
    exAr: "عَيْنِي حَمْرَا وَبْتُوجَعْنِي.", exTr: "3ayni 7amra w btooja3ni.", exEn: "My eye is red and hurts.", rank: 423,
  }),
  L({
    id: "shami-l507", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "إِيد", tr: ["eed", "id", "2eed"], en: "hand / arm (feminine!)", de: "Hand / Arm (feminin!)",
    lit: "hand", pos: "noun", gender: "f", grammarTag: "fem-agreement",
    notes: "Paired body part = feminine! Also in يَسْلَمُو إِيدِيك ('bless your hands').",
    exAr: "إِيدِي بْتُوجَعْنِي شْوَيّ.", exTr: "eedi btooja3ni shwayy.", exEn: "My hand hurts a bit.", rank: 424,
  }),
  L({
    id: "shami-l508", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "رِجْل", tr: ["rijl", "rijil", "ijr"], en: "leg / foot (feminine!)", de: "Bein / Fuß (feminin!)",
    lit: "leg / foot", pos: "noun", gender: "f", grammarTag: "fem-agreement",
    regionNote: "Amman/Palestine say رِجْل (rijl); Damascus/Beirut strongly favor إِجْر (ijr).",
    exAr: "رِجْلِي بْتُوجَعْنِي مِن الْمَشِي.", exTr: "rijli btooja3ni min il-mashi.", exEn: "My leg hurts from walking.", rank: 425,
  }),
  L({
    id: "shami-l509", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "ظَهْر", tr: ["Dahr", "zahr", "daher"], en: "back (body)", de: "Rücken",
    lit: "back", pos: "noun", gender: "m", grammarTag: "emphatic_mix",
    notes: "Pronounced Dahr (like ضَهْر) in urban Shami. Masculine: ظَهْرِي بْيُوجَعْنِي.",
    exAr: "ظَهْرِي بْيُوجَعْنِي بَعْد الشُّغِل.", exTr: "Dahri byooja3ni ba3d ish-shughil.", exEn: "My back hurts after work.", rank: 426,
  }),
  L({
    id: "shami-l510", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "تُمّ", tr: ["tumm", "temm", "tomm"], en: "mouth", de: "Mund",
    lit: "mouth", pos: "noun", gender: "m",
    regionNote: "Authentic Levantine! Replaces formal فَم completely (Beirut: تِمّ, Amman: ثُمّ/تُمّ).",
    exAr: "سَكِّر تُمَّك لَمَّا تَاكُل، هَا!", exTr: "sakkir tummak lamma taakol!", exEn: "Close your mouth when you chew!", rank: 427,
  }),
  L({
    id: "shami-l511", unitId: "shami-u15", skillId: "shami-u15-s4", kind: "word",
    ar: "سْنَان", tr: ["snaan", "snan", "asnaan"], en: "teeth", de: "Zähne",
    lit: "teeth", pos: "noun", gender: "pl",
    notes: "Singular: سِنّ (sinn = one tooth). Formal plural أَسْنَان is shortened to سْنَان in everyday speech.",
    exAr: "سْنَانِي بْتُوجَعْنِي، لَازِم دُكْتُور.", exTr: "snaani btooja3ni, laazim duktoor.", exEn: "My teeth hurt, I need a doctor.", rank: 428,
  }),

  // shami-u15-s5: Emergencies & Urgent Help (6)
  L({
    id: "shami-l512", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "سَاعْدُونِي", tr: ["saa3dooni", "sa3douni", "saa3idni"], en: "help me! (to a group; sg: saa3idni)", de: "helft mir!",
    lit: "help-me (pl)", pos: "verb", root: "س-ع-د",
    notes: "Singular commands: سَاعِدْنِي (to a man), سَاعْدِينِي (to a woman).",
    exAr: "سَاعْدُونِي لَوْ سَمَحْتُو!", exTr: "saa3dooni law sama7tu!", exEn: "Help me, please!", rank: 429,
  }),
  L({
    id: "shami-l513", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "شُرْطَة", tr: ["shurTa", "shorta", "shurta"], en: "police", de: "Polizei",
    lit: "police", pos: "noun", gender: "f",
    exAr: "رِنّ عَ الشُّرْطَة بْسُرْعَة!", exTr: "rinn 3ash-shurTa bsur3a!", exEn: "Call the police quickly!", rank: 430,
  }),
  L({
    id: "shami-l514", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "إِسْعَاف", tr: ["is3aaf", "es3af", "is3af"], en: "ambulance / emergency aid", de: "Krankenwagen / Rettungsdienst",
    lit: "rescue / aid", pos: "noun", gender: "m",
    exAr: "بِدْنَا إِسْعَاف فَوْراً!", exTr: "biddna is3aaf fawran!", exEn: "We need an ambulance right away!", rank: 431,
  }),
  L({
    id: "shami-l515", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "مُسْتَشْفَى", tr: ["mustashfa", "mostashfa", "mistashfa"], en: "hospital", de: "Krankenhaus",
    lit: "place of healing", pos: "noun", root: "ش-ف-ي", gender: "m",
    exAr: "وِين أَقْرَب مُسْتَشْفَى هُون؟", exTr: "ween a2rab mustashfa hoon?", exEn: "Where's the nearest hospital here?", rank: 432,
  }),
  L({
    id: "shami-l516", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "ضَيَّعْت", tr: ["Dayya3t", "dayya3t", "Dayyaat"], en: "I lost (something)", de: "ich habe verloren",
    lit: "I lost", pos: "verb", root: "ض-ي-ع", grammarTag: "emphatic_mix",
    exAr: "ضَيَّعْت جَوَاز سَفَرِي وَتِلِيفُونِي!", exTr: "Dayya3t jawaaz safari w tileefooni!", exEn: "I lost my passport and phone!", rank: 433,
  }),
  L({
    id: "shami-l517", unitId: "shami-u15", skillId: "shami-u15-s5", kind: "word",
    ar: "خَطَر", tr: ["khaTar", "5atar", "khatar"], en: "danger / dangerous", de: "Gefahr / gefährlich",
    lit: "danger", pos: "noun", gender: "m", grammarTag: "emphatic_mix",
    exAr: "لَأ، هُون خَطَر كْتِير!", exTr: "la2, hoon khaTar kteer!", exEn: "No, it's really dangerous here!", rank: 434,
  }),

  // =========================================================================
  // Verb Lemma Lexemes (completing 20/20 SHAMI_VERBS lexemeId links!)
  // =========================================================================
  L({
    id: "shami-l518", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "أَخَد", tr: ["akhad", "2akhad", "akhadh"], en: "to take / took (he)", de: "nehmen / nahm",
    lit: "he took / to take", pos: "verb", root: "أ-خ-ذ", grammarTag: "past-regular",
    notes: "Fusha ذ shifts cleanly to د in urban Shami. Present: بَاخُد (baakhod). Imperative: خُد (khod)!",
    exAr: "أَخَد قَهْوَة وَسَط وَطِلِع.", exTr: "akhad 2ahwe wasaT w Tili3.", exEn: "He took a medium coffee and left.", rank: 170,
  }),
  L({
    id: "shami-l519", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "قَرَا", tr: ["2ara", "qara", "ara"], en: "to read / read (he)", de: "lesen / las",
    lit: "he read / to read", pos: "verb", root: "ق-ر-أ", grammarTag: "past-defective",
    notes: "Final hamza drops in speech so it conjugates like حَكَى: قَرِيت (2areet = I read).",
    exAr: "قَرَا الرِّسَالِة بْسُرْعَة.", exTr: "2ara ir-risaale bsur3a.", exEn: "He read the message quickly.", rank: 256,
  }),
  L({
    id: "shami-l520", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "قَعَد", tr: ["2a3ad", "qa3ad", "a3ad"], en: "to sit / stay / hang out (he)", de: "sitzen / bleiben",
    lit: "he sat / to sit", pos: "verb", root: "ق-ع-د", grammarTag: "past-regular",
    notes: "Base verb behind the mega-common participle قَاعِد (2aa3id). Present: بَقْعُد (ba23od).",
    exAr: "قَعَد مَعْنَا بِالْكِافِيه سَاعَة.", exTr: "2a3ad ma3na bil-kafeeh saa3a.", exEn: "He sat with us at the café for an hour.", rank: 280,
  }),
];
