import type { RawLexeme } from "./lexemes-types";

export const ALGERIAN_EXTRA_LEXEMES: RawLexeme[] = [
  // =========================================================================
  // UNIT 0 — Sounds, Arabizi & First Words (29 items)
  // =========================================================================
  // s1: Throat & Arabizi Digits (6)
  {
    id: "alg-l481", skill: "algerian-u00-s1", kind: "word", ar: "حَاجَة", tr: ["7aja", "haja", "7adja"],
    en: "thing / something", de: "Sache / etwas", pos: "noun", root: "ح-و-ج", gender: "f",
    literalGloss: "a need / a thing",
    exAr: "هَذِي حَاجَة مْلِيحَة بَزَّاف.", exTr: "hadi 7aja mli7a bezzaf.", exEn: "This is a really good thing.",
    notes: "Arabizi `7` = ح: crisp breathy 'h' deep in the throat, stronger than English 'h'."
  },
  {
    id: "alg-l482", skill: "algerian-u00-s1", kind: "word", ar: "عَسَل", tr: ["3sel", "3asal", "asel"],
    en: "honey", de: "Honig", pos: "noun", root: "ع-س-ل", gender: "m",
    literalGloss: "honey",
    exAr: "عَنْدْنَا عَسَل طَبِيعِي فِي الدَّار.", exTr: "3andna 3sel Tabi3i f ddar.", exEn: "We have natural honey at home.",
    notes: "Arabizi `3` = ع: a tight squeezed throat sound. Darja trims the first vowel into crisp `3sel`."
  },
  {
    id: "alg-l483", skill: "algerian-u00-s1", kind: "word", ar: "قَلْب", tr: ["9elb", "qelb", "galb"],
    en: "heart", de: "Herz", pos: "noun", root: "ق-ل-ب", gender: "m",
    literalGloss: "heart",
    exAr: "قَلْبِي مْعَاك خُويَا!", exTr: "9elbi m3ak khouya!", exEn: "My heart is with you, brother!",
    notes: "Arabizi `9` = ق: deep throat /q/ in Algiers urban speech, often hard /g/ (`galb`) in rural/interior accents."
  },
  {
    id: "alg-l484", skill: "algerian-u00-s1", kind: "word", ar: "خَال", tr: ["khal", "5al", "khael"],
    en: "maternal uncle (mom's brother)", de: "Onkel (Bruder der Mutter)", pos: "noun", root: "خ-و-ل", gender: "m",
    literalGloss: "maternal uncle",
    exAr: "خَالِي يَسْكُن فِي بْجَايَة.", exTr: "khali yeskoun f bjaya.", exEn: "My uncle lives in Bejaia.",
    notes: "Arabizi `5` or `kh` = خ: raspy back-of-mouth sound, identical to German 'ch' in 'Bach'."
  },
  {
    id: "alg-l485", skill: "algerian-u00-s1", kind: "word", ar: "غَلْطَة", tr: ["ghalTa", "8alta", "ghalta"],
    en: "mistake / error", de: "Fehler / Irrtum", pos: "noun", root: "غ-ل-ط", gender: "f",
    literalGloss: "an error / slip",
    exAr: "سْمَحْلِي، هَذِي غَلْطَة صْغِيرَة.", exTr: "sma7li, hadi ghalTa sghira.", exEn: "Sorry, that's a small mistake.",
    notes: "Arabizi `gh` (sometimes `8`) = غ: gargled French 'r' sound."
  },
  {
    id: "alg-l486", skill: "algerian-u00-s1", kind: "word", ar: "شَعْر", tr: ["ch3ar", "cha3r", "sh3ar"],
    en: "hair", de: "Haare", pos: "noun", root: "ش-ع-ر", gender: "m",
    literalGloss: "hair",
    exAr: "شَعْرَك كْحَل وَطْوِيل.", exTr: "ch3arek k7al w Twil.", exEn: "Your hair is black and long.",
    notes: "Algerian Arabizi writes `ch` (from French) for ش, never Shami-style `sh`."
  },

  // s2: Heavy Letters & Darja Vowels (6)
  {
    id: "alg-l487", skill: "algerian-u00-s2", kind: "word", ar: "صَوت", tr: ["Sowt", "sout", "Sawt"],
    en: "voice / sound", de: "Stimme / Ton", pos: "noun", root: "ص-و-ت", gender: "m",
    literalGloss: "sound / voice",
    exAr: "صَوْتَك مْلِيح وَوَاضَح.", exTr: "Sowtek mli7 w waDa7.", exEn: "Your voice is nice and clear.",
    notes: "Capital `S` = emphatic ص: lower the back of your tongue to make a deeper, darker 's'."
  },
  {
    id: "alg-l488", skill: "algerian-u00-s2", kind: "word", ar: "ضَوْ", tr: ["Daw", "Dhou", "daw"],
    en: "light / electricity", de: "Licht / Strom", pos: "noun", root: "ض-و-ء", gender: "m",
    literalGloss: "light",
    exAr: "كَايْن الضَّوْ فِي الدَّار الْيُوم.", exTr: "kayen DDaw f ddar lyoum.", exEn: "The power/light is on at home today.",
    notes: "Capital `D` = emphatic ض: heavy 'd' pronounced with the tongue pressed flat and back."
  },
  {
    id: "alg-l489", skill: "algerian-u00-s2", kind: "word", ar: "طْرِيق", tr: ["Tri9", "triq", "trig"],
    en: "road / street / way", de: "Straße / Weg", pos: "noun", root: "ط-ر-ق", gender: "f",
    literalGloss: "road / path",
    exAr: "الطَّرِيق هَذِي طْوِيلَة بَزَّاف.", exTr: "TTari9 hadi Twila bezzaf.", exEn: "This road is really long.",
    notes: "Capital `T` = emphatic ط, plus classic Darja vowel drop: `Tariq` → snappy `Tri9`."
  },
  {
    id: "alg-l490", skill: "algerian-u00-s2", kind: "word", ar: "ظُلْمَة", tr: ["Zoulma", "Dalma", "dolma"],
    en: "darkness / dark", de: "Dunkelheit / Finsternis", pos: "noun", root: "ظ-ل-م", gender: "f",
    literalGloss: "darkness",
    exAr: "فِي اللِّيل كَايْن ظُلْمَة هْنَا.", exTr: "f llil kayen Zoulma hna.", exEn: "At night it's dark here.",
    notes: "Capital `Z` = emphatic ظ: heavy 'z/th' — in everyday Algiers speech it often merges with emphatic ض (`Dalma`)."
  },
  {
    id: "alg-l491", skill: "algerian-u00-s2", kind: "word", ar: "كْتَاب", tr: ["ktab", "ketab", "ktabb"],
    en: "book", de: "Buch", pos: "noun", root: "ك-ت-ب", gender: "m",
    literalGloss: "book",
    exAr: "هَذَا كْتَاب جْدِيد وَمْلِيح.", exTr: "hada ktab jdid w mli7.", exEn: "This is a new and good book.",
    notes: "Textbook Darja vowel drop: classical *kitab* squeezes down to one punchy syllable `ktab`."
  },
  {
    id: "alg-l492", skill: "algerian-u00-s2", kind: "word", ar: "بْلَاد", tr: ["blad", "bilad", "bled"],
    en: "country / hometown", de: "Land / Heimatstadt", pos: "noun", root: "ب-ل-د", gender: "f",
    literalGloss: "homeland / country",
    exAr: "هَذِي بْلَاد شَابَّة بَزَّاف.", exTr: "hadi blad chabba bezzaf.", exEn: "This is a really beautiful country.",
    notes: "Classical *bilad* shrinks to `blad` (`bled`) — feminine noun, so adjectives take `-a`."
  },

  // s3: The Article el- & Sun Letters (5)
  {
    id: "alg-l493", skill: "algerian-u00-s3", kind: "word", ar: "النَّاس", tr: ["nnas", "ennas", "nas"],
    en: "the people / everyone", de: "die Leute / Menschen", pos: "noun", root: "أ-ن-س", gender: "pl",
    literalGloss: "the people",
    exAr: "النَّاس هْنَا مْلَاح بَزَّاف.", exTr: "nnas hna mla7 bezzaf.", exEn: "The people here are really nice.",
    notes: "Sun letter ن swallows the `l` of `el-` and doubles cleanly: `el-nas` → `nnas`."
  },
  {
    id: "alg-l494", skill: "algerian-u00-s3", kind: "word", ar: "الْوَقْت", tr: ["lwa9t", "elwa9t", "lwaqt"],
    en: "the time", de: "die Zeit", pos: "noun", root: "و-ق-ت", gender: "m",
    literalGloss: "the time",
    exAr: "الْوَقْت دُرْك مْلِيح.", exTr: "lwa9t dourk mli7.", exEn: "The time right now is good.",
    notes: "Moon letter و keeps a crisp `l-` right in front: `l-wa9t` (no doubling)."
  },
  {
    id: "alg-l495", skill: "algerian-u00-s3", kind: "word", ar: "الصُّبْح", tr: ["SSoub7", "SSob7", "ssob7"],
    en: "the morning / early morning", de: "der Morgen / frühmorgens", pos: "noun", root: "ص-ب-ح", gender: "m",
    literalGloss: "the morning / dawn",
    exAr: "الصُّبْح الْحَال بَارَد شْوِيَّة.", exTr: "SSoub7 l7al bared chwiya.", exEn: "In the early morning the weather is a bit cool.",
    notes: "Sun letter ص assimilates `el-`: say `SSoub7` with a strong doubled emphatic `S`."
  },
  {
    id: "alg-l496", skill: "algerian-u00-s3", kind: "word", ar: "الطَّاكْسِي", tr: ["TTaksi", "ttaxi", "taksi"],
    en: "the taxi", de: "das Taxi", pos: "noun", gender: "m",
    literalGloss: "the taxi",
    exAr: "الطَّاكْسِي رَاهُو قُدَّام الْبَاب.", exTr: "TTaksi rahou 9oudam lbab.", exEn: "The taxi is right in front of the door.",
    notes: "Even French loans follow sun-letter assimilation! `el-taksi` turns into `TTaksi`."
  },
  {
    id: "alg-l497", skill: "algerian-u00-s3", kind: "word", ar: "اللِّيل", tr: ["llil", "ellil", "lil"],
    en: "the night", de: "die Nacht", pos: "noun", root: "ل-ي-ل", gender: "m",
    literalGloss: "the night",
    exAr: "فِي اللِّيل الْبْلَاصَة تْرَانْكِيل.", exTr: "f llil lblaSa trankil.", exEn: "At night the place is quiet.",
    notes: "Doubled `ll` in `llil` — hold the `l` slightly longer than plain `lil`."
  },

  // s4: Core Prepositions & Glue Words (6)
  {
    id: "alg-l498", skill: "algerian-u00-s4", kind: "word", ar: "مَعَ", tr: ["m3a", "ma3a", "mea"],
    en: "with", de: "mit", pos: "prep",
    literalGloss: "with",
    exAr: "أَنَا مَعَ خُويَا فِي الْقَهْوَة.", exTr: "ana m3a khouya f l9ahwa.", exEn: "I'm with my brother at the cafe.",
    notes: "Essential standalone glue word! Attaches pronouns smoothly: `m3aya` (with me), `m3ak` (with you)."
  },
  {
    id: "alg-l499", skill: "algerian-u00-s4", kind: "word", ar: "شِي", tr: ["chi", "chiy", "shi"],
    en: "thing / some-", de: "Sache / Ding / etwas", pos: "particle",
    literalGloss: "thing",
    exAr: "كُلّ شِي مْلِيح الْحَمْدُ لِلَّه.", exTr: "koul chi mli7 l7amdoullah.", exEn: "Everything is good, thank God.",
    notes: "Powers `koul chi` (everything) and forms the closing `-ch` of Algerian `ma...ch` negation!"
  },
  {
    id: "alg-l500", skill: "algerian-u00-s4", kind: "word", ar: "مِن", tr: ["men", "min", "m"],
    en: "from / of / since", de: "von / aus / seit", pos: "prep",
    literalGloss: "from",
    exAr: "أَنَا مِن دْزَايَر.", exTr: "ana men dzayer.", exEn: "I'm from Algiers/Algeria.",
    notes: "In rapid Algiers speech often clips right down to `m-` before `l-` (`mel dar` = from home)."
  },
  {
    id: "alg-l501", skill: "algerian-u00-s4", kind: "word", ar: "فِي", tr: ["fi", "f", "fee"],
    en: "in / at / inside", de: "in / bei / an", pos: "prep",
    literalGloss: "in",
    exAr: "حْنَا فِي السُّونْتْر دُرْك.", exTr: "7na f ssountr dourk.", exEn: "We're downtown right now.",
    notes: "Shortens to a single `f` right before the article `l-` (`f ddar` = at home)."
  },
  {
    id: "alg-l502", skill: "algerian-u00-s4", kind: "word", ar: "عْلَى", tr: ["3la", "ala", "3ala"],
    en: "on / about / for", de: "auf / über / wegen", pos: "prep",
    literalGloss: "on / upon",
    exAr: "الْكْتَاب عْلَى الطَّابْلَة.", exTr: "lktab 3la TTabla.", exEn: "The book is on the table.",
    notes: "Takes suffixes as `3liya` (on me), `3lik` (on you), `3lih` (on him)."
  },
  {
    id: "alg-l503", skill: "algerian-u00-s4", kind: "word", ar: "بَيْن", tr: ["bin", "bayn", "ben"],
    en: "between / among", de: "zwischen / unter", pos: "prep",
    literalGloss: "between",
    exAr: "الدَّار بَيْن الْقَهْوَة وَالْمَحَطَّة.", exTr: "ddar bin l9ahwa w lma7aTTa.", exEn: "The house is between the cafe and the station.",
    notes: "Pronounced clean `bin` in Algiers."
  },

  // s5: Instant Survival & Algiers Politeness (6)
  {
    id: "alg-l504", skill: "algerian-u00-s5", kind: "word", ar: "يْعَيِّشَك", tr: ["y3aychek", "ya3ichek", "y3ayechak"],
    en: "please / thank you (classic Algiers)", de: "bitte / danke (klassisch Algier)", pos: "interj", root: "ع-ي-ش",
    literalGloss: "may He keep you alive",
    regionNote: "Classic Algiers default is يْعَيِّشَك (y3aychek); عَافَاك (3afak) is very common in western Algeria and among younger urban speakers.",
    exAr: "يْعَيِّشَك خُويَا، شْحَال السَّاعَة؟", exTr: "y3aychek khouya, ch7al ssa3a?", exEn: "Please brother, what time is it?",
    notes: "Warm, respectful, and unmistakably Algiers — works both before a request and as a heartfelt thank-you."
  },
  {
    id: "alg-l505", skill: "algerian-u00-s5", kind: "word", ar: "سْلَام", tr: ["slam", "salam", "slem"],
    en: "hi / bye (casual clip)", de: "hi / ciao (locker)", pos: "interj", root: "س-ل-م",
    literalGloss: "peace",
    exAr: "سْلَام يَا صَاحْبِي، وَاش رَاك؟", exTr: "slam ya sa7bi, wach rak?", exEn: "Hi my friend, how are you?",
    notes: "Snappier than full السَّلَام — great for peers, texting, and quick departures."
  },
  {
    id: "alg-l506", skill: "algerian-u00-s5", kind: "word", ar: "سَمَاح", tr: ["sma7", "smah", "sama7"],
    en: "pardon / forgiveness", de: "Verzeihung / Entschuldigung", pos: "noun", root: "س-م-ح", gender: "m",
    literalGloss: "forgiveness / pardon",
    exAr: "السَّمَاح خُويَا، الطَّرِيق ضَيِّقَة.", exTr: "ssma7 khouya, TTari9 Dayy9a.", exEn: "Pardon me brother, the road is narrow.",
    notes: "Root noun behind سْمَحْلِي ('excuse me') — handy for softening any bump in the crowd."
  },
  {
    id: "alg-l507", skill: "algerian-u00-s5", kind: "word", ar: "مْرَحْبَا", tr: ["mer7ba", "mar7ba", "marhba"],
    en: "welcome / hello warmly", de: "willkommen / herzlich willkommen", pos: "interj", root: "ر-ح-ب",
    literalGloss: "spaciousness / welcome",
    exAr: "مْرَحْبَا خُويَا، تَفْضَل!", exTr: "mer7ba khouya, tfaDDel!", exEn: "Welcome brother, come on in!",
    notes: "Shopkeepers and hosts open with `mer7ba` immediately."
  },
  {
    id: "alg-l508", skill: "algerian-u00-s5", kind: "phrase", ar: "مَا عْلِيش", tr: ["ma 3lich", "ma3lich", "ma3lish"],
    en: "it's okay / never mind / no worries", de: "schon gut / macht nichts / kein Ding", pos: "phrase",
    literalGloss: "there is nothing upon it",
    exAr: "مَا عْلِيش، الْغَلْطَة صْغِيرَة.", exTr: "ma 3lich, lghalTa sghira.", exEn: "No worries, the mistake is small.",
    notes: "One of the highest-frequency comfort phrases in Algiers."
  },
  {
    id: "alg-l509", skill: "algerian-u00-s5", kind: "phrase", ar: "بْالصَّحَّة", tr: ["bSSa77a", "bsa7a", "bessa7a"],
    en: "cheers / enjoy / nice one!", de: "zum Wohl / lass es dir schmecken / schick!", pos: "phrase", root: "ص-ح-ح",
    literalGloss: "with health",
    exAr: "بْالصَّحَّة الْقَهْوَة خُويَا!", exTr: "bSSa77a l9ahwa khouya!", exEn: "Enjoy the coffee, brother!",
    notes: "General version without `-tek`; reply with اللَّه يْسَلْمَك or صَحِّيت."
  },

  // =========================================================================
  // UNIT 13 — Numbers, Prices & Clock Time (30 items)
  // =========================================================================
  // s1: Numbers 0–5 (6)
  {
    id: "alg-l510", skill: "algerian-u13-s1", kind: "word", ar: "صِفْر", tr: ["Sifr", "sifr", "sefr"],
    en: "zero", de: "null", pos: "noun", gender: "m",
    literalGloss: "zero",
    exAr: "النُّومْرُو يَبْدَا بْصِفْر خَمْسَة.", exTr: "nnoumrou yebda b Sifr khamsa.", exEn: "The number starts with zero five.",
    notes: "Algerian phone numbers start with `05`, `06`, or `07`."
  },
  {
    id: "alg-l511", skill: "algerian-u13-s1", kind: "word", ar: "وَاحَد", tr: ["wa7ed", "wahed", "w7ed"],
    en: "one (m.)", de: "eins / ein", pos: "noun", root: "و-ح-د", gender: "m",
    literalGloss: "one",
    exAr: "عَنْدِي كْتَاب وَاحَد بَرْك.", exTr: "3andi ktab wa7ed bark.", exEn: "I only have one book.",
    notes: "Feminine is وَحْدَة (`wa7da`), e.g., `wa7da 9ahwa` (one coffee)."
  },
  {
    id: "alg-l512", skill: "algerian-u13-s1", kind: "word", ar: "زُوج", tr: ["zouj", "zoj", "djouj"],
    en: "two", de: "zwei", pos: "noun", root: "ز-و-ج", gender: "pl",
    literalGloss: "a pair / two",
    exAr: "أَعْطِينِي زُوج كِيلُو بَطَاطَا.", exTr: "a3Tini zouj kilou baTaTa.", exEn: "Give me two kilos of potatoes.",
    notes: "Signature Maghrebi word for 'two' (from 'pair'). Never use stiff formal duals in speech."
  },
  {
    id: "alg-l513", skill: "algerian-u13-s1", kind: "word", ar: "تْلَاتَة", tr: ["tlata", "telata", "tlatha"],
    en: "three", de: "drei", pos: "noun", root: "ث-ل-ث",
    literalGloss: "three",
    exAr: "عَنْدْنَا تْلَاتَة قَهَاوِي هْنَا.", exTr: "3andna tlata 9hawi hna.", exEn: "We have three cafes here.",
    notes: "Algiers softens classical ث into clean plain `t` (`tlata`)."
  },
  {
    id: "alg-l514", skill: "algerian-u13-s1", kind: "word", ar: "رَبْعَة", tr: ["rab3a", "reb3a", "rb3a"],
    en: "four", de: "vier", pos: "noun", root: "ر-ب-ع",
    literalGloss: "four",
    exAr: "السَّاعَة دُرْك رَبْعَة.", exTr: "ssa3a dourk rab3a.", exEn: "It's four o'clock right now.",
    notes: "Drops the initial `a-` compared to eastern/formal Arabic."
  },
  {
    id: "alg-l515", skill: "algerian-u13-s1", kind: "word", ar: "خَمْسَة", tr: ["khamsa", "5amsa", "khmsa"],
    en: "five", de: "fünf", pos: "noun", root: "خ-م-س",
    literalGloss: "five",
    exAr: "بْقَات خَمْسَة دْقَايْق بَرْك.", exTr: "b9at khamsa d9aye9 bark.", exEn: "Only five minutes left.",
    notes: "Also used in the protective greeting/charm `khamsa w khmis`."
  },

  // s2: Numbers 6–10 & 100 (6)
  {
    id: "alg-l516", skill: "algerian-u13-s2", kind: "word", ar: "سِتَّة", tr: ["setta", "sitta", "sta"],
    en: "six", de: "sechs", pos: "noun", root: "س-ت-ت",
    literalGloss: "six",
    exAr: "نَخْرُج عْلَى السِّتَّة تَاع الْعْشِيَّة.", exTr: "nakhrouj 3la ssetta ta3 l3chiya.", exEn: "I leave at six in the evening."
  },
  {
    id: "alg-l517", skill: "algerian-u13-s2", kind: "word", ar: "سَبْعَة", tr: ["sab3a", "seb3a", "sb3a"],
    en: "seven", de: "sieben", pos: "noun", root: "س-ب-ع",
    literalGloss: "seven",
    exAr: "فِي الْأُسْبُوع كَايْن سَبْعَة أَيَّام.", exTr: "f lousbou3 kayen sab3a ayyam.", exEn: "There are seven days in a week."
  },
  {
    id: "alg-l518", skill: "algerian-u13-s2", kind: "word", ar: "تْمَنِيَّة", tr: ["tmenya", "temnya", "tmanya"],
    en: "eight", de: "acht", pos: "noun", root: "ث-م-ن",
    literalGloss: "eight",
    exAr: "الْخْدْمَة تَبْدَا عْلَى التْمَنِيَّة الصُّبْح.", exTr: "lkhedma tebda 3la ttmenya SSoub7.", exEn: "Work starts at eight in the morning.",
    notes: "Softens classical ث to plain `t` (`tmenya`)."
  },
  {
    id: "alg-l519", skill: "algerian-u13-s2", kind: "word", ar: "تَسْعَة", tr: ["tes3a", "tis3a", "ts3a"],
    en: "nine", de: "neun", pos: "noun", root: "ت-س-ع",
    literalGloss: "nine",
    exAr: "مَحَطَّة الْمِيتْرُو تْحِلّ قْبَل التَّسْعَة.", exTr: "ma7aTTet lmitrou t7ell 9bel ttes3a.", exEn: "The metro station opens before nine."
  },
  {
    id: "alg-l520", skill: "algerian-u13-s2", kind: "word", ar: "عَشْرَة", tr: ["3achra", "achra", "3chra"],
    en: "ten", de: "zehn", pos: "noun", root: "ع-ش-ر",
    literalGloss: "ten",
    exAr: "نْجِيك فِي عَشْرَة دْقَايْق.", exTr: "njik f 3achra d9aye9.", exEn: "I'll be with you in ten minutes."
  },
  {
    id: "alg-l521", skill: "algerian-u13-s2", kind: "word", ar: "مِيَّة", tr: ["mya", "miya", "meyya"],
    en: "hundred (100)", de: "hundert (100)", pos: "noun", root: "م-أ-ي",
    literalGloss: "a hundred",
    exAr: "هَذِي بْمِيَّة دِينَار بَرْك.", exTr: "hadi b myat dinar bark.", exEn: "This is just one hundred dinars.",
    notes: "Becomes `myat` before a noun (`myat alf` = 100,000 centimes = 1,000 DA)."
  },

  // s3: Money, Tens & Centimes (6)
  {
    id: "alg-l522", skill: "algerian-u13-s3", kind: "word", ar: "عِشْرِين", tr: ["3echrin", "3achrin", "achrin"],
    en: "twenty (20)", de: "zwanzig (20)", pos: "noun", root: "ع-ش-ر",
    literalGloss: "twenty",
    exAr: "الْقَهْوَة بْعِشْرِين أَلْف وَلَّا أَقَلّ؟", exTr: "l9ahwa b 3echrin alf wella a9all?", exEn: "Is coffee 200 dinars (20k centimes) or less?"
  },
  {
    id: "alg-l523", skill: "algerian-u13-s3", kind: "word", ar: "خَمْسِين", tr: ["khamsin", "5amsin", "khmsin"],
    en: "fifty (50)", de: "fünfzig (50)", pos: "noun", root: "خ-م-س",
    literalGloss: "fifty",
    exAr: "خَمْسِين أَلْف سَنْتِيم يَعْنِي خَمْسْمِيَّة دِينَار.", exTr: "khamsin alf santim ya3ni khamsmyat dinar.", exEn: "Fifty thousand centimes equals five hundred dinars."
  },
  {
    id: "alg-l524", skill: "algerian-u13-s3", kind: "word", ar: "أَلْف", tr: ["alf", "elf", "alef"],
    en: "thousand (1,000)", de: "tausend (1.000)", pos: "noun", root: "أ-ل-ف",
    literalGloss: "a thousand",
    exAr: "هَذَا السَّانْدْوِيتْش بْتْلَاتِين أَلْف.", exTr: "hada ssandwitch b tlatin alf.", exEn: "This sandwich is 30,000 centimes (300 DA).",
    notes: "On Algerian streets, `alf` almost always counts centimes — divide by 100 for dinars!"
  },
  {
    id: "alg-l525", skill: "algerian-u13-s3", kind: "word", ar: "دِينَار", tr: ["dinar", "dinarr", "dyinar"],
    en: "dinar (DA, Algerian currency)", de: "Dinar (algerische Währung)", pos: "noun", gender: "m",
    literalGloss: "dinar",
    exAr: "مِيَّة دِينَار تْسَاوِي عَشْرَة آلَاف سَنْتِيم.", exTr: "myat dinar tsawi 3achra alaf santim.", exEn: "100 dinars equals 10,000 centimes."
  },
  {
    id: "alg-l526", skill: "algerian-u13-s3", kind: "word", ar: "سَنْتِيم", tr: ["santim", "centime", "sontim"],
    en: "centime (street pricing unit)", de: "Centime (Alltags-Preiseinheit)", pos: "noun", gender: "m",
    literalGloss: "centime (1/100 dinar)",
    exAr: "مَلْيُون سَنْتِيم هِيَ عَشْرَة آلَاف دِينَار.", exTr: "melyoun santim hiya 3achra alaf dinar.", exEn: "One million centimes is 10,000 dinars.",
    notes: "Crucial Algeria unlock! 100 centimes = 1 DA, so 'melyoun' (1,000,000 centimes) = 10,000 DA."
  },
  {
    id: "alg-l527", skill: "algerian-u13-s3", kind: "word", ar: "نُصّ", tr: ["nouSS", "nous", "noss"],
    en: "half", de: "Hälfte / halb", pos: "noun", root: "ن-ص-ف", gender: "m",
    literalGloss: "half",
    exAr: "أَعْطِينِي نُصّ كِيلُو حُوت تْعَيِّش.", exTr: "a3Tini nouSS kilou 7out t3ayyech.", exEn: "Give me half a kilo of fish please."
  },

  // s4: Asking & Telling Time (6)
  {
    id: "alg-l528", skill: "algerian-u13-s4", kind: "word", ar: "سَاعَة", tr: ["sa3a", "saa3a", "s3a"],
    en: "hour / o'clock / watch", de: "Stunde / Uhr", pos: "noun", root: "س-و-ع", gender: "f",
    literalGloss: "hour / timepiece",
    exAr: "نَتْلَاقَاو بَعْد سَاعَة فِي السُّونْتْر.", exTr: "netla9aw ba3d sa3a f ssountr.", exEn: "We'll meet in an hour downtown."
  },
  {
    id: "alg-l529", skill: "algerian-u13-s4", kind: "word", ar: "دْقِيقَة", tr: ["d9i9a", "dqiqa", "dgiga"],
    en: "minute", de: "Minute", pos: "noun", root: "د-ق-ق", gender: "f",
    literalGloss: "a minute",
    exAr: "اصْبَر دْقِيقَة، رَانِي جَاي!", exTr: "Sbar d9i9a, rani jay!", exEn: "Wait a minute, I'm coming!",
    notes: "Plural: دْقَايْق (`d9aye9`)."
  },
  {
    id: "alg-l530", skill: "algerian-u13-s4", kind: "word", ar: "رُبْع", tr: ["rbou3", "rob3", "rbo3"],
    en: "quarter (1/4 / 15 min)", de: "Viertel (15 Min.)", pos: "noun", root: "ر-ب-ع", gender: "m",
    literalGloss: "a quarter",
    exAr: "الطَّاكْسِي يَجِي فِي رُبْع سَاعَة.", exTr: "TTaksi yji f rbou3 sa3a.", exEn: "The taxi arrives in a quarter of an hour."
  },
  {
    id: "alg-l531", skill: "algerian-u13-s4", kind: "chunk", ar: "غِير رُبْع", tr: ["ghir rbou3", "ghir rob3", "5ir rbou3"],
    en: "quarter to (time)", de: "viertel vor (Uhrzeit)", pos: "chunk",
    literalGloss: "except a quarter",
    exAr: "دُرْك السَّاعَة خَمْسَة غِير رُبْع.", exTr: "dourk ssa3a khamsa ghir rbou3.", exEn: "Right now it's quarter to five (4:45).",
    notes: "Algiers uses غِير ('except/minus') before رُبْع / عَشْرَة / خَمْسَة for minutes before the hour."
  },
  {
    id: "alg-l532", skill: "algerian-u13-s4", kind: "chunk", ar: "وَنُصّ", tr: ["w nouSS", "ou nouSS", "w noss"],
    en: "half past (lit. and a half)", de: "und halb (halb nach)", pos: "chunk",
    literalGloss: "and a half",
    exAr: "الرَّانْدِيفُو عْلَى التَّسْعَة وَنُصّ.", exTr: "rrandivou 3la ttes3a w nouSS.", exEn: "The appointment is at nine-thirty."
  },
  {
    id: "alg-l533", skill: "algerian-u13-s4", kind: "phrase", ar: "شْحَال السَّاعَة", tr: ["ch7al ssa3a", "sh7al ssa3a", "chhal ssa3a"],
    en: "what time is it?", de: "wie spät ist es?", pos: "question",
    literalGloss: "how much (is) the hour?",
    exAr: "سْمَحْلِي خُويَا، شْحَال السَّاعَة تْعَيِّش؟", exTr: "sma7li khouya, ch7al ssa3a t3ayyech?", exEn: "Excuse me brother, what time is it please?"
  },

  // s5: Quantities & Prices (6)
  {
    id: "alg-l534", skill: "algerian-u13-s5", kind: "word", ar: "كِيلُو", tr: ["kilou", "kilo", "kylou"],
    en: "kilo / kilogram", de: "Kilo / Kilogramm", pos: "noun", gender: "m",
    literalGloss: "kilo",
    exAr: "بْشْحَال الْكِيلُو تَاع الطُّمَاطِيش؟", exTr: "bch7al lkilou ta3 TTomaTich?", exEn: "How much is a kilo of tomatoes?"
  },
  {
    id: "alg-l535", skill: "algerian-u13-s5", kind: "word", ar: "لِيتْر", tr: ["litr", "litra", "liter"],
    en: "liter", de: "Liter", pos: "noun", gender: "m",
    literalGloss: "liter",
    exAr: "جِيبْلِي لِيتْر حْلِيب مِن الْحَانُوت.", exTr: "jibli litr 7lib mel 7anout.", exEn: "Bring me a liter of milk from the corner shop."
  },
  {
    id: "alg-l536", skill: "algerian-u13-s5", kind: "word", ar: "بْشْحَال", tr: ["bch7al", "bsh7al", "bchhal"],
    en: "how much does it cost?", de: "wie viel kostet es?", pos: "question",
    literalGloss: "for how much?",
    exAr: "بْشْحَال هَذَا الْبَاكِي خُويَا؟", exTr: "bch7al hada lbaki khouya?", exEn: "How much is this pack, brother?",
    notes: "Prefix بـ ('for/with') makes شْحَال explicitly about price."
  },
  {
    id: "alg-l537", skill: "algerian-u13-s5", kind: "word", ar: "غَالِي", tr: ["ghali", "8ali", "ghalii"],
    en: "expensive", de: "teuer", pos: "adj", root: "غ-ل-و", gender: "m",
    literalGloss: "expensive / pricey",
    exAr: "هَذَا الْحَانُوت غَالِي شْوِيَّة.", exTr: "hada l7anout ghali chwiya.", exEn: "This shop is a bit expensive.",
    notes: "Feminine: غَالْيَة (`ghalya`). Opposite of رْخِيص (`rkhiS`)."
  },
  {
    id: "alg-l538", skill: "algerian-u13-s5", kind: "word", ar: "بَاكِي", tr: ["baki", "paquet", "paki"],
    en: "pack / packet / box (Fr. paquet)", de: "Packung / Paket", pos: "noun", gender: "m",
    literalGloss: "packet",
    exAr: "أَعْطِينِي بَاكِي قَهْوَة تْعَيِّش.", exTr: "a3Tini baki 9ahwa t3ayyech.", exEn: "Give me a pack of coffee please."
  },
  {
    id: "alg-l539", skill: "algerian-u13-s5", kind: "word", ar: "سَاشِي", tr: ["sachi", "sachet", "sashi"],
    en: "plastic bag / pouch (Fr. sachet)", de: "Tüte / Beutel", pos: "noun", gender: "m",
    literalGloss: "small bag / sachet",
    exAr: "دِيرْهُمْلِي فِي سَاشِي يْعَيِّشَك.", exTr: "dirhoumli f sachi y3aychek.", exEn: "Put them in a bag for me please."
  },

  // =========================================================================
  // UNIT 14 — Days, Months, Colors & Clothes (30 items)
  // =========================================================================
  // s1: Days Part 1 & Week (6)
  {
    id: "alg-l540", skill: "algerian-u14-s1", kind: "word", ar: "لْحَدّ", tr: ["l7add", "l7ad", "el7ad"],
    en: "Sunday", de: "Sonntag", pos: "noun", gender: "m",
    literalGloss: "the first (day)",
    exAr: "نَبْدَاو الْخْدْمَة نْهَار لْحَدّ.", exTr: "nebdaw lkhedma nhar l7add.", exEn: "We start work on Sunday.",
    notes: "First workday of the Algerian week! The article `l-` fuses directly onto the day."
  },
  {
    id: "alg-l541", skill: "algerian-u14-s1", kind: "word", ar: "لْتْنِين", tr: ["ltnin", "letnin", "lthnin"],
    en: "Monday", de: "Montag", pos: "noun", gender: "m",
    literalGloss: "the second (day)",
    exAr: "عَنْدِي رَانْدِيفُو نْهَار لْتْنِين.", exTr: "3andi randivou nhar ltnin.", exEn: "I have an appointment on Monday."
  },
  {
    id: "alg-l542", skill: "algerian-u14-s1", kind: "word", ar: "لْتْلَات", tr: ["ltlat", "letlat", "ltlata"],
    en: "Tuesday", de: "Dienstag", pos: "noun", gender: "m",
    literalGloss: "the third (day)",
    exAr: "نَتْلَاقَاو لْتْلَات فِي الْعْشِيَّة.", exTr: "netla9aw ltlat f l3chiya.", exEn: "We'll meet Tuesday evening."
  },
  {
    id: "alg-l543", skill: "algerian-u14-s1", kind: "word", ar: "لَرْبْعَا", tr: ["larb3a", "lerb3a", "lreb3a"],
    en: "Wednesday", de: "Mittwoch", pos: "noun", gender: "m",
    literalGloss: "the fourth (day)",
    exAr: "لَرْبْعَا نْكُون مَشْغُول شْوِيَّة.", exTr: "larb3a nkoun machghoul chwiya.", exEn: "On Wednesday I'll be a bit busy."
  },
  {
    id: "alg-l544", skill: "algerian-u14-s1", kind: "word", ar: "لْخْمِيس", tr: ["lkhmis", "l5mis", "lekhmis"],
    en: "Thursday", de: "Donnerstag", pos: "noun", gender: "m",
    literalGloss: "the fifth (day)",
    exAr: "لْخْمِيس فِي اللِّيل يَبْدَا الْوِيكَاند.", exTr: "lkhmis f llil yebda lwikand.", exEn: "Thursday night the weekend begins!"
  },
  {
    id: "alg-l545", skill: "algerian-u14-s1", kind: "word", ar: "أُسْبُوع", tr: ["ousbou3", "osbou3", "ousbo3"],
    en: "week", de: "Woche", pos: "noun", root: "س-ب-ع", gender: "m",
    literalGloss: "a seven-day span",
    regionNote: "Algiers everyday speech also loves سِيمَانَة (simana, from Fr. semaine) alongside أُسْبُوع.",
    exAr: "رَانِي رَايَح لِتِيبَازَا هَذَا الْأُسْبُوع.", exTr: "rani raye7 l tipaza hada lousbou3.", exEn: "I'm heading to Tipaza this week."
  },

  // s2: Days Part 2 & Calendar (6)
  {
    id: "alg-l546", skill: "algerian-u14-s2", kind: "word", ar: "لْجُمْعَة", tr: ["ljem3a", "ljoum3a", "eljem3a"],
    en: "Friday", de: "Freitag", pos: "noun", root: "ج-م-ع", gender: "f",
    literalGloss: "the gathering (day)",
    exAr: "نْهَار لْجُمْعَة نَاكْلُو كُسْكْسِي فِي الدَّار.", exTr: "nhar ljem3a naklou kousksi f ddar.", exEn: "On Friday we eat couscous at home.",
    notes: "Traditional Algiers Friday lunch = family couscous!"
  },
  {
    id: "alg-l547", skill: "algerian-u14-s2", kind: "word", ar: "السَّبْت", tr: ["ssebt", "essabt", "sebt"],
    en: "Saturday", de: "Samstag", pos: "noun", gender: "m",
    literalGloss: "Saturday",
    exAr: "السَّبْت نَرُوحُو لَلْبْحَر إِنْ شَاءَ اللَّه.", exTr: "ssebt nrou7ou l lb7ar nchallah.", exEn: "Saturday we'll go to the beach, God willing."
  },
  {
    id: "alg-l548", skill: "algerian-u14-s2", kind: "word", ar: "شْهَر", tr: ["chhar", "chher", "shhar"],
    en: "month", de: "Monat", pos: "noun", root: "ش-ه-ر", gender: "m",
    literalGloss: "month",
    exAr: "هَذَا الشْهَر رَانِي فِي دْزَايَر.", exTr: "hada chchhar rani f dzayer.", exEn: "This month I'm in Algiers.",
    notes: "Plural: شْهُور (`chhour`)."
  },
  {
    id: "alg-l549", skill: "algerian-u14-s2", kind: "word", ar: "عَام", tr: ["3am", "am", "3aam"],
    en: "year", de: "Jahr", pos: "noun", root: "ع-و-م", gender: "m",
    literalGloss: "year",
    exAr: "كُلّ عَام وَنْتُم بْخِير!", exTr: "koul 3am w ntoum bkhir!", exEn: "May you be well every year! (holiday/birthday greeting)",
    notes: "Plural: عْوَام (`3wam`)."
  },
  {
    id: "alg-l550", skill: "algerian-u14-s2", kind: "word", ar: "تَارِيخ", tr: ["tarikh", "tari5", "terikh"],
    en: "date (calendar)", de: "Datum", pos: "noun", root: "أ-ر-خ", gender: "m",
    literalGloss: "date / history",
    exAr: "وَاش التَّارِيخ الْيُوم؟", exTr: "wach ttarikh lyoum?", exEn: "What's the date today?"
  },
  {
    id: "alg-l551", skill: "algerian-u14-s2", kind: "word", ar: "نْهَار", tr: ["nhar", "nahar", "nharr"],
    en: "day / daytime", de: "Tag / tagsüber", pos: "noun", root: "ن-ه-ر", gender: "m",
    literalGloss: "daytime",
    exAr: "نْهَارَك مَبْرُوك خُويَا!", exTr: "nharek mebrouk khouya!", exEn: "Have a blessed day, brother!",
    notes: "Used right before weekdays (`nhar ljem3a` = on Friday)."
  },

  // s3: Core Colors (6)
  {
    id: "alg-l552", skill: "algerian-u14-s3", kind: "word", ar: "أَبْيَض", tr: ["abyaD", "byaD", "biyad"],
    en: "white", de: "weiß", pos: "adj", root: "ب-ي-ض", gender: "m",
    literalGloss: "white",
    exAr: "التْرِيكُو الْأَبْيَض شَابّ بَزَّاف.", exTr: "ttrikou labyaD chabb bezzaf.", exEn: "The white t-shirt is super nice.",
    notes: "Everyday Algiers speech drops the initial أ- (`byaD`, f. `bayDa`, pl. `bouyD`); written أَبْيَض here to keep distinct from بَيْض (eggs)."
  },
  {
    id: "alg-l553", skill: "algerian-u14-s3", kind: "word", ar: "كْحَل", tr: ["k7al", "khal", "k7el"],
    en: "black", de: "schwarz", pos: "adj", root: "ك-ح-ل", gender: "m",
    literalGloss: "kohl-black",
    exAr: "نَحَبّ صْبَابَط كُحْل لَلْخْدْمَة.", exTr: "n7ebb SbabaT kou7l l lkhedma.", exEn: "I like black shoes for work.",
    notes: "Algiers default for black (f. `ka7la` as in `9ahwa ka7la`, pl. `kou7l`)."
  },
  {
    id: "alg-l554", skill: "algerian-u14-s3", kind: "word", ar: "حْمَر", tr: ["7mar", "hmar", "7mer"],
    en: "red", de: "rot", pos: "adj", root: "ح-م-ر", gender: "m",
    literalGloss: "red",
    exAr: "شْرَى طُومُوبِيل حَمْرَا جْدِيدَة.", exTr: "chra Toumoubil 7amra jdida.", exEn: "He bought a new red car.",
    notes: "Feminine: `7amra` (حَمْرَا). Plural: `7mour`."
  },
  {
    id: "alg-l555", skill: "algerian-u14-s3", kind: "word", ar: "خْضَر", tr: ["khDar", "5Dar", "khder"],
    en: "green", de: "grün", pos: "adj", root: "خ-ض-ر", gender: "m",
    literalGloss: "green",
    exAr: "الْعَلَم تَاع دْزَايَر فِيه الْخْضَر.", exTr: "l3alam ta3 dzayer fih lkhDar.", exEn: "Algeria's flag has green in it.",
    notes: "Feminine: `khaDra` (خَضْرَا). Same root as خُضْرَة (vegetables)!"
  },
  {
    id: "alg-l556", skill: "algerian-u14-s3", kind: "word", ar: "زْرَق", tr: ["zra9", "zraq", "zreg"],
    en: "blue", de: "blau", pos: "adj", root: "ز-ر-ق", gender: "m",
    literalGloss: "blue",
    exAr: "الْبْحَر زْرَق الْيُوم فِي تِيبَازَا.", exTr: "lb7ar zra9 lyoum f tipaza.", exEn: "The sea is blue today in Tipaza.",
    notes: "Feminine: `zar9a` (زَرْقَا)."
  },
  {
    id: "alg-l557", skill: "algerian-u14-s3", kind: "word", ar: "أَصْفَر", tr: ["aSfar", "Sfar", "sfar"],
    en: "yellow", de: "gelb", pos: "adj", root: "ص-ف-ر", gender: "m",
    literalGloss: "yellow",
    exAr: "الطَّاكْسِي فِي دْزَايَر أَصْفَر.", exTr: "TTaksi f dzayer aSfar.", exEn: "The taxi in Algiers is yellow.",
    notes: "Everyday speech drops أ- (`Sfar`, f. `Safra`); written أَصْفَر here to distinguish from صِفْر (zero)."
  },

  // s4: Shopping, Sizes & Clothing (6)
  {
    id: "alg-l558", skill: "algerian-u14-s4", kind: "word", ar: "قْيَاس", tr: ["9yas", "qyas", "gyas"],
    en: "size / measurement / fit", de: "Größe / Maß", pos: "noun", root: "ق-ي-س", gender: "m",
    literalGloss: "measure / size",
    exAr: "وَاش الْقْيَاس تَاعَك فِي الصَّبَّاط؟", exTr: "wach l9yas ta3ek f SSabbaT?", exEn: "What's your shoe size?"
  },
  {
    id: "alg-l559", skill: "algerian-u14-s4", kind: "word", ar: "طَاي", tr: ["Tay", "taille", "tay"],
    en: "clothing size (Fr. taille)", de: "Kleidergröße", pos: "noun", gender: "f",
    literalGloss: "size (waist/cut)",
    exAr: "كَايْنَة طَاي أَكْبَر مْن هَذِي؟", exTr: "kayna Tay akbar men hadi?", exEn: "Is there a bigger size than this?"
  },
  {
    id: "alg-l560", skill: "algerian-u14-s4", kind: "word", ar: "صْبَابَط", tr: ["SbabaT", "sbabat", "sbabaT"],
    en: "shoes (pl. of صَبَّاط)", de: "Schuhe (Pl.)", pos: "noun", gender: "pl",
    literalGloss: "shoes",
    exAr: "هَذُو الصْبَابَط مُرِيحِين بَزَّاف.", exTr: "hadou SSbabaT mouri7in bezzaf.", exEn: "These shoes are super comfortable."
  },
  {
    id: "alg-l561", skill: "algerian-u14-s4", kind: "word", ar: "صَنْدَالَة", tr: ["Sandala", "sandala", "sandale"],
    en: "sandal(s)", de: "Sandale", pos: "noun", gender: "f",
    literalGloss: "sandal",
    exAr: "فِي الصِّيف نَلْبَس صَنْدَالَة خْفِيفَة.", exTr: "f SSif nelbes Sandala khfifa.", exEn: "In summer I wear light sandals."
  },
  {
    id: "alg-l562", skill: "algerian-u14-s4", kind: "word", ar: "جَبَّة", tr: ["jebba", "djebba", "jeba"],
    en: "traditional Algerian dress / tunic", de: "traditionelles algerisches Kleid", pos: "noun", gender: "f",
    literalGloss: "flowing robe / dress",
    exAr: "الْجَبَّة الْقَبَايْلِيَّة شَابَّة بَزَّاف.", exTr: "ljebba l9bayliya chabba bezzaf.", exEn: "The Kabyle traditional dress is gorgeous."
  },
  {
    id: "alg-l563", skill: "algerian-u14-s4", kind: "word", ar: "خِمَار", tr: ["khimar", "5imar", "khmar"],
    en: "headscarf / hijab", de: "Kopftuch", pos: "noun", root: "خ-م-ر", gender: "m",
    literalGloss: "head covering",
    exAr: "خْتِي شْرَات خِمَار زْرَق.", exTr: "khti chrat khimar zra9.", exEn: "My sister bought a blue headscarf."
  },

  // s5: Describing Everyday Things (6)
  {
    id: "alg-l564", skill: "algerian-u14-s5", kind: "word", ar: "مُوسَّخ", tr: ["moussekh", "moussakh", "mwasakh"],
    en: "dirty / messy", de: "schmutzig / dreckig", pos: "adj", root: "و-س-خ", gender: "m",
    literalGloss: "dirtied / soiled",
    exAr: "السَّرْوَال تَاعَك مُوسَّخ، لَازَم تْغَسْلُو.", exTr: "ssarwal ta3ek moussekh, lazem tghaslou.", exEn: "Your pants are dirty, you need to wash them."
  },
  {
    id: "alg-l565", skill: "algerian-u14-s5", kind: "word", ar: "خْفِيف", tr: ["khfif", "5fif", "khafif"],
    en: "light (weight / meal)", de: "leicht (Gewicht / Essen)", pos: "adj", root: "خ-ف-ف", gender: "m",
    literalGloss: "light",
    exAr: "دُرْنَا عْشَا خْفِيف الْيُوم.", exTr: "derna 3cha khfif lyoum.", exEn: "We made a light dinner today."
  },
  {
    id: "alg-l566", skill: "algerian-u14-s5", kind: "word", ar: "تْقِيل", tr: ["t9il", "tqil", "th9il"],
    en: "heavy / slow", de: "schwer / langsam", pos: "adj", root: "ث-ق-ل", gender: "m",
    literalGloss: "heavy",
    exAr: "الْبَاقَاج هَذَا تْقِيل بَزَّاف.", exTr: "lbagaj hada t9il bezzaf.", exEn: "This luggage is really heavy.",
    notes: "Algiers pronounces classical ث as plain `t` (`t9il`)."
  },
  {
    id: "alg-l567", skill: "algerian-u14-s5", kind: "word", ar: "وَاسَع", tr: ["wase3", "was3", "wasa3"],
    en: "wide / roomy / loose-fitting", de: "weit / geräumig / locker", pos: "adj", root: "و-س-ع", gender: "m",
    literalGloss: "spacious / wide",
    exAr: "الدَّار تَاعْهُم وَاسْعَة وَضَاوْيَة.", exTr: "ddar ta3houm was3a w Dawya.", exEn: "Their house is spacious and bright."
  },
  {
    id: "alg-l568", skill: "algerian-u14-s5", kind: "word", ar: "ضَيِّق", tr: ["Dayye9", "Daye9", "diyaq"],
    en: "tight / narrow", de: "eng / schmal", pos: "adj", root: "ض-ي-ق", gender: "m",
    literalGloss: "narrow / tight",
    exAr: "هَذَا التْرِيكُو ضَيِّق عْلِيَّا.", exTr: "hada ttrikou Dayye9 3liya.", exEn: "This shirt is tight on me."
  },
  {
    id: "alg-l569", skill: "algerian-u14-s5", kind: "word", ar: "طْوِيل", tr: ["Twil", "twil", "Tawil"],
    en: "tall / long", de: "groß / lang", pos: "adj", root: "ط-و-ل", gender: "m",
    literalGloss: "long / tall",
    exAr: "خُويَا طْوِيل وَطْرِيق الْجَامْعَة طْوِيلَة.", exTr: "khouya Twil w Tri9 ljam3a Twila.", exEn: "My brother is tall and the road to uni is long."
  },

  // =========================================================================
  // UNIT 15 — Work, Study, Countries, Travel & Emergencies (30 items)
  // =========================================================================
  // s1: Languages & Countries (6)
  {
    id: "alg-l570", skill: "algerian-u15-s1", kind: "word", ar: "دْزَايَر", tr: ["dzayer", "dzair", "djazayer"],
    en: "Algeria / Algiers", de: "Algerien / Algier", pos: "noun", gender: "f",
    literalGloss: "the islands (Algiers)",
    exAr: "دْزَايَر بْلَاد كْبِيرَة وَشَابَّة.", exTr: "dzayer blad kbira w chabba.", exEn: "Algeria is a big and beautiful country.",
    notes: "Means both the country and the capital city Algiers — context always clarifies."
  },
  {
    id: "alg-l571", skill: "algerian-u15-s1", kind: "word", ar: "عَرْبِيَّة", tr: ["3arbiya", "3arbiyya", "arbiya"],
    en: "Arabic (language)", de: "Arabisch", pos: "noun", root: "ع-ر-ب", gender: "f",
    literalGloss: "the Arabic tongue",
    exAr: "أَنَا نَتْعَلَّم عَرْبِيَّة دَارْجَة.", exTr: "ana net3allem 3arbiya darja.", exEn: "I'm learning Darja Arabic."
  },
  {
    id: "alg-l572", skill: "algerian-u15-s1", kind: "word", ar: "فْرُونْسِي", tr: ["fronsi", "fransawi", "frounsi"],
    en: "French (language)", de: "Französisch", pos: "noun", gender: "m",
    literalGloss: "French",
    exAr: "بَزَّاف نَاس فِي دْزَايَر يَهْدْرُو فْرُونْسِي.", exTr: "bezzaf nas f dzayer yehdrou fronsi.", exEn: "Many people in Algiers speak French."
  },
  {
    id: "alg-l573", skill: "algerian-u15-s1", kind: "word", ar: "إِنْقْلِيز", tr: ["ingliz", "longli", "engliz"],
    en: "English (language)", de: "Englisch", pos: "noun", gender: "m",
    literalGloss: "English",
    exAr: "نْتَا تَهْدَر إِنْقْلِيز مْلِيح؟", exTr: "nta tehder ingliz mli7?", exEn: "Do you speak English well?",
    notes: "Also widely heard as لُونْقْلِي (`longli`, from Fr. l'anglais)."
  },
  {
    id: "alg-l574", skill: "algerian-u15-s1", kind: "word", ar: "أَلْمَانْيَا", tr: ["almanya", "lalmanya", "almania"],
    en: "Germany", de: "Deutschland", pos: "noun", gender: "f",
    literalGloss: "Germany",
    exAr: "صَاحْبِي يَسْكُن فِي أَلْمَانْيَا.", exTr: "sa7bi yeskoun f almanya.", exEn: "My friend lives in Germany."
  },
  {
    id: "alg-l575", skill: "algerian-u15-s1", kind: "word", ar: "الْمَغْرِب", tr: ["lmaghreb", "lmarouk", "elmaghreb"],
    en: "Morocco (also the Maghreb)", de: "Marokko (auch Maghreb)", pos: "noun", root: "غ-ر-ب", gender: "m",
    literalGloss: "the west / sunset land",
    exAr: "الْمَغْرِب وَدْزَايَر وَتُونَس جِيرَان.", exTr: "lmaghreb w dzayer w tounes jiran.", exEn: "Morocco, Algeria, and Tunisia are neighbors.",
    notes: "In everyday speech people also say `lmarouk` (from Fr. le Maroc)."
  },

  // s2: Jobs & Study (6)
  {
    id: "alg-l576", skill: "algerian-u15-s2", kind: "word", ar: "أُسْتَاذ", tr: ["oustad", "ostad", "oustadh"],
    en: "teacher / professor (m.)", de: "Lehrer / Professor", pos: "noun", gender: "m",
    literalGloss: "master / instructor",
    exAr: "الْأُسْتَاذ تَاعْنَا مْلِيح بَزَّاف.", exTr: "loustad ta3na mli7 bezzaf.", exEn: "Our teacher is really nice.",
    notes: "Feminine: أُسْتَاذَة (`oustada`)."
  },
  {
    id: "alg-l577", skill: "algerian-u15-s2", kind: "word", ar: "تِلْمِيذ", tr: ["tilmid", "telmid", "tilmidh"],
    en: "student / pupil (m.)", de: "Schüler / Lernender", pos: "noun", gender: "m",
    literalGloss: "pupil",
    exAr: "وَلْد خُويَا تِلْمِيذ فِي الثَّانَوِيَّة.", exTr: "weld khouya tilmid f tthanawiya.", exEn: "My nephew is a high school student."
  },
  {
    id: "alg-l578", skill: "algerian-u15-s2", kind: "word", ar: "مُهَنْدِس", tr: ["mouhandis", "mohandis", "muhandis"],
    en: "engineer (m.)", de: "Ingenieur", pos: "noun", root: "ه-ن-د-س", gender: "m",
    literalGloss: "engineer",
    exAr: "هِيَ مُهَنْدِسَة فِي شَرِكَة كْبِيرَة.", exTr: "hiya mouhandisa f charika kbira.", exEn: "She's an engineer at a big company."
  },
  {
    id: "alg-l579", skill: "algerian-u15-s2", kind: "word", ar: "خَدَّام", tr: ["khaddam", "5addam", "kheddam"],
    en: "worker / employee / hard-working", de: "Arbeiter / fleißig / angestellt", pos: "noun", root: "خ-د-م", gender: "m",
    literalGloss: "one who works",
    exAr: "الْيُوم رَانِي خَدَّام حَتَّى السَّتَّة.", exTr: "lyoum rani khaddam 7atta ssetta.", exEn: "Today I'm working until six."
  },
  {
    id: "alg-l580", skill: "algerian-u15-s2", kind: "word", ar: "إِكْزَامَان", tr: ["ikzaman", "examen", "igzaman"],
    en: "exam (Fr. examen)", de: "Prüfung / Klausur", pos: "noun", gender: "m",
    literalGloss: "exam",
    exAr: "غُدْوَا عَنْدِي إِكْزَامَان صْعِيب.", exTr: "ghoudwa 3andi ikzaman s3ib.", exEn: "Tomorrow I have a hard exam."
  },
  {
    id: "alg-l581", skill: "algerian-u15-s2", kind: "word", ar: "قْرَايَة", tr: ["9raya", "qraya", "graya"],
    en: "studying / schooling / education", de: "Studium / Schule / Lernen", pos: "noun", root: "ق-ر-أ", gender: "f",
    literalGloss: "reading / studying",
    exAr: "الْقْرَايَة فِي الْجَامْعَة مَاشِي سَاهْلَة.", exTr: "l9raya f ljam3a machi sahla.", exEn: "Studying at university isn't easy."
  },

  // s3: Travel, Airport & Hotel (6)
  {
    id: "alg-l582", skill: "algerian-u15-s3", kind: "word", ar: "سَفَر", tr: ["sfar", "safar", "sefer"],
    en: "travel / trip / journey", de: "Reise / Fahrt", pos: "noun", root: "س-ف-ر", gender: "m",
    literalGloss: "journey / travel",
    exAr: "السَّفَر تَاع الصِّيف كَان هَايْل.", exTr: "ssafar ta3 SSif kan hayel.", exEn: "The summer trip was awesome."
  },
  {
    id: "alg-l583", skill: "algerian-u15-s3", kind: "word", ar: "فِيزَا", tr: ["viza", "fiza", "visa"],
    en: "visa", de: "Visum", pos: "noun", gender: "f",
    literalGloss: "visa",
    exAr: "لَازَمْلِي فِيزَا قْبَل السَّفَر.", exTr: "lazemli viza 9bel ssafar.", exEn: "I need a visa before traveling."
  },
  {
    id: "alg-l584", skill: "algerian-u15-s3", kind: "word", ar: "دِيوَانَة", tr: ["diwana", "douane", "dyiwana"],
    en: "customs (airport/border, Fr. douane)", de: "Zoll (Flughafen / Grenze)", pos: "noun", gender: "f",
    literalGloss: "customs office",
    exAr: "قْعَدْنَا نُصّ سَاعَة فِي الدِّيوَانَة.", exTr: "93adna nouSS sa3a f ddiwana.", exEn: "We waited half an hour at customs."
  },
  {
    id: "alg-l585", skill: "algerian-u15-s3", kind: "word", ar: "بَاقَاج", tr: ["bagaj", "bagage", "ba9aj"],
    en: "luggage / baggage (Fr. bagages)", de: "Gepäck", pos: "noun", gender: "m",
    literalGloss: "baggage",
    exAr: "وِين نَخَرّج الْبَاقَاج تَاعِي؟", exTr: "win nkharrej lbagaj ta3i?", exEn: "Where do I pick up my luggage?"
  },
  {
    id: "alg-l586", skill: "algerian-u15-s3", kind: "word", ar: "بْيِي", tr: ["biyi", "billet", "biyeh"],
    en: "travel ticket / boarding pass (Fr. billet)", de: "Flug-/Reiseticket", pos: "noun", gender: "m",
    literalGloss: "ticket (Fr. billet)",
    exAr: "شْرِيت الْبْيِي تَاع الطَّيَّارَة.", exTr: "chrit lbiyi ta3 TTayara.", exEn: "I bought the plane ticket.",
    notes: "Use بْيِي for flights/trains and تِيكِي (already in Unit 4 expansion) for receipts/bus tickets."
  },
  {
    id: "alg-l587", skill: "algerian-u15-s3", kind: "word", ar: "رِيسِيبْسْيُون", tr: ["risipsyoun", "reception", "risipsion"],
    en: "hotel reception (Fr. réception)", de: "Rezeption (Hotel)", pos: "noun", gender: "f",
    literalGloss: "reception desk",
    exAr: "خَلِّي الْمَفَاتِيح عَنْد الرِّيسِيبْسْيُون.", exTr: "khalli lmefati7 3and rrisipsyoun.", exEn: "Leave the keys at reception."
  },

  // s4: Body Parts (6)
  {
    id: "alg-l588", skill: "algerian-u15-s4", kind: "word", ar: "عَيْن", tr: ["3ayn", "3in", "ayn"],
    en: "eye", de: "Auge", pos: "noun", root: "ع-ي-ن", gender: "f",
    literalGloss: "eye",
    exAr: "عَيْنِي تْضُرْنِي مِن الصُّبْح.", exTr: "3ayni tDorni mel SSoub7.", exEn: "My eye has been hurting since morning.",
    notes: "Body pairs (eye, hand, foot) are feminine! Plural/dual: `3aynin` / `3ayniya`."
  },
  {
    id: "alg-l589", skill: "algerian-u15-s4", kind: "word", ar: "يَدّ", tr: ["yedd", "yed", "idd"],
    en: "hand / arm", de: "Hand / Arm", pos: "noun", root: "ي-د-ي", gender: "f",
    literalGloss: "hand",
    exAr: "غْسَل يَدَّك قْبَل الْمَاكْلَة.", exTr: "ghsel yeddek 9bel lmakla.", exEn: "Wash your hands before eating."
  },
  {
    id: "alg-l590", skill: "algerian-u15-s4", kind: "word", ar: "رْجَل", tr: ["rjel", "rejl", "rdjel"],
    en: "foot / leg", de: "Fuß / Bein", pos: "noun", root: "ر-ج-ل", gender: "f",
    literalGloss: "foot / leg",
    exAr: "جِيت عْلَى رْجْلِيَّا مِن الْبَارْكِينْق.", exTr: "jit 3la rjliya mel barking.", exEn: "I came on foot from the parking lot."
  },
  {
    id: "alg-l591", skill: "algerian-u15-s4", kind: "word", ar: "ظْهَر", tr: ["Zhar", "Dhar", "dhahr"],
    en: "back (body)", de: "Rücken", pos: "noun", root: "ظ-ه-ر", gender: "m",
    literalGloss: "back",
    exAr: "الظْهَر تَاعِي يْضُرْنِي بَعْد الْخْدْمَة.", exTr: "ZZhar ta3i yDorni ba3d lkhedma.", exEn: "My back hurts after work.",
    notes: "Also spelled ضْهَر (`Dhar`) in Algiers texting (`ضهري` = my back)."
  },
  {
    id: "alg-l592", skill: "algerian-u15-s4", kind: "word", ar: "فُمّ", tr: ["foumm", "fom", "foum"],
    en: "mouth", de: "Mund", pos: "noun", root: "ف-م-م", gender: "m",
    literalGloss: "mouth",
    exAr: "سَكَّر فُمَّك كِي تَمْضَغ!", exTr: "sakker foummek ki temDagh!", exEn: "Close your mouth when you chew!"
  },
  {
    id: "alg-l593", skill: "algerian-u15-s4", kind: "word", ar: "سْنَان", tr: ["snan", "snen", "sinan"],
    en: "teeth", de: "Zähne", pos: "noun", root: "س-ن-ن", gender: "pl",
    literalGloss: "teeth",
    exAr: "لَازَم نْغْسَل سْنَانِي قْبَل مَا نَرْقَد.", exTr: "lazem nghsel snani 9bel ma nerged.", exEn: "I need to brush my teeth before I sleep.",
    notes: "Singular tooth: سِنّ (`senn` / `senni` = my tooth)."
  },

  // s5: Emergencies & Urgent Help (6)
  {
    id: "alg-l594", skill: "algerian-u15-s5", kind: "word", ar: "عَاوْنُونِي", tr: ["3awnouni", "awnouni", "3awnoni"],
    en: "help me! (shout to people)", de: "helft mir! (Hilferuf)", pos: "verb", root: "ع-و-ن",
    literalGloss: "help (pl.) me",
    exAr: "عَاوْنُونِي يَعْطِيكُم الصَّحَّة، كَايْن أَكْسِيدُون!", exTr: "3awnouni ya3Tikoum ssa77a, kayen aksidoun!", exEn: "Help me please, there's an accident!",
    notes: "Plural command (`-ou`) + `-ni` ('me'). To one person: عَاوْنِي (`3awenni`)."
  },
  {
    id: "alg-l595", skill: "algerian-u15-s5", kind: "word", ar: "بُولِيس", tr: ["boulis", "police", "bolis"],
    en: "police", de: "Polizei", pos: "noun", gender: "m",
    literalGloss: "police",
    exAr: "عَيَّطُو لَلْبُولِيس بِالْخَف!", exTr: "3ayyTou l lboulis belkhaf!", exEn: "Call the police quickly!",
    notes: "Emergency police number in Algeria: `1548`."
  },
  {
    id: "alg-l596", skill: "algerian-u15-s5", kind: "word", ar: "أَمْبُولُونْس", tr: ["amboulouns", "ambulance", "amboulons"],
    en: "ambulance", de: "Krankenwagen / Rettungswagen", pos: "noun", gender: "f",
    literalGloss: "ambulance",
    exAr: "رَانَا نَسْتَنَّاو الْأَمْبُولُونْس قُدَّام الطَّرِيق.", exTr: "rana nestennaw lamboulouns 9oudam TTari9.", exEn: "We're waiting for the ambulance by the road.",
    notes: "Fire/medical emergency (Protection Civile) in Algeria: `14`."
  },
  {
    id: "alg-l597", skill: "algerian-u15-s5", kind: "word", ar: "حْرِيقَة", tr: ["7ri9a", "hriqa", "7riga"],
    en: "fire (emergency / blaze)", de: "Feuer / Brand (Notfall)", pos: "noun", root: "ح-ر-ق", gender: "f",
    literalGloss: "burning / blaze",
    exAr: "كَايْن حْرِيقَة فِي الْعِمَارَة، خْرُجُو بِالْخَف!", exTr: "kayen 7ri9a f l3imara, khroujou belkhaf!", exEn: "There's a fire in the building, get out fast!"
  },
  {
    id: "alg-l598", skill: "algerian-u15-s5", kind: "word", ar: "خَطَر", tr: ["khaTar", "5aTar", "khatar"],
    en: "danger", de: "Gefahr", pos: "noun", root: "خ-ط-ر", gender: "m",
    literalGloss: "danger / peril",
    exAr: "بَالَاك! هَذِي الطَّرِيق فِيهَا خَطَر.", exTr: "balak! hadi TTari9 fiha khaTar.", exEn: "Watch out! This road is dangerous."
  },
  {
    id: "alg-l599", skill: "algerian-u15-s5", kind: "word", ar: "شْكَايَة", tr: ["chkaya", "shkaya", "chkeya"],
    en: "complaint / police report", de: "Beschwerde / Anzeige", pos: "noun", root: "ش-ك-و", gender: "f",
    literalGloss: "a formal complaint",
    exAr: "لَازَم نْدِير شْكَايَة عَنْد الْبُولِيس.", exTr: "lazem ndir chkaya 3and lboulis.", exEn: "I need to file a report at the police station."
  },
];
