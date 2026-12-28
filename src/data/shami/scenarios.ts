import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { SHAMI_A2_SCENARIOS } from "./a2-verbs-scenarios";

type ScenarioInsert = typeof scenarios.$inferInsert;

const choice = (
  id: string,
  ar: string,
  tr: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice => ({
  id,
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
  en,
  isBest,
  feedback,
  ...(nextTurnId ? { nextTurnId } : {}),
});

const npc = (
  id: string,
  speakerName: string,
  ar: string,
  tr: string,
  en: string,
  hint?: string
): ScenarioTurn => ({
  id,
  speaker: "npc",
  speakerName,
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
  en,
  ...(hint ? { hint } : {}),
});

const userTurn = (
  id: string,
  ar: string,
  tr: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn => ({
  id,
  speaker: "user",
  speakerName: "You",
  ar,
  plain: stripArabicDiacritics(ar),
  tr,
  en,
  choices,
  ...(hint ? { hint } : {}),
});

export const SHAMI_SCENARIOS: ScenarioInsert[] = [
  {
    id: "shami-sc01",
    dialectId: "shami",
    unitId: "shami-u01",
    slug: "first-meeting-coworking",
    title: "First Meeting at a Coworking Space",
    setting: "A sunlit coworking lounge in Amman",
    difficulty: 1,
    objective: "Greet a new colleague, share your name, and slow the pace politely when she speaks fast.",
    roleplayPrompt:
      "You just sat down next to Layla at a coworking lounge. Keep everything warm, natural urban Shami — zero Fusha.",
    vocabFocus: ["مَرْحَبَا", "كِيفِك", "تْشَرَّفْنَا", "شْوَيّ شْوَيّ", "اسْمِي"],
    sortOrder: 1,
    turns: [
      npc(
        "t1",
        "Layla",
        "مَرْحَبَا! صَبَاح الْخِير!",
        "mar7aba! Sabaa7 il-kheer!",
        "Hi! Good morning!",
        "Match the morning greeting echo!"
      ),
      userTurn(
        "t2",
        "صَبَاح النُّور! كِيفِك؟",
        "Sabaa7 in-noor! keefik?",
        "Good morning! How are you (f)?",
        [
          choice(
            "t2a",
            "صَبَاح النُّور! كِيفِك؟",
            "Sabaa7 in-noor! keefik?",
            "Good morning! How are you (f)?",
            true,
            "Spot on — you echoed صَبَاح النُّور and used feminine كِيفِك for Layla.",
            "t3"
          ),
          choice(
            "t2b",
            "صَبَاح الْخِير! كِيفَك الْيُوم؟",
            "Sabaa7 il-kheer! keefak il-yoom?",
            "Good morning! How are you today (m)?",
            false,
            "Two slips: echo صَبَاح الْخِير with صَبَاح النُّور, and use feminine كِيفِك with Layla.",
            "t2_rec"
          ),
          choice(
            "t2c",
            "تَمَام، الْحَمْدُ لِلَّه، شُكْراً كْتِير.",
            "tamaam, il-7amdu lillaah, shukran kteer.",
            "Fine, thank God, thanks a lot.",
            false,
            "That answers 'how are you?' before she asked — greet her back with صَبَاح النُّور!",
            "t2_rec"
          ),
        ]
      ),
      npc(
        "t2_rec",
        "Layla",
        "هَاهَا، قَصْدِي «صَبَاح النُّور، كِيفِك»! مَا فِيه مُشْكِلِة.",
        "haaha, 2aSdi 'Sabaa7 in-noor, keefik'! ma fee mushkile.",
        "Haha, I meant 'Sabaa7 in-noor, keefik'! No problem."
      ),
      npc(
        "t3",
        "Layla",
        "تَمَام، الْحَمْدُ لِلَّه! أَنَا لَيْلَى، شُو اسْمَك؟",
        "tamaam, il-7amdu lillaah! ana Layla, shu ismak?",
        "Good, thank God! I'm Layla, what's your name?"
      ),
      userTurn(
        "t4",
        "اسْمِي كُولِين، تْشَرَّفْنَا!",
        "ismi Colin, tsharrafna!",
        "My name is Colin, nice to meet you!",
        [
          choice(
            "t4a",
            "اسْمِي كُولِين، تْشَرَّفْنَا!",
            "ismi Colin, tsharrafna!",
            "My name is Colin, nice to meet you!",
            true,
            "Short, warm, and natural — اسْمِي + تْشَرَّفْنَا is core Unit 01 Shami."
          ),
          choice(
            "t4b",
            "اسْمِي كُولِين، كَيْفَ حَالُكِ الْيَوْم؟",
            "ismi Colin, kayfa 7aaluki il-yawm?",
            "My name is Colin, how are you today? (Fusha)",
            false,
            "Fusha leak! كَيْفَ حَالُكِ sounds textbook-stiff in a coworking space; always say كِيفِك؟."
          ),
          choice(
            "t4c",
            "أَنَا كُولِين، كِيفَك الْيُوم يَا لَيْلَى؟",
            "ana Colin, keefak il-yoom ya Layla?",
            "I'm Colin, how are you today (m), Layla?",
            false,
            "Close! كِيفَك is masculine — switch the vowel to feminine كِيفِك (-ik) when speaking to Layla."
          ),
        ]
      ),
      npc(
        "t5",
        "Layla",
        "تْشَرَّفْنَا كُولِين! شُو أَخْبَارَك؟ بْتِحْكِي عَرَبِي مْنِيح؟",
        "tsharrafna Colin! shu akhbaarak? bti7ki 3arabi mnee7?",
        "Nice to meet you Colin! How's it going? Do you speak Arabic well?",
        "Too fast? Use a Shami repair phrase!"
      ),
      userTurn(
        "t6",
        "شْوَيّ شْوَيّ! مُمْكِن تْعِيدِي؟",
        "shwayy shwayy! mumkin t3eedi?",
        "Slowly please! Can you repeat (f)?",
        [
          choice(
            "t6a",
            "شْوَيّ شْوَيّ! مُمْكِن تْعِيدِي؟",
            "shwayy shwayy! mumkin t3eedi?",
            "Slowly please! Can you repeat (f)?",
            true,
            "Textbook Unit 01 repair: شْوَيّ شْوَيّ + feminine تْعِيدِي."
          ),
          choice(
            "t6b",
            "لَا أَفْهَمُ مَاذَا تَقُولِينَ الْآن.",
            "laa afhamu maadhaa taqooleena al-aan.",
            "I do not understand what you are saying now. (Fusha)",
            false,
            "Too formal! Replace لَا أَفْهَمُ مَاذَا with مَا فْهِمْت / شْوَيّ شْوَيّ."
          ),
          choice(
            "t6c",
            "يَعْطِيك الْعَافْيِة، مَعَ السَّلَامِة!",
            "ya3Teek il-3aafye, ma3 is-salaame!",
            "Good work, goodbye!",
            false,
            "That suddenly ends the conversation right when Layla was being friendly!"
          ),
        ]
      ),
      npc(
        "t7",
        "Layla",
        "أَكِيد، مَا فِيه مُشْكِلِة! شْوَيّ شْوَيّ.",
        "akeed, ma fee mushkile! shwayy shwayy.",
        "Of course, no problem! Slowly."
      ),
    ],
  },
  {
    id: "shami-sc02",
    dialectId: "shami",
    unitId: "shami-u02",
    slug: "cafe-order-beirut",
    title: "Quick Morning Coffee in Beirut",
    setting: "A corner espresso & ahwe bar in Hamra",
    difficulty: 1,
    objective: "Order coffee with your exact sugar preference using بِدِّي, ask what is available with فِيه, and stay polite.",
    roleplayPrompt: "Order your drink like a regular in Beirut using بِدِّي, بْلَا, and مَا فِيه مُشْكِلِة.",
    vocabFocus: ["بِدِّي", "قَهْوَة", "وَسَط", "بْلَا", "فِيه", "لَوْ سَمَحْت"],
    sortOrder: 2,
    turns: [
      npc(
        "t1",
        "Barista",
        "يَعْطِيك الْعَافْيِة! شُو بِدَّك؟",
        "ya3Teek il-3aafye! shu biddak?",
        "Hello! What would you like?"
      ),
      userTurn(
        "t2",
        "اللَّه يْعَافِيك! بِدِّي قَهْوَة لَوْ سَمَحْت.",
        "alla y3aafeek! biddi 2ahwe law sama7t.",
        "And to you! I'd like a coffee, please.",
        [
          choice(
            "t2a",
            "اللَّه يْعَافِيك! بِدِّي قَهْوَة لَوْ سَمَحْت.",
            "alla y3aafeek! biddi 2ahwe law sama7t.",
            "And to you! I'd like a coffee, please.",
            true,
            "Flawless — you echoed يَعْطِيك الْعَافْيِة with اللَّه يْعَافِيك and used pure Shami بِدِّي.",
            "t3"
          ),
          choice(
            "t2b",
            "شُكْراً كْتِير، أُرِيدُ قَهْوَةً مِنْ فَضْلِكَ الْآن.",
            "shukran kteer, ureedo qahwatan min faDlika al-aan.",
            "Thanks a lot, I want a coffee please now. (Fusha)",
            false,
            "Pure Fusha! In a Hamra café always use بِدِّي and لَوْ سَمَحْت.",
            "t2_rec"
          ),
          choice(
            "t2c",
            "مَا بِدِّي قَهْوَة الْيُوم، شُكْراً.",
            "ma biddi 2ahwe il-yoom, shukran.",
            "I don't want coffee today, thanks.",
            false,
            "Watch the negation — adding مَا flips your order into a refusal!",
            "t2_rec"
          ),
        ]
      ),
      npc(
        "t2_rec",
        "Barista",
        "مَا فِيه مُشْكِلِة، يَعْنِي «بِدِّي قَهْوَة»؟ تَمَام!",
        "ma fee mushkile, ya3ni 'biddi 2ahwe'? tamaam!",
        "No problem, so you mean 'biddi 2ahwe'? Got it!"
      ),
      npc(
        "t3",
        "Barista",
        "تَمَام! بِدَّك إِشِي تَانِي مَع الْقَهْوَة؟",
        "tamaam! biddak ishi taani ma3 il-2ahwe?",
        "Great! Want anything else with the coffee?"
      ),
      userTurn(
        "t4",
        "فِيه مَيّ؟ بَسّ بْلَا سُكَّر.",
        "fee mayy? bas bla sukkar.",
        "Is there water? Just without sugar.",
        [
          choice(
            "t4a",
            "فِيه مَيّ؟ بَسّ بْلَا سُكَّر.",
            "fee mayy? bas bla sukkar.",
            "Is there water? Just without sugar.",
            true,
            "Natural, punchy café phrasing using core Unit 02 فِيه and بَسّ!"
          ),
          choice(
            "t4b",
            "سْمَحْلِي، كَايِن مَا بَارِد عَنْدَك هْنَا؟",
            "sma7li, kaayin ma baarid 3andak hna?",
            "Excuse me, is there cold water here? (Algerian)",
            false,
            "Dialect leak! كَايِن is Algerian Darja — Shami uses فِيه (fee)."
          ),
          choice(
            "t4c",
            "مِش عِنْدِي مَيّ هَلَّق، شُكْراً.",
            "mish 3andi mayy halla2, shukran.",
            "I don't have water right now, thanks.",
            false,
            "Wrong pseudo-verb and wrong negation (use مَا عِنْدِي, and here you want to ask فِيه)."
          ),
        ]
      ),
      npc(
        "t5",
        "Barista",
        "إِي فِيه! مَا فِيه سُكَّر. تَمَام؟",
        "ee fee! ma fee sukkar. tamaam?",
        "Yes there is! No sugar. All good?"
      ),
      userTurn(
        "t6",
        "أَكِيد، مَا فِيه مُشْكِلِة! شُكْراً كْتِير!",
        "akeed, ma fee mushkile! shukran kteer!",
        "Sure, no problem! Thank you very much!",
        [
          choice(
            "t6a",
            "أَكِيد، مَا فِيه مُشْكِلِة! شُكْراً كْتِير!",
            "akeed, ma fee mushkile! shukran kteer!",
            "Sure, no problem! Thank you very much!",
            true,
            "Warm, idiomatic Shami — مَا فِيه مُشْكِلِة is a daily staple."
          ),
          choice(
            "t6b",
            "لَا، مَا بِدِّي شَاي وَلَا مَيّ الْيُوم.",
            "la2, ma biddi shaay wala mayy il-yoom.",
            "No, I don't want tea or water today.",
            false,
            "Contradicts what you just asked for — confirm simply with أَكِيد or تَمَام!"
          ),
          choice(
            "t6c",
            "لَيْسَ هُنَاكَ مُشْكِلَة، شُكْراً.",
            "laysa hunaaka mushkila, shukran.",
            "There is no problem, thank you. (Fusha)",
            false,
            "Replace Fusha لَيْسَ هُنَاكَ with crisp spoken مَا فِيه مُشْكِلِة."
          ),
        ]
      ),
      npc(
        "t7",
        "Barista",
        "تْفَضَّل! مَعَ السَّلَامِة!",
        "tfaDDal! ma3 is-salaame!",
        "Here you go! Goodbye!"
      ),
    ],
  },
  {
    id: "shami-sc03",
    dialectId: "shami",
    unitId: "shami-u04",
    slug: "taxi-damascus-directions",
    title: "Guiding a Taxi Driver",
    setting: "A yellow cab weaving toward downtown",
    difficulty: 1,
    objective: "Tell the driver your destination, ask the fare, and steer him with دُغْرِي, يَمِين, شْمَال, and وَقِّف هُون.",
    roleplayPrompt: "Keep it short and clear — taxi Shami uses punchy imperatives and pure street directions.",
    vocabFocus: ["أَدِّيش", "دُغْرِي", "يَمِين", "شْمَال", "وَقِّف هُون", "خَلِّي الْبَاقِي"],
    sortOrder: 3,
    turns: [
      npc(
        "t1",
        "Driver",
        "تْفَضَّل! وِين رَايِح الْيُوم؟",
        "tfaDDal! ween raayi7 il-yoom?",
        "Hop in! Where are you headed today?"
      ),
      userTurn(
        "t2",
        "مَرْحَبَا! عَ الشَّارِع الرَّئِيسِي جَنْب الْمَقْهَى. أَدِّيش الْأُجْرَة؟",
        "mar7aba! 3ash-shaari3 ir-ra2eesi janb il-ma2ha. 2addeesh il-2ujra?",
        "Hi! To the main street next to the café. How much is the fare?",
        [
          choice(
            "t2a",
            "مَرْحَبَا! عَ الشَّارِع الرَّئِيسِي جَنْب الْمَقْهَى. أَدِّيش الْأُجْرَة؟",
            "mar7aba! 3ash-shaari3 ir-ra2eesi janb il-ma2ha. 2addeesh il-2ujra?",
            "Hi! To the main street next to the café. How much is the fare?",
            true,
            "Textbook street Shami: short عَ instead of إِلَى, plus أَدِّيش for the fare."
          ),
          choice(
            "t2b",
            "السَّلَام عَلَيْكُم، أَذْهَبُ إِلَى الشَّارِعِ الرَّئِيسِي. كَمِ السِّعْرُ مِنْ فَضْلِك؟",
            "as-salaamu 3alaykum, adhhabu ila sh-shaari3 ir-ra2eesi. kam is-si3ru min faDlik?",
            "Peace be upon you, I am going to the main street. What is the price please? (Fusha)",
            false,
            "Sounds like a news broadcast — drivers expect عَ + place and أَدِّيش الْأُجْرَة؟."
          ),
          choice(
            "t2c",
            "شْحَال لَبْسَك الْيُوم؟ مَرْحَبَا خُويَا، كِيفَاش رَاك دُرْك؟",
            "sh7aal labsak il-yoom? mar7aba khouya, keefaash raak durk?",
            "How much is your outfit today? Hi bro, how are you now? (Algerian)",
            false,
            "Wrong dialect (شْحَال is Algerian) and wrong topic! Ask أَدِّيش الْأُجْرَة؟."
          ),
        ]
      ),
      npc(
        "t3",
        "Driver",
        "عَلَى الْعَدَّاد مَا بْيِطْلَع كْتِير. هَلَّق بَعْد الْإِشَارَة وِين بِدَّك؟",
        "3alal-3addaad ma byiTla3 kteer. halla2 ba3d il-ishaara ween biddak?",
        "On the meter it won't be much. Now after the traffic light, which way do you want?"
      ),
      userTurn(
        "t4",
        "رُوح دُغْرِي، وَبَعْد الْمَفْرَق لِفّ يَمِين.",
        "roo7 dughri, w ba3d il-mafra2 liff yameen.",
        "Go straight, and after the junction turn right.",
        [
          choice(
            "t4a",
            "رُوح دُغْرِي، وَبَعْد الْمَفْرَق لِفّ يَمِين.",
            "roo7 dughri, w ba3d il-mafra2 liff yameen.",
            "Go straight, and after the junction turn right.",
            true,
            "Crystal-clear directions using authentic Shami دُغْرِي and لِفّ يَمِين.",
            "t5"
          ),
          choice(
            "t4b",
            "رُوح قَرِيب مِن هُون، بَعْد الْأَكِل عَ الشْمَال.",
            "roo7 2areeb min hoon, ba3d il-akil 3ash-shmaal.",
            "Go close from here, after the food on the left.",
            false,
            "Wrong words — you need دُغْرِي (straight) and مَفْرَق (junction).",
            "t4_rec"
          ),
          choice(
            "t4c",
            "مَا بِدِّي رُوح، خَلِّينَا هُون قُدَّام الْإِشَارَة.",
            "ma biddi roo7, khalleena hoon 2uddaam il-ishaara.",
            "I don't want to go, let's stay here in front of the light.",
            false,
            "Too vague and contradictory right after saying you want directions past the light.",
            "t4_rec"
          ),
        ]
      ),
      npc(
        "t4_rec",
        "Driver",
        "قَصْدَك دُغْرِي وَبَعْد الْمَفْرَق يَمِين؟ مَظْبُوط!",
        "2aSdak dughri w ba3d il-mafra2 yameen? maZbooT!",
        "You mean straight and right after the junction? Got it!"
      ),
      npc(
        "t5",
        "Driver",
        "تَمَام. هَيّو الْبَيْت قُدَّامْنَا! أُنَزِّلَك هُون وَلَّا عَ الشْمَال؟",
        "tamaam. hayyo il-bayt 2uddaamna! unazzilak hoon walla 3ash-shmaal?",
        "Got it. There's the building right ahead! Drop you here or on the left?"
      ),
      userTurn(
        "t6",
        "وَقِّف هُون لَوْ سَمَحْت، نَزِّلْنِي هُون. تْفَضَّل، خَلِّي الْبَاقِي!",
        "wa22if hoon law sama7t, nazzilni hoon. tfaDDal, khalli l-baa2i!",
        "Stop here please, drop me off here. Here you go, keep the change!",
        [
          choice(
            "t6a",
            "وَقِّف هُون لَوْ سَمَحْت، نَزِّلْنِي هُون. تْفَضَّل، خَلِّي الْبَاقِي!",
            "wa22if hoon law sama7t, nazzilni hoon. tfaDDal, khalli l-baa2i!",
            "Stop here please, drop me off here. Here you go, keep the change!",
            true,
            "Native-level exit! وَقِّف هُون + نَزِّلْنِي هُون + خَلِّي الْبَاقِي covers every cab ride in the Levant."
          ),
          choice(
            "t6b",
            "قَفْ هُنَا مِنْ فَضْلِكَ وَشُكْراً جَزِيلاً عَلَى التَّوْصِيلِ الْجَمِيلِ.",
            "qif huna min faDlika wa shukran jazeelan 3ala t-tawSeel il-jameel.",
            "Halt here please and thank you very much for the lovely ride. (Fusha)",
            false,
            "Way too stiff — use وَقِّف هُون."
          ),
          choice(
            "t6c",
            "لَا تْوَقِّف هُون! خَلِّينَا دُغْرِي لَبَعْد الْبَيْت.",
            "la twa22if hoon! khalleena dughri laba3d il-bayt.",
            "Don't stop here! Keep going straight past the building.",
            false,
            "That sends him right past your stop!"
          ),
        ]
      ),
      npc(
        "t7",
        "Driver",
        "يَسْلَمُو إِيدِيك! مَعَ السَّلَامِة!",
        "yislamu eedeek! ma3 is-salaame!",
        "Bless your hands (thanks)! Goodbye!"
      ),
    ],
  },
  {
    id: "shami-sc04",
    dialectId: "shami",
    unitId: "shami-u05",
    slug: "dinner-at-friends-family",
    title: "Dinner at a Friend's Family Home",
    setting: "A lively dining table loaded with hummus, falafel & shawarma",
    difficulty: 2,
    objective: "Praise the food warmly, say you are full politely, and answer Levantine hospitality echoes.",
    roleplayPrompt: "Play the gracious guest: decline a third helping softly while showering real Levantine compliments.",
    vocabFocus: ["زَاكِي", "طَيِّب", "شَبْعَان", "صَحَّتِين", "عَلَى قَلْبَك", "لَا تْكَلِّف حَالَك"],
    sortOrder: 4,
    turns: [
      npc(
        "t1",
        "Um Karim",
        "أَهْلَا وَسَهْلَا! نَوَّرْت الْبَيْت. تْفَضَّل، الْأَكِل جَاهِز، كُل!",
        "ahla w sahla! nawwart il-bayt. tfaDDal, il-akil jaahiz, kol!",
        "Welcome! You've lit up the house. Come on, the food is ready, eat!"
      ),
      userTurn(
        "t2",
        "اللَّه يِنَوِّر عَلِيكِي يَا خَالْتِي! يَسْلَمُو إِيدِيكِي، لَا تْكَلِّفِي حَالِك.",
        "alla ynawwir 3aleeki ya khaalti! yislamu eedeeki, la tkallifi 7aalik.",
        "Thank you (auntie)! Bless your hands, please don't go to so much trouble.",
        [
          choice(
            "t2a",
            "اللَّه يِنَوِّر عَلِيكِي يَا خَالْتِي! يَسْلَمُو إِيدِيكِي، لَا تْكَلِّفِي حَالِك.",
            "alla ynawwir 3aleeki ya khaalti! yislamu eedeeki, la tkallifi 7aalik.",
            "Thank you (auntie)! Bless your hands, please don't go to so much trouble.",
            true,
            "Pure Levantine gold! Echoing نَوَّرْت with اللَّه يِنَوِّر عَلِيكِي will win over any host."
          ),
          choice(
            "t2b",
            "شُكْراً كْتِير يَا خَالْتِي، أَنَا جُوعَان بَسّ الْأَكِل قَدِيم شْوَيّ الْيُوم.",
            "shukran kteer ya khaalti, ana joo3aan bas il-akil 2adeem shwayy il-yoom.",
            "Thanks a lot auntie, I'm hungry but the food is a bit old today.",
            false,
            "Calling a host's dinner قَدِيم (old) is a social disaster!"
          ),
          choice(
            "t2c",
            "مَرْحَبَا خَالْتِي، هَاتِي الْحِسَاب لَوْ سَمَحْتِي بَسّ أَخَلِّص الْأَكِل.",
            "mar7aba khaalti, haati il-7saab law sama7ti bas akhalliS il-akil.",
            "Hi auntie, bring the bill please once I finish eating.",
            false,
            "You're in a friend's family home, not a restaurant!"
          ),
        ]
      ),
      npc(
        "t3",
        "Um Karim",
        "وَلَوْ! صَحَّتِين! كِيف الْحُمُّص؟ عَمِلْتُه الْيُوم الصُّبْح.",
        "walaw! sa77teen! keef il-7ummuS? 3milto il-yoom iS-Sub7.",
        "Nonsense! Bon appétit! How's the hummus? I made it this morning."
      ),
      userTurn(
        "t4",
        "عَلَى قَلْبِك! وَاللَّه كْتِير زَاكِي، بِشَهِّي!",
        "3ala 2albik! walla kteer zaaki, bishahhi!",
        "To your heart! Honestly it's SO delicious, mouth-watering!",
        [
          choice(
            "t4a",
            "عَلَى قَلْبِك! وَاللَّه كْتِير زَاكِي، بِشَهِّي!",
            "3ala 2albik! walla kteer zaaki, bishahhi!",
            "To your heart! Honestly it's SO delicious, mouth-watering!",
            true,
            "You nailed the mandatory echo عَلَى قَلْبِك (feminine!) plus زَاكِي and بِشَهِّي."
          ),
          choice(
            "t4b",
            "مَشِي، طَعْمُهُ لَذِيذٌ جِدّاً وَفِي قِمَّةِ الرَّوْعَةِ.",
            "mashi, Ta3muhu ladheedhun jiddan wa fee qimmati r-raw3a.",
            "Okay, its taste is very delicious and at the height of greatness. (Fusha)",
            false,
            "Too bookish (لَذِيذٌ جِدّاً) and misses the صَحَّتِين → عَلَى قَلْبِك echo."
          ),
          choice(
            "t4c",
            "زَاكِي بَسّ أَنَا مَالِح كْتِير.",
            "zaaki bas ana maali7 kteer.",
            "Tasty but I am very salty.",
            false,
            "Mixing up subject agreement — أَنَا مَالِح means 'I am salty' instead of complimenting the dish."
          ),
        ]
      ),
      npc(
        "t5",
        "Um Karim",
        "يَلَّا كَمَان شْوَيّ شَاوَرْمَا وَخُبِز، مَا أَكَلْت إِشِي!",
        "yalla kamaan shwayy shaawarma w khubiz, ma akalt ishi!",
        "Come on, have a bit more shawarma and bread, you didn't eat anything!"
      ),
      userTurn(
        "t6",
        "وَاللَّه شَبْعَان عَ الْآخِر! الْأَكِل كَان طَيِّب كْتِير، اللَّه يِزِيد خِيرْكُن.",
        "walla shab3aan 3al-aakhir! il-akil kaan Tayyib kteer, alla yzeed kheerkon.",
        "Honestly I'm totally full! The food was delicious, may God increase your bounty.",
        [
          choice(
            "t6a",
            "وَاللَّه شَبْعَان عَ الْآخِر! الْأَكِل كَان طَيِّب كْتِير، اللَّه يِزِيد خِيرْكُن.",
            "walla shab3aan 3al-aakhir! il-akil kaan Tayyib kteer, alla yzeed kheerkon.",
            "Honestly I'm totally full! The food was delicious, may God increase your bounty.",
            true,
            "Warm, firm, and deeply respectful — the host might still insist once more, which is part of the charm!"
          ),
          choice(
            "t6b",
            "لَأ خَلَاص يَا خَالْتِي، مَا بِدِّي أَكْثَر أَبَداً، شِيلِي الصَّحِن.",
            "la2 khalaaS ya khaalti, ma biddi akthar abadan, sheeli iS-Sa7in.",
            "No enough auntie, I never want more, take the plate away.",
            false,
            "A bit abrupt in a Levantine family home without praising the food or softening the refusal."
          ),
          choice(
            "t6c",
            "وَاللَّه أَنَا جُوعَان كْتِير بَعْد، هَاتِي كَمَان شَاوَرْمَا وَخُبِز!",
            "walla ana joo3aan kteer ba3d, haati kamaan shaawarma w khubiz!",
            "Honestly I'm still really hungry, give me more shawarma and bread!",
            false,
            "That asks for even more food using an abrupt command — not a polite 'I'm full'."
          ),
        ]
      ),
      npc(
        "t7",
        "Um Karim",
        "صَحَّتِين وَعَافْيِة! هَلَّق بْعْمِلْلَك فِنْجَان قَهْوَة.",
        "sa77teen w 3aafye! halla2 b3millak finjaan 2ahwe.",
        "Health and wellness! Now I'll make you a cup of coffee."
      ),
    ],
  },
  {
    id: "shami-sc05",
    dialectId: "shami",
    unitId: "shami-u06",
    slug: "talking-family-over-tea",
    title: "Talking Family & Work Over Tea",
    setting: "A balcony terrace overlooking the hills",
    difficulty: 2,
    objective: "Use possessive suffixes, تَبَع, and family vocabulary to share where you live and who's in your life.",
    roleplayPrompt: "Keep the chat easygoing using بَيْتِي, تَبَعِي, مْنِيح, and warm expressions like مَا شَاءَ اللَّه.",
    vocabFocus: ["أَهِل", "أُخْت", "بَيْتِي", "تَبَعِي", "بِشْتِغِل", "عَايِش"],
    sortOrder: 5,
    turns: [
      npc(
        "t1",
        "Rami",
        "أَهْلُك عَايْشِين مَعَك وَلَّا بَأَلْمَانْيَا؟",
        "ahlak 3aaysheen ma3ak walla b2almaanya?",
        "Does your family live with you or in Germany?"
      ),
      userTurn(
        "t2",
        "بَأَلْمَانْيَا. عِنْدِي أُخْت زْغِيرِة وَأَبِي وَأُمِّي هُنِيك.",
        "b2almaanya. 3andi ukht zgheere w abi w ummi huneek.",
        "In Germany. I have a younger sister, and my dad and mom are there.",
        [
          choice(
            "t2a",
            "بَأَلْمَانْيَا. عِنْدِي أُخْت زْغِيرِة وَأَبِي وَأُمِّي هُنِيك.",
            "b2almaanya. 3andi ukht zgheere w abi w ummi huneek.",
            "In Germany. I have a younger sister, and my dad and mom are there.",
            true,
            "Clean possessive suffixes and exact feminine agreement on أُخْت زْغِيرِة!"
          ),
          choice(
            "t2b",
            "بَأَلْمَانْيَا. عِنْدِي أُخْت زْغِير، وَالْأَبِي وَالْأُمِّي هُنَاك.",
            "b2almaanya. 3andi ukht zgheer, wil-abi wil-ummi hunaak.",
            "In Germany. I have a small (m) sister, and the-my-dad and the-my-mom there.",
            false,
            "Two classic traps: أُخْت needs feminine زْغِيرِة, and never add إِلْـ onto a possessed noun (أَبِي, never الْأَبِي)."
          ),
          choice(
            "t2c",
            "لَيْسَ عِنْدِي أُسْرَة هُنَا فِي الْبَلَدِ، كُلُّهُمْ فِي أَلْمَانْيَا.",
            "laysa 3indi usra huna fil-balad, kulluhum fee almaanya.",
            "I do not have family here in the country, all of them are in Germany. (Fusha)",
            false,
            "Too stiff! Spoken Shami says مَا عِنْدِي أَهِل هُون."
          ),
        ]
      ),
      npc(
        "t3",
        "Rami",
        "مَا شَاءَ اللَّه، اللَّه يْخَلِّيلَك يَاهُن! وَسَيَّارْتَك الْجْدِيدِة هَيْ تَبَعَك؟",
        "ma shaa alla, alla ykhalleelak yaahon! w sayyaartak il-jdeede hayy taba3ak?",
        "Lovely, may God keep them for you! And is that new car yours?"
      ),
      userTurn(
        "t4",
        "آه، السَّيَّارَة تَبَعِي! بَسّ صَارْلِي زَمَان عَايِش هُون وَقَرِيب مِن شُغْلِي.",
        "aah, is-sayyaara taba3i! bas Saarli zamaan 3aayish hoon w 2areeb min shughli.",
        "Yeah, the car is mine! I've actually been living here a while, close to my work.",
        [
          choice(
            "t4a",
            "آه، السَّيَّارَة تَبَعِي! بَسّ صَارْلِي زَمَان عَايِش هُون وَقَرِيب مِن شُغْلِي.",
            "aah, is-sayyaara taba3i! bas Saarli zamaan 3aayish hoon w 2areeb min shughli.",
            "Yeah, the car is mine! I've actually been living here a while, close to my work.",
            true,
            "Super smooth! Notice definite السَّيَّارَة before تَبَعِي, plus idiomatic صَارْلِي زَمَان."
          ),
          choice(
            "t4b",
            "إِيه خُويَا، الطُّومُوبِيل تَاعِي! رَانِي عَايَش هْنَا قْرِيب بَزَّاف.",
            "ee khouya, iT-Toomoobeel taa3i! raani 3aayesh hna 2reeb bizzaaf.",
            "Yes bro, the car is mine! I live right here very close. (Algerian)",
            false,
            "Algerian leak! Both الطُّومُوبِيل and تَاعِي are Maghrebi — in Shami say السَّيَّارَة تَبَعِي."
          ),
          choice(
            "t4c",
            "آه، سَيَّارَة تَبَعِي! بَسّ أَنَا مِش قَرِيب كْتِير مِن شُغْلِي.",
            "aah, sayyaara taba3i! bas ana mish 2areeb kteer min shughli.",
            "Yeah, car of mine! But I'm not very close to my work.",
            false,
            "Almost! Always put إِلْـ on the noun before تَبَع: السَّيَّارَة تَبَعِي."
          ),
        ]
      ),
      npc(
        "t5",
        "Rami",
        "مْنِيح كْتِير! صَاحِبْك مُتْزَوِّج وَلَّا أَعْزَب؟",
        "mnee7 kteer! Saa7bak mitzawwij walla a3zab?",
        "Very nice! Is your friend married or single?"
      ),
      userTurn(
        "t6",
        "لَأ، لِسَّا أَعْزَب! بَسّ هُوَّ شَبّ كْتِير لَطِيف وَذَكِي.",
        "la2, lissa a3zab! bas huwwe shabb kteer laTeef w zaki.",
        "No, still single! But he's a really kind and smart guy.",
        [
          choice(
            "t6a",
            "لَأ، لِسَّا أَعْزَب! بَسّ هُوَّ شَبّ كْتِير لَطِيف وَذَكِي.",
            "la2, lissa a3zab! bas huwwe shabb kteer laTeef w zaki.",
            "No, still single! But he's a really kind and smart guy.",
            true,
            "Natural spoken flow combining لِسَّا with core adjectives لَطِيف and ذَكِي."
          ),
          choice(
            "t6b",
            "لَأ، هُوَّ بَيْتِي كْبِير وَعَالِي قَرِيب مِن وَسَط الْمَدِينَة.",
            "la2, huwwe bayti kbeer w 3aali 2areeb min wasaT il-madeene.",
            "No, he is my big and tall house close to the city center.",
            false,
            "Doesn't answer Rami's question about whether your friend is married or single."
          ),
          choice(
            "t6c",
            "إِي، هِيَّ مْتْزَوِّجِة.",
            "ee, hiyye mtzawwije.",
            "Yes, she is married.",
            false,
            "Flipped gender! Rami asked about your male friend (صَاحِبْك / مُتْزَوِّج)."
          ),
        ]
      ),
      npc(
        "t7",
        "Rami",
        "مَضْبُوط! يَلَّا بُكْرَا مْنِقْعُد سَوَا كُلْنَا.",
        "maZbooT! yalla bukra mni23od sawa kullna.",
        "Right on! Come on, tomorrow let's all hang out together."
      ),
    ],
  },
  {
    id: "shami-sc06",
    dialectId: "shami",
    unitId: "shami-u08",
    slug: "catching-up-about-yesterday",
    title: "Catching Up: What Happened Yesterday?",
    setting: "Outside the office before morning coffee",
    difficulty: 2,
    objective: "Explain why you missed a meetup using hollow/defective past verbs negated with مَا.",
    roleplayPrompt: "Answer honestly about yesterday using رِحْت, كِنْت, مَا لَحَّقْت, and نْسِيت.",
    vocabFocus: ["شُو صَار", "وِين كِنْت", "مَا لَحَّقْت", "تْأَخَّرْت", "سَامِحْنِي"],
    sortOrder: 6,
    turns: [
      npc(
        "t1",
        "Tarek",
        "يَا زَلَمِة وِين كِنْت مْبَارِح؟ اسْتَنَّيْنَاك وَمَا إِجِيت!",
        "ya zalame ween kint mbaari7? istannaynaak w ma ijeet!",
        "Dude, where were you yesterday? We waited for you and you didn't come!"
      ),
      userTurn(
        "t2",
        "سَامِحْنِي يَا طَارِق! كِنْت مَشْغُول بِالشُّغِل وَمَا لَحَّقْت إِجِي.",
        "saami7ni ya Taari2! kint mashghool bish-shughil w ma la77a2t iji.",
        "Forgive me, Tarek! I was busy at work and didn't make it in time to come.",
        [
          choice(
            "t2a",
            "سَامِحْنِي يَا طَارِق! كِنْت مَشْغُول بِالشُّغِل وَمَا لَحَّقْت إِجِي.",
            "saami7ni ya Taari2! kint mashghool bish-shughil w ma la77a2t iji.",
            "Forgive me, Tarek! I was busy at work and didn't make it in time to come.",
            true,
            "Completely natural! مَا لَحَّقْت ('I couldn't catch/make it in time') is a staple Shami excuse."
          ),
          choice(
            "t2b",
            "لَمْ آتِ أَمْسِ لِأَنَّنِي كُنْتُ مَشْغُولاً فِي الْعَمَلِ طَوَالَ الْيَوْمِ.",
            "lam aati amsi li2annani kuntu mashghoolan fil-3amal Tawaal al-yawm.",
            "I did not come yesterday because I was busy at work all day. (Fusha)",
            false,
            "Never use لَمْ + verb or أَمْسِ with a friend — use مَا إِجِيت and مْبَارِح."
          ),
          choice(
            "t2c",
            "سْمَحْلِي خُويَا، مَا رُحْتْش بَارِح خَاطَر كُنْت مَشْغُول بَزَّاف.",
            "sma7li khouya, ma ru7tsh baari7 khaaTir kunt mashghool bizzaaf.",
            "Sorry bro, I didn't go yesterday because I was super busy. (Algerian)",
            false,
            "Algerian circumfix -ش! Shami negates past strictly with مَا + verb (مَا رِحْت)."
          ),
        ]
      ),
      npc(
        "t3",
        "Tarek",
        "وَلَا يْهِمَّك، بَسِيطَة! طَيِّب شُو صَار بَعْدِين؟",
        "wala yhimmak, baseeTa! Tayyib shu Saar ba3deen?",
        "No worries, it's cool! So what happened after that?"
      ),
      userTurn(
        "t4",
        "بِالْأَوَّل رِحْت عَ الْمَكْتَب، بَعْدِين فَجْأَة نْسِيت الْمِفْتَاح وَتْأَخَّرْت!",
        "bil-awwal ri7t 3al-maktab, ba3deen faj2a nseet il-miftaa7 w t2akhkhart!",
        "At first I went to the office, then suddenly I forgot my key and got delayed!",
        [
          choice(
            "t4a",
            "بِالْأَوَّل رِحْت عَ الْمَكْتَب، بَعْدِين فَجْأَة نْسِيت الْمِفْتَاح وَتْأَخَّرْت!",
            "bil-awwal ri7t 3al-maktab, ba3deen faj2a nseet il-miftaa7 w t2akhkhart!",
            "At first I went to the office, then suddenly I forgot my key and got delayed!",
            true,
            "Great storytelling cadence — shortened hollow رِحْت plus defective نْسِيت!"
          ),
          choice(
            "t4b",
            "أَنَا رَاحْت عَ الْمَكْتَب الصُّبْح بَكِّير وَشَافْت صَاحْبِي هُنَاك قْبَل الضُّهُر.",
            "ana raa7t 3al-maktab iS-Sub7 bakkeer w shaaft Saa7bi hunaak 2abl iD-Duhr.",
            "I went to the office early morning and saw my friend there before noon (unshortened vowel error).",
            false,
            "Remember hollow vowel shortening! 'I went / I saw' shrink to رِحْت / شِفْت (or ru7t / shuft)."
          ),
          choice(
            "t4c",
            "بُكْرَا رَح رُوح عَ الْمَكْتَب.",
            "bukra ra7 roo7 3al-maktab.",
            "Tomorrow I will go to the office.",
            false,
            "Wrong tense — Tarek asked what happened yesterday (شُو صَار؟)."
          ),
        ]
      ),
      npc(
        "t5",
        "Tarek",
        "يَا حَرَام! بَسّ الْمُهِمّ وَصَلْت بِالسَّلَامِة. كِيف كَان يُومَك أَخِيراً؟",
        "ya 7araam! bas il-muhimm waSalt bis-salaame. keef kaan yoomak akheeran?",
        "Oh no! Glad you got back safely though. How was your day in the end?"
      ),
      userTurn(
        "t6",
        "بِالْآخِر شِفْت صَاحْبِي وَأَكَلْنَا فَلَافِل، انْبَسَطْت كْتِير!",
        "bil-aakhir shift Saa7bi w akalna falaafil, inbasaTt kteer!",
        "In the end I saw my friend and we ate falafel, I had a great time!",
        [
          choice(
            "t6a",
            "بِالْآخِر شِفْت صَاحْبِي وَأَكَلْنَا فَلَافِل، انْبَسَطْت كْتِير!",
            "bil-aakhir shift Saa7bi w akalna falaafil, inbasaTt kteer!",
            "In the end I saw my friend and we ate falafel, I had a great time!",
            true,
            "Fluent past-tense wrap-up with شِفْت, أَكَلْنَا, and انْبَسَطْت!"
          ),
          choice(
            "t6b",
            "بِالْآخِر شُفْت الْفَلَافِل عَ الطَّاوِلِة بَسّ مَا فْهِمْتُه أَبَداً.",
            "bil-aakhir shuft il-falaafil 3aT-Taawile bas ma fhimto abadan.",
            "In the end I saw the falafel on the table but didn't understand it at all.",
            false,
            "Funny slip — you 'eat' falafel (أَكَلْنَا), not 'understand' it!"
          ),
          choice(
            "t6c",
            "أَنَا رَايِح بُكْرَا مَع صَاحْبِي نَاكُل فَلَافِل.",
            "ana raayi7 bukra ma3 Saa7bi naakol falaafil.",
            "I'm going tomorrow with my friend to eat falafel.",
            false,
            "That dodges Tarek's question about how yesterday turned out."
          ),
        ]
      ),
      npc(
        "t7",
        "Tarek",
        "حَمْدُلِلَّه! مَرَّة تَانْيِة لَا تِنْسَانَا، اتَّفَقْنَا؟",
        "7amdulla! marra taanye la tinsaana, ittafa2na?",
        "Thank goodness! Next time don't forget us, deal?"
      ),
    ],
  },
  {
    id: "shami-sc07",
    dialectId: "shami",
    unitId: "shami-u09",
    slug: "checking-in-with-stressed-friend",
    title: "Checking In on a Stressed Friend",
    setting: "A quiet bench outside the university library",
    difficulty: 2,
    objective: "Use active participles (رَايِح, قَاعِد, فَاهِم, شَايِف) and warm emotional check-ins.",
    roleplayPrompt: "Notice your friend looks overwhelmed. Check in with مَالَك؟ / شَبَك؟ and reassure her calmly.",
    vocabFocus: ["قَاعِد", "شَبَك", "مَالَك", "مُعَصِّب", "تَعْبَان", "رَوِّق", "لَا تِقْلَق"],
    sortOrder: 7,
    turns: [
      npc(
        "t1",
        "Nour",
        "أَنَا قَاعْدِة هُون لحَالِي... كْتِير تَعْبَانِة وَزَهْقَانِة الْيُوم.",
        "ana 2aa3de hoon la7aali... kteer ta3baane w zah2aane il-yoom.",
        "I'm sitting here by myself... really tired and fed up today."
      ),
      userTurn(
        "t2",
        "شَبِك يَا نُور؟ سَلَامْتِك! شَايْفِك مِش مَبْسُوطَة الْيُوم.",
        "shabik ya Noor? salaamtik! shaayfik mish mabsooTa il-yoom.",
        "What's wrong, Nour? Hope you're okay! I can see you're not happy today.",
        [
          choice(
            "t2a",
            "شَبِك يَا نُور؟ سَلَامْتِك! شَايْفِك مِش مَبْسُوطَة الْيُوم.",
            "shabik ya Noor? salaamtik! shaayfik mish mabsooTa il-yoom.",
            "What's wrong, Nour? Hope you're okay! I can see you're not happy today.",
            true,
            "Heartfelt, natural Shami! Active participle شَايْفِك + feminine مَبْسُوطَة + سَلَامْتِك."
          ),
          choice(
            "t2b",
            "شَبَك يَا نُور؟ سَلَامْتَك! شَايْفَك مِش مَبْسُوط هَلَّق أَبَداً.",
            "shabak ya Noor? salaamtak! shaayfak mish mabsooT halla2 abadan.",
            "What's wrong (m), Nour? Hope you're okay (m)! I see you (m) not happy at all now.",
            false,
            "Watch gender endings! Nour is female, so use شَبِك, شَايْفِك, and مَبْسُوطَة."
          ),
          choice(
            "t2c",
            "مَاذَا حَدَثَ مَعَكِ الْيَوْم؟ هَلْ أَنْتِ بِخَيْرٍ؟",
            "maadhaa 7adatha ma3aki al-yawm? hal anti bikhayrin?",
            "What happened with you today? Are you well? (Fusha)",
            false,
            "Too stiff between friends — use شَبِك؟ or مَالِك؟."
          ),
        ]
      ),
      npc(
        "t3",
        "Nour",
        "فِيه امْتِحَان بُكْرَا وَأَنَا مِش فَاهْمِة الدَّرْس، كْتِير خَايْفِة!",
        "fee imti7aan bukra w ana mish faahme id-dars, kteer khaayfe!",
        "There's an exam tomorrow and I don't understand the lesson, I'm really scared!"
      ),
      userTurn(
        "t4",
        "رَوِّقِي، لَا تِقْلَقِي! بَسِيطَة. أَنَا فَاهِم الدَّرْس وَعَارِف شُو لَازِم تِعْمْلِي.",
        "rawwe2i, la ti2la2i! baseeTa. ana faahim id-dars w 3aarif shu laazim ti3mli.",
        "Chill, don't worry! It's easy. I understand the lesson and know what you should do.",
        [
          choice(
            "t4a",
            "رَوِّقِي، لَا تِقْلَقِي! بَسِيطَة. أَنَا فَاهِم الدَّرْس وَعَارِف شُو لَازِم تِعْمْلِي.",
            "rawwe2i, la ti2la2i! baseeTa. ana faahim id-dars w 3aarif shu laazim ti3mli.",
            "Chill, don't worry! It's easy. I understand the lesson and know what you should do.",
            true,
            "Spot-on participle mastery (فَاهِم / عَارِف) plus comforting Shami tone."
          ),
          choice(
            "t4b",
            "وَاللَّه أَنَا كَمَان مِش عَارِف إِشِي وَمُعَصِّب كْتِير مِن الْامْتِحَان الْيُوم.",
            "walla ana kamaan mish 3aarif ishi w mu3aSSib kteer min il-imti7aan il-yoom.",
            "Honestly I also don't know anything and I'm really stressed about the exam today.",
            false,
            "That makes her stress worse instead of reassuring her!"
          ),
          choice(
            "t4c",
            "رَوِّق، أَهَمّ إِشِي رَايِح عَ الْبَيْت.",
            "rawwe2, ahamm ishi raayi7 3al-bayt.",
            "Calm down (m), most important I'm going home.",
            false,
            "Wrong gender on رَوِّق (use رَوِّقِي) and kind of ditches your friend!"
          ),
        ]
      ),
      npc(
        "t5",
        "Nour",
        "عَنْجَدّ؟ فِينَك تِشْرَحْلِي هَلَّق؟ أَنَا رَايْحَة عَ الْكَافِيه بَعْد شْوَيّ.",
        "3anjadd? feenak tishra7li halla2? ana raay7a 3al-kafeeh ba3d shwayy.",
        "Really? Can you explain it to me now? I'm heading to the café in a bit."
      ),
      userTurn(
        "t6",
        "أَكِيد! يَلَّا، أَنَا جَاي مَعِك، وَقَلْبِي مَعِك، كُلّ إِشِي تَمَام!",
        "akeed! yalla, ana jaay ma3ik, w 2albi ma3ik, kull ishi tamaam!",
        "Sure! Come on, I'm coming with you, I've got your back, everything's fine!",
        [
          choice(
            "t6a",
            "أَكِيد! يَلَّا، أَنَا جَاي مَعِك، وَقَلْبِي مَعِك، كُلّ إِشِي تَمَام!",
            "akeed! yalla, ana jaay ma3ik, w 2albi ma3ik, kull ishi tamaam!",
            "Sure! Come on, I'm coming with you, I've got your back, everything's fine!",
            true,
            "Textbook Shami warmth — participle جَاي + supportive idiom قَلْبِي مَعِك."
          ),
          choice(
            "t6b",
            "لَا، رَايْحَة مَعِي إِنْتِي عَ الْبَيْت هَلَّق، خَلَاص بْلَا الدَّرْس.",
            "la2, raay7a ma3i enti 3al-bayt halla2, khalaaS bla id-dars.",
            "No, you (f) are going with me home right now, forget about the lesson.",
            false,
            "Sounds confusing/bossy right after agreeing to help!"
          ),
          choice(
            "t6c",
            "مَعَ السَّلَامِة يَا نُور، أَنَا عَم بْشْرَب قَهْوَة لحَالِي بِالْمَكْتَب.",
            "ma3 is-salaame ya Noor, ana 3am bashrab 2ahwe la7aali bil-maktab.",
            "Bye Nour, I'm drinking coffee alone at the office.",
            false,
            "Leaves Nour hanging right after offering help!"
          ),
        ]
      ),
      npc(
        "t7",
        "Nour",
        "يَسْلَمُو كْتِير! وَاللَّه ارْتَحْت هَلَّق.",
        "yislamu kteer! walla irta7t halla2.",
        "Thank you so much! Honestly I feel relieved already."
      ),
    ],
  },
  {
    id: "shami-sc08",
    dialectId: "shami",
    unitId: "shami-u10",
    slug: "making-weekend-plans",
    title: "Making Weekend Plans (and Rainchecks)",
    setting: "A phone call on Thursday afternoon",
    difficulty: 2,
    objective: "Use invariant رَح for future plans, check weather/timing, and decline or reschedule politely.",
    roleplayPrompt: "Keep it warm and flexible: use رَح, بِيظْبُط مَعَك؟, مَرَّة تَانْيِة, and إِن شَاءَ اللَّه.",
    vocabFocus: ["رَح", "بِالْوِيك إِنْد", "بِيظْبُط مَعَك", "مُرْتَبِط", "مَرَّة تَانْيِة", "الْجَوّ"],
    sortOrder: 8,
    turns: [
      npc(
        "t1",
        "Sami",
        "مَرْحَبَا! شُو عَامِل بِالْوِيك إِنْد؟ رَح نِطْلَع نَاكُل بَرَّا الْجُمْعَة.",
        "mar7aba! shu 3aamil bil-week end? ra7 niTla3 naakol barra il-jum3a.",
        "Hey! What are you up to this weekend? We're going to go eat out on Friday."
      ),
      userTurn(
        "t2",
        "يَارَيْت! بَسّ بِيظْبُط نِخَلِّيهَا بَعْد بُكْرَا؟ الْجُمْعَة أَنَا مُرْتَبِط مَع الْأَهِل.",
        "ya rayt! bas byuZbuT nkhalleeha ba3d bukra? il-jum3a ana murtabiT ma3 il-ahil.",
        "I wish! Does moving it to the day after tomorrow work? Friday I have plans with family.",
        [
          choice(
            "t2a",
            "يَارَيْت! بَسّ بِيظْبُط نِخَلِّيهَا بَعْد بُكْرَا؟ الْجُمْعَة أَنَا مُرْتَبِط مَع الْأَهِل.",
            "ya rayt! bas byuZbuT nkhalleeha ba3d bukra? il-jum3a ana murtabiT ma3 il-ahil.",
            "I wish! Does moving it to the day after tomorrow work? Friday I have plans with family.",
            true,
            "Textbook Levantine politeness — يَارَيْت + soft reschedule instead of a blunt 'no'."
          ),
          choice(
            "t2b",
            "لَأ، سَوْفَ لَا أَذْهَبُ مَعَكُمْ يَوْمَ الْجُمْعَة، أَنَا مَشْغُولٌ جِدّاً فِي الْبَيْت.",
            "la2, sawfa laa adhhabu ma3akum yawm al-jum3a, ana mashghoolun jiddan fil-bayt.",
            "No, I shall not go with you on Friday, I am very busy at home. (Fusha)",
            false,
            "Double miss: blunt refusal AND Fusha سَوْفَ! Use مَا رَح قْدَر / مُرْتَبِط."
          ),
          choice(
            "t2c",
            "آسِف، الْجُمْعَة رَح بْرُوح مَع الْأَهِل بْسُرْعَة وَمَا بِقْدَر أَشُوفَك الْيُوم.",
            "aasif, il-jum3a ra7 broo7 ma3 il-ahil bsur3a w ma bi2dar ashoofak il-yoom.",
            "Sorry, Friday I will go (wrong ب after رَح) with family quickly and can't see you.",
            false,
            "Never keep بـ after رَح! Say رَح رُوح, not رَح بْرُوح."
          ),
        ]
      ),
      npc(
        "t3",
        "Sami",
        "مَا فِيه مُشْكِلِة! كِيف الْجَوّ بَعْد بُكْرَا؟ فِيه شُوب وَلَّا مَطَر؟",
        "ma fee mushkile! keef il-jaww ba3d bukra? fee shoob walla maTar?",
        "No problem! How's the weather the day after tomorrow? Hot or rainy?"
      ),
      userTurn(
        "t4",
        "الْجَوّ حِلُو كْتِير! لَا فِيه مَطَر وَلَا شُوب، فِيه شَمْس وَهَوَا لطِيف.",
        "il-jaww 7ilu kteer! la fee maTar wala shoob, fee shams w hawa laTeef.",
        "The weather is really nice! Neither rain nor heat, just sun and a nice breeze.",
        [
          choice(
            "t4a",
            "الْجَوّ حِلُو كْتِير! لَا فِيه مَطَر وَلَا شُوب، فِيه شَمْس وَهَوَا لطِيف.",
            "il-jaww 7ilu kteer! la fee maTar wala shoob, fee shams w hawa laTeef.",
            "The weather is really nice! Neither rain nor heat, just sun and a nice breeze.",
            true,
            "Clean weather nouns with فِيه and natural لَا ... وَلَا phrasing."
          ),
          choice(
            "t4b",
            "الْحَال سْخُون بَزَّاف الْيُوم وَالشَّمْس قْوِيَّة بَزَّاف بَرَّا يَا خُويَا.",
            "il-7aal skhoon bizzaaf il-yoom wish-shams 2wiyye bizzaaf barra ya khouya.",
            "The weather is very hot today and the sun is super strong outside bro. (Algerian)",
            false,
            "Algerian leak! Shami uses الْجَوّ شُوب (not الْحَال سْخُون) and كْتِير (not بَزَّاف)."
          ),
          choice(
            "t4c",
            "مَعْلِش، الدِّنْيَا زَعْلَانِة وَالْمَطَر مَا بِدُّو يِجِي بَعْد بُكْرَا.",
            "ma3lish, id-dinya za3laane wil-maTar ma biddo yiji ba3d bukra.",
            "Sorry, the world is upset and the rain doesn't want to come after tomorrow.",
            false,
            "Using an emotional adjective for weather sounds strange — stick to شُوب / بَرْد / حِلُو."
          ),
        ]
      ),
      npc(
        "t5",
        "Sami",
        "خَلَاص اتَّفَقْنَا! رَح نِقْعُد بِالْمَحَلّ الْجْدِيد، وَأَنَا عَازْمَك.",
        "khalaaS ittafa2na! ra7 ni23od bil-ma7all il-jdeed, w ana 3aazmak.",
        "Alright deal! We'll sit at the new place, and it's on me."
      ),
      userTurn(
        "t6",
        "بَلَا إِحْرَاج، مَرَّة عْلَيّ وَمَرَّة عَلِيك! بْشُوفَك عَلَى خِير إِن شَاءَ اللَّه.",
        "bla i7raaj, marra 3layy w marra 3aleek! bshoofak 3ala kheer in shaa alla.",
        "No need for awkwardness, once on me and once on you! See you soon, God willing.",
        [
          choice(
            "t6a",
            "بَلَا إِحْرَاج، مَرَّة عْلَيّ وَمَرَّة عَلِيك! بْشُوفَك عَلَى خِير إِن شَاءَ اللَّه.",
            "bla i7raaj, marra 3layy w marra 3aleek! bshoofak 3ala kheer in shaa alla.",
            "No need for awkwardness, once on me and once on you! See you soon, God willing.",
            true,
            "Authentic Levantine reciprocity — polite pushback + warm farewell عَلَى خِير!"
          ),
          choice(
            "t6b",
            "أَكِيد، دَايْماً إِنْتَ ادْفَع الْحِسَاب كِلّ مَرَّة نِطْلَع سَوَا بَرَّا الْبَيْت.",
            "akeed, daayman enta idfa3 il-7saab kill marra niTla3 sawa barra il-bayt.",
            "Sure, you always pay the bill every time we go out together.",
            false,
            "That breaks Levantine hospitality etiquette — always gently push back or offer to take turns."
          ),
          choice(
            "t6c",
            "مَا رَح إِجِي هَلَّق، لَأ.",
            "ma ra7 iji halla2, la2.",
            "I won't come now, no.",
            false,
            "Sami already locked in the weekend plan, not right this second!"
          ),
        ]
      ),
      npc(
        "t7",
        "Sami",
        "عَلَى خِير يَا صَاحْبِي، بَكَلِّمَك قَبْل مَا أَطْلَع!",
        "3ala kheer ya Saa7bi, bakallimak 2abl ma aTla3!",
        "See you then my friend, I'll call you before I head out!"
      ),
    ],
  },
  {
    id: "shami-sc09",
    dialectId: "shami",
    unitId: "shami-u11",
    slug: "whatsapp-debrief-cafe-plan",
    title: "Unvoweled WhatsApp Chat & Reactions",
    setting: "A fast-moving group chat switching between plans and gossip",
    difficulty: 3,
    objective: "Read natural unvoweled Levantine texts and reply using connectors (لَأَنّو, عَشَان, يَلِّي, يَعْنِي, عَنْجَدّ؟).",
    roleplayPrompt: "Keep messages punchy and real like genuine Damascus/Beirut/Amman WhatsApp texting.",
    vocabFocus: ["يَعْنِي", "لَأَنّو", "عَشَان", "يَلِّي", "عَنْجَدّ", "طَمِّنِّي", "رَنَّيْتْلَك"],
    sortOrder: 9,
    turns: [
      npc(
        "t1",
        "Maya (WhatsApp)",
        "وينك انت؟ رنيتلك مرتين بس ما رديت، طمني!",
        "weenak enta? rannaytlak marrteen bas ma raddeet, Tamminni!",
        "Where are you? I rang you twice but you didn't answer, let me know you're okay!"
      ),
      userTurn(
        "t2",
        "سَامِحِينِي! مَا انْتَبَهْت لَأَنّو التِّلِيفُون كَان صَامِت، وَصَلْت عَ الْبَيْت هَلَّق.",
        "saami7eeni! ma intabaht la2inno it-tileefoon kaan Saamit, waSalt 3al-bayt halla2.",
        "Sorry (f)! I didn't notice because the phone was on silent, just got home now.",
        [
          choice(
            "t2a",
            "سَامِحِينِي! مَا انْتَبَهْت لَأَنّو التِّلِيفُون كَان صَامِت، وَصَلْت عَ الْبَيْت هَلَّق.",
            "saami7eeni! ma intabaht la2inno it-tileefoon kaan Saamit, waSalt 3al-bayt halla2.",
            "Sorry (f)! I didn't notice because the phone was on silent, just got home now.",
            true,
            "Spot-on reading of unvoweled text + natural لَأَنّو connector + feminine سَامِحِينِي!"
          ),
          choice(
            "t2b",
            "مَعْلِش، مَا رَدِّيت عَشَان مَا عِنْدِي قَهْوَة بِالْبَيْت الْيُوم وَكِنْت نَعْسَان.",
            "ma3lish, ma raddeet 3ashaan ma 3andi 2ahwe bil-bayt il-yoom w kint na3saan.",
            "Sorry, I didn't reply because I have no coffee at home today and was sleepy.",
            false,
            "Wrong context — Maya was asking why you missed her calls; blaming coffee sounds odd."
          ),
          choice(
            "t2c",
            "آسِف، أَنَا كِنْت نَاسِي الْهَاتِف بَسّ لَمْ أَرُدّ عَلَيْكِ أَمْسِ أَوِ الْيَوْم.",
            "aasif, ana kint naasi al-haatif bas lam arudd 3alayki amsi aw al-yawm.",
            "Sorry, I forgot the phone but I did not reply to you yesterday or today. (Fusha leak)",
            false,
            "Swap Fusha لَمْ أَرُدّ for spoken مَا رَدِّيت."
          ),
        ]
      ),
      npc(
        "t3",
        "Maya (WhatsApp)",
        "الحمدلله! المهم الكافيه يلي رحنا عليه الأسبوع الماضي رح يسكر، عنجد؟",
        "il-7amdulla! il-muhimm il-kafeeh yalli ri7na 3aleeh il-usboo3 il-maaDi ra7 ysakkir, 3anjadd?",
        "Thank goodness! Anyway the café we went to last week is going to close, really?"
      ),
      userTurn(
        "t4",
        "مَعْقُول؟! لَأ، بْرَأْيِي أَحْلَى مَكَان! بَعْدِين بَحْكِيك عَشَان نْعْرِف شُو صَار.",
        "ma32ool?! la2, bra2yi a7la makaan! ba3deen ba7keek 3ashaan ni3rif shu Saar.",
        "No way?! No, in my opinion it's the best spot! Later I'll call you so we know what happened.",
        [
          choice(
            "t4a",
            "مَعْقُول؟! لَأ، بْرَأْيِي أَحْلَى مَكَان! بَعْدِين بَحْكِيك عَشَان نْعْرِف شُو صَار.",
            "ma32ool?! la2, bra2yi a7la makaan! ba3deen ba7keek 3ashaan ni3rif shu Saar.",
            "No way?! No, in my opinion it's the best spot! Later I'll call you so we know what happened.",
            true,
            "Native-grade group-chat energy: مَعْقُول؟! + بْرَأْيِي + عَشَان + bare subjunctive نْعْرِف!"
          ),
          choice(
            "t4b",
            "عَنْجَدّ؟ الْمَقْهَى الَّذِي كَانَ هُنَاكَ جَيِّدٌ جِدّاً وَأَنَا أُحِبُّ الْقَهْوَةَ فِيهِ.",
            "3anjadd? il-ma2ha alladhi kaana hunaaka jayyidun jiddan wa ana u7ibbu il-qahwata feeh.",
            "Really? The café that was there was very good and I like the coffee in it. (Fusha)",
            false,
            "Avoid Fusha الَّذِي and جَيِّد in WhatsApp Shami — always يَلِّي and مْنِيح / حِلُو!"
          ),
          choice(
            "t4c",
            "مَا بِحِبّ أَبَداً بَعْد بُكْرَا.",
            "ma b7ibb abadan ba3d bukra.",
            "I never like the day after tomorrow.",
            false,
            "Nonsensical reply — react to the café news with مَعْقُول؟ or عَنْجَدّ؟!"
          ),
        ]
      ),
      npc(
        "t5",
        "Maya (WhatsApp)",
        "يلا تمام، لما تفضى ابعتلي مسج! بس بصراحة الفكرة بتزعل.",
        "yalla tamaam, lamma tifDa ib3atli masij! bas bSaraa7a il-fikra btizza3il.",
        "Alright cool, when you're free send me a message! Honestly the idea makes me sad though."
      ),
      userTurn(
        "t6",
        "مَعَ إِنّو بْزَعِّل، مِش مُهِمّ، بْنْلَاقِي مَكَان تَانِي أَحْلَى! بِكَلِّمَك لَمَّا أَفْضَى.",
        "ma3 inno bizza3il, mish muhimm, bnlaa2i makaan taani a7la! bakallimak lamma afDa.",
        "Even though it's sad, no big deal, we'll find another nicer spot! I'll call when I'm free.",
        [
          choice(
            "t6a",
            "مَعَ إِنّو بْزَعِّل، مِش مُهِمّ، بْنْلَاقِي مَكَان تَانِي أَحْلَى! بِكَلِّمَك لَمَّا أَفْضَى.",
            "ma3 inno bizza3il, mish muhimm, bnlaa2i makaan taani a7la! bakallimak lamma afDa.",
            "Even though it's sad, no big deal, we'll find another nicer spot! I'll call when I'm free.",
            true,
            "Clean A2-bridge fluency chaining مَعَ إِنّو, مِش مُهِمّ, and لَمَّا + bare verb!"
          ),
          choice(
            "t6b",
            "صَحّ، إِنْتِي مِش طَابْعِة.",
            "sa77, enti mish Taab3a.",
            "Right, you're not printed.",
            false,
            "Doesn't make sense in context — respond warmly to Maya's message."
          ),
          choice(
            "t6c",
            "لَأَنّو بِدِّي نُوم هَلَّق وَتَعْبَان كْتِير مِن الشُّغِل الْيُوم، مَعَ السَّلَامِة بَاي!",
            "la2inno biddi noom halla2 w ta3baan kteer min ish-shughil il-yoom, ma3 is-salaame baay!",
            "Because I want sleep now and I'm super tired from work today, bye!",
            false,
            "Starting with لَأَنّو without a main clause leaves the sentence dangling, and feels dismissive."
          ),
        ]
      ),
      npc(
        "t7",
        "Maya (WhatsApp)",
        "اتفقنا! يعطيك العافية وبأمان الله.",
        "ittafa2na! ya3Teek il-3aafye w b2amaan illaah.",
        "Deal! Take care and go safely."
      ),
    ],
  },
  {
    id: "shami-sc10",
    dialectId: "shami",
    unitId: "shami-u12",
    slug: "pharmacy-and-market-errands",
    title: "At the Pharmacy (Plus Quick Errand)",
    setting: "A neighborhood pharmacy right off the main souq",
    difficulty: 3,
    objective: "Describe symptoms naturally using بْيُوجَعْنِي, ask for medicine, and handle payment & social blessings.",
    roleplayPrompt: "Describe your headache and sore throat in natural spoken Shami — avoid stiff textbook medical Arabic.",
    vocabFocus: ["صَيْدَلِيِّة", "دَوَا", "رَاسِي", "حَلْقِي", "بْيُوجَعْنِي", "حَرَارَة", "بِطَاقَة"],
    sortOrder: 10,
    turns: [
      npc(
        "t1",
        "Pharmacist",
        "يَعْطِيك الْعَافْيِة! أَهْلَا وَسَهْلَا، شَبَك الْيُوم؟ كِيف فِينِي سَاعْدَك؟",
        "ya3Teek il-3aafye! ahla w sahla, shabak il-yoom? keef feeni saa3dak?",
        "Welcome! What's bothering you today? How can I help you?"
      ),
      userTurn(
        "t2",
        "اللَّه يْعَافِيك يَا دُكْتُور. رَاسِي وَحَلْقِي بْيُوجَعُونِي وَعِنْدِي حَرَارَة خَفِيفِة.",
        "alla y3aafeek ya duktoor. raasi w 7al2i byooja3ooni w 3andi 7araara khafeefe.",
        "And to you, doctor. My head and throat hurt and I have a slight fever.",
        [
          choice(
            "t2a",
            "اللَّه يْعَافِيك يَا دُكْتُور. رَاسِي وَحَلْقِي بْيُوجَعُونِي وَعِنْدِي حَرَارَة خَفِيفِة.",
            "alla y3aafeek ya duktoor. raasi w 7al2i byooja3ooni w 3andi 7araara khafeefe.",
            "And to you, doctor. My head and throat hurt and I have a slight fever.",
            true,
            "Accurate Levantine medical phrasing — plural agreement بْيُوجَعُونِي for head + throat together!"
          ),
          choice(
            "t2b",
            "مَرْحَبَا يَا دُكْتُور، عِنْدِي صُدَاعٌ شَدِيدٌ وَأَلَمٌ كَبِيرٌ فِي الْحَلْقِ مُنْذُ أَمْسِ.",
            "mar7aba ya duktoor, 3indi Sudaa3un shadeedun wa alamun kabeerun fil-7alqi mundhu amsi.",
            "Hello doctor, I have a severe headache and big pain in the throat since yesterday. (Fusha)",
            false,
            "Way too formal for a neighborhood pharmacy — locals say رَاسِي بْيُوجَعْنِي and حَلْقِي بْيُوجَعْنِي."
          ),
          choice(
            "t2c",
            "صَحِّيت خُويَا، رَاسِي يْضُرْنِي بَزَّاف الْيُوم وَعَنْدِي السْخَانَة.",
            "sa77it khouya, raasi yDorni bizzaaf il-yoom w 3andi is-skhaana.",
            "Thanks bro, my head hurts a lot today and I have a fever. (Algerian)",
            false,
            "Algerian leak! Switch back to Shami بْيُوجَعْنِي, حَرَارَة, and كْتِير."
          ),
        ]
      ),
      npc(
        "t3",
        "Pharmacist",
        "سَلَامْتَك مَا تْشُوف شَرّ! عِنْدَك حَسَاسِيِّة مِن أَيّ دَوَا؟",
        "salaamtak ma tshoof sharr! 3andak 7asaasiyye min ayy dawa?",
        "Get well soon, may you see no harm! Do you have an allergy to any medicine?"
      ),
      userTurn(
        "t4",
        "اللَّه يْسَلِّمَك! لَأ، مَا عِنْدِي حَسَاسِيِّة. أَدِّيش سِعْر هَاد الدَّوَا؟",
        "alla ysallimak! la2, ma 3andi 7asaasiyye. 2addeesh si3r haad id-dawa?",
        "God keep you safe! No, no allergy. How much is this medicine?",
        [
          choice(
            "t4a",
            "اللَّه يْسَلِّمَك! لَأ، مَا عِنْدِي حَسَاسِيِّة. أَدِّيش سِعْر هَاد الدَّوَا؟",
            "alla ysallimak! la2, ma 3andi 7asaasiyye. 2addeesh si3r haad id-dawa?",
            "God keep you safe! No, no allergy. How much is this medicine?",
            true,
            "Nailed the echo سَلَامْتَك → اللَّه يْسَلِّمَك, plus هَاد الدَّوَا with definite article!"
          ),
          choice(
            "t4b",
            "مَعْلِش يَا دُكْتُور، أَدِّيش سِعْر هَاد دَوَا عَشَان أَشْتَرِيه هَلَّق؟",
            "ma3lish ya duktoor, 2addeesh si3r haad dawa 3ashaan ashtareeh halla2?",
            "Excuse me doctor, how much is this medicine so I can buy it now? (missing إِلْـ)",
            false,
            "Tiny grammar slip: always keep إِلْـ after هَاد when pointing to a specific noun (هَاد الدَّوَا)."
          ),
          choice(
            "t4c",
            "عَقْبَال عِنْدَك! لَأ مِش عِنْدِي.",
            "3u2baal 3andak! la2 mish 3andi.",
            "Same to you (wedding blessing)! No I don't have.",
            false,
            "Whoa! عَقْبَال عِنْدَك is for weddings/good news — never wish illness onto the pharmacist!"
          ),
        ]
      ),
      npc(
        "t5",
        "Pharmacist",
        "رْخِيص، مِش غَالِي! تْفَضَّل الْكِيس. بْتِدْفَع بِطَاقَة وَلَّا كَاش؟",
        "rkheeS, mish ghaali! tfaDDal il-kees. btidfa3 biTaa2a walla kaash?",
        "It's cheap, not expensive! Here's the bag. Paying by card or cash?"
      ),
      userTurn(
        "t6",
        "بِطَاقَة لَوْ سَمَحْت. شُكْراً كْتِير يَا دُكْتُور، خَاطْرَك!",
        "biTaa2a law sama7t. shukran kteer ya duktoor, khaaTrak!",
        "By card please. Thank you very much doctor, excuse me / goodbye!",
        [
          choice(
            "t6a",
            "بِطَاقَة لَوْ سَمَحْت. شُكْراً كْتِير يَا دُكْتُور، خَاطْرَك!",
            "biTaa2a law sama7t. shukran kteer ya duktoor, khaaTrak!",
            "By card please. Thank you very much doctor, excuse me / goodbye!",
            true,
            "Classy Levantine departure — خَاطْرَك gets answered by مَعَ السَّلَامِة / اللَّه مَعَك!"
          ),
          choice(
            "t6b",
            "نَعِيماً يَا دُكْتُور! أَلْف مَبْرُوك، تِشْرَب شَاي سُخْن كَمَان.",
            "na3eeman ya duktoor! alf mabrook, tishrab shaay sukhn kamaan.",
            "Enjoy your shower/haircut doctor! Congrats, drink hot tea too.",
            false,
            "Wrong social blessings — save نَعِيماً for haircuts/showers and مَبْرُوك for celebrations."
          ),
          choice(
            "t6c",
            "أُرِيدُ أَنْ أَدْفَعَ بِالْبِطَاقَةِ الْمَصْرِفِيَّةِ مِنْ فَضْلِكَ.",
            "ureedu an adfa3a bil-biTaaqa al-maSrafiyya min faDlika.",
            "I want to pay by bank card, please. (Fusha)",
            false,
            "Fusha leak! Simply say بِطَاقَة لَوْ سَمَحْت or بِدِّي ادْفَع بِطَاقَة."
          ),
        ]
      ),
      npc(
        "t7",
        "Pharmacist",
        "مَعَ السَّلَامِة! سَلَامْتَك وَاشْرَب شَاي سُخْن!",
        "ma3 is-salaame! salaamtak w ishrab shaay sukhn!",
        "Goodbye! Get well soon and drink hot tea!"
      ),
    ],
  },
  {
    id: "shami-sc11",
    dialectId: "shami",
    unitId: "shami-u03",
    slug: "daily-routine-catchup",
    title: "Daily Routine Catch-Up (ب- vs عَم)",
    setting: "A quick voice call with a friend during your morning break",
    difficulty: 1,
    objective: "Switch cleanly between habitual ب- actions, right-now عَم progressive, and time anchors.",
    roleplayPrompt: "Keep it rhythmic and conversational: use عَم for right now and ب- for habits.",
    vocabFocus: ["عَم", "هَلَّق", "كِلّ يُوم", "الصُّبْح", "بَكِّير", "بِشْتِغِل"],
    sortOrder: 11,
    turns: [
      npc(
        "t1",
        "Omar",
        "أَلُو! شُو عَم تِعْمِل هَلَّق؟",
        "alu! shu 3am ti3mil halla2?",
        "Hey! What are you doing right now?",
        "Use عَم for an action happening right now!"
      ),
      userTurn(
        "t2",
        "عَم بَشْرَب قَهْوَة وَعَم بِشْتِغِل شْوَيّ.",
        "3am bashrab 2ahwe w 3am bishtighil shwayy.",
        "I'm drinking coffee and working a little right now.",
        [
          choice(
            "t2a",
            "عَم بَشْرَب قَهْوَة وَعَم بِشْتِغِل شْوَيّ.",
            "3am bashrab 2ahwe w 3am bishtighil shwayy.",
            "I'm drinking coffee and working a little right now.",
            true,
            "Spot-on عَم progressive! Sounds 100% like Beirut, Damascus, or Amman.",
            "t3"
          ),
          choice(
            "t2b",
            "وَلَّه رَانِي نَشْرَب قَهْوَة وَنَخْدَم شْوِيَّة دُرْك.",
            "walla raani nashrab 9ahwa w nakhdam shwiyya durk.",
            "Honestly I'm drinking coffee and working a bit now. (Algerian)",
            false,
            "Algerian leak! Swap رَانِي نـ and دُرْك for Shami عَم بَشْرَب and هَلَّق.",
            "t2_rec"
          ),
          choice(
            "t2c",
            "شْرِبْت قَهْوَة مْبَارِح الصُّبْح قْبَل مَا رِحْت عَ الشُّغِل.",
            "shribt 2ahwe mbaari7 iS-Sub7 2abl ma ri7t 3ash-shughil.",
            "I drank coffee yesterday morning before going to work.",
            false,
            "Omar asked about right now (هَلَّق) — use عَم instead of past tense.",
            "t2_rec"
          ),
        ]
      ),
      npc(
        "t2_rec",
        "Omar",
        "أَهَا، يَعْنِي عَم بْتِشْرَب قَهْوَة هَلَّق! صَحَّتِين.",
        "aha, ya3ni 3am btishrab 2ahwe halla2! sa77teen.",
        "Aha, so you're drinking coffee right now! Enjoy."
      ),
      npc(
        "t3",
        "Omar",
        "بْتِشْرَب قَهْوَة كِلّ يُوم الصُّبْح؟",
        "btishrab 2ahwe kill yoom iS-Sub7?",
        "Do you drink coffee every morning?"
      ),
      userTurn(
        "t4",
        "إِي، دَايْماً بَشْرَب قَهْوَة الصُّبْح، وَبَفِيق بَكِّير.",
        "ee, daayman bashrab 2ahwe iS-Sub7, w bafee2 bakkeer.",
        "Yes, I always drink coffee in the morning, and I wake up early.",
        [
          choice(
            "t4a",
            "إِي، دَايْماً بَشْرَب قَهْوَة الصُّبْح، وَبَفِيق بَكِّير.",
            "ee, daayman bashrab 2ahwe iS-Sub7, w bafee2 bakkeer.",
            "Yes, I always drink coffee in the morning, and I wake up early.",
            true,
            "Flawless habitual ب- verbs paired with دَايْماً and بَكِّير!",
            "t5"
          ),
          choice(
            "t4b",
            "إِي، أَنَا بِدِّي بَشْرَب قَهْوَة كِلّ يُوم الصُّبْح بَكِّير.",
            "ee, ana biddi bashrab 2ahwe kill yoom iS-Sub7 bakkeer.",
            "Yes, I want I-drink coffee every day early in the morning.",
            false,
            "Don't stack بـ after بِدِّي — and for a daily habit, just use بَشْرَب!",
            "t4_rec"
          ),
          choice(
            "t4c",
            "لَأ، أَنَا بُكْرَا الصُّبْح مَا بَفْهَم الْقَهْوَة.",
            "la2, ana bukra iS-Sub7 ma bafham il-2ahwe.",
            "No, tomorrow morning I don't understand coffee.",
            false,
            "Doesn't answer whether you drink coffee every morning.",
            "t4_rec"
          ),
        ]
      ),
      npc(
        "t4_rec",
        "Omar",
        "مْنِيح، أَنَا كَمَان دَايْماً بَشْرَب قَهْوَة بَكِّير.",
        "mnee7, ana kamaan daayman bashrab 2ahwe bakkeer.",
        "Nice, I also always drink coffee early."
      ),
      npc(
        "t5",
        "Omar",
        "تَمَام، إِيمْتَى بْتِطْلَع الْمَسَا؟",
        "tamaam, eemta btiTla3 il-masa?",
        "Cool, when do you head out in the evening?"
      ),
      userTurn(
        "t6",
        "لِسَّا مَا بَعْرِف، بَسّ الْمَسَا بْشُوفَك!",
        "lissa ma ba3rif, bas il-masa bshoofak!",
        "I don't know yet, but I'll see you in the evening!",
        [
          choice(
            "t6a",
            "لِسَّا مَا بَعْرِف، بَسّ الْمَسَا بْشُوفَك!",
            "lissa ma ba3rif, bas il-masa bshoofak!",
            "I don't know yet, but I'll see you in the evening!",
            true,
            "Natural rhythm combining لِسَّا, مَا بَعْرِف, and بْشُوفَك!",
            "t7"
          ),
          choice(
            "t6b",
            "مِش بَعْرِف، مَعَ السَّلَامِة.",
            "mish ba3rif, ma3 is-salaame.",
            "Not I-know, bye.",
            false,
            "Negate ب- verbs strictly with مَا (مَا بَعْرِف), never مِش.",
            "t7"
          ),
        ]
      ),
      npc(
        "t7",
        "Omar",
        "اتَّفَقْنَا! بْشُوفَك الْمَسَا، يَعْطِيك الْعَافْيِة.",
        "ittafa2na! bshoofak il-masa, ya3Teek il-3aafye.",
        "Deal! See you this evening, take care."
      ),
    ],
  },
  {
    id: "shami-sc12",
    dialectId: "shami",
    unitId: "shami-u07",
    slug: "showing-your-apartment-city",
    title: "Showing a Friend Your Apartment",
    setting: "Your new apartment after a busy workday",
    difficulty: 2,
    objective: "Name rooms and furniture, explain your work schedule, and plan a time after work.",
    roleplayPrompt: "Welcome your friend inside, point out the rooms, and suggest hanging out after work.",
    vocabFocus: ["غُرْفِة", "مَطْبَخ", "صَالُون", "مَكْتَب", "فَاضِي", "مَشْغُول"],
    sortOrder: 12,
    turns: [
      npc(
        "t1",
        "Dina",
        "مَبْرُوك عَ الْبَيْت الْجْدِيد! كْتِير حِلُو، فِيه بَلْكُون؟",
        "mabrook 3al-bayt il-jdeed! kteer 7ilu, fee balkoon?",
        "Congrats on the new place! It's really nice, is there a balcony?"
      ),
      userTurn(
        "t2",
        "اللَّه يْبَارِك فِيكِي! إِي، فِيه بَلْكُون جَنْب الصَّالُون، وَالْمَطْبَخ هُون.",
        "alla ybaarik feeki! ee, fee balkoon janb iS-Saaloon, wil-maTbakh hoon.",
        "Thanks (echo)! Yes, there's a balcony next to the living room, and the kitchen is here.",
        [
          choice(
            "t2a",
            "اللَّه يْبَارِك فِيكِي! إِي، فِيه بَلْكُون جَنْب الصَّالُون، وَالْمَطْبَخ هُون.",
            "alla ybaarik feeki! ee, fee balkoon janb iS-Saaloon, wil-maTbakh hoon.",
            "Thanks (echo)! Yes, there's a balcony next to the living room, and the kitchen is here.",
            true,
            "Smooth! You echoed مَبْرُوك with feminine اللَّه يْبَارِك فِيكِي and used crisp home vocab.",
            "t3"
          ),
          choice(
            "t2b",
            "شُكْراً كْتِير، هُنَاكَ غُرْفَةٌ كَبِيرَةٌ وَمَطْبَخٌ جَمِيلٌ فِي الْبَيْتِ الْجَدِيدِ.",
            "shukran kteer, hunaaka ghurfatun kabeeratun wa maTbakhun jameelun fil-bayt il-jadeed.",
            "Thanks a lot, there is a big room and a nice kitchen in the new house. (Fusha)",
            false,
            "Too stiff! Use فِيه and echo مَبْرُوك with اللَّه يْبَارِك فِيكِي.",
            "t2_rec"
          ),
          choice(
            "t2c",
            "لَأ، التَّخْت فِي الْحَمَّام.",
            "la2, it-takht fil-7ammaam.",
            "No, the bed is in the bathroom.",
            false,
            "Whoa, a bed in the bathroom? Stick to الصَّالُون and الْمَطْبَخ!",
            "t2_rec"
          ),
        ]
      ),
      npc(
        "t2_rec",
        "Dina",
        "يَا سَلَام، الْبَيْت مْرَتَّب وَمُرِيح كْتِير!",
        "ya salaam, il-bayt mrattab w muree7 kteer!",
        "Awesome, the place is really neat and cozy!"
      ),
      npc(
        "t3",
        "Dina",
        "بْتِشْتِغِل مِن هُون وَلَّا بْتِطْلَع عَ الْمَكْتَب؟",
        "btishtighil min hoon walla btiTla3 3al-maktab?",
        "Do you work from here or head out to the office?"
      ),
      userTurn(
        "t4",
        "بَطْلَع عَ الْمَكْتَب الصُّبْح، بَسّ بَعْد الشُّغِل بْرْتَاح بِالصَّالُون.",
        "baTla3 3al-maktab iS-Sub7, bas ba3d ish-shughil bartaa7 biS-Saaloon.",
        "I head to the office in the morning, but after work I relax in the living room.",
        [
          choice(
            "t4a",
            "بَطْلَع عَ الْمَكْتَب الصُّبْح، بَسّ بَعْد الشُّغِل بْرْتَاح بِالصَّالُون.",
            "baTla3 3al-maktab iS-Sub7, bas ba3d ish-shughil bartaa7 biS-Saaloon.",
            "I head to the office in the morning, but after work I relax in the living room.",
            true,
            "Pure Levantine rhythm using عَ الْمَكْتَب, بَعْد الشُّغِل, and reflexive بْرْتَاح!",
            "t5"
          ),
          choice(
            "t4b",
            "أَذْهَبُ إِلَى الْمَكْتَبِ فِي الصَّبَاحِ ثُمَّ أَسْتَرِيحُ فِي الْبَيْتِ.",
            "adhhabu ila l-maktabi fiS-Sabaa7 thumma astaree7u fil-bayt.",
            "I go to the office in the morning then I rest at home. (Fusha)",
            false,
            "Swap أَذْهَبُ إِلَى for natural spoken بَطْلَع عَ / بْرُوح عَ.",
            "t5"
          ),
        ]
      ),
      npc(
        "t5",
        "Dina",
        "فَاضِي بُكْرَا بَعْد الضُّهُر؟ نْطْبُخ سَوَا بِمَطْبَخَك الْجْدِيد!",
        "faaDi bukra ba3d iD-Duhr? nTbukh sawa bmaTbakhak il-jdeed!",
        "Free tomorrow afternoon? Let's cook together in your new kitchen!"
      ),
      userTurn(
        "t6",
        "أَكِيد، خَلِّينَا بَعْد الشُّغِل! بُكْرَا مِش مَشْغُول.",
        "akeed, khalleena ba3d ish-shughil! bukra mish mashghool.",
        "Sure, let's make it after work! Tomorrow I'm not busy.",
        [
          choice(
            "t6a",
            "أَكِيد، خَلِّينَا بَعْد الشُّغِل! بُكْرَا مِش مَشْغُول.",
            "akeed, khalleena ba3d ish-shughil! bukra mish mashghool.",
            "Sure, let's make it after work! Tomorrow I'm not busy.",
            true,
            "Nailed the schedule phrase خَلِّينَا بَعْد الشُّغِل plus clean مِش before adjective مَشْغُول!",
            "t7"
          ),
          choice(
            "t6b",
            "مَا مَشْغُول بُكْرَا، بَسّ مَا عِنْدِي وَقْت نْطْبُخ سَوَا بِالْمَطْبَخ.",
            "ma mashghool bukra, bas ma 3andi wa2t nTbukh sawa bil-maTbakh.",
            "Not busy tomorrow (wrong مَا), but I have no time to cook together in the kitchen.",
            false,
            "Use مِش before adjectives (مِش مَشْغُول) — and that contradicts 'I have no time'!",
            "t7"
          ),
        ]
      ),
      npc(
        "t7",
        "Dina",
        "مُمْتَاز! بَجِيب خُبِز وَجِبْنِة مَعِي.",
        "mumtaaz! bajeeb khubiz w jibne ma3i.",
        "Awesome! I'll bring bread and cheese with me."
      ),
    ],
  },
  {
    id: "shami-sc13",
    dialectId: "shami",
    unitId: "shami-u15",
    slug: "airport-arrival-hotel-checkin",
    title: "Airport Arrival & Hotel Check-In",
    setting: "Late evening arrival in Amman with a missing suitcase",
    difficulty: 3,
    objective: "Present your passport and booking, report a lost bag clearly, and ask for help.",
    roleplayPrompt: "Stay calm and clear at the hotel desk using جَوَاز سَفَر, حَجْز, شَنْتَايَة, and ضَيَّعْت.",
    vocabFocus: ["جَوَاز سَفَر", "حَجْز", "مَطَار", "شَنْتَايَة", "ضَيَّعْت", "فُنْدُق"],
    sortOrder: 13,
    turns: [
      npc(
        "t1",
        "Receptionist",
        "أَهْلَا وَسَهْلَا بِالْفُنْدُق! مُمْكِن جَوَاز السَّفَر لَوْ سَمَحْت؟",
        "ahla w sahla bil-fundu2! mumkin jawaaz is-safar law sama7t?",
        "Welcome to the hotel! Could I see your passport, please?"
      ),
      userTurn(
        "t2",
        "أَهْلَا فِيك! تْفَضَّل، هَاد جَوَاز سَفَرِي، وَعِنْدِي حَجْز بِاسْم كُولِين.",
        "ahla feek! tfaDDal, haad jawaaz safari, w 3andi 7ajz b-ism Colin.",
        "Hello! Here you go, this is my passport, and I have a reservation under Colin.",
        [
          choice(
            "t2a",
            "أَهْلَا فِيك! تْفَضَّل، هَاد جَوَاز سَفَرِي، وَعِنْدِي حَجْز بِاسْم كُولِين.",
            "ahla feek! tfaDDal, haad jawaaz safari, w 3andi 7ajz b-ism Colin.",
            "Hello! Here you go, this is my passport, and I have a reservation under Colin.",
            true,
            "Textbook check-in! Echoed أَهْلَا وَسَهْلَا with أَهْلَا فِيك + crisp جَوَاز سَفَرِي & حَجْز.",
            "t3"
          ),
          choice(
            "t2b",
            "السَّلَام عَلَيْكُم، لَدَيَّ حَجْزٌ بِاسْمِي وَهَذَا جَوَازُ السَّفَرِ تَفَضَّلْ.",
            "as-salaamu 3alaykum, ladayya 7ajzun b-ismi wa haadha jawaaz is-safar tafaDDal.",
            "Peace be upon you, I have a reservation under my name and here is the passport. (Fusha)",
            false,
            "Switch formal لَدَيَّ to spoken عِنْدِي!",
            "t2_rec"
          ),
          choice(
            "t2c",
            "سَلَام خُويَا، الْبَاسْبُور تَاعِي هَاوَا وَعَنْدِي رِيزِيرْفَاسْيُون.",
            "salaam khouya, il-baasboor taa3i haawa w 3andi reezerfaasyoon.",
            "Peace bro, here's my passport and I have a reservation. (Algerian)",
            false,
            "Algerian leak! Shami uses جَوَاز سَفَرِي and تَبَعِي (not تَاعِي).",
            "t2_rec"
          ),
        ]
      ),
      npc(
        "t2_rec",
        "Receptionist",
        "تَمَام، لَقِيت الْحَجْز تَبَعَك! غُرْفْتَك مَوْجُودِة.",
        "tamaam, la2eet il-7ajz taba3ak! ghurftak mawjoode.",
        "All good, I found your reservation! Your room is ready."
      ),
      npc(
        "t3",
        "Receptionist",
        "كِيف كَانَت الرِّحْلِة مِن أَلْمَانْيَا؟ كُلّ إِشِي تَمَام؟",
        "keef kaanat ir-ri7le min almaanya? kill ishi tamaam?",
        "How was the flight from Germany? Everything okay?"
      ),
      userTurn(
        "t4",
        "آسِف، ضَيَّعْت الشَّنْتَايَة بِالْمَطَار! فِينَك تْسَاعِدْنِي أَحْكِي مَع الْمُدِير؟",
        "aasif, Dayya3t ish-shantaaye bil-maTaar! feenak tsaa3idni a7ki ma3 il-mudeer?",
        "Sorry, I lost my suitcase at the airport! Can you help me talk to the manager?",
        [
          choice(
            "t4a",
            "آسِف، ضَيَّعْت الشَّنْتَايَة بِالْمَطَار! فِينَك تْسَاعِدْنِي أَحْكِي مَع الْمُدِير؟",
            "aasif, Dayya3t ish-shantaaye bil-maTaar! feenak tsaa3idni a7ki ma3 il-mudeer?",
            "Sorry, I lost my suitcase at the airport! Can you help me talk to the manager?",
            true,
            "Calm, crystal-clear, and completely natural urban Levantine!",
            "t5"
          ),
          choice(
            "t4b",
            "سْمَحْلِي خُويَا، وَذَّرْت السُّوفِيت تَاعِي بِالْمَطَار، تْقَدْر تْعَاوِنِّي دُرْك؟",
            "sma7li khouya, waddart is-sooveet taa3i bil-maTaar, t2edr t3aawinni durk?",
            "Excuse me bro, I lost my bag at the airport, can you help me now? (Algerian)",
            false,
            "Algerian leak! Use ضَيَّعْت (lost), الشَّنْتَايَة (suitcase), and تْسَاعِدْنِي (help me).",
            "t4_rec"
          ),
        ]
      ),
      npc(
        "t4_rec",
        "Receptionist",
        "يَا حَرَام! ضَيَّعْت الشَّنْتَايَة؟ وَلَا تِقْلَق، هَلَّق بْسَاعِدَك.",
        "ya 7araam! Dayya3t ish-shantaaye? wala ti2la2, halla2 bsaa3dak.",
        "Oh no! You lost the bag? Don't worry, I'll help you right now."
      ),
      npc(
        "t5",
        "Receptionist",
        "هَلَّق بِرِنّ عَ الْمَطَار. شُو لَوْن الشَّنْتَايَة؟",
        "halla2 brinn 3al-maTaar. shu loon ish-shantaaye?",
        "I'll call the airport right now. What color is the suitcase?"
      ),
      userTurn(
        "t6",
        "سُودَا وَكْبِيرِة! يَسْلَمُو كْتِير عَ الْمُسَاعَدِة، وَإِذَا لَزَمْ بْرِنّ عَ الشُّرْطَة كَمَان.",
        "sooda w kbeere! yislamu kteer 3al-musaa3ade, w iza lazam brinn 3ash-shurTa kamaan.",
        "Black and big! Thank you so much for the help, and if needed I'll call the police too.",
        [
          choice(
            "t6a",
            "سُودَا وَكْبِيرِة! يَسْلَمُو كْتِير عَ الْمُسَاعَدِة، وَإِذَا لَزَمْ بْرِنّ عَ الشُّرْطَة كَمَان.",
            "sooda w kbeere! yislamu kteer 3al-musaa3ade, w iza lazam brinn 3ash-shurTa kamaan.",
            "Black and big! Thank you so much for the help, and if needed I'll call the police too.",
            true,
            "Bonus color-pattern mastery! Feminine شَنْتَايَة takes سُودَا (not أَسْوَدِة!) and كْبِيرِة!",
            "t7"
          ),
          choice(
            "t6b",
            "أَسْوَدِة وَكْبِير! يَسْلَمُو كْتِير عَ الْمُسَاعَدِة، بْسُرْعَة بْرِنّ عَ الشُّرْطَة كَمَان.",
            "aswade w kbeer! yislamu kteer 3al-musaa3ade, bsur3a brinn 3ash-shurTa kamaan.",
            "Black (wrong form) and big (m)! Thanks a lot for the help, I'll quickly call the police too.",
            false,
            "Remember the color pattern أَفْعَل → فَعْلَا: feminine of أَسْوَد is سُودَا, and شَنْتَايَة is feminine!",
            "t7"
          ),
        ]
      ),
      npc(
        "t7",
        "Receptionist",
        "تَمَام، هَلَّق بْطَمِّنَك، مَا فِيه خَطَر! اتْفَضَّل مِفْتَاح الْغُرْفِة.",
        "tamaam, halla2 bTamminak, ma fee khaTar! tfaDDal miftaa7 il-ghurfe.",
        "Got it, I'll update you right away, no danger! Here's your room key."
      ),
    ],
  },
  ...SHAMI_A2_SCENARIOS,
];
