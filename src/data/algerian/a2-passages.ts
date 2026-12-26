import type { PassageLine, PassageQuestion, readingPassages } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

type PassageInsert = typeof readingPassages.$inferInsert;

const L = (
  ar: string,
  tr: string,
  en: string,
  speaker?: string
): PassageLine => ({
  ...(speaker ? { speaker } : {}),
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
  en,
});

const Q = (
  id: string,
  promptEn: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string
): PassageQuestion => ({
  id,
  promptEn,
  options,
  correctIndex,
  explanation,
});

// ===========================================================================
// ALGIERS DARJA A2 — 8 Graded i+1 Reading & WhatsApp Passages (rp15–rp22)
// Linked to algerian-u16..algerian-u23 | Full harakat + adaptive plain fade
// ===========================================================================

export const ALGERIAN_A2_PASSAGES: PassageInsert[] = [
  // -------------------------------------------------------------------------
  // rp15 — Unit 16 (A2.1): Story — Chaotic weekend (kan, ki, w men ba3dha, fi llakhkhar)
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp15",
    dialectId: "algerian",
    unitId: "algerian-u16",
    slug: "chaotic-weekend-sea-algiers",
    title: "The Weekend Plan That Went Sideways",
    format: "story",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Algiers weekend stories thrive on rhythm: start with كِي ('when') and habitual كَان ('was / used to'), pivot with عْلَى غَفْلَة ('all of a sudden') and وْمِن بَعْدْهَا ('and after that'), and land the punchline with فِي اللَّخَّر ('in the end'). Key words here: الْجَوّ = the weather · مْلِيحَة = nice (f.) · جَات = it came · ضَحَكْنَا = we laughed · طَاحَت = it fell · الشْتَا = rain · الْبْحَر = the sea · لَلْبْحَر = to the sea · رْجَعْنَا = we went back · مَقْلُوق = annoyed · الطُّومُوبِيل = the car · السَّبْت = Saturday · خُبْز = bread · لَلْقَهْوَة = to the café · لَلْحُومَة = to the neighborhood.",
    germanNote: null,
    sortOrder: 15,
    lines: [
      L(
        "السّْمَانَة اللِّي فَاتَت صْرَاتْلِي حْكَايَة مَا صَدَّقْتْش رُوحِي! كُلّ السَّبْت كُنَّا نَتْلَاقَاو الصَّبَاح بَاش نْرُوحُو لَلْبْحَر.",
        "ssmana lli fatet sratli 7kaya ma Sedda9tch rou7i! koull ssabt kounna netla9aw SSba7 bach nrou7ou l lb7ar.",
        "Last week something happened to me I couldn't believe! Every Saturday we used to meet in the morning to go to the sea."
      ),
      L(
        "فِي اللُّوَّل كَان الْجَوّ شَابّ بَزَّاف، وْكُنْت نَخْدَم فِي بَالِي عْلَى يَوْم مْلِيح.",
        "f llouwwel kan ljaw chabb bezzaf, w kount nakhdem f bali 3la youm mli7.",
        "At first the weather was super nice, and in my head I was expecting a great day."
      ),
      L(
        "بَصَّح كِي وْصَلْت لَلْقَهْوَة بَكْرِي، صَاحْبِي كَان يَمْشِي بَعِيد وْمَا كُنْتْش نَعْرَف وِين رَاهُو!",
        "bessa7 ki wSalt l l9ahwa bekri, sa7bi kan yemchi b3id w ma kountch na3ref win rahou!",
        "But when I arrived at the café early, my friend was walking far away and I didn't know where he was!"
      ),
      L(
        "وْمِن بَعْدْهَا عْلَى غَفْلَة طَاحَت الشْتَا بَزَّاف وْرْجَعْنَا نَجْرُو لَلْحُومَة!",
        "w men ba3dha 3la ghafla Ta7et chta bezzaf w rja3na nejrou l l7ouma!",
        "And after that, all of a sudden it poured rain and we ran back to the neighborhood!"
      ),
      L(
        "هَذِيك السَّاعَة الطُّومُوبِيل تَاع خُويَا مَا كَانَتْش هْنَا، مَلَّا عَيَّطْنَا لْطَاكْسِي.",
        "hadik ssa3a TToumoubil ta3 khouya ma kanetch hna, mella 3ayyeTna l Taksi.",
        "At that moment my brother's car wasn't here, so we called a taxi."
      ),
      L(
        "مَعَ الْوَقْت الطَاكْسِي جَات، بَصَّح كِي وْصَلْنَا لَلْدَّار، كَانَت خْتِي دَارَت أَتَاي بْالنَّعْنَاع وَخُبْز سْخُون.",
        "m3a lwe9t TTaksi jat, bessa7 ki wSalna l ddar, kanet khti daret atay b nna3na3 w khobz skhoun.",
        "Eventually the taxi came, and when we got home, my sister had made mint tea and warm bread."
      ),
      L(
        "فِي اللُّوَّل كُنْت شْوِيَّة مَقْلُوق عْلَى الْبْحَر، خَاطَر هَذِي شْحَال مَا شُفْتْش الشَّمْس.",
        "f llouwwel kount chwiya ma9lou9 3la lb7ar, khaTer hadi ch7al ma chouftch chchems.",
        "At first I was a little annoyed about the beach, because it's been ages since I saw the sun."
      ),
      L(
        "وْفِي اللَّخَّر ضَحَكْنَا بَزَّاف فِي الدَّار، وْبْقَات فِي بَالِي مَا نَنْسَاهَاش!",
        "w f llakhkhar D7akna bezzaf f ddar, w b9at f bali ma nensahach!",
        "And in the end we laughed so hard at home, and it stayed in my memory — I won't forget it!"
      ),
    ],
    questions: [
      Q(
        "algerian-rp15-q1",
        "What did the narrator and his friends usually do every Saturday morning?",
        [
          "Work at the office together",
          "Meet up in the morning to go to the sea",
          "Fix his brother's car",
          "Stay home baking bread",
        ],
        1,
        "Line 1 uses habitual كُنَّا نَتْلَاقَاو ('we used to meet up') every Saturday morning بَاش نْرُوحُو لَلْبْحَر ('to go to the sea')."
      ),
      Q(
        "algerian-rp15-q2",
        "What sudden twist ruined the beach plan?",
        [
          "The café was closed for a holiday",
          "He lost his house keys on the taxi",
          "Heavy rain suddenly started falling",
          "His sister refused to lend the car",
        ],
        2,
        "عْلَى غَفْلَة طَاحَت الشْتَا بَزَّاف ('all of a sudden heavy rain fell') forced them to run back to the neighborhood."
      ),
      Q(
        "algerian-rp15-q3",
        "How did the story end in the end (فِي اللَّخَّر)?",
        [
          "They laughed a lot at home over mint tea and warm bread",
          "They argued and cancelled the friendship",
          "They drove to the beach at midnight",
          "They waited outside in the rain until sunset",
        ],
        0,
        "When they reached home, the sister had made أَتَاي بْالنَّعْنَاع وَخُبْز سْخُون, and في اللَّخَّر they laughed so hard the day stayed on his mind."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp16 — Unit 17 (A2.1): WhatsApp — Keys & cash with indirect clitics
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp16",
    dialectId: "algerian",
    unitId: "algerian-u17",
    slug: "whatsapp-keys-and-cash-clitics",
    title: "Group Chat: Keys & Cash Before Lunch",
    format: "whatsapp",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Notice how Algiers stacks pronouns right onto the verb in one tight beat: direct object ('it') ALWAYS comes before -l- + recipient, as in أَعْطِيهَالُو ('give it [f.] to him') and خَلِّيهَالِي ('leave it [f.] for me'). Negation wraps the entire chain in مَا...ش. Useful words: مَفَاتِيح = keys · الْمَفَاتِيح = the keys · دْرَاهَم = money/cash · الْخَدْمَة = work · نَخْرُج = I go out · تْوْصْلِي = you arrive (f.) · لَلْبَاب = to the door · الْحَانُوت = the shop · قْرِيبَة = close (f.) · الشَّارْع = the street · يْفُوت = swing by · نُومِيرُو = number · الْخُبْز = bread · مْعَاك = with you.",
    germanNote: null,
    sortOrder: 16,
    lines: [
      L(
        "كَرِيم، قُولْلِي وَاش صْرَا فِي الدَّار؟ رَانِي فِي الْخَدْمَة دُرْك.",
        "Karim, goulli wach sra f ddar? rani f lkhedma dourk.",
        "Karim, tell me what happened at home? I'm at work right now.",
        "Amine"
      ),
      L(
        "أَمِين، مَا تْخَافْش! بَصَّح مَفَاتِيح الدَّار عَنْد خْتِي مَرْيَم.",
        "Amine, ma tkhafch! bessa7 mfatih ddar 3and khti Meryem.",
        "Amine, don't worry! Though the house keys are with my sister Meriem.",
        "Karim"
      ),
      L(
        "قُولْلْهَا تْجِيبْهُم بَكْرِي! أَنَا قُلْتْلَك الْبَارَح بْلِي لَازَم نَخْرُج.",
        "goullha tjibhoum bekri! ana goultlek lbare7 bli lazem nakhrouj.",
        "Tell her to bring them early! I told you yesterday I have to go out.",
        "Amine"
      ),
      L(
        "مَرْيَم، كِي تْوْصْلِي لَلْبَاب، أَعْطِيهَالُو دُرْك وَلَّا خَلِّيهَالِي فِي الْحَانُوت!",
        "Meryem, ki touSli l lbab, 3Tihalu dourk wella khallihali f l7anout!",
        "Meriem, when you get to the door, give it [the spare] to him now or leave it for me at the shop!",
        "Karim"
      ),
      L(
        "صَافِي رَانِي قْرِيبَة، بَصَّح مَا قَالْلِيش شْحَال دْرَاهَم لَازَم.",
        "safi rani 9riba, bessa7 ma 9allich ch7al drahem lazem.",
        "Alright I'm close, but he didn't tell me how much cash is needed.",
        "Meriem"
      ),
      L(
        "جِيبْلْنَا شْوِيَّة دْرَاهَم مْعَاك، خُويَا مَا بْعَتْلْنَاش وَالُو الْيُوم!",
        "jiblna chwiya drahem m3ak, khouya ma b3atlnach walou lyoum!",
        "Bring us a little cash with you — my brother didn't send us anything today!",
        "Amine"
      ),
      L(
        "مَا قُلْتْلُوش؟ هُوَ رَاهُو فِي الشَّارْع! بْعَتْلِي السَّاعَة وَقُولْلُو يْفُوت.",
        "ma goultlouch? houwa rahou f chchare3! b3atli ssa3a w goullou yfout.",
        "Didn't you tell him? He's out on the street! Send me the time and tell him to swing by.",
        "Karim"
      ),
      L(
        "مَا عْطِيتْلُوش نُومِيرُو الدَّار الْجْدِيد! أَعْطِيهَالِي يْعَيِّشَك.",
        "ma 3Titlouch noumirou ddar ljdid! 3Tihali y3ayychek.",
        "I didn't give him the new apartment number! Give it to me, please.",
        "Meriem"
      ),
      L(
        "هَاهُو عَشْرَة. صَافِي مَرْيَم، بْعَتْلْهُم كِي تْوْصْلِي وْجِيبْلْهُم الْخُبْز.",
        "hahou 3achra. safi Meryem, b3atlhoum ki touSli w jiblhoum lkhobz.",
        "Here it is: ten. Okay Meriem, message them when you arrive and bring them the bread.",
        "Karim"
      ),
      L(
        "يْعَيِّشَك يَا مَرْيَم! كِي نَتْلَاقَاو، حْكِيلْنَا كُلّ شِي بَصَّح مَا تْنْسَايش الْمَفَاتِيح!",
        "y3ayychek ya Meryem! ki netla9aw, 7kilna koull chi bessa7 ma tensaych lmfatih!",
        "Thank you Meriem! When we meet up, tell us everything — just don't forget the keys!",
        "Amine"
      ),
    ],
    questions: [
      Q(
        "algerian-rp16-q1",
        "Where are the house keys at the start of the group chat?",
        [
          "Left inside Amine's office desk",
          "With Karim's sister Meriem",
          "At the bakery down the street",
          "Still with Karim's brother",
        ],
        1,
        "Line 2 states clearly: مَفَاتِيح الدَّار عَنْد خْتِي مَرْيَم ('the house keys are with my sister Meriem')."
      ),
      Q(
        "algerian-rp16-q2",
        "In line 4, what does أَعْطِيهَالُو mean?",
        [
          "Give it (f.) to him",
          "Tell him to leave",
          "Buy them from him",
          "Don't bring it to us",
        ],
        0,
        "In Algiers double-clitic chains, direct object (-ها = 'it [f.]') comes BEFORE indirect recipient (-لُو = 'to him'): أَعْطِيهَالُو."
      ),
      Q(
        "algerian-rp16-q3",
        "Why did Meriem ask for the apartment number in line 8?",
        [
          "Because she lost her phone earlier",
          "Because Karim didn't pay the shop",
          "Because she hadn't given the new number to the brother (مَا عْطِيتْلُوش)",
          "Because she wanted to leave the bread in the street",
        ],
        2,
        "She says مَا عْطِيتْلُوش رَقْم الدَّار الْجْدِيد ('I didn't give him the new apartment number') and asks for it with أَعْطِيهَالِي."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp17 — Unit 18 (A2.1): Dialogue — Rescheduling dinner with modal excuses
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp17",
    dialectId: "algerian",
    unitId: "algerian-u18",
    slug: "rescheduling-dinner-polite-modals",
    title: "Can We Move Dinner to Saturday?",
    format: "dialogue",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Algiers hedges plans gently rather than giving a flat 'no': stack لَازَمْلَك ('you have to'), خَصْنِي ('I need / I'm short of'), يُمْكِن ('maybe'), نُورْمَالْمُو ('supposed to'), and مَا قْدَرْتْش ('I couldn't'). Notice Yasmine uses classic Algiers رَانِي حَابَّة ('I'm wanting', f.), while Riad slips in regional Algerian تَبْغِي / بْغِيت ('want'). Handy words: الْعَشَا = dinner · صَرَاحَة = honestly · نَخْرُج = I go out · الثَّمَانْيَة = eight · نْكَمَّل = I finish · الْخَدْمَة = work · السّْمَانَة الْجَايَة = next week · عَادِي = okay/fine · الْبْرُودَة = the cold · مْرْتَاحِين = comfortable (pl.).",
    germanNote: null,
    sortOrder: 17,
    lines: [
      L(
        "سَلَام رِيَاض، لَابَاس؟ نَقْدَر نْسَقْسِيك عْلَى الْعَشَا تَاع الْيُوم؟",
        "salam Riad, labas? ne9der nsa9sik 3la l3acha ta3 lyoum?",
        "Hi Riad, all good? Can I ask you about dinner tonight?",
        "Yasmine"
      ),
      L(
        "وَعَلَيْكُم السَّلَام يَاسْمِين! إِيه، رَانِي حَابّ نْشُوفَك، بَصَّح صَرَاحَة مَا قْدَرْتْش نَخْرُج بَكْرِي.",
        "wa 3alaykoum ssalam Yasmine! ih, rani 7abb nchoufek, bessa7 SSara7a ma 9dertch nakhrouj bekri.",
        "Hi Yasmine! Yeah, I want to see you, though honestly I couldn't leave early.",
        "Riad"
      ),
      L(
        "يَا رِيت قُلْتْلِي قَبْل! نُورْمَالْمُو الْعَشَا عَلَى الثَّمَانْيَة، وْلَازَمْلَك تْوْصَل بَكْرِي.",
        "ya rit goultli 9bel! normalmou l3acha 3la ttamanya, w lazemlek touSal bekri.",
        "I wish you'd told me earlier! Dinner is supposed to be at eight, and you have to arrive early.",
        "Yasmine"
      ),
      L(
        "سْمَحْلِي بَزَّاف! خَصْنِي نْكَمَّل الْخَدْمَة، وَمَا لَازَمْش نْخَلِّيهَا لَلسّْمَانَة الْجَايَة.",
        "sma7li bezzaf! khasni nkemmel lkhedma, w ma lazemch nkhalliha l ssmana ljaya.",
        "So sorry! I need to finish work, and I mustn't leave it until next week.",
        "Riad"
      ),
      L(
        "عَادِي، مَا كَايْن مُشْكِل. أَنَا رَانِي حَابَّة نْتْلَاقَاو، يُمْكِن نْدِيرُوهَا غُدْوَا؟",
        "3adi, ma kayen mouchkil. ana rani 7abba netla9aw, yemken ndirouha ghedwa?",
        "It's okay, no problem. I still want us to meet — maybe we can do it tomorrow?",
        "Yasmine"
      ),
      L(
        "إِيه أَكِيد! غُدْوَا يْجُوز مْلِيح. تَبْغِي نْتْلَاقَاو فِي الْقَهْوَة وَلَّا فِي الدَّار؟",
        "ih akid! ghedwa yjouz mli7. tebghi netla9aw f l9ahwa wella f ddar?",
        "Yes definitely! Tomorrow works well. Would you like to meet at the café or at home?",
        "Riad"
      ),
      L(
        "بْغِيت نْجِي لَلْدَّار، خَاطَر بْرَّا تَكُون الْبْرُودَة وْخَصْنَا نَقْعْدُو مْرْتَاحِين.",
        "bghit nji l ddar, khaTer barra tkoun lbrouda w khasna na93dou merta7in.",
        "I'd like to come to the house, because outside it's cold and we need to sit comfortably.",
        "Yasmine"
      ),
      L(
        "كُون غِير مَا خَصْنِيش نَخْدَم الْيُوم! بَصَّح مَا يُمْكِنْش نْبَدَّل الْوَقْت دُرْك.",
        "koun ghir ma khasnich nakhdem lyoum! bessa7 ma yemkench nbeddel lwa9t dourk.",
        "If only I didn't have to work today! Though it's impossible to shift the time now.",
        "Riad"
      ),
      L(
        "تَقْدَر تْعَاوَنِّي وْتْجِيب شْوِيَّة خُبْز؟ أَكِيد السَّبْت يَكُون سَاهَل عْلِينَا!",
        "te9der t3awenni w tjib chwiya khobz? akid ssabt ykoun sahel 3lina!",
        "Can you help me and bring some bread? Saturday will definitely be easier for us!",
        "Yasmine"
      ),
    ],
    questions: [
      Q(
        "algerian-rp17-q1",
        "Why can't Riad make dinner tonight?",
        [
          "He is sick with the flu",
          "He has to finish work and must not leave it for next week",
          "He forgot Yasmine's address",
          "His car is out of fuel",
        ],
        1,
        "Riad explains خَصْنِي نْكَمَّل الْخَدْمَة، وَمَا لَازَمْش نْخَلِّيهَا ('I need to finish work, and I must not leave it')."
      ),
      Q(
        "algerian-rp17-q2",
        "Where do Yasmine and Riad decide to meet instead?",
        [
          "At the house, because it's cold outside",
          "At a café downtown early in the morning",
          "At the office after work",
          "At the beach if the sun comes out",
        ],
        0,
        "Yasmine says بْغِيت نْجِي لَلْدَّار ('I'd like to come to the house') because outside it is cold (الْبْرُودَة)."
      ),
      Q(
        "algerian-rp17-q3",
        "What does كُون غِير express in Riad's line 8?",
        [
          "A strict command",
          "A question about the clock",
          "A wish or regret ('if only!')",
          "A refusal to bring bread",
        ],
        2,
        "كُون غِير (just like يَا رِيت) expresses a wish or regret: 'If only I didn't have to work today!'"
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp18 — Unit 19 (A2.1): Voice Note — Comparing Bab El Oued vs Hydra
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp18",
    dialectId: "algerian",
    unitId: "algerian-u19",
    slug: "voice-note-bab-el-oued-vs-hydra",
    title: "Voice Note: Bab El Oued vs Hydra",
    format: "voice_note",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Bab El Oued (بَاب الْوَاد, lively seaside working-class heart of Algiers) and Hydra (حَيْدْرَة, leafy upscale hillside neighborhood) show two sides of the capital. One word — اللِّي — handles who/that/which/where with zero gender changes! Key words: بَاب = gate · الْوَاد = valley/wadi · حَيْدْرَة = Hydra · السُّكْنَة = housing/living · الْحَيَاة = life · الْحُومَة = the neighborhood · الْقَدِيمَة = the old (f.) · هَادْيَة = quiet (f.) · الطَّرِيق = the road · الْجِيهَة = the side/area · الزَّحْمَة = traffic · أَرْخَص = cheaper · الْحِسّ = the noise · نَاشْطِين = lively (pl.) · شَابَّة = lovely (f.) · مْلِيحَة = good (f.).",
    germanNote: null,
    sortOrder: 18,
    lines: [
      L(
        "وَاللَّه سَقْسِيتْنِي سُؤَال شَابّ: بَاب الْوَاد وَلَّا حَيْدْرَة؟ يْبَانْلِي مَاشِي كِيفْكِيف قَاع!",
        "wallah sa9sitni sou'al chabb: Bab El Oued wella Hydra? ybanli machi kifkif ga3!",
        "Honestly you asked me a great question: Bab El Oued or Hydra? I think they're not the same at all!"
      ),
      L(
        "بَاب الْوَاد هِيَ الْبْلَاصَة اللِّي فِيهَا الْبْحَر قْرِيب وَالنَّاس اللِّي يْعِيشُو فِيهَا دَايْمًا نَاشْطِين.",
        "Bab El Oued hiya lblaSa lli fiha lb7ar 9rib w nnas lli y3ichou fiha daymen nachTin.",
        "Bab El Oued is the place where the sea is close and the people who live there are always lively."
      ),
      L(
        "بْصَحّ الْجِيهَة اللِّي فِي حَيْدْرَة أَغْلَى مِن بَاب الْوَاد، وَالسُّكْنَة هْنَاك أَكْبَر مِن الْقَدِيمَة.",
        "bessa7 ljiha lli f Hydra aghla men Bab El Oued, w ssokna hnak akbar men l9dima.",
        "Though the area in Hydra is more expensive than Bab El Oued, and the housing there is bigger than the old places."
      ),
      L(
        "نْظُنّ حَيْدْرَة أَسْهَل مِن نَاحِيَة الطَّرِيق، بَصَّح بَاب الْوَاد عَنْدْهَا حَاجَة أَحْلَى، الْقَهْوَة فِيهَا أَرْخَص بَزَّاف!",
        "nDounn Hydra as'hal men na7iyet TTari9, bessa7 Bab El Oued 3andha 7aja a7la, l9ahwa fiha arkhaS bezzaf!",
        "I think Hydra is easier for getting around, but Bab El Oued has something sweeter — coffee there is much cheaper!"
      ),
      L(
        "فِي حَيْدْرَة الزَّحْمَة كْتَر مِن اللَّازَم فِي الصَّبَاح، بِالْعَكْس بَاب الْوَاد الْحَيَاة فِيهَا قَرِيبَة كِيمَا الْحُومَة.",
        "f Hydra zza7ma ktar men llazem f SSba7, b l3aks Bab El Oued l7ayat fiha 9riba kima l7ouma.",
        "In Hydra traffic is more than necessary in the morning; by contrast, life in Bab El Oued feels tight-knit like an old neighborhood."
      ),
      L(
        "صَاحْبِي قَالْلِي بْلِي حَيْدْرَة هَادْيَة كْتَر مِن بَاب الْوَاد، بَصَّح قُلْتْلُو: مَا عَنْدَكْش الْحَقّ!",
        "sa7bi 9alli bli Hydra hadya ktar men Bab El Oued, bessa7 goultlou: ma 3andekch l7a99!",
        "My friend told me Hydra is quieter than Bab El Oued, though I told him: you're wrong!"
      ),
      L(
        "عَنْدَك الْحَقّ كِي تْقُول السُّكْنَة فِيهَا أَصْغَر مِن حَيْدْرَة، بَصَّح فِي اللِّيل الْحِسّ قَدّ قَدّ!",
        "3andek l7a99 ki t9oul ssokna fiha aSghar men Hydra, bessa7 f llil l7ess 9edd 9edd!",
        "You're right when you say apartments there are smaller than Hydra, yet at night the noise is the exact same!"
      ),
      L(
        "الْوَاحَد اللِّي يْحَبّ الْبْحَر يْمْشِي لْبَاب الْوَاد، وَمِن جِيهَة أُخْرَى حَيْدْرَة مْلِيحَة لَلْخَدْمَة.",
        "lwa7ed lli y7abb lb7ar yemchi l Bab El Oued, w men jiha okhra Hydra mli7a l lkhedma.",
        "Whoever loves the sea goes to Bab El Oued, and on the other hand Hydra is great for work."
      ),
      L(
        "كِي هَذَا كِي هَذَاك، الْحَاجَة اللِّي مَعْقُولَة هِيَ، قَدّ مَا تْحَبّ الدَّار، تْوَلِّي شَابَّة!",
        "ki hada ki hadak, l7aja lli ma39oula hiya, 9edd ma t7abb ddar, twelli chabba!",
        "Both this one and that one — the reasonable thing is, as much as you love your place, it becomes lovely!"
      ),
    ],
    questions: [
      Q(
        "algerian-rp18-q1",
        "According to the voice note, how do housing size and cost compare?",
        [
          "Bab El Oued is more expensive and bigger",
          "Hydra is more expensive and has bigger apartments",
          "Both neighborhoods have identical rent and size",
          "Hydra is cheaper with smaller old buildings",
        ],
        1,
        "Line 3 states حَيْدْرَة أَغْلَى مِن بَاب الْوَاد ('Hydra is more expensive than Bab El Oued') and السُّكْنَة هْنَاك أَكْبَر ('housing there is bigger')."
      ),
      Q(
        "algerian-rp18-q2",
        "What surprising point does the speaker make when his friend says Hydra is quieter?",
        [
          "He agrees completely and moves to Hydra",
          "He says Bab El Oued has no cafés at night",
          "He disagrees (مَا عَنْدَكْش الْحَقّ) and says the noise at night is equal (قَدّ قَدّ)",
          "He claims nobody lives in Bab El Oued anymore",
        ],
        2,
        "Lines 6–7 push back gently: مَا عَنْدَكْش الْحَقّ ... فِي اللِّيل الْحِسّ قَدّ قَدّ ('at night the noise is exact same')."
      ),
      Q(
        "algerian-rp18-q3",
        "Who does the speaker say should pick Bab El Oued?",
        [
          "Whoever loves the sea (اللِّي يْحَبّ الْبْحَر)",
          "Whoever wants the biggest office",
          "Whoever hates neighborhood cafés",
          "Whoever enjoys morning traffic jams",
        ],
        0,
        "Line 8: الْوَاحَد اللِّي يْحَبّ الْبْحَر يْمْشِي لْبَاب الْوَاد ('the person who loves the sea goes to Bab El Oued')."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp19 — Unit 20 (A2.2): WhatsApp — Tech/work chat with honest French code-switching
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp19",
    dialectId: "algerian",
    unitId: "algerian-u20",
    slug: "whatsapp-work-tech-french-mix",
    title: "Office Chat: Charge It, Fix It, Confirm It",
    format: "whatsapp",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Real Algiers work chats don't translate every tech term into textbook Arabic — French stems slide straight into Darja نْـ conjugation (نْشَارْجِي 'charge', نْبْرِيكُولِي 'patch/fix', نْرِيقْلِي 'sort out', نْكُونْفِيرْمِي 'confirm', نْأَنُولِي 'cancel') and take مَا...ش negation! Remember ق in نْرِيقْلِي sounds like hard /g/. Glosses: الْبِيسِي = laptop/PC · الْكُونِيكْسْيُون = internet connection · الْبَاتْرُون = the boss · طَفَا = died/shut off · بْزَرْبَة = quickly · خَاسْرَة = down/broken (f.) · نْبَعْثْلَك = I'll send you · الْبِيرُو = the office · التِّلِيفُون = the phone · مْرِيقْلَة = sorted (f.) · زَحْمَة = traffic.",
    germanNote: null,
    sortOrder: 19,
    lines: [
      L(
        "نَادِيَة، وَاش صْرَا فِي الْبِيرُو؟ شُفْتِي الدُّوسْيِي تَاع لَابْوَاط؟",
        "Nadia, wach sra f lbirou? choufti ddousyi ta3 labwaT?",
        "Nadia, what happened at the office? Did you see the company folder?",
        "Tarek"
      ),
      L(
        "طَارِق، الْبْرُوبْلَام غْرَاف! التِّلِيفُون طَفَا، رَانِي نْشَارْجِي دُرْك بَاش نْبَعْثْلَك الفِيشْيِي.",
        "Tarek, lbroublam ghraf! ttilifoun Tfa, rani ncharji dourk bach nba3thlek lfichyi.",
        "Tarek, big problem! My phone died, I'm charging it right now so I can send you the file.",
        "Nadia"
      ),
      L(
        "نُورْمَال، مَا كَايْن حَتَّى مُشْكِل! بَصَّح الرُّونْدِيفُو مْعَا الْبَاتْرُون عَلَى الثَّلَاثَة.",
        "nourmal, ma kayen 7atta mouchkil! bessa7 rroundivou m3a lbatroun 3la ttlata.",
        "All good, no problem at all! Though the meeting with the boss is at three.",
        "Tarek"
      ),
      L(
        "وَالْكُونِيكْسْيُون فِي الْبِيسِي خَاسْرَة! رَانِي نْبْرِيكُولِي فِيهَا بْزَرْبَة بَاش نْفَالِيدِي.",
        "w lkoniksiyoun f lbisi khasra! rani nbrikouli fiha bzerba bach nvalidi.",
        "And the internet on the laptop is down! I'm tinkering with it quickly so I can approve everything.",
        "Nadia"
      ),
      L(
        "إِلَى مَا رِيقْلِيتِيش، قُولْلِي! نْأَنُولِي الرُّونْدِيفُو وْنْرِيقْلِي الدُّوسْيِي غُدْوَا.",
        "ila ma riglitich, goulli! nanouli rroundivou w nrigli ddousyi ghedwa.",
        "If you haven't sorted it out, tell me! I'll cancel the meeting and sort the folder tomorrow.",
        "Tarek"
      ),
      L(
        "لَا مَا تْأَنُولِيش! غِير اسْمَع الْمِيسَاج فُوكَال اللِّي بْعَثْتْلَك، فِي النُّورْمَال يْجِي سَاهَل.",
        "la ma tanoulich! ghir sma3 lmisaj voukal lli b3athlek, f nnourmal yji sahel.",
        "No, don't cancel! Just listen to the voice note I sent you — normally it's easy.",
        "Nadia"
      ),
      L(
        "سْمَعْتُو! صَحَّا، عْجَبْنِي الدُّوسْيِي. نْرُوح فِي الصُّونْتَر بَاش نْكُونْفِيرْمِي مْعَا الْبَاتْرُون.",
        "sma3tou! sa77a, 3jebni ddousyi. nrou7 f SSonTer bach nkonfirmi m3a lbatroun.",
        "Listened to it! Nice, I liked the file. I'll head downtown to confirm with the boss.",
        "Tarek"
      ),
      L(
        "لَافِير مْرِيقْلَة مَلَّا! يْكُون عَنْدَك الدُّوسْيِي وَالطُّونُوبِيل قُدَّام لَابْوَاط.",
        "lafir mri9la mella! ykoun 3andek ddousyi w TTounoubil 9oudam labwaT.",
        "Awesome, deal sorted then! You'll have the folder and the car right outside the company.",
        "Nadia"
      ),
      L(
        "إِيه، الشِّيخ الْحَاجّ قَالْلِي: وَسْط لَبْلَاد زَحْمَة غْرَاف الْيُوم، بَصَّح مَا نْتْأَخَّرْش.",
        "ih, chchikh l7ajj 9alli: wasT lblad za7ma ghraf lyoum, bessa7 ma net'akhkharch.",
        "Yeah, the senior boss told me downtown is crazy crowded today, but I won't be late.",
        "Tarek"
      ),
      L(
        "مْلِيح، عَيِّطْلِي كِي تْخْلَص، وْمِن بَعْدْهَا نَشْرْبُو قَهْوَة!",
        "mli7, 3ayyeTli ki tkhlas, w men ba3dha nchrbou 9ahwa!",
        "Great, call me when you finish, and after that we'll grab coffee!",
        "Nadia"
      ),
    ],
    questions: [
      Q(
        "algerian-rp19-q1",
        "Why couldn't Nadia send the digital file (الفِيشْيِي) right away?",
        [
          "She deleted the whole folder by mistake",
          "Her phone died (طَفَا) and she is charging it (نْشَارْجِي)",
          "The boss cancelled the project yesterday",
          "She forgot her laptop at home in Bab El Oued",
        ],
        1,
        "Line 2: التِّلِيفُون طَفَا، رَانِي نْشَارْجِي دُرْك بَاش نْبَعْثْلَك الفِيشْيِي ('my phone died, I'm charging it now to send you the file')."
      ),
      Q(
        "algerian-rp19-q2",
        "What does Tarek offer to do if Nadia can't sort things out (إِلَى مَا رِيقْلِيتِيش)?",
        [
          "Buy a new laptop downtown",
          "Send the secretary home early",
          "Cancel the appointment (نْأَنُولِي) and sort the file tomorrow",
          "Switch companies (لَابْوَاط)",
        ],
        2,
        "Line 5 shows both loan verbs in action: نْأَنُولِي الرُّونْدِيفُو وْنْرِيقْلِي الدُّوسْيِي غُدْوَا."
      ),
      Q(
        "algerian-rp19-q3",
        "How does line 9 shift register when quoting the older boss (الشِّيخ الْحَاجّ)?",
        [
          "Uses respectful titles (الشِّيخ الْحَاجّ) and classic Arabic وَسْط لَبْلَاد alongside الصُّونْتَر",
          "Switches completely to formal MSA",
          "Uses heavy youth street teasing like بْرَبَّك and خَرْط",
          "Stops using Arabic entirely",
        ],
        0,
        "Notice the natural Algiers register switch: Tarek says فِي الصُّونْتَر to his peer Nadia, then quotes the elder with الشِّيخ الْحَاجّ and وَسْط لَبْلَاد."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp20 — Unit 21 (A2.2): Dialogue — Baladiya paperwork + landlord plumbing call
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp20",
    dialectId: "algerian",
    unitId: "algerian-u21",
    slug: "baladiya-paperwork-landlord-plumbing",
    title: "Baladiya Queue & A Leaking Kitchen Pipe",
    format: "dialogue",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Running errands in Algiers means balancing Arabic admin terms (البَلَدِيَّة, شَهَادَة الْمِيلَاد, الْكْرَا, الْكَهْرَبَا) with everyday French loans (فُوتُوكُوبِي, لَافَاكْتُور, بْلُومْبِي, تْرِيسِيتِي). Remember مُول الدَّار means 'landlord' and نْعَيَّطْلْهُم means 'I'll phone them', never 'cry'! Glosses: الْمَا = the water · الْكَهْرَبَا = electricity · مَقْطُوعَة = cut off · الْكُوزِينَة = the kitchen · لَلْبَلَدِيَّة = to the town hall · سَاعَتَيْن = two hours · نْخَلَّص = I pay · الْبِيت = the room · يْصَلْحُو = they fix · التَّانْيَة = the second (f.) · دَايْمًا = always.",
    germanNote: null,
    sortOrder: 20,
    lines: [
      L(
        "السَّلَام عْلِيكُم يَا الْحَاجّ، لَابَاس عْلِيك؟ مَعَاك هِشَام مِن السُّكْنَة التَّانْيَة.",
        "ssalam 3likoum ya l7ajj, labas 3lik? m3ak Hicham men ssokna ttanya.",
        "Peace be on you, elder — are you well? It's Hicham from the second apartment.",
        "Hicham"
      ),
      L(
        "وَعَلَيْكُم السَّلَام هِشَام، مَرْحْبَا! وَاش خَصَّك الْيُوم؟ كَايْن مُشْكِل فِي الدَّار؟",
        "wa 3alaykoum ssalam Hicham, mar7ba! wach khassek lyoum? kayen mouchkil f ddar?",
        "Peace on you Hicham, welcome! What do you need today? Is there a problem in the apartment?",
        "Landlord"
      ),
      L(
        "إِيه يَا الشِّيخ! الصَّبَاح رُحْت لَلْبَلَدِيَّة وَوَقَفْت فِي لَاشَان سَاعَتَيْن عْلَى جَال شَهَادَة الْمِيلَاد.",
        "ih ya chchikh! SSba7 rou7t l lbaladiya w w9aft f lachan sa3tayn 3la jal chahadat lmilad.",
        "Yes sir! This morning I went to the town hall and stood in line two hours for a birth certificate.",
        "Hicham"
      ),
      L(
        "هَكَّا دَايْمًا البَلَدِيَّة! خَصَّك فُوتُوكُوبِي تَاع الْكُونْتْرَا بَاش تْكَمَّل الدُّوسْيِي؟",
        "hakka daymen lbaladiya! khassek foutoukoubi ta3 lkontra bach tkemmel ddousyi?",
        "The town hall is always like that! Do you need a photocopy of the lease to finish the file?",
        "Landlord"
      ),
      L(
        "إِيه، وَرُحْت نَجْبَد الدْرَاهَم مِن كُومْت تَاعِي بَاش نْخَلَّص الْكْرَا وَلَافَاكْتُور.",
        "ih, w rou7t najbed ddrahem men komt ta3i bach nkhallas lkra w lafaktour.",
        "Yes, and I went to withdraw money from my account to pay the rent and the bill.",
        "Hicham"
      ),
      L(
        "يَعْطِيك الصَّحَّة! لَافَاكْتُور تَاع الْمَا وَلَّا تَاع الْكَهْرَبَا؟",
        "ya3Tik SSa77a! lafaktour ta3 lma wella ta3 lkahraba?",
        "Bless you! The water bill or the electricity bill?",
        "Landlord"
      ),
      L(
        "تَاع الْمَا وَالتْرِيسِيتِي بْزُوج! بَصَّح كِي رْجَعْت لَلدَّار، الرُّوبِينِي فِي الْكُوزِينَة خَاسَر وَرَاه يَسِيل!",
        "ta3 lma w ttrisiti bzouj! bessa7 ki rja3t l ddar, rroubini f lkouzina khaser w rah yesil!",
        "Both water and electricity! Though when I got back to the apartment, the kitchen faucet was broken and leaking!",
        "Hicham"
      ),
      L(
        "يَخِي حَالَة! وَتْرِيسِيتِي رَاهِي مْلِيحَة وَلَّا مَقْطُوعَة هِيَ تَانِي؟",
        "yakhi 7ala! w trisiti rahi mli7a wella ma9Tou3a hiya tani?",
        "What a mess! And is the electricity okay or is it cut off too?",
        "Landlord"
      ),
      L(
        "الْكَهْرَبَا رَاهِي مَقْطُوعَة فِي الْبِيت! لَازَمْلْنَا بْلُومْبِي وَإِلِيكْتْرِيسْيَان بَكْرِي غُدْوَا.",
        "lkahraba rahi ma9Tou3a f lbit! lazemlna bloumbi w iliktrisiyan bekri ghedwa.",
        "Power is out in the bedroom! We need a plumber and an electrician early tomorrow.",
        "Hicham"
      ),
      L(
        "مَا تْقَلَّقْش، أَنَا مُول الدَّار نْعَيَّطْلْهُم دُرْك بَاش يْصَلْحُو كُلّ شِي! نْشُوفَك غُدْوَا إِنْ شَاءَ اللَّه.",
        "ma t9alla9ch, ana moul ddar n3ayyeTlhoum dourk bach ySal7ou koull chi! nchoufek ghedwa nchallah.",
        "Don't worry, I'm the landlord — I'll call them right now so they fix everything! See you tomorrow, God willing.",
        "Landlord"
      ),
    ],
    questions: [
      Q(
        "algerian-rp20-q1",
        "Why did Hicham stand in line (وَقَفْت فِي لَاشَان) at the baladiya?",
        [
          "To pay his pharmacy prescription",
          "To get his birth certificate (شَهَادَة الْمِيلَاد)",
          "To open a postal bank account",
          "To complain about his noisy neighbor",
        ],
        1,
        "Line 3: وَقَفْت فِي لَاشَان سَاعَتَيْن عْلَى جَال شَهَادَة الْمِيلَاد ('stood in line two hours for a birth certificate')."
      ),
      Q(
        "algerian-rp20-q2",
        "What two problems did Hicham discover back at the apartment?",
        [
          "Missing keys and a broken front door",
          "A bad landlord and missing rent contract",
          "A leaking kitchen faucet (الرُّوبِينِي) and electricity cut off in the bedroom",
          "No water bill and a broken elevator",
        ],
        2,
        "Line 7 reports الرُّوبِينِي فِي الْكُوزِينَة خَاسَر وَرَاه يَسِيل, and line 9 adds الْكَهْرَبَا رَاهِي مَقْطُوعَة فِي الْبِيت."
      ),
      Q(
        "algerian-rp20-q3",
        "How does the landlord respond at the end?",
        [
          "He says he will call the plumber and electrician right now to fix everything",
          "He tells Hicham to pay for repairs out of his own rent",
          "He asks Hicham to wait until next month",
          "He refuses to answer the phone",
        ],
        0,
        "Line 10: أَنَا مُول الدَّار نْعَيَّطْلْهُم دُرْك بَاش يْصَلْحُو كُلّ شِي ('I'll call them right now to fix everything')."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp21 — Unit 22 (A2.2): Story — Mint tea & family banter at a friend's house
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp21",
    dialectId: "algerian",
    unitId: "algerian-u22",
    slug: "mint-tea-family-banter-algiers",
    title: "Mint Tea, Shoes by the Door & Tall Tales",
    format: "story",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Visiting a friend's family home in Algiers is pure hospitality ping-pong: نَوَّرْتْنَا ('you lit up our place') and الدَّار دَارَك ('make yourself at home') meet اللَّه يْعَافِيك ('may God keep you well'). Mention shoes or dirt? Drop حَشَاك ('excuse the mention') automatically! With close friends, teasing runs warm: مَا تْقُولْش ('no way!'), بْرَبَّك ('seriously?'), خَرْط ('tall tales'), and خَلِّيهَا عْلَى رَبِّي ('don't even get me started'). Glosses: الصَّبَّاط = the shoes · الْبَاب = the door · يَمَّاه = his mom · بَابَاه = his dad · الطَّوْلَة = backgammon · ضْحَك = he laughed · طَارَت = it flew · الضَّحْك = the laughing · الْجُمُعَة = Friday · قُلْتْلْهَا = I told her · قُلْتْلُو = I told him · جَابَتْلْنَا = she brought us · يْحْكِي = tell (a story).",
    germanNote: null,
    sortOrder: 21,
    lines: [
      L(
        "الْبَارَح رُحْت لَلْدَّار تَاع صَاحْبِي كَرِيم، وْخَلِّيت الصَّبَّاط حَشَاك قُدَّام الْبَاب.",
        "lbare7 rou7t l ddar ta3 sa7bi Karim, w khallit SSabbaT 7achak 9oudam lbab.",
        "Yesterday I went to my friend Karim's house, and I left my shoes — pardon the mention — in front of the door."
      ),
      L(
        "يَمَّاه فَتْحَت الْبَاب وْقَالَتْلِي: مَرْحْبَا بِيْك، نَوَّرْتْنَا! الدَّار دَارَك، مَا كَايْن حَتَّى كُلْفَة.",
        "yemmah fet7et lbab w 9aletli: mar7ba bik, nawwartna! ddar darek, ma kayen 7atta koulfa.",
        "His mom opened the door and told me: Welcome, you lit up our place! Make yourself at home, no trouble at all."
      ),
      L(
        "قُلْتْلْهَا: اللَّه يْعَافِيك يَا لَلَّا، اللَّه يْسَلَّمَك! وْكِي شُفْت بَابَاه يَخْدَم قُلْتْلُو: اللَّه يْعَاوْنَك!",
        "goultlha: allah y3afik ya lalla, allah ysallemek! w ki chouft babah yakhdam goultlou: allah y3awnek!",
        "I told her: May God keep you well, ma'am, bless you! And when I saw his dad working I told him: May God give you strength!"
      ),
      L(
        "جَابَتْلْنَا أَتَاي بْالنَّعْنَاع وَقَالَت: سَهْرَة مْلِيحَة! وْمِن بَعْدْهَا بْدَا كَرِيم يْحْكِي حْكَايَة.",
        "jabetlna atay b nna3na3 w 9alet: sahra mli7a! w men ba3dha bda Karim y7ki 7kaya.",
        "She brought us mint tea and said: Have a lovely evening! And after that Karim started telling a story."
      ),
      L(
        "قَال: رْبَحْت فِي الطَّوْلَة قُدَّام عَشْرَة نَاس وَالطُّونُوبِيل تَاعِي طَارَت! وَاللَّه يَا خُو هَبَّلْتْنِي!",
        "9al: rba7t f TTawla 9oudam 3achra nas w TTounoubil ta3i Taret! wallah ya kho habbaltni!",
        "He said: I won at backgammon in front of ten people and my car flew! Honestly bro, you're driving me crazy!"
      ),
      L(
        "قُلْتْلُو: مَا تْقُولْش! بْرَبَّك كَرِيم، رَاك تْزِيد فِيهَا! هَذَا قَاع خَرْط!",
        "goultlou: ma t9oulch! brabbek Karim, rak tzid fiha! hada ga3 kharT!",
        "I told him: No way! Seriously Karim, you're exaggerating! That's all tall tales!"
      ),
      L(
        "بَابَاه ضْحَك وَقَال: بَالَك تْصَدَّق كَرِيم! خَلِّيهَا عْلَى رَبِّي، رَاك شَايَف كِيفَاش يْهْدَر.",
        "babah D7ak w 9al: balak tSadda9 Karim! khaliha 3la rabi, rak chayef kifach yahdar.",
        "His dad laughed and said: Don't you believe Karim! Leave it to God — you see how he talks."
      ),
      L(
        "كَرِيم قَال: رَانِي نَتْمَسْخَر بَرْك، مَا تَزْعَفْش مَنِّي! إِيه وَاللَّه، خْلَاص الضَّحْك!",
        "Karim 9al: rani natmaskhar berk, ma taz3afch menni! ih wallah, khlas DDa7k!",
        "Karim said: I'm just joking around, don't be upset with me! Yeah honestly, I'm done laughing!"
      ),
      L(
        "وَكِي جِيت نَخْرُج، قُلْت: دِير مْزِيَّة، رَبِّي يْسَتْرَك، وَعْلَى خَاطْرَك نْتْلَاقَاو الْجُمُعَة الْجَايَة!",
        "w ki jit nakhrouj, goult: dir mziyya, rabbi yestrek, w 3la khaTrek netla9aw ljoumo3a ljaya!",
        "And when I went to leave, I said: Do me a favor, God protect you, and as you wish we'll meet next Friday!"
      ),
    ],
    questions: [
      Q(
        "algerian-rp21-q1",
        "Why does the narrator say حَشَاك in the very first line?",
        [
          "To apologize for arriving two hours late",
          "To politely cushion mentioning his shoes (الصَّبَّاط)",
          "To ask Karim's mom for more mint tea",
          "To joke that Karim is exaggerating",
        ],
        1,
        "حَشَاك ('pardon the mention') is classic Algiers politeness whenever mentioning shoes, garbage, or blunt everyday nouns."
      ),
      Q(
        "algerian-rp21-q2",
        "What blessing does the narrator give Karim's dad when he sees him working?",
        [
          "اللَّه يْعَاوْنَك ('may God give you strength')",
          "بْرَبَّك ('seriously?')",
          "هَذَا قَاع خَرْط ('that's all nonsense')",
          "سَهْرَة مْلِيحَة ('lovely evening')",
        ],
        0,
        "Line 3: كِي شُفْت بَابَاه يَخْدَم قُلْتْلُو: اللَّه يْعَاوْنَك! — the go-to Algerian greeting for anyone working."
      ),
      Q(
        "algerian-rp21-q3",
        "How does Karim respond when his friend and dad call out his exaggerated story?",
        [
          "He gets angry and walks out of the house",
          "He insists he was telling the exact truth",
          "He laughs it off saying رَانِي نَتْمَسْخَر بَرْك ('I'm just joking') and مَا تَزْعَفْش مَنِّي ('don't be upset with me')",
          "He pours out the mint tea",
        ],
        2,
        "Line 8 shows classic banter repair: رَانِي نَتْمَسْخَر بَرْك، مَا تَزْعَفْش مَنِّي!"
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp22 — Unit 23 (A2+): WhatsApp Checkpoint — Unvoweled-ready voice-note thread
  // -------------------------------------------------------------------------
  {
    id: "algerian-rp22",
    dialectId: "algerian",
    unitId: "algerian-u23",
    slug: "a2-checkpoint-whatsapp-voice-notes",
    title: "A2 Checkpoint: Voice-Note Thread & Street Fluency",
    format: "whatsapp",
    cefrBand: "A2+",
    difficulty: 5,
    culturalNote:
      "You made it to the A2 checkpoint! Here every line keeps full harakat so you can toggle adaptive fading straight to plain unvoweled script — just like a real Algiers WhatsApp thread (where locals write win rak kho? douk nji, nb3tlk vocal w b3tli localisation. thl f r7k with zero vowels!). Tie together argument connectors (مَالْقْرِي, عْلَى جَال هَذَا, أُو مُوَان), soft disagreement (فِيهَا نَظَر, مَاشِي دَايْمَا), idioms (خَلِّيهَا عْلَى رَبِّي, مَا تْقُولْش), and crisp story closers (وَفَاتَت الْحْكَايَة). Glosses: قُرْعَة = bottle · مْرِيقْلِين = sorted (pl.) · الْبُوشُون = traffic jam · الزَّحْمَة = traffic/crowds · الرُّوتَار = lateness · الْحُومَة = the neighborhood · أَحْلَى = sweeter · الْخُبْز = bread · دَقَايْق = minutes · نْوَصَّل = I'll arrive · مَا كَانَتْش = there wasn't.",
    germanNote: null,
    sortOrder: 22,
    lines: [
      L(
        "وِين رَاك يَا كَرِيم؟ سَارَة، وَاش رَاكِي؟",
        "win rak ya Karim? Sara, wach raki?",
        "Where are you, Karim? Sara, how are you?",
        "Anis"
      ),
      L(
        "لَابَاس الْحَمْدُ لِلَّه! دُوك نْجِي، نْبَعْثْلَك فُوكَال خَاطَر رَانِي فِي الْبُوشُون.",
        "labas l7amdoullah! douk nji, nba3thlek voukal khaTer rani f lbouchoun.",
        "All good, thank God! Coming right now — I'll send you a voice note because I'm in traffic.",
        "Karim"
      ),
      L(
        "مَا تْقُولْش! بْعَثْلِي لُوكَالِيزَاسْيُون بَاش نْعَرْف وِين تْجِي، وَمَاشِي دَايْمَا نْتْلَاقَاو فِي الصُّونْتَر.",
        "ma t9oulch! b3athli loukalizasyoun bach na3ref win tji, w machi dayma netla9aw f SSonTer.",
        "No way! Send me your location pin so I know where you're coming — and we don't always have to meet downtown.",
        "Sara"
      ),
      L(
        "مَالْقْرِي كَانَت الزَّحْمَة غْرَاف الصَّبَاح، أُو مُوَان رَانَا قْرِيب مْرِيقْلِين! عْلَى جَال هَذَا حَبِّيت الْقَهْوَة تَاع بَاب الْوَاد.",
        "malgri kanet zza7ma ghraf SSba7, ou mwan rana 9rib mri9lin! 3la jal hada 7abbit l9ahwa ta3 Bab El Oued.",
        "Even though traffic was insane this morning, at least we're nearly sorted! That's why I wanted the Bab El Oued café.",
        "Anis"
      ),
      L(
        "كْلَامَك مَعْقُول بْصَحّ فِيهَا نَظَر: مِن نَاحِيَة الْبْحَر قْرِيب، وَمِن جِيهَة أُخْرَى الرُّوتَار غْرَاف!",
        "klamek ma39oul bSa7 fiha naZar: men na7iyet lb7ar 9rib, w men jiha okhra rroutar ghraf!",
        "What you say makes sense, though it's debatable: on one hand the sea is close, and on the other hand being late is brutal!",
        "Sara"
      ),
      L(
        "مَا نْتَفَّقْش مْعَاك يَا سَارَة! كُلّ وَاحَد وَرَايُو، مَا نْقُولْش لَا بْصَحّ أَتَاي بْالنَّعْنَاع فِي الْحُومَة أَحْلَى!",
        "ma ntaffaqch m3ak ya Sara! koull wa7ed w rayou, ma n9oulch la bSa7 atay b nna3na3 f l7ouma a7la!",
        "I don't agree with you Sara! To each their own — I wouldn't say no, though mint tea in the neighborhood is sweeter!",
        "Karim"
      ),
      L(
        "خَلِّيهَا عْلَى رَبِّي! شُفْت كِيفَاش؟ كِي كُنَّا صْغَار مَا كَانَتْش كَايْنَة هَذِي الزَّحْمَة قَاع!",
        "khaliha 3la rabi! chouft kifach? ki kounna sghar ma kanetch kayna hadi zza7ma ga3!",
        "Don't even get me started! See how it is? When we were kids there wasn't this traffic at all!",
        "Anis"
      ),
      L(
        "رَاك تْزِيد فِيهَا يَا أَنِيس، رَانِي نَتْمَسْخَر! بَاش نْكَمَّلُو، الْمُهِمّ النَّتِيجَة نْتْلَاقَاو الْيُوم!",
        "rak tzid fiha ya Anis, rani natmaskhar! bach nkemmlou, lmouhimm nnatija netla9aw lyoum!",
        "You're exaggerating Anis — I'm just joking! To wrap up, anyway the takeaway is we're meeting today!",
        "Sara"
      ),
      L(
        "صَافِي وَفَاتَت الْحْكَايَة! أَنَا جَبْت الدْرَاهَم وَقُرْعَة مَا، وْكَرِيم قُولْلُو يْجِيبْلْنَا الْخُبْز.",
        "safi w fatet l7kaya! ana jebt ddrahem w 9or3a ma, w Karim goullou yjiblna lkhobz.",
        "Alright, end of story! I brought cash and a bottle of water, and tell Karim to bring us bread.",
        "Anis"
      ),
      L(
        "هَذَا كُلّ مَا كَايْن! نْوَصَّل فِي عَشْرَة دَقَايْق، تْهَلَّا فِي رُوحَك يَا خُو وَعْلَى خَاطْرْكُم!",
        "hada koul ma kayen! nouSal f 3achra d9aye9, thalla f rou7ek ya kho w 3la khaTrkoum!",
        "That's all there is to it! I'll arrive in ten minutes — take care of yourself bro, and whatever suits you all!",
        "Karim"
      ),
    ],
    questions: [
      Q(
        "algerian-rp22-q1",
        "What does Karim say he'll send right after checking in with لَابَاس الْحَمْدُ لِلَّه?",
        [
          "A photocopy of his lease",
          "A voice note (فُوكَال) because he's stuck in traffic",
          "A cancellation message for next week",
          "An invoice for the café",
        ],
        1,
        "Line 2: دُوك نْجِي، نْبَعْثْلَك فُوكَال خَاطَر رَانِي فِي الْبُوشُون ('coming right now, I'll send you a voice note because I'm in traffic')."
      ),
      Q(
        "algerian-rp22-q2",
        "How does Sara politely push back against Anis's café idea in line 5?",
        [
          "She says كْلَامَك مَعْقُول بْصَحّ فِيهَا نَظَر and weighs both sides (مِن نَاحِيَة ... وَمِن جِيهَة أُخْرَى)",
          "She calls him wrong aggressively",
          "She leaves the group chat immediately",
          "She tells him never to drink mint tea again",
        ],
        0,
        "Classic A2+ soft disagreement: concede first (كْلَامَك مَعْقُول), mark nuance (فِيهَا نَظَر), then balance pros and cons."
      ),
      Q(
        "algerian-rp22-q3",
        "How do the friends close out the thread?",
        [
          "They postpone the meetup until Saturday",
          "They decide to meet downtown instead of Bab El Oued",
          "They wrap up cleanly (بَاش نْكَمَّلُو / وَفَاتَت الْحْكَايَة / هَذَا كُلّ مَا كَايْن), Karim arrives in ten minutes, and he signs off with تْهَلَّا فِي رُوحَك",
          "They cancel because nobody brought money",
        ],
        2,
        "Lines 8–10 chain A2+ story closers — الْمُهِمّ النَّتِيجَة, وَفَاتَت الْحْكَايَة, هَذَا كُلّ مَا كَايْن — and end with the #1 Algerian sign-off تْهَلَّا فِي رُوحَك."
      ),
    ],
  },
];
