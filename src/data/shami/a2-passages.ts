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
// URBAN SHAMI (LEVANTINE) A2 — 8 Graded i+1 Reading & WhatsApp Passages
// Linked to shami-u16..shami-u23 | sortOrder: 23..30 | Full harakat + fade
// ===========================================================================

export const SHAMI_A2_PASSAGES: PassageInsert[] = [
  // -------------------------------------------------------------------------
  // rp15 — Unit 16 (A2.1): Story — Chaotic weekend (كان, لَمَّا, بَعْدِين)
  // -------------------------------------------------------------------------
  {
    id: "shami-rp15",
    dialectId: "shami",
    unitId: "shami-u16",
    slug: "chaotic-weekend-story-shami",
    title: "The Weekend That Went Sideways",
    format: "story",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Levantine weekend stories flow on time-shift chains: open with لَمَّا ('when') and habitual كَان + present verb ('used to / was doing'), move forward with أَوَّل شِي ('first of all'), وْبَعْدِين ('and then'), and سَاعِتْهَا ('right then'), and land the punchline with بِالنِّهَايِة ('in the end'). Remember: Shami negates past habits with plain مَا before كَان (مَا كُنْت أَعْرِف), never circumfix مَا...ش. Key words: صَارِت = happened (f.) · جْدِيدِة = new (f.) · السُّوق = the market · نِشْرَب = we drink · وَنَاكُل = and we eat · الطَّرِيق = the road · صَاحْبِي = my friend · أَجَا = he came · سَيَّارْتُه = his car · نَزَل = fell · قَوِي = heavy/strong · أَخَدْنَا = we took · وَرِجِعْنَا = and we returned · تَعْبَانِين = tired (pl.) · زَحْمِة = traffic jam · أُخْتِي = my sister · عِمْلِتْلْنَا = she made for us · سُخْنِة = hot (f.) · وَحُمُّص = and hummus · وَخُبْز = and bread · مَبْسُوطِين = happy (pl.) · بَنْسَاهَا = I forget it · حِلْوِة = lovely (f.) · سْوَا = together.",
    germanNote: null,
    sortOrder: 23,
    lines: [
      L(
        "الْأُسْبُوع الْمَاضِي صَارِت مَعِي قِصَّة جْدِيدِة، وَاللَّه طُول الْوَقْت بَتْذَكَّرْهَا.",
        "il-usboo3 il-maaDi Saarit ma3i 2iSSa jdeede, walla Tool il-wa2t batzakkarha.",
        "Last week a wild story happened to me — honestly, I remember it all the time."
      ),
      L(
        "كِلّ السَّبْت الصُّبْح كُنَّا نِطْلَع بَكِّير عَ السُّوق، نِشْرَب قَهْوَة وَنَاكُل حُمُّص سْوَا.",
        "kill is-sabt iS-Sub7 kunna niTla3 bakkeer 3as-soo2, nishrab 2ahwe w naakul 7ummuS swa.",
        "Every Saturday morning we used to head out early to the market, drink coffee, and eat hummus together."
      ),
      L(
        "أَوَّل شِي كَان الْجَوّ حِلُو كْتِير، كُنْت مَبْسُوط لَأَنُّو فِقْت بَكِّير عَ الْوَقْت.",
        "awwal shi kaan il-jaww 7ilu kteer, kunt mabsooT la2anno fi2t bakkeer 3al-wa2t.",
        "First of all the weather was really nice, and I was happy because I woke up early on time."
      ),
      L(
        "بَسّ لَمَّا وَصَلْت عَ الطَّرِيق، صَاحْبِي مَا أَجَا، مَا كُنْت أَعْرِف إِنُّو مَا كَانِت سَيَّارْتُه هُون!",
        "bas lamma waSalt 3aT-Taree2, Saa7bi ma aja, ma kunt a3rif inno ma kaanit sayyaarto hoon!",
        "But when I got to the street, my friend didn't show up — I didn't know his car wasn't here!"
      ),
      L(
        "سَاعِتْهَا ضَلَّيْت وَاقِف نُصّ سَاعَة، وْبَعْدِين فَجْأَة نَزَل مَطَر قَوِي كْتِير!",
        "saa3itha Dallayt waa2if nuSS saa3a, w ba3deen faj2a nazal maTar 2awi kteer!",
        "Right then I kept standing there for half an hour, and after that suddenly heavy rain poured down!"
      ),
      L(
        "أَخَدْنَا تَاكْسِي بْسُرْعَة وَرِجِعْنَا عَ الْبَيْت تَعْبَانِين، بَسّ الطَّرِيق كَان كِلُّه زَحْمِة.",
        "akhadna taaksi bsur3a w riji3na 3al-bayt ta3baaneen, bas iT-Taree2 kaan killo za7me.",
        "We quickly grabbed a taxi and went back home exhausted, though the road was all traffic."
      ),
      L(
        "مَع الْوَقْت صِرْت أَفْهَم إِنُّو كِلّ شِي تَمَام، أُخْتِي عِمْلِتْلْنَا قَهْوَة سُخْنِة وَحُمُّص وَخُبْز فِي الْبَيْت.",
        "ma3 il-wa2t Sirt afham inno kill shi tamaam, ukhti 3imlitilna 2ahwe sukhne w 7ummuS w khubz fil-bayt.",
        "Over time I started to see that everything works out — my sister made us hot coffee, hummus, and bread at home."
      ),
      L(
        "بِالنِّهَايِة كُنَّا مَبْسُوطِين كْتِير، هَايْ كَانِت قِصَّة حِلْوِة، مَا بَنْسَاهَا!",
        "bin-nihaaye kunna mabsooTeen kteer, haay kaanit 2iSSa 7ilwe, ma bansaaha!",
        "In the end we were really happy — that was a lovely story, and I won't forget it!"
      ),
    ],
    questions: [
      Q(
        "shami-rp15-q1",
        "What did the narrator and his friends usually do every Saturday morning?",
        [
          "Stay inside studying Arabic grammar",
          "Head out early to the market for coffee and hummus together",
          "Take a taxi to the airport",
          "Fix his friend's car near the office",
        ],
        1,
        "Line 2 uses habitual كُنَّا نِطْلَع بَكِّير عَ السُّوق، نِشْرَب قَهْوَة، نَاكُل حُمُّص سْوَا ('we used to go out early to the market to drink coffee and eat hummus together')."
      ),
      Q(
        "shami-rp15-q2",
        "What happened right after the narrator kept waiting for half an hour?",
        [
          "Heavy rain suddenly started falling",
          "His friend arrived with two warm jackets",
          "The café handed out free tea",
          "He walked straight to work in the sun",
        ],
        0,
        "Line 5: سَاعِتْهَا ضَلَّيْت وَاقِف نُصّ سَاعَة، وْبَعْدِين فَجْأَة نَزَل مَطَر قَوِي كْتِير ('right then I kept standing for half an hour, and then suddenly heavy rain came down')."
      ),
      Q(
        "shami-rp15-q3",
        "How did the chaotic weekend end (بِالنِّهَايِة)?",
        [
          "They stayed stuck in the taxi until midnight",
          "They canceled their Saturday tradition forever",
          "They ended up happy at home with hot coffee, hummus, and bread made by the narrator's sister",
          "They went back to the market at sunset",
        ],
        2,
        "At home the narrator's sister made قَهْوَة سُخْنِة، حُمُّص، خُبْز, and بِالنِّهَايِة they were happy and won't forget the story."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp16 — Unit 17 (A2.1): WhatsApp — Keys & cash with indirect clitics
  // -------------------------------------------------------------------------
  {
    id: "shami-rp16",
    dialectId: "shami",
    unitId: "shami-u17",
    slug: "whatsapp-keys-and-cash-shami",
    title: "Group Chat: Keys & Cash Before Lunch",
    format: "whatsapp",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Urban Shami follows a crisp two-slot rule for double objects: attach the recipient (-لِي / -لَّك / -لِّك / -لُّه / -لْهَا / -لْنَا / -لْهُن) directly onto the verb, and push the thing ('it') right after onto يَاه (m.), يَاهَا (f.), or يَاهُن (pl.) — as in أَعْطِيهَا يَاه ('give it to her') and جِبْلِي يَاه ('bring it to me'). Watch gender agreement: قُلْتِلَّك (to a man) vs قُلْتِلِّك (to a woman), عَلَيْك (m.) vs عَلِيكِي (f.)! Key words: أُخْتِي = my sister · مَايَا = Maya · رَامِي = Rami · طَارِق = Tarek · أُمِّي = my mom · عِنْد = at/with · الْبَاب = the door · الْجَار = the neighbor · قَرِيبِة = close (f.) · أَطْلَع = I go out · الْعِنْوَان = the address · مَفَاتِيح = keys · الْمَفَاتِيح = the keys · الْغَدَا = lunch · حَاضِر = sure/ready · تِنْسُو = you (pl.) forget · وَحُمُّص = and hummus · وَقُلْتِلُّه = and I told him.",
    germanNote: null,
    sortOrder: 24,
    lines: [
      L(
        "رَامِي، قَلِّي شُو صَار فِي الْبَيْت؟ أَنَا لِسَّا فِي الشُّغُل هَلَّق!",
        "Rami, 2alli shu Saar fil-bayt? ana lissa fish-shughul halla2!",
        "Rami, tell me what happened at home? I'm still at work right now!",
        "Tarek"
      ),
      L(
        "مَا تِقْلَق يَا زَلَمِة! بَسّ مِفْتَاح الْبَاب عِنْد أُخْتِي مَايَا.",
        "ma ti2la2 ya zalame! bas miftaa7 il-baab 3ind ukhti Maya.",
        "Don't worry man! It's just that the door key is with my sister Maya.",
        "Rami"
      ),
      L(
        "قُلْتِلَّك مْبَارِح إِنِّي رَح أَطْلَع بَكِّير الْيَوْم! طَيِّب، قُلْتِلْهَا تِجِيبُه؟",
        "2ultillak mbaari7 inni ra7 aTla3 bakkeer il-yoom! Tayyib, 2ultilha tjeebo?",
        "I told you (m.) yesterday that I'm heading out early today! Okay, did you tell her to bring it?",
        "Tarek"
      ),
      L(
        "إِيه، حَكَيْت مَعْهَا. مَايَا، لَمَّا تْشُوفِي أُمِّي، أَعْطِيهَا يَاه أَوْ خَلِّيلِي يَاه عِنْد الْجَار!",
        "ee, 7akayt ma3ha. Maya, lamma tshoofi ummi, a3Teeha yaah aw khalleeli yaah 3ind il-jaar!",
        "Yeah, I talked to her. Maya, when you see my mom, give it (the key) to her or leave it for me with the neighbor!",
        "Rami"
      ),
      L(
        "حَاضِر، أَنَا قَرِيبِة كْتِير! بَسّ رَامِي، قَلِّي، طَارِق مَا بَعَتْلَك قَدِّيش مَصَارِي لَازِم؟",
        "7aaDir, ana 2areebe kteer! bas Rami, 2alli, Tarek ma ba3atlak 2addeesh maSaari laazim?",
        "Sure, I'm really close! Wait — Rami, tell me, didn't Tarek send you how much cash is needed?",
        "Maya"
      ),
      L(
        "رَامِي، جِبْلْنَا خُبْز وَحُمُّص مَعَك، أَنَا دَفَعْت الْبَاقِي! مَايَا، قُلْتِلِّك مَا تِقْلَقِي!",
        "Rami, jiblna khubz w 7ummuS ma3ak, ana dafa3t il-baa2i! Maya, 2ultillik ma ti2la2i!",
        "Rami, bring us bread and hummus with you — I paid the rest! Maya, I told you (f.) not to worry!",
        "Tarek"
      ),
      L(
        "طَيِّب، بَعَتْلْهُن الْعِنْوَان وَلَّا لِسَّا؟ أَنَا مَا بَعَتْلِي يَاه!",
        "Tayyib, ba3atlhun il-3inwaan walla lissa? ana ma ba3atli yaah!",
        "Okay, did he send them the address or not yet? He didn't send it to me!",
        "Maya"
      ),
      L(
        "بَعَتْلْهُن يَاه قَبْل نُصّ سَاعَة، وَقُلْتِلُّه يْجِيب مَفَاتِيح الْبَيْت مَعُه كَمَان.",
        "ba3atlhun yaah 2abl nuSS saa3a, w 2ultillo yjeeb mafaatee7 il-bayt ma3o kamaan.",
        "He sent it to them half an hour ago, and I told him to bring the house keys with him too.",
        "Rami"
      ),
      L(
        "تَمَام! خَلَص الْغَدَا الْيَوْم عَلَيْنَا، مَا عَلِيكِي شِي يَا مَايَا!",
        "tamaam! khalaS il-ghada il-yoom 3alayna, ma 3aleeki shi ya Maya!",
        "Awesome! That's settled — lunch today is on us, you (f.) don't owe anything, Maya!",
        "Tarek"
      ),
      L(
        "يَسْلَمُو! هَاد الشِّي إِلَك يَا طَارِق! بْشُوفْكُن بَعْد شْوَيّ، مَا تِنْسُو الْمَفَاتِيح!",
        "yislamu! haad ish-shi ilak ya Tarek! bshoofkun ba3d shwayy, ma tinsu l-mafaatee7!",
        "Thanks! This treat is for you, Tarek! I'll see you all in a bit — don't forget the keys!",
        "Maya"
      ),
    ],
    questions: [
      Q(
        "shami-rp16-q1",
        "Where is the door key at the beginning of the chat?",
        [
          "Inside Tarek's office bag",
          "With Rami's sister Maya",
          "With the upstairs neighbor",
          "Left on the café table",
        ],
        1,
        "Line 2 states clearly: مِفْتَاح الْبَاب عِنْد أُخْتِي مَايَا ('the door key is with my sister Maya')."
      ),
      Q(
        "shami-rp16-q2",
        "What does the Shami double-object chunk أَعْطِيهَا يَاه (line 4) mean?",
        [
          "Wait for her outside",
          "Tell them to hurry",
          "Give it (m.) to her",
          "Buy bread for us",
        ],
        2,
        "In Shami, the recipient (-هَا = 'to her', referring to Rami's mom) attaches to the verb, and the direct masculine object (the key) jumps outside onto يَاه."
      ),
      Q(
        "shami-rp16-q3",
        "Who says lunch is on them today, and what does Tarek ask Rami to bring?",
        [
          "Tarek says lunch is on us (الْغَدَا الْيَوْم عَلَيْنَا) and asks Rami for bread and hummus",
          "Maya says she will pay for lunch and asks Tarek for coffee",
          "Rami cancels lunch because nobody sent the address",
          "Tarek asks Maya to send cash to the neighbor",
        ],
        0,
        "In line 6 Tarek tells Rami جِبْلْنَا خُبْز، حُمُّص مَعَك ('bring us bread and hummus with you'), and in line 9 he declares الْغَدَا الْيَوْم عَلَيْنَا ('lunch today is on us')."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp17 — Unit 18 (A2.1): Dialogue — Rescheduling dinner with modals
  // -------------------------------------------------------------------------
  {
    id: "shami-rp17",
    dialectId: "shami",
    unitId: "shami-u18",
    slug: "rescheduling-dinner-plans-shami",
    title: "Rescheduling Dinner Tonight",
    format: "dialogue",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Golden Shami modal rule: drop the b- prefix on the verb after لَازِم, مُو لَازِم, الْمَفْرُوض, مُمْكِن, بَقْدَر, فِيِّي, بِدِّي, and حَبِّيت (say بَقْدَر أَرُوح, never بَقْدَر بْرُوح!). Notice how Lina softens her cancellation with warm حَبِّيت أَسْأَلَك ('I wanted to ask you') and apologizes with كَان لَازِم ('I should have'). Key words: زِيَاد = Ziad · لِينَا = Lina · أَحْكِي = I talk · جَاهْزِة = ready (f.) · نِتْعَشَّى = we have dinner · اللَّيْلِة = tonight · أَطْلَع = I go out · أَخَلِّص = I finish · مُضْطَرَّة = forced to (f.) · مَعْلِش = no worries · تِسْتَعْجِلِي = you rush (f.) · نَأَجِّل = we postpone · شَاوَرْمَا = shawarma · أَبْكَر = earlier · أَحْجِز = I reserve · تْمَانْيِة = eight · أَرْتَاح = I rest · عَشْر = ten · دَقَايِق = minutes · الْمَطْعَم = the restaurant · حَبِّيت = I liked/wanted · الْخُطَّة = the plan · بْشُوفَك = I'll see you.",
    germanNote: null,
    sortOrder: 25,
    lines: [
      L(
        "أَهْلاً زِيَاد! حَبِّيت أَسْأَلَك عَن مَوْعِد الْيَوْم، مُمْكِن أَحْكِي مَعَك دَقِيقَة؟",
        "ahlan Ziad! 7abbeet as2alak 3an maw3id il-yoom, mumkin a7ki ma3ak da2ee2a?",
        "Hi Ziad! I wanted to ask you about today's plan — can I talk to you for a minute?",
        "Lina"
      ),
      L(
        "طَبْعاً يَا لِينَا! شُو فِيه؟ جَاهْزِة نِطْلَع نِتْعَشَّى اللَّيْلِة؟",
        "Tab3an ya Lina! shu fee? jaahze niTla3 nit3ashsha l-layle?",
        "Of course, Lina! What's up? Ready to head out for dinner tonight?",
        "Ziad"
      ),
      L(
        "بِصَرَاحَة أَنَا مُضْطَرَّة أَقُول لَأ. الْمَفْرُوض أَخَلِّص مَشْرُوع الشُّغُل، مَا بَقْدَر أَطْلَع الْيَوْم!",
        "biSaraa7a ana muDTarra a2ool la2. il-mafrooD akhalliS mashroo3 ish-shughul, ma ba2dar aTla3 il-yoom!",
        "Honestly I have to say no. I'm supposed to finish the work project, so I can't go out today!",
        "Lina"
      ),
      L(
        "مَعْلِش، مُو لَازِم تِسْتَعْجِلِي! مَا فِيِّي أَرُوح بِدُون مَا تِيجِي. مُمْكِن نَأَجِّل الْعَشَا بُكْرَا؟",
        "ma3lish, moo laazim tista3jili! ma fiyyi aroo7 bidoon ma teeji. mumkin n2ajjil il-3asha bukra?",
        "No worries, you don't have to rush! I can't go without you coming. Could we postpone dinner to tomorrow?",
        "Ziad"
      ),
      L(
        "يَا رَيْت! كَان لَازِم أَقُولَّك أَبْكَر، بَسّ مَا كَان عِنْدِي وَقْت. جَايْ عَبَالِي شَاوَرْمَا كْتِير!",
        "ya rayt! kaan laazim a2ullak abkar, bas ma kaan 3indi wa2t. jaay 3abaali shaawarma kteer!",
        "I wish! I should have told you earlier, I just didn't have time. I'm really in the mood for shawarma!",
        "Lina"
      ),
      L(
        "مُسْتَحِيل يْرُوح هَاد الْأُسْبُوع كِلُّه! بَقْدَر أَحْجِز طَاوْلِة السَّاعَة تْمَانْيِة فِي الْمَسَا؟",
        "musta7eel yroo7 haad il-usboo3 killo! ba2dar a7jiz Taawle is-saa3a tmaanye fil-masa?",
        "No way this whole week goes by! Can I book a table for eight in the evening?",
        "Ziad"
      ),
      L(
        "بْفَضِّل السَّاعَة تْمَانْيِة وَنُصّ، لَأَنُّه لَازِمْنِي نُصّ سَاعَة بَعْد الشُّغُل أَرْتَاح شْوَيّ.",
        "bfaDDil is-saa3a tmaanye w nuSS, la2anno laazimni nuSS saa3a ba3d ish-shughul artaa7 shwayy.",
        "I prefer eight-thirty, because I need half an hour after work to rest a bit.",
        "Lina"
      ),
      L(
        "تَمَام، مَسْمُوح نِتْأَخَّر عَشْر دَقَايِق! أَنَا حَابِب هَاد الْمَطْعَم، بَتْمَنَّى يْكُون الْجَوّ حِلُو.",
        "tamaam, masmoo7 nit2akhkhar 3ashr da2aayi2! ana 7aabib haad il-maT3am, batmanna ykoon il-jaww 7ilu.",
        "Deal, it's fine to be ten minutes late! I really like that restaurant, and I hope the weather is nice.",
        "Ziad"
      ),
      L(
        "حَبِّيت الْخُطَّة! لَوْ كُنْت مَحَلَّك كُنْت جِبْت جَاكِيت، الْمَسَا بَارِد شْوَيّ. بْشُوفَك بُكْرَا!",
        "7abbeet il-khuTTa! law kunt ma7allak kunt jibt jaakeet, il-masa baarid shwayy. bshoofak bukra!",
        "Love the plan! If I were you I'd bring a jacket — it's a bit cool in the evening. See you tomorrow!",
        "Lina"
      ),
    ],
    questions: [
      Q(
        "shami-rp17-q1",
        "Why can't Lina go to dinner tonight?",
        [
          "She forgot her jacket at the restaurant",
          "She has to finish a work project (الْمَفْرُوض أَخَلِّص مَشْرُوع الشُّغُل)",
          "She already ate shawarma earlier",
          "Ziad canceled on her first",
        ],
        1,
        "Line 3: الْمَفْرُوض أَخَلِّص مَشْرُوع الشُّغُل، مَا بَقْدَر أَطْلَع الْيَوْم ('I'm supposed to finish the work project, so I can't go out today')."
      ),
      Q(
        "shami-rp17-q2",
        "What time does Lina prefer for tomorrow's dinner, and why?",
        [
          "Seven o'clock because the restaurant closes early",
          "Nine-thirty because her brother arrives late",
          "Eight-thirty because she needs half an hour to rest after work",
          "Six o'clock before going back to the office",
        ],
        2,
        "Line 7: بْفَضِّل السَّاعَة تْمَانْيِة وَنُصّ، لَأَنُّه لَازِمْنِي نُصّ سَاعَة بَعْد الشُّغُل أَرْتَاح شْوَيّ."
      ),
      Q(
        "shami-rp17-q3",
        "What warning/advice does Lina give Ziad using لَوْ كُنْت مَحَلَّك?",
        [
          "Bring a jacket because the evening is a bit cool",
          "Take a taxi because there's no parking",
          "Order coffee instead of shawarma",
          "Arrive thirty minutes before everyone else",
        ],
        0,
        "Line 9: لَوْ كُنْت مَحَلَّك كُنْت جِبْت جَاكِيت، الْمَسَا بَارِد شْوَيّ ('if I were you I'd bring a jacket, the evening is a bit cold')."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp18 — Unit 19 (A2.1): Voice Note — Comparing neighborhoods (الِّي, أَكْتَر مِن)
  // -------------------------------------------------------------------------
  {
    id: "shami-rp18",
    dialectId: "shami",
    unitId: "shami-u19",
    slug: "comparing-neighborhoods-voice-note-shami",
    title: "Voice Note: Weibdeh vs Abdoun",
    format: "voice_note",
    cefrBand: "A2.1",
    difficulty: 4,
    culturalNote:
      "Weibdeh (اللُّوَيْبْدِة — Amman's leafy, artsy old hillside full of cafés) and Abdoun (عَبْدُون — modern, upscale western Amman) capture two classic Levantine city vibes. Notice invariant الِّي ('who/that/which'), crisp spoken ت instead of Classical ث in أَكْتَر مِن ('more than') and مِتِل ('like'), and opinion frames like مَعَك حَقّ ('you're right'), بِالْعَكْس ('on the contrary'), and لَأَنُّه ('because'). Key words: اللُّوَيْبْدِة = Weibdeh · عَبْدُون = Abdoun · الْحَيّ = the neighborhood · الْبْيُوت = the houses · قَرِيبِة = close (f.) · أَرْخَص = cheaper · أَهْدَى = quieter · الْمَشِي = walking · الزَّحْمِة = traffic · الْقَهْوَة = the coffee · السِّعْر = the price · أَكْبَر = bigger · لَطِيفِين = kind (pl.) · سَاكْنِين = living (pl.) · مَطَاعِم = restaurants · بَعْتَقِد = I think · بَدَوِّر = I'm looking for · تِرْتَاح = you feel comfortable · بَاخُد = I pick/take · الْمِيِّة = hundred (percent).",
    germanNote: null,
    sortOrder: 26,
    lines: [
      L(
        "سَأَلْتْنِي سُؤَال حِلُو كْتِير. اللُّوَيْبْدِة وَلَّا عَبْدُون؟ بِصَرَاحَة الْفَرْق بَيْنْهُن كْبِير!",
        "sa2altni su2aal 7ilu kteer. il-Lwaybde walla 3abdoon? biSaraa7a il-far2 baynhun kbeer!",
        "You asked me a really good question. Weibdeh or Abdoun? Honestly, the difference between them is big!",
        "Nour"
      ),
      L(
        "اللُّوَيْبْدِة هِيّ الْحَيّ الِّي فِيه الْقَهْوَة قَرِيبِة، الْمَشِي فِيه أَسْهَل مِن عَبْدُون كْتِير.",
        "il-Lwaybde hiyye il-7ayy illi fee il-2ahwe 2areebe, il-mashi fee ashal min 3abdoon kteer.",
        "Weibdeh is the neighborhood where the coffee is close by, and walking there is way easier than Abdoun.",
        "Nour"
      ),
      L(
        "الشِّي الِّي حَبِّيتُه فِي عَبْدُون إِنُّو الْبْيُوت أَكْبَر مِن اللُّوَيْبْدِة، بَسّ السِّعْر أَكْتَر مِن اللَّازِم!",
        "ish-shi illi 7abbeeto fi 3abdoon inno il-byoot akbar min il-Lwaybde, bas is-si3r aktar min il-laazim!",
        "The thing I liked about Abdoun is that the houses are bigger than Weibdeh, though the price is more than necessary!",
        "Nour"
      ),
      L(
        "مَعَك حَقّ لَمَّا قُلْت عَبْدُون أَحْسَن مِن هِيك، بَسّ بِالْعَكْس الصُّبْح الزَّحْمِة أَسْوَأ مِن قَبْل!",
        "ma3ak 7a22 lamma 2ult 3abdoon a7san min heek, bas bil-3aks iS-Sub7 iz-za7me aswa2 min 2abl!",
        "You're right when you said Abdoun is better that way, yet on the contrary in the morning traffic is worse than before!",
        "Nour"
      ),
      L(
        "بَعْتَقِد الْقَهْوَة فِي اللُّوَيْبْدِة غَيْر شَكْل، السِّعْر هُون أَقَلّ مِن عَبْدُون كْتِير.",
        "ba3ta2id il-2ahwe fil-Lwaybde ghayr shakl, is-si3r hoon a2all min 3abdoon kteer.",
        "I think the coffee in Weibdeh is on another level, and the price here is much lower than Abdoun.",
        "Nour"
      ),
      L(
        "النَّاس الِّي سَاكْنِين هُون لَطِيفِين، الْجَوّ مِتِل الْحَيّ الِّي كُنْت بَدَوِّر عَلَيْه، نَفْس الشِّي بِالزَّبْط!",
        "in-naas illi saakneen hoon laTeefeen, il-jaww mitil il-7ayy illi kunt badawwir 3alayh, nafs ish-shi biz-zabT!",
        "The people who live here are kind, and the vibe is just like the neighborhood I was looking for — the exact same thing!",
        "Nour"
      ),
      L(
        "بَتَّفِق مَعَك إِنُّو مَطَاعِم عَبْدُون حِلْوِة، بَسّ هَاد الِّي حَبِّيتُه هُون، كِلّ شِي أَرْخَص، أَهْدَى.",
        "battafi2 ma3ak inno maTaa3im 3abdoon 7ilwe, bas haad illi 7abbeeto hoon, kill shi arkhaS, ahda.",
        "I agree with you that Abdoun's restaurants are nice, yet that's what I liked here — everything is cheaper and quieter.",
        "Nour"
      ),
      L(
        "بْرَأْيِي أَهَمّ شِي تِرْتَاح فِي الْبَيْت. لَأَنُّه الْفِكْرَة مِتِل هِيك، أَنَا بَاخُد اللُّوَيْبْدِة مِيِّة بِالْمِيِّة!",
        "bra2yi ahamm shi tirtaa7 fil-bayt. la2anno il-fikra mitil heek, ana baakhud il-Lwaybde miyye bil-miyye!",
        "In my opinion the most important thing is to feel comfortable at home. Because of that, I'm picking Weibdeh one hundred percent!",
        "Nour"
      ),
    ],
    questions: [
      Q(
        "shami-rp18-q1",
        "Which neighborhood does Nour say is easier for walking and has cheaper coffee?",
        [
          "Abdoun (عَبْدُون)",
          "Weibdeh (اللُّوَيْبْدِة)",
          "Both cost the exact same price",
          "Neither has any cafés nearby",
        ],
        1,
        "Lines 2 and 5: الْقَهْوَة قَرِيبِة، الْمَشِي فِيه أَسْهَل مِن عَبْدُون ('coffee is close, walking is easier') and السِّعْر هُون أَقَلّ مِن عَبْدُون ('the price here is lower')."
      ),
      Q(
        "shami-rp18-q2",
        "How does Nour react to the claim that Abdoun is better?",
        [
          "She refuses to discuss either neighborhood",
          "She acknowledges the point with مَعَك حَقّ, then counters with بِالْعَكْس that morning traffic is worse",
          "She says nobody drives cars in Amman",
          "She claims morning traffic disappeared last year",
        ],
        1,
        "Line 4: مَعَك حَقّ لَمَّا قُلْت عَبْدُون أَحْسَن مِن هِيك، بَسّ بِالْعَكْس الصُّبْح الزَّحْمِة أَسْوَأ مِن قَبْل."
      ),
      Q(
        "shami-rp18-q3",
        "What is the most important thing (أَهَمّ شِي) in Nour's final decision?",
        [
          "Having the biggest house in western Amman",
          "Living near the airport",
          "Feeling comfortable at home (تِرْتَاح فِي الْبَيْت)",
          "Eating at expensive restaurants every night",
        ],
        2,
        "Line 8: بْرَأْيِي أَهَمّ شِي تِرْتَاح فِي الْبَيْت — and she picks Weibdeh one hundred percent."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp19 — Unit 20 (A2.2): WhatsApp — Beirut/Amman work/tech code-switching
  // -------------------------------------------------------------------------
  {
    id: "shami-rp19",
    dialectId: "shami",
    unitId: "shami-u20",
    slug: "beirut-amman-work-tech-chat-shami",
    title: "Beirut–Amman Chat: Laptop, Bill & Wi-Fi",
    format: "whatsapp",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Real urban Levantine offices blend English tech loans (لَابْتُوب, إِيمِيل, وَاي فَاي, بَاسْوُورْد, لِينْك) and Beirut-French nouns (أُورْدِي = computer, بْرُوبْلِيم = problem, فَاكْتُورَة = invoice, شَارْج = charge, أَسَنْسُور = elevator, بَلْكُون = balcony, فِيكْس = confirmed) straight into Arabic الـ and possessive endings! Watch the register switch: peers say يَا شَبَاب / خَيِّي / عَلَى رَاسِي, then immediately shift to أُسْتَاذ, حَضْرْتَك, إِذَا بِتْرِيد, and مِنْ بَعْد إِذْنَك with the senior manager. Key words: الشَّاحِن = the charger · شَاحِن = charger · الْأُورْدِي = the computer · وَاللَّابْتُوب = and the laptop · الْوَاي = Wi-Fi · الْبَاسْوُورْد = the password · وَالْبَاسْوُورْد = and the password · اللِّينْك = the link · الْفَاكْتُورَة = the invoice · الْإِيمِيل = the email · الْأَسَنْسُور = the elevator · الْبَلْكُون = the balcony · الدَّرَج = the stairs · خَرْبَان = out of order · بَطِيء = slow · سَامِي = Sami · رَنَا = Rana · جَاد = Jad · بَعَتْتِلَّك = I sent you · لَحَضْرْتَك = to you (polite) · رَقْمِي = my number · جَاهِز = ready · نِقْعُد = we sit.",
    germanNote: null,
    sortOrder: 27,
    lines: [
      L(
        "يَا شَبَاب، صَار مَعِي بْرُوبْلِيم زْغِير! الْأُورْدِي وَاللَّابْتُوب مَا فِيهُن شَارْج، الشَّاحِن فِي الْبَيْت.",
        "ya shabaab, Saar ma3i broobleem zgheer! il-ordi wil-laabtoob ma feehun shaarj, ish-shaa7in fil-bayt.",
        "Hey guys, I hit a small problem! My computer and laptop have no charge, and the charger is at home.",
        "Jad"
      ),
      L(
        "وَلَا يْهِمَّك يَا خَيِّي! عَلَى رَاسِي، بَجِيب شَاحِن، بَسّ الْوَاي فَاي هُون بَطِيء كْتِير الْيَوْم.",
        "wala yhimmak ya khayyi! 3ala raasi, bajeeb shaa7in, bas il-waay faay hoon baTee2 kteer il-yoom.",
        "No worries bro! You got it — I'll bring a charger, though the Wi-Fi here is really slow today.",
        "Rana"
      ),
      L(
        "مُمْكِن خِدْمِة زْغِيرِة يَا رَنَا؟ إِذَا بِتْرِيدِي، شُو بَاسْوُورْد الْوَاي فَاي الْجْدِيد؟",
        "mumkin khidme zgheere ya Rana? idha btreedi, shu baaswoord il-waay faay il-jdeed?",
        "Could I ask a small favor, Rana? If you please, what's the new Wi-Fi password?",
        "Jad"
      ),
      L(
        "هَلَّق بَعَتْتِلَّك اللِّينْك وَالْبَاسْوُورْد! عَ فِكْرَة، الْأَسَنْسُور خَرْبَان، رَح نِطْلَع عَ الدَّرَج.",
        "halla2 ba3attillak il-leenk wil-baaswoord! 3a fikra, il-asansoor kharbaan, ra7 niTla3 3ad-daraj.",
        "I just sent you the link and password! By the way, the elevator is out of order, we'll take the stairs.",
        "Rana"
      ),
      L(
        "مِنْ بَعْد إِذْنَك أُسْتَاذ سَامِي، بِتْسْمَحْلِي أَبْعَت لَحَضْرْتَك الْفَاكْتُورَة بِالْإِيمِيل؟",
        "min ba3d iznak ustaaz Sami, btisma7li ab3at la7aDrtak il-faaktoora bil-eemayl?",
        "Excuse me Mr. Sami, may I send you (polite) the invoice by email?",
        "Jad"
      ),
      L(
        "تْفَضَّل جَاد، بِأَمْرَك! إِذَا بِتْرِيد، حُطّ رَقْمِي مَع الْفَاكْتُورَة قَبْل مَا تِبْعَت الْإِيمِيل.",
        "tfaDDal Jad, b2amrak! idha btreed, 7uTT ra2mi ma3 il-faaktoora 2abl ma tib3at il-eemayl.",
        "Go ahead Jad, at your service! If you please, include my number with the invoice before sending the email.",
        "Ustaz Sami"
      ),
      L(
        "حَاضِر أُسْتَاذ! بُكْرَا مَوْعِدْنَا فِي عَمَّان السَّاعَة عَشَرَة فِيكْس؟",
        "7aaDir ustaaz! bukra maw3idna fi 3ammaan is-saa3a 3ashara feeks?",
        "Right away, sir! Is our meeting tomorrow in Amman at ten locked in?",
        "Jad"
      ),
      L(
        "فِيكْس مِيِّة بِالْمِيِّة! رَح نِقْعُد عَ الْبَلْكُون فِي الْكَافِيه، لَأَنُّه الْجَوّ حِلُو الصُّبْح.",
        "feeks miyye bil-miyye! ra7 ni23ud 3al-balkoon fil-kafeeh, la2anno il-jaww 7ilu iS-Sub7.",
        "One hundred percent locked in! We'll sit on the café balcony, because the weather is nice in the morning.",
        "Rana"
      ),
      L(
        "يَسْلَمُو إِيدَيْكِ يَا رَنَا، يَعْطِيك الْعَافْيِة عَمُّو سَامِي! بُكْرَا كِلّ شِي جَاهِز.",
        "yislamu eedayki ya Rana, ya3Teek il-3aafye 3ammu Sami! bukra kill shi jaahiz.",
        "Thanks a lot Rana, and thank you for your work Uncle Sami! Tomorrow everything will be ready.",
        "Jad"
      ),
    ],
    questions: [
      Q(
        "shami-rp19-q1",
        "What is Jad's small problem (بْرُوبْلِيم) at the start of the chat?",
        [
          "His email password expired last month",
          "He lost the café invoice in the street",
          "His computer and laptop have no charge, and the charger is at home",
          "He forgot how to get to Beirut",
        ],
        2,
        "Line 1: الْأُورْدِي، اللَّابْتُوب مَا فِيهُن شَارْج، الشَّاحِن فِي الْبَيْت ('the computer and laptop have no charge, and the charger is at home')."
      ),
      Q(
        "shami-rp19-q2",
        "How does Jad shift his register when speaking to Ustaz Sami in line 5?",
        [
          "He uses peer slang like يَا شَبَاب and خَيِّي",
          "He switches to polite frames: مِنْ بَعْد إِذْنَك, أُسْتَاذ, بِتْسْمَحْلِي, and حَضْرْتَك",
          "He switches entirely into French",
          "He drops all greetings and gives a blunt command",
        ],
        1,
        "Line 5 layers four respectful Levantine office markers: مِنْ بَعْد إِذْنَك أُسْتَاذ سَامِي، بِتْسْمَحْلِي أَبْعَت لَـ حَضْرْتَك."
      ),
      Q(
        "shami-rp19-q3",
        "Where will they sit for tomorrow's 10 AM locked-in (فِيكْس) meeting?",
        [
          "On the café balcony because the weather is nice in the morning",
          "Inside the elevator on the third floor",
          "At Jad's apartment kitchen",
          "At the bank desk downtown",
        ],
        0,
        "Line 8: رَح نِقْعُد عَ الْبَلْكُون فِي الْكَافِيه، لَأَنُّه الْجَوّ حِلُو الصُّبْح."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp20 — Unit 21 (A2.2): Dialogue — Landlord leak, power cut & pharmacy
  // -------------------------------------------------------------------------
  {
    id: "shami-rp20",
    dialectId: "shami",
    unitId: "shami-u21",
    slug: "landlord-leak-power-cut-pharmacy-shami",
    title: "Apartment Crisis & Pharmacy Errand",
    format: "dialogue",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Two-word Levantine status frames save huge headaches during errands and repairs: because كَهْرَبَا (electricity) and مَيّ (water) are feminine, the adjective ends in -a (الْكَهْرَبَا مَقْطُوعَة = power is out). For masculine items, keep خَرْبَان masculine; for feminine ones (حَنَفِيِّة = faucet), add -e (خَرْبَانِة). Paperwork chains idāfa pairs cleanly: خَتْم الْبَلَدِيِّة (municipality stamp) and تَوْقِيع صَاحِب الْبَيْت (landlord's signature). Key words: أَبُو كَرِيم = Abu Karim · الشَّقَّة = the apartment · الْكَهْرَبَا = electricity · الْمَطْبَخ = kitchen · وَالسَّخَّان = and the water heater · تَحْت = under · جَارْنَا = our neighbor · الْإِيجَار = rent · وَالتَّأْمِين = and the deposit · الْبَلَدِيِّة = municipality · وَتَوْقِيع = and signature · الْعَقْد = the lease/contract · الْهَوِيِّة = ID card · وَالطَّلَب = and the application · الْبَنْك = the bank · بَوَقِّعْلَك = I'll sign for you · وَدَوْخَة = and dizziness · خَفِيفِة = mild (f.) · وَوَجَع = and pain · الْغَدَا = lunch · حُطّ = put (imp.) · الْمَرْهَم = the ointment · وَمَسَكِّن = and a painkiller · مَرَّتَيْن = twice · يْسَلِّمَك = keeps you safe.",
    germanNote: null,
    sortOrder: 28,
    lines: [
      L(
        "يَعْطِيك الْعَافْيِة عَمُّو أَبُو كَرِيم! فِي الشَّقَّة عِنْدِي الْكَهْرَبَا مَقْطُوعَة مِن الصُّبْح.",
        "ya3Teek il-3aafye 3ammu Abu Karim! fish-sha22a 3indi il-kahraba ma2Too3a min iS-Sub7.",
        "Thank you for your work Uncle Abu Karim! In my apartment the power has been out since morning.",
        "Hadi"
      ),
      L(
        "اللَّه يَسْتُر! بَسّ هِيك؟ طَيِّب، مَا فِيه أَيّ تَسْرِيب مَيّ فِي الشَّقَّة؟",
        "allaah yistur! bas heek? Tayyib, ma fee ayy tasreeb mayy fish-sha22a?",
        "Oh goodness! Just that? Okay, is there any water leak in the apartment?",
        "Abu Karim"
      ),
      L(
        "بِصَرَاحَة، فِيه تَسْرِيب تَحْت حَنَفِيِّة الْمَطْبَخ، وَالسَّخَّان خَرْبَان كَمَان!",
        "biSaraa7a, fee tasreeb ta7t 7anafiyyit il-maTbakh, wis-sakhkhaan kharbaan kamaan!",
        "Honestly, there's a leak under the kitchen faucet, and the water heater is broken too!",
        "Hadi"
      ),
      L(
        "مَا تِقْلَق، رَح يِيجِي فَنِّي السَّاعَة أَرْبَعَة. جَارْنَا مَعُه مِفْتَاح الْكَهْرَبَا إِذَا لَازِم.",
        "ma ti2la2, ra7 yeeji fanni is-saa3a arba3a. jaarna ma3o miftaa7 il-kahraba idha laazim.",
        "Don't worry, a technician is coming at four. Our neighbor has the power-box key if needed.",
        "Abu Karim"
      ),
      L(
        "تَمَام عَمُّو. عَ فِكْرَة، الْإِيجَار وَالتَّأْمِين جَاهْزِين، بَسّ الْبَلَدِيِّة بِدْهَا خَتْم وَتَوْقِيع عَ الْعَقْد.",
        "tamaam 3ammu. 3a fikra, il-eejaar wit-ta2meen jaahzeen, bas il-baladiyye bidha khatm w taw2ee3 3al-3a2d.",
        "Great, uncle. By the way, the rent and deposit are ready, just the municipality needs a stamp and a signature on the lease.",
        "Hadi"
      ),
      L(
        "عَلَى رَاسِي! جِيب الْهَوِيِّة وَالطَّلَب مِن الْبَنْك بُكْرَا، بَوَقِّعْلَك عَ الْعَقْد الصُّبْح.",
        "3ala raasi! jeeb il-hawiyye wiT-Talab min il-bank bukra, bawa22i3lak 3al-3a2d iS-Sub7.",
        "You got it! Bring your ID and the application from the bank tomorrow, and I'll sign the lease for you in the morning.",
        "Abu Karim"
      ),
      L(
        "مَرْحَبَا دُكْتُور! لَوْ سَمَحْت، عِنْدِي سَعْلِة وَدَوْخَة وَوَجَع رَاس. فِيه دَوَا بِدُون وَصْفِة؟",
        "mar7aba duktoor! law sama7t, 3indi sa3le w dookha w waja3 raas. fee dawa bidoon waSfe?",
        "Hello doctor! Excuse me, I have a cough, dizziness, and a headache. Is there medicine without a prescription?",
        "Hadi"
      ),
      L(
        "سَلَامْتَك! خُد دَوَا السَّعْلِة هَاد وَمَسَكِّن، حَبِّيِّة الصُّبْح وَحَبِّيِّة بَعْد الْغَدَا.",
        "salaamtak! khud dawa is-sa3le haad w musakkin, 7abbiyye iS-Sub7 w 7abbiyye ba3d il-ghada.",
        "Get well soon! Take this cough medicine and painkiller — one pill in the morning and one pill after lunch.",
        "Pharmacist"
      ),
      L(
        "شُكْراً كْتِير! إِيدِي فِيهَا وَجَع خَفِيف. بَقْدَر آخُد مَرْهَم كَمَان؟",
        "shukran kteer! eedi feeha waja3 khafeef. ba2dar aakhud marham kamaan?",
        "Thanks a lot! My hand has a mild ache. Can I get an ointment too?",
        "Hadi"
      ),
      L(
        "أَكِيد، حُطّ الْمَرْهَم مَرَّتَيْن فِي الْيَوْم. اللَّه يْسَلِّمَك، مَا تْخَاف، بِتْهُون!",
        "akeed, 7uTT il-marham marrtayn fil-yoom. allaah ysallimak, ma tkhaaf, bithoon!",
        "Sure, put the ointment on twice a day. May God keep you safe — don't worry, it'll pass!",
        "Pharmacist"
      ),
    ],
    questions: [
      Q(
        "shami-rp20-q1",
        "Which three apartment issues does Hadi report to Abu Karim?",
        [
          "Broken elevator, noisy neighbor, and lost ID card",
          "Power cut, leak under the kitchen faucet, and broken water heater",
          "Missing contract, wet balcony, and cold coffee",
          "Stolen key, jammed door, and slow Wi-Fi",
        ],
        1,
        "Lines 1 and 3 report الْكَهْرَبَا مَقْطُوعَة (power cut), تَسْرِيب تَحْت حَنَفِيِّة الْمَطْبَخ (leak under the kitchen faucet), and السَّخَّان خَرْبَان (broken water heater)."
      ),
      Q(
        "shami-rp20-q2",
        "What does Abu Karim ask Hadi to bring tomorrow before signing the lease?",
        [
          "Two months of extra deposit in cash",
          "A prescription from the pharmacy",
          "His ID card (الْهَوِيِّة) and the application from the bank (الطَّلَب مِن الْبَنْك)",
          "A spare kitchen faucet",
        ],
        2,
        "Line 6: جِيب الْهَوِيِّة، الطَّلَب مِن الْبَنْك بُكْرَا، بَوَقِّعْلَك عَ الْعَقْد الصُّبْح."
      ),
      Q(
        "shami-rp20-q3",
        "How does the pharmacist tell Hadi to take the pills and apply the ointment?",
        [
          "One pill in the morning and one after lunch; ointment twice a day",
          "Three pills only at midnight; ointment once a week",
          "Two pills before sleep; ointment only after a prescription",
          "One pill with coffee every hour; no ointment needed",
        ],
        0,
        "Lines 8 and 10: حَبِّيِّة الصُّبْح، حَبِّيِّة بَعْد الْغَدَا and حُطّ الْمَرْهَم مَرَّتَيْن فِي الْيَوْم."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp21 — Unit 22 (A2.2): Story — Hospitality & banter over tea/coffee
  // -------------------------------------------------------------------------
  {
    id: "shami-rp21",
    dialectId: "shami",
    unitId: "shami-u22",
    slug: "hospitality-banter-tea-coffee-shami",
    title: "Coffee, Hospitality & Laughter at Home",
    format: "story",
    cefrBand: "A2.2",
    difficulty: 5,
    culturalNote:
      "Levantine hosting moves in warm call-and-response pairs: نَوَّرْتْنَا ('you lit up our place') ↔ بِنُورَك ('by your light'), يَسْلَمُو إِيدَيْك ('bless your hands') ↔ صَحْتَيْن ('double health!'), and تِكْرَم عَيْنَك ('gladly / anytime'). Light teasing stays playful with مَا تِزْعَل ('don't be upset' — zero -sh!), عَمْ بِمْزَح مَعَك ('just joking'), and خَفِيف دَمّ ('hilarious / charming'). Key words: فَادِي = Fadi · زُرْت = I visited · صَاحْبِي = my friend · قَالَتْلِي = she told me · الْقَهْوَة = the coffee · مْنَوَّر = lit up · بِأَهْلُه = by its people · جَابَتِلْنَا = she brought us · وَشَايْ = and tea · بِالنَّعْنَع = with mint · وَحِلُو = and sweets · طَالْعِة = came out (f.) · طَيِّبِة = delicious (f.) · رَدَّت = she replied · كُلْ = eat (imp.) · بَلَّش = started · يِحْكِي = tells/speaks · الْمَطَر = the rain · نَزَل = fell · رَكَضْت = I ran · الزَّحْمِة = traffic · بْتِفِيق = you wake up · ضِحِك = he laughed · وَقَال = and he said · أَحْلَى = sweeter.",
    germanNote: null,
    sortOrder: 29,
    lines: [
      L(
        "يَوْم الْجُمْعَة الْمَاضِي زُرْت صَاحْبِي فَادِي فِي الْبَيْت، قَالَتْلِي خَالْتُو، «أَهْلاً وَسَهْلاً، وَاللَّه نَوَّرْتْنَا، الْبَيْت بَيْتَك!»",
        "yoom il-jum3a il-maaDi zurt Saa7bi Fadi fil-bayt, 2aalatli khaaltu, 'ahlan w sahlan, walla nawwartna, il-bayt baytak!'",
        "Last Friday I visited my friend Fadi at home, and his auntie told me, 'Welcome, you really lit up our place — make yourself at home!'"
      ),
      L(
        "قُلْتِلْهَا، «الْمَكَان مْنَوَّر بِأَهْلُه!» جَابَتِلْنَا ضِيَافِة غَيْر شَكْل، قَهْوَة وَشَايْ بِالنَّعْنَع وَحِلُو.",
        "2ultilha, 'il-makaan mnawwar b-ahlo!' jaabatilna Diyaafe ghayr shakl, 2ahwe w shaay bin-na3na3 w 7ilu.",
        "I told her, 'The place shines with its people!' She brought us an incredible spread: coffee, mint tea, and sweets."
      ),
      L(
        "قُلْت، «يَسْلَمُو إِيدَيْكِ خَالْتُو، الْقَهْوَة طَالْعِة طَيِّبِة كْتِير!» رَدَّت، «تِكْرَم عَيْنَك، دَخِيلَك كُلْ كَمَان!»",
        "2ult, 'yislamu eedayki khaaltu, il-2ahwe Taal3a Tayyibe kteer!' raddat, 'tikram 3aynak, dakheelak kul kamaan!'",
        "I said, 'Bless your hands, auntie, the coffee turned out delicious!' She replied, 'Gladly — come on, eat some more!'"
      ),
      L(
        "بَعْدِين فَادِي بَلَّش يِحْكِي قِصَّة، «تَخَيَّل، مَا بِتْصَدِّق شُو صَار مَعِي الصُّبْح فِي الشَّارِع!»",
        "ba3deen Fadi ballash yi7ki 2iSSa, 'takhayyal, ma bitSaddi2 shu Saar ma3i iS-Sub7 fish-shaari3!'",
        "Then Fadi started telling a story, 'Imagine, you won't believe what happened to me on the street this morning!'"
      ),
      L(
        "قَال، «الْمَطَر نَزَل، مِش طَبِيعِي كِيف رَكَضْت فِي الزَّحْمِة، وَاللَّه خَلِّيهَا عَلَى اللَّه، اللَّه يَسْتُر!»",
        "2aal, 'il-maTar nazal, mish Tabee3i keef rakaDt fiz-za7me, walla khalleeha 3ala llaah, allaah yistur!'",
        "He said, 'The rain came down, and it was unbelievable how I ran through traffic — honestly leave it to God, God help us!'"
      ),
      L(
        "فَرَطْت مِنِ الضِّحِك! قُلْتِلُّه، «لَا تْضَحِّكْنِي يَا فَادِي، بَلَا حَرَكَات، إِنْتَ مَا بْتِفِيق بَكِّير!»",
        "faraTt min iD-Di7ik! 2ultillo, 'la tDa77ikni ya Fadi, bala 7arakaat, inta ma btifee2 bakkeer!'",
        "I cracked up laughing! I told him, 'Don't make me laugh Fadi, cut it out — you never wake up early!'"
      ),
      L(
        "ضِحِك وَقَال، «حَقَّك عَلَيّ، عَمْ بِمْزَح مَعَك بَسّ! مَا تِزْعَل، مَا صَار شِي، بِتْهُون!»",
        "Di7ik w 2aal, '7a22ak 3alayy, 3am bimza7 ma3ak bas! ma tiz3al, ma Saar shi, bithoon!'",
        "He laughed and said, 'My bad, I'm just joking with you! Don't be upset — no harm done, it'll pass!'"
      ),
      L(
        "يَا سَلَام، فَادِي كْتِير خَفِيف دَمّ! شُو بِدَّك بِالْحَكِي، عَلَى فِكْرَة مَا فِي أَحْلَى مِن هِيك ضِيَافِة!",
        "ya salaam, Fadi kteer khafeef damm! shu biddak bil-7aki, 3ala fikra ma fi a7la min heek Diyaafe!",
        "Wow, Fadi is so hilarious! Long story short, honestly there's nothing sweeter than hospitality like this!"
      ),
    ],
    questions: [
      Q(
        "shami-rp21-q1",
        "How does Fadi's auntie welcome the narrator when he arrives?",
        [
          "She asks him to wait outside until the rain stops",
          "She welcomes him with نَوَّرْتْنَا and الْبَيْت بَيْتَك and serves coffee, mint tea, and sweets",
          "She asks him to help fix the kitchen faucet first",
          "She complains about the morning traffic",
        ],
        1,
        "Lines 1–2: أَهْلاً وَسَهْلاً، وَاللَّه نَوَّرْتْنَا، الْبَيْت بَيْتَك, followed by ضِيَافِة غَيْر شَكْل: قَهْوَة وَشَايْ بِالنَّعْنَع وَحِلُو."
      ),
      Q(
        "shami-rp21-q2",
        "Why does the narrator playfully tell Fadi لَا تْضَحِّكْنِي … بَلَا حَرَكَات?",
        [
          "Because Fadi broke a teacup on the floor",
          "Because Fadi refused to share his hummus",
          "Because Fadi claims he ran through morning traffic, even though he never wakes up early",
          "Because Fadi forgot the narrator's name",
        ],
        2,
        "Line 6: لَا تْضَحِّكْنِي يَا فَادِي، بَلَا حَرَكَات، إِنْتَ مَا بْتِفِيق بَكِّير! ('you never wake up early!')."
      ),
      Q(
        "shami-rp21-q3",
        "What does the compliment خَفِيف دَمّ (line 8) mean in Levantine Shami?",
        [
          "Hilarious, witty, and charming to hang out with",
          "Serious and quiet all evening",
          "Always late to dinner",
          "Tired from running in the rain",
        ],
        0,
        "خَفِيف دَمّ (lit. 'light-blooded') is a classic warm compliment meaning funny, charming, and easy to be around."
      ),
    ],
  },

  // -------------------------------------------------------------------------
  // rp22 — Unit 23 (A2+): WhatsApp Checkpoint — Unvoweled-ready thread
  // -------------------------------------------------------------------------
  {
    id: "shami-rp22",
    dialectId: "shami",
    unitId: "shami-u23",
    slug: "a2-checkpoint-whatsapp-voice-notes-shami",
    title: "A2 Checkpoint: Voice-Note Thread & Street Fluency",
    format: "whatsapp",
    cefrBand: "A2+",
    difficulty: 5,
    culturalNote:
      "You reached the A2 checkpoint! Every line keeps full harakat so you can toggle fading straight to plain unvoweled script — just like real Levantine WhatsApp (where locals type وين صرتو؟ ع الطريق، ابعتلي فويس وبكرا بنحكي with zero vowels and no silent final alif on plural verbs!). Tie together nuance connectors (بِالنِّسْبِة إِلِي, مِن نَاحْيِة تَانْيِة, غَيْر هِيك, رَغْم هِيك, حَتَّى لَوْ), soft disagreement (فَهْمَان عَلَيْك, مَعَك حَقّ بَسّ, مَا بْظُنّ, فِيهَا وِجْهَة نَظَر), idioms (خَلِّيهَا عَلَى اللَّه, عَلَى رَاسِي), and story closers (بِالْآخِر, طِلِع, الْخُلَاصَة, بِاخْتِصَار, مَرَّت عَلَى خَيْر). Key words: يُوسِف = Yousef · دِينَا = Dina · سَامِر = Samer · سَامْعِك = I hear you (f.) · الْخَطّ = the line · يِقْطَع = cuts out · أَكْتُب = I write · الزَّحْمِة = traffic · نِلْحَق = we catch/make it · الْمَوْعِد = the meetup · الْمَطْعَم = the restaurant · الْبَلَد = downtown/city · السِّعْر = the price · نَزَل = fell · جُوَّا = inside · نِسْتَعْجِل = we rush · الطَّاوْلِة = the table · جَاهْزِة = ready (f.) · بَسِيط = simple · مْرْتَاحِين = relaxed (pl.) · دَقَايِق = minutes · الْغَدَا = lunch.",
    germanNote: null,
    sortOrder: 30,
    lines: [
      L(
        "يَا شَبَاب، وِين صِرْتُو؟ يُوسِف، سَامِعْنِي مْنِيح وَلَّا الْخَطّ عَمْ يِقْطَع؟",
        "ya shabaab, ween Sirtu? Yousef, saami3ni mnee7 walla l-khaTT 3am yi2Ta3?",
        "Hey guys, where are you at? Yousef, can you hear me well or is the line cutting out?",
        "Dina"
      ),
      L(
        "سَامْعِك تَمَام يَا دِينَا! أَنَا عَ الطَّرِيق. سَامِر، اِبْعَتْلِي فُويْس لَأَنُّه مَا بَقْدَر أَكْتُب هَلَّق!",
        "saam3ik tamaam ya Dina! ana 3aT-Taree2. Samer, ib3atli foys la2anno ma ba2dar aktub halla2!",
        "I hear you (f.) clearly, Dina! I'm on the way. Samer, send me a voice note because I can't type right now!",
        "Yousef"
      ),
      L(
        "وَلَا يْهِمَّك! أَوَّل مَا تُوصَل طَمِّنِّي. رَغْم هِيك الزَّحْمِة الْيَوْم، رَح نِلْحَق الْمَوْعِد!",
        "wala yhimmak! awwal ma tooSal Tamminni. raghm heek iz-za7me il-yoom, ra7 nil7a2 il-maw3id!",
        "No worries! Check in as soon as you arrive. Despite today's traffic, we'll still make the meetup!",
        "Samer"
      ),
      L(
        "بِالنِّسْبِة إِلِي، الْمَطْعَم قَرِيب مِن الْبَلَد أَحْسَن، بَسّ مِن نَاحْيِة تَانْيِة السِّعْر هْنِيك غَالِي.",
        "bin-nisbe ili, il-maT3am 2areeb min il-balad a7san, bas min naa7ye taanye is-si3r hneek ghaali.",
        "From my side, the restaurant downtown is better, yet on the other hand prices there are expensive.",
        "Dina"
      ),
      L(
        "فَهْمَان عَلَيْكِ! غَيْر هِيك، حَتَّى لَوْ نَزَل مَطَر، بِنِقْعُد جُوَّا بِدُون مَا نِسْتَعْجِل!",
        "fahmaan 3alayki! ghayr heek, 7atta law nazal maTar, bni23ud juwwa bidoon ma nista3jil!",
        "I hear you (f.)! Besides that, even if it rains, we can sit inside without rushing!",
        "Yousef"
      ),
      L(
        "مَعَك حَقّ بَسّ مَا بْظُنّ الطَّاوْلِة جَاهْزِة هَلَّق. مِش ضَرُورِي نُوصَل كِلْنَا مَع بَعْض.",
        "ma3ak 7a22 bas ma bZunn iT-Taawle jaahze halla2. mish Daroori nooSal killna ma3 ba3D.",
        "You're right, yet I don't think the table is ready yet. We don't necessarily all need to arrive together.",
        "Samer"
      ),
      L(
        "فِيهَا وِجْهَة نَظَر! مِش هِيك الْقِصَّة، بَسّ خَلِّيهَا عَلَى اللَّه، عَمْ بِمْزَح مَعَك بَسّ!",
        "feeha wijhit naZar! mish heek il-2iSSa, bas khalleeha 3ala llaah, 3am bimza7 ma3ak bas!",
        "That's a fair point! That's not quite the issue — leave it up to God, I'm just joking with you!",
        "Dina"
      ),
      L(
        "بِاخْتِصَار، طِلِع كِلّ شِي بَسِيط. بِالْآخِر مَرَّت عَلَى خَيْر، هَلَّق بْنِقْعُد مْرْتَاحِين!",
        "bikhtiSaar, Tili3 kill shi baseeT. bil-aakhir marrat 3ala khayr, halla2 bni23ud mirtaa7een!",
        "In short, it all turned out simple. In the end it worked out fine, and now we get to sit back relaxed!",
        "Yousef"
      ),
      L(
        "الْخُلَاصَة، يُوسِف وَصَل، أَنَا عَ الطَّرِيق بِعَشْر دَقَايِق، الْمَرَّة الْجَاي عَلَى رَاسِي الْغَدَا!",
        "il-khulaaSa, Yousef waSal, ana 3aT-Taree2 b3ashr da2aayi2, il-marra l-jaay 3ala raasi il-ghada!",
        "The bottom line: Yousef arrived, I'm ten minutes out, and next time lunch is on me!",
        "Samer"
      ),
      L(
        "تِكْرَم عَيْنَك يَا سَامِر! طَمِّنِّي أَوَّل مَا تُوصَل، بُكْرَا بْنِحْكِي يَا شَبَاب!",
        "tikram 3aynak ya Samer! Tamminni awwal ma tooSal, bukra bni7ki ya shabaab!",
        "Gladly, Samer! Check in as soon as you arrive, and we'll talk tomorrow guys!",
        "Dina"
      ),
    ],
    questions: [
      Q(
        "shami-rp22-q1",
        "Why does Yousef ask Samer to send him a voice note (اِبْعَتْلِي فُويْس) in line 2?",
        [
          "His laptop charger is broken at home",
          "He can't type right now because he's on the way (عَ الطَّرِيق)",
          "He wants to cancel tomorrow's meeting",
          "His Wi-Fi password stopped working",
        ],
        1,
        "Line 2: أَنَا عَ الطَّرِيق. سَامِر، اِبْعَتْلِي فُويْس لَأَنُّه مَا بَقْدَر أَكْتُب هَلَّق ('I'm on the way. Samer, send me a voice note because I can't type right now')."
      ),
      Q(
        "shami-rp22-q2",
        "How does Samer gently disagree about the table timing in line 6?",
        [
          "He acknowledges first with مَعَك حَقّ بَسّ, softens with مَا بْظُنّ, and adds مِش ضَرُورِي",
          "He leaves the group chat immediately",
          "He says nobody is allowed to come downtown",
          "He demands everyone arrive an hour earlier",
        ],
        0,
        "Line 6 stacks three classic A2+ softeners: مَعَك حَقّ بَسّ مَا بْظُنّ الطَّاوْلِة جَاهْزِة هَلَّق. مِش ضَرُورِي نُوصَل كِلْنَا مَع بَعْض."
      ),
      Q(
        "shami-rp22-q3",
        "How does the group wrap up the thread in lines 8–10?",
        [
          "They postpone the meetup until next month",
          "They argue about who pays for parking",
          "They close with story-ending cues (بِاخْتِصَار / بِالْآخِر / الْخُلَاصَة), Samer offers lunch next time (الْمَرَّة الْجَاي عَلَى رَاسِي), and Dina signs off with بُكْرَا بْنِحْكِي",
          "They decide to stay home because of the rain",
        ],
        2,
        "Lines 8–10 tie together A2+ closers (بِاخْتِصَار, طِلِع, بِالْآخِر, مَرَّت عَلَى خَيْر, الْخُلَاصَة) plus warm WhatsApp sign-offs (أَوَّل مَا تُوصَل / بُكْرَا بْنِحْكِي)."
      ),
    ],
  },
];
