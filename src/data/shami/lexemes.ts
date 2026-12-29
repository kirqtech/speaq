import type { lexemes } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { SHAMI_EXTRA_LEXEMES } from "./extra-lexemes";
import { SHAMI_A2_BAND1_LEXEMES } from "./a2-band1";
import { SHAMI_A2_BAND2_LEXEMES } from "./a2-band2";

type LexemeInsert = typeof lexemes.$inferInsert;

interface LexSeed {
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

const L = (s: LexSeed): LexemeInsert => ({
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

const CORE_SHAMI_LEXEMES: LexemeInsert[] = [
  // =========================================================================
  // UNIT 1: First Contact & Survival (34 items)
  // =========================================================================
  // shami-u01-s1: Greetings & Openings (9)
  L({
    id: "shami-l001", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "word",
    ar: "مَرْحَبَا", tr: ["mar7aba", "marhaba", "mar7ba"], en: "hello / hi", de: "hallo", pos: "greeting",
    regionNote: "Universal across Damascus, Beirut, and Amman; casual & polite.",
    exAr: "مَرْحَبَا! كِيفَك؟", exTr: "mar7aba! keefak?", exEn: "Hi! How are you (m)?", rank: 1,
  }),
  L({
    id: "shami-l002", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "word",
    ar: "كِيفَك", tr: ["keefak", "kifak", "keefik"], en: "how are you? (m; f: keefik)", de: "wie geht's dir? (m)", lit: "how you (m)", pos: "greeting", gender: "m",
    grammarTag: "gendered-you",
    notes: "Never say Fusha كَيْفَ حَالُكَ. Swap -ak (m) for -ik (f): كِيفِك؟",
    exAr: "مَرْحَبَا، كِيفَك يَا حَبِيبِي؟", exTr: "mar7aba, keefak ya 7abeebi?", exEn: "Hi, how are you, my friend?", rank: 2,
  }),
  L({
    id: "shami-l003", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "كِيفِك الْيُوم", tr: ["keefik il-yoom", "kifik el-yom", "keefik ilyoom"], en: "how are you today? (to a woman)", de: "wie geht es dir heute? (f)", lit: "how you (f) today", pos: "greeting", gender: "f",
    grammarTag: "gendered-you",
    notes: "Feminine suffix -ik is always pronounced clearly — unlike German 'du', Arabic marks gender right on 'you'.",
    exAr: "صَبَاح الْخِير يَا لَيْلَى، كِيفِك الْيُوم؟", exTr: "Sabaa7 il-kheer ya Layla, keefik il-yoom?", exEn: "Good morning Layla, how are you today?", rank: 3,
  }),
  L({
    id: "shami-l004", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "شُو أَخْبَارَك", tr: ["shu akhbaarak", "chou akhbarak", "shoo akhbaarak"], en: "what's new with you? / how are things?", de: "was gibt's Neues bei dir?", lit: "what your news (m)", pos: "greeting", gender: "m",
    regionNote: "In Amman you'll also hear شُو عْلُومَك؟; feminine is شُو أَخْبَارِك؟",
    exAr: "مَرْحَبَا رَامِي، شُو أَخْبَارَك؟", exTr: "mar7aba Raami, shu akhbaarak?", exEn: "Hey Rami, what's new with you?", rank: 4,
  }),
  L({
    id: "shami-l005", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "صَبَاح الْخِير", tr: ["Sabaa7 il-kheer", "saba7 el-khair", "Sabaa7 elkheer"], en: "good morning", de: "guten Morgen", lit: "morning of goodness", pos: "greeting",
    notes: "خ scrapes gently like German ch in 'Bach'.",
    exAr: "صَبَاح الْخِير! — صَبَاح النُّور!", exTr: "Sabaa7 il-kheer! — Sabaa7 in-noor!", exEn: "Good morning! — Good morning (reply)!", rank: 5,
  }),
  L({
    id: "shami-l006", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "صَبَاح النُّور", tr: ["Sabaa7 in-noor", "saba7 en-nour", "Sabaa7 innoor"], en: "good morning (reply)", de: "guten Morgen (Antwort)", lit: "morning of light", pos: "greeting",
    grammarTag: "sun-assimilation",
    notes: "Sun-letter assimilation: pronounce in-noor, never il-noor.",
    exAr: "صَبَاح النُّور! كِيفَك؟", exTr: "Sabaa7 in-noor! keefak?", exEn: "Good morning! How are you?", rank: 6,
  }),
  L({
    id: "shami-l007", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "مَسَا الْخِير", tr: ["masa l-kheer", "masa el-khair", "masaa ilkheer"], en: "good evening", de: "guten Abend", lit: "evening of goodness", pos: "greeting",
    notes: "Standard echo reply is مَسَا النُّور (masa n-noor).",
    exAr: "مَسَا الْخِير! كِيفَك يَا لَيْلَى؟", exTr: "masa l-kheer! keefik ya Layla?", exEn: "Good evening! How are you, Layla?", rank: 7,
  }),
  L({
    id: "shami-l008", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "word",
    ar: "تَمَام", tr: ["tamaam", "tamam", "tmem"], en: "great / all good / okay", de: "alles gut / perfekt", pos: "adj",
    exAr: "أَنَا تَمَام، شُكْراً!", exTr: "ana tamaam, shukran!", exEn: "I'm all good, thanks!", rank: 8,
  }),
  L({
    id: "shami-l009", unitId: "shami-u01", skillId: "shami-u01-s1", kind: "phrase",
    ar: "الْحَمْدُ لِلَّه", tr: ["il-7amdu lillaah", "7amdulla", "el-hamdullah"], en: "thank God / doing well", de: "Gott sei Dank / mir geht's gut", lit: "praise to God", pos: "phrase",
    notes: "The #1 everyday reply to كِيفَك؟ — often shortened in speech to 7amdulla.",
    exAr: "كِيفَك؟ — الْحَمْدُ لِلَّه، تَمَام!", exTr: "keefak? — il-7amdu lillaah, tamaam!", exEn: "How are you? — Thank God, all good!", rank: 9,
  }),

  // shami-u01-s2: Pronouns & Introductions (8)
  L({
    id: "shami-l010", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "أَنَا", tr: ["ana", "2ana", "aana"], en: "I", de: "ich", pos: "pronoun", grammarTag: "no-copula",
    notes: "No 'am' needed in present statements: أَنَا تَمَام.",
    exAr: "أَنَا تَمَام، شُكْراً!", exTr: "ana tamaam, shukran!", exEn: "I'm good, thanks!", rank: 10,
  }),
  L({
    id: "shami-l011", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "إِنْتَ", tr: ["enta", "inta", "inte"], en: "you (masculine singular)", de: "du (männlich)", pos: "pronoun", gender: "m", grammarTag: "gendered-you",
    regionNote: "Beirut/Damascus often say inte with a light final e; Amman leans enta.",
    exAr: "أَنَا تَمَام، وَإِنْتَ؟", exTr: "ana tamaam, w enta?", exEn: "I'm good, and you (m)?", rank: 11,
  }),
  L({
    id: "shami-l012", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "إِنْتِي", tr: ["enti", "inti", "intee"], en: "you (feminine singular)", de: "du (weiblich)", pos: "pronoun", gender: "f", grammarTag: "gendered-you",
    exAr: "إِنْتِي تَمَام يَا لَيْلَى؟", exTr: "enti tamaam ya Layla?", exEn: "Are you (f) doing well, Layla?", rank: 12,
  }),
  L({
    id: "shami-l013", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "هُوَّ", tr: ["huwwe", "huwwa", "huwe"], en: "he / it (m)", de: "er", pos: "pronoun", gender: "m",
    exAr: "هُوَّ تَمَام، الْحَمْدُ لِلَّه.", exTr: "huwwe tamaam, il-7amdu lillaah.", exEn: "He's fine, thank God.", rank: 13,
  }),
  L({
    id: "shami-l014", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "هِيَّ", tr: ["hiyye", "hiyya", "hiye"], en: "she / it (f)", de: "sie (Singular)", pos: "pronoun", gender: "f",
    exAr: "هِيَّ تَمَام، شُكْراً.", exTr: "hiyye tamaam, shukran.", exEn: "She's doing well, thanks.", rank: 14,
  }),
  L({
    id: "shami-l015", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "إِحْنَا", tr: ["e7na", "i7na", "ne7na"], en: "we", de: "wir", pos: "pronoun", gender: "pl",
    regionNote: "Amman/Damascus say إِحْنَا; Beirut/Mount Lebanon strongly prefer نِحْنَا (ni7na). Never Fusha نَحْنُ.",
    exAr: "إِحْنَا تَمَام، وَإِنْتُو؟", exTr: "e7na tamaam, w entu?", exEn: "We're fine, and you all?", rank: 15,
  }),
  L({
    id: "shami-l016", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "إِنْتُو", tr: ["entu", "intu", "into"], en: "you all (plural)", de: "ihr", pos: "pronoun", gender: "pl",
    notes: "Never use Fusha أَنْتُمْ in speech.",
    exAr: "مَرْحَبَا! إِنْتُو تَمَام؟", exTr: "mar7aba! entu tamaam?", exEn: "Hi! Are you guys all good?", rank: 16,
  }),
  L({
    id: "shami-l017", unitId: "shami-u01", skillId: "shami-u01-s2", kind: "word",
    ar: "هُنَّ", tr: ["hunne", "hinne", "humme"], en: "they", de: "sie (Plural)", pos: "pronoun", gender: "pl",
    regionNote: "Beirut/Damascus say هِنِّنْ / هُنِّ; Amman/Palestine say هُمِّ / هُمَّ.",
    exAr: "هُنَّ فِي الْبَيْت.", exTr: "hunne fil-bayt.", exEn: "They're at home.", rank: 17,
  }),

  // shami-u01-s3: Polite Lifesavers & Partings (7; لَأ & شُكْراً moved to shami-u00-s5!)
  L({
    id: "shami-l018", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "word",
    ar: "إِي", tr: ["ee", "eh", "aah"], en: "yes / yeah", de: "ja", pos: "particle",
    regionNote: "إِي is quintessential Shami (also أَيْوَا / آه). Skip stiff Fusha نَعَمْ among friends.",
    exAr: "إِي، تَمَام!", exTr: "ee, tamaam!", exEn: "Yeah, all good!", rank: 18,
  }),
  L({
    id: "shami-l019", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "لَأ", tr: ["la2", "la'", "la"], en: "no", de: "nein", lit: "no", pos: "particle",
    notes: "Notice the sharp glottal stop at the end (written لا in unvoweled chats).",
    exAr: "لَأ، شُكْراً كْتِير.", exTr: "la2, shukran kteer.", exEn: "No, thanks a lot.", rank: 19,
  }),
  L({
    id: "shami-l020", unitId: "shami-u00", skillId: "shami-u00-s5", kind: "word",
    ar: "شُكْراً", tr: ["shukran", "choukran", "shokran"], en: "thank you", de: "danke", lit: "thanks", pos: "interj",
    exAr: "شُكْراً كْتِير يَا حَبِيبِي!", exTr: "shukran kteer ya 7abeebi!", exEn: "Thanks a lot, my friend!", rank: 20,
  }),
  L({
    id: "shami-l021", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "word",
    ar: "عَفْواً", tr: ["3afwan", "afwan", "3afwn"], en: "you're welcome / pardon me", de: "bitte sehr / entschuldigung", pos: "interj",
    notes: "Also common as a casual 'sorry/excuse me' when bumping into someone.",
    exAr: "شُكْراً! — عَفْواً!", exTr: "shukran! — 3afwan!", exEn: "Thanks! — You're welcome!", rank: 21,
  }),
  L({
    id: "shami-l022", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "phrase",
    ar: "لَوْ سَمَحْت", tr: ["law sama7t", "law samaht", "lo sama7t"], en: "excuse me / please (f: law sama7ti)", de: "entschuldigung / bitte", lit: "if you permit (m)", pos: "phrase", gender: "m",
    exAr: "لَوْ سَمَحْت، مُمْكِن تْعِيد؟", exTr: "law sama7t, mumkin t3eed?", exEn: "Excuse me, could you repeat?", rank: 22,
  }),
  L({
    id: "shami-l023", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "phrase",
    ar: "يَعْطِيك الْعَافْيِة", tr: ["ya3Teek il-3aafye", "ya3tik el-3afye", "yaateek il3afye"], en: "may God give you strength (universal greeting)", de: "gutes Schaffen / hallo (Respekt)", lit: "may (He) give you wellness", pos: "greeting",
    notes: "Say it to baristas, drivers, coworkers, or anyone working — pure Levantine magic.",
    exAr: "صَبَاح الْخِير! يَعْطِيك الْعَافْيِة!", exTr: "Sabaa7 il-kheer! ya3Teek il-3aafye!", exEn: "Good morning! Good work / hello!", rank: 23,
  }),
  L({
    id: "shami-l024", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "phrase",
    ar: "اللَّه يْعَافِيك", tr: ["alla y3aafeek", "allah y3afik", "alla y3afeeki"], en: "and to you too (reply to ya3Teek il-3aafye)", de: "danke gleichfalls (Antwort)", lit: "may God keep you well", pos: "greeting",
    notes: "Mandatory echo phrase! To a woman say اللَّه يْعَافِيكِي (y3aafeeki).",
    exAr: "يَعْطِيك الْعَافْيِة! — اللَّه يْعَافِيك!", exTr: "ya3Teek il-3aafye! — alla y3aafeek!", exEn: "Good work! — And strength to you too!", rank: 24,
  }),
  L({
    id: "shami-l025", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "word",
    ar: "يَسْلَمُو", tr: ["yislamu", "yeslamo", "yislamoo"], en: "thank you / bless your hands", de: "lieben Dank (alltäglich)", lit: "may they (your hands) be safe", pos: "interj",
    notes: "Literally 'may [your hands] be kept safe'. Warmer and more frequent than شُكْراً in Beirut and Damascus.",
    exAr: "يَسْلَمُو كْتِير يَا حَبِيبِي!", exTr: "yislamu kteer ya 7abeebi!", exEn: "Thanks so much, my friend!", rank: 25,
  }),
  L({
    id: "shami-l026", unitId: "shami-u01", skillId: "shami-u01-s3", kind: "phrase",
    ar: "مَعَ السَّلَامِة", tr: ["ma3 is-salaame", "ma3 es-salame", "ma3 issalame"], en: "goodbye (literally: with safety)", de: "auf Wiedersehen / mach's gut", lit: "with the-safety", pos: "greeting", grammarTag: "sun-assimilation",
    exAr: "شُكْراً كْتِير، مَعَ السَّلَامِة!", exTr: "shukran kteer, ma3 is-salaame!", exEn: "Thanks a lot, goodbye!", rank: 26,
  }),

  // shami-u01-s4: Survival Phrases & Repair (8)
  L({
    id: "shami-l027", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "phrase",
    ar: "شْوَيّ شْوَيّ", tr: ["shwayy shwayy", "shway shway", "chway chway"], en: "slowly / bit by bit", de: "langsam / Stück für Stück", lit: "little little", pos: "adv",
    exAr: "بَسّ شْوَيّ شْوَيّ، لَوْ سَمَحْت!", exTr: "bas shwayy shwayy, law sama7t!", exEn: "Just slowly, please!", rank: 27,
  }),
  L({
    id: "shami-l028", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "sentence",
    ar: "مَا فْهِمْت", tr: ["ma fhimt", "ma fhemt", "ma fhmt"], en: "I didn't understand", de: "ich habe es nicht verstanden", lit: "not I-understood", pos: "sentence", root: "ف-ه-م",
    exAr: "عَفْواً، مَا فْهِمْت. شْوَيّ شْوَيّ!", exTr: "3afwan, ma fhimt. shwayy shwayy!", exEn: "Sorry, I didn't understand. Slowly!", rank: 28,
  }),
  L({
    id: "shami-l029", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "sentence",
    ar: "مُمْكِن تْعِيد", tr: ["mumkin t3eed", "mumken t3id", "momkin t3eedi"], en: "could you repeat? (f: t3eedi)", de: "kannst du das wiederholen?", lit: "possible you-repeat (m)", pos: "sentence",
    exAr: "لَوْ سَمَحْت، مُمْكِن تْعِيد شْوَيّ شْوَيّ؟", exTr: "law sama7t, mumkin t3eed shwayy shwayy?", exEn: "Please, could you repeat slowly?", rank: 29,
  }),
  L({
    id: "shami-l030", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "chunk",
    ar: "شُو يَعْنِي", tr: ["shu ya3ni", "chou ya3ni", "shoo ya3ni"], en: "what does ... mean?", de: "was bedeutet ...?", lit: "what it-means", pos: "chunk",
    exAr: "شُو يَعْنِي «يَسْلَمُو»؟", exTr: "shu ya3ni 'yislamu'?", exEn: "What does 'yislamu' mean?", rank: 30,
  }),
  L({
    id: "shami-l031", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "chunk",
    ar: "كِيف بْقُول", tr: ["keef b2ool", "kif bqool", "keef b'ool"], en: "how do I say ...?", de: "wie sage ich ...?", lit: "how I-say", pos: "chunk",
    exAr: "كِيف بْقُول «hello» بِالْعَرَبِي؟", exTr: "keef b2ool 'hello' bil-3arabi?", exEn: "How do I say 'hello' in Arabic?", rank: 31,
  }),
  L({
    id: "shami-l032", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "phrase",
    ar: "بِالْعَرَبِي", tr: ["bil-3arabi", "bel-3arabi", "bil3arabi"], en: "in Arabic", de: "auf Arabisch", lit: "in-the-Arabic", pos: "adv",
    exAr: "شْوَيّ شْوَيّ بِالْعَرَبِي، لَوْ سَمَحْت.", exTr: "shwayy shwayy bil-3arabi, law sama7t.", exEn: "Slowly in Arabic, please.", rank: 32,
  }),
  L({
    id: "shami-l033", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "word",
    ar: "اسْمِي", tr: ["ismi", "esmi", "ismee"], en: "my name (is)", de: "mein Name (ist)", lit: "name-my", pos: "noun", root: "س-م-و",
    exAr: "أَنَا اسْمِي كُولِين، وَإِنْتَ؟", exTr: "ana ismi Colin, w enta?", exEn: "My name is Colin, and you?", rank: 33,
  }),
  L({
    id: "shami-l034", unitId: "shami-u01", skillId: "shami-u01-s4", kind: "word",
    ar: "تْشَرَّفْنَا", tr: ["tsharrafna", "tcharrafna", "tsharafna"], en: "nice to meet you (honored)", de: "freut mich sehr", lit: "we were honored", pos: "greeting",
    exAr: "أَنَا اسْمِي رَامِي، تْشَرَّفْنَا!", exTr: "ana ismi Raami, tsharrafna!", exEn: "My name is Rami, nice to meet you!", rank: 34,
  }),

  // =========================================================================
  // UNIT 2: Wants, Needs & Haves (34 items)
  // =========================================================================
  // shami-u02-s1: Wanting with بِدّ- (9)
  L({
    id: "shami-l035", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدِّي", tr: ["biddi", "beddi", "bdi"], en: "I want / I'd like", de: "ich möchte / ich will", lit: "in-my-wish", pos: "pseudo_verb", grammarTag: "pseudo-verb",
    notes: "Never use Fusha أُرِيدُ. Follow with a noun or a bare verb (no بـ): بِدِّي رُوح.",
    exAr: "أَيْوَا، بِدِّي إِشِي، لَوْ سَمَحْت.", exTr: "aywa, biddi ishi, law sama7t.", exEn: "Yes, I'd like something, please.", rank: 35,
  }),
  L({
    id: "shami-l036", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدَّك", tr: ["biddak", "biddik", "beddak"], en: "you want (m: biddak, f: biddik)", de: "du möchtest / willst", lit: "in-your-wish (m)", pos: "pseudo_verb", gender: "m", grammarTag: "pseudo-verb",
    exAr: "بِدَّك إِشِي؟ — لَأ، شُكْراً.", exTr: "biddak ishi? — la2, shukran.", exEn: "Do you want anything? — No, thanks.", rank: 36,
  }),
  L({
    id: "shami-l037", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "phrase",
    ar: "شُو بِدَّك", tr: ["shu biddak", "chou biddak", "shu biddik"], en: "what do you want?", de: "was möchtest du?", lit: "what in-your-wish (m)", pos: "sentence", grammarTag: "pseudo-verb",
    exAr: "مَرْحَبَا، شُو بِدَّك؟", exTr: "mar7aba, shu biddak?", exEn: "Hi, what would you like?", rank: 37,
  }),
  L({
    id: "shami-l038", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدّو", tr: ["biddo", "beddo", "biddoh"], en: "he wants / it needs", de: "er will / es braucht", lit: "in-his-wish", pos: "pseudo_verb", gender: "m", grammarTag: "pseudo-verb",
    notes: "Also idiomatically means 'needs / takes': بِدّو وَقْت ('it takes time').",
    exAr: "هُوَّ بِدّو إِشِي؟ — أَيْوَا.", exTr: "huwwe biddo ishi? — aywa.", exEn: "Does he want something? — Yes.", rank: 38,
  }),
  L({
    id: "shami-l039", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدَّها", tr: ["biddha", "beddha", "bidda"], en: "she wants", de: "sie will", lit: "in-her-wish", pos: "pseudo_verb", gender: "f", grammarTag: "pseudo-verb",
    regionNote: "In fast Beirut/Damascus speech, -ha often drops the h → bidda.",
    exAr: "هِيَّ بِدَّها إِشِي، لَوْ سَمَحْت.", exTr: "hiyye biddha ishi, law sama7t.", exEn: "She wants something, please.", rank: 39,
  }),
  L({
    id: "shami-l040", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدْنَا", tr: ["biddna", "bedna", "bidna"], en: "we want", de: "wir wollen", lit: "in-our-wish", pos: "pseudo_verb", gender: "pl", grammarTag: "pseudo-verb",
    exAr: "إِحْنَا بِدْنَا إِشِي بَسّ.", exTr: "e7na biddna ishi bas.", exEn: "We just want something.", rank: 40,
  }),
  L({
    id: "shami-l041", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدْكُن", tr: ["biddkon", "bedkon", "biddkum"], en: "you all want", de: "ihr wollt", lit: "in-your-wish (pl)", pos: "pseudo_verb", gender: "pl", grammarTag: "pseudo-verb",
    regionNote: "Amman/Palestine also say بِدْكُم (biddkum).",
    exAr: "إِنْتُو شُو بِدْكُن؟", exTr: "entu shu biddkon?", exEn: "What do you all want?", rank: 41,
  }),
  L({
    id: "shami-l042", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "word",
    ar: "بِدْهُن", tr: ["biddhon", "bedhon", "biddhom"], en: "they want", de: "sie (Plural) wollen", lit: "in-their-wish", pos: "pseudo_verb", gender: "pl", grammarTag: "pseudo-verb",
    exAr: "هُنَّ بِدْهُن إِشِي مِن الْبَيْت.", exTr: "hunne biddhon ishi min il-bayt.", exEn: "They want something from home.", rank: 42,
  }),
  L({
    id: "shami-l043", unitId: "shami-u02", skillId: "shami-u02-s1", kind: "phrase",
    ar: "مَا بِدِّي", tr: ["ma biddi", "ma beddi", "mabiddi"], en: "I don't want", de: "ich will nicht", lit: "not in-my-wish", pos: "phrase", grammarTag: "negation",
    notes: "Pseudo-verbs ALWAYS negate with مَا, never مِش.",
    exAr: "لَأ، مَا بِدِّي، شُكْراً كْتِير.", exTr: "la2, ma biddi, shukran kteer.", exEn: "No, I don't want it, thanks a lot.", rank: 43,
  }),

  // shami-u02-s2: Having: عِنْد- vs مَع- (8)
  L({
    id: "shami-l044", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "word",
    ar: "عِنْدِي", tr: ["3andi", "3indi", "andi"], en: "I have", de: "ich habe", lit: "at-me", pos: "pseudo_verb", grammarTag: "pseudo-verb",
    notes: "Also used for being 'at my place': عِنْدِي بِالْبَيْت.",
    exAr: "عِنْدِي إِشِي مَعِي فِي الْبَيْت.", exTr: "3andi ishi ma3i fil-bayt.", exEn: "I have something with me at home.", rank: 44,
  }),
  L({
    id: "shami-l045", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "word",
    ar: "عِنْدَك", tr: ["3andak", "3indak", "3andik"], en: "do you have / you have (m; f: 3andik)", de: "du hast", lit: "at-you (m)", pos: "pseudo_verb", gender: "m", grammarTag: "pseudo-verb",
    exAr: "عِنْدَك إِشِي؟ — أَيْوَا، عِنْدِي.", exTr: "3andak ishi? — aywa, 3andi.", exEn: "Do you have something? — Yeah, I do.", rank: 45,
  }),
  L({
    id: "shami-l046", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "word",
    ar: "عِنْدو", tr: ["3ando", "3indo", "andoh"], en: "he has", de: "er hat", lit: "at-him", pos: "pseudo_verb", gender: "m", grammarTag: "pseudo-verb",
    exAr: "هُوَّ عِنْدو سُؤَال.", exTr: "huwwe 3ando su2aal.", exEn: "He has a question.", rank: 46,
  }),
  L({
    id: "shami-l047", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "phrase",
    ar: "مَا عِنْدِي", tr: ["ma 3andi", "ma 3indi", "maandi"], en: "I don't have", de: "ich habe kein / nicht", lit: "not at-me", pos: "phrase", grammarTag: "negation",
    exAr: "آسِف، مَا عِنْدِي وَلَا إِشِي.", exTr: "aasif, ma 3andi wala ishi.", exEn: "Sorry, I don't have anything at all.", rank: 47,
  }),
  L({
    id: "shami-l048", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "word",
    ar: "مَعِي", tr: ["ma3i", "ma3ee", "maai"], en: "I have on me / with me", de: "ich habe bei mir", lit: "with-me", pos: "pseudo_verb", grammarTag: "pseudo-verb",
    notes: "Use مَع- for keys, money, phone, or things physically carried right now.",
    exAr: "أَيْوَا، هُوَّ مَعِي فِي الْبَيْت.", exTr: "aywa, huwwe ma3i fil-bayt.", exEn: "Yes, it's with me at home.", rank: 48,
  }),
  L({
    id: "shami-l049", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "word",
    ar: "مَعَك", tr: ["ma3ak", "ma3ik", "maak"], en: "with you / you have on you (f: ma3ik)", de: "bei dir / mit dir", lit: "with-you (m)", pos: "pseudo_verb", gender: "m", grammarTag: "pseudo-verb",
    exAr: "إِشِي مَعَك؟ — أَيْوَا، مَعِي.", exTr: "ishi ma3ak? — aywa, ma3i.", exEn: "Do you have it on you? — Yes, I do.", rank: 49,
  }),
  L({
    id: "shami-l050", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "phrase",
    ar: "مَا مَعِي", tr: ["ma ma3i", "mama3i", "ma mai"], en: "I don't have (it) on me", de: "ich habe es nicht dabei", lit: "not with-me", pos: "phrase", grammarTag: "negation",
    exAr: "آسِف، مَا مَعِي وَلَا إِشِي.", exTr: "aasif, ma ma3i wala ishi.", exEn: "Sorry, I don't have anything on me.", rank: 50,
  }),
  L({
    id: "shami-l051", unitId: "shami-u02", skillId: "shami-u02-s2", kind: "sentence",
    ar: "عِنْدِي سُؤَال", tr: ["3andi su2aal", "3indi su2al", "3andi soal"], en: "I have a question", de: "ich habe eine Frage", lit: "at-me a-question", pos: "sentence",
    exAr: "لَوْ سَمَحْت، عِنْدِي سُؤَال.", exTr: "law sama7t, 3andi su2aal.", exEn: "Excuse me, I have a question.", rank: 51,
  }),

  // shami-u02-s3: There Is, Must & Can (9)
  L({
    id: "shami-l052", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "فِيه", tr: ["fee", "fih", "feeh"], en: "there is / there are", de: "es gibt", lit: "in-it", pos: "pseudo_verb", grammarTag: "pseudo-verb",
    notes: "Replaces Fusha يُوجَدُ / هُنَاكَ (and Algerian كَايِن).",
    exAr: "فِيه إِشِي فِي الْبَيْت؟", exTr: "fee ishi fil-bayt?", exEn: "Is there anything in the house?", rank: 52,
  }),
  L({
    id: "shami-l053", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "phrase",
    ar: "مَا فِيه", tr: ["ma fee", "mafi", "ma feeh"], en: "there isn't / none", de: "es gibt kein / nicht", lit: "not in-it", pos: "phrase", grammarTag: "negation",
    exAr: "لَأ، مَا فِيه مُشْكِلِة!", exTr: "la2, ma fee mushkile!", exEn: "No, there's no problem!", rank: 53,
  }),
  L({
    id: "shami-l054", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "فِينِي", tr: ["feeni", "fini", "feenee"], en: "I can / I'm able to", de: "ich kann", lit: "in-me", pos: "pseudo_verb", grammarTag: "pseudo-verb",
    notes: "Follow with a bare verb without بـ: فِينِي إِجِي. Also very common: فِينَك (you can).",
    exAr: "لَوْ سَمَحْت، فِينِي أَكِيد؟", exTr: "law sama7t, feeni akeed?", exEn: "Excuse me, can I definitely?", rank: 54,
  }),
  L({
    id: "shami-l055", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "phrase",
    ar: "مَا فِينِي", tr: ["ma feeni", "mafini", "ma feenee"], en: "I can't", de: "ich kann nicht", lit: "not in-me", pos: "phrase", grammarTag: "negation",
    exAr: "آسِف كْتِير، مَا فِينِي.", exTr: "aasif kteer, ma feeni.", exEn: "Really sorry, I can't.", rank: 55,
  }),
  L({
    id: "shami-l056", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "لَازِم", tr: ["laazim", "lazem", "lazim"], en: "must / have to / should", de: "muss / sollte", pos: "particle",
    notes: "Invariant for all persons! Just change the verb after it: لَازِم رُوح / لَازِم نْشُوف.",
    exAr: "لَازِم، هَاد ضَرُورِي كْتِير.", exTr: "laazim, haad Daroori kteer.", exEn: "We have to, that's really necessary.", rank: 56,
  }),
  L({
    id: "shami-l057", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "phrase",
    ar: "مِش لَازِم", tr: ["mish laazim", "mesh lazem", "mo lazem"], en: "no need / don't have to", de: "nicht nötig / muss nicht", lit: "not necessary", pos: "phrase", grammarTag: "negation",
    exAr: "لَأ، مِش لَازِم! عَادِي.", exTr: "la2, mish laazim! 3aadi.", exEn: "No, no need! It's fine.", rank: 57,
  }),
  L({
    id: "shami-l058", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "مُمْكِن", tr: ["mumkin", "mumken", "momkin"], en: "possible / maybe / may I?", de: "vielleicht / möglich / darf ich?", pos: "particle",
    exAr: "مُمْكِن تْعِيد، لَوْ سَمَحْت؟", exTr: "mumkin t3eed, law sama7t?", exEn: "Could you repeat, please?", rank: 58,
  }),
  L({
    id: "shami-l059", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "ضَرُورِي", tr: ["Daroori", "Daruuri", "darouri"], en: "necessary / urgent", de: "nötig / dringend", pos: "adj",
    exAr: "أَيْوَا، ضَرُورِي كْتِير!", exTr: "aywa, Daroori kteer!", exEn: "Yes, it's really urgent!", rank: 59,
  }),
  L({
    id: "shami-l060", unitId: "shami-u02", skillId: "shami-u02-s3", kind: "word",
    ar: "عَادِي", tr: ["3aadi", "aadi", "3adee"], en: "normal / no big deal / fine", de: "normal / egal / passt schon", pos: "adj",
    exAr: "آسِف كْتِير! — لَأ، عَادِي!", exTr: "aasif kteer! — la2, 3aadi!", exEn: "Really sorry! — No, it's totally fine!", rank: 60,
  }),

  // shami-u02-s4: Negating & Deciding (8)
  L({
    id: "shami-l061", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "مِش", tr: ["mish", "mesh", "msh"], en: "not (for nouns/adjs/participles)", de: "nicht (vor Nomen/Adjektiven)", pos: "particle", grammarTag: "negation",
    regionNote: "Neutral urban Shami; replaces Fusha لَيْسَ and Algerian مَاشِي.",
    exAr: "لَأ، أَنَا مِش فِي الْبَيْت.", exTr: "la2, ana mish fil-bayt.", exEn: "No, I'm not at home.", rank: 61,
  }),
  L({
    id: "shami-l062", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "مُو", tr: ["mu", "moo", "mou"], en: "not (Damascus/Aleppo variant of مِش)", de: "nicht (Damaskus-Variante)", pos: "particle", grammarTag: "negation",
    regionNote: "Super frequent in Damascus, Homs, and Aleppo alongside مِش.",
    exAr: "لَأ، مُو هِيك!", exTr: "la2, mu heek!", exEn: "No, not like that!", rank: 62,
  }),
  L({
    id: "shami-l063", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "phrase",
    ar: "وَلَا إِشِي", tr: ["wala ishi", "wala shi", "wala eshi"], en: "nothing at all", de: "gar nichts", lit: "and-not a-thing", pos: "phrase",
    regionNote: "Lebanon/Damascus often shorten إِشِي to شِي (wala shi).",
    exAr: "شُو فِي؟ — وَلَا إِشِي!", exTr: "shu fee? — wala ishi!", exEn: "What's up? — Nothing at all!", rank: 63,
  }),
  L({
    id: "shami-l064", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "إِشِي", tr: ["ishi", "eshi", "shi"], en: "something / anything / thing", de: "etwas / Ding", pos: "noun",
    exAr: "بِدَّك إِشِي؟ — لَأ، شُكْراً.", exTr: "biddak ishi? — la2, shukran.", exEn: "Do you want anything? — No, thanks.", rank: 64,
  }),
  L({
    id: "shami-l065", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "أَكِيد", tr: ["akeed", "akid", "2akeed"], en: "sure / definitely / of course", de: "sicher / auf jeden Fall", pos: "adv",
    exAr: "أَكِيد، مَا فِيه مُشْكِلِة!", exTr: "akeed, ma fee mushkile!", exEn: "Of course, no problem!", rank: 65,
  }),
  L({
    id: "shami-l066", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "طَبْعاً", tr: ["Tab3an", "tab3an", "Taban"], en: "of course / naturally", de: "natürlich / klar", pos: "adv",
    exAr: "أَيْوَا، طَبْعاً!", exTr: "aywa, Tab3an!", exEn: "Yes, of course!", rank: 66,
  }),
  L({
    id: "shami-l067", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "word",
    ar: "مُشْكِلِة", tr: ["mushkile", "moshkele", "mushkila"], en: "problem / issue", de: "Problem", pos: "noun", gender: "f",
    exAr: "لَأ، هَاد مُشْكِلِة بَسّ.", exTr: "la2, haad mushkile bas.", exEn: "No, that's just a problem.", rank: 67,
  }),
  L({
    id: "shami-l068", unitId: "shami-u02", skillId: "shami-u02-s4", kind: "phrase",
    ar: "مَا فِيه مُشْكِلِة", tr: ["ma fee mushkile", "mafi moshkele", "ma fee mushkila"], en: "no problem", de: "kein Problem", lit: "not in-it a-problem", pos: "phrase",
    exAr: "آسِف كْتِير! — مَا فِيه مُشْكِلِة!", exTr: "aasif kteer! — ma fee mushkile!", exEn: "I'm really sorry! — No problem!", rank: 68,
  }),

  // =========================================================================
  // UNIT 3: Present Tense ب- & عَم Progressive (34 items)
  // =========================================================================
  // shami-u03-s1: Everyday ب- Action Verbs (9)
  L({
    id: "shami-l069", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بْرُوح", tr: ["broo7", "brou7", "bru7"], en: "I go (root: ر-و-ح)", de: "ich gehe / fahre", pos: "verb", root: "ر-و-ح", grammarTag: "b-present",
    exAr: "بْرُوح عَ الشُّغِل بِالْبَاص.", exTr: "broo7 3ash-shughil bil-baaS.", exEn: "I go to work by bus.", rank: 69,
  }),
  L({
    id: "shami-l070", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بِيجِي", tr: ["beeji", "biji", "bije"], en: "I come / he comes (context)", de: "ich komme / er kommt", pos: "verb", root: "أ-ج-ي", grammarTag: "b-present",
    notes: "For 'I come' vs 'he comes', context (or adding أَنَا / هُوَّ) disambiguates: أَنَا بِيجِي / هُوَّ بْيِيجِي.",
    exAr: "أَنَا بِيجِي عَ الْكِافِيه كِلّ يُوم.", exTr: "ana beeji 3al-kafeeh kill yoom.", exEn: "I come to the café every day.", rank: 70,
  }),
  L({
    id: "shami-l071", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بِعْمِل", tr: ["bi3mil", "ba3mil", "b3mel"], en: "I do / I make", de: "ich mache", pos: "verb", root: "ع-م-ل", grammarTag: "b-present",
    exAr: "بِعْمِل قَهْوَة بِالْبَيْت الصُّبْح.", exTr: "bi3mil 2ahwe bil-bayt iS-Sub7.", exEn: "I make coffee at home in the morning.", rank: 71,
  }),
  L({
    id: "shami-l072", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بْحِبّ", tr: ["b7ibb", "b7ebb", "bhubb"], en: "I love / I like", de: "ich mag / ich liebe", pos: "verb", root: "ح-ب-ب", grammarTag: "b-present",
    exAr: "بْحِبّ الشَّاي بْنَعْنَع كْتِير.", exTr: "b7ibb ish-shaay bna3na3 kteer.", exEn: "I really like mint tea.", rank: 72,
  }),
  L({
    id: "shami-l073", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بَعْرِف", tr: ["ba3rif", "ba3ref", "barif"], en: "I know", de: "ich weiß / ich kenne", pos: "verb", root: "ع-ر-ف", grammarTag: "b-present",
    exAr: "مَا بَعْرِف وِين الْمَحَلّ.", exTr: "ma ba3rif ween il-ma7all.", exEn: "I don't know where the shop is.", rank: 73,
  }),
  L({
    id: "shami-l074", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بَفْهَم", tr: ["bafham", "bafhm", "bafhem"], en: "I understand", de: "ich verstehe", pos: "verb", root: "ف-ه-م", grammarTag: "b-present",
    exAr: "بَفْهَم شَامِي أَكْتَر مِن مِصْرِي.", exTr: "bafham shaami aktar min maSri.", exEn: "I understand Shami more than Egyptian.", rank: 74,
  }),
  L({
    id: "shami-l075", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بْشُوف", tr: ["bshoof", "bshouf", "bchuf"], en: "I see / I'll see", de: "ich sehe", pos: "verb", root: "ش-و-ف", grammarTag: "b-present",
    exAr: "بْشُوفَك الْيُوم الْمَسَا!", exTr: "bshoofak il-yoom il-masa!", exEn: "I'll see you this evening!", rank: 75,
  }),
  L({
    id: "shami-l076", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بَقُول", tr: ["ba2ool", "baqoul", "ba'ool"], en: "I say / I think", de: "ich sage / meine", pos: "verb", root: "ق-و-ل", grammarTag: "b-present",
    exAr: "أَنَا بَقُول نِقْعُد هُون.", exTr: "ana ba2ool ni23od hoon.", exEn: "I say we sit here.", rank: 76,
  }),
  L({
    id: "shami-l077", unitId: "shami-u03", skillId: "shami-u03-s1", kind: "word",
    ar: "بَحْكِي", tr: ["ba7ki", "bahki", "ba7kee"], en: "I speak / talk / call", de: "ich spreche / rede", pos: "verb", root: "ح-ك-ي", grammarTag: "b-present",
    exAr: "بَحْكِي أَلْمَانِي وَإِنْجِلِيزِي وَشْوَيّ عَرَبِي.", exTr: "ba7ki almaani w injleezi w shwayy 3arabi.", exEn: "I speak German, English, and a little Arabic.", rank: 77,
  }),

  // shami-u03-s2: Right Now with عَم (8)
  L({
    id: "shami-l078", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "word",
    ar: "عَم", tr: ["3am", "am", "3m"], en: "progressive marker (am/is/are -ing)", de: "gerade am (+ Verb)", pos: "particle", grammarTag: "3am-progressive",
    notes: "Like Rhineland German 'ich bin am Arbeiten'. Place before bare verbs (Beirut/Damascus often keep بـ on 'I').",
    exAr: "لِسَّا عَم أَدْرُس عَرَبِي.", exTr: "lissa 3am adrus 3arabi.", exEn: "I'm still studying Arabic right now.", rank: 78,
  }),
  L({
    id: "shami-l079", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "شُو عَم تِعْمِل", tr: ["shu 3am ti3mil", "chou 3am ta3mel", "shu 3am ti3mel"], en: "what are you doing? (right now)", de: "was machst du gerade?", lit: "what [prog] you-do", pos: "sentence", grammarTag: "3am-progressive",
    exAr: "أَلُو، شُو عَم تِعْمِل هَلَّق؟", exTr: "alu, shu 3am ti3mil halla2?", exEn: "Hey, what are you doing right now?", rank: 79,
  }),
  L({
    id: "shami-l080", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بَشْرَب", tr: ["3am bashrab", "3am bishrab", "3am ashrab"], en: "I'm drinking (right now)", de: "ich trinke gerade", lit: "[prog] I-drink", pos: "phrase", root: "ش-ر-ب", grammarTag: "3am-progressive",
    regionNote: "Amman/Palestine often drop the بـ: عَم أَشْرَب.",
    exAr: "عَم بَشْرَب شَاي عَ الْبَلْكُون.", exTr: "3am bashrab shaay 3al-balkoon.", exEn: "I'm drinking tea on the balcony.", rank: 80,
  }),
  L({
    id: "shami-l081", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بَاكُل", tr: ["3am baakol", "3am bakul", "3am aakol"], en: "I'm eating (right now)", de: "ich esse gerade", lit: "[prog] I-eat", pos: "phrase", root: "أ-ك-ل", grammarTag: "3am-progressive",
    exAr: "ثَانْيِة، عَم بَاكُل الْفَطُور.", exTr: "saanye, 3am baakol il-faToor.", exEn: "One sec, I'm eating breakfast.", rank: 81,
  }),
  L({
    id: "shami-l082", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بِشْتِغِل", tr: ["3am bishtighil", "3am bashteghil", "3am ashtighil"], en: "I'm working (right now)", de: "ich arbeite gerade", lit: "[prog] I-work", pos: "phrase", root: "ش-غ-ل", grammarTag: "3am-progressive",
    exAr: "عَم بِشْتِغِل عَ مَشْرُوع جْدِيد.", exTr: "3am bishtighil 3a mashroo3 jdeed.", exEn: "I'm working on a new project.", rank: 82,
  }),
  L({
    id: "shami-l083", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بِحْكِي", tr: ["3am bi7ki", "3am ba7ki", "3am a7ki"], en: "I'm talking / speaking (right now)", de: "ich rede gerade", lit: "[prog] I-speak", pos: "phrase", root: "ح-ك-ي", grammarTag: "3am-progressive",
    exAr: "اسْتَنَّى، عَم بِحْكِي عَ التِّلِيفُون.", exTr: "istanna, 3am bi7ki 3at-tileefoon.", exEn: "Wait, I'm talking on the phone.", rank: 83,
  }),
  L({
    id: "shami-l084", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بِدْرُس", tr: ["3am bidrus", "3am badrus", "3am adrus"], en: "I'm studying (right now)", de: "ich lerne gerade", lit: "[prog] I-study", pos: "phrase", root: "د-ر-س", grammarTag: "3am-progressive",
    exAr: "عَم بِدْرُس بِالْمَكْتَبِة الْيُوم.", exTr: "3am bidrus bil-maktabe il-yoom.", exEn: "I'm studying at the library today.", rank: 84,
  }),
  L({
    id: "shami-l085", unitId: "shami-u03", skillId: "shami-u03-s2", kind: "phrase",
    ar: "عَم بِسْتَنَّى", tr: ["3am bistanna", "3am bastanna", "3am astanna"], en: "I'm waiting (right now)", de: "ich warte gerade", lit: "[prog] I-wait", pos: "phrase", grammarTag: "3am-progressive",
    exAr: "عَم بِسْتَنَّى الْبَاص عَ الشَّارِع.", exTr: "3am bistanna il-baaS 3ash-shaari3.", exEn: "I'm waiting for the bus on the street.", rank: 85,
  }),

  // shami-u03-s3: Daily Time Anchor Words (9)
  L({
    id: "shami-l086", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "هَلَّق", tr: ["halla2", "halla'", "halaq", "halla"], en: "now / right now", de: "jetzt / gerade", pos: "adv",
    regionNote: "Beirut & Damascus say هَلَّق (halla2); Amman & Palestine say هَلَّا (halla). Never Fusha الْآنَ.",
    exAr: "فِينَا نِحْكِي هَلَّق؟", exTr: "feena ni7ki halla2?", exEn: "Can we talk right now?", rank: 86,
  }),
  L({
    id: "shami-l087", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "الْيُوم", tr: ["il-yoom", "el-yom", "ilyoom"], en: "today", de: "heute", pos: "adv",
    exAr: "الْيُوم الْجَوّ حِلُو كْتِير.", exTr: "il-yoom il-jaww 7ilu kteer.", exEn: "Today the weather is really nice.", rank: 87,
  }),
  L({
    id: "shami-l088", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "بُكْرَا", tr: ["bukra", "bokra", "boukra"], en: "tomorrow", de: "morgen", pos: "adv",
    notes: "Replaces Fusha غَداً completely.",
    exAr: "بُكْرَا الصُّبْح رَح رُوح عَ الْمَكْتَب.", exTr: "bukra iS-Sub7 ra7 roo7 3al-maktab.", exEn: "Tomorrow morning I'll go to the office.", rank: 88,
  }),
  L({
    id: "shami-l089", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "مْبَارِح", tr: ["mbaari7", "mbar7", "imbaari7"], en: "yesterday", de: "gestern", pos: "adv",
    regionNote: "Amman/Palestine often add an initial vowel: إِمْبَارِح (imbaari7). Never Fusha أَمْسِ.",
    exAr: "مْبَارِح كِنْت مَشْغُول كْتِير.", exTr: "mbaari7 kint mashghool kteer.", exEn: "Yesterday I was really busy.", rank: 89,
  }),
  L({
    id: "shami-l090", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "الصُّبْح", tr: ["iS-Sub7", "es-sob7", "isSub7"], en: "in the morning / morning", de: "morgens / der Morgen", pos: "noun",
    exAr: "الصُّبْح بِشْرَب قَهْوَة بْلَا سُكَّر.", exTr: "iS-Sub7 bashrab 2ahwe bla sukkar.", exEn: "In the morning I drink coffee without sugar.", rank: 90,
  }),
  L({
    id: "shami-l091", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "الْمَسَا", tr: ["il-masa", "el-masa", "ilmasaa"], en: "in the evening / evening", de: "abends / der Abend", pos: "noun",
    exAr: "الْمَسَا مْنِقْعُد بِالْكِافِيه.", exTr: "il-masa mni23od bil-kafeeh.", exEn: "In the evening we sit at the café.", rank: 91,
  }),
  L({
    id: "shami-l092", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "اللِّيل", tr: ["il-layl", "el-leil", "illeel"], en: "night / at night", de: "die Nacht / nachts", pos: "noun",
    exAr: "بْنَام مْتَأَخِّر بِاللِّيل.", exTr: "bnaam mt2akhkhir bil-layl.", exEn: "I sleep late at night.", rank: 92,
  }),
  L({
    id: "shami-l093", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "دَايْماً", tr: ["daayman", "dayman", "da2iman"], en: "always", de: "immer", pos: "adv",
    exAr: "دَايْماً بِيجِي عَ الْوَقْت.", exTr: "daayman beeji 3al-wa2t.", exEn: "I always arrive on time.", rank: 93,
  }),
  L({
    id: "shami-l094", unitId: "shami-u03", skillId: "shami-u03-s3", kind: "word",
    ar: "أَحْيَاناً", tr: ["a7yaanan", "a7yanan", "a7yaan"], en: "sometimes", de: "manchmal", pos: "adv",
    exAr: "أَحْيَاناً بِطْبُخ، وَأَحْيَاناً بَاكُل بَرَّا.", exTr: "a7yaanan baTbukh, w a7yaanan baakol barra.", exEn: "Sometimes I cook, and sometimes I eat out.", rank: 94,
  }),

  // shami-u03-s4: Frequency & Habit Talk (8)
  L({
    id: "shami-l095", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "phrase",
    ar: "كِلّ يُوم", tr: ["kill yoom", "kull yom", "kel yoom"], en: "every day", de: "jeden Tag", pos: "adv",
    exAr: "بِدْرُس شَامِي كِلّ يُوم شْوَيّ.", exTr: "badrus shaami kill yoom shwayy.", exEn: "I study a little Shami every day.", rank: 95,
  }),
  L({
    id: "shami-l096", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "عَادَةً", tr: ["3aadatan", "3adatan", "aadatan"], en: "usually / normally", de: "normalerweise", pos: "adv",
    exAr: "عَادَةً بَفِيق بَكِّير الصُّبْح.", exTr: "3aadatan bafee2 bakkeer iS-Sub7.", exEn: "I usually wake up early in the morning.", rank: 96,
  }),
  L({
    id: "shami-l097", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "phrase",
    ar: "مَا عُمْرِي", tr: ["ma 3umri", "ma 3omri", "ma3umri"], en: "I have never (in my life)", de: "ich habe noch nie", pos: "phrase",
    exAr: "مَا عُمْرِي رِحْت عَ دِمَشْق.", exTr: "ma 3umri ri7t 3a dimash2.", exEn: "I've never been to Damascus.", rank: 97,
  }),
  L({
    id: "shami-l098", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "بْسُرْعَة", tr: ["bsur3a", "bsor3a", "bisur3a"], en: "quickly / fast", de: "schnell", pos: "adv",
    exAr: "لَا تِحْكِي بْسُرْعَة لَوْ سَمَحْت!", exTr: "la ti7ki bsur3a law sama7t!", exEn: "Don't speak quickly, please!", rank: 98,
  }),
  L({
    id: "shami-l099", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "أَبَداً", tr: ["abadan", "abdn", "2abadan"], en: "never / not at all", de: "niemals / überhaupt nicht", pos: "adv",
    exAr: "مَا بْشْرَب سُكَّر أَبَداً.", exTr: "ma bashrab sukkar abadan.", exEn: "I never take sugar at all.", rank: 99,
  }),
  L({
    id: "shami-l100", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "بَكِّير", tr: ["bakkeer", "bakkir", "bakeer"], en: "early", de: "früh", pos: "adv",
    regionNote: "Compare Algerian بَكْرِي — close cousins!",
    exAr: "لِسَّا بَكِّير، اقْعُد شْوَيّ!", exTr: "lissa bakkeer, i23od shwayy!", exEn: "It's still early, sit a bit!", rank: 100,
  }),
  L({
    id: "shami-l101", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "مْتَأَخِّر", tr: ["mt2akhkhir", "mit2akhkhar", "mta25er"], en: "late", de: "spät", pos: "adj",
    exAr: "صَار مْتَأَخِّر، لَازِم رُوح.", exTr: "Saar mt2akhkhir, laazim roo7.", exEn: "It got late, I have to go.", rank: 101,
  }),
  L({
    id: "shami-l102", unitId: "shami-u03", skillId: "shami-u03-s4", kind: "word",
    ar: "لِسَّا", tr: ["lissa", "lessa", "lissaa"], en: "still / not yet", de: "noch / noch nicht", pos: "adv",
    notes: "With a negative verb it means 'not yet': لِسَّا مَا وَصَلْت.",
    exAr: "لِسَّا مَا أَكَلْت الْيُوم.", exTr: "lissa ma akalt il-yoom.", exEn: "I haven't eaten yet today.", rank: 102,
  }),

  // =========================================================================
  // UNIT 4: Questions & Getting Around (34 items)
  // =========================================================================
  // shami-u04-s1: The Core Question Words (9)
  L({
    id: "shami-l103", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "شُو", tr: ["shu", "shoo", "chou"], en: "what?", de: "was?", pos: "question",
    notes: "Replaces Fusha مَاذَا everywhere in the Levant.",
    exAr: "شُو رَأْيَك نِرُوح هَلَّق؟", exTr: "shu ra2yak nroo7 halla2?", exEn: "What do you think — shall we go now?", rank: 103,
  }),
  L({
    id: "shami-l104", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "وِين", tr: ["ween", "wein", "win"], en: "where?", de: "wo? / wohin?", pos: "question",
    notes: "Never Fusha أَيْنَ.",
    exAr: "وِين الْحَمَّام لَوْ سَمَحْت؟", exTr: "ween il-7ammaam law sama7t?", exEn: "Where is the restroom, please?", rank: 104,
  }),
  L({
    id: "shami-l105", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "كِيف", tr: ["keef", "kif", "keif"], en: "how?", de: "wie?", pos: "question",
    exAr: "كِيف بُوصَل عَ السُّوق؟", exTr: "keef booSal 3as-soo2?", exEn: "How do I get to the market?", rank: 105,
  }),
  L({
    id: "shami-l106", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "لِيش", tr: ["leesh", "lesh", "leich"], en: "why?", de: "warum?", pos: "question",
    notes: "Never Fusha لِمَاذَا.",
    exAr: "لِيش مَا إِجِيت مْبَارِح؟", exTr: "leesh ma ijeet mbaari7?", exEn: "Why didn't you come yesterday?", rank: 106,
  }),
  L({
    id: "shami-l107", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "مِين", tr: ["meen", "min", "mien"], en: "who?", de: "wer?", pos: "question",
    exAr: "مِين هَاد الشَّبّ؟", exTr: "meen haad ish-shabb?", exEn: "Who is that guy?", rank: 107,
  }),
  L({
    id: "shami-l108", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "إِيمْتَى", tr: ["eemta", "aimta", "imta"], en: "when?", de: "wann?", pos: "question",
    regionNote: "Spoken urban core إِيمْتَى; Amman/Palestine also say وَيْمْتَى / مَتَى in fast chat.",
    exAr: "إِيمْتَى رَح نْشُوفَك؟", exTr: "eemta ra7 nshoofak?", exEn: "When will we see you?", rank: 108,
  }),
  L({
    id: "shami-l109", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "أَدِّيش", tr: ["2addeesh", "addeesh", "qaddeesh"], en: "how much? / how many?", de: "wie viel?", pos: "question",
    regionNote: "Pronounced 2addeesh in Damascus/Beirut/Amman; often written قديش in texts.",
    exAr: "أَدِّيش حَقّ هَاد؟", exTr: "2addeesh 7a22 haad?", exEn: "How much is this?", rank: 109,
  }),
  L({
    id: "shami-l110", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "أَيّ", tr: ["ayy", "ay", "2ay"], en: "which?", de: "welche(r/s)?", pos: "question",
    exAr: "أَيّ طَاوْلِة بِدَّك؟", exTr: "ayy Taawle biddak?", exEn: "Which table do you want?", rank: 110,
  }),
  L({
    id: "shami-l111", unitId: "shami-u04", skillId: "shami-u04-s1", kind: "word",
    ar: "لَشُو", tr: ["lashu", "lashoo", "lachou"], en: "what for? / why bother?", de: "wozu?", pos: "question",
    exAr: "لَشُو مْسْتَعْجِل هِيك؟", exTr: "lashu msta3jil heek?", exEn: "What are you in such a hurry for?", rank: 111,
  }),

  // shami-u04-s2: Pointing: This, That & Where (8)
  L({
    id: "shami-l112", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هَاد", tr: ["haad", "haada", "had"], en: "this (m)", de: "dieser / das hier (m)", pos: "pronoun", gender: "m", grammarTag: "demonstrative",
    regionNote: "Beirut/Damascus say هَاد / هَيْدَا; Amman says هَادَا. Never Fusha هَذَا.",
    exAr: "هَاد الْمَطْعَم كْتِير زَاكِي.", exTr: "haad il-maT3am kteer zaaki.", exEn: "This restaurant is really tasty.", rank: 112,
  }),
  L({
    id: "shami-l113", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هَادِي", tr: ["haadi", "hayy", "haydi"], en: "this (f; Beirut/Damascus: hayy)", de: "diese (f)", pos: "pronoun", gender: "f", grammarTag: "demonstrative",
    regionNote: "Amman & Palestine say هَادِي (haadi); Beirut & Damascus shorten to هَيْ / هَيْدِي (hayy / haydi). Never Fusha هَذِهِ.",
    exAr: "هَادِي السَّيَّارَة جْدِيدِة؟", exTr: "haadi is-sayyaara jdeede?", exEn: "Is this car new?", rank: 113,
  }),
  L({
    id: "shami-l114", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هَدُول", tr: ["hadool", "hadoul", "hadol"], en: "these", de: "diese (Plural)", pos: "pronoun", gender: "pl", grammarTag: "demonstrative",
    exAr: "هَدُول صْحَابِي مِن الْجَامْعَة.", exTr: "hadool S7aabi min il-jaam3a.", exEn: "These are my friends from university.", rank: 114,
  }),
  L({
    id: "shami-l115", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هَدَاك", tr: ["hadaak", "hadak", "hidaak"], en: "that (m)", de: "jener / der dort (m)", pos: "pronoun", gender: "m", grammarTag: "demonstrative",
    exAr: "شَايِف هَدَاك الْمَبْنَى الْكْبِير؟", exTr: "shaayif hadaak il-mabna il-kbeer?", exEn: "See that big building over there?", rank: 115,
  }),
  L({
    id: "shami-l116", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هَدِيك", tr: ["hadeek", "hadik", "hadek"], en: "that (f)", de: "jene / die dort (f)", pos: "pronoun", gender: "f", grammarTag: "demonstrative",
    exAr: "هَدِيك الطَّرِيق أَقْرَب.", exTr: "hadeek iT-Tareeq a2rab.", exEn: "That road is closer.", rank: 116,
  }),
  L({
    id: "shami-l117", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هُون", tr: ["hoon", "houn", "hon"], en: "here", de: "hier", pos: "adv",
    notes: "Never Fusha هُنَا.",
    exAr: "اقْعُد هُون جَنْبِي!", exTr: "i23od hoon janbi!", exEn: "Sit here next to me!", rank: 117,
  }),
  L({
    id: "shami-l118", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "هُنِيك", tr: ["huneek", "honeek", "hnik"], en: "over there", de: "dort", pos: "adv",
    regionNote: "Never Fusha هُنَاكَ; Amman also says هُنَاك in casual hybrid speech.",
    exAr: "الْبَاص بْيُوَقِّف هُنِيك.", exTr: "il-baaS bywa22if huneek.", exEn: "The bus stops over there.", rank: 118,
  }),
  L({
    id: "shami-l119", unitId: "shami-u04", skillId: "shami-u04-s2", kind: "word",
    ar: "قَرِيب", tr: ["2areeb", "qareeb", "arib"], en: "near / close (opp: بَعِيد far)", de: "nah / in der Nähe", pos: "adj",
    exAr: "بَيْتِي قَرِيب مِن الْمَتْرُو، مِش بَعِيد.", exTr: "bayti 2areeb min il-metro, mish ba3eed.", exEn: "My place is close to the metro, not far.", rank: 119,
  }),

  // shami-u04-s3: Directions & Street Words (9)
  L({
    id: "shami-l120", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "دُغْرِي", tr: ["dughri", "doghri", "dou5ri"], en: "straight ahead", de: "geradeaus", pos: "adv",
    notes: "Classic Turkish loanword used in every Levantine taxi.",
    exAr: "خَلِّيك دُغْرِي لَبَعْد الْإِشَارَة.", exTr: "khalleek dughri laba3d il-ishaara.", exEn: "Keep straight until after the light.", rank: 120,
  }),
  L({
    id: "shami-l121", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "يَمِين", tr: ["yameen", "yamin", "ymeen"], en: "right (direction)", de: "rechts", pos: "adv",
    exAr: "لِفّ يَمِين عِنْد الصَّيْدَلِيِّة.", exTr: "liff yameen 3and iS-Saydaliyye.", exEn: "Turn right at the pharmacy.", rank: 121,
  }),
  L({
    id: "shami-l122", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "شْمَال", tr: ["shmaal", "shmal", "chmaal"], en: "left (direction; also north)", de: "links (auch Norden)", pos: "adv",
    exAr: "الْمَطْعَم عَ إِيدَك الشْمَال.", exTr: "il-maT3am 3a eedak ish-shmaal.", exEn: "The restaurant is on your left.", rank: 122,
  }),
  L({
    id: "shami-l123", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "جَنْب", tr: ["janb", "jamb", "ganb"], en: "next to / beside", de: "neben", pos: "prep",
    exAr: "الْكِافِيه جَنْب الْبَنْك.", exTr: "il-kafeeh janb il-bank.", exEn: "The café is next to the bank.", rank: 123,
  }),
  L({
    id: "shami-l124", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "قُدَّام", tr: ["2uddaam", "oddam", "quddaam"], en: "in front of / ahead", de: "vor / geradeaus vor", pos: "prep",
    exAr: "أَنَا وَاقِف قُدَّام الْبَاب.", exTr: "ana waa2if 2uddaam il-baab.", exEn: "I'm standing in front of the door.", rank: 124,
  }),
  L({
    id: "shami-l125", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "وَرَا", tr: ["wara", "waraa", "wra"], en: "behind", de: "hinter", pos: "prep",
    exAr: "الْمَحَلّ وَرَا هَاد الْمَبْنَى.", exTr: "il-ma7all wara haad il-mabna.", exEn: "The shop is behind this building.", rank: 125,
  }),
  L({
    id: "shami-l126", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "شَارِع", tr: ["shaari3", "share3", "chaari3"], en: "street", de: "Straße", pos: "noun", gender: "m",
    exAr: "هَاد الشَّارِع كْتِير زَحْمَة.", exTr: "haad ish-shaari3 kteer za7me.", exEn: "This street is really jammed with traffic.", rank: 126,
  }),
  L({
    id: "shami-l127", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "مَفْرَق", tr: ["mafra2", "mafra'", "mafraq"], en: "intersection / turn-off", de: "Kreuzung / Abzweigung", pos: "noun", gender: "m",
    exAr: "نَزِّلْنِي عَ الْمَفْرَق الْجَاي.", exTr: "nazzilni 3al-mafra2 il-jaay.", exEn: "Drop me off at the next junction.", rank: 127,
  }),
  L({
    id: "shami-l128", unitId: "shami-u04", skillId: "shami-u04-s3", kind: "word",
    ar: "إِشَارَة", tr: ["ishaara", "eshara", "ishara"], en: "traffic light / signal", de: "Ampel / Signal", pos: "noun", gender: "f",
    exAr: "بَعْد الْإِشَارَة بِتْشُوف الْمَدْرَسِة.", exTr: "ba3d il-ishaara bitshoof il-madrase.", exEn: "After the traffic light you'll see the school.", rank: 128,
  }),

  // shami-u04-s4: Taxi, Service & Checkpoint (8)
  L({
    id: "shami-l129", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "word",
    ar: "سِرْفِيس", tr: ["servees", "service", "sirvees"], en: "shared taxi along a fixed route", de: "Sammeltaxi", pos: "noun", gender: "m",
    notes: "Essential Levantine city transport — cheaper than a private taxi.",
    exAr: "رَح آخُد سِرْفِيس عَ الْبَلَد.", exTr: "ra7 aakhod servees 3al-balad.", exEn: "I'll take a shared taxi downtown.", rank: 129,
  }),
  L({
    id: "shami-l130", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "word",
    ar: "تَاكْسِي", tr: ["taksi", "taxi", "taaksi"], en: "private taxi", de: "Taxi", pos: "noun", gender: "m",
    exAr: "فِيه تَاكْسِي قَرِيب مِن هُون؟", exTr: "fee taksi 2areeb min hoon?", exEn: "Is there a taxi near here?", rank: 130,
  }),
  L({
    id: "shami-l131", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "word",
    ar: "بَاص", tr: ["baaS", "bas", "baas"], en: "bus", de: "Bus", pos: "noun", gender: "m",
    exAr: "الْبَاص اتْأَخَّر كْتِير الْيُوم.", exTr: "il-baaS it2akhkhar kteer il-yoom.", exEn: "The bus was really late today.", rank: 131,
  }),
  L({
    id: "shami-l132", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "phrase",
    ar: "وَقِّف هُون", tr: ["wa22if hoon", "waqqif hoon", "wa'if hon"], en: "stop here", de: "halt hier an", lit: "stop here", pos: "sentence",
    exAr: "وَقِّف هُون جَنْب الْبَاب لَوْ سَمَحْت.", exTr: "wa22if hoon janb il-baab law sama7t.", exEn: "Stop here next to the door, please.", rank: 132,
  }),
  L({
    id: "shami-l133", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "phrase",
    ar: "نَزِّلْنِي هُون", tr: ["nazzilni hoon", "nazelne hon", "nazzelni houn"], en: "drop me off here", de: "lass mich hier aussteigen", lit: "let-down-me here", pos: "sentence",
    exAr: "مَعْلِش، نَزِّلْنِي هُون عَ الشَّارِع.", exTr: "ma3lish, nazzilni hoon 3ash-shaari3.", exEn: "Please, drop me off here on the street.", rank: 133,
  }),
  L({
    id: "shami-l134", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "sentence",
    ar: "وِين رَايِح", tr: ["ween raayi7", "wein raye7", "win raayi7"], en: "where are you headed?", de: "wohin fährst du?", lit: "where going (m)", pos: "sentence",
    exAr: "تْفَضَّل، وِين رَايِح؟", exTr: "tfaDDal, ween raayi7?", exEn: "Hop in, where are you going?", rank: 134,
  }),
  L({
    id: "shami-l135", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "sentence",
    ar: "أَدِّيش الْأُجْرَة", tr: ["2addeesh il-2ujra", "addeesh el-ojra", "qaddeesh il-ujra"], en: "how much is the fare?", de: "wie viel kostet die Fahrt?", lit: "how-much the-fare", pos: "sentence",
    exAr: "قَبْل مَا نِطْلَع، أَدِّيش الْأُجْرَة؟", exTr: "2abl ma niTla3, 2addeesh il-2ujra?", exEn: "Before we set off, how much is the fare?", rank: 135,
  }),
  L({
    id: "shami-l136", unitId: "shami-u04", skillId: "shami-u04-s4", kind: "phrase",
    ar: "خَلِّي الْبَاقِي", tr: ["khalli l-baa2i", "5alli el-baqi", "khalli lba2i"], en: "keep the change", de: "stimmt so / behalt den Rest", lit: "leave the-rest", pos: "sentence",
    exAr: "يَسْلَمُو، خَلِّي الْبَاقِي!", exTr: "yislamu, khalli l-baa2i!", exEn: "Thanks, keep the change!", rank: 136,
  }),

  // =========================================================================
  // UNIT 5: Food, Café & Hosting (34 items)
  // =========================================================================
  // shami-u05-s1: Drinks & Café Culture (9)
  L({
    id: "shami-l137", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "قَهْوَة", tr: ["2ahwe", "qahwe", "ahwa"], en: "coffee", de: "Kaffee", pos: "noun", gender: "f",
    exAr: "بِدِّي فِنْجَان قَهْوَة عَرَبِي.", exTr: "biddi finjaan 2ahwe 3arabi.", exEn: "I'd like a cup of Arabic coffee.", rank: 137,
  }),
  L({
    id: "shami-l138", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "شَاي", tr: ["shaay", "shai", "chay"], en: "tea", de: "Tee", pos: "noun", gender: "m",
    exAr: "بَشْرَب شَاي بْنَعْنَع بَعْد الْأَكِل.", exTr: "bashrab shaay bna3na3 ba3d il-akil.", exEn: "I drink mint tea after eating.", rank: 138,
  }),
  L({
    id: "shami-l139", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "مَيّ", tr: ["mayy", "may", "mayye"], en: "water (feminine!)", de: "Wasser (feminin!)", pos: "noun", gender: "f", grammarTag: "fem-agreement",
    notes: "Grammatically feminine! Always say مَيّ بَارْدِة, never بَارِد.",
    exAr: "مُمْكِن مَيّ بَارْدِة؟", exTr: "mumkin mayy baarde?", exEn: "Could I get cold water?", rank: 139,
  }),
  L({
    id: "shami-l140", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "عَصِير", tr: ["3aSeer", "3asir", "aseer"], en: "juice", de: "Saft", pos: "noun", gender: "m",
    exAr: "هَاد عَصِير بُرْتُقَان طَازَة.", exTr: "haad 3aSeer burtu2aan Taaza.", exEn: "This is fresh orange juice.", rank: 140,
  }),
  L({
    id: "shami-l141", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "سُكَّر", tr: ["sukkar", "sokkar", "soukkar"], en: "sugar", de: "Zucker", pos: "noun", gender: "m",
    exAr: "بْلَا سُكَّر، لَوْ سَمَحْت.", exTr: "bla sukkar, law sama7t.", exEn: "Without sugar, please.", rank: 141,
  }),
  L({
    id: "shami-l142", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "بْلَا", tr: ["bla", "bala", "bila"], en: "without", de: "ohne", pos: "prep",
    notes: "Snappier than بِدُون in cafés and quick requests.",
    exAr: "شَاوَرْمَا بْلَا مَخَلَّل.", exTr: "shaawarma bla mkhallal.", exEn: "Shawarma without pickles.", rank: 142,
  }),
  L({
    id: "shami-l143", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "وَسَط", tr: ["wasaT", "wasat", "wast"], en: "medium (coffee sweetness)", de: "mittel (mittelsüß)", pos: "adj",
    exAr: "أَنَا بِشْرَب الْقَهْوَة وَسَط.", exTr: "ana bashrab il-2ahwe wasaT.", exEn: "I take my coffee medium-sweet.", rank: 143,
  }),
  L({
    id: "shami-l144", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "مُرَّة", tr: ["murra", "morra", "sada"], en: "unsweetened / bitter (coffee, f)", de: "ungesüßt / bitter (Kaffee)", pos: "adj", gender: "f",
    regionNote: "For black coffee with zero sugar, people also say سَادَة (saada).",
    exAr: "عْطِينِي قَهْوَة مُرَّة الصُّبْح.", exTr: "3Teeni 2ahwe murra iS-Sub7.", exEn: "Give me bitter/unsweetened coffee in the morning.", rank: 144,
  }),
  L({
    id: "shami-l145", unitId: "shami-u05", skillId: "shami-u05-s1", kind: "word",
    ar: "حِلْوِة", tr: ["7ilwe", "7elwe", "hilwa"], en: "sweet / pretty / nice (f)", de: "süß / schön (f)", pos: "adj", gender: "f", grammarTag: "fem-agreement",
    exAr: "الْقَهْوَة حِلْوِة كْتِير، يَسْلَمُو.", exTr: "il-2ahwe 7ilwe kteer, yislamu.", exEn: "The coffee is really sweet, thanks.", rank: 145,
  }),

  // shami-u05-s2: Levantine Table & Hunger (9)
  L({
    id: "shami-l146", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "أَكِل", tr: ["akil", "akel", "2akil"], en: "food / meal", de: "Essen", pos: "noun", root: "أ-ك-ل", gender: "m",
    exAr: "الْأَكِل بِهَاد الْمَطْعَم مُمْتَاز.", exTr: "il-akil bhaad il-maT3am mumtaaz.", exEn: "The food at this restaurant is excellent.", rank: 146,
  }),
  L({
    id: "shami-l147", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "خُبِز", tr: ["khubiz", "5obez", "khubz"], en: "bread", de: "Brot", pos: "noun", gender: "m",
    exAr: "فِيه خُبِز سُخْن؟", exTr: "fee khubiz sukhn?", exEn: "Is there warm bread?", rank: 147,
  }),
  L({
    id: "shami-l148", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "جِبْنِة", tr: ["jibne", "jebne", "jibna"], en: "cheese", de: "Käse", pos: "noun", gender: "f",
    exAr: "بْحِبّ مَنْقُوشِة جِبْنِة الصُّبْح.", exTr: "b7ibb man2ooshet jibne iS-Sub7.", exEn: "I love a cheese flatbread in the morning.", rank: 148,
  }),
  L({
    id: "shami-l149", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "زَيْتُون", tr: ["zaytoon", "zeitoun", "zaytun"], en: "olives", de: "Oliven", pos: "noun", gender: "m",
    exAr: "جِيبْلَنَا زَيْتُون وَجِبْنِة!", exTr: "jeeblna zaytoon w jibne!", exEn: "Bring us olives and cheese!", rank: 149,
  }),
  L({
    id: "shami-l150", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "حُمُّص", tr: ["7ummuS", "hommos", "7ommos"], en: "hummus", de: "Hummus", pos: "noun", gender: "m",
    exAr: "بِدْنَا صَحِن حُمُّص كْبِير.", exTr: "biddna Sa7in 7ummuS kbeer.", exEn: "We want a big plate of hummus.", rank: 150,
  }),
  L({
    id: "shami-l151", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "فَلَافِل", tr: ["falaafil", "falafel", "flafel"], en: "falafel", de: "Falafel", pos: "noun", gender: "m",
    exAr: "أَزْكَى فَلَافِل بْهَاد الشَّارِع.", exTr: "azka falaafil bhaad ish-shaari3.", exEn: "The tastiest falafel is on this street.", rank: 151,
  }),
  L({
    id: "shami-l152", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "شَاوَرْمَا", tr: ["shaawarma", "shawarma", "chawarma"], en: "shawarma", de: "Schawarma", pos: "noun", gender: "f",
    exAr: "سَنْدْوِيشِة شَاوَرْمَا بْلَا بَصَل.", exTr: "sandweeshet shaawarma bla baSal.", exEn: "A shawarma sandwich without onions.", rank: 152,
  }),
  L({
    id: "shami-l153", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "جُوعَان", tr: ["joo3aan", "jou3an", "ju3aan"], en: "hungry (f: joo3aane)", de: "hungrig", pos: "adj", gender: "m",
    exAr: "أَنَا جُوعَان كْتِير، يَلَّا نَاكُل!", exTr: "ana joo3aan kteer, yalla naakol!", exEn: "I'm really hungry, let's eat!", rank: 153,
  }),
  L({
    id: "shami-l154", unitId: "shami-u05", skillId: "shami-u05-s2", kind: "word",
    ar: "عَطْشَان", tr: ["3aTshaan", "3atshan", "atshaan"], en: "thirsty (f: 3aTshaane)", de: "durstig", pos: "adj", gender: "m",
    exAr: "مِش عَطْشَان هَلَّق، شُكْراً.", exTr: "mish 3aTshaan halla2, shukran.", exEn: "I'm not thirsty right now, thanks.", rank: 154,
  }),

  // shami-u05-s3: Taste, Heat & Agreement (8)
  L({
    id: "shami-l155", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "زَاكِي", tr: ["zaaki", "zaki", "zaaky"], en: "delicious / tasty", de: "lecker / köstlich", pos: "adj", gender: "m",
    regionNote: "Standard in Amman, Palestine, and Damascus; Beirut prefers طَيِّب.",
    exAr: "الْحُمُّص كْتِير زَاكِي الْيُوم!", exTr: "il-7ummuS kteer zaaki il-yoom!", exEn: "The hummus is really delicious today!", rank: 155,
  }),
  L({
    id: "shami-l156", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "طَيِّب", tr: ["Tayyib", "tayyeb", "Tayeb"], en: "delicious / kind / alright!", de: "lecker / gut / also gut", pos: "adj", gender: "m",
    notes: "Doubles as 'okay/alright then' in conversation (طَيِّب، يَلَّا).",
    exAr: "الشَّاوَرْمَا طَيِّبِة كْتِير هُون.", exTr: "ish-shaawarma Tayybe kteer hoon.", exEn: "The shawarma is really tasty here.", rank: 156,
  }),
  L({
    id: "shami-l157", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "حَارّ", tr: ["7aarr", "7arr", "harr"], en: "spicy / hot (chili)", de: "scharf", pos: "adj", gender: "m",
    exAr: "مَا بِدِّي حَارّ كْتِير، شْوَيّ بَسّ.", exTr: "ma biddi 7aarr kteer, shwayy bas.", exEn: "I don't want it very spicy, just a little.", rank: 157,
  }),
  L({
    id: "shami-l158", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "بَارِد", tr: ["baarid", "bared", "baared"], en: "cold (f: baarde)", de: "kalt", pos: "adj", gender: "m",
    exAr: "جِيبْلِي عَصِير بَارِد!", exTr: "jeebli 3aSeer baarid!", exEn: "Bring me cold juice!", rank: 158,
  }),
  L({
    id: "shami-l159", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "سُخْن", tr: ["sukhn", "sokhn", "su5n"], en: "hot (temperature; f: sukhne)", de: "heiß / warm (Essen)", pos: "adj", gender: "m",
    exAr: "دِير بَالَك، الشَّاي سُخْن كْتِير!", exTr: "deer baalak, ish-shaay sukhn kteer!", exEn: "Careful, the tea is really hot!", rank: 159,
  }),
  L({
    id: "shami-l160", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "مَالِح", tr: ["maali7", "male7", "malih"], en: "salty (f: maal7a)", de: "salzig", pos: "adj", gender: "m",
    exAr: "هَيْ الْجِبْنِة مَالْحَة شْوَيّ.", exTr: "hayy il-jibne maal7a shwayy.", exEn: "This cheese is a bit salty.", rank: 160,
  }),
  L({
    id: "shami-l161", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "شَبْعَان", tr: ["shab3aan", "shab3an", "chab3an"], en: "full (from eating; f: shab3aane)", de: "satt", pos: "adj", gender: "m",
    exAr: "يَسْلَمُو، أَنَا شَبْعَان عَ الْآخِر!", exTr: "yislamu, ana shab3aan 3al-aakhir!", exEn: "Thanks, I'm completely full!", rank: 161,
  }),
  L({
    id: "shami-l162", unitId: "shami-u05", skillId: "shami-u05-s3", kind: "word",
    ar: "بِشَهِّي", tr: ["bishahhi", "bshahi", "byshahhi"], en: "mouth-watering / appetizing", de: "macht Appetit / köstlich", pos: "adj",
    exAr: "رِيحِة الْخُبِز بِتْشَهِّي!", exTr: "ree7et il-khubiz bitshahhi!", exEn: "The smell of the bread is mouth-watering!", rank: 162,
  }),

  // shami-u05-s4: Ordering & Hospitality Echoes (8)
  L({
    id: "shami-l163", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "الْحِسَاب", tr: ["il-7saab", "el-7sab", "il7isaab"], en: "the bill / check", de: "die Rechnung", pos: "noun", gender: "m",
    exAr: "لَوْ سَمَحْت، الْحِسَاب!", exTr: "law sama7t, il-7saab!", exEn: "Excuse me, the bill please!", rank: 163,
  }),
  L({
    id: "shami-l164", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "قَائِمِة", tr: ["2aa2ime", "qa2ime", "menu"], en: "menu (often also المنيو)", de: "Speisekarte", pos: "noun", gender: "f",
    exAr: "فِيه قَائِمِة بِالْإِنْجِلِيزِي؟", exTr: "fee 2aa2ime bil-injleezi?", exEn: "Is there a menu in English?", rank: 164,
  }),
  L({
    id: "shami-l165", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "phrase",
    ar: "لَا تْكَلِّف حَالَك", tr: ["la tkallif 7aalak", "la tkallef 7alak", "la tkallifi 7aalik"], en: "don't go to any trouble", de: "mach dir keine Umstände", lit: "don't burden yourself", pos: "phrase",
    exAr: "يَسْلَمُو، بَسّ لَا تْكَلِّف حَالَك!", exTr: "yislamu, bas la tkallif 7aalak!", exEn: "Thanks, really don't go out of your way!", rank: 165,
  }),
  L({
    id: "shami-l166", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "صَحَّتِين", tr: ["sa77teen", "sa7tein", "sahteen"], en: "bon appétit / enjoy!", de: "guten Appetit!", lit: "two healths", pos: "greeting",
    exAr: "تْفَضَّل، صَحَّتِين وَهَنَا!", exTr: "tfaDDal, sa77teen w hana!", exEn: "Here you go, enjoy!", rank: 166,
  }),
  L({
    id: "shami-l167", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "phrase",
    ar: "عَلَى قَلْبَك", tr: ["3ala 2albak", "3ala qalbak", "3ala 2albik"], en: "to your heart (reply to صَحَّتِين)", de: "danke (Antwort auf صَحَّتِين)", lit: "upon your heart (m)", pos: "greeting",
    notes: "To a woman say عَلَى قَلْبِك (3ala 2albik).",
    exAr: "صَحَّتِين! — عَلَى قَلْبَك يَا رَبّ!", exTr: "sa77teen! — 3ala 2albak ya rabb!", exEn: "Enjoy! — Thank you (to your heart)!", rank: 167,
  }),
  L({
    id: "shami-l168", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "تْفَضَّل", tr: ["tfaDDal", "tfaddal", "tfadal"], en: "here you go / go ahead / please sit (m)", de: "bitte sehr / nimm Platz (m)", pos: "interj", gender: "m",
    exAr: "تْفَضَّل، الْقَهْوَة جَاهْزِة.", exTr: "tfaDDal, il-2ahwe jaahze.", exEn: "Here you go, the coffee is ready.", rank: 168,
  }),
  L({
    id: "shami-l169", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "word",
    ar: "تْفَضَّلِي", tr: ["tfaDDali", "tfaddali", "tfadali"], en: "here you go / please go ahead (f)", de: "bitte sehr / nimm Platz (f)", pos: "interj", gender: "f",
    exAr: "تْفَضَّلِي، هَاد الْمَكَان فَاضِي.", exTr: "tfaDDali, haad il-makaan faaDi.", exEn: "Go ahead, this seat is free.", rank: 169,
  }),
  L({
    id: "shami-l170", unitId: "shami-u05", skillId: "shami-u05-s4", kind: "phrase",
    ar: "أَهْلَا وَسَهْلَا", tr: ["ahla w sahla", "ahlan w sahlan", "ahla wsahla"], en: "welcome!", de: "herzlich willkommen!", lit: "family and ease", pos: "greeting",
    exAr: "أَهْلَا وَسَهْلَا، نَوَّرْت الْبَيْت!", exTr: "ahla w sahla, nawwart il-bayt!", exEn: "Welcome, you've lit up the house!", rank: 170,
  }),

  // =========================================================================
  // UNIT 6: People, Family & Possession (34 items)
  // =========================================================================
  // shami-u06-s1: Family & Social Circle (9)
  L({
    id: "shami-l171", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "أَهِل", tr: ["ahil", "ahl", "2ahil"], en: "family / parents", de: "Familie / Eltern", pos: "noun", gender: "pl",
    exAr: "بُكْرَا رَح زُور أَهْلِي.", exTr: "bukra ra7 zoor ahli.", exEn: "Tomorrow I'm going to visit my family.", rank: 171,
  }),
  L({
    id: "shami-l172", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "أُمّ", tr: ["umm", "omm", "imm"], en: "mother / mom", de: "Mutter", pos: "noun", gender: "f",
    exAr: "أُمِّي بِتْطْبُخ أَزْكَى أَكِل.", exTr: "ummi bitTbukh azka akil.", exEn: "My mom cooks the tastiest food.", rank: 172,
  }),
  L({
    id: "shami-l173", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "أَب", tr: ["ab", "abb", "2ab"], en: "father / dad", de: "Vater", pos: "noun", gender: "m",
    exAr: "أَبِي بِشْتِغِل مُهَنْدِس.", exTr: "abi bishtighil muhandis.", exEn: "My dad works as an engineer.", rank: 173,
  }),
  L({
    id: "shami-l174", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "أَخ", tr: ["akh", "a5", "khayy"], en: "brother", de: "Bruder", pos: "noun", gender: "m",
    regionNote: "In Beirut/Damascus 'my brother' is often خَيِّي (khayyi) or أَخِي (akhi).",
    exAr: "أَخِي الْكْبِير عَايِش بْبَرْلِين.", exTr: "akhi il-kbeer 3aayish bbarleen.", exEn: "My older brother lives in Berlin.", rank: 174,
  }),
  L({
    id: "shami-l175", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "أُخْت", tr: ["ukht", "okht", "o5t"], en: "sister", de: "Schwester", pos: "noun", gender: "f",
    exAr: "عِنْدِي أُخْت وَحْدِة زْغِيرِة.", exTr: "3andi ukht wa7de zgheere.", exEn: "I have one younger sister.", rank: 175,
  }),
  L({
    id: "shami-l176", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "صَاحِب", tr: ["Saa7ib", "sa7eb", "Saa7bi"], en: "friend / guy friend (also owner)", de: "Freund / Kumpel", pos: "noun", root: "ص-ح-ب", gender: "m",
    exAr: "هَاد صَاحْبِي مِن أَيَّام الْمَدْرَسِة.", exTr: "haad Saa7bi min ayyaam il-madrase.", exEn: "This is my friend from school days.", rank: 176,
  }),
  L({
    id: "shami-l177", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "صَاحْبِة", tr: ["Saa7be", "sa7be", "Saa7ibti"], en: "female friend / girlfriend", de: "Freundin", pos: "noun", root: "ص-ح-ب", gender: "f",
    notes: "With possessive suffix ة wakes up as -t-: صَاحِبْتِي.",
    exAr: "صَاحِبْتِي جَايِي مَعْنَا الْمَسَا.", exTr: "Saa7ibti jaaye ma3na il-masa.", exEn: "My female friend is coming with us tonight.", rank: 177,
  }),
  L({
    id: "shami-l178", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "زَوْج", tr: ["zawj", "zoj", "jooz"], en: "husband (f: زَوْجِة wife)", de: "Ehemann", pos: "noun", gender: "m",
    regionNote: "In fast speech across Syria/Jordan/Lebanon you'll constantly hear جَوْز (jooz) / جَوْزِي.",
    exAr: "زَوْجْهَا بِشْتِغِل بِالشَّرِكِة.", exTr: "zawjha bishtighil bish-sharike.", exEn: "Her husband works at the company.", rank: 178,
  }),
  L({
    id: "shami-l179", unitId: "shami-u06", skillId: "shami-u06-s1", kind: "word",
    ar: "وَلَد", tr: ["walad", "wlad", "ouled"], en: "child / kid / boy", de: "Kind / Junge", pos: "noun", gender: "m",
    exAr: "الْوَلَد عَم بْيِلْعَب بِالْبَيْت.", exTr: "il-walad 3am byil3ab bil-bayt.", exEn: "The kid is playing at home.", rank: 179,
  }),

  // shami-u06-s2: Possessive Suffixes & تَبَع (8)
  L({
    id: "shami-l180", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "تَبَعِي", tr: ["taba3i", "tabai", "taba3ee"], en: "mine / my (analytic)", de: "meins / von mir", pos: "particle", grammarTag: "taba3",
    notes: "Always pair with a definite noun: التِّلِيفُون تَبَعِي. Compare Algerian تَاعِي.",
    exAr: "الْكُمبِيُوتَر تَبَعِي مِش شَغَّال.", exTr: "il-kumbyootar taba3i mish shaghghaal.", exEn: "My computer isn't working.", rank: 180,
  }),
  L({
    id: "shami-l181", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "تَبَعَك", tr: ["taba3ak", "taba3ik", "tabaak"], en: "yours (m: taba3ak, f: taba3ik)", de: "deins / von dir", pos: "particle", gender: "m", grammarTag: "taba3",
    exAr: "هَاد الْمِفْتَاح تَبَعَك؟", exTr: "haad il-miftaa7 taba3ak?", exEn: "Is this key yours?", rank: 181,
  }),
  L({
    id: "shami-l182", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "تَبَعو", tr: ["taba3o", "tabao", "taba3oh"], en: "his / its", de: "seins / von ihm", pos: "particle", gender: "m", grammarTag: "taba3",
    exAr: "الشُّغِل تَبَعو قَرِيب مِن هُون.", exTr: "ish-shughil taba3o 2areeb min hoon.", exEn: "His job is close to here.", rank: 182,
  }),
  L({
    id: "shami-l183", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "تَبَعْنَا", tr: ["taba3na", "tabana", "taba3naa"], en: "ours / our", de: "unsers / von uns", pos: "particle", gender: "pl", grammarTag: "taba3",
    exAr: "الطَّاوْلِة تَبَعْنَا هُنِيك عَ الشْمَال.", exTr: "iT-Taawle taba3na huneek 3ash-shmaal.", exEn: "Our table is over there on the left.", rank: 183,
  }),
  L({
    id: "shami-l184", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "بَيْتِي", tr: ["bayti", "beiti", "beeti"], en: "my house / my home", de: "mein Haus / Zuhause", pos: "noun", grammarTag: "possessive-suffix",
    exAr: "بَيْتِي زْغِير بَسّ مُرِيح.", exTr: "bayti zgheer bas muree7.", exEn: "My home is small but cozy.", rank: 184,
  }),
  L({
    id: "shami-l185", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "تِلِيفُونِي", tr: ["tileefooni", "tilifoni", "telefoni"], en: "my phone", de: "mein Handy / Telefon", pos: "noun", grammarTag: "possessive-suffix",
    exAr: "تِلِيفُونِي مَا فِيه شَحِن.", exTr: "tileefooni ma fee sha7in.", exEn: "My phone has no battery.", rank: 185,
  }),
  L({
    id: "shami-l186", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "سَيَّارْتِي", tr: ["sayyaarti", "sayyarti", "seyarti"], en: "my car (note ة → ت)", de: "mein Auto", pos: "noun", grammarTag: "ta-marbuta-t",
    notes: "Feminine ة wakes up as a spoken -t- before any suffix!",
    exAr: "سَيَّارْتِي الْجْدِيدِة بِالْكَرَاج.", exTr: "sayyaarti il-jdeede bil-karaaj.", exEn: "My new car is in the garage.", rank: 186,
  }),
  L({
    id: "shami-l187", unitId: "shami-u06", skillId: "shami-u06-s2", kind: "word",
    ar: "شُغْلِي", tr: ["shughli", "shoghli", "choghli"], en: "my work / my job", de: "meine Arbeit / mein Job", pos: "noun", root: "ش-غ-ل", grammarTag: "possessive-suffix",
    exAr: "بْحِبّ شُغْلِي كْتِير لَأَنّو حِلُو.", exTr: "b7ibb shughli kteer la2inno 7ilu.", exEn: "I really like my job because it's nice.", rank: 187,
  }),

  // shami-u06-s3: Describing People & Things (9)
  L({
    id: "shami-l188", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "مْنِيح", tr: ["mnee7", "mni7", "mli7"], en: "good / well / fine (f: mnee7a)", de: "gut", pos: "adj", gender: "m",
    regionNote: "Some rural/Palestinian/Aleppine speakers say مْلِيح (mlee7). Never Fusha جَيِّد.",
    exAr: "كِلّ إِشِي مْنِيح، الْحَمْدُ لِلَّه.", exTr: "kill ishi mnee7, il-7amdu lillaah.", exEn: "Everything is good, thank God.", rank: 188,
  }),
  L({
    id: "shami-l189", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "كْبِير", tr: ["kbeer", "kbir", "kebir"], en: "big / old (age; f: kbeere)", de: "groß / älter", pos: "adj", gender: "m",
    exAr: "عِنْدْهُن بَيْت كْبِير بْجَبَل لُبْنَان.", exTr: "3indhon bayt kbeer bjabal lubnaan.", exEn: "They have a big house in Mount Lebanon.", rank: 189,
  }),
  L({
    id: "shami-l190", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "زْغِير", tr: ["zgheer", "sgheer", "zghir"], en: "small / young (f: zgheere)", de: "klein / jung", pos: "adj", gender: "m",
    notes: "ص assimilates to voiced ز before غ in spoken Shami (also spelled صغير).",
    exAr: "الْغُرْفِة زْغِيرِة بَسّ نْضِيفِة.", exTr: "il-ghurfe zgheere bas nDeefe.", exEn: "The room is small but clean.", rank: 190,
  }),
  L({
    id: "shami-l191", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "جْدِيد", tr: ["jdeed", "jdid", "gedeed"], en: "new (f: jdeede)", de: "neu", pos: "adj", gender: "m",
    exAr: "فِيه مَقْهَى جْدِيد بِالْحَيّ.", exTr: "fee ma2ha jdeed bil-7ayy.", exEn: "There's a new café in the neighborhood.", rank: 191,
  }),
  L({
    id: "shami-l192", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "قَدِيم", tr: ["2adeem", "qadeem", "adim"], en: "old (things; f: 2adeeme)", de: "alt (Dinge)", pos: "adj", gender: "m",
    exAr: "الْمَدِينِة الْقَدِيمِة كْتِير حِلْوِة.", exTr: "il-madeene il-2adeeme kteer 7ilwe.", exEn: "The old city is really pretty.", rank: 192,
  }),
  L({
    id: "shami-l193", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "حِلُو", tr: ["7ilu", "7elo", "hilu"], en: "nice / handsome / pretty (m)", de: "schön / nett / hübsch", pos: "adj", gender: "m",
    exAr: "يَا سَلَام، شُو حِلُو هَاد الْمَكَان!", exTr: "ya salaam, shu 7ilu haad il-makaan!", exEn: "Wow, how lovely this place is!", rank: 193,
  }),
  L({
    id: "shami-l194", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "لَطِيف", tr: ["laTeef", "latif", "lateef"], en: "kind / friendly / pleasant", de: "nett / freundlich", pos: "adj", gender: "m",
    exAr: "النَّاس هُون كْتِير لَطِيفِين.", exTr: "in-naas hoon kteer laTeefeen.", exEn: "People here are really friendly.", rank: 194,
  }),
  L({
    id: "shami-l195", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "ذَكِي", tr: ["zaki", "dhaki", "zakee"], en: "smart / clever (f: zakiyye)", de: "klug / schlau", pos: "adj", gender: "m",
    notes: "Urban Shami pronounces ذ as z in educated words like ذَكِي (zaki) — don't mix up with زَاكِي (tasty)!",
    exAr: "أُخْتَك كْتِير ذَكِيِّة.", exTr: "ukhtak kteer zakiyye.", exEn: "Your sister is really smart.", rank: 195,
  }),
  L({
    id: "shami-l196", unitId: "shami-u06", skillId: "shami-u06-s3", kind: "word",
    ar: "طَوِيل", tr: ["Taweel", "tawil", "Tawel"], en: "tall / long (f: Taweele)", de: "groß (Körper) / lang", pos: "adj", gender: "m",
    exAr: "الطَّرِيق طَوِيلِة شْوَيّ الْيُوم.", exTr: "iT-Tareeq Taweele shwayy il-yoom.", exEn: "The road is a bit long today.", rank: 196,
  }),

  // shami-u06-s4: Talking About Your People (8)
  L({
    id: "shami-l197", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "word",
    ar: "مْتْزَوِّج", tr: ["mtzawwij", "mitjawwiz", "mjauwiz"], en: "married (m; f: mtzawwije)", de: "verheiratet", pos: "adj", gender: "m",
    exAr: "أَخِي مْتْزَوِّج وَعِنْدو وَلَد.", exTr: "akhi mtzawwij w 3ando walad.", exEn: "My brother is married and has a kid.", rank: 197,
  }),
  L({
    id: "shami-l198", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "word",
    ar: "أَعْزَب", tr: ["a3zab", "2a3zab", "azab"], en: "single (m; f: 3azbaa)", de: "ledig / Single", pos: "adj", gender: "m",
    exAr: "لِسَّا أَعْزَب، مِش مْتْزَوِّج.", exTr: "lissa a3zab, mish mtzawwij.", exEn: "Still single, not married.", rank: 198,
  }),
  L({
    id: "shami-l199", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "sentence",
    ar: "مِن وِين إِنْتَ", tr: ["min ween enta", "min win inte", "men wen enta"], en: "where are you from? (m)", de: "woher kommst du?", lit: "from where you (m)", pos: "sentence",
    exAr: "تْشَرَّفْنَا! مِن وِين إِنْتَ؟", exTr: "tsharrafna! min ween enta?", exEn: "Nice to meet you! Where are you from?", rank: 199,
  }),
  L({
    id: "shami-l200", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "chunk",
    ar: "عَايِش بِـ", tr: ["3aayish b", "3ayesh b", "aayish b"], en: "living in (f: 3aayshe b)", de: "wohnhaft in", pos: "participle", gender: "m",
    exAr: "أَنَا عَايِش بْعَمَّان هَلَّق.", exTr: "ana 3aayish b3ammaan halla2.", exEn: "I'm living in Amman right now.", rank: 200,
  }),
  L({
    id: "shami-l201", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "word",
    ar: "بِشْتِغِل", tr: ["bishtighil", "bashteghil", "bshtghel"], en: "I work", de: "ich arbeite", pos: "verb", root: "ش-غ-ل", grammarTag: "b-present",
    exAr: "بِشْتِغِل مَع شَرِكِة تِكْنُولُوجْيَا.", exTr: "bishtighil ma3 shariket tiknooloojya.", exEn: "I work with a tech company.", rank: 201,
  }),
  L({
    id: "shami-l202", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "phrase",
    ar: "صَارْلِي زَمَان", tr: ["Saarli zamaan", "sarli zaman", "Saarle zamaan"], en: "it's been a long time for me", de: "schon seit Langem", pos: "phrase",
    exAr: "صَارْلِي زَمَان مَا شِفْت صَاحْبِي.", exTr: "Saarli zamaan ma shift Saa7bi.", exEn: "I haven't seen my friend in a long time.", rank: 202,
  }),
  L({
    id: "shami-l203", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "phrase",
    ar: "مَا شَاءَ اللَّه", tr: ["ma shaa alla", "mashallah", "ma sha2 alla"], en: "how wonderful / bless it!", de: "wunderbar / wie schön!", pos: "phrase",
    exAr: "مَا شَاءَ اللَّه، بَيْتَك كْتِير حِلُو!", exTr: "ma shaa alla, baytak kteer 7ilu!", exEn: "Wow, your place is really lovely!", rank: 203,
  }),
  L({
    id: "shami-l204", unitId: "shami-u06", skillId: "shami-u06-s4", kind: "phrase",
    ar: "اللَّه يْخَلِّيلَك يَاهُن", tr: ["alla ykhalleelak yaahon", "allah ykhalilak yahon", "alla ykhaleelik yaahon"], en: "may God keep them for you (about family)", de: "Gott bewahre sie dir", pos: "phrase",
    exAr: "عِنْدِي أُخْتِين. — اللَّه يْخَلِّيلَك يَاهُن!", exTr: "3andi ukhteen. — alla ykhalleelak yaahon!", exEn: "I have two sisters. — Bless them for you!", rank: 204,
  }),

  // =========================================================================
  // UNIT 7: Home, Work & Routine (34 items)
  // =========================================================================
  // shami-u07-s1: Rooms & Home Things (9)
  L({
    id: "shami-l205", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "غُرْفِة", tr: ["ghurfe", "5orfe", "ghurfa"], en: "room", de: "Zimmer", pos: "noun", gender: "f",
    exAr: "عِنْدِي غُرْفِة نُوم مْرِيحَة.", exTr: "3andi ghurfet noom mree7a.", exEn: "I have a cozy bedroom.", rank: 205,
  }),
  L({
    id: "shami-l206", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "مَطْبَخ", tr: ["maTbakh", "matbakh", "maTba5"], en: "kitchen", de: "Küche", pos: "noun", root: "ط-ب-خ", gender: "m",
    exAr: "الشَّاي جَاهِز بِالْمَطْبَخ.", exTr: "ish-shaay jaahiz bil-maTbakh.", exEn: "The tea is ready in the kitchen.", rank: 206,
  }),
  L({
    id: "shami-l207", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "حَمَّام", tr: ["7ammaam", "7ammam", "hammam"], en: "bathroom / restroom", de: "Bad / Toilette", pos: "noun", gender: "m",
    exAr: "الْحَمَّام عَ إِيدَك الْيَمِين.", exTr: "il-7ammaam 3a eedak il-yameen.", exEn: "The bathroom is on your right.", rank: 207,
  }),
  L({
    id: "shami-l208", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "صَالُون", tr: ["Saaloon", "salon", "Saaloun"], en: "living room", de: "Wohnzimmer", pos: "noun", gender: "m",
    exAr: "إِحْنَا قَاعْدِين بِالصَّالُون.", exTr: "e7na 2aa3deen biS-Saaloon.", exEn: "We're sitting in the living room.", rank: 208,
  }),
  L({
    id: "shami-l209", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "تَخْت", tr: ["takht", "ta5t", "te5t"], en: "bed", de: "Bett", pos: "noun", gender: "m",
    notes: "Classic Levantine word — never Fusha سَرِير in casual home talk.",
    exAr: "التَّخْت كْتِير مُرِيح!", exTr: "it-takht kteer muree7!", exEn: "The bed is really comfortable!", rank: 209,
  }),
  L({
    id: "shami-l210", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "طَاوْلِة", tr: ["Taawle", "tawle", "Taawla"], en: "table", de: "Tisch", pos: "noun", gender: "f",
    exAr: "الْمِفْتَاح فَوْق الطَّاوْلِة.", exTr: "il-miftaa7 faw2 iT-Taawle.", exEn: "The key is on the table.", rank: 210,
  }),
  L({
    id: "shami-l211", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "كُرْسِي", tr: ["kursi", "korsi", "kursee"], en: "chair", de: "Stuhl", pos: "noun", gender: "m",
    exAr: "فِيه كُرْسِي فَاضِي هُون؟", exTr: "fee kursi faaDi hoon?", exEn: "Is there an empty chair here?", rank: 211,
  }),
  L({
    id: "shami-l212", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "مِفْتَاح", tr: ["miftaa7", "mufta7", "mofta7"], en: "key", de: "Schlüssel", pos: "noun", root: "ف-ت-ح", gender: "m",
    exAr: "وِين حَطِّيت مِفْتَاح الْبَيْت؟", exTr: "ween 7aTTeet miftaa7 il-bayt?", exEn: "Where did I put the house key?", rank: 212,
  }),
  L({
    id: "shami-l213", unitId: "shami-u07", skillId: "shami-u07-s1", kind: "word",
    ar: "بَاب", tr: ["baab", "bab", "babb"], en: "door / gate", de: "Tür / Tor", pos: "noun", gender: "m",
    exAr: "سَكِّر الْبَاب لَوْ سَمَحْت، فِيه بَرْد.", exTr: "sakkir il-baab law sama7t, fee bard.", exEn: "Close the door please, it's cold.", rank: 213,
  }),

  // shami-u07-s2: Work, Study & Tools (8)
  L({
    id: "shami-l214", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "شُغِل", tr: ["shughil", "shoghl", "choghel"], en: "work / job / business", de: "Arbeit / Job", pos: "noun", root: "ش-غ-ل", gender: "m",
    exAr: "عِنْدِي شُغِل كْتِير هَاد الْأُسْبُوع.", exTr: "3andi shughil kteer haad il-usboo3.", exEn: "I have a lot of work this week.", rank: 214,
  }),
  L({
    id: "shami-l215", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "مَكْتَب", tr: ["maktab", "makteb", "maktib"], en: "office / desk", de: "Büro / Schreibtisch", pos: "noun", root: "ك-ت-ب", gender: "m",
    notes: "Root K-T-B (writing) -> مَكْتَب (place of writing), just like German ablaut families.",
    exAr: "رَايِح عَ الْمَكْتَب بَكِّير الْيُوم.", exTr: "raayi7 3al-maktab bakkeer il-yoom.", exEn: "I'm heading to the office early today.", rank: 215,
  }),
  L({
    id: "shami-l216", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "جَامْعَة", tr: ["jaam3a", "jam3a", "gaam3a"], en: "university", de: "Universität", pos: "noun", gender: "f",
    exAr: "أُخْتِي بِتِدْرُس بِالْجَامْعَة.", exTr: "ukhti btidrus bil-jaam3a.", exEn: "My sister studies at university.", rank: 216,
  }),
  L({
    id: "shami-l217", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "مَدْرَسِة", tr: ["madrase", "madrasa", "madrese"], en: "school", de: "Schule", pos: "noun", root: "د-ر-س", gender: "f",
    exAr: "الْمَدْرَسِة قَرِيبِة مِن بَيْتْنَا.", exTr: "il-madrase 2areebe min baytna.", exEn: "The school is close to our house.", rank: 217,
  }),
  L({
    id: "shami-l218", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "شَرِكِة", tr: ["sharike", "sherke", "sharika"], en: "company / firm", de: "Firma / Unternehmen", pos: "noun", gender: "f",
    exAr: "شَرِكْتْنَا بِشَارِع الْمَدِينِة.", exTr: "shariketna bshaari3 il-madeene.", exEn: "Our company is on the main city street.", rank: 218,
  }),
  L({
    id: "shami-l219", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "مَشْرُوع", tr: ["mashroo3", "mashrou3", "machrou3"], en: "project", de: "Projekt", pos: "noun", gender: "m",
    exAr: "بِدْنَا نْخَلِّص هَاد الْمَشْرُوع بُكْرَا.", exTr: "biddna nkhalliS haad il-mashroo3 bukra.", exEn: "We want to finish this project tomorrow.", rank: 219,
  }),
  L({
    id: "shami-l220", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "كُمْبِيُوتَر", tr: ["kumbyootar", "kombyuter", "computer"], en: "computer", de: "Computer", pos: "noun", gender: "m",
    exAr: "نْسِيت الْكُمْبِيُوتَر بِالْمَكْتَب.", exTr: "nseet il-kumbyootar bil-maktab.", exEn: "I forgot the computer at the office.", rank: 220,
  }),
  L({
    id: "shami-l221", unitId: "shami-u07", skillId: "shami-u07-s2", kind: "word",
    ar: "إِنْتَرْنِت", tr: ["intarnit", "internet", "internit"], en: "internet / Wi-Fi (also نِت)", de: "Internet", pos: "noun", gender: "m",
    exAr: "مَا فِيه إِنْتَرْنِت هُون، الْإِشَارَة ضَعِيفِة.", exTr: "ma fee intarnit hoon, il-ishaara Da3eefe.", exEn: "There's no internet here, the signal is weak.", rank: 221,
  }),

  // shami-u07-s3: Chores & Daily Routine (9)
  L({
    id: "shami-l222", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْفِيق", tr: ["bfee2", "bfiq", "bafee2"], en: "I wake up", de: "ich wache auf", pos: "verb", root: "ف-و-ق", grammarTag: "b-present",
    regionNote: "Compare Amman بَصْحَى (baS7a) vs Beirut/Damascus بْفِيق (bfee2).",
    exAr: "بْفِيق بَكِّير عَشَان أَشْرَب قَهْوَة بْرَوَاق.", exTr: "bfee2 bakkeer 3ashaan ashrab 2ahwe brawaa2.", exEn: "I wake up early to drink coffee calmly.", rank: 222,
  }),
  L({
    id: "shami-l223", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْتَحَمَّم", tr: ["bta7ammam", "bit7ammam", "bthammam"], en: "I take a shower", de: "ich dusche mich", pos: "verb", grammarTag: "form-v",
    exAr: "بْتَحَمَّم بَعْد الشُّغِل دَايْماً.", exTr: "bta7ammam ba3d ish-shughil daayman.", exEn: "I always shower after work.", rank: 223,
  }),
  L({
    id: "shami-l224", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْطْبُخ", tr: ["baTbukh", "batbukh", "baTbo5"], en: "I cook", de: "ich koche", pos: "verb", root: "ط-ب-خ", grammarTag: "b-present",
    exAr: "الْيُوم الْمَسَا بِطْبُخ مَجَدَّرَة.", exTr: "il-yoom il-masa baTbukh mjaddara.", exEn: "This evening I'm cooking mujaddara.", rank: 224,
  }),
  L({
    id: "shami-l225", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْنَضِّف", tr: ["bnaDDif", "bnaddif", "banaDDif"], en: "I clean", de: "ich putze / mache sauber", pos: "verb", root: "ن-ظ-ف", grammarTag: "b-present",
    exAr: "بِنَضِّف الْمَطْبَخ قَبْل مَا نَام.", exTr: "bnaDDif il-maTbakh 2abl ma naam.", exEn: "I clean the kitchen before I sleep.", rank: 225,
  }),
  L({
    id: "shami-l226", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْتَغَدَّى", tr: ["btaghadda", "bitghadda", "bta5adda"], en: "I eat lunch", de: "ich esse zu Mittag", pos: "verb", root: "غ-د-و", grammarTag: "form-v",
    exAr: "بْتَغَدَّى مَع صْحَابِي قَرِيب مِن الشُّغِل.", exTr: "btaghadda ma3 S7aabi 2areeb min ish-shughil.", exEn: "I eat lunch with my friends near work.", rank: 226,
  }),
  L({
    id: "shami-l227", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْتَعَشَّى", tr: ["bta3ashsha", "bit3ashsha", "bta3asha"], en: "I eat dinner", de: "ich esse zu Abend", pos: "verb", root: "ع-ش-و", grammarTag: "form-v",
    exAr: "إِيمْتَى بْتِتْعَشَّى عَادَةً؟", exTr: "eemta btit3ashsha 3aadatan?", exEn: "When do you usually eat dinner?", rank: 227,
  }),
  L({
    id: "shami-l228", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْرْتَاح", tr: ["bartaa7", "birta7", "barta7"], en: "I rest / relax", de: "ich ruhe mich aus", pos: "verb", root: "ر-و-ح", grammarTag: "form-viii",
    exAr: "بَعْد الشُّغِل بْرْتَاح شْوَيّ عَ الصَّالُون.", exTr: "ba3d ish-shughil bartaa7 shwayy 3aS-Saaloon.", exEn: "After work I relax a bit in the living room.", rank: 228,
  }),
  L({
    id: "shami-l229", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "word",
    ar: "بْنَام", tr: ["bnaam", "bnam", "banaam"], en: "I sleep", de: "ich schlafe", pos: "verb", root: "ن-و-م", grammarTag: "b-present",
    exAr: "بْنَام بَكِّير لَمَّا أَكُون تَعْبَان.", exTr: "bnaam bakkeer lamma akoon ta3baan.", exEn: "I sleep early when I'm tired.", rank: 229,
  }),
  L({
    id: "shami-l230", unitId: "shami-u07", skillId: "shami-u07-s3", kind: "phrase",
    ar: "بَطْلَع مِن الْبَيْت", tr: ["baTla3 min il-bayt", "batla3 mn el-beit", "baTla3 mil-bayt"], en: "I leave the house", de: "ich gehe aus dem Haus", pos: "sentence", root: "ط-ل-ع",
    exAr: "الصُّبْح بَطْلَع مِن الْبَيْت بَكِّير.", exTr: "iS-Sub7 baTla3 min il-bayt bakkeer.", exEn: "In the morning I leave the house early.", rank: 230,
  }),

  // shami-u07-s4: Schedule & Free Time (8)
  L({
    id: "shami-l231", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "word",
    ar: "مَشْغُول", tr: ["mashghool", "mashghoul", "mach5oul"], en: "busy (f: mashghoole)", de: "beschäftigt", pos: "adj", root: "ش-غ-ل", gender: "m",
    exAr: "آسِف، مَشْغُول كْتِير هَلَّق.", exTr: "aasif, mashghool kteer halla2.", exEn: "Sorry, really busy right now.", rank: 231,
  }),
  L({
    id: "shami-l232", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "word",
    ar: "فَاضِي", tr: ["faaDi", "fadi", "faaDee"], en: "free / available / empty (f: faaDye)", de: "frei / verfügbar / leer", pos: "adj", gender: "m",
    exAr: "الْيُوم الْمَسَا أَنَا فَاضِي!", exTr: "il-yoom il-masa ana faaDi!", exEn: "This evening I'm free!", rank: 232,
  }),
  L({
    id: "shami-l233", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "word",
    ar: "مَوْعِد", tr: ["maw3id", "maw3ed", "mo3id"], en: "appointment / date", de: "Termin / Verabredung", pos: "noun", gender: "m",
    exAr: "عِنْدِي مَوْعِد مَع الدُّكْتُور بُكْرَا.", exTr: "3andi maw3id ma3 id-duktoor bukra.", exEn: "I have an appointment with the doctor tomorrow.", rank: 233,
  }),
  L({
    id: "shami-l234", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "word",
    ar: "اجْتِمَاع", tr: ["ijtimaa3", "ejtima3", "ijtma3"], en: "meeting", de: "Besprechung / Meeting", pos: "noun", gender: "m",
    exAr: "فِيه اجْتِمَاع طَوِيل بَعْد شْوَيّ.", exTr: "fee ijtimaa3 Taweel ba3d shwayy.", exEn: "There's a long meeting in a bit.", rank: 234,
  }),
  L({
    id: "shami-l235", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "word",
    ar: "وَقْت", tr: ["wa2t", "waqt", "wat"], en: "time", de: "Zeit", pos: "noun", gender: "m",
    exAr: "الْوَقْت بْيِمْشِي بْسُرْعَة!", exTr: "il-wa2t byimshi bsur3a!", exEn: "Time flies by quickly!", rank: 235,
  }),
  L({
    id: "shami-l236", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "sentence",
    ar: "مَا عِنْدِي وَقْت", tr: ["ma 3andi wa2t", "ma 3indi waqt", "ma3andi wa2t"], en: "I don't have time", de: "ich habe keine Zeit", pos: "sentence",
    exAr: "وَاللَّه مَا عِنْدِي وَقْت الْيُوم، مَعْلِش.", exTr: "walla ma 3andi wa2t il-yoom, ma3lish.", exEn: "Honestly I don't have time today, sorry.", rank: 236,
  }),
  L({
    id: "shami-l237", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "sentence",
    ar: "فَاضِي هَلَّق", tr: ["faaDi halla2", "fadi halla", "faaDye halla2"], en: "are you free right now?", de: "bist du gerade frei?", lit: "free (m) now", pos: "sentence",
    exAr: "أَلُو رَامِي، فَاضِي هَلَّق نِحْكِي؟", exTr: "alu Raami, faaDi halla2 ni7ki?", exEn: "Hey Rami, are you free to talk right now?", rank: 237,
  }),
  L({
    id: "shami-l238", unitId: "shami-u07", skillId: "shami-u07-s4", kind: "sentence",
    ar: "خَلِّينَا بَعْد الشُّغِل", tr: ["khalleena ba3d ish-shughil", "5alleena ba3d esh-shoghl", "khalleena ba3d ilshughil"], en: "let's make it after work", de: "lass uns nach der Arbeit treffen", pos: "sentence",
    exAr: "هَلَّق زَحْمَة، خَلِّينَا بَعْد الشُّغِل.", exTr: "halla2 za7me, khalleena ba3d ish-shughil.", exEn: "It's hectic now, let's do after work.", rank: 238,
  }),

  // =========================================================================
  // UNIT 8: Past Tense Core (34 items)
  // =========================================================================
  // shami-u08-s1: Top Regular Past Verbs (9)
  L({
    id: "shami-l239", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "عْمِلْت", tr: ["3milt", "3melt", "3amalt"], en: "I did / I made", de: "ich habe gemacht", pos: "verb", root: "ع-م-ل", grammarTag: "past-regular",
    exAr: "عْمِلْت قَهْوَة إِلَك كَمَان!", exTr: "3milt 2ahwe ilak kamaan!", exEn: "I made coffee for you too!", rank: 239,
  }),
  L({
    id: "shami-l240", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "أَكَلْت", tr: ["akalt", "2akalt", "akalet"], en: "I ate / you (m) ate", de: "ich habe gegessen", pos: "verb", root: "أ-ك-ل", grammarTag: "past-regular",
    exAr: "أَكَلْت حُمُّص وَفَلَافِل مْبَارِح.", exTr: "akalt 7ummuS w falaafil mbaari7.", exEn: "I ate hummus and falafel yesterday.", rank: 240,
  }),
  L({
    id: "shami-l241", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "شْرِبْت", tr: ["shribt", "shrebt", "chribt"], en: "I drank", de: "ich habe getrunken", pos: "verb", root: "ش-ر-ب", grammarTag: "past-regular",
    exAr: "شْرِبْت كَاسِة شَاي سُخْن.", exTr: "shribt kaaset shaay sukhn.", exEn: "I drank a cup of hot tea.", rank: 241,
  }),
  L({
    id: "shami-l242", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "فْهِمْت", tr: ["fhimt", "fhemt", "fihimt"], en: "I understood / got it!", de: "ich habe verstanden", pos: "verb", root: "ف-ه-م", grammarTag: "past-regular",
    notes: "Also the crisp standalone reaction 'got it!'.",
    exAr: "آهْ، فْهِمْت عَلِيك هَلَّق!", exTr: "aah, fhimt 3aleek halla2!", exEn: "Oh, I get you now!", rank: 242,
  }),
  L({
    id: "shami-l243", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "عْرِفْت", tr: ["3rift", "3reft", "irift"], en: "I found out / I knew", de: "ich habe erfahren / gewusst", pos: "verb", root: "ع-ر-ف", grammarTag: "past-regular",
    exAr: "تَوِّنِي عْرِفْت بِالْخَبَر!", exTr: "tawwni 3rift bil-khabar!", exEn: "I just now heard the news!", rank: 243,
  }),
  L({
    id: "shami-l244", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "دَفَعْت", tr: ["dafa3t", "dafaat", "dafa3et"], en: "I paid", de: "ich habe bezahlt", pos: "verb", root: "د-ف-ع", grammarTag: "past-regular",
    exAr: "خَلَاص، دَفَعْت الْحِسَاب بِطَاقَة.", exTr: "khalaaS, dafa3t il-7saab biTaa2a.", exEn: "Done, I paid the bill by card.", rank: 244,
  }),
  L({
    id: "shami-l245", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "كَتَبْت", tr: ["katabt", "katabet", "ktabt"], en: "I wrote / texted", de: "ich habe geschrieben", pos: "verb", root: "ك-ت-ب", grammarTag: "past-regular",
    exAr: "كَتَبْتْلَك رِسَالِة عَ الْوَاتْس آبْ.", exTr: "katabtlak risaale 3al-waats aab.", exEn: "I wrote you a message on WhatsApp.", rank: 245,
  }),
  L({
    id: "shami-l246", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "طْلِعْت", tr: ["Tli3t", "tli3t", "Tle3t"], en: "I went out / left", de: "ich bin rausgegangen", pos: "verb", root: "ط-ل-ع", grammarTag: "past-regular",
    exAr: "طْلِعْت مَع صْحَابِي الْجُمْعَة الْمَاضْيِة.", exTr: "Tli3t ma3 S7aabi il-jum3a il-maaDye.", exEn: "I went out with my friends last Friday.", rank: 246,
  }),
  L({
    id: "shami-l247", unitId: "shami-u08", skillId: "shami-u08-s1", kind: "word",
    ar: "نِمْت", tr: ["nimt", "nemt", "nimet"], en: "I slept", de: "ich habe geschlafen", pos: "verb", root: "ن-و-م", grammarTag: "past-hollow",
    exAr: "نِمْت مْتَأَخِّر مْبَارِح، وَهَلَّق تَعْبَان.", exTr: "nimt mt2akhkhir mbaari7, w halla2 ta3baan.", exEn: "I slept late yesterday, and now I'm tired.", rank: 247,
  }),

  // shami-u08-s2: Hollow & Defective Past Giants (9)
  L({
    id: "shami-l248", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "كِنْت", tr: ["kint", "kunt", "kent"], en: "I was / you (m) were", de: "ich war", pos: "verb", root: "ك-و-ن", grammarTag: "past-hollow",
    notes: "Just like German ablaut (war), long ā in كَان shrinks to short i/u!",
    exAr: "كِنْت بْبَيْرُوت الصَّيْف الْمَاضِي.", exTr: "kint bbayroot iS-Sayf il-maaDi.", exEn: "I was in Beirut last summer.", rank: 248,
  }),
  L({
    id: "shami-l249", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "رِحْت", tr: ["ri7t", "ru7t", "re7t"], en: "I went", de: "ich bin gegangen", pos: "verb", root: "ر-و-ح", grammarTag: "past-hollow",
    regionNote: "Damascus/Beirut lean رِحْت (ri7t); Amman/Palestine lean رُحْت (ru7t).",
    exAr: "رِحْت عَ السُّوق وَاشْتَرِيت فَوَاكِه.", exTr: "ri7t 3as-soo2 w ishtareet fawaakih.", exEn: "I went to the market and bought fruit.", rank: 249,
  }),
  L({
    id: "shami-l250", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "إِجِيت", tr: ["ijeet", "ijit", "ejeet"], en: "I came", de: "ich bin gekommen", pos: "verb", root: "أ-ج-ي", grammarTag: "past-defective",
    exAr: "إِجِيت بَكِّير عَشَان مَا تْتَأَخَّر.", exTr: "ijeet bakkeer 3ashaan ma tit2akhkhar.", exEn: "I came early so you wouldn't wait.", rank: 250,
  }),
  L({
    id: "shami-l251", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "قِلْت", tr: ["2ilt", "2ult", "qult"], en: "I said / told", de: "ich habe gesagt", pos: "verb", root: "ق-و-ل", grammarTag: "past-hollow",
    exAr: "قِلْتْلَك إِنّو الْمَطْعَم زَاكِي!", exTr: "2iltlak inno il-maT3am zaaki!", exEn: "I told you the restaurant is delicious!", rank: 251,
  }),
  L({
    id: "shami-l252", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "شِفْت", tr: ["shift", "shuft", "chift"], en: "I saw", de: "ich habe gesehen", pos: "verb", root: "ش-و-ف", grammarTag: "past-hollow",
    exAr: "شِفْت صَاحْبِي بِالشَّارِع الصُّبْح.", exTr: "shift Saa7bi bish-shaari3 iS-Sub7.", exEn: "I saw my friend on the street this morning.", rank: 252,
  }),
  L({
    id: "shami-l253", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "حَكِيت", tr: ["7akeet", "7akeit", "hakeet"], en: "I spoke / told / called", de: "ich habe geredet", pos: "verb", root: "ح-ك-ي", grammarTag: "past-defective",
    exAr: "حَكِيت مَع أَهْلِي مْبَارِح.", exTr: "7akeet ma3 ahli mbaari7.", exEn: "I talked with my family yesterday.", rank: 253,
  }),
  L({
    id: "shami-l254", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "صَار", tr: ["Saar", "sar", "Saaret"], en: "it happened / became", de: "ist passiert / geworden", pos: "verb", root: "ص-ي-ر", grammarTag: "past-hollow",
    exAr: "صَار فِيه زَحْمَة فَجْأَة.", exTr: "Saar fee za7me faj2a.", exEn: "Suddenly there was heavy traffic.", rank: 254,
  }),
  L({
    id: "shami-l255", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "ضَلّ", tr: ["Dall", "dall", "Dallayt"], en: "he stayed / kept (doing)", de: "ist geblieben / blieb", pos: "verb", root: "ض-ل-ل",
    notes: "For 'I stayed' insert -eet: ضَلِّيت (Dalleet).",
    exAr: "ضَلّ هُون لَبَعْد الْمَسَا.", exTr: "Dall hoon laba3d il-masa.", exEn: "He stayed here until after evening.", rank: 255,
  }),
  L({
    id: "shami-l256", unitId: "shami-u08", skillId: "shami-u08-s2", kind: "word",
    ar: "بَعْت", tr: ["ba3t", "b3et", "ba3att"], en: "I sent", de: "ich habe geschickt", pos: "verb", root: "ب-ع-ث",
    notes: "Spoken shorthand for بَعَتِّت (ba3att / ba3at) — super common in texting!",
    exAr: "بَعَتْلَك اللُّوكَيْشِن عَ الْوَاتْس.", exTr: "ba3atlak il-lookayshin 3al-waats.", exEn: "I sent you the location on WhatsApp.", rank: 256,
  }),

  // shami-u08-s3: Yesterday & Storytelling (8)
  L({
    id: "shami-l257", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "phrase",
    ar: "أَوَّل مْبَارِح", tr: ["awwal mbaari7", "awwal imbaari7", "awal mbar7"], en: "the day before yesterday", de: "vorgestern", pos: "adv",
    exAr: "أَوَّل مْبَارِح شِفْت هَاد الْفِيلْم.", exTr: "awwal mbaari7 shift haad il-feelm.", exEn: "The day before yesterday I saw that movie.", rank: 257,
  }),
  L({
    id: "shami-l258", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "phrase",
    ar: "الْأُسْبُوع الْمَاضِي", tr: ["il-usboo3 il-maaDi", "el-osbou3 el-madi", "ilusboo3 ilmaaDi"], en: "last week", de: "letzte Woche", pos: "adv",
    exAr: "الْأُسْبُوع الْمَاضِي كِنَّا بْعَمَّان.", exTr: "il-usboo3 il-maaDi kinna b3ammaan.", exEn: "Last week we were in Amman.", rank: 258,
  }),
  L({
    id: "shami-l259", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "word",
    ar: "فَجْأَة", tr: ["faj2a", "faj'a", "faja"], en: "suddenly", de: "plötzlich", pos: "adv",
    exAr: "فَجْأَة بَلَّش الْمَطَر يِنْزِل!", exTr: "faj2a ballash il-maTar yinzil!", exEn: "Suddenly it started raining!", rank: 259,
  }),
  L({
    id: "shami-l260", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "word",
    ar: "أَخِيراً", tr: ["akheeran", "a5iran", "akheern"], en: "finally / at last", de: "endlich / schließlich", pos: "adv",
    exAr: "أَخِيراً وَصَل الْبَاص!", exTr: "akheeran waSal il-baaS!", exEn: "Finally the bus arrived!", rank: 260,
  }),
  L({
    id: "shami-l261", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "phrase",
    ar: "بِالْأَوَّل", tr: ["bil-awwal", "bel-awal", "bilawwal"], en: "at first", de: "zuerst / anfangs", pos: "adv",
    exAr: "بِالْأَوَّل كَان صَعْب، بَعْدِين صَار سَهِل.", exTr: "bil-awwal kaan Sa3b, ba3deen Saar sahil.", exEn: "At first it was hard, then it got easy.", rank: 261,
  }),
  L({
    id: "shami-l262", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "word",
    ar: "تْأَخَّرْت", tr: ["t2akhkhart", "it2akhkhart", "ta25art"], en: "I got delayed / I was late", de: "ich habe mich verspätet", pos: "verb",
    exAr: "آسِف إِنِّي تْأَخَّرْت، كَان فِيه زَحْمَة.", exTr: "aasif inni t2akhkhart, kaan fee za7me.", exEn: "Sorry I was late, there was traffic.", rank: 262,
  }),
  L({
    id: "shami-l263", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "word",
    ar: "نْسِيت", tr: ["nseet", "nseit", "nsit"], en: "I forgot", de: "ich habe vergessen", pos: "verb", root: "ن-س-ي", grammarTag: "past-defective",
    exAr: "يَا اللَّه، نْسِيت الْمِفْتَاح جُوَّا!", exTr: "ya alla, nseet il-miftaa7 juwwa!", exEn: "Oh no, I forgot the key inside!", rank: 263,
  }),
  L({
    id: "shami-l264", unitId: "shami-u08", skillId: "shami-u08-s3", kind: "word",
    ar: "تْذَكَّرْت", tr: ["tzakkart", "tzhakkart", "itdhakkart"], en: "I remembered", de: "ich habe mich erinnert", pos: "verb", root: "ذ-ك-ر",
    exAr: "هَلَّق تْذَكَّرْت الْمَوْعِد!", exTr: "halla2 tzakkart il-maw3id!", exEn: "I just now remembered the appointment!", rank: 264,
  }),

  // shami-u08-s4: What Happened? Checkpoint (8)
  L({
    id: "shami-l265", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "شُو صَار", tr: ["shu Saar", "chou sar", "shoo Saar"], en: "what happened?", de: "was ist passiert?", pos: "sentence",
    exAr: "قُلِّي، شُو صَار بِالِاجْتِمَاع؟", exTr: "2ulli, shu Saar bil-ijtimaa3?", exEn: "Tell me, what happened at the meeting?", rank: 265,
  }),
  L({
    id: "shami-l266", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "وِين كِنْت", tr: ["ween kint", "wein kunt", "win kent"], en: "where were you?", de: "wo warst du?", pos: "sentence",
    exAr: "يَا زَلَمِة وِين كِنْت؟ رَنَّيْتْلَك!", exTr: "ya zalame ween kint? rannaytlak!", exEn: "Man, where were you? I called you!", rank: 266,
  }),
  L({
    id: "shami-l267", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "لِيش مَا إِجِيت", tr: ["leesh ma ijeet", "lesh ma ejit", "leesh ma ijit"], en: "why didn't you come?", de: "warum bist du nicht gekommen?", pos: "sentence",
    exAr: "لِيش مَا إِجِيت مَعْنَا مْبَارِح؟", exTr: "leesh ma ijeet ma3na mbaari7?", exEn: "Why didn't you come with us yesterday?", rank: 267,
  }),
  L({
    id: "shami-l268", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "كِيف كَان يُومَك", tr: ["keef kaan yoomak", "kif kan yomak", "keef kaan yoomik"], en: "how was your day?", de: "wie war dein Tag?", pos: "sentence",
    exAr: "مَرْحَبَا! كِيف كَان يُومَك بِالشُّغِل؟", exTr: "mar7aba! keef kaan yoomak bish-shughil?", exEn: "Hey! How was your day at work?", rank: 268,
  }),
  L({
    id: "shami-l269", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "انْبَسَطْت كْتِير", tr: ["inbasaTt kteer", "enbasaTt ktir", "inbasatt kteer"], en: "I had a great time / really enjoyed it", de: "ich hatte richtig viel Spaß", pos: "sentence",
    exAr: "يَسْلَمُو عَ الْعَزِيمِة، انْبَسَطْت كْتِير!", exTr: "yislamu 3al-3azeeme, inbasaTt kteer!", exEn: "Thanks for the invite, I had such a great time!", rank: 269,
  }),
  L({
    id: "shami-l270", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "كِنْت مَشْغُول", tr: ["kint mashghool", "kunt mashghoul", "kint mach5oul"], en: "I was busy", de: "ich war beschäftigt", pos: "sentence",
    exAr: "وَاللَّه كِنْت مَشْغُول كِلّ النَّهَار.", exTr: "walla kint mashghool kill in-nahaar.", exEn: "Honestly I was busy all day.", rank: 270,
  }),
  L({
    id: "shami-l271", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "sentence",
    ar: "مَا لَحَّقْت", tr: ["ma la77a2t", "ma la7aqt", "ma la77a't"], en: "I didn't make it in time / couldn't catch up", de: "ich habe es nicht rechtzeitig geschafft", pos: "sentence",
    exAr: "مَا لَحَّقْت الْبَاص الصُّبْح.", exTr: "ma la77a2t il-baaS iS-Sub7.", exEn: "I didn't catch the bus this morning.", rank: 271,
  }),
  L({
    id: "shami-l272", unitId: "shami-u08", skillId: "shami-u08-s4", kind: "word",
    ar: "سَامِحْنِي", tr: ["saami7ni", "same7ni", "saamihni"], en: "forgive me / my bad (f: saami7eeni)", de: "entschuldige / verzeih mir", pos: "interj",
    exAr: "سَامِحْنِي يَا صَاحْبِي، نْسِيت أَرِنّ!", exTr: "saami7ni ya Saa7bi, nseet arinn!", exEn: "My bad friend, I forgot to call!", rank: 272,
  }),

  // =========================================================================
  // UNIT 9: Active Participles & States (33 items)
  // =========================================================================
  // shami-u09-s1: Movement Participles (8)
  L({
    id: "shami-l273", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "رَايِح", tr: ["raayi7", "raye7", "rayi7"], en: "going / heading (f: raay7a)", de: "unterwegs nach / gehend", pos: "participle", root: "ر-و-ح", gender: "m", grammarTag: "active-participle",
    exAr: "أَنَا رَايِح عَ الْبَلَد، بِدَّك إِشِي؟", exTr: "ana raayi7 3al-balad, biddak ishi?", exEn: "I'm heading downtown, need anything?", rank: 273,
  }),
  L({
    id: "shami-l274", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "جَاي", tr: ["jaay", "jay", "jaaye"], en: "coming / on my way (f: jaaye)", de: "auf dem Weg / kommend", pos: "participle", root: "أ-ج-ي", gender: "m", grammarTag: "active-participle",
    exAr: "يَلَّا، أَنَا جَاي بِالطَّرِيق!", exTr: "yalla, ana jaay biT-Tareeq!", exEn: "Hold on, I'm on my way!", rank: 274,
  }),
  L({
    id: "shami-l275", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "طَالِع", tr: ["Taali3", "tale3", "Taale3"], en: "going out / heading up (f: Taal3a)", de: "auf dem Weg raus / hoch", pos: "participle", root: "ط-ل-ع", gender: "m", grammarTag: "active-participle",
    exAr: "إِحْنَا طَالْعِين نَشْرَب قَهْوَة.", exTr: "e7na Taal3een nashrab 2ahwe.", exEn: "We're heading out to grab coffee.", rank: 275,
  }),
  L({
    id: "shami-l276", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "نَازِل", tr: ["naazil", "nazel", "naazel"], en: "going down / heading into town (f: naazle)", de: "runtergehend / unterwegs hinab", pos: "participle", root: "ن-ز-ل", gender: "m", grammarTag: "active-participle",
    exAr: "نَازِل عَ السُّوق بَعْد شْوَيّ.", exTr: "naazil 3as-soo2 ba3d shwayy.", exEn: "I'm heading down to the market in a bit.", rank: 276,
  }),
  L({
    id: "shami-l277", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "فَايِت", tr: ["faayit", "fayet", "fayit"], en: "going in / entering (f: faayte)", de: "hineingehend", pos: "participle", root: "ف-و-ت", gender: "m", grammarTag: "active-participle",
    exAr: "أَنَا فَايِت عَ الِاجْتِمَاع هَلَّق.", exTr: "ana faayit 3al-ijtimaa3 halla2.", exEn: "I'm heading into the meeting right now.", rank: 277,
  }),
  L({
    id: "shami-l278", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "قَاعِد", tr: ["2aa3id", "qa3ed", "aa3id"], en: "sitting / staying / hanging out (f: 2aa3de)", de: "sitzend / bleibend", pos: "participle", root: "ق-ع-د", gender: "m", grammarTag: "active-participle",
    exAr: "قَاعِد بِالْكِافِيه وَعَم أَقْرَا.", exTr: "2aa3id bil-kafeeh w 3am a2ra.", exEn: "I'm sitting at the café reading.", rank: 278,
  }),
  L({
    id: "shami-l279", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "وَاقِف", tr: ["waa2if", "wa2ef", "waqif"], en: "standing / parked / stopped", de: "stehend / angehalten", pos: "participle", root: "و-ق-ف", gender: "m", grammarTag: "active-participle",
    exAr: "أَنَا وَاقِف بَرَّا عِنْد السَّيَّارَة.", exTr: "ana waa2if barra 3and is-sayyaara.", exEn: "I'm standing outside by the car.", rank: 279,
  }),
  L({
    id: "shami-l280", unitId: "shami-u09", skillId: "shami-u09-s1", kind: "word",
    ar: "رَاجِع", tr: ["raaji3", "raje3", "raaje3"], en: "coming back / returning (f: raaj3a)", de: "auf dem Rückweg", pos: "participle", root: "ر-ج-ع", gender: "m", grammarTag: "active-participle",
    exAr: "أَنَا رَاجِع عَ الْبَيْت هَلَّق.", exTr: "ana raaji3 3al-bayt halla2.", exEn: "I'm heading back home now.", rank: 280,
  }),

  // shami-u09-s2: Mind & Perception Participles (8)
  L({
    id: "shami-l281", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "فَاهِم", tr: ["faahim", "fahem", "fahim"], en: "understanding (f: faahme)", de: "verstehend / ich versteh's", pos: "participle", root: "ف-ه-م", gender: "m", grammarTag: "active-participle",
    exAr: "أَنَا فَاهِم عَلِيك تَمَام!", exTr: "ana faahim 3aleek tamaam!", exEn: "I understand you completely!", rank: 281,
  }),
  L({
    id: "shami-l282", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "عَارِف", tr: ["3aarif", "3aref", "aarif"], en: "knowing / aware (f: 3aarfe)", de: "wissend / mir ist klar", pos: "participle", root: "ع-ر-ف", gender: "m", grammarTag: "active-participle",
    exAr: "مِش عَارِف وِين رَاحو.", exTr: "mish 3aarif ween raa7u.", exEn: "I don't know where they went.", rank: 282,
  }),
  L({
    id: "shami-l283", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "شَايِف", tr: ["shaayif", "shayef", "chayif"], en: "seeing / feeling / thinking (f: shaayfe)", de: "sehend / findend", pos: "participle", root: "ش-و-ف", gender: "m", grammarTag: "active-participle",
    exAr: "شَايِف إِنّو الْفِكْرَة مُمْتَازِة.", exTr: "shaayif inno il-fikra mumtaaze.", exEn: "I think the idea is great.", rank: 283,
  }),
  L({
    id: "shami-l284", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "سَامِع", tr: ["saami3", "same3", "sami3"], en: "hearing (f: saam3a)", de: "hörend", pos: "participle", root: "س-م-ع", gender: "m", grammarTag: "active-participle",
    exAr: "سَامِعْنِي مْنِيح؟ فِيه دَوْشِة.", exTr: "saami3ni mnee7? fee dawshe.", exEn: "Can you hear me well? It's noisy.", rank: 284,
  }),
  L({
    id: "shami-l285", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "حَاسِس", tr: ["7aasis", "7ases", "haasis"], en: "feeling (physically or intuition)", de: "fühlend / ich hab das Gefühl", pos: "participle", root: "ح-س-س", gender: "m", grammarTag: "active-participle",
    exAr: "حَاسِس حَالِي تَعْبَان شْوَيّ.", exTr: "7aasis 7aali ta3baan shwayy.", exEn: "I'm feeling a bit tired.", rank: 285,
  }),
  L({
    id: "shami-l286", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "مُفَكِّر", tr: ["mfakkir", "mfakker", "mufakkir"], en: "thinking / assuming", de: "denkend / davon ausgehend", pos: "participle", root: "ف-ك-ر", gender: "m", grammarTag: "active-participle",
    exAr: "كِنْت مُفَكِّر إِنَّك جَاي!", exTr: "kint mfakkir innak jaay!", exEn: "I thought you were coming!", rank: 286,
  }),
  L({
    id: "shami-l287", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "نَاسِي", tr: ["naasi", "nasi", "naasee"], en: "forgetting / having forgotten (f: naasye)", de: "vergessen habend", pos: "participle", root: "ن-س-ي", gender: "m", grammarTag: "active-participle",
    exAr: "آسِف، أَنَا نَاسِي اسْمو!", exTr: "aasif, ana naasi ismo!", exEn: "Sorry, I've forgotten his name!", rank: 287,
  }),
  L({
    id: "shami-l288", unitId: "shami-u09", skillId: "shami-u09-s2", kind: "word",
    ar: "لَابِس", tr: ["laabis", "labes", "laabes"], en: "wearing (f: laabse)", de: "tragend / angezogen", pos: "participle", root: "ل-ب-س", gender: "m", grammarTag: "active-participle",
    exAr: "هُوَّ لَابِس جَاكِيت أَسْوَد.", exTr: "huwwe laabis jaakeet aswad.", exEn: "He's wearing a black jacket.", rank: 288,
  }),

  // shami-u09-s3: Feelings & Moods (9)
  L({
    id: "shami-l289", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "مَبْسُوط", tr: ["mabsooT", "mabsout", "mabsut"], en: "happy / glad (f: mabsooTa)", de: "glücklich / froh", pos: "adj", gender: "m",
    exAr: "أَنَا مَبْسُوط كْتِير إِنِّي شِفْتَك.", exTr: "ana mabsooT kteer inni shiftak.", exEn: "I'm really happy I saw you.", rank: 289,
  }),
  L({
    id: "shami-l290", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "زَعْلَان", tr: ["za3laan", "za3lan", "zaalan"], en: "upset / sad / mad at someone", de: "traurig / beleidigt / verärgert", pos: "adj", gender: "m",
    exAr: "لِيش زَعْلَان مِنِّي؟", exTr: "leesh za3laan minni?", exEn: "Why are you upset with me?", rank: 290,
  }),
  L({
    id: "shami-l291", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "تَعْبَان", tr: ["ta3baan", "ta3ban", "tabaan"], en: "tired / exhausted (f: ta3baane)", de: "müde / erschöpft", pos: "adj", gender: "m",
    exAr: "تَعْبَان شْوَيّ بَعْد أُسْبُوع طَوِيل.", exTr: "ta3baan shwayy ba3d usboo3 Taweel.", exEn: "A bit tired after a long week.", rank: 291,
  }),
  L({
    id: "shami-l292", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "مَرِيض", tr: ["mareeD", "marid", "mariiD"], en: "sick / ill (f: mareeDa)", de: "krank", pos: "adj", gender: "m",
    exAr: "مَا إِجَا عَ الشُّغِل لَأَنّو مَرِيض.", exTr: "ma ija 3ash-shughil la2inno mareeD.", exEn: "He didn't come to work because he's sick.", rank: 292,
  }),
  L({
    id: "shami-l293", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "خَايِف", tr: ["khaayif", "5ayef", "khayif"], en: "scared / worried (f: khaayfe)", de: "ängstlich / besorgt", pos: "participle", root: "خ-و-ف", gender: "m",
    exAr: "خَايِف نِتْأَخَّر عَ الْمَوْعِد.", exTr: "khaayif nit2akhkhar 3al-maw3id.", exEn: "I'm worried we'll be late for the appointment.", rank: 293,
  }),
  L({
    id: "shami-l294", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "مُرْتَاح", tr: ["murtaa7", "merta7", "mirtaa7"], en: "comfortable / relieved / at ease", de: "entspannt / erleichtert", pos: "adj", root: "ر-و-ح", gender: "m",
    exAr: "أَنَا كْتِير مُرْتَاح بِهَاد الْمَكَان.", exTr: "ana kteer murtaa7 bhaad il-makaan.", exEn: "I feel really comfortable in this place.", rank: 294,
  }),
  L({
    id: "shami-l295", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "مْتَحَمِّس", tr: ["mta7ammis", "mit7ammes", "muta7ammis"], en: "excited / pumped", de: "begeistert / aufgeregt (positiv)", pos: "adj", gender: "m",
    exAr: "كْتِير مْتَحَمِّس لَسَفَرْتِي!", exTr: "kteer mta7ammis lasafarti!", exEn: "I'm so excited for my trip!", rank: 295,
  }),
  L({
    id: "shami-l296", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "مُعَصِّب", tr: ["m3aSSib", "m3asseb", "mu3aSSib"], en: "angry / stressed / annoyed", de: "genervt / wütend / gestresst", pos: "adj", gender: "m",
    exAr: "رَوِّق، مِش لَازِم تْكُون مُعَصِّب.", exTr: "rawwe2, mish laazim tkoon m3aSSib.", exEn: "Chill, no need to be annoyed.", rank: 296,
  }),
  L({
    id: "shami-l297", unitId: "shami-u09", skillId: "shami-u09-s3", kind: "word",
    ar: "زَهْقَان", tr: ["zah2aan", "zahqan", "zah'aan"], en: "bored / fed up (f: zah2aane)", de: "gelangweilt / genervt", pos: "adj", gender: "m",
    exAr: "زَهْقَان بِالْبَيْت، يَلَّا نِطْلَع!", exTr: "zah2aan bil-bayt, yalla niTla3!", exEn: "I'm bored at home, let's go out!", rank: 297,
  }),

  // shami-u09-s4: Checking In Emotionally (8)
  L({
    id: "shami-l298", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "sentence",
    ar: "مَالَك", tr: ["maalak", "malak", "maalik"], en: "what's wrong with you? (f: maalik)", de: "was ist los mit dir?", pos: "sentence", gender: "m",
    exAr: "مَالَك الْيُوم؟ سَاكِت كْتِير.", exTr: "maalak il-yoom? saakit kteer.", exEn: "What's wrong with you today? You're really quiet.", rank: 298,
  }),
  L({
    id: "shami-l299", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "sentence",
    ar: "شَبَك", tr: ["shabak", "shabik", "shou bak"], en: "what's up with you? (from شُو بِك)", de: "was hast du? / was ist los?", pos: "sentence", gender: "m",
    regionNote: "Signature Beirut/Damascus/Amman contraction of شُو بِك (also شُو مَالَك؟).",
    exAr: "شَبَك يَا رَامِي، كِلّ إِشِي تَمَام؟", exTr: "shabak ya Raami, kill ishi tamaam?", exEn: "What's wrong Rami, is everything okay?", rank: 299,
  }),
  L({
    id: "shami-l300", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "word",
    ar: "سَلَامْتَك", tr: ["salaamtak", "salamtak", "salaamtik"], en: "get well soon / hope you're safe (f: salaamtik)", de: "gute Besserung / alles Gute dir", pos: "greeting",
    notes: "Reply with اللَّه يْسَلِّمَك (m) / اللَّه يْسَلِّمِك (f)!",
    exAr: "سَلَامْتَك، مَا تْشُوف شَرّ!", exTr: "salaamtak, ma tshoof sharr!", exEn: "Get well soon, may you see no harm!", rank: 300,
  }),
  L({
    id: "shami-l301", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "phrase",
    ar: "لَا تِقْلَق", tr: ["la ti2la2", "la teqlaq", "la ti2la2i"], en: "don't worry (f: la ti2la2i)", de: "mach dir keine Sorgen", pos: "sentence",
    exAr: "لَا تِقْلَق، رَح تْظْبُط إِن شَاءَ اللَّه.", exTr: "la ti2la2, ra7 tiZbuT in shaa alla.", exEn: "Don't worry, it'll work out God willing.", rank: 301,
  }),
  L({
    id: "shami-l302", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "word",
    ar: "بَسِيطَة", tr: ["baseeTa", "basita", "baseeTa"], en: "no big deal / easy / it'll pass", de: "halb so wild / Kleinigkeit", pos: "interj",
    exAr: "بَسِيطَة يَا زَلَمِة، مَا تِفَكِّر فِيهَا.", exTr: "baseeTa ya zalame, ma tfakkir feeha.", exEn: "No big deal man, don't stress about it.", rank: 302,
  }),
  L({
    id: "shami-l303", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "word",
    ar: "رَوِّق", tr: ["rawwe2", "rawweq", "rawwe2i"], en: "calm down / chill out (f: rawwe2i)", de: "entspann dich / komm runter", pos: "verb",
    exAr: "رَوِّق، اقْعُد وَاشْرَب كَاسِة شَاي.", exTr: "rawwe2, i23od w ishrab kaaset shaay.", exEn: "Chill, sit down and drink a cup of tea.", rank: 303,
  }),
  L({
    id: "shami-l304", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "phrase",
    ar: "قَلْبِي مَعَك", tr: ["2albi ma3ak", "qalbi ma3ak", "2albi ma3ik"], en: "my heart is with you / I'm rooting for you", de: "ich fühle mit dir / ich drück dir die Daumen", pos: "phrase",
    exAr: "بُكْرَا الْامْتِحَان؟ قَلْبِي مَعَك!", exTr: "bukra il-imti7aan? 2albi ma3ak!", exEn: "Exam tomorrow? I'm rooting for you!", rank: 304,
  }),
  L({
    id: "shami-l305", unitId: "shami-u09", skillId: "shami-u09-s4", kind: "sentence",
    ar: "الْأُمُور تَمَام", tr: ["il-umoor tamaam", "el-omour tamam", "ilumoor tamaam"], en: "things are all good", de: "alles läuft rund", pos: "sentence",
    exAr: "لَا تْخَاف، الْأُمُور تَمَام الْحَمْدُ لِلَّه.", exTr: "la tkhaaf, il-umoor tamaam il-7amdu lillaah.", exEn: "Don't worry, things are going great thank God.", rank: 305,
  }),

  // =========================================================================
  // UNIT 10: Future رَح, Plans & Excuses (33 items)
  // =========================================================================
  // shami-u10-s1: Future رَح Core Chunks (8)
  L({
    id: "shami-l306", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "word",
    ar: "رَح", tr: ["ra7", "rah", "la7"], en: "will / going to (invariant future marker)", de: "werden (unveränderlich)", pos: "particle", grammarTag: "future-ra7",
    regionNote: "Never Fusha سَوْفَ! Damascus/Aleppo also say لَح (la7) or fast حَـ.",
    exAr: "بُكْرَا رَح نِحْكِي أَكْتَر.", exTr: "bukra ra7 ni7ki aktar.", exEn: "Tomorrow we'll talk more.", rank: 306,
  }),
  L({
    id: "shami-l307", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "مَا رَح", tr: ["ma ra7", "mara7", "ma la7"], en: "won't / not going to", de: "werde nicht", pos: "phrase", grammarTag: "negation",
    exAr: "مَا رَح أَقْدَر إِجِي الصُّبْح.", exTr: "ma ra7 a2dar iji iS-Sub7.", exEn: "I won't be able to come in the morning.", rank: 307,
  }),
  L({
    id: "shami-l308", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "رَح رُوح", tr: ["ra7 roo7", "ra7 rou7", "ra7 aroo7"], en: "I'm going to go (no بـ after رَح!)", de: "ich werde gehen", pos: "phrase", grammarTag: "future-ra7",
    exAr: "بَعْد الشُّغِل رَح رُوح عَ الْجِيم.", exTr: "ba3d ish-shughil ra7 roo7 3al-jeem.", exEn: "After work I'm going to hit the gym.", rank: 308,
  }),
  L({
    id: "shami-l309", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "رَح يِيجِي", tr: ["ra7 yeeji", "ra7 yiji", "ra7 yeji"], en: "he will come / he's coming", de: "er wird kommen", pos: "phrase", grammarTag: "future-ra7",
    exAr: "طَارِق قَال رَح يِيجِي بَعْد شْوَيّ.", exTr: "Taari2 2aal ra7 yeeji ba3d shwayy.", exEn: "Tarek said he'll come in a bit.", rank: 309,
  }),
  L({
    id: "shami-l310", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "رَح نْشُوف", tr: ["ra7 nshoof", "ra7 nshouf", "ra7 nchuf"], en: "we'll see", de: "wir werden sehen / schauen wir mal", pos: "phrase", grammarTag: "future-ra7",
    exAr: "رَح نْشُوف كِيف الْجَوّ بُكْرَا.", exTr: "ra7 nshoof keef il-jaww bukra.", exEn: "We'll see how the weather is tomorrow.", rank: 310,
  }),
  L({
    id: "shami-l311", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "رَح قُلَّك", tr: ["ra7 2ullak", "ra7 qullak", "ra7 2ullik"], en: "I'm going to tell you", de: "ich sage dir gleich / werde dir sagen", pos: "phrase", grammarTag: "future-ra7",
    exAr: "اقْعُد، رَح قُلَّك شُو صَار!", exTr: "i23od, ra7 2ullak shu Saar!", exEn: "Sit down, I'll tell you what happened!", rank: 311,
  }),
  L({
    id: "shami-l312", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "phrase",
    ar: "بْدُون شَكّ", tr: ["bdoon shakk", "bdoun shakk", "bidoon shakk"], en: "without a doubt", de: "ohne Zweifel", pos: "adv",
    exAr: "بْدُون شَكّ رَح تِحِبّ هَاد الْمَطْعَم.", exTr: "bdoon shakk ra7 t7ibb haad il-maT3am.", exEn: "Without a doubt you'll love this restaurant.", rank: 312,
  }),
  L({
    id: "shami-l313", unitId: "shami-u10", skillId: "shami-u10-s1", kind: "word",
    ar: "قَرِيباً", tr: ["2areeban", "qareeban", "ariban"], en: "soon", de: "bald", pos: "adv",
    exAr: "بْشُوفَك قَرِيباً إِن شَاءَ اللَّه!", exTr: "bshoofak 2areeban in shaa alla!", exEn: "See you soon, God willing!", rank: 313,
  }),

  // shami-u10-s2: Plans & Invitations (9)
  L({
    id: "shami-l314", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "word",
    ar: "عَازْمَك", tr: ["3aazmak", "3azmak", "3aazmik"], en: "it's my treat / I'm inviting you", de: "ich lade dich ein", pos: "participle", gender: "m",
    exAr: "الْيُوم أَنَا عَازْمَك عَ الْعَشَا!", exTr: "il-yoom ana 3aazmak 3al-3asha!", exEn: "Today dinner is on me!", rank: 314,
  }),
  L({
    id: "shami-l315", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "sentence",
    ar: "نِطْلَع", tr: ["niTla3", "nitla3", "neTla3"], en: "shall we go out?", de: "wollen wir rausgehen?", pos: "sentence",
    exAr: "فَاضِي الْمَسَا؟ نِطْلَع نِتْغَدَّى؟", exTr: "faaDi il-masa? niTla3 nitghadda?", exEn: "Free tonight? Shall we go out to eat?", rank: 315,
  }),
  L({
    id: "shami-l316", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "phrase",
    ar: "بِالْوِيك إِنْد", tr: ["bil-week end", "bil-weekend", "bel-weekend"], en: "on the weekend", de: "am Wochenende", pos: "adv",
    notes: "Super authentic urban Shami code-switch (used everywhere alongside عُطْلِة نِهَايِة الْأُسْبُوع).",
    exAr: "شُو خِطَطَك بِالْوِيك إِنْد؟", exTr: "shu khiTaTak bil-week end?", exEn: "What are your plans for the weekend?", rank: 316,
  }),
  L({
    id: "shami-l317", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "phrase",
    ar: "بَعْد بُكْرَا", tr: ["ba3d bukra", "ba3d bokra", "ba3dbukra"], en: "the day after tomorrow", de: "übermorgen", pos: "adv",
    exAr: "بَعْد بُكْرَا رَح نِقْعُد بِالْكِافِيه.", exTr: "ba3d bukra ra7 ni23od bil-kafeeh.", exEn: "The day after tomorrow we'll hang out at the café.", rank: 317,
  }),
  L({
    id: "shami-l318", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "sentence",
    ar: "بِيظْبُط مَعَك", tr: ["byuZbuT ma3ak", "byozbot ma3ak", "bizbuT ma3ik"], en: "does that work for you?", de: "passt dir das?", pos: "sentence",
    exAr: "الْجُمْعَة الْمَسَا، بِيظْبُط مَعَك؟", exTr: "il-jum3a il-masa, byuZbuT ma3ak?", exEn: "Friday evening, does that work for you?", rank: 318,
  }),
  L({
    id: "shami-l319", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "word",
    ar: "بِيِنَاسِبْنِي", tr: ["bynaasibni", "binasebni", "byinasibni"], en: "it suits me / works for me", de: "das passt mir gut", pos: "verb",
    exAr: "آهْ، بَعْد بُكْرَا بِيِنَاسِبْنِي كْتِير!", exTr: "aah, ba3d bukra bynaasibni kteer!", exEn: "Yeah, the day after tomorrow works great for me!", rank: 319,
  }),
  L({
    id: "shami-l320", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "word",
    ar: "اتَّفَقْنَا", tr: ["ittafa2na", "ittafaqna", "etafa2na"], en: "deal! / agreed!", de: "abgemacht!", pos: "interj",
    exAr: "خَلَاص اتَّفَقْنَا، بْشُوفَك بُكْرَا!", exTr: "khalaaS ittafa2na, bshoofak bukra!", exEn: "Alright deal, see you tomorrow!", rank: 320,
  }),
  L({
    id: "shami-l321", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "phrase",
    ar: "خَلِّينَا نْشُوف", tr: ["khalleena nshoof", "5alleena nshouf", "khaleena nshuf"], en: "let's see / let's play it by ear", de: "schauen wir mal", pos: "phrase",
    exAr: "مَا بَعْرِف إِيمْتَى بْخَلِّص، خَلِّينَا نْشُوف.", exTr: "ma ba3rif eemta bkhalliS, khalleena nshoof.", exEn: "I don't know when I'll finish, let's see.", rank: 321,
  }),
  L({
    id: "shami-l322", unitId: "shami-u10", skillId: "shami-u10-s2", kind: "phrase",
    ar: "عَلَى خِير", tr: ["3ala kheer", "3ala khair", "ala 5eer"], en: "see you well / wishing good ahead", de: "bis dann / alles Gute", pos: "greeting",
    exAr: "يَلَّا، بْنِلْتِقِي عَلَى خِير!", exTr: "yalla, bnilte2i 3ala kheer!", exEn: "Alright, we'll meet up soon!", rank: 322,
  }),

  // shami-u10-s3: Soft Refusals & Rainchecks (8)
  L({
    id: "shami-l323", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "word",
    ar: "مُرْتَبِط", tr: ["murtabiT", "mortabet", "mirtabiT"], en: "tied up / committed / have plans", de: "schon verplant / gebunden", pos: "adj", gender: "m",
    exAr: "الْيُوم أَنَا مُرْتَبِط مَع الْأَهِل.", exTr: "il-yoom ana murtabiT ma3 il-ahil.", exEn: "Today I already have plans with family.", rank: 323,
  }),
  L({
    id: "shami-l324", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "phrase",
    ar: "مَرَّة تَانْيِة", tr: ["marra taanye", "marra tanye", "mara taanya"], en: "another time / next time", de: "ein anderes Mal / nächstes Mal", pos: "adv",
    exAr: "مَا بَقْدَر الْيُوم، مَرَّة تَانْيِة إِن شَاءَ اللَّه.", exTr: "ma ba2dar il-yoom, marra taanye in shaa alla.", exEn: "I can't today, next time God willing.", rank: 324,
  }),
  L({
    id: "shami-l325", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "phrase",
    ar: "خَلِّيهَا لَبَعْدِين", tr: ["khalleeha laba3deen", "5alleeha laba3dein", "khaleeha ba3deen"], en: "let's leave it for later", de: "verschieben wir es auf später", pos: "sentence",
    exAr: "الْجَوّ مَطَر، خَلِّيهَا لَبَعْدِين.", exTr: "il-jaww maTar, khalleeha laba3deen.", exEn: "It's rainy out, let's leave it for later.", rank: 325,
  }),
  L({
    id: "shami-l326", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "phrase",
    ar: "الْجُمُعَة الْجَاي", tr: ["il-jum3a il-jaay", "el-jom3a el-jay", "iljim3a iljaay"], en: "next Friday / next week", de: "nächsten Freitag / nächste Woche", pos: "adv",
    regionNote: "In Beirut/Damascus الْجُمُعَة often means 'the week' too!",
    exAr: "رَح نْشُوف بَعْض الْجُمُعَة الْجَاي.", exTr: "ra7 nshoof ba3D il-jum3a il-jaay.", exEn: "We'll see each other next Friday.", rank: 326,
  }),
  L({
    id: "shami-l327", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "phrase",
    ar: "بَلَا إِحْرَاج", tr: ["bla i7raaj", "bala e7raj", "bla ihraaj"], en: "no awkwardness / no pressure", de: "kein Druck / ohne Umstände", pos: "phrase",
    exAr: "بَلَا إِحْرَاج، إِذَا تَعْبَان ارْتَاح!", exTr: "bla i7raaj, iza ta3baan irtaa7!", exEn: "No pressure at all, if you're tired just rest!", rank: 327,
  }),
  L({
    id: "shami-l328", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "word",
    ar: "يَارَيْت", tr: ["ya rayt", "ya reit", "yareet"], en: "I wish! / if only!", de: "ich wünschte! / wäre schön!", pos: "interj",
    exAr: "يَارَيْت فِينِي إِجِي، بَسّ مَسَافِر!", exTr: "ya rayt feeni iji, bas msaafir!", exEn: "I wish I could come, but I'm traveling!", rank: 328,
  }),
  L({
    id: "shami-l329", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "phrase",
    ar: "إِن شَاءَ اللَّه", tr: ["in shaa alla", "inshallah", "nshalla"], en: "God willing / hopefully", de: "hoffentlich / so Gott will", pos: "phrase",
    notes: "Expresses sincere hope AND gently softens tentative plans.",
    exAr: "إِن شَاءَ اللَّه مْنِلْتِقِي قَرِيباً.", exTr: "in shaa alla bnilte2i 2areeban.", exEn: "Hopefully we'll meet up soon.", rank: 329,
  }),
  L({
    id: "shami-l330", unitId: "shami-u10", skillId: "shami-u10-s3", kind: "word",
    ar: "مَعْلِش", tr: ["ma3lish", "ma3lesh", "ma3leesh"], en: "it's okay / sorry / never mind", de: "macht nichts / tut mir leid", pos: "interj",
    exAr: "مَعْلِش، مَا بْتِفْرِق، بُكْرَا أَحْسَن.", exTr: "ma3lish, ma btifri2, bukra a7san.", exEn: "No worries, it doesn't matter, tomorrow's better.", rank: 330,
  }),

  // shami-u10-s4: Weather & Seasons (8)
  L({
    id: "shami-l331", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "الْجَوّ", tr: ["il-jaww", "el-jaw", "ilgaww"], en: "the weather / the vibe", de: "das Wetter / die Stimmung", pos: "noun", gender: "m",
    notes: "Also describes atmosphere: الْجَوّ بِالْكَافِيه رَائِع ('the vibe is awesome').",
    exAr: "الْجَوّ الْيُوم حِلُو كْتِير!", exTr: "il-jaww il-yoom 7ilu kteer!", exEn: "The weather today is really nice!", rank: 331,
  }),
  L({
    id: "shami-l332", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "شُوب", tr: ["shoob", "shoub", "chob"], en: "hot weather / heat", de: "Hitze / heiß (Wetter)", pos: "noun", gender: "m",
    regionNote: "Classic Levantine word — never Algeria's سْخَانَة.",
    exAr: "الدِّنْيَا شُوب كْتِير بِالصَّيْف!", exTr: "id-dinya shoob kteer biS-Sayf!", exEn: "It's super hot out in summer!", rank: 332,
  }),
  L({
    id: "shami-l333", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "بَرْد", tr: ["bard", "bared", "baard"], en: "cold weather / cold", de: "Kälte / kalt (Wetter)", pos: "noun", gender: "m",
    exAr: "خُد جَاكِيت، فِيه بَرْد بَرَّا.", exTr: "khod jaakeet, fee bard barra.", exEn: "Take a jacket, it's cold outside.", rank: 333,
  }),
  L({
    id: "shami-l334", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "شِتَا", tr: ["shita", "sheta", "chita"], en: "winter (also rain in Beirut/Damascus)", de: "Winter (auch Regen)", pos: "noun", gender: "m",
    exAr: "بِالشِّتَا الدِّنْيَا بِتْبَرِّد بَكِّير.", exTr: "bish-shita id-dinya bitbarrid bakkeer.", exEn: "In winter it gets cold early.", rank: 334,
  }),
  L({
    id: "shami-l335", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "صَيْف", tr: ["Sayf", "seif", "Saif"], en: "summer", de: "Sommer", pos: "noun", gender: "m",
    exAr: "بْحِبّ لَيَالِي الصَّيْف عَ الْبَلْكُون.", exTr: "b7ibb layaali iS-Sayf 3al-balkoon.", exEn: "I love summer nights on the balcony.", rank: 335,
  }),
  L({
    id: "shami-l336", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "مَطَر", tr: ["maTar", "matar", "maTaar"], en: "rain", de: "Regen", pos: "noun", gender: "m",
    exAr: "فِيه مَطَر بُكْرَا، خُد شَمْسِيِّة!", exTr: "fee maTar bukra, khod shamsiyye!", exEn: "There's rain tomorrow, take an umbrella!", rank: 336,
  }),
  L({
    id: "shami-l337", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "شَمْس", tr: ["shams", "chems", "shamis"], en: "sun (feminine)", de: "Sonne", pos: "noun", gender: "f",
    exAr: "الشَّمْس قَوِيِّة الْيُوم الصُّبْح.", exTr: "ish-shams 2awiyye il-yoom iS-Sub7.", exEn: "The sun is strong this morning.", rank: 337,
  }),
  L({
    id: "shami-l338", unitId: "shami-u10", skillId: "shami-u10-s4", kind: "word",
    ar: "هَوَا", tr: ["hawa", "hawaa", "hwa"], en: "wind / breeze / air", de: "Luft / Wind / Brise", pos: "noun", gender: "m",
    exAr: "فِيه هَوَا لَطِيف الْمَسَا!", exTr: "fee hawa laTeef il-masa!", exEn: "There's a nice breeze this evening!", rank: 338,
  }),

  // =========================================================================
  // UNIT 11: Connectors & Connected Speech (33 items)
  // =========================================================================
  // shami-u11-s1: Reasoning & Contrast Connectors (9)
  L({
    id: "shami-l339", unitId: "shami-u00", skillId: "shami-u00-s4", kind: "word",
    ar: "بَسّ", tr: ["bas", "bass", "bess"], en: "but / only / just", de: "aber / nur / bloß", lit: "only / but", pos: "conj", grammarTag: "connector",
    exAr: "أَنَا وَإِنْتَ بَسّ فِي الْبَيْت.", exTr: "ana w enta bas fil-bayt.", exEn: "Just me and you at home.", rank: 22,
  }),
  L({
    id: "shami-l340", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "لَأَنّو", tr: ["la2inno", "la2enno", "laanno"], en: "because", de: "weil", pos: "conj", grammarTag: "connector",
    notes: "Freezes comfortably on -o in fast speech, or agrees (لَأَنِّي / لَأَنَّها).",
    exAr: "نِمْت بَكِّير لَأَنّو كِنْت مَرِيض.", exTr: "nimt bakkeer la2inno kint mareeD.", exEn: "I slept early because I was sick.", rank: 340,
  }),
  L({
    id: "shami-l341", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "عَشَان", tr: ["3ashaan", "3ashan", "aashaan"], en: "in order to / so that / because of", de: "damit / um ... zu / wegen", pos: "conj", grammarTag: "connector",
    regionNote: "Amman/Palestine favor عَشَان; Beirut/Damascus favor مِشَان (both universally understood!).",
    exAr: "عَم بِدْرُس عَشَان أَحْكِي مَعَك أَسْهَل.", exTr: "3am badrus 3ashaan a7ki ma3ak ashal.", exEn: "I'm studying so I can talk with you more easily.", rank: 341,
  }),
  L({
    id: "shami-l342", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "مِشَان", tr: ["mishaan", "mishan", "mchaan"], en: "for / in order to (Damascus/Beirut)", de: "für / damit (Beirut/Damaskus)", pos: "conj", grammarTag: "connector",
    exAr: "جِبْت الْقَهْوَة مِشَانَك!", exTr: "jibt il-2ahwe mishaanak!", exEn: "I brought the coffee for you!", rank: 342,
  }),
  L({
    id: "shami-l343", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "phrase",
    ar: "مَعَ إِنّو", tr: ["ma3 inno", "ma3 enno", "ma3inno"], en: "even though / although", de: "obwohl", pos: "conj", grammarTag: "connector",
    exAr: "طْلِعْنَا، مَعَ إِنّو الدِّنْيَا بَرْد!", exTr: "Tli3na, ma3 inno id-dinya bard!", exEn: "We went out, even though it's cold out!", rank: 343,
  }),
  L({
    id: "shami-l344", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "إِذَا", tr: ["iza", "idha", "eza"], en: "if", de: "wenn / falls", pos: "conj", grammarTag: "connector",
    exAr: "إِذَا فَاضِي، خَبِّرْنِي!", exTr: "iza faaDi, khabbirni!", exEn: "If you're free, let me know!", rank: 344,
  }),
  L({
    id: "shami-l345", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "لَمَّا", tr: ["lamma", "lama", "lammaa"], en: "when (subordinating)", de: "wenn / als (Nebensatz)", pos: "conj", grammarTag: "connector",
    notes: "Never Fusha عِنْدَمَا. For question 'when?' use إِيمْتَى.",
    exAr: "بَحْكِيك لَمَّا أُوصَل عَ الْبَيْت.", exTr: "ba7keek lamma ooSal 3al-bayt.", exEn: "I'll call you when I get home.", rank: 345,
  }),
  L({
    id: "shami-l346", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "يَلِّي", tr: ["yalli", "illi", "elli"], en: "who / that / which (invariant relative)", de: "der/die/das (alle Relativpronomen!)", pos: "pronoun", grammarTag: "relative-yalli",
    notes: "Replaces German der/die/das/den/dem AND Fusha الَّذِي/الَّتِي in ONE single word!",
    exAr: "هَاد هُوَّ الْمَقْهَى يَلِّي قِلْتْلَك عَنّو.", exTr: "haad huwwe il-ma2ha yalli 2iltlak 3anno.", exEn: "This is the café that I told you about.", rank: 346,
  }),
  L({
    id: "shami-l347", unitId: "shami-u11", skillId: "shami-u11-s1", kind: "word",
    ar: "أَوْ", tr: ["aw", "ow", "2aw"], en: "or (statements)", de: "oder", pos: "conj",
    notes: "In 'either... or?' questions, Shami prefers وَلَّا (walla).",
    exAr: "بِنْشُوف بُكْرَا أَوْ بَعْد بُكْرَا.", exTr: "bnshoof bukra aw ba3d bukra.", exEn: "We'll see tomorrow or the day after.", rank: 347,
  }),

  // shami-u11-s2: Flow & Sequence Glue (8)
  L({
    id: "shami-l348", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "يَعْنِي", tr: ["ya3ni", "yani", "ya3nee"], en: "I mean / like / so / sort of", de: "ich meine / also / quasi", pos: "particle",
    notes: "The #1 Levantine conversation lubricant — buys you thinking time naturally!",
    exAr: "يَعْنِي، الْفِكْرَة حِلْوِة بَسّ بِدَّهَا وَقْت.", exTr: "ya3ni, il-fikra 7ilwe bas biddha wa2t.", exEn: "I mean, the idea is nice, it just needs time.", rank: 348,
  }),
  L({
    id: "shami-l349", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "كَمَان", tr: ["kamaan", "kaman", "kmaann"], en: "also / too / more", de: "auch / noch / dazu", pos: "adv",
    notes: "Replaces Fusha أَيْضاً completely.",
    exAr: "بِدِّي كَمَان كَاسِة مَيّ لَوْ سَمَحْت.", exTr: "biddi kamaan kaaset mayy law sama7t.", exEn: "I'd also like another glass of water, please.", rank: 349,
  }),
  L({
    id: "shami-l350", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "بَعْدِين", tr: ["ba3deen", "ba3dein", "ba3din"], en: "later / then / afterwards", de: "später / danach", pos: "adv",
    exAr: "مَشْغُول هَلَّق، بَحْكِيك بَعْدِين.", exTr: "mashghool halla2, ba7keek ba3deen.", exEn: "Busy right now, I'll talk to you later.", rank: 350,
  }),
  L({
    id: "shami-l351", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "phrase",
    ar: "قَبْل مَا", tr: ["2abl ma", "qabl ma", "abl ma"], en: "before (+ verb)", de: "bevor (+ Verb)", pos: "conj", grammarTag: "connector",
    exAr: "بْعِتْلِي مَسِج قَبْل مَا تِطْلَع.", exTr: "ib3atli masij 2abl ma tiTla3.", exEn: "Send me a text before you leave.", rank: 351,
  }),
  L({
    id: "shami-l352", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "phrase",
    ar: "بَعْد مَا", tr: ["ba3d ma", "baad ma", "ba3dma"], en: "after (+ verb)", de: "nachdem (+ Verb)", pos: "conj", grammarTag: "connector",
    exAr: "بَعْد مَا نْخَلِّص، مْنِشْرَب شَاي.", exTr: "ba3d ma nkhalliS, mnishrab shaay.", exEn: "After we finish, we'll drink tea.", rank: 352,
  }),
  L({
    id: "shami-l353", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "حَتَّى", tr: ["7atta", "hatta", "7ata"], en: "even / until / so that", de: "sogar / bis / damit", pos: "conj",
    exAr: "حَتَّى لَوْ فِيه مَطَر، رَح رُوح!", exTr: "7atta law fee maTar, ra7 roo7!", exEn: "Even if it rains, I'm going!", rank: 353,
  }),
  L({
    id: "shami-l354", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "وَلَّا", tr: ["walla", "wella", "wla"], en: "or (in questions)", de: "oder (in Fragen)", pos: "conj",
    notes: "Careful: وَاللَّه (wallah) = 'I swear/really', وَلَّا (walla) = 'or?'.",
    exAr: "بْتِشْرَب قَهْوَة وَلَّا شَاي؟", exTr: "btishrab 2ahwe walla shaay?", exEn: "Are you drinking coffee or tea?", rank: 354,
  }),
  L({
    id: "shami-l355", unitId: "shami-u11", skillId: "shami-u11-s2", kind: "word",
    ar: "الْمُهِمّ", tr: ["il-muhimm", "el-mohemm", "ilmuhim"], en: "anyway / the main thing is", de: "jedenfalls / Hauptsache", pos: "adv",
    exAr: "الْمُهِمّ إِنَّك وَصَلْت بِالسَّلَامِة!", exTr: "il-muhimm innak waSalt bis-salaame!", exEn: "Anyway, the main thing is you arrived safely!", rank: 355,
  }),

  // shami-u11-s3: Natural Reactions & Fillers (8)
  L({
    id: "shami-l356", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "وَاللَّه", tr: ["walla", "wallah", "wallahi"], en: "really? / seriously? / honestly!", de: "echt? / ehrlich?", pos: "interj",
    exAr: "وَاللَّه؟ مَا كِنْت عَارِف!", exTr: "walla? ma kint 3aarif!", exEn: "Really? I didn't know!", rank: 356,
  }),
  L({
    id: "shami-l357", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "عَنْجَدّ", tr: ["3anjadd", "3an jad", "anjad"], en: "for real? / seriously?", de: "im Ernst? / wirklich?", pos: "interj",
    exAr: "عَنْجَدّ بِدَّك تِنْقِل عَ بَيْرُوت؟", exTr: "3anjadd biddak tin2il 3a bayroot?", exEn: "For real, you're moving to Beirut?", rank: 357,
  }),
  L({
    id: "shami-l358", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "مَظْبُوط", tr: ["maZbooT", "mazbout", "maDbooT"], en: "exact / right / true", de: "stimmt genau / richtig", pos: "adj",
    exAr: "مَظْبُوط، هِيك قَالو بِالْخَبَر.", exTr: "maZbooT, heek 2aalu bil-khabar.", exEn: "Right, that's what they said on the news.", rank: 358,
  }),
  L({
    id: "shami-l359", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "صَحّ", tr: ["sa77", "sa7", "Sa77"], en: "right? / correct / true", de: "stimmt / richtig", pos: "interj",
    exAr: "إِنْتَ مِن بَرْلِين، صَحّ؟", exTr: "enta min barleen, sa77?", exEn: "You're from Berlin, right?", rank: 359,
  }),
  L({
    id: "shami-l360", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "مَعْقُول", tr: ["ma32ool", "ma3qoul", "ma3'ool"], en: "no way! / is that possible?", de: "echt jetzt? / gibt's doch nicht!", pos: "interj",
    exAr: "مَعْقُول خَلَّصو كِلّ الْفَلَافِل؟!", exTr: "ma32ool khallaSu kill il-falaafil?!", exEn: "No way they ran out of all the falafel?!", rank: 360,
  }),
  L({
    id: "shami-l361", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "يَلَّا", tr: ["yalla", "yallah", "yala"], en: "come on! / let's go! / alright!", de: "los! / komm! / na gut!", pos: "interj",
    exAr: "يَلَّا، الْبَاص عَم بْيِيجِي!", exTr: "yalla, il-baaS 3am byeeji!", exEn: "Come on, the bus is coming!", rank: 361,
  }),
  L({
    id: "shami-l362", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "word",
    ar: "خَلَاص", tr: ["khalaaS", "5alas", "khalas"], en: "enough / done / okay settled!", de: "schon gut / fertig / abgemacht!", pos: "interj",
    exAr: "خَلَاص، لَا تِقْلَق، أَنَا بِعْمِلْهَا.", exTr: "khalaaS, la ti2la2, ana bi3milha.", exEn: "Okay settled, don't worry, I'll do it.", rank: 362,
  }),
  L({
    id: "shami-l363", unitId: "shami-u11", skillId: "shami-u11-s3", kind: "phrase",
    ar: "طَيِّب مَاشِي", tr: ["Tayyib maashi", "tayyeb mashi", "Tayib maashi"], en: "alright, sounds good / okay deal", de: "okay, alles klar", pos: "phrase",
    exAr: "طَيِّب مَاشِي، بْشُوفَك بَعْدِين.", exTr: "Tayyib maashi, bshoofak ba3deen.", exEn: "Alright cool, see you later.", rank: 363,
  }),

  // shami-u11-s4: Opinions & Softening (8)
  L({
    id: "shami-l364", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "بْرَأْيِي", tr: ["bra2yi", "bira2yi", "bra'yi"], en: "in my opinion", de: "meiner Meinung nach", pos: "phrase",
    exAr: "بْرَأْيِي هَاد الْحَلّ أَسْهَل.", exTr: "bra2yi haad il-7all ashal.", exEn: "In my opinion this solution is easier.", rank: 364,
  }),
  L({
    id: "shami-l365", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "بْصَرَاحَة", tr: ["bSaraa7a", "bsara7a", "biSaraa7a"], en: "honestly / frankly", de: "ehrlich gesagt", pos: "adv",
    exAr: "بْصَرَاحَة، مَا حَبِّيت الْفِيلْم كْتِير.", exTr: "bSaraa7a, ma 7abbeet il-feelm kteer.", exEn: "Honestly, I didn't like the movie much.", rank: 365,
  }),
  L({
    id: "shami-l366", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "الْفِكْرَة", tr: ["il-fikra", "el-fekra", "ilfikra"], en: "the idea", de: "die Idee", pos: "noun", gender: "f",
    exAr: "الْفِكْرَة حِلْوِة، خَلِّينَا نْجَرِّبْهَا.", exTr: "il-fikra 7ilwe, khalleena njarribha.", exEn: "The idea is nice, let's try it.", rank: 366,
  }),
  L({
    id: "shami-l367", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "حَسَب", tr: ["7asab", "hasab", "7seb"], en: "it depends / according to", de: "je nachdem / laut", pos: "prep",
    exAr: "حَسَب الْوَقْت وَالْجَوّ!", exTr: "7asab il-wa2t wil-jaww!", exEn: "Depends on the time and the weather!", rank: 367,
  }),
  L({
    id: "shami-l368", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "تَقْرِيباً", tr: ["ta2reeban", "taqreeban", "ta2riban"], en: "approximately / almost", de: "ungefähr / fast", pos: "adv",
    exAr: "تَقْرِيباً خَلَّصْت الشُّغِل.", exTr: "ta2reeban khallaSt ish-shughil.", exEn: "I'm almost done with work.", rank: 368,
  }),
  L({
    id: "shami-l369", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "الظَّاهِر", tr: ["iZ-Zaahir", "ed-daher", "izZaahir"], en: "apparently / looks like", de: "scheinbar / offenbar", pos: "adv",
    exAr: "الظَّاهِر رَح تْشَتِّي الْيُوم.", exTr: "iZ-Zaahir ra7 tshatti il-yoom.", exEn: "Looks like it's going to rain today.", rank: 369,
  }),
  L({
    id: "shami-l370", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "phrase",
    ar: "مِش مُهِمّ", tr: ["mish muhimm", "mesh mohem", "mo muhim"], en: "not important / never mind", de: "egal / nicht wichtig", pos: "phrase",
    exAr: "مِش مُهِمّ، مَا تْضَيِّع وَقْتَك عَلِيهَا.", exTr: "mish muhimm, ma TDayyi3 wa2tak 3aleeha.", exEn: "Never mind, don't waste your time on it.", rank: 370,
  }),
  L({
    id: "shami-l371", unitId: "shami-u11", skillId: "shami-u11-s4", kind: "word",
    ar: "يُمْكِن", tr: ["yumkin", "yemken", "yimkin"], en: "maybe / perhaps", de: "vielleicht", pos: "adv",
    exAr: "يُمْكِن أَتَأَخَّر شْوَيّ، مَا بِعْرِف.", exTr: "yumkin at2akhkhar shwayy, ma ba3rif.", exEn: "Maybe I'll be a little late, I don't know.", rank: 371,
  }),

  // =========================================================================
  // UNIT 12: Real WhatsApp, Health & City Capstone (33 items)
  // =========================================================================
  // shami-u12-s1: Real WhatsApp Texting (8)
  L({
    id: "shami-l372", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "word",
    ar: "طَمِّنِّي", tr: ["Tamminni", "tammenni", "Tammnni"], en: "let me know you're okay / keep me posted", de: "meld dich / sag Bescheid ob alles gut ist", pos: "verb", register: "whatsapp",
    exAr: "لَمَّا تُوصَل طَمِّنِّي!", exTr: "lamma tooSal Tamminni!", exEn: "Let me know when you arrive safely!", rank: 372,
  }),
  L({
    id: "shami-l373", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "word",
    ar: "بِكَلِّمَك", tr: ["bakallimak", "bkallmak", "bakallimik"], en: "I'll call you (f: bakallimik)", de: "ich rufe dich an", pos: "verb", register: "whatsapp",
    exAr: "بَعْد الِاجْتِمَاع بِكَلِّمَك.", exTr: "ba3d il-ijtimaa3 bakallimak.", exEn: "After the meeting I'll call you.", rank: 373,
  }),
  L({
    id: "shami-l374", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "phrase",
    ar: "لَمَّا تِفْضَى", tr: ["lamma tifDa", "lama tefda", "lamma tifDi"], en: "when you're free", de: "wenn du Zeit hast", pos: "phrase", register: "whatsapp",
    exAr: "ابْعَتْلِي رِسَالِة لَمَّا تِفْضَى.", exTr: "ib3atli risaale lamma tifDa.", exEn: "Send me a message when you're free.", rank: 374,
  }),
  L({
    id: "shami-l375", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "phrase",
    ar: "مَا انْتَبَهْت", tr: ["ma intabaht", "ma ntabaht", "mantabaht"], en: "I didn't notice / missed it", de: "hab's nicht bemerkt / übersehen", pos: "sentence", register: "whatsapp",
    exAr: "آسِف، مَا انْتَبَهْت عَ الْمَسِج!", exTr: "aasif, ma intabaht 3al-masij!", exEn: "Sorry, I didn't notice the message!", rank: 375,
  }),
  L({
    id: "shami-l376", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "sentence",
    ar: "وَيْنَك إِنْتَ", tr: ["weenak enta", "weinak inte", "winak enta"], en: "where are you? (texting classic)", de: "wo steckst du?", pos: "sentence", register: "whatsapp",
    exAr: "وَيْنَك إِنْتَ؟ إِحْنَا بِالْكِافِيه!", exTr: "weenak enta? e7na bil-kafeeh!", exEn: "Where are you? We're at the café!", rank: 376,
  }),
  L({
    id: "shami-l377", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "phrase",
    ar: "يَا زَلَمِة", tr: ["ya zalame", "ya zalameh", "yazalame"], en: "man / dude / bro", de: "Alter / Mann / Kollege", pos: "interj", register: "whatsapp",
    notes: "Affectionate, universal Levantine filler between friends (never offensive in warm tone).",
    exAr: "يَا زَلَمِة، صَارْلِي زَمَان مَا شِفْتَك!", exTr: "ya zalame, Saarli zamaan ma shiftak!", exEn: "Dude, it's been ages since I saw you!", rank: 377,
  }),
  L({
    id: "shami-l378", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "word",
    ar: "رَنَّيْتْلَك", tr: ["rannaytlak", "ranneitlak", "rannaytlik"], en: "I rang you / called you", de: "ich habe bei dir durchgeklingelt", pos: "verb", register: "whatsapp",
    exAr: "رَنَّيْتْلَك وَمَا رَدِّيت، كُلّ إِشِي تَمَام؟", exTr: "rannaytlak w ma raddeet, kill ishi tamaam?", exEn: "I called you and you didn't answer, everything okay?", rank: 378,
  }),
  L({
    id: "shami-l379", unitId: "shami-u12", skillId: "shami-u12-s1", kind: "word",
    ar: "وَصَلْت", tr: ["waSalt", "wselt", "wasalt"], en: "I arrived / got here", de: "ich bin angekommen", pos: "verb", root: "و-ص-ل", register: "whatsapp",
    exAr: "هَلَّق وَصَلْت عَ الْبَيْت!", exTr: "halla2 waSalt 3al-bayt!", exEn: "Just got home now!", rank: 379,
  }),

  // shami-u12-s2: Pharmacy, Doctor & Body (9)
  L({
    id: "shami-l380", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "صَيْدَلِيِّة", tr: ["Saydaliyye", "saydaliye", "Saydaliya"], en: "pharmacy", de: "Apotheke", pos: "noun", gender: "f",
    exAr: "وِين أَقْرَب صَيْدَلِيِّة هُون؟", exTr: "ween a2rab Saydaliyye hoon?", exEn: "Where's the nearest pharmacy here?", rank: 380,
  }),
  L({
    id: "shami-l381", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "دُكْتُور", tr: ["duktoor", "doktor", "doctoor"], en: "doctor (also polite title for pharmacist)", de: "Arzt / Doktor", pos: "noun", gender: "m",
    exAr: "لَازِم شُوف الدُّكْتُور الْيُوم.", exTr: "laazim shoof id-duktoor il-yoom.", exEn: "I need to see the doctor today.", rank: 381,
  }),
  L({
    id: "shami-l382", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "دَوَا", tr: ["dawa", "dawaa", "dwa"], en: "medicine / medication", de: "Medikament / Medizin", pos: "noun", gender: "m",
    exAr: "فِيه دَوَا لَلْحَرَارَة؟", exTr: "fee dawa lal-7araara?", exEn: "Is there medicine for fever?", rank: 382,
  }),
  L({
    id: "shami-l383", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "رَاسِي", tr: ["raasi", "rasi", "raasee"], en: "my head", de: "mein Kopf", pos: "noun", gender: "m",
    exAr: "رَاسِي بْيُوجَعْنِي مِن الصُّبْح.", exTr: "raasi byooja3ni min iS-Sub7.", exEn: "My head has hurt since morning.", rank: 383,
  }),
  L({
    id: "shami-l384", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "بَطْنِي", tr: ["baTni", "batni", "baTnee"], en: "my stomach / belly", de: "mein Bauch", pos: "noun", gender: "m",
    exAr: "بَطْنِي بْيُوجَعْنِي بَعْد الْأَكِل.", exTr: "baTni byooja3ni ba3d il-akil.", exEn: "My stomach hurts after eating.", rank: 384,
  }),
  L({
    id: "shami-l385", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "حَلْقِي", tr: ["7al2i", "7alqi", "hal2i"], en: "my throat", de: "mein Hals / Rachen", pos: "noun", gender: "m",
    exAr: "حَلْقِي بْيُوجَعْنِي، بِدِّي شَاي سُخْن.", exTr: "7al2i byooja3ni, biddi shaay sukhn.", exEn: "My throat hurts, I need hot tea.", rank: 385,
  }),
  L({
    id: "shami-l386", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "حَرَارَة", tr: ["7araara", "7arara", "haraara"], en: "fever / temperature / heat", de: "Fieber / Temperatur", pos: "noun", gender: "f",
    exAr: "حَاسِس عِنْدِي حَرَارَة شْوَيّ.", exTr: "7aasis 3andi 7araara shwayy.", exEn: "I feel like I have a slight fever.", rank: 386,
  }),
  L({
    id: "shami-l387", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "بْيُوجَعْنِي", tr: ["byooja3ni", "byouja3ni", "byoja3ni"], en: "it hurts me (m; f: btooja3ni)", de: "tut mir weh", pos: "verb", root: "و-ج-ع",
    notes: "Literally '[body part] pains me'. Use بْتُوجَعْنِي for feminine/paired parts (eyes, ears, legs).",
    exAr: "ضَهْرِي كْتِير بْيُوجَعْنِي الْيُوم.", exTr: "Dahri kteer byooja3ni il-yoom.", exEn: "My back really hurts today.", rank: 387,
  }),
  L({
    id: "shami-l388", unitId: "shami-u12", skillId: "shami-u12-s2", kind: "word",
    ar: "حَسَاسِيِّة", tr: ["7asaasiyye", "7asasiye", "hasaasiya"], en: "allergy", de: "Allergie", pos: "noun", gender: "f",
    exAr: "عِنْدِي حَسَاسِيِّة مِن هَاد الدَّوَا.", exTr: "3andi 7asaasiyye min haad id-dawa.", exEn: "I'm allergic to this medicine.", rank: 388,
  }),

  // shami-u12-s3: City Errands & Shopping (8)
  L({
    id: "shami-l389", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "سُوق", tr: ["soo2", "souq", "sou2"], en: "market / souq", de: "Markt / Basar", pos: "noun", gender: "m",
    exAr: "رَح أَنْزِل عَ السُّوق الصُّبْح.", exTr: "ra7 anzil 3as-soo2 iS-Sub7.", exEn: "I'll head down to the market in the morning.", rank: 389,
  }),
  L({
    id: "shami-l390", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "مَحَلّ", tr: ["ma7all", "ma7al", "mahall"], en: "shop / store / place", de: "Laden / Geschäft / Ort", pos: "noun", gender: "m",
    exAr: "هَاد الْمَحَلّ بِفْتَح بَكِّير.", exTr: "haad il-ma7all bifta7 bakkeer.", exEn: "This shop opens early.", rank: 390,
  }),
  L({
    id: "shami-l391", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "كِيس", tr: ["kees", "kis", "kies"], en: "bag (plastic/paper shopping bag)", de: "Tüte / Beutel", pos: "noun", gender: "m",
    exAr: "مُمْكِن كِيس لَوْ سَمَحْت؟", exTr: "mumkin kees law sama7t?", exEn: "Could I get a bag, please?", rank: 391,
  }),
  L({
    id: "shami-l392", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "كِيلُو", tr: ["keelo", "kilo", "keeloo"], en: "kilogram / kilo", de: "Kilo", pos: "noun", gender: "m",
    exAr: "بِدِّي كِيلُو بَنْدُورَة طَازَة.", exTr: "biddi keelo bandoora Taaza.", exEn: "I'd like a kilo of fresh tomatoes.", rank: 392,
  }),
  L({
    id: "shami-l393", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "غَالِي", tr: ["ghaali", "ghali", "5ali"], en: "expensive (f: ghaalye)", de: "teuer", pos: "adj", gender: "m",
    exAr: "بْصَرَاحَة، هَاد غَالِي شْوَيّ.", exTr: "bSaraa7a, haad ghaali shwayy.", exEn: "Honestly, this is a bit expensive.", rank: 393,
  }),
  L({
    id: "shami-l394", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "رْخِيص", tr: ["rkheeS", "rkhis", "r5eeS"], en: "cheap / affordable (f: rkheeSa)", de: "günstig / billig", pos: "adj", gender: "m",
    exAr: "الْفَوَاكِه بِالسُّوق كْتِير رْخِيصَة.", exTr: "il-fawaakih bis-soo2 kteer rkheeSa.", exEn: "Fruit at the market is really cheap.", rank: 394,
  }),
  L({
    id: "shami-l395", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "سِعْر", tr: ["si3r", "se3r", "si3er"], en: "price", de: "Preis", pos: "noun", gender: "m",
    exAr: "أَدِّيش سِعْر هَيْ الْجَاكِيت؟", exTr: "2addeesh si3r hayy il-jaakeet?", exEn: "What's the price of this jacket?", rank: 395,
  }),
  L({
    id: "shami-l396", unitId: "shami-u12", skillId: "shami-u12-s3", kind: "word",
    ar: "بِطَاقَة", tr: ["biTaa2a", "bitaqa", "biTaaqa"], en: "card (bank card / ID card)", de: "Karte (Bank-/Ausweiskarte)", pos: "noun", gender: "f",
    exAr: "بْتِقْبَلو دَفْع بِطَاقَة؟", exTr: "bti2balu daf3 biTaa2a?", exEn: "Do you accept card payment?", rank: 396,
  }),

  // shami-u12-s4: Social Etiquette Capstone (8)
  L({
    id: "shami-l397", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "word",
    ar: "نَعِيماً", tr: ["na3eeman", "na3iman", "na3eemn"], en: "blessing after a haircut/shower", de: "wohl bekomm's! (nach Dusche/Friseur)", pos: "greeting",
    notes: "Reply: اللَّه يِنْعِم عَلِيك (alla yin3im 3aleek).",
    exAr: "نَعِيماً! الْقَصَّة كْتِير حِلْوِة.", exTr: "na3eeman! il-2aSSa kteer 7ilwe.", exEn: "Looking fresh! The haircut is really nice.", rank: 397,
  }),
  L({
    id: "shami-l398", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "word",
    ar: "مَبْرُوك", tr: ["mabrook", "mabrouk", "mabruk"], en: "congratulations! (for good news/purchases)", de: "Glückwunsch!", pos: "greeting",
    notes: "Reply: اللَّه يْبَارِك فِيك (alla ybaarik feek).",
    exAr: "مَبْرُوك عَ الشُّغِل الْجْدِيد!", exTr: "mabrook 3ash-shughil il-jdeed!", exEn: "Congrats on the new job!", rank: 398,
  }),
  L({
    id: "shami-l399", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "phrase",
    ar: "يْعَوِّض عَلِيك", tr: ["y3awwiD 3aleek", "y3awweD 3aleik", "y3awwiD 3aleeki"], en: "may God compensate you (after a loss/broken item)", de: "halb so wild, kriegst Besseres zurück", pos: "phrase",
    exAr: "مَعْلِش عَ التِّلِيفُون، اللَّه يْعَوِّض عَلِيك.", exTr: "ma3lish 3at-tileefoon, alla y3awwiD 3aleek.", exEn: "Sorry about your phone, may it be replaced with better.", rank: 399,
  }),
  L({
    id: "shami-l400", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "word",
    ar: "الْعَفُو", tr: ["il-3afu", "el-3afo", "il3afou"], en: "not at all / don't mention it (humble)", de: "nichts zu danken / gern geschehen", pos: "interj",
    exAr: "شُكْراً كْتِير! — الْعَفُو، هَاد وَاجِبْنَا.", exTr: "shukran kteer! — il-3afu, haad waajibna.", exEn: "Thanks so much! — Don't mention it, it's the least we can do.", rank: 400,
  }),
  L({
    id: "shami-l401", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "word",
    ar: "شَرَّفْتْنَا", tr: ["sharraftna", "sharaftna", "charraftna"], en: "you honored us (to a visiting guest)", de: "es war uns eine Ehre (zu Gästen)", pos: "greeting",
    exAr: "شَرَّفْتْنَا بِزِيَارْتَك الْيُوم!", exTr: "sharraftna bziyaartak il-yoom!", exEn: "You honored us with your visit today!", rank: 401,
  }),
  L({
    id: "shami-l402", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "phrase",
    ar: "عَقْبَال عِنْدَك", tr: ["3u2baal 3andak", "3o2bal 3indak", "3u2baal 3andik"], en: "same to you! (for weddings/success/good news)", de: "auf dass es dir bald genauso gut geht!", pos: "greeting",
    notes: "ONLY for happy milestones (graduation, wedding, new home) — never for illness!",
    exAr: "مَبْرُوك! — اللَّه يْبَارِك فِيك، عَقْبَال عِنْدَك!", exTr: "mabrook! — alla ybaarik feek, 3u2baal 3andak!", exEn: "Congrats! — Thanks, may the same happen for you!", rank: 402,
  }),
  L({
    id: "shami-l403", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "word",
    ar: "خَاطْرَك", tr: ["khaaTrak", "5atrak", "khaaTrik"], en: "by your leave / excuse me, heading out", de: "ich verabschiede mich / bis dann", pos: "greeting",
    exAr: "طَيِّب، خَاطْرَك! — مَعَ السَّلَامِة!", exTr: "Tayyib, khaaTrak! — ma3 is-salaame!", exEn: "Alright, excuse me I'm off! — Goodbye!", rank: 403,
  }),
  L({
    id: "shami-l404", unitId: "shami-u12", skillId: "shami-u12-s4", kind: "phrase",
    ar: "بَأَمَانِ اللَّه", tr: ["b2amaan illaah", "b2aman ellah", "bamaan illa"], en: "go in God's safety (warm farewell)", de: "pass gut auf dich auf / mach's gut", lit: "in God's protection", pos: "greeting",
    exAr: "بْشُوفَك بُكْرَا، بَأَمَانِ اللَّه!", exTr: "bshoofak bukra, b2amaan illaah!", exEn: "See you tomorrow, go safely!", rank: 404,
  }),
];

const SHAMI_A2_VERB_LEMMAS: LexemeInsert[] = [
  L({ id: "shami-l717", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "word", ar: "بَسَافِر", tr: ["basaafir", "bsaafir"], en: "I travel", de: "", pos: "verb", root: "س-ف-ر", grammarTag: "b-present", exAr: "كِلّ صَيْف بَسَافِر مَع أَهْلِي.", exTr: "kill sayf basaafir ma3 ahli.", exEn: "Every summer I travel with my family.", rank: 717 }),
  L({ id: "shami-l718", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "word", ar: "بْمُرّ", tr: ["bmurr", "bmar"], en: "I pass by / drop in", de: "", pos: "verb", root: "م-ر-ر", grammarTag: "b-present", exAr: "بْمُرّ عَلَيْك بَعْد الشُّغْل.", exTr: "bmurr 3alayk ba3d ish-shughl.", exEn: "I'll drop by your place after work.", rank: 718 }),
  L({ id: "shami-l719", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "word", ar: "بْجِيب", tr: ["bjeeb", "bjiib"], en: "I bring / fetch", de: "", pos: "verb", root: "ج-ي-ب", grammarTag: "b-present", exAr: "بْجِيب مَعِي الْقَهْوَة وَالْحِلُو.", exTr: "bjeeb ma3i il-2ahwe wil-7ilu.", exEn: "I'll bring the coffee and dessert with me.", rank: 719 }),
  L({ id: "shami-l720", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "word", ar: "بْلَاقِي", tr: ["blaa2i", "blaaqi"], en: "I find / meet up with", de: "", pos: "verb", root: "ل-ق-ي", grammarTag: "b-present", exAr: "وِين بْلَاقِي مَحَلّ قَرِيب هُون؟", exTr: "ween blaa2i ma7all 2areeb hoon?", exEn: "Where do I find a shop near here?", rank: 720 }),
  L({ id: "shami-l721", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "word", ar: "بْغَيِّر", tr: ["bghayyir", "bghayer"], en: "I change / swap", de: "", pos: "verb", root: "غ-ي-ر", grammarTag: "b-present", exAr: "لَازِم بْغَيِّر الْمَوْعِد لَبُكْرَا.", exTr: "laazim bghayyir il-maw3id labukra.", exEn: "I need to move the appointment to tomorrow.", rank: 721 }),
  L({ id: "shami-l722", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "word", ar: "بَطْلُب", tr: ["baTlub", "beTlob"], en: "I order / ask for", de: "", pos: "verb", root: "ط-ل-ب", grammarTag: "b-present", exAr: "بَطْلُب فِنْجَان قَهْوَة سَادَة.", exTr: "baTlub finjaan 2ahwe saada.", exEn: "I'll order a cup of plain black coffee.", rank: 722 }),
  L({ id: "shami-l723", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "word", ar: "بَسْكُن", tr: ["baskun", "boskon"], en: "I live / reside", de: "", pos: "verb", root: "س-ك-ن", grammarTag: "b-present", exAr: "بَسْكُن بْحَيّ هَادِي وَقَرِيب.", exTr: "baskun b-7ayy haadi w 2areeb.", exEn: "I live in a quiet, nearby neighborhood.", rank: 723 }),
  L({ id: "shami-l724", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "word", ar: "بَتْعَرَّف", tr: ["bat3arraf", "bt3arraf"], en: "I get to know / meet", de: "", pos: "verb", root: "ع-ر-ف", grammarTag: "b-present", exAr: "انْبَسَطْت كْتِير بَتْعَرَّف عَلَيْك.", exTr: "inbasaTt kteer bat3arraf 3alayk.", exEn: "Very happy getting to know you.", rank: 724 }),
  L({ id: "shami-l725", unitId: "shami-u20", skillId: "shami-u20-s2", kind: "word", ar: "بَسْتَنَّى", tr: ["bastanna", "bistanna"], en: "I wait (for)", de: "", pos: "verb", root: "أ-ن-ي", grammarTag: "b-present", exAr: "بَسْتَنَّاك تَحْت عِنْد الْبَاب.", exTr: "bastannaak ta7t 3ind il-baab.", exEn: "I'll wait for you downstairs by the door.", rank: 725 }),
  L({ id: "shami-l726", unitId: "shami-u21", skillId: "shami-u21-s3", kind: "word", ar: "بَفْتَح", tr: ["bafta7", "befta7"], en: "I open / turn on", de: "", pos: "verb", root: "ف-ت-ح", grammarTag: "b-present", exAr: "بَفْتَح الشُّبَّاك شْوَيّ مَشَان الْهَوَا.", exTr: "bafta7 ish-shubbaak shwayy mashaan il-hawa.", exEn: "I'll open the window a bit for fresh air.", rank: 726 }),
  L({ id: "shami-l727", unitId: "shami-u21", skillId: "shami-u21-s3", kind: "word", ar: "بْسَكِّر", tr: ["bsakkir", "bsakker"], en: "I close / lock / turn off", de: "", pos: "verb", root: "س-ك-ر", grammarTag: "b-present", exAr: "بْسَكِّر الْمَيّ قَبْل مَا يِجِي الْمُعَلِّم.", exTr: "bsakkir il-mayy 2abl ma yiji il-m3allim.", exEn: "I'll shut off the water before the plumber arrives.", rank: 727 }),
].map((l) => ({ ...l, a1Tier: 2 }));

export const SHAMI_LEXEMES: LexemeInsert[] = [
  ...CORE_SHAMI_LEXEMES,
  ...SHAMI_EXTRA_LEXEMES,
  ...SHAMI_A2_BAND1_LEXEMES,
  ...SHAMI_A2_BAND2_LEXEMES,
  ...SHAMI_A2_VERB_LEMMAS,
].sort((a, b) => (a.frequencyRank ?? 500) - (b.frequencyRank ?? 500));

