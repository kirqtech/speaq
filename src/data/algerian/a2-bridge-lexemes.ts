import { expandLexemes, type LexemeInsert, type RawLexeme } from "./lexemes-types";

/**
 * High-frequency A2 Algerian Darja lexemes bridging genuine vocabulary gaps
 * identified by the morphology-aware i+1 validator across algerian-sc14..sc21
 * and U09–U23 single-word cloze examples.
 *
 * Every entry is authentic spoken Algiers Darja, fully voweled, and placed in
 * the earliest semantically matching unit/skill where learners need it.
 */
const ALGERIAN_A2_BRIDGE_RAW: RawLexeme[] = [
  // ---- U09 (algerian-u07-s1..s4): Home, French loans, Work & Errands ----
  { skill: "algerian-u07-s4", kind: "word", tier: 1, ar: "مْعَمَّر", tr: ["m3ammer"], en: "full / packed / crowded", de: "", pos: "adj" },
  { skill: "algerian-u07-s3", kind: "word", tier: 1, ar: "نْكَمَّل", tr: ["nkemmel"], en: "I finish / continue", de: "", pos: "verb", root: "ك-م-ل", grammarTag: "present_n" },
  { skill: "algerian-u07-s4", kind: "word", tier: 1, ar: "عِنْد", tr: ["3end", "3and"], en: "at / by / with (base preposition)", de: "", pos: "prep" },
  { skill: "algerian-u07-s1", kind: "word", tier: 1, ar: "رَاه", tr: ["rah"], en: "he/it is (shortened presentative)", de: "", pos: "part" },

  // ---- U10 (algerian-u08-s1..s4): Past & Storytelling ----
  { skill: "algerian-u08-s4", kind: "word", tier: 1, ar: "جُوّ", tr: ["jouww", "jou"], en: "weather / atmosphere / vibe", de: "", pos: "noun" },
  { skill: "algerian-u08-s4", kind: "word", tier: 1, ar: "وَاد", tr: ["wad"], en: "valley / river / wadi", de: "", pos: "noun" },
  { skill: "algerian-u08-s2", kind: "word", tier: 1, ar: "طَاح", tr: ["Ta7"], en: "to fall / drop / rain", de: "", pos: "verb", root: "ط-ي-ح" },
  { skill: "algerian-u08-s4", kind: "word", tier: 2, ar: "وَاقَف", tr: ["waqef"], en: "standing / stopped", de: "", pos: "adj", root: "و-ق-ف" },

  // ---- U11 (algerian-u09-s1..s4): Participles, Feelings & Reactions ----
  { skill: "algerian-u09-s4", kind: "word", tier: 1, ar: "أَحْسَن", tr: ["a7sen"], en: "better / best", de: "", pos: "adj", root: "ح-س-ن" },
  { skill: "algerian-u09-s4", kind: "word", tier: 2, ar: "مَاتْش", tr: ["match"], en: "match / game (football)", de: "", pos: "noun" },
  { skill: "algerian-u09-s3", kind: "word", tier: 1, ar: "صَبْر", tr: ["Sber"], en: "patience", de: "", pos: "noun", root: "ص-ب-ر" },
  { skill: "algerian-u09-s4", kind: "word", tier: 1, ar: "كْلَام", tr: ["klam"], en: "words / speech / talk", de: "", pos: "noun", root: "ك-ل-م" },
  { skill: "algerian-u09-s3", kind: "word", tier: 1, ar: "سَنَة", tr: ["sna", "sana"], en: "year", de: "", pos: "noun" },
  { skill: "algerian-u09-s3", kind: "word", tier: 1, ar: "قَلَق", tr: ["qlaq"], en: "stress / worry / anxiety", de: "", pos: "noun", root: "ق-ل-ق" },

  // ---- U12 (algerian-u10-s1..s4): Future, Weather & Plans ----
  { skill: "algerian-u10-s2", kind: "word", tier: 1, ar: "قْوِيّ", tr: ["qwiyy"], en: "strong / heavy (rain or wind)", de: "", pos: "adj", root: "ق-و-ي" },
  { skill: "algerian-u10-s3", kind: "word", tier: 1, ar: "دْقَايَق", tr: ["dqayeq", "d9aye9"], en: "minutes (pl. of دقيقة)", de: "", pos: "noun", root: "د-ق-ق" },

  // ---- U13 (algerian-u11-s1..s4): Connectors, Opinions & Comparisons ----
  { skill: "algerian-u11-s1", kind: "word", tier: 1, ar: "هَادَا", tr: ["hada"], en: "this (m., Algiers Darja)", de: "", pos: "pronoun" },
  { skill: "algerian-u11-s1", kind: "word", tier: 1, ar: "هَادْ", tr: ["had"], en: "this (before a noun)", de: "", pos: "det" },
  { skill: "algerian-u11-s4", kind: "word", tier: 1, ar: "رَاي", tr: ["ray"], en: "opinion / view", de: "", pos: "noun" },
  { skill: "algerian-u11-s4", kind: "word", tier: 1, ar: "حَقّ", tr: ["7aqq", "7a99"], en: "right / truth / fair point", de: "", pos: "noun", root: "ح-ق-ق" },
  { skill: "algerian-u11-s3", kind: "word", tier: 1, ar: "هَاكْدَاك", tr: ["hakdak"], en: "like that / exactly", de: "", pos: "adv" },
  { skill: "algerian-u11-s3", kind: "word", tier: 1, ar: "كَلِمَة", tr: ["kelma"], en: "word", de: "", pos: "noun", root: "ك-ل-م" },

  // ---- U14 (algerian-u12-s1..s4): WhatsApp, Health & Politeness ----
  { skill: "algerian-u12-s1", kind: "word", tier: 1, ar: "وَاتْسَاب", tr: ["watsab", "whatsapp"], en: "WhatsApp", de: "", pos: "noun" },
  { skill: "algerian-u12-s1", kind: "word", tier: 1, ar: "أُلُو", tr: ["alou", "alo"], en: "hello (answering the phone)", de: "", pos: "interj" },
  { skill: "algerian-u12-s2", kind: "word", tier: 1, ar: "عَاجِل", tr: ["3ajel"], en: "urgent", de: "", pos: "adj", root: "ع-ج-ل" },

  // ---- U16 (algerian-u16-s1..s4): Habitual Past & Storytelling ----
  { skill: "algerian-u16-s3", kind: "word", tier: 1, ar: "زَّاوَج", tr: ["zawej"], en: "second (ordinal)", de: "", pos: "adj" },
  { skill: "algerian-u16-s3", kind: "word", tier: 1, ar: "أَوَّل", tr: ["awwel"], en: "first", de: "", pos: "adj" },
  { skill: "algerian-u16-s4", kind: "word", tier: 1, ar: "بَنَّة", tr: ["benna"], en: "flavor / deliciousness / taste", de: "", pos: "noun" },
  { skill: "algerian-u16-s4", kind: "word", tier: 1, ar: "تْشَهِّي", tr: ["tchehhi"], en: "mouth-watering / looks delicious", de: "", pos: "adj" },
  { skill: "algerian-u16-s4", kind: "phrase", tier: 2, ar: "بْصَحَّتْكُم", tr: ["bsa77etkom"], en: "enjoy! / health to you (pl.)", de: "", pos: "interj" },
  { skill: "algerian-u16-s4", kind: "word", tier: 1, ar: "عْيَا", tr: ["3ya"], en: "fatigue / exhaustion", de: "", pos: "noun" },
  { skill: "algerian-u16-s4", kind: "word", tier: 1, ar: "وَحْدْخَر", tr: ["we7dkhor"], en: "another / other one", de: "", pos: "adj" },

  // ---- U17 (algerian-u17-s1..s4): Chains & Everyday Favors ----
  { skill: "algerian-u17-s1", kind: "word", tier: 1, ar: "أَمَّالَا", tr: ["ammala"], en: "so then / alright then / in that case", de: "", pos: "conj" },
  { skill: "algerian-u17-s4", kind: "word", tier: 1, ar: "هَاكْ", tr: ["hak"], en: "here you go / take this", de: "", pos: "interj" },
  { skill: "algerian-u17-s4", kind: "word", tier: 2, ar: "كَابَا", tr: ["kaba"], en: "shopping bag / tote (cabas)", de: "", pos: "noun" },
  { skill: "algerian-u17-s4", kind: "word", tier: 1, ar: "مَحَلّ", tr: ["ma7ell"], en: "shop / store", de: "", pos: "noun", root: "ح-ل-ل" },
  { skill: "algerian-u17-s3", kind: "word", tier: 2, ar: "وَعْد", tr: ["wa3d"], en: "promise", de: "", pos: "noun", root: "و-ع-د" },
  { skill: "algerian-u17-s4", kind: "word", tier: 2, ar: "شَارْجِي", tr: ["charji"], en: "charge! / charger (loan from charger)", de: "", pos: "verb" },
  { skill: "algerian-u17-s4", kind: "word", tier: 2, ar: "بَطَارِيَّة", tr: ["baTariyya"], en: "battery", de: "", pos: "noun" },

  // ---- U18 (algerian-u18-s1..s4): Obligation, Possibility & Desires ----
  { skill: "algerian-u18-s1", kind: "word", tier: 1, ar: "مُوجَّد", tr: ["mwajjed"], en: "ready / prepared", de: "", pos: "adj", root: "و-ج-د" },
  { skill: "algerian-u18-s2", kind: "word", tier: 1, ar: "عْشَا", tr: ["3cha"], en: "dinner / supper", de: "", pos: "noun" },
  { skill: "algerian-u18-s2", kind: "word", tier: 1, ar: "مْتَأَخَّر", tr: ["mta2ekhkher"], en: "late", de: "", pos: "adj", root: "أ-خ-ر" },
  { skill: "algerian-u18-s2", kind: "word", tier: 2, ar: "رُونْدِيفُو", tr: ["rondifou"], en: "appointment / meetup (rendez-vous)", de: "", pos: "noun" },
  { skill: "algerian-u18-s3", kind: "phrase", tier: 2, ar: "وِشْبِيك", tr: ["wech bik"], en: "what's wrong with you?", de: "", pos: "phrase" },
  { skill: "algerian-u18-s2", kind: "word", tier: 2, ar: "فَجْأَة", tr: ["faj2a"], en: "suddenly", de: "", pos: "adv" },
  { skill: "algerian-u18-s1", kind: "word", tier: 1, ar: "سَبَب", tr: ["sbeb", "sabab"], en: "reason / cause", de: "", pos: "noun", root: "س-ب-ب" },
  { skill: "algerian-u18-s3", kind: "word", tier: 1, ar: "ضِيف", tr: ["Dif"], en: "guest", de: "", pos: "noun", root: "ض-ي-ف" },
  { skill: "algerian-u18-s4", kind: "word", tier: 2, ar: "مْسَامَح", tr: ["msame7"], en: "forgiven / excused", de: "", pos: "adj", root: "س-م-ح" },
  { skill: "algerian-u18-s4", kind: "word", tier: 2, ar: "مْتَّافَق", tr: ["mtafeq", "mtafe9"], en: "agreed / in agreement", de: "", pos: "adj", root: "و-ف-ق" },

  // ---- U19 (algerian-u19-s1..s4): Relative Clauses & Comparisons ----
  { skill: "algerian-u19-s1", kind: "word", tier: 1, ar: "كَرْتِيي", tr: ["kartiyyi"], en: "neighborhood (French: quartier)", de: "", pos: "noun" },
  { skill: "algerian-u19-s2", kind: "word", tier: 1, ar: "حَيَاة", tr: ["7ayat"], en: "life", de: "", pos: "noun" },
  { skill: "algerian-u19-s2", kind: "word", tier: 1, ar: "كْرَا", tr: ["kra"], en: "rent", de: "", pos: "noun" },
  { skill: "algerian-u19-s2", kind: "word", tier: 2, ar: "أَصْعَب", tr: ["aS3ab"], en: "harder / hardest", de: "", pos: "adj", root: "ص-ع-ب" },
  { skill: "algerian-u19-s1", kind: "word", tier: 1, ar: "قْهَاوِي", tr: ["qhawi", "9hawi"], en: "cafés (pl. of قهوة)", de: "", pos: "noun" },
  { skill: "algerian-u19-s1", kind: "word", tier: 1, ar: "سَاحِل", tr: ["sa7el"], en: "coast / shoreline", de: "", pos: "noun" },
  { skill: "algerian-u19-s4", kind: "word", tier: 1, ar: "مُحَال", tr: ["mou7al"], en: "impossible / no way", de: "", pos: "adj" },
  { skill: "algerian-u19-s4", kind: "word", tier: 1, ar: "حَلّ", tr: ["7ell"], en: "solution", de: "", pos: "noun", root: "ح-ل-ل" },
  { skill: "algerian-u19-s3", kind: "word", tier: 2, ar: "سِحْر", tr: ["se7r"], en: "charm / magic", de: "", pos: "noun" },

  // ---- U20 (algerian-u20-s1..s4): French Loans & Tech ----
  { skill: "algerian-u20-s2", kind: "word", tier: 1, ar: "كَابْل", tr: ["kabl"], en: "cable / cord", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 2, ar: "لَاكُونِيكْسْيُون", tr: ["lakoneksyon"], en: "internet connection", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 1, ar: "لُوفْر", tr: ["lofr"], en: "data bundle / offer (l'offre)", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 1, ar: "فْلِيكْسِي", tr: ["fliksi"], en: "mobile top-up credit (Algeria)", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 2, ar: "لَاكَارْت", tr: ["lakart"], en: "the card (SIM / bank)", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 2, ar: "سِيم", tr: ["sim"], en: "SIM card", de: "", pos: "noun" },
  { skill: "algerian-u20-s2", kind: "word", tier: 2, ar: "شَارْج", tr: ["charj"], en: "charge / battery level", de: "", pos: "noun" },
  { skill: "algerian-u20-s3", kind: "word", tier: 1, ar: "كَاش", tr: ["kach"], en: "some / any (determiner)", de: "", pos: "det" },
  { skill: "algerian-u20-s3", kind: "word", tier: 1, ar: "فَارَغ", tr: ["faregh"], en: "empty", de: "", pos: "adj", root: "ف-ر-غ" },

  // ---- U21 (algerian-u21-s1..s4): Paperwork, Rent & Repairs ----
  { skill: "algerian-u21-s3", kind: "word", tier: 1, ar: "وْلِيد", tr: ["wlid"], en: "son / boy / kid", de: "", pos: "noun", root: "و-ل-د" },
  { skill: "algerian-u21-s4", kind: "word", tier: 1, ar: "سْبَالَة", tr: ["sbala"], en: "tap / faucet", de: "", pos: "noun" },
  { skill: "algerian-u21-s4", kind: "word", tier: 1, ar: "تْقَطَّر", tr: ["tqeTTer"], en: "drips / leaks", de: "", pos: "verb", root: "ق-ط-ر" },
  { skill: "algerian-u21-s4", kind: "word", tier: 2, ar: "فَان", tr: ["fan"], en: "shutoff valve (French: vanne)", de: "", pos: "noun" },
  { skill: "algerian-u21-s4", kind: "word", tier: 2, ar: "دِيجُونْكْتُور", tr: ["dijonktour"], en: "circuit breaker (disjoncteur)", de: "", pos: "noun" },
  { skill: "algerian-u21-s4", kind: "word", tier: 2, ar: "إِيلِكْتْرِيسْيَان", tr: ["ilektrisyan"], en: "electrician", de: "", pos: "noun" },
  { skill: "algerian-u21-s1", kind: "word", tier: 1, ar: "فَاكْتُور", tr: ["faktour"], en: "bill / invoice (facture)", de: "", pos: "noun" },
  { skill: "algerian-u21-s3", kind: "word", tier: 1, ar: "تَحْت", tr: ["te7t"], en: "under / underneath", de: "", pos: "prep" },

  // ---- U22 (algerian-u22-s1..s4): Hosting, Banter & Warmth ----
  { skill: "algerian-u22-s1", kind: "word", tier: 1, ar: "غْرِيب", tr: ["ghrib"], en: "stranger / guest from afar", de: "", pos: "adj", root: "غ-ر-ب" },
  { skill: "algerian-u22-s1", kind: "word", tier: 2, ar: "بِسْم", tr: ["bism"], en: "in the name of (before eating)", de: "", pos: "prep" },
  { skill: "algerian-u22-s1", kind: "word", tier: 2, ar: "ذَايَب", tr: ["dhayeb"], en: "melting / super tender", de: "", pos: "adj" },
  { skill: "algerian-u22-s2", kind: "word", tier: 1, ar: "قَانُون", tr: ["qanoun"], en: "rule / law", de: "", pos: "noun" },
  { skill: "algerian-u22-s1", kind: "word", tier: 2, ar: "مَحَبَّة", tr: ["ma7abba"], en: "love / affection / warmth", de: "", pos: "noun", root: "ح-ب-ب" },
  { skill: "algerian-u22-s3", kind: "word", tier: 2, ar: "تَرْبِيَة", tr: ["tarbiya"], en: "upbringing / good manners", de: "", pos: "noun" },
  { skill: "algerian-u22-s1", kind: "word", tier: 1, ar: "جْمَاعَة", tr: ["jma3a"], en: "group / crew / friends", de: "", pos: "noun", root: "ج-م-ع" },
  { skill: "algerian-u22-s4", kind: "word", tier: 1, ar: "أَيْوَاه", tr: ["aywah"], en: "yes / right on!", de: "", pos: "interj" },
  { skill: "algerian-u22-s4", kind: "word", tier: 1, ar: "هَكْدَا", tr: ["hekda"], en: "like this / this way", de: "", pos: "adv" },
  { skill: "algerian-u22-s2", kind: "word", tier: 2, ar: "سَاكَت", tr: ["saket"], en: "quiet / silent", de: "", pos: "adj", root: "س-ك-ت" },
  { skill: "algerian-u22-s1", kind: "word", tier: 2, ar: "تْبْقَاو", tr: ["tbqaw"], en: "stay (pl., in goodbye تْبْقَاو عَلَى خِير)", de: "", pos: "verb", root: "ب-ق-ي" },

  // ---- U23 (algerian-u23-s1..s4): Discourse, Nuance & Wrapping Up ----
  { skill: "algerian-u23-s3", kind: "word", tier: 1, ar: "مُدَّة", tr: ["moudda"], en: "period / while / length of time", de: "", pos: "noun" },
  { skill: "algerian-u23-s3", kind: "word", tier: 2, ar: "بْرَافُو", tr: ["bravo"], en: "bravo / well done", de: "", pos: "interj" },
  { skill: "algerian-u23-s2", kind: "word", tier: 2, ar: "غَلْبَة", tr: ["ghalba"], en: "tiredness / hard day", de: "", pos: "noun" },
  { skill: "algerian-u23-s3", kind: "word", tier: 1, ar: "جَار", tr: ["jar"], en: "neighbor", de: "", pos: "noun" },
  { skill: "algerian-u23-s1", kind: "word", tier: 2, ar: "سِرّ", tr: ["serr"], en: "secret", de: "", pos: "noun" },
  { skill: "algerian-u23-s2", kind: "word", tier: 1, ar: "نَصِيحَة", tr: ["naSi7a"], en: "advice / tip", de: "", pos: "noun", root: "ن-ص-ح" },
  { skill: "algerian-u23-s2", kind: "word", tier: 1, ar: "غَلَط", tr: ["ghalaT"], en: "mistake / error", de: "", pos: "noun", root: "غ-ل-ط" },
  { skill: "algerian-u23-s3", kind: "word", tier: 2, ar: "دِفْء", tr: ["dif2"], en: "warmth", de: "", pos: "noun" },
  { skill: "algerian-u23-s1", kind: "word", tier: 1, ar: "مَكَان", tr: ["makan"], en: "place", de: "", pos: "noun" },
  { skill: "algerian-u23-s3", kind: "word", tier: 1, ar: "نَاوِي", tr: ["nawi"], en: "intending / planning to", de: "", pos: "adj" },
  { skill: "algerian-u23-s2", kind: "word", tier: 2, ar: "مُجَامَلَة", tr: ["mujamala"], en: "compliment / flattery", de: "", pos: "noun" },

  // ---- High-leverage A2 stems closing sc14–sc21 gaps (authentic Algiers Darja) ----
  { skill: "algerian-u16-s1", kind: "word", tier: 1, ar: "الصَّرَاحَة", tr: ["SSara7a"], en: "honesty / honestly", de: "", pos: "noun", root: "ص-ر-ح" },
  { skill: "algerian-u16-s2", kind: "word", tier: 1, ar: "طِيح", tr: ["Ti7"], en: "fall / drop (present stem of طاح)", de: "", pos: "verb", root: "ط-ي-ح" },
  { skill: "algerian-u16-s2", kind: "word", tier: 1, ar: "سْمَع", tr: ["sme3"], en: "hear / listen", de: "", pos: "verb", root: "س-م-ع" },
  { skill: "algerian-u17-s1", kind: "word", tier: 1, ar: "عْطِي", tr: ["3Ti"], en: "give (stem of عطى)", de: "", pos: "verb", root: "ع-ط-ي" },
  { skill: "algerian-u17-s1", kind: "word", tier: 1, ar: "مَدّ", tr: ["medd"], en: "hand over / pass", de: "", pos: "verb", root: "م-د-د" },
  { skill: "algerian-u17-s2", kind: "word", tier: 1, ar: "سَلَّك", tr: ["sellek"], en: "bail out / save / manage", de: "", pos: "verb", root: "س-ل-ك" },
  { skill: "algerian-u17-s2", kind: "word", tier: 1, ar: "بْسُرْعَة", tr: ["bsour3a"], en: "quickly / fast", de: "", pos: "adv", root: "س-ر-ع" },
  { skill: "algerian-u17-s3", kind: "word", tier: 1, ar: "دْخُل", tr: ["dkhoul"], en: "enter / come in", de: "", pos: "verb", root: "د-خ-ل" },
  { skill: "algerian-u17-s3", kind: "word", tier: 1, ar: "نَدِّي", tr: ["neddi"], en: "I take along / deliver", de: "", pos: "verb", root: "د-و-ي" },
  { skill: "algerian-u17-s3", kind: "word", tier: 1, ar: "رَجَّع", tr: ["rejja3"], en: "return / give back", de: "", pos: "verb", root: "ر-ج-ع" },
  { skill: "algerian-u17-s4", kind: "word", tier: 1, ar: "يَمَّا", tr: ["yemma"], en: "mom / mother (warm Darja)", de: "", pos: "noun" },
  { skill: "algerian-u18-s1", kind: "word", tier: 1, ar: "عَوَّض", tr: ["3awwed"], en: "make up for / compensate", de: "", pos: "verb", root: "ع-و-ض" },
  { skill: "algerian-u18-s2", kind: "word", tier: 1, ar: "غَلَب", tr: ["ghleb"], en: "tire out / overwhelm", de: "", pos: "verb", root: "غ-ل-ب" },
  { skill: "algerian-u18-s2", kind: "word", tier: 1, ar: "غِيب", tr: ["ghib"], en: "be absent / miss (present stem)", de: "", pos: "verb", root: "غ-ي-ب" },
  { skill: "algerian-u18-s3", kind: "word", tier: 1, ar: "كَمَّل", tr: ["kemmel"], en: "finish / complete!", de: "", pos: "verb", root: "ك-م-ل" },
  { skill: "algerian-u18-s4", kind: "word", tier: 1, ar: "يْبْلَغ", tr: ["yblegh"], en: "reaches / gets passed on (as in 'consider it sent')", de: "", pos: "verb", root: "ب-ل-غ" },
  { skill: "algerian-u19-s1", kind: "word", tier: 1, ar: "دِيَار", tr: ["diyar"], en: "homes / apartments (pl. of دار)", de: "", pos: "noun", root: "د-و-ر" },
  { skill: "algerian-u19-s2", kind: "word", tier: 1, ar: "عْجَب", tr: ["3jeb"], en: "appeal to / please", de: "", pos: "verb", root: "ع-ج-ب" },
  { skill: "algerian-u19-s2", kind: "word", tier: 1, ar: "زِيد", tr: ["zid"], en: "add / keep going / more!", de: "", pos: "verb", root: "ز-ي-د" },
  { skill: "algerian-u19-s3", kind: "word", tier: 1, ar: "عَاوَد", tr: ["3awed"], en: "repeat / do again", de: "", pos: "verb", root: "ع-و-د" },
  { skill: "algerian-u20-s1", kind: "word", tier: 1, ar: "هَات", tr: ["hat"], en: "hand over / give here!", de: "", pos: "interj" },
  { skill: "algerian-u20-s1", kind: "word", tier: 1, ar: "خُذ", tr: ["khoudh"], en: "take! (imperative)", de: "", pos: "verb", root: "أ-خ-ذ" },
  { skill: "algerian-u20-s2", kind: "word", tier: 1, ar: "فَعَّل", tr: ["fa33el"], en: "activate / turn on", de: "", pos: "verb", root: "ف-ع-ل" },
  { skill: "algerian-u20-s2", kind: "word", tier: 1, ar: "جَرَّب", tr: ["jerreb"], en: "try / test out", de: "", pos: "verb", root: "ج-ر-ب" },
  { skill: "algerian-u20-s4", kind: "word", tier: 1, ar: "أَرْوَاح", tr: ["arwa7"], en: "come here! (Algiers imperative)", de: "", pos: "interj", root: "ر-و-ح" },
  { skill: "algerian-u22-s1", kind: "word", tier: 1, ar: "ذُوق", tr: ["dhouq"], en: "taste / try a bite!", de: "", pos: "verb", root: "ذ-و-ق" },
  { skill: "algerian-u22-s1", kind: "word", tier: 1, ar: "حْفَظ", tr: ["7faD"], en: "protect / keep safe", de: "", pos: "verb", root: "ح-ف-ظ" },
  { skill: "algerian-u22-s2", kind: "word", tier: 1, ar: "حْشَم", tr: ["7chem"], en: "be shy / hold back", de: "", pos: "verb", root: "ح-ش-م" },
  { skill: "algerian-u22-s3", kind: "word", tier: 1, ar: "تْعَلَّم", tr: ["t3ellem"], en: "learn", de: "", pos: "verb", root: "ع-ل-م" },
  { skill: "algerian-u22-s3", kind: "word", tier: 1, ar: "زُور", tr: ["zour"], en: "visit!", de: "", pos: "verb", root: "ز-و-ر" },
  { skill: "algerian-u23-s1", kind: "word", tier: 1, ar: "دَبَّر", tr: ["debber"], en: "figure out / sort out / arrange", de: "", pos: "verb", root: "د-ب-ر" },
  { skill: "algerian-u23-s2", kind: "word", tier: 1, ar: "فْرَح", tr: ["fre7"], en: "be happy / glad", de: "", pos: "verb", root: "ف-ر-ح" },
  { skill: "algerian-u23-s2", kind: "word", tier: 1, ar: "قَارَن", tr: ["qaren"], en: "compare", de: "", pos: "verb", root: "ق-ر-ن" },
  { skill: "algerian-u23-s3", kind: "word", tier: 1, ar: "خَلِّي", tr: ["khelli"], en: "leave / let", de: "", pos: "verb", root: "خ-ل-ي" },
];

export const ALGERIAN_A2_BRIDGE_LEXEMES: LexemeInsert[] = expandLexemes(
  ALGERIAN_A2_BRIDGE_RAW,
  800
);
