import type { grammarNotes, lexemes, skills, units } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type UnitInsert = typeof units.$inferInsert;
type GrammarNoteInsert = typeof grammarNotes.$inferInsert;
type SkillInsert = typeof skills.$inferInsert;
type LexemeInsert = typeof lexemes.$inferInsert;

const rule = (
  label: string,
  pattern: string,
  exampleAr: string,
  exampleTr: string,
  exampleEn: string,
  note?: string
) => ({
  label,
  pattern,
  exampleAr,
  examplePlain: stripArabicDiacritics(exampleAr),
  exampleTr,
  exampleEn,
  ...(note ? { note } : {}),
});

interface A2LexSeed {
  id: string;
  unitId: string;
  skillId: string;
  kind?: "word" | "chunk" | "phrase" | "sentence";
  ar: string;
  tr: string[];
  en: string;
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
  source?: "speaq" | "nateq";
  nateqKey?: string;
}

const L = (s: A2LexSeed): LexemeInsert => ({
  id: s.id,
  dialectId: "shami",
  unitId: s.unitId,
  skillId: s.skillId,
  kind: s.kind ?? (s.ar.includes(" ") ? "phrase" : "word"),
  arabicVoweled: s.ar,
  arabicPlain: stripArabicDiacritics(s.ar),
  translit: s.tr,
  translationEn: s.en,
  translationDe: "",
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
  source: s.source ?? "speaq",
  ...(s.nateqKey ? { nateqKey: s.nateqKey } : {}),
});

// ===========================================================================
// URBAN SHAMI (LEVANTINE) A2.1 — UNITS 16–19
// ===========================================================================

export const SHAMI_A2_BAND1_UNITS: UnitInsert[] = [
  {
    id: "shami-u16",
    dialectId: "shami",
    unitNumber: 16,
    slug: "past-storytelling-habitual-chains",
    title: "Past Storytelling & Habitual Chains",
    subtitle: "كان + verb, لَمَّا clauses, بَعْدِين chains & time anchors",
    cefrBand: "A2.1",
    goalSummary:
      "Tell smooth past stories in urban Levantine Shami: describe past habits with كَان + verb, link scenes with لَمَّا, أَوَّل شِي, وْبَعْدِين, and بِالنِّهَايِة, and anchor memories with السَّنِة الْمَاضْيِة and مَع الْوَقْت.",
    icon: "book-open",
    isCheckpoint: false,
    sortOrder: 16,
  },
  {
    id: "shami-u17",
    dialectId: "shami",
    unitNumber: 17,
    slug: "indirect-objects-attached-pronouns",
    title: "Indirect Objects & Attached Pronouns",
    subtitle: "قُلْتِلَّك, عْطِيهَا يَاه, جِبْلْنَا, بَعَتْلْهُن & عَلَيْك / عَلِيكِي",
    cefrBand: "A2.1",
    goalSummary:
      "Snap indirect object endings (-لِي/-لَّك/-لُّه/-لْهَا/-لْنَا/-لْهُن) straight onto Shami verbs, stack double objects with يَاه/يَاهَا, ask everyday favors, and master عَلَيْك / عَلِيكِي and إِلَـ pronouns.",
    icon: "arrow-left-right",
    isCheckpoint: false,
    sortOrder: 17,
  },
  {
    id: "shami-u18",
    dialectId: "shami",
    unitNumber: 18,
    slug: "wishes-obligations-modals",
    title: "Wishes, Obligations & Modals",
    subtitle: "لَازِم, مُمْكِن, بَقْدَر / مَا بَقْدَر, بِدِّي vs حَبِّيت, يَا رَيْت & الْمَفْرُوض",
    cefrBand: "A2.1",
    goalSummary:
      "Handle rules, obligation, permission, ability, polite wants, and regrets using natural Shami modals: الْمَفْرُوض, مُو لَازِم, بَقْدَر / مَا بَقْدَر, فِيِّي, direct بِدِّي vs polite حَبِّيت, يَا رَيْت, and لَوْ كُنْت.",
    icon: "sparkles",
    isCheckpoint: false,
    sortOrder: 18,
  },
  {
    id: "shami-u19",
    dialectId: "shami",
    unitNumber: 19,
    slug: "relative-clauses-comparisons-opinions",
    title: "Relative Clauses, Comparisons & Opinions",
    subtitle: "الِّي, أَكْتَر مِن, أَقَلّ مِن, بِصَرَاحَة, بْرَأْيِي & مَعَك حَقّ",
    cefrBand: "A2.1",
    goalSummary:
      "Connect descriptions effortlessly with invariant الِّي, compare options with أَكْتَر مِن, أَقَلّ مِن, and مِتِل, and back up your opinions with مَعَك حَقّ, بَتَّفِق مَعَك, بِالْعَكْس, and لَأَنُّه.",
    icon: "scale",
    isCheckpoint: false,
    sortOrder: 19,
  },
];

// ===========================================================================
// URBAN SHAMI (LEVANTINE) A2.1 — GRAMMAR NOTES (shami-g16..g19)
// ===========================================================================

export const SHAMI_A2_BAND1_GRAMMAR_NOTES: GrammarNoteInsert[] = [
  {
    id: "shami-g16",
    dialectId: "shami",
    unitId: "shami-u16",
    slug: "past-storytelling-habitual-kaan",
    title: "Past Storytelling: Habitual كَان & لَمَّا Time Chains",
    summary:
      "To talk about past habits ('used to') or ongoing background actions ('was doing'), urban Shami places conjugated كَان directly before a present verb (with or without b-). Chain scenes forward with لَمَّا, أَوَّل شِي, وْبَعْدِين, سَاعِتْهَا, and بِالنِّهَايِة.",
    germanHook: "",
    englishHook:
      "Think of كَان as a movable time-shift switch: both كَان and the second verb agree with the subject. When negating a past habit, put مَا only before كَان (مَا كُنْت أَعْرِف), never on the second verb.",
    rules: [
      rule(
        "Habitual past (used to / was -ing)",
        "كَان (conjugated) + present verb (b- or bare)",
        "لَمَّا كُنْت بِالشَّام كُنْت بْرُوح عَ الْمَطْعَم كِلّ يَوْم.",
        "lamma kunt bish-shaam kunt broo7 3al-maT3am kill yoom.",
        "When I was in Damascus, I used to go to the restaurant every day.",
        "Both verbs match the subject: كُنَّا مْنِحْكِي (we used to talk), كَانُو يِشْتِغْلُو (they used to work)."
      ),
      rule(
        "Negated past habit",
        "مَا + كَان (conjugated) + bare present verb",
        "بِالْأَوَّل مَا كُنْت أَعْرِف أَحْكِي عَرَبِي مْنِيح.",
        "bil-awwal ma kunt a3rif a7ki 3arabi mnee7.",
        "At first, I didn't use to know how to speak Arabic well.",
        "Never use circumfix ما...ش in Shami; plain مَا before كَان does the whole job."
      ),
      rule(
        "Story sequencing chain",
        "أَوَّل شِي … وْبَعْدِين … سَاعِتْهَا … بِالنِّهَايِة",
        "أَوَّل شِي فِقْنَا بَكِّير، وْبَعْدِين طْلِعْنَا عَ الطَّرِيق، وَبِالنِّهَايِة وَصَلْنَا عَ الْوَقْت.",
        "awwal shi fi2na bakkeer, w ba3deen Tli3na 3aT-Tareeq, w bin-nihaaye waSalna 3al-wa2t.",
        "First of all we woke up early, then we hit the road, and in the end we arrived on time."
      ),
      rule(
        "Shift of state (became / started to)",
        "صِرْت / تَعَوَّدْت / ضَلَّيْت + verb",
        "مَع الْوَقْت تَعَوَّدْت عَ الشُّغُل وْصِرْت أَحِبّ الْحَيّ.",
        "ma3 il-wa2t ta3awwadt 3ash-shughul w Sirt a7ibb il-7ayy.",
        "Over time I got used to the work and started to like the neighborhood."
      ),
    ],
    pitfalls: [
      "Leaving كَان frozen in 3m.sg for every subject — it must conjugate (كُنْت, كُنَّا, كَانِت, كَانُو).",
      "Saying مَا كُنْتْش — Shami never wraps negated verbs with -sh; use clean مَا كُنْت.",
      "Dropping gender agreement on past time phrases: السَّنِة الْمَاضْيِة (feminine) vs الشَّهْر الْمَاضِي (masculine).",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "كِي كُنْت … مَا كُنْتْش نَعْرَف",
      explanation:
        "Shami opens past clauses with لَمَّا and negates plainly with مَا كُنْت (plus b- in habitual verbs like كُنْت بْرُوح). Algiers Darja uses كِي for 'when', wraps negated كَان in مَا كُنْتْش, and uses n-/t-/y- without b-.",
    },
    sortOrder: 16,
  },
  {
    id: "shami-g17",
    dialectId: "shami",
    unitId: "shami-u17",
    slug: "indirect-objects-attached-clitics",
    title: "Indirect Objects (-لَـ) & Double Object يَاه",
    summary:
      "Urban Shami glues 'to/for me, you, him, her, us, them' directly onto the verb with -لَـ (-لِي, -لَّك, -لِّك, -لُّه, -لْهَا, -لْنَا, -لْهُن). When a verb already carries that indirect ending, a second pronoun object jumps outside onto يَاه / يَاهَا / يَاهُن.",
    germanHook: "",
    englishHook:
      "Two-slot rule: verb + (-لَـ person) + (يَاه / يَاهَا / يَاهُن thing). Once -لْهَا ('to her') claims the verb slot, 'it' stands right after as يَاه: عْطِيهَا يَاه ('give it to her').",
    rules: [
      rule(
        "Indirect -لَـ attached to verbs",
        "verb + لِي / لَّك / لِّك / لُّه / لْهَا / لْنَا / لْهُن",
        "قُلْتِلَّك يَا بْتْرُوح يَا بْتِسْتَنَّى شْوَيّ.",
        "2ultillak ya btroo7 ya btistanna shwayy.",
        "I told you either go or wait a bit.",
        "Note the vowel shift for gender: قُلْتِلَّك (to a man) vs قُلْتِلِّك (to a woman)."
      ),
      rule(
        "Double objects with يَاه / يَاهَا / يَاهُن",
        "verb + recipient suffix + يَاه (m) / يَاهَا (f) / يَاهُن (pl)",
        "بَعْد مَا تْخَلِّص الْمَلَفّ، عْطِيهَا يَاه أَوْ جِبْلِي يَاه عَ الْمَكْتَب.",
        "ba3d ma tkhalliS il-malaff, 3Teeha yaah aw jibli yaah 3al-maktab.",
        "After you finish the file, give it to her or bring it to me at the office."
      ),
      rule(
        "Everyday favors & requests",
        "imperative + -لِي / -لْنَا",
        "جِبْلْنَا كَاسْتَيْن شَايْ وْشْرَحْلِي هَاد الدَّرْس.",
        "jiblna kaastayn shaay w shra7li haad id-dars.",
        "Bring us two glasses of tea and explain this lesson to me."
      ),
      rule(
        "Standalone عَلَى and إِلَـ pronouns",
        "عَلَيِّ / عَلَيْك / عَلِيكِي / عَلَيْنَا / عَلَيْهُن & إِلِي / إِلَك / إِلِك / إِلْهُن",
        "الْحِسَاب عَلَيْنَا الْيَوْم، مَا عَلَيْك شِي!",
        "il-7saab 3alayna il-yoom, ma 3alayk shi!",
        "The bill is on us today, you don't owe anything!"
      ),
    ],
    pitfalls: [
      "Merging 2m.sg and 2f.sg endings: قُلْتِلَّك / عَلَيْك (m) vs قُلْتِلِّك / عَلِيكِي (f).",
      "Stacking two bare suffixes on one verb instead of splitting the direct object onto يَاه / يَاهَا / يَاهُن.",
      "Dropping the -لَـ bridge before the person on verbs like جَاب or بَعَت (جِبْلْنَا, never جِبْنَا when meaning 'bring FOR us').",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "عْطِيهَالُو / مَا قُلْتْلَكْش",
      explanation:
        "Algiers Darja glues BOTH objects directly onto the verb (عْطِيهَالُو = give it to him, direct before indirect!) and wraps negated indirect verbs in مَا...ش. Shami puts the recipient on the verb and moves the thing out onto يَاه / يَاهَا / يَاهُن.",
    },
    sortOrder: 17,
  },
  {
    id: "shami-g18",
    dialectId: "shami",
    unitId: "shami-u18",
    slug: "wishes-obligations-shami-modals",
    title: "Wishes, Obligations & Modals (بِدِّي vs حَبِّيت & يَا رَيْت)",
    summary:
      "Most Shami modals stay invariable (لَازِم, الْمَفْرُوض, مُمْكِن, مَمْنُوع) and are followed by a bare subjunctive verb (NO b- prefix!). Ability uses conjugated بَقْدَر or pseudo-verb فِيِّي; wishes with يَا رَيْت inflect with pronoun endings (يَا رَيْتْنِي / يَا رَيْتَك). To sound warm instead of blunt, step from بِدِّي down to حَابِب or حَبِّيت.",
    germanHook: "",
    englishHook:
      "Golden rule after modals: drop the b- prefix on the next verb! Say لَازِم رُوح and بِدِّي رُوح (never لَازِم بْرُوح). And remember: حَبِّيت ('I wanted/I'd love') softens requests just like English 'I wanted to ask...'.",
    rules: [
      rule(
        "Obligation & rules (no b- on next verb)",
        "لَازِم / مُو لَازِم / الْمَفْرُوض + bare verb",
        "الْمَفْرُوض نِطْلَع بَكِّير، بَسّ مُو لَازِم نِسْتَعْجِل كْتِير.",
        "il-mafrooD niTla3 bakkeer, bas moo laazim nista3jil kteer.",
        "We're supposed to leave early, but we don't need to rush too much.",
        "Use لَازِمْنِي + noun when 'needing a thing' (لَازِمْنِي وَقْت = I need time)."
      ),
      rule(
        "Ability: بَقْدَر vs فِيِّي",
        "بَقْدَر / مَا بَقْدَر + bare verb | فِيِّي / مَا فِيِّي + bare verb",
        "بَقْدَر أَسَاعْدَك بُكْرَا، بَسّ الْيَوْم مَا فِيِّي أَجِي.",
        "ba2dar asaa3dak bukra, bas il-yoom ma fiyyi aji.",
        "I can help you tomorrow, but today I can't come.",
        "بَقْدَر is pan-Levantine; فِيِّي is especially common in Damascus and Beirut."
      ),
      rule(
        "Politeness ladder: wants & requests",
        "بِدِّي (direct) → حَابِب (soft) → حَبِّيت (warmest)",
        "حَبِّيت أَسْأَلَك إِذَا فِيه إِمْكَانِيِّة نَأَجِّل الْمَوْعِد.",
        "7abbeet as2alak iza fee imkaaniyye n2ajjil il-maw3id.",
        "I wanted to ask you if there's a chance we could postpone the appointment."
      ),
      rule(
        "Wishes & past regrets",
        "يَا رَيْت (+ pronoun/noun) / كَان لَازِم / لَوْ كُنْت",
        "يَا رَيْتْنِي سِمِعْت كَلَامَك، كَان لَازِم أَرُوح أَبْكَر.",
        "ya raytni simi3t kalaamak, kaan laazim aroo7 abkar.",
        "I wish I'd listened to you; I should have gone earlier."
      ),
    ],
    pitfalls: [
      "Keeping b- after a modal — say بَقْدَر أَرُوح and بِدِّي رُوح, never بَقْدَر بْرُوح.",
      "Sounding blunt with بِدِّي in polite requests when حَبِّيت or مُمْكِن أَسْأَل fits much better.",
      "Dropping the pronoun on يَا رَيْت when switching subjects: يَا رَيْتْنِي = I wish I..., يَا رَيْتَك = I wish you (m)....",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "بْغِيت / نْحَبّ / مَا قْدَرْتْش / يَا رِيت",
      explanation:
        "Both dialects share لَازِم and يَا رَيْت, but Shami wants with بِدِّي / حَبِّيت and negates ability as مَا بَقْدَر / مَا قْدِرْت, while Algiers uses نْحَبّ / بْغِيت and wraps ability in مَا نَقْدَرْش / مَا قْدَرْتْش.",
    },
    sortOrder: 18,
  },
  {
    id: "shami-g19",
    dialectId: "shami",
    unitId: "shami-u19",
    slug: "relative-clauses-comparisons-opinions",
    title: "Relative Clauses (الِّي), Comparisons & Opinions",
    summary:
      "Forget Classical الذي / التي / الذين — urban Shami uses one invariable glue word, الِّي (variant: يَلِّي), for every gender and number. Pair adjectives with أَكْتَر مِن / أَقَلّ مِن / مِتِل, then frame debates cleanly with بِصَرَاحَة, بْرَأْيِي, مَعَك حَقّ, and لَأَنُّه.",
    germanHook: "",
    englishHook:
      "Think of الِّي as an all-purpose 'who/that/which' — just drop a resumptive pronoun inside the clause when referring to a thing/object (الْكِتَاب الِّي قَرَيْتُه = 'the book that I read it').",
    rules: [
      rule(
        "Invariant relative الِّي",
        "definite noun + الِّي + clause (with pronoun back-reference)",
        "هَايْ هِيّ الْفِكْرَة الِّي حَكَيْتْلَك عَنْهَا قَبْل هِيك.",
        "haay hiyye il-fikra illi 7akaytlak 3anha 2abl heek.",
        "That's the idea that I told you about before.",
        "Say الِّي for people, objects, singular, and plural — never Fusha الذي/التي."
      ),
      rule(
        "Comparatives with مِن",
        "أَفْعَل comparative + مِن (+ noun/pronoun)",
        "هَاد الْمَطْعَم أَحْسَن مِن هَدَاك، وْسِعْرُه أَقَلّ كَمَان.",
        "haad il-maT3am a7san min hadaak, w si3ro a2all kamaan.",
        "This restaurant is better than that one, and its price is lower too.",
        "Spoken Shami uses ت instead of Classical ث: أَكْتَر مِن (aktar min), never أَكْثَر."
      ),
      rule(
        "Similarity & exact match",
        "مِتِل + noun / نَفْس + الشِّي / بِالزَّبْط",
        "الْجَوّ هُون مِتِل عَمَّان بِالزَّبْط، نَفْس الشِّي!",
        "il-jaww hoon mitil 3ammaan biz-zabT, nafs ish-shi!",
        "The weather here is just like Amman, the exact same thing!"
      ),
      rule(
        "Framing opinions & reasons",
        "بِصَرَاحَة / بْرَأْيِي / مَعَك حَقّ / بِالْعَكْس + لَأَنُّه",
        "بِصَرَاحَة مَعَك حَقّ، لَأَنُّه الْمَوْضُوع أَسْهَل مِن هِيك.",
        "biSaraa7a ma3ak 7a22, la2anno il-mawDoo3 ashal min heek.",
        "Honestly you're right, because the matter is easier than that."
      ),
    ],
    pitfalls: [
      "Using Fusha الذي or التي in spoken conversation — always use الِّي (or Damascus/Beirut يَلِّي).",
      "Forgetting the little pronoun echo inside relative clauses for objects (الْمَلَفّ الِّي بَعَتُّه, 'the file that I sent [it]').",
      "Pronouncing ث inside أَكْتَر or مِثْل — urban Shami cleanly shifts both to ت (aktar, mitil).",
    ],
    contrastOtherDialect: {
      dialectId: "algerian",
      otherLabel: "Algerian Darja",
      otherExample: "لِّي / كْتَر مِن / كِي هَادَا كِي هَدَاك / عْلَخَاطَر",
      explanation:
        "Shami الِّي matches Algiers لِّي in being completely invariant. For 'because', Shami uses لَأَنُّه / مَشَان (مِن شَان) while Algiers favors عْلَخَاطَر / بَاسْكُو. For 'like', Shami says مِتِل where Algiers uses كِي / كِيمَا.",
    },
    sortOrder: 19,
  },
];

// ===========================================================================
// URBAN SHAMI (LEVANTINE) A2.1 — SKILLS (16 micro-skills, 6 lexemes each)
// ===========================================================================

export const SHAMI_A2_BAND1_SKILLS: SkillInsert[] = [
  // Unit 16: Past Storytelling & Habitual Chains
  {
    id: "shami-u16-s1",
    unitId: "shami-u16",
    dialectId: "shami",
    slug: "habitual-kaan-verb-chains",
    title: "Habitual كَان + Verb Chains",
    description: "Conjugate كَان across subjects and pair it with present verbs to describe past habits and background scenes.",
    skillType: "grammar",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g16",
    sortOrder: 1,
  },
  {
    id: "shami-u16-s2",
    unitId: "shami-u16",
    dialectId: "shami",
    slug: "lamma-sequence-connectors",
    title: "لَمَّا Clauses & Sequence Links",
    description: "Open flashbacks with لَمَّا كُنْت and move smoothly through أَوَّل شِي, وْبَعْدِين, سَاعِتْهَا, and بِالنِّهَايِة.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g16",
    sortOrder: 2,
  },
  {
    id: "shami-u16-s3",
    unitId: "shami-u16",
    dialectId: "shami",
    slug: "past-time-anchors",
    title: "Time Anchors & Memory Markers",
    description: "Place stories cleanly in time using السَّنِة الْمَاضْيِة, الشَّهْر الْمَاضِي, مَع الْوَقْت, زَمَان, فَتْرَة, and مَرَّات.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g16",
    sortOrder: 3,
  },
  {
    id: "shami-u16-s4",
    unitId: "shami-u16",
    dialectId: "shami",
    slug: "turning-points-story-vocab",
    title: "Turning Points & Story Vocab",
    description: "Describe change and memory with تَعَوَّدْت, صِرْت, ضَلَّيْت, بَتْذَكَّر, قِصَّة, and طُول الْوَقْت.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g16",
    sortOrder: 4,
  },

  // Unit 17: Indirect Objects & Attached Pronouns
  {
    id: "shami-u17-s1",
    unitId: "shami-u17",
    dialectId: "shami",
    slug: "indirect-qaal-chains",
    title: "Indirect قَال Chains (قُلْتِلَّك)",
    description: "Drill high-frequency -لِي/-لَّك/-لِّك/-لُّه/-لْهَا endings on 'tell/say' with crisp gender contrast.",
    skillType: "morphology",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g17",
    sortOrder: 1,
  },
  {
    id: "shami-u17-s2",
    unitId: "shami-u17",
    dialectId: "shami",
    slug: "double-objects-yaah",
    title: "Double Objects with يَاه",
    description: "Stack recipient + direct object cleanly using عْطِيهَا يَاه, عْطِينِي يَاه, فَرْجِينِي يَاهَا, and جِبْلِي يَاه.",
    skillType: "grammar",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g17",
    sortOrder: 2,
  },
  {
    id: "shami-u17-s3",
    unitId: "shami-u17",
    dialectId: "shami",
    slug: "everyday-favors-clitics",
    title: "Everyday Favors (جِبْلْنَا & بَعَتْلْهُن)",
    description: "Ask for items, messages, and explanations by attaching -لَـ pronouns to core everyday verbs.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g17",
    sortOrder: 3,
  },
  {
    id: "shami-u17-s4",
    unitId: "shami-u17",
    dialectId: "shami",
    slug: "alayk-ila-pronouns",
    title: "عَلَيْك / عَلِيكِي & إِلَـ Endings",
    description: "Master responsibility, turns, café treats, and ownership phrases with عَلَى and إِلَـ pronoun forms.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g17",
    sortOrder: 4,
  },

  // Unit 18: Wishes, Obligations & Modals
  {
    id: "shami-u18-s1",
    unitId: "shami-u18",
    dialectId: "shami",
    slug: "obligation-duty-rules",
    title: "Obligation, Duty & Rules",
    description: "Express expectations, lack of need, urgency, and rules with الْمَفْرُوض, مُو لَازِم, لَازِمْنِي, مُضْطَرّ, مَمْنُوع, and مَسْمُوح.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g18",
    sortOrder: 1,
  },
  {
    id: "shami-u18-s2",
    unitId: "shami-u18",
    dialectId: "shami",
    slug: "ability-possibility-modals",
    title: "Ability & Possibility (بَقْدَر & فِيِّي)",
    description: "Switch smoothly between pan-Levantine بَقْدَر / مَا بَقْدَر, past قْدِرْت, Syrian/Lebanese فِيِّي, and polite مُمْكِن أَسْأَل.",
    skillType: "grammar",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g18",
    sortOrder: 2,
  },
  {
    id: "shami-u18-s3",
    unitId: "shami-u18",
    dialectId: "shami",
    slug: "wants-polite-requests",
    title: "Wants & Soft Requests (بِدِّي vs حَبِّيت)",
    description: "Move naturally across direct desires, soft preferences, and cravings with بِدِّي رُوح, حَابِب, حَبِّيت, بْفَضِّل, نِفْسِي, and جَايْ عَبَالِي.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g18",
    sortOrder: 3,
  },
  {
    id: "shami-u18-s4",
    unitId: "shami-u18",
    dialectId: "shami",
    slug: "wishes-regrets-hypotheticals",
    title: "Wishes, Regrets & Hypotheticals",
    description: "Express 'if only' and hindsight cleanly with يَا رَيْت, يَا رَيْتْنِي, بَتْمَنَّى, كَان لَازِم, لَوْ كُنْت, and مُسْتَحِيل.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g18",
    sortOrder: 4,
  },

  // Unit 19: Relative Clauses, Comparisons & Opinions
  {
    id: "shami-u19-s1",
    unitId: "shami-u19",
    dialectId: "shami",
    slug: "relative-clauses-illi",
    title: "Relative Clauses with الِّي",
    description: "Chain descriptions with invariant الِّي and build essential everyday chunks like الشِّي الِّي, هَاد الِّي, and الِّي صَار.",
    skillType: "grammar",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g19",
    sortOrder: 1,
  },
  {
    id: "shami-u19-s2",
    unitId: "shami-u19",
    dialectId: "shami",
    slug: "comparatives-aktar-a2all",
    title: "Comparatives: أَكْتَر مِن & أَقَلّ مِن",
    description: "Compare people, places, and options with أَكْتَر مِن, أَقَلّ مِن, أَحْسَن مِن, أَسْوَأ مِن, أَسْهَل مِن, and أَهَمّ شِي.",
    skillType: "morphology",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g19",
    sortOrder: 2,
  },
  {
    id: "shami-u19-s3",
    unitId: "shami-u19",
    dialectId: "shami",
    slug: "similarity-contrast-precision",
    title: "Similarity, Contrast & Precision",
    description: "Say 'like', 'the same thing', 'the difference', 'exactly', and 'next level' while anchoring discussions around رَأْي.",
    skillType: "core",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g19",
    sortOrder: 3,
  },
  {
    id: "shami-u19-s4",
    unitId: "shami-u19",
    dialectId: "shami",
    slug: "opinions-agreement-reasoning",
    title: "Opinions, Agreement & Reasons",
    description: "Respond and defend views naturally with مَعَك حَقّ, بَتَّفِق مَعَك, بَعْتَقِد, بِالْعَكْس, فِكْرَة, and لَأَنُّه.",
    skillType: "dialogue",
    stageCount: 5,
    targetLexemeCount: 6,
    grammarNoteId: "shami-g19",
    sortOrder: 4,
  },
];

// ===========================================================================
// URBAN SHAMI (LEVANTINE) A2.1 — 96 TIER-1 LEXEMES (shami-l521..shami-l616)
// ===========================================================================

export const SHAMI_A2_BAND1_LEXEMES: LexemeInsert[] = [
  // =========================================================================
  // UNIT 16: Past Storytelling & Habitual Chains (24 lexemes)
  // =========================================================================

  // shami-u16-s1: Habitual كَان + Verb Chains (6)
  L({
    id: "shami-l521", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "word",
    ar: "كَان", tr: ["kaan", "kan"], en: "he was / it (m) was / used to",
    lit: "he was", pos: "verb", root: "ك-و-ن", gender: "m", grammarTag: "past_habitual",
    notes: "The core Levantine storytelling verb. Put it before a present verb to mean 'used to' or 'was -ing'.",
    exAr: "كَان يِشْتِغِل بِمَكْتَب قَرِيب مِن هُون.", exTr: "kaan yishtighil bmaktab 2areeb min hoon.", exEn: "He used to work in an office near here.", rank: 435,
  }),
  L({
    id: "shami-l522", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "word",
    ar: "كَانِت", tr: ["kaanit", "kanet", "kaanat"], en: "she was / it (f) was / used to",
    lit: "she was", pos: "verb", root: "ك-و-ن", gender: "f", grammarTag: "past_habitual",
    notes: "Used for feminine nouns and also non-human plurals (e.g. 'the streets were crowded').",
    exAr: "الْقَهْوَة كَانِت سُخْنِة وْطَيِّبِة كْتِير.", exTr: "il-2ahwe kaanit sukhne w Tayybe kteer.", exEn: "The coffee was very hot and delicious.", rank: 436,
  }),
  L({
    id: "shami-l523", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "word",
    ar: "كُنَّا", tr: ["kunna", "kenna"], en: "we were / we used to",
    lit: "we were", pos: "verb", root: "ك-و-ن", grammarTag: "past_habitual",
    notes: "Double ن takes a clear shadda! Pair with a 1pl present verb (مْنِـ, nasal assimilation of بْنِـ, or bare نِـ) for shared past habits.",
    exAr: "كُنَّا مْنِقْعُد هُون كِلّ أُسْبُوع.", exTr: "kunna mni23ud hoon kill usboo3.", exEn: "We used to sit here every week.", rank: 437,
  }),
  L({
    id: "shami-l524", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "word",
    ar: "كَانُو", tr: ["kaanu", "kano", "kaanoo"], en: "they were / they used to",
    lit: "they were", pos: "verb", root: "ك-و-ن", grammarTag: "past_habitual",
    notes: "Spoken Levantine spells 3pl past without the silent Classical final alif (كَانُوا → كَانُو).",
    exAr: "النَّاس كَانُو مَبْسُوطِين كْتِير بِالْحَفْلِة.", exTr: "in-naas kaanu mabsooTeen kteer bil-7afle.", exEn: "The people were really happy at the party.", rank: 438,
  }),
  L({
    id: "shami-l525", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "chunk",
    ar: "كُنْت بْرُوح", tr: ["kunt broo7", "kent broo7", "kunt baroo7"], en: "I used to go / I would go",
    lit: "I-was I-go", pos: "phrase", root: "ر-و-ح", grammarTag: "past_habitual",
    notes: "Classic Levantine habitual chain: كَان + b-present. You can also drop the b- (كُنْت رُوح) in fast speech.",
    exAr: "كُنْت بْرُوح عَ الشُّغُل بِالْبَاص كِلّ صُبْح.", exTr: "kunt broo7 3ash-shughul bil-baaS kill Sub7.", exEn: "I used to go to work by bus every morning.", rank: 439,
  }),
  L({
    id: "shami-l526", unitId: "shami-u16", skillId: "shami-u16-s1", kind: "chunk",
    ar: "مَا كُنْت أَعْرِف", tr: ["ma kunt a3rif", "ma kent a3ref"], en: "I didn't use to know / I didn't know",
    lit: "not I-was I-know", pos: "phrase", root: "ع-ر-ف", grammarTag: "negation",
    notes: "Negate ONLY كَان with plain مَا (never circumfix ما...ش), and keep the second verb bare (no b- prefix).",
    exAr: "مَا كُنْت أَعْرِف إِنَّك سَاكِن بِبَيْرُوت.", exTr: "ma kunt a3rif innak saakin bbayroot.", exEn: "I didn't know that you lived in Beirut.", rank: 440,
  }),

  // shami-u16-s2: لَمَّا Clauses & Sequence Connectors (6)
  L({
    id: "shami-l527", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "chunk",
    ar: "لَمَّا كُنْت", tr: ["lamma kunt", "lamma kent"], en: "when I was / when you (m) were",
    lit: "when I-was", pos: "phrase", grammarTag: "past_habitual",
    notes: "The #1 opener for childhood stories and travel flashbacks. Add زْغِير ('young/little') to set the scene fast.",
    exAr: "لَمَّا كُنْت زْغِير كُنْت أَلْعَب بِالشَّارِع.", exTr: "lamma kunt zgheer kunt al3ab bish-shaari3.", exEn: "When I was little, I used to play in the street.", rank: 441,
  }),
  L({
    id: "shami-l528", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "chunk",
    ar: "أَوَّل شِي", tr: ["awwal shi", "awal shee", "awwal shay"], en: "first of all / the first thing",
    lit: "first thing", pos: "phrase", grammarTag: "word_order",
    notes: "Stronger and punchier than بِالْأَوَّل when listing story steps (أَوَّل شِي … تَانِي شِي …).",
    exAr: "أَوَّل شِي شْرِبْنَا قَهْوَة، وْبَعْدِين طْلِعْنَا.", exTr: "awwal shi shribna 2ahwe, w ba3deen Tli3na.", exEn: "First of all we drank coffee, and then we headed out.", rank: 442,
  }),
  L({
    id: "shami-l529", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "chunk",
    ar: "وْبَعْدِين", tr: ["w ba3deen", "u ba3den", "wba3deen"], en: "and then / after that",
    lit: "and after-then", pos: "adv", grammarTag: "word_order",
    notes: "Everyday oral glue linking one past event to the next — in stories, people chain it with rising rhythm.",
    exAr: "وْصَلْنَا عَ الْمَطَار، وْبَعْدِين أَخَدْنَا تَاكْسِي.", exTr: "wSalna 3al-maTaar, w ba3deen akhadna taaksi.", exEn: "We arrived at the airport, and then we took a taxi.", rank: 443,
  }),
  L({
    id: "shami-l530", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "word",
    ar: "سَاعِتْهَا", tr: ["saa3itha", "sa3etha", "saa3etha"], en: "at that moment / right then",
    lit: "her hour / its hour", pos: "adv", root: "س-و-ع", grammarTag: "suffix_pronoun",
    notes: "Built from سَاعَة ('hour/time') + feminine -هَا referring to the situation. Super idiomatic storytelling pivot.",
    exAr: "سَاعِتْهَا فَهِمْت شُو كَان يِقْصُد.", exTr: "saa3itha fahimt shu kaan yi2Sud.", exEn: "Right then I understood what he meant.", rank: 444,
  }),
  L({
    id: "shami-l531", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "chunk",
    ar: "مِن وَقْتْهَا", tr: ["min wa2tha", "men wa2tha", "min waqtha"], en: "since then / ever since",
    lit: "from its time", pos: "phrase", root: "و-ق-ت", grammarTag: "suffix_pronoun",
    notes: "Uses glottal 2 for urban ق in وَقْت ('time'). Links a turning point in the past to today.",
    exAr: "مِن وَقْتْهَا صِرْنَا رِفْقَات كْتِير قَرِيبِين.", exTr: "min wa2tha Sirna rif2aat kteer 2areebeen.", exEn: "Since then we've become really close friends.", rank: 445,
  }),
  L({
    id: "shami-l532", unitId: "shami-u16", skillId: "shami-u16-s2", kind: "chunk",
    ar: "بِالنِّهَايِة", tr: ["bin-nihaaye", "bil-nihaye", "bin-nihaaya"], en: "in the end / at the end",
    lit: "in the ending", pos: "adv", root: "ن-ه-ي", grammarTag: "sun_letter",
    notes: "Sun letter ن absorbs the article ل → bin-nihaaye (never bil-nihaaye in speech!).",
    exAr: "بِالنِّهَايِة كِلّ شِي مِشِي تَمَام.", exTr: "bin-nihaaye kill shi mishi tamaam.", exEn: "In the end everything went smoothly.", rank: 446,
  }),

  // shami-u16-s3: Time Anchors & Memory Markers (6)
  L({
    id: "shami-l533", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "phrase",
    ar: "السَّنِة الْمَاضْيِة", tr: ["is-sine il-maaDye", "is-sene il-madye"], en: "last year",
    lit: "the year the past (f)", pos: "phrase", gender: "f", grammarTag: "gender",
    notes: "سَنِة ('year') is feminine, so الْمَاضْيِة takes the feminine ending. Compare with masculine الشَّهْر الْمَاضِي.",
    exAr: "السَّنِة الْمَاضْيِة سَافَرْت عَ عَمَّان شَهْرَيْن.", exTr: "is-sine il-maaDye saafart 3a 3ammaan shahrayn.", exEn: "Last year I traveled to Amman for two months.", rank: 447,
  }),
  L({
    id: "shami-l534", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "phrase",
    ar: "الشَّهْر الْمَاضِي", tr: ["ish-shahr il-maaDi", "ish-shaher il-maDi"], en: "last month",
    lit: "the month the past (m)", pos: "phrase", gender: "m", grammarTag: "sun_letter",
    notes: "Sun letter ش doubles the article: ish-shahr. Heavy emphatic D (ض) deepens the vowel in il-maaDi.",
    exAr: "الشَّهْر الْمَاضِي بَلَّشْت شُغُل جْدِيد.", exTr: "ish-shahr il-maaDi ballasht shughul jdeed.", exEn: "Last month I started a new job.", rank: 448,
  }),
  L({
    id: "shami-l535", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "phrase",
    ar: "مَع الْوَقْت", tr: ["ma3 il-wa2t", "ma3 el-wa2t", "ma3 il-waqt"], en: "over time / with time",
    lit: "with the time", pos: "phrase", root: "و-ق-ت", grammarTag: "guttural",
    notes: "Pairs ع (3) and urban glottal ق (2). Everyday phrase for gradual learning or adapting to a new city.",
    exAr: "مَع الْوَقْت رَح تِفْهَم كِلّ شِي بْسُهُولِة.", exTr: "ma3 il-wa2t ra7 tifham kill shi bsuhoole.", exEn: "Over time you'll understand everything easily.", rank: 449,
  }),
  L({
    id: "shami-l536", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "word",
    ar: "زَمَان", tr: ["zamaan", "zaman"], en: "a long time ago / the past",
    lit: "time / long ago", pos: "adv", root: "ز-م-ن", source: "nateq", nateqKey: "levantine:زمان",
    notes: "Say مِن زَمَان ('for a long time / a long time ago') and يَا زَمَان ('oh, those old days!').",
    exAr: "زَمَان كَان هَاد الشَّارِع هَادِي كْتِير.", exTr: "zamaan kaan haad ish-shaari3 haadi kteer.", exEn: "A long time ago this street used to be very quiet.", rank: 450,
  }),
  L({
    id: "shami-l537", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "word",
    ar: "فَتْرَة", tr: ["fatra", "fitra"], en: "period / stretch of time",
    lit: "period / interval", pos: "noun", root: "ف-ت-ر", gender: "f", source: "nateq", nateqKey: "levantine:فترة",
    notes: "Very handy for vague durations: فَتْرَة قَصِيرَة ('a short while'), مِن فَتْرَة ('a while ago').",
    exAr: "قَعَدْت بِالشَّام فَتْرَة طَوِيلِة قَبْل السَّفَر.", exTr: "2a3adt bish-shaam fatra Taweele 2abl is-safar.", exEn: "I stayed in Damascus for a long stretch before traveling.", rank: 451,
  }),
  L({
    id: "shami-l538", unitId: "shami-u16", skillId: "shami-u16-s3", kind: "word",
    ar: "مَرَّات", tr: ["marraat", "marrat"], en: "sometimes / at times / times",
    lit: "instances / times", pos: "adv", root: "م-ر-ر", source: "nateq", nateqKey: "levantine:مرات",
    notes: "Plural of مَرَّة ('once'). Don't confuse with مُرَّة ('bitter', used for unsweetened coffee!).",
    exAr: "مَرَّات بْرُوح مَشِي لَمَّا يْكُون الْجَوّ حِلُو.", exTr: "marraat broo7 mashi lamma ykoon il-jaww 7ilu.", exEn: "Sometimes I walk when the weather is nice.", rank: 452,
  }),

  // shami-u16-s4: Turning Points & Story Vocab (6)
  L({
    id: "shami-l539", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "word",
    ar: "تَعَوَّدْت", tr: ["ta3awwadt", "t3awwadt", "ta3awadt"], en: "I got used to / you (m) got used to",
    lit: "I accustomed myself", pos: "verb", root: "ع-و-د", grammarTag: "past_habitual",
    notes: "Always takes عَلَى / عَ before the noun: تَعَوَّدْت عَ الْجَوّ ('I got used to the weather'). Clear shadda on وّ.",
    exAr: "بْسُرْعَة تَعَوَّدْت عَ الْحَيَاة هُون.", exTr: "bsur3a ta3awwadt 3al-7ayaat hoon.", exEn: "I quickly got used to life here.", rank: 453,
  }),
  L({
    id: "shami-l540", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "word",
    ar: "صِرْت", tr: ["Sirt", "Sert", "sirt"], en: "I became / I started to",
    lit: "I became", pos: "verb", root: "ص-ي-ر", grammarTag: "emphatic",
    notes: "Heavy emphatic S (ص). Before a bare present verb, صِرْت means 'started to / now do' (صِرْت أَفْهَم = 'I now understand').",
    exAr: "بَعْد شَهْرَيْن صِرْت أَحْكِي مَع النَّاس عَادِي.", exTr: "ba3d shahrayn Sirt a7ki ma3 in-naas 3aadi.", exEn: "After two months I started talking with people normally.", rank: 454,
  }),
  L({
    id: "shami-l541", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "word",
    ar: "ضَلَّيْت", tr: ["Dallayt", "Dallet", "dallayt"], en: "I kept on / I stayed",
    lit: "I remained", pos: "verb", root: "ض-ل-ل", grammarTag: "emphatic",
    notes: "Heavy D (ض) + doubled لّ. Follow with a verb or participle for continuous past action ('kept doing').",
    exAr: "ضَلَّيْت أَسْتَنَّى نُصّ سَاعَة بَسّ مَا أَجَا.", exTr: "Dallayt astanna nuSS saa3a bas ma aja.", exEn: "I kept waiting for half an hour, but he didn't come.", rank: 455,
  }),
  L({
    id: "shami-l542", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "word",
    ar: "بَتْذَكَّر", tr: ["batzakkar", "betzakkar", "batdhakkar"], en: "I remember",
    lit: "I recall", pos: "verb", root: "ذ-ك-ر", grammarTag: "b-present",
    notes: "Urban Damascus, Beirut, and Amman soften ذ to z here: batzakkar. Doubled كّ takes a crisp shadda.",
    exAr: "بَتْذَكَّر أَوَّل يَوْم إِلِي بِالْجَامْعَة مْنِيح.", exTr: "batzakkar awwal yoom ili bil-jaam3a mnee7.", exEn: "I remember my first day at university clearly.", rank: 456,
  }),
  L({
    id: "shami-l543", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "word",
    ar: "قِصَّة", tr: ["2iSSa", "2oSSa", "qiSSa"], en: "story / tale / whole affair",
    lit: "story", pos: "noun", root: "ق-ص-ص", gender: "f", grammarTag: "emphatic",
    notes: "Combines urban glottal 2 (ق) with doubled heavy SS (صّ). Also used like 'whole saga / matter' (الْقِصَّة طَوِيلِة).",
    exAr: "يَا زَلَمِة، هَايْ قِصَّة طَوِيلِة كْتِير!", exTr: "ya zalame, haay 2iSSa Taweele kteer!", exEn: "Man, that's a really long story!", rank: 457,
  }),
  L({
    id: "shami-l544", unitId: "shami-u16", skillId: "shami-u16-s4", kind: "phrase",
    ar: "طُول الْوَقْت", tr: ["Tool il-wa2t", "Toul el-wa2t", "Tool il-waqt"], en: "the whole time / all along",
    lit: "length of the time", pos: "phrase", grammarTag: "emphatic",
    notes: "Heavy emphatic T (ط). Also builds طُول الْيَوْم ('all day') and طُول الطَّرِيق ('the whole way').",
    exAr: "كُنَّا نِضْحَك طُول الْوَقْت بِالسَّيَّارَة.", exTr: "kunna niD7ak Tool il-wa2t bis-sayyaara.", exEn: "We were laughing the whole time in the car.", rank: 458,
  }),

  // =========================================================================
  // UNIT 17: Indirect Objects & Attached Pronouns (24 lexemes)
  // =========================================================================

  // shami-u17-s1: Indirect قَال Chains (6)
  L({
    id: "shami-l545", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قُلْتِلَّك", tr: ["2ultillak", "2eltellak", "qultillak"], en: "I told you (m)",
    lit: "I-said-to-you (m)", pos: "phrase", root: "ق-و-ل", grammarTag: "suffix_pronoun",
    notes: "Classic fused verb + indirect pronoun: قُلْت + إِلَك → 2ultillak. To a woman, flip the vowel to kasra: قُلْتِلِّك (2ultillik, same unvoweled spelling!).",
    exAr: "قُلْتِلَّك مَا تِسْتَعْجِل، الطَّرِيق فِيه أَزْمِة!", exTr: "2ultillak ma tista3jil, iT-Tareeq fee azme!", exEn: "I told you not to rush, the road is jammed!", rank: 459,
  }),
  L({
    id: "shami-l546", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قُلْتِلْكُن", tr: ["2ultilkun", "2eltelkon", "qultilkun"], en: "I told you all (pl.)",
    lit: "I-said-to-you-all", pos: "phrase", root: "ق-و-ل", grammarTag: "suffix_pronoun",
    notes: "Levantine plural ending -كُن (-kun/-kon), not Fusha -كُمْ. Compare singular قُلْتِلَّك (m) and قُلْتِلِّك (f).",
    exAr: "قُلْتِلْكُن الْمَطْعَم هَاد أَكْلُه بْيِجَنِّن.", exTr: "2ultilkun il-maT3am haad aklu byijannin.", exEn: "I told you all this restaurant's food is amazing.", rank: 460,
  }),
  L({
    id: "shami-l547", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قُلْتِلُّه", tr: ["2ultillo", "2ultillu", "2eltello"], en: "I told him",
    lit: "I-said-to-him", pos: "phrase", root: "ق-و-ل", gender: "m", grammarTag: "suffix_pronoun",
    notes: "3m.sg suffix -ه is pronounced -o/-u (silent h) in Shami. Informal chat spelling also writes قلتلو.",
    exAr: "قُلْتِلُّه إِنِّي رَح أَتَأَخَّر عَشْر دَقَايِق.", exTr: "2ultillo inni ra7 ata2akhkhar 3ashr da2aayi2.", exEn: "I told him that I'll be ten minutes late.", rank: 461,
  }),
  L({
    id: "shami-l548", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قُلْتِلْهَا", tr: ["2ultilha", "2eltelha", "qultilha"], en: "I told her",
    lit: "I-said-to-her", pos: "phrase", root: "ق-و-ل", gender: "f", grammarTag: "suffix_pronoun",
    notes: "Keep the gentle ه audible in -لْهَا ('to her') — in fast speech some speakers whisper it softly: 2ultila.",
    exAr: "قُلْتِلْهَا تِحْكِي مَعِي لَمَّا تُوصَل.", exTr: "2ultilha ti7ki ma3i lamma tooSal.", exEn: "I told her to talk to me when she arrives.", rank: 462,
  }),
  L({
    id: "shami-l549", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قَلِّي", tr: ["2alli", "2ali", "qalli"], en: "he told me",
    lit: "he-said-to-me", pos: "phrase", root: "ق-و-ل", grammarTag: "suffix_pronoun",
    notes: "Long vowel shortens when -لِي attaches: قَال + لِي → قَلِّي (2alli, doubled لّ!). Essential gossip & recap opener.",
    exAr: "قَلِّي رَح يِبْعَت الرِّسَالِة بُكْرَا الصُّبْح.", exTr: "2alli ra7 yib3at ir-risaale bukra iS-Sub7.", exEn: "He told me he'll send the message tomorrow morning.", rank: 463,
  }),
  L({
    id: "shami-l550", unitId: "shami-u17", skillId: "shami-u17-s1", kind: "chunk",
    ar: "قُولِيلِي", tr: ["2ooleeli", "2ulili", "qulili"], en: "tell me! (f)",
    lit: "say! (f) to-me", pos: "phrase", root: "ق-و-ل", gender: "f", grammarTag: "gender",
    notes: "Feminine imperative: قُولِي + لِي → قُولِيلِي. Addressing a man, shorten it to قُلِّي (2ulli = 'tell me!').",
    exAr: "قُولِيلِي بِصَرَاحَة، شُو رَأْيِك بِالْخُطَّة؟", exTr: "2ooleeli biSaraa7a, shu ra2yik bil-khuTTa?", exEn: "Tell me honestly (f), what's your opinion of the plan?", rank: 464,
  }),

  // shami-u17-s2: Double Objects with يَاه (6)
  L({
    id: "shami-l551", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "chunk",
    ar: "عْطِيهَا يَاه", tr: ["3Teeha yaah", "i3Teeha yaah", "a3Teeha yaah"], en: "give it (m) to her!",
    lit: "give-her it (m)", pos: "phrase", root: "ع-ط-ي", grammarTag: "suffix_pronoun",
    notes: "Iconic Shami double-object split! The recipient (-هَا) sits on the verb; the masculine thing jumps outside onto يَاه (f: يَاهَا, pl: يَاهُن). For 'I'll give it to her', say بَعْطِيهَا يَاه / رَح أَعْطِيهَا يَاه.",
    exAr: "إِذَا شِفْت أُخْتِي، عْطِيهَا يَاه لَوْ سَمَحْت.", exTr: "iza shift ukhti, 3Teeha yaah law sama7t.", exEn: "If you see my sister, please give it to her.", rank: 465,
  }),
  L({
    id: "shami-l552", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "chunk",
    ar: "عْطِينِي يَاه", tr: ["3Teeni yaah", "a3Teeni yah", "3tini yaah"], en: "give it (m) to me!",
    lit: "give-me it (m)", pos: "phrase", root: "ع-ط-ي", grammarTag: "suffix_pronoun",
    notes: "Urban imperative drops the leading hamza (أَعْطِينِي → عْطِينِي). Swap يَاه for يَاهَا when asking for a feminine item.",
    exAr: "الْمِفْتَاح عَ الطَّاوْلِة، عْطِينِي يَاه.", exTr: "il-miftaa7 3aT-Taawle, 3Teeni yaah.", exEn: "The key is on the table, give it to me.", rank: 466,
  }),
  L({
    id: "shami-l553", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "word",
    ar: "عْطِينِي", tr: ["3Teeni", "3tini", "a3Teeni"], en: "give me!",
    lit: "give-me (m/f)", pos: "verb", root: "ع-ط-ي", source: "nateq", nateqKey: "levantine:عطيني", grammarTag: "suffix_pronoun",
    notes: "Daily café and shop staple. To a woman say عْطِينِي (same form!); to a group say عْطُونِي (3Tooni).",
    exAr: "عْطِينِي كَاسِة مَيّ بَارْدِة، لَوْ سَمَحْت.", exTr: "3Teeni kaaset mayy baarde, law sama7t.", exEn: "Give me a glass of cold water, please.", rank: 467,
  }),
  L({
    id: "shami-l554", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "chunk",
    ar: "فَرْجِينِي يَاهَا", tr: ["farjeeni yaaha", "farjini yaha"], en: "show it (f) to me!",
    lit: "show-me it (f)", pos: "phrase", grammarTag: "gender",
    notes: "Uses feminine يَاهَا for feminine nouns like الصُّورَة ('photo') or الرِّسَالِة ('message'). فَرْجِينِي is pan-Levantine for 'show me'.",
    exAr: "صَوَّرْت الصُّورَة؟ فَرْجِينِي يَاهَا!", exTr: "Sawwart iS-Soora? farjeeni yaaha!", exEn: "Did you take the photo? Show it to me!", rank: 468,
  }),
  L({
    id: "shami-l555", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "chunk",
    ar: "جِبْلِي يَاه", tr: ["jibli yaah", "jebli yah"], en: "bring it (m) for me!",
    lit: "bring-for-me it (m)", pos: "phrase", root: "ج-ي-ب", grammarTag: "suffix_pronoun",
    notes: "Shortens long vowel in جِيب + لِي → جِبْلِي, then appends يَاه for the masculine object.",
    exAr: "لَمَّا تِرْجَع، جِبْلِي يَاه مَعَك.", exTr: "lamma tirja3, jibli yaah ma3ak.", exEn: "When you come back, bring it for me with you.", rank: 469,
  }),
  L({
    id: "shami-l556", unitId: "shami-u17", skillId: "shami-u17-s2", kind: "chunk",
    ar: "خَلِّيلِي يَاه", tr: ["khalleeli yaah", "5allili yah"], en: "keep it / save it (m) for me!",
    lit: "leave-for-me it (m)", pos: "phrase", root: "خ-ل-ي", grammarTag: "suffix_pronoun",
    notes: "خَلِّي ('let/leave/keep') + لِي + يَاه. Super natural in bakeries, cafés, and borrowing favors.",
    exAr: "لَا تْكُبّ الدَّفْتَر، خَلِّيلِي يَاه هُون.", exTr: "la tkubb id-daftar, khalleeli yaah hoon.", exEn: "Don't throw out the notebook, keep it for me here.", rank: 470,
  }),

  // shami-u17-s3: Everyday Favors (6)
  L({
    id: "shami-l557", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "جِبْلْنَا", tr: ["jiblna", "jeblna", "jibelna"], en: "bring us / get for us!",
    lit: "bring-for-us", pos: "phrase", root: "ج-ي-ب", grammarTag: "suffix_pronoun",
    notes: "Restaurant staple! جِيب + لْنَا shortens to jiblna. Add a plural noun or item right after.",
    exAr: "جِبْلْنَا حُمُّص وْفَطَايِر، لَوْ سَمَحْت.", exTr: "jiblna 7ummuS w faTaayir, law sama7t.", exEn: "Bring us hummus and savory pastries, please.", rank: 471,
  }),
  L({
    id: "shami-l558", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "بَعَتْلْهُن", tr: ["ba3atlhun", "ba3atelhun", "ba3atlhom"], en: "he sent to them",
    lit: "he-sent-to-them", pos: "phrase", root: "ب-ع-ت", grammarTag: "suffix_pronoun",
    notes: "Urban Damascus and Beirut favor -هُن (-hun) for 'them'; Amman often uses -هُم (-hum). Imperative 'send to them!' is ابْعَتْلْهُن (ib3atlhun).",
    exAr: "بَعَتْلْهُن الْعِنْوَان عَ التِّلِيفُون قَبْل سَاعَة.", exTr: "ba3atlhun il-3inwaan 3at-tileefoon 2abl saa3a.", exEn: "He sent them the address on the phone an hour ago.", rank: 472,
  }),
  L({
    id: "shami-l559", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "بَعَتْلَك", tr: ["ba3atlak", "ba3atelak"], en: "he sent to you (m)",
    lit: "he-sent-to-you (m)", pos: "phrase", root: "ب-ع-ت", gender: "m", grammarTag: "suffix_pronoun",
    notes: "Notice the difference from 'I sent you (m)': بَعَتّْلَك (ba3attlak, double ت) vs بَعَتْلَك ('he sent you').",
    exAr: "بَعَتْلَك الْمَلَفّ الْيَوْم الصُّبْح وَلَّا لَسَّا؟", exTr: "ba3atlak il-malaff il-yoom iS-Sub7 walla lissa?", exEn: "Did he send you the file this morning or not yet?", rank: 473,
  }),
  L({
    id: "shami-l560", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "حَكَالِي", tr: ["7akaali", "7akali", "hakaali"], en: "he told me",
    lit: "he-spoke-to-me", pos: "phrase", root: "ح-ك-ي", grammarTag: "suffix_pronoun",
    notes: "حَكَى means both 'speak' and 'tell' in Shami; add -لِي/-لَك/-لْهَا/-لْهُن for the listener!",
    exAr: "صَاحْبِي حَكَالِي عَن هَاد الْمَطْعَم مِن قَبْل.", exTr: "Saa7bi 7akaali 3an haad il-maT3am min 2abl.", exEn: "My friend told me about this restaurant before.", rank: 474,
  }),
  L({
    id: "shami-l561", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "شْرَحْلِي", tr: ["shra7li", "eshra7li", "shrahli"], en: "explain to me! (m)",
    lit: "explain-to-me", pos: "phrase", root: "ش-ر-ح", grammarTag: "suffix_pronoun",
    notes: "Clear throat ح (7) right before لِي. To a woman, say شْرَحِيلِي (shra7eeli).",
    exAr: "شْرَحْلِي كِيف بْيِشْتِغِل هَاد التَّطْبِيق.", exTr: "shra7li keef byishtighil haad it-taTbee2.", exEn: "Explain to me how this app works.", rank: 475,
  }),
  L({
    id: "shami-l562", unitId: "shami-u17", skillId: "shami-u17-s3", kind: "chunk",
    ar: "عْمِلْلِي", tr: ["3milli", "3melly", "a3melli"], en: "make / do for me! (m)",
    lit: "make-for-me", pos: "phrase", root: "ع-م-ل", grammarTag: "suffix_pronoun",
    notes: "Café staple: عْمِلْلِي قَهْوَة وَسَط ('make me a medium coffee'). Pronounced with a crisp double l.",
    exAr: "عْمِلْلِي مَعْرُوف، سَكِّر الْبَاب وْرَاك.", exTr: "3milli ma3roof, sakkir il-baab wraak.", exEn: "Do me a favor, close the door behind you.", rank: 476,
  }),

  // shami-u17-s4: عَلَيْك / عَلِيكِي & إِلَـ Endings (6)
  L({
    id: "shami-l563", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "عَلَيْك", tr: ["3alayk", "3aleik", "3alek"], en: "on you (m) / you owe / your turn",
    lit: "upon you (m)", pos: "pronoun", gender: "m", grammarTag: "suffix_pronoun",
    notes: "Used for turns, debts, and blessings: الْحِسَاب عَلَيْك ('the bill is on you'), سَلَامْتَك / الله عَلَيْك!",
    exAr: "الْيَوْم الدَّوْر عَلَيْك تْجِيب الْقَهْوَة!", exTr: "il-yoom id-door 3alayk tjeeb il-2ahwe!", exEn: "Today it's your turn (m) to bring the coffee!", rank: 477,
  }),
  L({
    id: "shami-l564", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "عَلِيكِي", tr: ["3aleeki", "3alayki", "3aleki"], en: "on you (f) / you (f) owe / your turn",
    lit: "upon you (f)", pos: "pronoun", gender: "f", grammarTag: "gender",
    notes: "Crucial gender pair with عَلَيْك! Keep the final -i clear and long so the feminine address shines.",
    exAr: "عَلِيكِي شُغُل كْتِير هَاد الْأُسْبُوع وَلَّا خَفِيف؟", exTr: "3aleeki shughul kteer haad il-usboo3 walla khafeef?", exEn: "Do you (f) have a lot of work this week or is it light?", rank: 478,
  }),
  L({
    id: "shami-l565", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "عَلَيْنَا", tr: ["3alayna", "3alena", "3aleina"], en: "on us / it's our treat / we owe",
    lit: "upon us", pos: "pronoun", grammarTag: "suffix_pronoun",
    notes: "Iconic café phrase: هَالْمَرَّة عَلَيْنَا ('this time it's on us!'). Also means 'we have an obligation/exam'.",
    exAr: "خَلَص، الْغَدَا الْيَوْم عَلَيْنَا!", exTr: "khalaS, il-ghada il-yoom 3alayna!", exEn: "That's it, lunch today is on us!", rank: 479,
  }),
  L({
    id: "shami-l566", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "عَلَيْهُن", tr: ["3alayhun", "3alehun", "3alayhom"], en: "on them / they owe / their turn",
    lit: "upon them", pos: "pronoun", grammarTag: "suffix_pronoun",
    notes: "Damascus/Beirut use -hun; Amman often uses عَلَيْهُم (3alayhum). Both are immediately understood.",
    exAr: "بُكْرَا عَلَيْهُن امْتِحَان صَعِب كْتِير.", exTr: "bukra 3alayhun imti7aan Sa3ib kteer.", exEn: "Tomorrow they have a really tough exam.", rank: 480,
  }),
  L({
    id: "shami-l567", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "إِلَك", tr: ["ilak", "elak"], en: "for you (m) / to you / yours",
    lit: "to-you (m)", pos: "pronoun", gender: "m", grammarTag: "suffix_pronoun",
    notes: "Standalone 'for/to' stem (إِلِي, إِلَك, إِلِك, إِلُه, إِلْهَا, إِلْنَا, إِلْهُن). Feminine addressee: إِلِك (ilik).",
    exAr: "هَاد الْكِتَاب إِلَك، خُدُه مَعَك.", exTr: "haad il-kitaab ilak, khudo ma3ak.", exEn: "This book is for you (m), take it with you.", rank: 481,
  }),
  L({
    id: "shami-l568", unitId: "shami-u17", skillId: "shami-u17-s4", kind: "chunk",
    ar: "إِلْهُن", tr: ["ilhun", "elhon", "ilhum"], en: "for them / to them / theirs",
    lit: "to-them", pos: "pronoun", grammarTag: "suffix_pronoun",
    notes: "Also builds time-span idioms like إِلْهُن سَنِة هُون ('they've been here a year'). Amman alt: إِلْهُم (ilhum).",
    exAr: "إِلْهُن سَنْتَيْن سَاكْنِين بِهَاد الْحَيّ.", exTr: "ilhun santayn saakneen bhaad il-7ayy.", exEn: "They've been living in this neighborhood for two years.", rank: 482,
  }),

  // =========================================================================
  // UNIT 18: Wishes, Obligations & Modals (24 lexemes)
  // =========================================================================

  // shami-u18-s1: Obligation, Duty & Rules (6)
  L({
    id: "shami-l569", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "word",
    ar: "الْمَفْرُوض", tr: ["il-mafrooD", "el-mafroud", "il-mafruD"], en: "supposed to / ought to / ideally",
    lit: "the prescribed", pos: "adv", root: "ف-ر-ض", grammarTag: "emphatic",
    notes: "Invariable modal followed by a bare verb (no b- prefix!). Ends in heavy emphatic D (ض).",
    exAr: "الْمَفْرُوض نُوصَل قَبْل السَّاعَة تْمَانْيِة.", exTr: "il-mafrooD nooSal 2abl is-saa3a tmaanye.", exEn: "We're supposed to arrive before eight o'clock.", rank: 483,
  }),
  L({
    id: "shami-l570", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "chunk",
    ar: "مُو لَازِم", tr: ["moo laazim", "mu lazem"], en: "not necessary / shouldn't",
    lit: "not necessary", pos: "phrase", grammarTag: "negation",
    regionNote: "Damascus/Syria/Beirut مُو; Amman/Palestine often say مِش لَازِم",
    notes: "Softens obligations into 'no need to' or 'you shouldn't'. Always keep the following verb bare (no b-).",
    exAr: "مُو لَازِم تِدْفَع هَلَّق، بَعْدِين بْنِتْحَاسَب.", exTr: "moo laazim tidfa3 halla2, ba3deen bnit7aasab.", exEn: "No need to pay right now, we'll settle up later.", rank: 484,
  }),
  L({
    id: "shami-l571", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "chunk",
    ar: "لَازِمْنِي", tr: ["laazimni", "lazemni"], en: "I need (a thing)",
    lit: "necessary-for-me", pos: "phrase", root: "ل-ز-م", grammarTag: "suffix_pronoun",
    notes: "Attach a pronoun to لَازِم to say 'I/you/he need(s) [a noun]': لَازِمْنِي شْوَيّ وَقْت ('I need a little time').",
    exAr: "لَازِمْنِي دَفْتَر جْدِيد وْقَلَم لِلشُّغُل.", exTr: "laazimni daftar jdeed w 2alam lish-shughul.", exEn: "I need a new notebook and a pen for work.", rank: 485,
  }),
  L({
    id: "shami-l572", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "word",
    ar: "مُضْطَرّ", tr: ["muDTarr", "moDTarr", "mudtarr"], en: "forced to / having no choice (m)",
    lit: "compelled", pos: "adj", root: "ض-ر-ر", gender: "m", grammarTag: "emphatic",
    notes: "Double heavy emphatics (ض + ط) plus final shadda on رّ! Feminine: مُضْطَرَّة (muDTarra); pl: مُضْطَرِّين.",
    exAr: "أَنَا مُضْطَرّ أَرُوح هَلَّق، عِنْدِي مَوْعِد.", exTr: "ana muDTarr aroo7 halla2, 3indi maw3id.", exEn: "I have to leave right now, I have an appointment.", rank: 486,
  }),
  L({
    id: "shami-l573", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "word",
    ar: "مَمْنُوع", tr: ["mamnoo3", "mamnou3"], en: "forbidden / not allowed",
    lit: "prohibited", pos: "adj", root: "م-ن-ع", grammarTag: "guttural",
    notes: "Clear throat ع (3) at the end. Pair with a noun (مَمْنُوع التَّدْخِين) or a bare verb (مَمْنُوع تْفُوت).",
    exAr: "هُون مَمْنُوع تْصَوِّر، لَوْ سَمَحْت.", exTr: "hoon mamnoo3 tSawwir, law sama7t.", exEn: "Taking photos isn't allowed here, please.", rank: 487,
  }),
  L({
    id: "shami-l574", unitId: "shami-u18", skillId: "shami-u18-s1", kind: "word",
    ar: "مَسْمُوح", tr: ["masmoo7", "masmou7"], en: "allowed / permitted",
    lit: "permitted", pos: "adj", root: "س-م-ح", grammarTag: "guttural",
    notes: "Sharp breathy ح (7) at the end — same root as لَوْ سَمَحْت ('excuse me / please').",
    exAr: "مَسْمُوح نِدْخُل بِالْقَهْوَة وَلَّا مَمْنُوع؟", exTr: "masmoo7 nidkhul bil-2ahwe walla mamnoo3?", exEn: "Are we allowed to go in with the coffee or is it forbidden?", rank: 488,
  }),

  // shami-u18-s2: Ability & Possibility (6)
  L({
    id: "shami-l575", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "word",
    ar: "بَقْدَر", tr: ["ba2dar", "baqdar", "b2dar"], en: "I can / I am able to",
    lit: "I-am-able", pos: "verb", root: "ق-د-ر", grammarTag: "b-present",
    notes: "Pan-Levantine ability verb. Follow with a bare subjunctive verb (بَقْدَر أَسَاعْدَك, never بَقْدَر بْسَاعْدَك!).",
    exAr: "بَقْدَر أَجِي عِنْدَك بُكْرَا بَعْد الضُّهْر.", exTr: "ba2dar aji 3indak bukra ba3d iD-Duhr.", exEn: "I can come over to your place tomorrow afternoon.", rank: 489,
  }),
  L({
    id: "shami-l576", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "chunk",
    ar: "مَا بَقْدَر", tr: ["ma ba2dar", "ma baqdar"], en: "I can't / I'm not able to",
    lit: "not I-can", pos: "phrase", root: "ق-د-ر", grammarTag: "negation",
    notes: "Plain مَا negates present ability in Shami — zero -sh suffix! Keep the second verb bare.",
    exAr: "مَا بَقْدَر أَطْلَع الْيَوْم، كْتِير مَشْغُول.", exTr: "ma ba2dar aTla3 il-yoom, kteer mashghool.", exEn: "I can't go out today, I'm really busy.", rank: 490,
  }),
  L({
    id: "shami-l577", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "word",
    ar: "قْدِرْت", tr: ["2dirt", "2dert", "qdirt"], en: "I managed to / I was able to",
    lit: "I-was-able", pos: "verb", root: "ق-د-ر", grammarTag: "past_habitual",
    notes: "Negate with مَا قْدِرْت ('I couldn't / didn't manage to'). Urban glottal 2 opens the cluster cleanly.",
    exAr: "أَخِيراً قْدِرْت أَخَلِّص الْمَشْرُوع الْيَوْم.", exTr: "akheeran 2dirt akhalliS il-mashroo3 il-yoom.", exEn: "Finally I managed to finish the project today.", rank: 491,
  }),
  L({
    id: "shami-l578", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "word",
    ar: "فِيِّي", tr: ["fiyyi", "fiyi", "fiyye"], en: "I can / am able to",
    lit: "in-me (is ability)", pos: "verb", source: "nateq", nateqKey: "levantine:فيي", regionNote: "Common in Damascus & Beirut; Amman favors فِينِي", grammarTag: "pseudo_verb",
    notes: "Pseudo-verb conjugated with pronoun endings: فِيِّي, فِيك, فِيكِي, فِينَا, فِيهُن. Same grammar as بَقْدَر!",
    exAr: "فِيِّي أَسْأَلَك سُؤَال سَرِيع لَوْ سَمَحْت؟", exTr: "fiyyi as2alak su2aal saree3 law sama7t?", exEn: "Can I ask you a quick question, please?", rank: 492,
  }),
  L({
    id: "shami-l579", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "chunk",
    ar: "مَا فِيِّي", tr: ["ma fiyyi", "ma fiyi"], en: "I cannot / I'm unable to",
    lit: "not in-me", pos: "phrase", source: "nateq", nateqKey: "levantine:ما فيي", regionNote: "Damascus/Beirut alt to مَا فِينِي", grammarTag: "negation",
    notes: "Warm, softer refusal than مَا بَقْدَر in everyday Syrian and Lebanese speech. Follow with a bare verb.",
    exAr: "آسِف، مَا فِيِّي أَرُدّ هَلَّق، بَحْكِيك بَعْدِين.", exTr: "aasif, ma fiyyi arudd halla2, ba7keek ba3deen.", exEn: "Sorry, I can't answer right now, I'll call you later.", rank: 493,
  }),
  L({
    id: "shami-l580", unitId: "shami-u18", skillId: "shami-u18-s2", kind: "phrase",
    ar: "مُمْكِن أَسْأَل", tr: ["mumkin as2al", "momken as2al"], en: "may I ask / can I ask",
    lit: "possible I-ask", pos: "phrase", grammarTag: "word_order",
    notes: "Drop b- after مُمْكِن: مُمْكِن أَسْأَل, مُمْكِن أَطْلُب ('may I order'), مُمْكِن تْسَاعِدْنِي ('could you help me').",
    exAr: "لَوْ سَمَحْت، مُمْكِن أَسْأَل وِين الْمَحَطَّة؟", exTr: "law sama7t, mumkin as2al ween il-ma7aTTa?", exEn: "Excuse me, may I ask where the station is?", rank: 494,
  }),

  // shami-u18-s3: Wants & Soft Requests (6)
  L({
    id: "shami-l581", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "word",
    ar: "حَبِّيت", tr: ["7abbeet", "7abbet", "habbeet"], en: "I'd love to / I wanted (politely) / I liked",
    lit: "I-loved / liked", pos: "verb", root: "ح-ب-ب", grammarTag: "past_habitual",
    notes: "In Shami, past حَبِّيت before a verb softens requests way beyond direct بِدِّي — just like 'I wanted to ask...'!",
    exAr: "حَبِّيت أَشْكُرَك كْتِير عَ مُسَاعَدْتَك.", exTr: "7abbeet ashkurak kteer 3a musaa3adtak.", exEn: "I wanted to thank you very much for your help.", rank: 495,
  }),
  L({
    id: "shami-l582", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "chunk",
    ar: "بِدِّي رُوح", tr: ["biddi roo7", "beddi rou7", "biddi ru7"], en: "I want to go",
    lit: "my-wish I-go", pos: "phrase", grammarTag: "pseudo_verb",
    notes: "Direct everyday want: بِدِّي + bare subjunctive verb (never بِدِّي بْرُوح!). Use حَابِب or حَبِّيت to sound gentler.",
    exAr: "بِدِّي رُوح عَ الْبَيْت بَكِّير الْيَوْم.", exTr: "biddi roo7 3al-bayt bakkeer il-yoom.", exEn: "I want to go home early today.", rank: 496,
  }),
  L({
    id: "shami-l583", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "word",
    ar: "حَابِب", tr: ["7aabib", "7abeb", "haabib"], en: "feeling like / would like to (m)",
    lit: "liking (participle)", pos: "adj", root: "ح-ب-ب", gender: "m", grammarTag: "gender",
    notes: "Active participle sitting right between blunt بِدِّي and gentle حَبِّيت. Feminine: حَابَّة (7aabbe); plural: حَابِّين.",
    exAr: "حَابِب أَجَرِّب الْأَكْل الشَّامِي اللَّيْلِة.", exTr: "7aabib ajarrib il-akl ish-shaami il-layle.", exEn: "I'd like to try Levantine food tonight.", rank: 497,
  }),
  L({
    id: "shami-l584", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "word",
    ar: "بْفَضِّل", tr: ["bfaDDil", "bfaDDel", "bfaddil"], en: "I prefer / I'd rather",
    lit: "I-prefer", pos: "verb", root: "ف-ض-ل", grammarTag: "b-present",
    notes: "Heavy emphatic D with shadda (ضّ). Pair with bare verbs (بْفَضِّل أَقْعُد جُوَّا) or nouns.",
    exAr: "بْفَضِّل أَشْرَب شَايْ بِالنَّعْنَع عَ الصُّبْح.", exTr: "bfaDDil ashrab shaay bin-na3na3 3aS-Sub7.", exEn: "I prefer to drink mint tea in the morning.", rank: 498,
  }),
  L({
    id: "shami-l585", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "word",
    ar: "نِفْسِي", tr: ["nifsi", "nafsi"], en: "I really wish / I'm dying to",
    lit: "my soul / appetite", pos: "phrase", root: "ن-ف-س", regionNote: "Strongest in Amman & Palestine; Damascus & Beirut lean toward عَبَالِي / بَتْمَنَّى", grammarTag: "pseudo_verb",
    notes: "Takes pronoun suffixes like a pseudo-verb: نِفْسِي, نِفْسَك, نِفْسِك, نِفْسْنَا. Adds warm longing beyond بِدِّي!",
    exAr: "نِفْسِي أَسَافِر عَ الْبَحْر هَاد الصَّيْف.", exTr: "nifsi asaafir 3al-ba7r haad iS-Sayf.", exEn: "I'm dying to travel to the sea this summer.", rank: 499,
  }),
  L({
    id: "shami-l586", unitId: "shami-u18", skillId: "shami-u18-s3", kind: "phrase",
    ar: "جَايْ عَبَالِي", tr: ["jaay 3abaali", "jai 3a bali", "jaay 3a baali"], en: "I feel like / I'm in the mood for",
    lit: "coming on-my-mind", pos: "phrase", grammarTag: "pseudo_verb",
    notes: "Ultra-natural Levantine idiom for cravings and spontaneous plans! Swap -ي for -َك/-ِك: جَايْ عَبَالَك؟",
    exAr: "جَايْ عَبَالِي فِنْجَان قَهْوَة وْقِطْعِة حِلُو.", exTr: "jaay 3abaali finjaan 2ahwe w 2iT3et 7ilu.", exEn: "I'm in the mood for a cup of coffee and a piece of sweet.", rank: 500,
  }),

  // shami-u18-s4: Wishes, Regrets & Hypotheticals (6)
  L({
    id: "shami-l587", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "chunk",
    ar: "يَا رَيْت", tr: ["ya rayt", "ya reit", "ya ret"], en: "I wish / if only",
    lit: "oh would-that", pos: "phrase", grammarTag: "word_order",
    notes: "Follow with a past verb for impossible/regret wishes or a noun/clause for heartfelt hopes.",
    exAr: "يَا رَيْت الْجَوّ يْضَلّ هِيك كِلّ الْأُسْبُوع!", exTr: "ya rayt il-jaww yDall heek kill il-usboo3!", exEn: "I wish the weather stays like this all week!", rank: 501,
  }),
  L({
    id: "shami-l588", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "chunk",
    ar: "يَا رَيْتْنِي", tr: ["ya raytni", "ya reitni", "ya retni"], en: "I wish I had / if only I were",
    lit: "oh wish-me", pos: "phrase", grammarTag: "suffix_pronoun",
    notes: "يَا رَيْت takes pronoun suffixes! Drill يَا رَيْتْنِي (I), يَا رَيْتَك (you m), يَا رَيْتِك (you f), يَا رَيْتْنَا (we).",
    exAr: "يَا رَيْتْنِي أَخَدْت جَاكِيت، الْجَوّ بَارِد كْتِير.", exTr: "ya raytni akhadt jaakeet, il-jaww baarid kteer.", exEn: "I wish I had taken a jacket, it's really cold.", rank: 502,
  }),
  L({
    id: "shami-l589", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "word",
    ar: "بَتْمَنَّى", tr: ["batmanna", "betmanna"], en: "I hope / I wish",
    lit: "I-wish", pos: "verb", root: "م-ن-ي", grammarTag: "b-present",
    notes: "Double نّ takes a clear shadda. Polite closer for messages: بَتْمَنَّالَك يَوْم حِلُو ('I wish you a great day').",
    exAr: "بَتْمَنَّى تِنْبِسِط بِرِحْلْتَك عَ الشَّام.", exTr: "batmanna tinbisiT bri7ltak 3ash-shaam.", exEn: "I hope you enjoy your trip to Damascus.", rank: 503,
  }),
  L({
    id: "shami-l590", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "chunk",
    ar: "كَان لَازِم", tr: ["kaan laazim", "kan lazem"], en: "should have / was supposed to",
    lit: "it-was necessary", pos: "phrase", grammarTag: "past_habitual",
    notes: "Put كَان in front of لَازِم to turn obligation into hindsight or gentle regret. Keep the following verb bare!",
    exAr: "كَان لَازِم نِحْجِز طَاوْلِة قَبْل مَا نِيجِي.", exTr: "kaan laazim ni7jiz Taawle 2abl ma neeji.", exEn: "We should have booked a table before coming.", rank: 504,
  }),
  L({
    id: "shami-l591", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "chunk",
    ar: "لَوْ كُنْت", tr: ["law kunt", "law kent"], en: "if I were / if I had been",
    lit: "if I-were", pos: "phrase", grammarTag: "past_habitual",
    notes: "Classic hypothetical opener: لَوْ كُنْت مَحَلَّك ('if I were in your place...'). Pair with كُنْت ('I would have').",
    exAr: "لَوْ كُنْت مَحَلَّك كُنْت بَاخُد الْفُرْصَة.", exTr: "law kunt ma7allak kunt baakhud il-furSa.", exEn: "If I were in your place, I'd take the opportunity.", rank: 505,
  }),
  L({
    id: "shami-l592", unitId: "shami-u18", skillId: "shami-u18-s4", kind: "word",
    ar: "مُسْتَحِيل", tr: ["musta7eel", "mosta7il", "mustaheel"], en: "impossible / no way",
    lit: "impossible", pos: "adj", root: "ح-و-ل", grammarTag: "guttural",
    notes: "Sharp throat ح (7) + long ee (ي). Great emphatic reaction word when someone makes a wild claim!",
    exAr: "مُسْتَحِيل يْخَلِّص كِلّ هَاد الشُّغُل بْيَوْم وَاحِد!", exTr: "musta7eel ykhalliS kill haad ish-shughul byoom waa7id!", exEn: "No way he finishes all that work in a single day!", rank: 506,
  }),

  // =========================================================================
  // UNIT 19: Relative Clauses, Comparisons & Opinions (24 lexemes)
  // =========================================================================

  // shami-u19-s1: Relative Clauses with الِّي (6)
  L({
    id: "shami-l593", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "word",
    ar: "الِّي", tr: ["illi", "elli", "yalli"], en: "who / that / which (invariant)",
    lit: "the one who/that", pos: "pronoun", grammarTag: "sun_letter",
    notes: "Pan-Levantine invariant relative pronoun (never Fusha الذي/التي!). Compare with Damascus/Beirut variant يَلِّي (yalli).",
    exAr: "الشَّخْص الِّي حَكَيْنَا مَعُه لَطِيف كْتِير.", exTr: "ish-shakhS illi 7akayna ma3o laTeef kteer.", exEn: "The person we talked with is really kind.", rank: 507,
  }),
  L({
    id: "shami-l594", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "chunk",
    ar: "الشِّي الِّي", tr: ["ish-shi illi", "ish-shay illi"], en: "the thing that / what",
    lit: "the-thing that", pos: "phrase", grammarTag: "word_order",
    notes: "Sun letter ش doubles the article: ish-shi. Super crisp way to open opinion sentences ('What I liked is...').",
    exAr: "الشِّي الِّي حَبِّيتُه هُون هُوّ هُدُوء الْحَيّ.", exTr: "ish-shi illi 7abbeeto hoon huwwe hudoo2 il-7ayy.", exEn: "The thing I liked here is the calm of the neighborhood.", rank: 508,
  }),
  L({
    id: "shami-l595", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "chunk",
    ar: "هَاد الِّي", tr: ["haad illi", "had illi", "haada illi"], en: "that's what / that's the one that",
    lit: "this which", pos: "phrase", grammarTag: "word_order",
    notes: "Instant conversational clincher! Feminine variant: هَايْ الِّي (haay illi).",
    exAr: "هَاد الِّي كُنْت بَدَوِّر عَلَيْه مِن زَمَان!", exTr: "haad illi kunt badawwir 3alayh min zamaan!", exEn: "That's what I've been looking for for a long time!", rank: 509,
  }),
  L({
    id: "shami-l596", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "chunk",
    ar: "الِّي صَار", tr: ["illi Saar", "elli Saar"], en: "what happened",
    lit: "that-which happened", pos: "phrase", root: "ص-ي-ر", grammarTag: "past_habitual",
    notes: "Heavy emphatic S (ص). Open any story recap with خَلِّينِي أَحْكِيلَك الِّي صَار ('let me tell you what happened').",
    exAr: "فْهِمْنَا الِّي صَار، هَلَّق خَلِّينَا نْشُوف الْحَلّ.", exTr: "fhimna illi Saar, halla2 khalleena nshoof il-7all.", exEn: "We understood what happened, now let's look at the solution.", rank: 510,
  }),
  L({
    id: "shami-l597", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "chunk",
    ar: "كِلّ شِي", tr: ["kill shi", "kull shee", "kil shi"], en: "everything",
    lit: "every thing", pos: "phrase", grammarTag: "word_order",
    notes: "Keep double لّ on كِلّ (short i in urban Shami: kill, never formal kull). Pair with تَمَام for 'everything's great'.",
    exAr: "الْحَمْدُ لِلَّه، كِلّ شِي جَاهِز لِلسَّفَر.", exTr: "il-7amdu lillaah, kill shi jaahiz lis-safar.", exEn: "Thank God, everything is ready for the trip.", rank: 511,
  }),
  L({
    id: "shami-l598", unitId: "shami-u19", skillId: "shami-u19-s1", kind: "chunk",
    ar: "مَا فِي شِي", tr: ["ma fi shi", "ma fee shi", "mafi shi"], en: "there's nothing / nothing's wrong",
    lit: "not there-is thing", pos: "phrase", grammarTag: "negation",
    notes: "Reassuring everyday reply to شُو صَار؟ ('what happened?') — never adds -sh at the end in Shami!",
    exAr: "مَا فِي شِي يِسْتَاهِل الْقَلَق، الْأُمُور تَمَام.", exTr: "ma fi shi yistaahil il-2ala2, il-umoor tamaam.", exEn: "There's nothing worth worrying about, things are fine.", rank: 512,
  }),

  // shami-u19-s2: Comparatives: أَكْتَر مِن & أَقَلّ مِن (6)
  L({
    id: "shami-l599", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَكْتَر مِن", tr: ["aktar min", "aktar men"], en: "more than",
    lit: "more from", pos: "phrase", root: "ك-ث-ر", grammarTag: "false_friend",
    notes: "Urban Shami shifts Classical ث to crisp ت: aktar min (never Fusha akthar!). Same pattern in كْتِير.",
    exAr: "بْتِحْكِي عَرَبِي أَكْتَر مِن أَوَّل بْكْتِير!", exTr: "bti7ki 3arabi aktar min awwal bkteer!", exEn: "You speak Arabic way more than before!", rank: 513,
  }),
  L({
    id: "shami-l600", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَقَلّ مِن", tr: ["a2all min", "aqall min", "a2al min"], en: "less than / fewer than",
    lit: "less from", pos: "phrase", root: "ق-ل-ل", grammarTag: "guttural",
    notes: "Glottal 2 (ق) + doubled لّ. Works with uncountable nouns, prices, and time ('less than an hour').",
    exAr: "الْمِشْوَار أَخَد أَقَلّ مِن نُصّ سَاعَة.", exTr: "il-mishwaar akhad a2all min nuSS saa3a.", exEn: "The outing took less than half an hour.", rank: 514,
  }),
  L({
    id: "shami-l601", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَحْسَن مِن", tr: ["a7san min", "ahsan men"], en: "better than",
    lit: "better from", pos: "phrase", root: "ح-س-ن", grammarTag: "guttural",
    notes: "Sharp breathy ح (7). Without مِن before a noun, it flips to superlative: أَحْسَن مَطْعَم ('the best restaurant').",
    exAr: "الْيَوْم الْجَوّ أَحْسَن مِن قَبْل بْكْتِير.", exTr: "il-yoom il-jaww a7san min 2abl bkteer.", exEn: "Today the weather is much better than before.", rank: 515,
  }),
  L({
    id: "shami-l602", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَسْوَأ مِن", tr: ["aswa2 min", "aswa2 men", "aswa min"], en: "worse than",
    lit: "worse from", pos: "phrase", root: "س-و-ء",
    notes: "Keep the light final glottal stop 2 (ء) audible before مِن. Opposite of أَحْسَن مِن.",
    exAr: "الزَّحْمِة الْيَوْم أَسْوَأ مِن إِمْبَارِح.", exTr: "iz-za7me il-yoom aswa2 min imbaari7.", exEn: "Traffic today is worse than yesterday.", rank: 516,
  }),
  L({
    id: "shami-l603", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَسْهَل مِن", tr: ["ashal min", "as-hal min"], en: "easier than",
    lit: "easier from", pos: "phrase", root: "س-ه-ل",
    notes: "Separate s and h cleanly (as-hal, NOT English 'sh'!). Opposite: أَصْعَب مِن ('harder than').",
    exAr: "الشَّامِي أَسْهَل مِن مَا كُنْت بَتَوَقَّع.", exTr: "ish-shaami ashal min ma kunt batawa22a3.", exEn: "Shami is easier than what I used to expect.", rank: 517,
  }),
  L({
    id: "shami-l604", unitId: "shami-u19", skillId: "shami-u19-s2", kind: "chunk",
    ar: "أَهَمّ شِي", tr: ["ahamm shi", "aham shee"], en: "the most important thing",
    lit: "most-important thing", pos: "phrase", root: "ه-م-م", grammarTag: "word_order",
    notes: "Doubled مّ carries the weight. Classic opener for advice and summaries (أَهَمّ شِي تِرْتَاح).",
    exAr: "أَهَمّ شِي تِحْكِي بْرَاحْتَك وْمَا تْخَاف.", exTr: "ahamm shi ti7ki braa7tak w ma tkhaaf.", exEn: "The most important thing is to speak comfortably and not be afraid.", rank: 518,
  }),

  // shami-u19-s3: Similarity, Contrast & Precision (6)
  L({
    id: "shami-l605", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "word",
    ar: "مِتِل", tr: ["mitil", "metel", "mitl"], en: "like / similar to / as",
    lit: "like", pos: "prep", root: "م-ث-ل", grammarTag: "false_friend",
    notes: "Signature urban Shami shift: Classical ث becomes ت (mitil, never mithl!). Takes suffixes: مِتْلِي, مِتْلَك.",
    exAr: "مَا فِي قَهْوَة مِتِل قَهْوِة الصُّبْح بِالْبَيْت.", exTr: "ma fi 2ahwe mitil 2ahwet iS-Sub7 bil-bayt.", exEn: "There's no coffee like morning coffee at home.", rank: 519,
  }),
  L({
    id: "shami-l606", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "chunk",
    ar: "نَفْس الشِّي", tr: ["nafs ish-shi", "nafs il-shi"], en: "the same thing",
    lit: "same the-thing", pos: "phrase", root: "ن-ف-س", grammarTag: "word_order",
    notes: "نَفْس sits right before any definite noun: نَفْس الْمَطْعَم ('the same restaurant'), نَفْس الْيَوْم ('the same day').",
    exAr: "أَنَا وْإِنْتَ عِنْدْنَا نَفْس الشِّي تَقْرِيباً.", exTr: "ana w inta 3indna nafs ish-shi ta2reeban.", exEn: "You and I have almost the same thing.", rank: 520,
  }),
  L({
    id: "shami-l607", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "word",
    ar: "الْفَرْق", tr: ["il-far2", "el-farq", "il-fare2"], en: "the difference",
    lit: "the difference", pos: "noun", root: "ف-ر-ق", gender: "m", grammarTag: "guttural",
    notes: "Ends in urban glottal 2 (often with a tiny helping vowel: il-fare2). Pair with بَيْن ('between').",
    exAr: "شُو الْفَرْق بَيْن الشَّامِي وْالْمَغْرِبِي؟", exTr: "shu il-far2 bayn ish-shaami wil-maghribi?", exEn: "What's the difference between Shami and Maghrebi?", rank: 521,
  }),
  L({
    id: "shami-l608", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "word",
    ar: "بِالزَّبْط", tr: ["biz-zabT", "bez-zabt", "bil-zabT"], en: "exactly / precisely",
    lit: "with the exactness", pos: "adv", root: "ض-ب-ط", grammarTag: "emphatic",
    notes: "Sun letter ز doubles the article + heavy emphatic T (ط). Spoken Shami swaps Classical ض for ز here!",
    exAr: "هَايْ هِيّ الْفِكْرَة الِّي قَصَدْتْهَا بِالزَّبْط!", exTr: "haay hiyye il-fikra illi 2aSadtha biz-zabT!", exEn: "That's the exact idea I meant!", rank: 522,
  }),
  L({
    id: "shami-l609", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "phrase",
    ar: "غَيْر شَكْل", tr: ["ghayr shakl", "gheir shakel", "gher shakl"], en: "on another level / totally different / amazing",
    lit: "other shape/form", pos: "phrase", grammarTag: "guttural",
    notes: "Beloved Levantine compliment! Use smooth gargled gh (غ) to praise food, music, vibes, or standout quality.",
    exAr: "الطَّعْم هُون غَيْر شَكْل، بْيِسْتَاهَل!", exTr: "iT-Ta3m hoon ghayr shakl, byistaahil!", exEn: "The flavor here is next level, totally worth it!", rank: 523,
  }),
  L({
    id: "shami-l610", unitId: "shami-u19", skillId: "shami-u19-s3", kind: "word",
    ar: "رَأْي", tr: ["ra2y", "ra2i", "ray"], en: "opinion / viewpoint",
    lit: "opinion", pos: "noun", root: "ر-أ-ي", gender: "m", source: "nateq", nateqKey: "levantine:رأي",
    notes: "Root noun behind بْرَأْيِي ('in my opinion', already in A1). Ask شُو رَأْيَك؟ (m) / شُو رَأْيِك؟ (f).",
    exAr: "شُو رَأْيَك بْهَاد الْقَرَار؟ مْنِيح وَلَّا لَأ؟", exTr: "shu ra2yak bhaad il-2araar? mnee7 walla la2?", exEn: "What's your opinion on this decision? Good or no?", rank: 524,
  }),

  // shami-u19-s4: Opinions, Agreement & Reasoning (6)
  L({
    id: "shami-l611", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "phrase",
    ar: "مَعَك حَقّ", tr: ["ma3ak 7a22", "ma3ak ha2", "ma3ak 7a2"], en: "you're right (m)",
    lit: "with-you truth/right", pos: "phrase", grammarTag: "guttural",
    notes: "Packs ع (3), ح (7), and doubled glottal 22 (قّ)! To a woman: مَعِك حَقّ (ma3ik 7a22); about yourself: مَعِي حَقّ.",
    exAr: "بِصَرَاحَة مَعَك حَقّ، لَازِم نْغَيِّر الْخُطَّة.", exTr: "biSaraa7a ma3ak 7a22, laazim nghayyir il-khuTTa.", exEn: "Honestly you're right, we need to change the plan.", rank: 525,
  }),
  L({
    id: "shami-l612", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "phrase",
    ar: "بَتَّفِق مَعَك", tr: ["battafi2 ma3ak", "bettafe2 ma3ak"], en: "I agree with you (m)",
    lit: "I-agree with-you (m)", pos: "phrase", root: "و-ف-ق", grammarTag: "b-present",
    notes: "Doubled تّ takes a crisp shadda; ends in glottal 2 (ق). Participle alternative: أَنَا مُتَّفِق مَعَك.",
    exAr: "بَتَّفِق مَعَك مِيِّة بِالْمِيِّة!", exTr: "battafi2 ma3ak miyye bil-miyye!", exEn: "I agree with you one hundred percent!", rank: 526,
  }),
  L({
    id: "shami-l613", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "word",
    ar: "بَعْتَقِد", tr: ["ba3ta2id", "ba3te2ed", "ba3taqid"], en: "I believe / I think",
    lit: "I-believe", pos: "verb", root: "ع-ق-د", grammarTag: "b-present",
    notes: "Slightly more thoughtful than بَفَكِّر ('I'm thinking'). Packs throat ع (3) and urban glottal 2 (ق).",
    exAr: "بَعْتَقِد الْقِطَار أَسْرَع مِن السَّيَّارَة هَلَّق.", exTr: "ba3ta2id il-2iTaar asra3 min is-sayyaara halla2.", exEn: "I think the train is faster than the car right now.", rank: 527,
  }),
  L({
    id: "shami-l614", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "chunk",
    ar: "بِالْعَكْس", tr: ["bil-3aks", "bel-3aks"], en: "on the contrary / quite the opposite",
    lit: "in-the-reverse", pos: "adv", root: "ع-ك-س", grammarTag: "guttural",
    notes: "Polite pivot when disagreeing without sounding harsh. Keep the throat squeeze on ع (3) crisp.",
    exAr: "لَأ، بِالْعَكْس، الْفِكْرَة كْتِير عَمَلِيِّة!", exTr: "la2, bil-3aks, il-fikra kteer 3amaliyye!", exEn: "No, on the contrary, the idea is very practical!", rank: 528,
  }),
  L({
    id: "shami-l615", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "word",
    ar: "فِكْرَة", tr: ["fikra", "fekra"], en: "idea / thought",
    lit: "idea", pos: "noun", root: "ف-ك-ر", gender: "f", source: "nateq", nateqKey: "levantine:فكرة",
    notes: "Builds top daily reactions: فِكْرَة حِلْوِة ('great idea!'), عَ فِكْرَة ('by the way!').",
    exAr: "عَ فِكْرَة، فِكْرْتَك أَسْهَل مِن فِكْرْتِي!", exTr: "3a fikra, fikrtak ashal min fikrti!", exEn: "By the way, your idea is easier than mine!", rank: 529,
  }),
  L({
    id: "shami-l616", unitId: "shami-u19", skillId: "shami-u19-s4", kind: "word",
    ar: "لَأَنُّه", tr: ["la2anno", "la2annu", "la2enno"], en: "because (it/he) / because",
    lit: "because-he/it", pos: "conj", grammarTag: "suffix_pronoun",
    notes: "Very often stays invariable as لَأَنُّه in casual speech, or agrees: لَأَنِّي (I), لَأَنَّك (you m), لَأَنَّهَا (she). Colloquial chat also spells لأنو.",
    exAr: "مَا طْلِعْنَا لَأَنُّه كَان فِيه شِتَا كْتِير.", exTr: "ma Tli3na la2anno kaan fi shita kteer.", exEn: "We didn't go out because there was a lot of rain.", rank: 530,
  }),
];
