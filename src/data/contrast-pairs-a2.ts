import { stripArabicDiacritics } from "../lib/arabic/translit";
import type { ContrastPairSeed } from "./contrast-pairs";

type RawContrastPair = Omit<
  ContrastPairSeed,
  "id" | "shamiPlain" | "algerianPlain" | "sortOrder" | "german"
>;

function makeA2Pairs(rows: RawContrastPair[], startOrder: number): ContrastPairSeed[] {
  return rows.map((row, idx) => {
    const order = startOrder + idx;
    return {
      id: `cp-${String(order).padStart(3, "0")}`,
      concept: row.concept,
      category: row.category,
      shamiAr: row.shamiAr,
      shamiPlain: stripArabicDiacritics(row.shamiAr),
      shamiTr: row.shamiTr,
      algerianAr: row.algerianAr,
      algerianPlain: stripArabicDiacritics(row.algerianAr),
      algerianTr: row.algerianTr,
      english: row.english,
      trapNote: row.trapNote,
      sortOrder: order,
    };
  });
}

// ---------------------------------------------------------------------------
// DARJA ↔ SHAMI A2 CONTRAST PAIRS (cp-085 .. cp-220, sortOrder 85 .. 220)
// Categories strictly match ALLOWED_CONTRAST_CATEGORIES:
//   false_friend (22), negation (20), question (14), grammar (30), vocab (50)
// Total: 136 new pairs (84 existing + 136 = 220)
// ---------------------------------------------------------------------------

const CONTRAST_PAIRS_A2_RAW: RawContrastPair[] = [
  // =========================================================================
  // FALSE FRIENDS & TRICKY SHIFTS (22 pairs: cp-085 .. cp-106)
  // =========================================================================
  {
    concept: "only / just",
    category: "false_friend",
    shamiAr: "بَسّ",
    shamiTr: "bass",
    algerianAr: "بَرْك",
    algerianTr: "berk",
    english: "only / just",
    trapNote:
      "Shami uses بَسّ for both 'but' and 'only'. In Algiers, 'but' is بَصَّح and 'only/just' is بَرْك (or غِير) — never confuse بَصَّح with بَسّ.",
  },
  {
    concept: "from now on",
    category: "false_friend",
    shamiAr: "مِن هَلَّق وْرَايِح",
    shamiTr: "min halla2 w raayi7",
    algerianAr: "مِن دْرُوك لْقُدَّام",
    algerianTr: "men drouk l9oddam",
    english: "from now on",
    trapNote:
      "Both swap their 'now' anchor cleanly: Shami pairs هَلَّق ('now') with رَايِح ('going forward'), while Algiers pairs دْرُوك ('now') with لْقُدَّام ('forward').",
  },
  {
    concept: "I am paying",
    category: "false_friend",
    shamiAr: "أَنَا بَدْفَع",
    shamiTr: "ana badfa3",
    algerianAr: "أَنَا نْخَلَّص",
    algerianTr: "ana nkhalleS",
    english: "I'm paying / I'll pay",
    trapNote:
      "Major cafe trap! If you say نْخَلَّص in Shami it means 'we finish', not 'I pay'. Algiers uses خَلَّص for paying money and كَمَّل for finishing a task.",
  },
  {
    concept: "delicious / kind vs cook",
    category: "false_friend",
    shamiAr: "طَيِّب",
    shamiTr: "Tayyib",
    algerianAr: "طَيَّب",
    algerianTr: "Tayyeb",
    english: "delicious / okay (Shami) vs he cooked (Algerian)",
    trapNote:
      "One vowel shifts the whole meaning! Shami طَيِّب means 'delicious', 'kind', or 'okay!' (Algiers says مْلِيح or بْنِين for tasty food), while Algiers طَيَّب is the verb 'he cooked'.",
  },
  {
    concept: "himself / by himself",
    category: "false_friend",
    shamiAr: "حَالُو",
    shamiTr: "7aalo",
    algerianAr: "رُوحُو",
    algerianTr: "rou7ou",
    english: "himself / on his own",
    trapNote:
      "Shami builds reflexives with حَال ('condition/self'), while Algiers uses رُوح ('soul/self'). In Algiers, حَال mostly means weather, mood, or state.",
  },
  {
    concept: "pretending to be",
    category: "false_friend",
    shamiAr: "عَامِل حَالُو مَرِيض",
    shamiTr: "3aamil 7aalo mareeD",
    algerianAr: "دَايَر زَعْمَا مَرِيض",
    algerianTr: "dayer za3ma mriD",
    english: "He's pretending to be sick",
    trapNote:
      "Notice the double shift: Shami عَامِل حَالُو vs Algiers دَايَر + زَعْمَا ('supposedly / acting like'). Saying زَعْمَا signals sarcasm or doubt in Darja.",
  },
  {
    concept: "drop by / peek in",
    category: "false_friend",
    shamiAr: "بْطُلّ عَلَيْك",
    shamiTr: "bTull 3aleik",
    algerianAr: "نْطُلّ عَلِيك",
    algerianTr: "nToll 3lik",
    english: "I'll drop by / check in on you",
    trapNote:
      "Both share طَلّ عَلَى ('peek in / visit briefly'), unlike plain شَاف ('see'). Just swap Shami بـ prefix for Algiers نـ and tighten the vowel.",
  },
  {
    concept: "call vs cry or shout",
    category: "false_friend",
    shamiAr: "عَيَّط",
    shamiTr: "3ayyaT",
    algerianAr: "عَيَّط",
    algerianTr: "3ayyeT",
    english: "cried / shouted (Shami) vs called by phone (Algerian)",
    trapNote:
      "Classic A2 false friend! In Algiers, عَيَّطْلِي means 'call me on the phone' (or yell someone's name over). In Shami, عَيَّط means 'screamed/cried' — phone calls use دَقّ or رَنّ.",
  },
  {
    concept: "open vs solve",
    category: "false_friend",
    shamiAr: "حَلّ",
    shamiTr: "7all",
    algerianAr: "حَلّ",
    algerianTr: "7all",
    english: "solved a problem (Shami) vs opened a door/app (Algerian)",
    trapNote:
      "Algiers حَلّ الْبَاب means 'open the door' (where Shami says اِفْتَح). In Shami, حَلّ is used for solving a problem, untying a knot, or releasing something.",
  },
  {
    concept: "enter vs pass by",
    category: "false_friend",
    shamiAr: "فَات",
    shamiTr: "faat",
    algerianAr: "فَات",
    algerianTr: "fat",
    english: "entered / went in (Shami) vs passed by / went past (Algerian)",
    trapNote:
      "When a Levantine says فُوتْ, they mean 'come inside!'. When an Algerian says فَات, they mean 'it passed / he drove past / the week went by' — entering is دْخَل.",
  },
  {
    concept: "breakfast vs lunch",
    category: "false_friend",
    shamiAr: "فِطِر",
    shamiTr: "fiTir",
    algerianAr: "فْطَر",
    algerianTr: "fTar",
    english: "ate breakfast (Shami) vs ate lunch (Algerian)",
    trapNote:
      "Huge meal-time trap! In Shami, الْفُطُور is breakfast. In Algiers, الْفْطُور is midday lunch — morning coffee and bread is قَهْوَة تَاع الصّْبَاح.",
  },
  {
    concept: "upset / sad vs angry",
    category: "false_friend",
    shamiAr: "زَعْلَان",
    shamiTr: "za3laan",
    algerianAr: "زَعْفَان",
    algerianTr: "za3fan",
    english: "upset / sulking (Shami) vs angry / mad (Algerian)",
    trapNote:
      "Shami زَعْلَان covers hurt feelings, sulking, or mild anger. Algiers uses زَعْفَان for genuine anger/frustration, while sadness is قَلْقَان or حْزِين.",
  },
  {
    concept: "make a phone call",
    category: "false_friend",
    shamiAr: "دَقّ تِلِيفُون",
    shamiTr: "da22 tilifoon",
    algerianAr: "ضْرَب تِيلِيفُون",
    algerianTr: "Drab tilifoun",
    english: "to make a phone call",
    trapNote:
      "Algiers literally says 'hit a phone' (ضْرَب تِيلِيفُون) to mean 'give someone a ring'. In Shami, ضَرَب is strictly hitting, striking, or eating a huge meal.",
  },
  {
    concept: "I want vs I love",
    category: "false_friend",
    shamiAr: "بْحِبّ",
    shamiTr: "b7ibb",
    algerianAr: "نْحَبّ",
    algerianTr: "n7abb",
    english: "I love/like (Shami) vs I want/like (Algerian)",
    trapNote:
      "In Algiers, نْحَبّ نْمْشِي means 'I want to go', not 'I love walking'! Context decides whether Algiers حَبّ means 'want' (like Shami بِدّ) or 'love'.",
  },
  {
    concept: "started vs for free",
    category: "false_friend",
    shamiAr: "بَلَّش",
    shamiTr: "ballash",
    algerianAr: "بْلَاش",
    algerianTr: "blach",
    english: "started (Shami) vs without / for free (Algerian)",
    trapNote:
      "Fast ear-trap! Shami بَلَّش (double ل) means 'he started' (Algiers says بْدَا). Algiers بْلَاش (long ا) means 'without' or 'free of charge' (Shami says بَلَا / بَبَلَاش).",
  },
  {
    concept: "became vs returned",
    category: "false_friend",
    shamiAr: "صَار / رِجِع",
    shamiTr: "Saar / riji3",
    algerianAr: "وَلَّى",
    algerianTr: "wella",
    english: "became / returned",
    trapNote:
      "Algiers packs both 'returned' and 'became' into one verb, وَلَّى (e.g., وَلَّى مْلِيح = 'he got better'). Shami splits them cleanly into رِجِع and صَار.",
  },
  {
    concept: "fired vs picked up",
    category: "false_friend",
    shamiAr: "رَفَد",
    shamiTr: "rafad",
    algerianAr: "رْفَد",
    algerianTr: "rfed",
    english: "fired / refused (Shami) vs lifted / picked up (Algerian)",
    trapNote:
      "If an Algerian says رْفَدْت الصَّاك they picked up the bag! In the Levant, رَفَد means firing someone from a job or rejecting an offer.",
  },
  {
    concept: "stand up vs wake up",
    category: "false_friend",
    shamiAr: "قَام",
    shamiTr: "2aam",
    algerianAr: "نَاض",
    algerianTr: "naD",
    english: "got up / stood up",
    trapNote:
      "Shami قَام covers standing up, getting out of bed, and removing something (like قِيمْهَا). Algiers uses نَاض for getting up and waking up in the morning.",
  },
  {
    concept: "early vs long ago",
    category: "false_friend",
    shamiAr: "بَكِّير",
    shamiTr: "bakkeer",
    algerianAr: "بَكْرِي",
    algerianTr: "bekri",
    english: "early (Shami) vs early / back in the day (Algerian)",
    trapNote:
      "Algiers بَكْرِي means 'early in the morning' AND 'long ago / in the old days' (زْمَان بَكْرِي). Shami بَكِّير only means 'early' — 'long ago' is زَمَان.",
  },
  {
    concept: "hot weather vs hot food",
    category: "false_friend",
    shamiAr: "شُوب / سُخْن",
    shamiTr: "shob / sukhn",
    algerianAr: "سْخُون / سْخَانَة",
    algerianTr: "skhoun / skhana",
    english: "hot (weather vs food/water)",
    trapNote:
      "Shami separates humid weather (شُوب) from hot tea or fever (سُخْن). Algiers stretches سْخُون/سْخَانَة across both weather and food.",
  },
  {
    concept: "tough / awesome",
    category: "false_friend",
    shamiAr: "صَعِب / خَطِير",
    shamiTr: "Sa3ib / khaTeer",
    algerianAr: "وَاعَر",
    algerianTr: "wa3er",
    english: "difficult / tough / awesome (slang)",
    trapNote:
      "Algiers وَاعَر flips by tone: an exam can be وَاعَر ('brutal/hard'), and a friend's jacket or goal can be وَاعَر ('sick/amazing'). Shami splits those into صَعِب and خَطِير.",
  },
  {
    concept: "clear vs settled / alright",
    category: "false_friend",
    shamiAr: "صَافِي",
    shamiTr: "Saafi",
    algerianAr: "صَافِي",
    algerianTr: "Safi",
    english: "clear/pure (Shami) vs alright/that's it (Algerian)",
    trapNote:
      "Across the Maghreb, صَافِي closes deals and arguments ('done, alright, that's enough'). In Shami, صَافِي sticks closer to 'clear sky / pure juice / net amount'.",
  },

  // =========================================================================
  // NEGATION MIRRORS (20 pairs: cp-107 .. cp-126)
  // =========================================================================
  {
    concept: "I did not understand",
    category: "negation",
    shamiAr: "مَا فْهِمْت",
    shamiTr: "ma fhimt",
    algerianAr: "مَا فْهَمْتْش",
    algerianTr: "ma fhemtch",
    english: "I didn't understand",
    trapNote:
      "Mirror rule: Shami stops at bare مَا + past verb. Algiers clamps the full مَا ... ش sandwich right onto the end consonant (-t -> -tch).",
  },
  {
    concept: "I did not go",
    category: "negation",
    shamiAr: "مَا رِحْت",
    shamiTr: "ma ri7t",
    algerianAr: "مَا رُحْتْش",
    algerianTr: "ma rou7tch",
    english: "I didn't go",
    trapNote:
      "Notice the vowel inside the hollow verb too: Shami leans 'i' (رِحْت) while Algiers rounds 'ou' (رُحْتْش) before snapping -ش on the end.",
  },
  {
    concept: "I did not see him",
    category: "negation",
    shamiAr: "مَا شِفْتُو",
    shamiTr: "ma shifto",
    algerianAr: "مَا شُفْتُوش",
    algerianTr: "ma cheftouch",
    english: "I didn't see him",
    trapNote:
      "Object pronouns sit INSIDE Algiers negation: -و (-ou 'him') attaches before -ش (-ch), giving مَا شُفْتُوش. Shami omits -ش completely.",
  },
  {
    concept: "I did not tell you",
    category: "negation",
    shamiAr: "مَا قِلْتِلَّك",
    shamiTr: "ma 2iltillak",
    algerianAr: "مَا قُلْتْلَكْش",
    algerianTr: "ma goultlekch",
    english: "I didn't tell you (sg.)",
    trapNote:
      "The entire indirect clitic (-l-ak/-lek) slips inside the Algiers مَا ... ش bracket! Say مَا قُلْتْلَكْش as one tight breath, never splitting -ش off.",
  },
  {
    concept: "he did not give it to me",
    category: "negation",
    shamiAr: "مَا أَعْطَانِي يَاه",
    shamiTr: "ma a3Taani yaah",
    algerianAr: "مَا عْطَاهُولِيش",
    algerianTr: "ma 3Tahoulich",
    english: "He didn't give it to me",
    trapNote:
      "Peak A2 clitic mirror: Shami detaches the direct object onto يَاه, while Algiers stacks verb + -hu ('it') + -li ('to me') + -ch all inside one word.",
  },
  {
    concept: "not yet",
    category: "negation",
    shamiAr: "لِسَّا مَا",
    shamiTr: "lissa ma",
    algerianAr: "مَازَال مَا",
    algerianTr: "mazal ma",
    english: "not yet (before a verb)",
    trapNote:
      "Shami leads with لِسَّا + مَا + verb, while Algiers leads with مَازَال + مَا + verb + ش. Same slot order, different 'still' word.",
  },
  {
    concept: "never / not at all",
    category: "negation",
    shamiAr: "مَا ... أَبَدًا",
    shamiTr: "ma ... abadan",
    algerianAr: "مَا ... ش قَاع",
    algerianTr: "ma ... ch ga3",
    english: "not at all / never",
    trapNote:
      "Algiers قَاع (often pronounced ga3) slams emphasis onto a negative sentence ('at all / totally not'), where Shami closes with أَبَدًا (or بِالْمَرَّة).",
  },
  {
    concept: "nobody / no one",
    category: "negation",
    shamiAr: "وَلَا حَدَا",
    shamiTr: "wala 7ada",
    algerianAr: "حَتَّى وَاحَد",
    algerianTr: "7atta wa7ed",
    english: "nobody / no one",
    trapNote:
      "Watch the negative concord word: Shami uses وَلَا + حَدَا ('not even one person'), while Algiers uses حَتَّى + وَاحَد (literally 'even one', paired with مَا ... ش).",
  },
  {
    concept: "not even once",
    category: "negation",
    shamiAr: "وَلَا مَرَّة",
    shamiTr: "wala marra",
    algerianAr: "حَتَّى مَرَّة",
    algerianTr: "7atta marra",
    english: "not even once / never",
    trapNote:
      "Same rule transfers directly: swap Shami وَلَا for Algiers حَتَّى in front of any countable noun (مَرَّة 'time', دَقِيقَة 'minute', حَاجَة 'thing').",
  },
  {
    concept: "neither nor",
    category: "negation",
    shamiAr: "لَا هَادَا وَلَا هَادَاك",
    shamiTr: "la haada wala haadaak",
    algerianAr: "لَا هَادَا لَا هَادَاك",
    algerianTr: "la hada la hadak",
    english: "neither this one nor that one",
    trapNote:
      "Shami normally inserts وَلَا on the second item. Algiers often drops و and clips briskly into لَا ... لَا (or لَا ... وْلَا in slower speech).",
  },
  {
    concept: "I do not think so",
    category: "negation",
    shamiAr: "مَا بْظُنّ",
    shamiTr: "ma bZunn",
    algerianAr: "مَا نْضُنّْش",
    algerianTr: "ma nDonnch",
    english: "I don't think so",
    trapNote:
      "Shami marks 1sg with بـ and drops -ش; Algiers marks 1sg with نـ and closes with -ش (or simply says مَا نَظُنّْش / مَا نْقُولْش).",
  },
  {
    concept: "I am not going",
    category: "negation",
    shamiAr: "مِش رَايِح",
    shamiTr: "mish raayi7",
    algerianAr: "مَانِيش رَايَح",
    algerianTr: "manich raye7",
    english: "I'm not going (m.)",
    trapNote:
      "With active participles like رَايِح ('going'), Shami negates with invariable مِش. Algiers inflects the negative copula by person: مَانِيش ('I'm not'), مَاكْش ('you're not').",
  },
  {
    concept: "you do not have to",
    category: "negation",
    shamiAr: "مِش لَازِم",
    shamiTr: "mish laazim",
    algerianAr: "مَا كَان لَاه",
    algerianTr: "ma kan lah",
    english: "you don't have to / no need",
    trapNote:
      "Algiers has a golden idiom مَا كَان لَاه ('there is no reason to') alongside مَا لَازَمْش. In Shami, مِش لَازِم or مَا فِي دَاعِي does the same job.",
  },
  {
    concept: "do not worry",
    category: "negation",
    shamiAr: "لَا تِقْلَق",
    shamiTr: "la ti2la2",
    algerianAr: "مَا تْقَلَّقْش",
    algerianTr: "ma t9alle9ch",
    english: "Don't worry! (m.)",
    trapNote:
      "Shami negates commands with لَا + verb. Algiers wraps مَا ... ش around the verb — plus note قْلَق in Algiers covers both worrying and getting irritated/impatient.",
  },
  {
    concept: "do not forget",
    category: "negation",
    shamiAr: "لَا تِنْسَى",
    shamiTr: "la tinsa",
    algerianAr: "مَا تَنْسَاش",
    algerianTr: "ma tensach",
    english: "Don't forget! (m.)",
    trapNote:
      "Watch how final weak -ā holds open in Algiers: مَا تَنْسَاش lengthens the vowel cleanly before -ch, unlike Shami لَا تِنْسَى.",
  },
  {
    concept: "do not be late",
    category: "negation",
    shamiAr: "لَا تِتْأَخَّر",
    shamiTr: "la tit2akhkhar",
    algerianAr: "مَا تْطَوَّلْش",
    algerianTr: "ma TTawwelch",
    english: "Don't be late / don't take long! (m.)",
    trapNote:
      "Algiers naturally says مَا تْطَوَّلْش ('don't stretch it out') alongside مَا تْتَأَخَّرْش. Shami uses لَا تِتْأَخَّر (or لَا تْطَوِّل when someone steps out).",
  },
  {
    concept: "I have not eaten yet",
    category: "negation",
    shamiAr: "لِسَّا مَا أَكَلْت",
    shamiTr: "lissa ma akalt",
    algerianAr: "مَازَال مَا كْلِيتْش",
    algerianTr: "mazal ma klitch",
    english: "I haven't eaten yet",
    trapNote:
      "Huge stem difference! Shami treats 'eat' regularly (أَكَلْت). Algiers drops the initial hamza and conjugates it like a weak verb: كْلِيتْ -> مَا كْلِيتْش.",
  },
  {
    concept: "I do not have time",
    category: "negation",
    shamiAr: "مَا عِنْدِي وَقْت",
    shamiTr: "ma 3indi wa2t",
    algerianAr: "مَا عَنْدِيش الْوَقْت",
    algerianTr: "ma 3andich lwe9t",
    english: "I don't have time",
    trapNote:
      "Notice the definite article too: Algiers loves الْوَقْت ('the time') right after مَا عَنْدِيش, while Shami usually leaves وَقْت indefinite.",
  },
  {
    concept: "I could not",
    category: "negation",
    shamiAr: "مَا قْدِرْت",
    shamiTr: "ma 2dirt",
    algerianAr: "مَا قْدَرْتْش",
    algerianTr: "ma 9dertch",
    english: "I couldn't / I wasn't able to",
    trapNote:
      "Same verb root ق-د-ر, opposite ق reflexes! Urban Shami softens ق to a glottal stop ('2dirt'), while Algiers keeps a firm '9' and adds -ch.",
  },
  {
    concept: "it does not matter",
    category: "negation",
    shamiAr: "مَا بِتِفْرِق مَعِي",
    shamiTr: "ma btifri2 ma3i",
    algerianAr: "مَا تْهِمّْش",
    algerianTr: "ma themmch",
    english: "It doesn't matter / I don't mind",
    trapNote:
      "Shami leans on 'it makes no difference to me' (مَا بِتِفْرِق), while Algiers clips to مَا تْهِمّْش ('not important') or casual loanword نُورْمَال.",
  },

  // =========================================================================
  // QUESTIONS (14 pairs: cp-127 .. cp-140)
  // =========================================================================
  {
    concept: "with whom",
    category: "question",
    shamiAr: "مَع مِين؟",
    shamiTr: "ma3 meen?",
    algerianAr: "مْعَ شْكُون؟",
    algerianTr: "m3a chkoun?",
    english: "With whom?",
    trapNote:
      "Both put the preposition first, then swap 'who': Shami مِين vs Algiers شْكُون (literally from أي شيء يكون — 'which thing is it').",
  },
  {
    concept: "whose is this",
    category: "question",
    shamiAr: "تَبَع مِين هَادَا؟",
    shamiTr: "taba3 meen haada?",
    algerianAr: "تَاع شْكُون هَادَا؟",
    algerianTr: "ta3 chkoun hada?",
    english: "Whose is this?",
    trapNote:
      "Combine the genitive particle with 'who': Shami تَبَع مِين vs Algiers تَاع شْكُون. Both feel completely natural for lost keys or borrowed chargers.",
  },
  {
    concept: "until when",
    category: "question",
    shamiAr: "لَإِيمْتَى؟",
    shamiTr: "la-eemta?",
    algerianAr: "حَتَّى لْوَقْتَاش؟",
    algerianTr: "7atta lwe9tach?",
    english: "Until when?",
    trapNote:
      "Shami fuses لَـ straight onto إِيمْتَى. Algiers leads with حَتَّى ('until') plus لْـ + وَقْتَاش.",
  },
  {
    concept: "since when",
    category: "question",
    shamiAr: "مِن إِيمْتَى؟",
    shamiTr: "min eemta?",
    algerianAr: "مِن وَقْتَاش؟",
    algerianTr: "men we9tach?",
    english: "Since when?",
    trapNote:
      "Both open identically with مِن ('from/since'), then switch immediately to their regional 'when' word.",
  },
  {
    concept: "how long does it take",
    category: "question",
    shamiAr: "قَدِّيش بْيَاخُد وَقْت؟",
    shamiTr: "2addeesh byaakhud wa2t?",
    algerianAr: "شْحَال يْشَدّ الْوَقْت؟",
    algerianTr: "ch7al ychedd lwe9t?",
    english: "How long does it take?",
    trapNote:
      "Shami asks 'how much does it take?' with أَخَد. Algiers uses شَدّ ('hold/last') for duration — also useful for traffic and queues.",
  },
  {
    concept: "how far is it",
    category: "question",
    shamiAr: "قَدِّيش بْعِيد؟",
    shamiTr: "2addeesh b3eed?",
    algerianAr: "شْحَال بْعِيد؟",
    algerianTr: "ch7al b3id?",
    english: "How far is it?",
    trapNote:
      "Instant plug-and-play swap: قَدِّيش and شْحَال cover prices, times, distances, and durations across both dialects.",
  },
  {
    concept: "how many times",
    category: "question",
    shamiAr: "كَم مَرَّة؟",
    shamiTr: "kam marra?",
    algerianAr: "شْحَال مِن مَرَّة؟",
    algerianTr: "ch7al men marra?",
    english: "How many times? / How often?",
    trapNote:
      "Shami switches from قَدِّيش to كَم before singular countable nouns. Algiers keeps شْحَال and inserts مِن before the noun (شْحَال مِن مَرَّة).",
  },
  {
    concept: "what kind of",
    category: "question",
    shamiAr: "شُو نَوْع؟",
    shamiTr: "shu naw3?",
    algerianAr: "وَاشْمِن نَوْع؟",
    algerianTr: "wachmen naw3?",
    english: "What kind of...?",
    trapNote:
      "Algiers prefers وَاشْمِن ('which/what sort of') directly before singular nouns, whereas Shami uses plain شُو نَوْع (or أَيّ نَوْع).",
  },
  {
    concept: "what happened",
    category: "question",
    shamiAr: "شُو صَار؟",
    shamiTr: "shu Saar?",
    algerianAr: "وَاش صْرَا؟",
    algerianTr: "wach Sra?",
    english: "What happened?",
    trapNote:
      "Even the verb root changes shape: Shami uses hollow صَار, while Algiers uses final-weak صْرَا (like Fusha جَرَى).",
  },
  {
    concept: "what do you mean",
    category: "question",
    shamiAr: "شُو قَصْدَك؟",
    shamiTr: "shu 2aSdak?",
    algerianAr: "وَاش حَبِّيت تْقُول؟",
    algerianTr: "wach 7abbit tgoul?",
    english: "What do you mean? (m.)",
    trapNote:
      "Shami loves noun-based قَصْدَك ('your intent'). Algiers routinely asks literally 'what did you want to say?' (وَاش حَبِّيت تْقُول).",
  },
  {
    concept: "really / seriously",
    category: "question",
    shamiAr: "عَن جَدّ؟",
    shamiTr: "3an jadd?",
    algerianAr: "صَحّ؟",
    algerianTr: "Sa77?",
    english: "Really? / Seriously?",
    trapNote:
      "Shami reacts with عَن جَدّ؟ ('in earnest?'). Algiers fires a sharp one-syllable صَحّ؟ (or casual سِيرْيُو؟ from French sérieux).",
  },
  {
    concept: "tag question (right?)",
    category: "question",
    shamiAr: "مِش هَيْك؟",
    shamiTr: "mish heik?",
    algerianAr: "يَاك؟",
    algerianTr: "yak?",
    english: "Isn't that right? / Right?",
    trapNote:
      "Shami closes sentences with مِش هَيْك؟ ('not like this?'). Algiers seals statements with punchy يَاك؟ — or opens with يَاك to seek agreement.",
  },
  {
    concept: "where are you headed",
    category: "question",
    shamiAr: "وِين رَايِح؟",
    shamiTr: "ween raayi7?",
    algerianAr: "وِين رَاك رَايَح؟",
    algerianTr: "win rak raye7?",
    english: "Where are you going? (m.)",
    trapNote:
      "Notice Algiers adds its present-state copula رَاك between وِين and the participle رَايَح; Shami drops straight to وِين رَايِح؟.",
  },
  {
    concept: "can you repeat that",
    category: "question",
    shamiAr: "مُمْكِن تْعِيد؟",
    shamiTr: "mumkin t3eed?",
    algerianAr: "تَقْدَر تْعَاوَد؟",
    algerianTr: "te9der t3awed?",
    english: "Can you repeat that? (m.)",
    trapNote:
      "Shami uses أَعَاد/عَاد ('repeat') with polite مُمْكِن. Algiers favors عَاوَد ('do again') after تَقْدَر ('you can').",
  },

  // =========================================================================
  // GRAMMAR, CLITICS, MODALS & CONNECTORS (30 pairs: cp-141 .. cp-170)
  // =========================================================================
  {
    concept: "I told you",
    category: "grammar",
    shamiAr: "قِلْتِلَّك",
    shamiTr: "2iltillak",
    algerianAr: "قُلْتْلَك",
    algerianTr: "goultlek",
    english: "I told you (m.)",
    trapNote:
      "Both require dative -l- before the recipient pronoun! Shami doubles the ل (قِلْتِلَّك); Algiers keeps one brisk consonant cluster (قُلْتْلَك).",
  },
  {
    concept: "give it (f.) to him",
    category: "grammar",
    shamiAr: "أَعْطِيه يَاهَا",
    shamiTr: "a3Teeh yaaha",
    algerianAr: "عْطِيهَالُو",
    algerianTr: "3Tihalou",
    english: "Give it (f.) to him! (sg.)",
    trapNote:
      "Signature double-clitic split! Shami keeps the recipient (-h 'to him') on the verb and splits the feminine object onto يَاهَا. Algiers glues direct object (-هَا) first and dative (-لُو) second in one seamless word.",
  },
  {
    concept: "bring us",
    category: "grammar",
    shamiAr: "جِبْلْنَا",
    shamiTr: "jiblna",
    algerianAr: "جِيبْلْنَا",
    algerianTr: "jiblna",
    english: "Bring us...! (m.)",
    trapNote:
      "Rare near-identical twin! Both fuse imperative 'bring' + -l- + -na into one rapid beat — Shami shortens the stem vowel slightly more.",
  },
  {
    concept: "send it to me",
    category: "grammar",
    shamiAr: "ابْعَتْلِي يَاه",
    shamiTr: "ib3atli yaah",
    algerianAr: "ابْعَثْهُولِي",
    algerianTr: "b3athouli",
    english: "Send it (m.) to me! (m.)",
    trapNote:
      "In Algiers, direct -hu ('it') comes FIRST, then indirect -li ('to me'). Shami flips the order: indirect -li stays on the verb and يَاه carries 'it'.",
  },
  {
    concept: "tell me",
    category: "grammar",
    shamiAr: "قُلِّي",
    shamiTr: "2ulli",
    algerianAr: "قُولِّي",
    algerianTr: "goulli",
    english: "Tell me! (m.)",
    trapNote:
      "Both merge the imperative قُول with -لِي into doubled لّ. Only the initial consonant shifts: urban Shami glottal stop '2' vs Algiers firm 'g'/'9'.",
  },
  {
    concept: "show me",
    category: "grammar",
    shamiAr: "فَرْجِينِي",
    shamiTr: "farjeeni",
    algerianAr: "وَرِّيلِي",
    algerianTr: "werrili",
    english: "Show me! (m.)",
    trapNote:
      "Two totally different verbs! Shami takes direct object -نِي on فَرْجِي (from فَرَّج); Algiers takes indirect -لِي on وَرِّي.",
  },
  {
    concept: "explain it to me",
    category: "grammar",
    shamiAr: "اشْرَحْلِي يَاه",
    shamiTr: "ishra7li yaah",
    algerianAr: "فَهَّمْهُولِي",
    algerianTr: "fehhemhouli",
    english: "Explain it (m.) to me! (m.)",
    trapNote:
      "Double contrast: Shami شَرَح ('explain') + split يَاه vs Algiers causative فَهَّم ('make understand') + stacked -هُولِي.",
  },
  {
    concept: "call him",
    category: "grammar",
    shamiAr: "دِقِّلُّو",
    shamiTr: "di22illo",
    algerianAr: "عَيَّطْلُو",
    algerianTr: "3ayyeTlou",
    english: "Call him! (m.)",
    trapNote:
      "Both attach indirect -l- + 'him' directly to the imperative — just swap Shami دِقّ ('ring') for Algiers عَيَّط ('call', never 'cry'!).",
  },
  {
    concept: "wait for me",
    category: "grammar",
    shamiAr: "اسْتَنَّانِي",
    shamiTr: "istannaani",
    algerianAr: "اصْبُرْلِي",
    algerianTr: "Sborli",
    english: "Wait for me! (m.)",
    trapNote:
      "Notice the preposition slot! Shami اسْتَنَّى takes direct -نِي (no ل). Algiers اصْبُرْ ('be patient') takes indirect -لِي (Algiers also accepts سْتَنَّانِي).",
  },
  {
    concept: "with me / for me",
    category: "grammar",
    shamiAr: "مَعِي / إِلِي",
    shamiTr: "ma3i / ili",
    algerianAr: "مْعَايَا / لِيَّا",
    algerianTr: "m3aya / liyya",
    english: "with me / for me",
    trapNote:
      "After a long vowel or short preposition, Algiers widens 'me' to -يَا (-ya): مْعَايَا ('with me'), لِيَّا ('for me'), عَلِيَّا ('on me'). Shami keeps crisp -i.",
  },
  {
    concept: "habitual past: I used to work",
    category: "grammar",
    shamiAr: "كِنْت أَشْتِغِل",
    shamiTr: "kint ashtighil",
    algerianAr: "كُنْت نَخْدَم",
    algerianTr: "kount nekhdem",
    english: "I used to work / I was working",
    trapNote:
      "Key grammar win! Neither dialect adds Shami بـ or Algiers رَانِي after كَان — just bare subjunctive/imperfect: Shami كِنْت أَشْتِغِل vs Algiers كُنْت نَخْدَم.",
  },
  {
    concept: "past progressive: I was sleeping",
    category: "grammar",
    shamiAr: "كِنْت نَايِم",
    shamiTr: "kint naayim",
    algerianAr: "كُنْت رَاقَد",
    algerianTr: "kount ra9ed",
    english: "I was sleeping / asleep (m.)",
    trapNote:
      "Both pair past كَان with an active participle! Swap Shami نَايِم (from نَام) for Algiers رَاقَد (from رْقَد).",
  },
  {
    concept: "was about to / almost",
    category: "grammar",
    shamiAr: "كِنْت رَح أَوْقَع",
    shamiTr: "kint ra7 aw2a3",
    algerianAr: "كُنْت رَاح نْطِيح",
    algerianTr: "kount ra7 nTi7",
    english: "I almost fell / I was about to fall",
    trapNote:
      "Same brilliant construction: past كَان + future marker + bare verb expresses 'almost / was about to'! Also note 'fall': وَقَع vs طَاح.",
  },
  {
    concept: "personal need: I must",
    category: "grammar",
    shamiAr: "لَازِمْنِي",
    shamiTr: "laazimni",
    algerianAr: "خَصْنِي",
    algerianTr: "khaSni",
    english: "I need / I have to",
    trapNote:
      "Both personalize obligation with suffixes! Shami uses لَازِم ('must') + pronoun or noun, while Algiers uses خَصّ ('lack/need'): خَصْنِي قَهْوَة = 'I need a coffee'.",
  },
  {
    concept: "you have to pay",
    category: "grammar",
    shamiAr: "لَازِم تِدْفَع",
    shamiTr: "laazim tidfa3",
    algerianAr: "لَازَم تْخَلَّص",
    algerianTr: "lazem tkhalleS",
    english: "You have to pay (m.)",
    trapNote:
      "After لَازِم/لَازَم, Shami drops the بـ prefix completely, matching Algiers' bare imperfect. The verb root itself changes (دَفَع vs خَلَّص).",
  },
  {
    concept: "near future marker",
    category: "grammar",
    shamiAr: "رَح أَرْجَع",
    shamiTr: "ra7 arja3",
    algerianAr: "غَادِي نْرْجَع",
    algerianTr: "ghadi nerja3",
    english: "I'm going to come back",
    trapNote:
      "Alongside رَاح, Algiers (and broader Maghreb) frequently uses غَادِي ('going') before the bare verb to mark upcoming plans. Shami uses رَح / حَـ.",
  },
  {
    concept: "I am able to",
    category: "grammar",
    shamiAr: "بَقْدَر",
    shamiTr: "ba2dar",
    algerianAr: "نَقْدَر",
    algerianTr: "ne9der",
    english: "I can / I'm able to",
    trapNote:
      "Exact same root ق-د-ر! Strip Shami بـ + glottal stop, plug in Algiers نـ + firm 9, and every sentence with 'can' converts instantly.",
  },
  {
    concept: "supposed to / normally",
    category: "grammar",
    shamiAr: "الْمَفْرُوض",
    shamiTr: "il-mafrooD",
    algerianAr: "نُورْمَالْمُو",
    algerianTr: "normalmou",
    english: "supposed to / normally",
    trapNote:
      "Shami frames expectations with الْمَفْرُوض ('supposedly/supposed to'). Algiers borrows French normalement as everyday نُورْمَالْمُو.",
  },
  {
    concept: "let us go",
    category: "grammar",
    shamiAr: "يَلَّا نْرُوح",
    shamiTr: "yalla nroo7",
    algerianAr: "يَلَّا نْرُوحُو",
    algerianTr: "yalla nrou7ou",
    english: "Let's go!",
    trapNote:
      "Classic plural suffix split! For 'we', Shami keeps bare نْـ (نْرُوح). Algiers keeps نْـ AND adds plural ـُو at the end (نْرُوحُو).",
  },
  {
    concept: "I feel like / craving",
    category: "grammar",
    shamiAr: "جَاي عَبَالِي",
    shamiTr: "jaay 3a baali",
    algerianAr: "رَانِي مْشَتِّي",
    algerianTr: "rani mchetti",
    english: "I feel like / I'm craving (m.)",
    trapNote:
      "Shami says 'it came to my mind' (جَاي عَبَالِي) for cravings and sudden moods. Algiers says رَانِي مْشَتِّي ('craving') or simple رَانِي حَابّ.",
  },
  {
    concept: "relative pronoun: that / who",
    category: "grammar",
    shamiAr: "يَلِّي",
    shamiTr: "yalli",
    algerianAr: "لِّي",
    algerianTr: "lli",
    english: "who / that / which",
    trapNote:
      "Both replace every Fusha relative form (الذي/التي/الذين) with one invariant connector! Algiers trims it to a single fast syllable: لِّي.",
  },
  {
    concept: "because",
    category: "grammar",
    shamiAr: "لَأَنُّو / عَشَان",
    shamiTr: "la2anno / 3ashaan",
    algerianAr: "عْلَاخَاطَر / بَاسْكُو",
    algerianTr: "3lakhaTer / baskou",
    english: "because",
    trapNote:
      "Algiers joins عْلَى + خَاطَر ('for the sake of') into عْلَاخَاطَر, or drops straight into French-loan بَاسْكُو (parce que). Shami uses لَأَنُّو or عَشَان.",
  },
  {
    concept: "although / even though",
    category: "grammar",
    shamiAr: "مَع إِنُّو",
    shamiTr: "ma3 inno",
    algerianAr: "مَالْغْرِي",
    algerianTr: "malgri",
    english: "although / even though",
    trapNote:
      "Algiers adopts French malgré effortlessly as مَالْغْرِي (sometimes مَالْغْرِي كُ). Shami stacks مَع إِنُّو ('with that').",
  },
  {
    concept: "before / after (clauses)",
    category: "grammar",
    shamiAr: "قَبِل مَا / بَعْد مَا",
    shamiTr: "2abil ma / ba3d ma",
    algerianAr: "قْبَل مَا / بْعَد مَا",
    algerianTr: "9bel ma / b3ad ma",
    english: "before / after (before a verb)",
    trapNote:
      "Identical grammar! Both insert مَا before a conjugated verb (never a bare infinitive). Just tighten Algiers vowels and pronounce ق firmly.",
  },
  {
    concept: "when (conjunction)",
    category: "grammar",
    shamiAr: "لَمَّا",
    shamiTr: "lamma",
    algerianAr: "كِي",
    algerianTr: "ki",
    english: "when (in statements, not questions)",
    trapNote:
      "Super high-frequency bridge! Every time Shami says لَمَّا ('when I arrive'), Algiers clips down to tiny كِي (كِي نُلْحَق). Neither is a question word.",
  },
  {
    concept: "if (real vs hypothetical)",
    category: "grammar",
    shamiAr: "إِذَا / لَوْ",
    shamiTr: "iza / law",
    algerianAr: "إِذَا / كُون",
    algerianTr: "ida / koun",
    english: "if (real vs 'if only / hypothetical')",
    trapNote:
      "Both share إِذَا for real conditions. For wishes and 'what if' scenarios, Shami uses لَوْ while Algiers uses كُون (literally 'if it were').",
  },
  {
    concept: "better than",
    category: "grammar",
    shamiAr: "أَحْسَن مِن",
    shamiTr: "a7san min",
    algerianAr: "خِير مِن",
    algerianTr: "khir men",
    english: "better than",
    trapNote:
      "Instead of أَحْسَن, Algiers uses invariant خِير ('good/better') with مِن for every gender and number: هَادِي خِير مِن هَادِيك.",
  },
  {
    concept: "more than / less than",
    category: "grammar",
    shamiAr: "أَكْتَر مِن / أَقَلّ مِن",
    shamiTr: "aktar min / a2all min",
    algerianAr: "كْثَر مِن / قَلّ مِن",
    algerianTr: "kther men / 9all men",
    english: "more than / less than",
    trapNote:
      "Algiers clips the leading أَ- off comparatives cleanly: كْثَر مِن and قَلّ مِن. Shami keeps the full أَفْعَل shape (أَكْتَر / أَقَلّ).",
  },
  {
    concept: "as soon as",
    category: "grammar",
    shamiAr: "أَوَّل مَا",
    shamiTr: "awwal ma",
    algerianAr: "غِير كِي",
    algerianTr: "ghir ki",
    english: "as soon as / right when",
    trapNote:
      "Shami builds 'as soon as' with أَوَّل مَا ('first that'). Algiers links غِير ('just') + كِي ('when') into غِير كِي.",
  },
  {
    concept: "next week / last week",
    category: "grammar",
    shamiAr: "الْأُسْبُوع الْجَاي / الْمَاضِي",
    shamiTr: "il-usboo3 il-jaay / il-maaDi",
    algerianAr: "السّْمَانَة الْجَايَّة / لِّي فَاتَت",
    algerianTr: "ssmana ljayya / lli fatet",
    english: "next week / last week",
    trapNote:
      "Double shift: Algiers سْمَانَة (French semaine) is FEMININE, so adjectives agree (الْجَايَّة), and 'last' is لِّي فَاتَت ('the one that passed').",
  },

  // =========================================================================
  // A2 CORE VERBS, HOUSING, PHARMACY, LOANWORDS & BANTER (50 pairs: cp-171 .. cp-220)
  // =========================================================================
  {
    concept: "to buy",
    category: "vocab",
    shamiAr: "يِشْتِرِي",
    shamiTr: "yishtiri",
    algerianAr: "يَشْرِي",
    algerianTr: "yechri",
    english: "to buy",
    trapNote:
      "Shami uses Form VIII (اِشْتَرَى). Algiers uses plain Form I (شْرَى / يَشْرِي), which is shorter and faster in market bargaining.",
  },
  {
    concept: "to pay",
    category: "vocab",
    shamiAr: "يِدْفَع",
    shamiTr: "yidfa3",
    algerianAr: "يْخَلَّص",
    algerianTr: "ykhalleS",
    english: "to pay",
    trapNote:
      "Always link this verb to its pair! In Algiers, دْفَع means 'push', NOT 'pay' — paying is strictly خَلَّص.",
  },
  {
    concept: "to send",
    category: "vocab",
    shamiAr: "يِبْعَت",
    shamiTr: "yib3at",
    algerianAr: "يَبْعَث",
    algerianTr: "yeb3ath",
    english: "to send",
    trapNote:
      "Same root ب-ع-ث! Urban Shami softens ث to ت (yib3at), while Algiers texting and careful speech often keep th/t (yeb3ath).",
  },
  {
    concept: "to take",
    category: "vocab",
    shamiAr: "يَاخُد",
    shamiTr: "yaakhud",
    algerianAr: "يَدِّي",
    algerianTr: "yeddi",
    english: "to take (away / bring along)",
    trapNote:
      "Shami uses أَخَد ('take'). Algiers uses دَّا / يَدِّي ('take / carry off') — watch out, because يَدِّي is unrelated to يَدّ ('hand')!",
  },
  {
    concept: "to look for / search",
    category: "vocab",
    shamiAr: "يْدَوِّر عَلَى",
    shamiTr: "ydawwir 3ala",
    algerianAr: "يْحَوِّس عَلَى",
    algerianTr: "y7awwes 3la",
    english: "to look for / search for",
    trapNote:
      "Algiers حَوَّس means both 'stroll around' and (with عَلَى) 'look for'. Shami uses دَوَّر عَلَى (in Algiers, دَوَّر means 'turn/spin').",
  },
  {
    concept: "to try / test",
    category: "vocab",
    shamiAr: "يْجَرِّب",
    shamiTr: "yjarrib",
    algerianAr: "يْسِيِّي",
    algerianTr: "yseyyi",
    english: "to try / test out",
    trapNote:
      "Algiers conjugates French essayer directly as an Arabic verb: سِيِّيت ('I tried'), نْسِيِّي ('I'll try'). Shami sticks to Arabic جَرَّب.",
  },
  {
    concept: "to move house",
    category: "vocab",
    shamiAr: "يِنْقِل",
    shamiTr: "yin2il",
    algerianAr: "يْرَحَّل",
    algerianTr: "yra77el",
    english: "to move apartments / relocate",
    trapNote:
      "Shami uses نَقَل ('transfer/move house'). Algiers uses رَحَّل (or بَدَّل الدَّار 'change houses') — useful for apartment hunting.",
  },
  {
    concept: "to hurry",
    category: "vocab",
    shamiAr: "يِسْتَعْجِل",
    shamiTr: "yista3jil",
    algerianAr: "يَزْرَب",
    algerianTr: "yezreb",
    english: "to hurry / rush",
    trapNote:
      "Shami builds from عَجَلَة ('haste'). Algiers uses crisp زْرَب — and the participle مَزْرُوب means 'I'm in a rush'.",
  },
  {
    concept: "to arrive",
    category: "vocab",
    shamiAr: "يُوصَل",
    shamiTr: "yooSal",
    algerianAr: "يُلْحَق",
    algerianTr: "yel7a9",
    english: "to arrive / reach",
    trapNote:
      "Algiers understands وَصَل too, especially for texting arrival, yet لْحَق ('reach/catch up/arrive') is the everyday verb on the street.",
  },
  {
    concept: "to choose / pick",
    category: "vocab",
    shamiAr: "يْنَقِّي",
    shamiTr: "yna22i",
    algerianAr: "يْخَيَّر",
    algerianTr: "ykhayyer",
    english: "to choose / pick out",
    trapNote:
      "Shami uses نَقَّى ('pick clean/select') or اخْتَار. Algiers uses Form II خَيَّر ('choose from options', from خِيَار).",
  },
  {
    concept: "to remember",
    category: "vocab",
    shamiAr: "يِتْذَكَّر",
    shamiTr: "yitzakkar",
    algerianAr: "يَشْفَى",
    algerianTr: "yechfa",
    english: "to remember / recall",
    trapNote:
      "Massive vocab surprise! In Shami, شَفَى means 'healed'. In Algiers, شْفَى / يَشْفَى means 'remember' (مَا شْفِيتْش = 'I don't remember').",
  },
  {
    concept: "to ask",
    category: "vocab",
    shamiAr: "يِسْأَل",
    shamiTr: "yis2al",
    algerianAr: "يْسَقْسِي",
    algerianTr: "ysa9si",
    english: "to ask",
    trapNote:
      "One of the most iconic Maghrebi markers! Drop سَأَل completely in Algiers and say سَقْسِي (from classical اسْتَقْصَى 'inquire closely').",
  },
  {
    concept: "to explain",
    category: "vocab",
    shamiAr: "يِشْرَح",
    shamiTr: "yishra7",
    algerianAr: "يْفَهَّم",
    algerianTr: "yfehhem",
    english: "to explain",
    trapNote:
      "Shami prefers شَرَح for structured explanations. Algiers relies on causative فَهَّم ('make someone understand').",
  },
  {
    concept: "to rest / sit comfortably",
    category: "vocab",
    shamiAr: "يِرْتَاح",
    shamiTr: "yirtaa7",
    algerianAr: "يْرَيَّح",
    algerianTr: "yreyye7",
    english: "to rest / relax / stay put",
    trapNote:
      "In Algiers, رَيَّح covers resting, chilling at home, and 'staying put' (رَيَّحْ هْنَا 'stay here'). Shami uses ارْتَاح (and رَيَّح for letting someone else rest).",
  },
  {
    concept: "to leave / keep",
    category: "vocab",
    shamiAr: "يِتْرُك",
    shamiTr: "yitruk",
    algerianAr: "يْخَلِّي",
    algerianTr: "ykhalli",
    english: "to leave behind / let",
    trapNote:
      "Shami uses both تَرَك and خَلَّى, splitting 'leave behind' from 'let'. Algiers leans heavily on خَلِّي for both (خَلِّيهَا هْنَا 'leave it here').",
  },
  {
    concept: "apartment / flat",
    category: "vocab",
    shamiAr: "شُقَّة",
    shamiTr: "shu22a",
    algerianAr: "بَارْطْمَا",
    algerianTr: "barTma",
    english: "apartment / flat",
    trapNote:
      "Everyday housing split: Shami uses Arabic شُقَّة, while Algiers adapts French appartement into compact بَارْطْمَا (or أَبَارْطْمُو).",
  },
  {
    concept: "room / bedroom",
    category: "vocab",
    shamiAr: "غُرْفَة / أُوضَة",
    shamiTr: "ghurfa / ooDa",
    algerianAr: "شُومْبْرَا / بِيت",
    algerianTr: "choumbra / bit",
    english: "room / bedroom",
    trapNote:
      "Watch out for false friend بِيت! In Shami, بَيْت means the whole house; in Algiers, بِيت means ONE room (house is الدَّار), alongside French شُومْبْرَا.",
  },
  {
    concept: "bathroom / shower",
    category: "vocab",
    shamiAr: "حَمَّام",
    shamiTr: "7ammaam",
    algerianAr: "دُوش / طْوَالِيت",
    algerianTr: "douch / Twalit",
    english: "bathroom / toilet",
    trapNote:
      "In Algiers, حَمَّام usually means the traditional public bathhouse! Inside an apartment, people say دُوش (shower room) or طْوَالِيت (toilet).",
  },
  {
    concept: "balcony",
    category: "vocab",
    shamiAr: "بَلَكُونَة",
    shamiTr: "balakoona",
    algerianAr: "بَالْكُون",
    algerianTr: "balkoun",
    english: "balcony",
    trapNote:
      "Same European root, slightly different ending: Shami gives it a feminine -a (بَلَكُونَة), while Algiers keeps French masculine بَالْكُون.",
  },
  {
    concept: "elevator",
    category: "vocab",
    shamiAr: "أَسَانْسِير",
    shamiTr: "asanseer",
    algerianAr: "لَاسُونْسُور",
    algerianTr: "lasounsour",
    english: "elevator / lift",
    trapNote:
      "Both borrow French ascenseur — Algiers fuses the definite article l- directly onto the front (لَاسُونْسُور) and rounds the second vowel.",
  },
  {
    concept: "stairs",
    category: "vocab",
    shamiAr: "دَرَج",
    shamiTr: "daraj",
    algerianAr: "دْرُوج",
    algerianTr: "drouj",
    english: "stairs / staircase",
    trapNote:
      "Shared root, shifted plural! Shami uses collective دَرَج; Algiers uses broken plural دْرُوج ('steps').",
  },
  {
    concept: "electricity",
    category: "vocab",
    shamiAr: "كَهْرَبَا",
    shamiTr: "kahraba",
    algerianAr: "تْرِيسِيتِي",
    algerianTr: "trisiti",
    english: "electricity / power",
    trapNote:
      "Shami uses Arabic كَهْرَبَا (shortened from كَهْرَبَاء). Algiers clips French électricité straight down to تْرِيسِيتِي.",
  },
  {
    concept: "rent (noun)",
    category: "vocab",
    shamiAr: "أَجَار",
    shamiTr: "ajaar",
    algerianAr: "كْرَا",
    algerianTr: "kra",
    english: "rent (monthly housing payment)",
    trapNote:
      "Shami uses أَجَار/إِيجَار. Algiers uses كْرَا (verb: يَكْرِي 'to rent') — essential when talking to landlords.",
  },
  {
    concept: "landlord / owner",
    category: "vocab",
    shamiAr: "صَاحِب الْبَيْت",
    shamiTr: "Saa7ib il-beit",
    algerianAr: "مُول الدَّار",
    algerianTr: "moul ddar",
    english: "landlord / house owner",
    trapNote:
      "Maghreb replaces صَاحِب ('owner') with مُول (m.) / مُولَات (f.): مُول الدَّار ('landlord'), مُول الْحَانُوت ('shopkeeper').",
  },
  {
    concept: "washing machine",
    category: "vocab",
    shamiAr: "غَسَّالَة",
    shamiTr: "ghassaala",
    algerianAr: "مَاشِينَا تَاع الْغْسِيل",
    algerianTr: "machina ta3 lghsil",
    english: "washing machine",
    trapNote:
      "Shami forms a crisp Arabic noun (غَسَّالَة). Algiers describes it with French مَاشِينَا + تَاع ('machine for washing').",
  },
  {
    concept: "fridge",
    category: "vocab",
    shamiAr: "تَلَّاجَة",
    shamiTr: "tallaaja",
    algerianAr: "فْرِيجِيدَار",
    algerianTr: "frigidar",
    english: "refrigerator / fridge",
    trapNote:
      "Shami builds from 'ice' (تَلْج -> تَلَّاجَة). Algiers turns the classic French brand Frigidaire into everyday فْرِيجِيدَار.",
  },
  {
    concept: "air conditioner",
    category: "vocab",
    shamiAr: "مُكَيِّف",
    shamiTr: "mukayyif",
    algerianAr: "كْلِيمَاتِيزُور",
    algerianTr: "klimatizour",
    english: "air conditioner (AC)",
    trapNote:
      "One of the sharpest everyday loanword splits: Arabic مُكَيِّف in Shami vs French climatiseur in Algiers (often shortened to كْلِيم).",
  },
  {
    concept: "pharmacy",
    category: "vocab",
    shamiAr: "صَيْدَلِيَّة",
    shamiTr: "Saydaliyya",
    algerianAr: "فَارْمَاسِي",
    algerianTr: "farmasi",
    english: "pharmacy",
    trapNote:
      "Algiers drops the Arabic term completely in street speech for French فَارْمَاسِي, while Shami keeps صَيْدَلِيَّة.",
  },
  {
    concept: "medicine / pill",
    category: "vocab",
    shamiAr: "دَوَا / حَبَّة",
    shamiTr: "dawa / 7abbe",
    algerianAr: "دْوَا / كَاشِي",
    algerianTr: "dwa / kachi",
    english: "medicine / pill (tablet)",
    trapNote:
      "Both share دَوَا/دْوَا for medicine, then split on tablets: Shami حَبَّة ('seed/pill') vs Algiers كَاشِي (French cachet).",
  },
  {
    concept: "prescription",
    category: "vocab",
    shamiAr: "وَصْفَة",
    shamiTr: "waSfe",
    algerianAr: "لُورْدُونُونْس",
    algerianTr: "lourdonouns",
    english: "medical prescription",
    trapNote:
      "Shami uses وَصْفَة (or رَاشِتَّة in Jordan/Palestine/Egypt). Algiers fuses the article onto French ordonnance: لُورْدُونُونْس.",
  },
  {
    concept: "headache",
    category: "vocab",
    shamiAr: "وَجَع رَاس",
    shamiTr: "waja3 raas",
    algerianAr: "رَاسِي يْضُرْنِي",
    algerianTr: "rasi yDorrni",
    english: "headache / my head hurts",
    trapNote:
      "Algiers prefers the active verb ضَرّ ('harm/hurt') with body parts: رَاسِي يْضُرْنِي ('my head hurts me'). Shami uses وَجَع ('pain/ache').",
  },
  {
    concept: "cold / flu",
    category: "vocab",
    shamiAr: "رَشْح / زُكَام",
    shamiTr: "rash7 / zukaam",
    algerianAr: "بَرْد / غْرِيب",
    algerianTr: "berd / grib",
    english: "cold / flu",
    trapNote:
      "Shami distinguishes runny nose (رَشْح) from heavy cold (زُكَام). Algiers calls it 'catching cold' (ضْرَبْنِي الْبَرْد) or French غْرِيب (grippe).",
  },
  {
    concept: "fever / temperature",
    category: "vocab",
    shamiAr: "حَرَارَة",
    shamiTr: "7araara",
    algerianAr: "سْخَانَة / حُمَّى",
    algerianTr: "skhana / 7oumma",
    english: "fever / high temperature",
    trapNote:
      "Shami asks عِنْدَك حَرَارَة؟ ('do you have a temperature?'). Algiers says عَنْدِي السّْخَانَة or simple حُمَّى.",
  },
  {
    concept: "appointment",
    category: "vocab",
    shamiAr: "مَوْعِد",
    shamiTr: "maw3id",
    algerianAr: "رُونْدِيفُو",
    algerianTr: "roundivou",
    english: "appointment / scheduled meet-up",
    trapNote:
      "Arabic مَوْعِد in Shami vs French rendez-vous in Algiers — used for doctors, banks, and coffee plans alike.",
  },
  {
    concept: "doctor clinic",
    category: "vocab",
    shamiAr: "عِيَادَة / دُكْتُور",
    shamiTr: "3iyaade / duktoor",
    algerianAr: "كَابِينِي / طْبِيب",
    algerianTr: "kabini / Tbib",
    english: "clinic / doctor",
    trapNote:
      "Shami loves عِيَادَة + دُكْتُور. Algiers says كَابِينِي (French cabinet médical) and everyday طْبِيب for the doctor.",
  },
  {
    concept: "mobile phone",
    category: "vocab",
    shamiAr: "مُوبَايِل",
    shamiTr: "moobaayil",
    algerianAr: "بُورْتَابْل",
    algerianTr: "bourtabl",
    english: "mobile phone / smartphone",
    trapNote:
      "Classic English-vs-French tech divide! Shami takes English مُوبَايِل (or خَلَوِي); Algiers takes French portable -> بُورْتَابْل.",
  },
  {
    concept: "phone charger",
    category: "vocab",
    shamiAr: "شَاحِن",
    shamiTr: "shaa7in",
    algerianAr: "شَارْجُور",
    algerianTr: "charjour",
    english: "phone charger",
    trapNote:
      "Shami uses Arabic active participle شَاحِن. Algiers borrows French chargeur (شَارْجُور) and uses verb شَارْجَى ('charged').",
  },
  {
    concept: "discount / sale",
    category: "vocab",
    shamiAr: "خَصْم / تَنْزِيلَات",
    shamiTr: "khaSm / tanzeelaat",
    algerianAr: "صُولْد",
    algerianTr: "Sold",
    english: "discount / sale",
    trapNote:
      "Shami shops advertise تَنْزِيلَات ('price drops') and خَصْم. Algiers storefronts flash French soldes -> صُولْد.",
  },
  {
    concept: "receipt / bill slip",
    category: "vocab",
    shamiAr: "فَاتُورَة",
    shamiTr: "faatoora",
    algerianAr: "تِيكِي",
    algerianTr: "tiki",
    english: "receipt (store slip)",
    trapNote:
      "Algiers calls a paper shop receipt تِيكِي (French ticket de caisse), keeping فَاتُور for utility bills or formal invoices.",
  },
  {
    concept: "traffic jam",
    category: "vocab",
    shamiAr: "أَزْمَة سَيْر",
    shamiTr: "azmit seir",
    algerianAr: "سِيرْكُولَاسْيُو",
    algerianTr: "sirkoulasyon",
    english: "traffic jam",
    trapNote:
      "Shami says أَزْمَة or عَجْقَة ('crowding/jam'). Algiers uses French circulation (سِيرْكُولَاسْيُو) or لُومْبُوتِيَاج (embouteillage).",
  },
  {
    concept: "ticket",
    category: "vocab",
    shamiAr: "تَذْكَرَة",
    shamiTr: "tazkara",
    algerianAr: "بِيِّي",
    algerianTr: "biyyi",
    english: "ticket (bus/flight/metro)",
    trapNote:
      "Shami keeps Arabic تَذْكَرَة (often softened 'tazkara'). Algiers uses French billet -> بِيِّي for transit and flights.",
  },
  {
    concept: "bag / suitcase",
    category: "vocab",
    shamiAr: "شَنْطَة",
    shamiTr: "shanTa",
    algerianAr: "فَالِيزَة / صَاك",
    algerianTr: "valiza / sak",
    english: "bag / suitcase",
    trapNote:
      "Shami covers backpacks, purses, and suitcases under شَنْطَة. Algiers separates صَاك (bag/tote) from فَالِيزَة (suitcase).",
  },
  {
    concept: "eyeglasses",
    category: "vocab",
    shamiAr: "نَظَّارَات",
    shamiTr: "naZZaaraat",
    algerianAr: "نْوَاظَر",
    algerianTr: "nwaZer",
    english: "glasses / sunglasses",
    trapNote:
      "Same root ن-ظ-ر, different plural template! Shami uses sound feminine plural نَظَّارَات; Algiers uses broken plural نْوَاظَر (and French لُونِيت).",
  },
  {
    concept: "welcome home",
    category: "vocab",
    shamiAr: "الْبَيْت بَيْتَك",
    shamiTr: "il-beit beitak",
    algerianAr: "الدَّار دَارَك",
    algerianTr: "ddar darek",
    english: "Make yourself at home! (m.)",
    trapNote:
      "Identical hospitality DNA! Simply swap Shami بَيْت for Algiers دَار — and remember Algiers hosting opens with مَرْحْبَا بِيك.",
  },
  {
    concept: "take care of yourself",
    category: "vocab",
    shamiAr: "دِير بَالَك عَلَى حَالَك",
    shamiTr: "deer baalak 3ala 7aalak",
    algerianAr: "تْهَلَّا فِي رُوحَك",
    algerianTr: "thalla fi rou7ek",
    english: "Take care of yourself! (m.)",
    trapNote:
      "Two beloved farewell lines! Shami says 'watch your mind on yourself' (دِير بَالَك); Algiers says تْهَلَّا فِي رُوحَك (or simply تْهَلَّا!).",
  },
  {
    concept: "thanks for cooking / help",
    category: "vocab",
    shamiAr: "يِسْلَمُو إِيدَيْك",
    shamiTr: "yislamo eideik",
    algerianAr: "يَعْطِيك الصَّحَّة",
    algerianTr: "ya3Tik SSa77a",
    english: "Thank you (for food / effort)!",
    trapNote:
      "Shami praises the host's hands ('may your hands stay safe'). Algiers blesses their health (يَعْطِيك الصَّحَّة — literally 'may God give you health').",
  },
  {
    concept: "get well soon",
    category: "vocab",
    shamiAr: "سَلَامْتَك",
    shamiTr: "salaamtak",
    algerianAr: "رَبِّي يْشَافِيك",
    algerianTr: "rabbi ychafik",
    english: "Get well soon! (m.)",
    trapNote:
      "Both sound super warm! Shami leads with concise سَلَامْتَك (answered الله يْسَلِّمَك). Algiers favors رَبِّي يْشَافِيك ('may God heal you').",
  },
  {
    concept: "good luck / God help you",
    category: "vocab",
    shamiAr: "بِالتَّوْفِيق",
    shamiTr: "bit-tawfee2",
    algerianAr: "رَبِّي يْعَاوْنَك",
    algerianTr: "rabbi y3awnek",
    english: "Good luck / may God help you! (m.)",
    trapNote:
      "Shami wishes success (بِالتَّوْفِيق). Algiers drops warm everyday رَبِّي يْعَاوْنَك whenever someone heads into work, study, or errands.",
  },
  {
    concept: "honestly / between us",
    category: "vocab",
    shamiAr: "بِصَرَاحَة",
    shamiTr: "bi-Saraa7a",
    algerianAr: "بَيْنَاتْنَا",
    algerianTr: "binatna",
    english: "honestly / between us",
    trapNote:
      "Algiers opens candid confessions with بَيْنَاتْنَا ('between us', alongside صَرَاحَةً), giving a cozy conspiratorial vibe like Shami بِصَرَاحَة.",
  },
  {
    concept: "leave it to me",
    category: "vocab",
    shamiAr: "خَلِّيهَا عَلَيّ",
    shamiTr: "khalleeha 3alay",
    algerianAr: "خَلِّي عَلِيَّا",
    algerianTr: "khalli 3liyya",
    english: "Leave it to me / I've got it!",
    trapNote:
      "Almost identical phrasing — just widen the Algiers closing vowel onto -يَّا (3liyya) and drop the dummy feminine object when speaking casually.",
  },
];

export const CONTRAST_PAIRS_A2: ContrastPairSeed[] = makeA2Pairs(
  CONTRAST_PAIRS_A2_RAW,
  85
);
