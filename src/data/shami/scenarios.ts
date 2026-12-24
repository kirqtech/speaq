import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";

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
        "مَرْحَبَا! صَبَاح الْخِير، هَاد الْمَكَان فَاضِي؟",
        "mar7aba! Sabaa7 il-kheer, haad il-makaan faaDi?",
        "Hi! Good morning, is this spot free?",
        "Match the morning greeting echo!"
      ),
      userTurn(
        "t2",
        "صَبَاح النُّور! إِي تْفَضَّلِي.",
        "Sabaa7 in-noor! ee tfaDDali.",
        "Good morning! Yes, go ahead.",
        [
          choice(
            "t2a",
            "صَبَاح النُّور! إِي تْفَضَّلِي.",
            "Sabaa7 in-noor! ee tfaDDali.",
            "Good morning! Yes, please go ahead (f).",
            true,
            "Spot on — you returned the exact mirror greeting (صَبَاح النُّور) and used feminine تْفَضَّلِي for Layla."
          ),
          choice(
            "t2b",
            "صَبَاح الْخِير! نَعَمْ تَفَضَّلْ.",
            "Sabaa7 il-kheer! na3am tafaDDal.",
            "Good morning! Yes, go ahead (m).",
            false,
            "Two slips: return صَبَاح الْخِير with صَبَاح النُّور, and use feminine تْفَضَّلِي with Layla (plus إِي instead of formal نَعَم)."
          ),
          choice(
            "t2c",
            "تَمَام، الْحَمْدُ لِلَّه، شُكْراً.",
            "tamaam, il-7amdu lillaah, shukran.",
            "Fine, thank God, thanks.",
            false,
            "That answers 'how are you?', not 'is this seat free?'."
          ),
        ]
      ),
      npc(
        "t3",
        "Layla",
        "يَسْلَمُو! أَنَا لَيْلَى، وَإِنْتَ شُو اسْمَك؟",
        "yislamu! ana Layla, w enta shu ismak?",
        "Thanks! I'm Layla, and what's your name?"
      ),
      userTurn(
        "t4",
        "أَنَا كُولِين، تْشَرَّفْنَا! كِيفِك الْيُوم؟",
        "ana Colin, tsharrafna! keefik il-yoom?",
        "I'm Colin, nice to meet you! How are you today (f)?",
        [
          choice(
            "t4a",
            "أَنَا كُولِين، تْشَرَّفْنَا! كِيفِك الْيُوم؟",
            "ana Colin, tsharrafna! keefik il-yoom?",
            "I'm Colin, nice to meet you! How are you today (f)?",
            true,
            "Natural and accurate — تْشَرَّفْنَا works with everyone, and feminine كِيفِك nails the gender."
          ),
          choice(
            "t4b",
            "اسْمِي كُولِين. كَيْفَ حَالُكِ؟",
            "ismi Colin. kayfa 7aaluki?",
            "My name is Colin. How are you? (Fusha)",
            false,
            "Fusha leak! كَيْفَ حَالُكِ sounds textbook-stiff in a coworking space; always say كِيفِك؟."
          ),
          choice(
            "t4c",
            "أَنَا كُولِين، كِيفَك الْيُوم؟",
            "ana Colin, keefak il-yoom?",
            "I'm Colin, how are you today (m)?",
            false,
            "Close! كِيفَك is masculine — switch the vowel to feminine كِيفِك (-ik) when speaking to Layla."
          ),
        ]
      ),
      npc(
        "t5",
        "Layla",
        "تَمَام الْحَمْدُ لِلَّه! مَا شَاءَ اللَّه عَرَبِيَّتَك حِلْوِة، مِن وِين إِنْتَ وَشُو بْتِشْتِغِل؟",
        "tamaam il-7amdu lillaah! ma shaa alla 3arabiyyatak 7ilwe, min ween enta w shu btishtighil?",
        "All good, thank God! Your Arabic is lovely, where are you from and what do you do?",
        "Too fast? Use a Shami repair phrase!"
      ),
      userTurn(
        "t6",
        "يَسْلَمُو! بَسّ شْوَيّ شْوَيّ، مُمْكِن تْعِيدِي؟",
        "yislamu! bas shwayy shwayy, mumkin t3eedi?",
        "Thanks! Just slowly please, can you repeat (f)?",
        [
          choice(
            "t6a",
            "يَسْلَمُو! بَسّ شْوَيّ شْوَيّ، مُمْكِن تْعِيدِي؟",
            "yislamu! bas shwayy shwayy, mumkin t3eedi?",
            "Thanks! Just a bit slower, can you repeat (f)?",
            true,
            "Textbook Levantine repair: warm compliment catch + شْوَيّ شْوَيّ + feminine تْعِيدِي."
          ),
          choice(
            "t6b",
            "لَا أَفْهَمُ مَاذَا تَقُولِينَ.",
            "laa afhamu maadhaa taqooleena.",
            "I do not understand what you are saying. (Fusha)",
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
        "أَكِيد، مَا فِيه مُشْكِلِة! بِكُلّ سُرُور، بْنِحْكِي شْوَيّ شْوَيّ.",
        "akeed, ma fee mushkile! bkill suroor, bni7ki shwayy shwayy.",
        "Of course, no problem! Happily, we'll speak slowly."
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
        "يَعْطِيك الْعَافْيِة! أَهْلَا وَسَهْلَا، شُو بِدَّك تِشْرَب؟",
        "ya3Teek il-3aafye! ahla w sahla, shu biddak tishrab?",
        "Hey, welcome! What would you like to drink?"
      ),
      userTurn(
        "t2",
        "اللَّه يْعَافِيك! بِدِّي قَهْوَة وَسَط لَوْ سَمَحْت.",
        "alla y3aafeek! biddi 2ahwe wasaT law sama7t.",
        "And to you! I'd like a medium-sweet coffee, please.",
        [
          choice(
            "t2a",
            "اللَّه يْعَافِيك! بِدِّي قَهْوَة وَسَط لَوْ سَمَحْت.",
            "alla y3aafeek! biddi 2ahwe wasaT law sama7t.",
            "And to you! I'd like a medium-sweet coffee, please.",
            true,
            "Flawless — you echoed يَعْطِيك الْعَافْيِة with اللَّه يْعَافِيك and used pure Shami بِدِّي."
          ),
          choice(
            "t2b",
            "أُرِيدُ قَهْوَةً مِنْ فَضْلِكَ.",
            "ureedu qahwatan min faDlika.",
            "I want a coffee, please. (Fusha)",
            false,
            "Pure Fusha! In a Hamra café always use بِدِّي and لَوْ سَمَحْت."
          ),
          choice(
            "t2c",
            "مَا بِدِّي قَهْوَة وَسَط.",
            "ma biddi 2ahwe wasaT.",
            "I don't want medium coffee.",
            false,
            "Watch the negation — adding مَا flips your order into a refusal!"
          ),
        ]
      ),
      npc(
        "t3",
        "Barista",
        "عَ رَاسِي! بِدَّك إِشِي مَعَ الْقَهْوَة؟ فِيه مَنَاقِيش زَعْتَر طَازَة هَلَّق.",
        "3a raasi! biddak ishi ma3 il-2ahwe? fee manaa2eesh za3tar Taaza halla2.",
        "Right away! Want anything with the coffee? There's fresh zaatar flatbread right now."
      ),
      userTurn(
        "t4",
        "عَظِيم، وَفِيه مَيّ بَارْدِة؟ بَسّ بْلَا سُكَّر زْيَادَة.",
        "3aZeem, w fee mayy baarde? bas bla sukkar zyaade.",
        "Great, and is there cold water? Just no extra sugar.",
        [
          choice(
            "t4a",
            "عَظِيم، وَفِيه مَيّ بَارْدِة؟ بَسّ بْلَا سُكَّر زْيَادَة.",
            "3aZeem, w fee mayy baarde? bas bla sukkar zyaade.",
            "Great, and is there cold water? Just no extra sugar.",
            true,
            "Natural café phrasing — notice feminine agreement on مَيّ بَارْدِة!"
          ),
          choice(
            "t4b",
            "كَايِن مَا بَارِد؟",
            "kaayin ma baarid?",
            "Is there cold water? (Algerian)",
            false,
            "Dialect leak! كَايِن is Algerian Darja — Shami uses فِيه (fee) and feminine بَارْدِة."
          ),
          choice(
            "t4c",
            "مِش عِنْدِي مَيّ بَارِد.",
            "mish 3andi mayy baarid.",
            "I don't have cold water.",
            false,
            "Wrong pseudo-verb and wrong negation (use مَا عِنْدِي, and here you want to ask فِيه)."
          ),
        ]
      ),
      npc(
        "t5",
        "Barista",
        "مَعْلِش، الزَّعْتَر خَلَّص قَبْل شْوَيّ، بَسّ فِيه جِبْنِة. بِيظْبُط مَعَك؟",
        "ma3lish, iz-za3tar khallaS 2abl shwayy, bas fee jibne. byuZbuT ma3ak?",
        "Sorry, zaatar just ran out, but there's cheese. Does that work for you?"
      ),
      userTurn(
        "t6",
        "أَكِيد، مَا فِيه مُشْكِلِة! جِبْنِة تَمَام.",
        "akeed, ma fee mushkile! jibne tamaam.",
        "Sure, no problem! Cheese is great.",
        [
          choice(
            "t6a",
            "أَكِيد، مَا فِيه مُشْكِلِة! جِبْنِة تَمَام.",
            "akeed, ma fee mushkile! jibne tamaam.",
            "Sure, no problem! Cheese is great.",
            true,
            "Warm, idiomatic Shami flexibility — مَا فِيه مُشْكِلِة is a daily staple."
          ),
          choice(
            "t6b",
            "لَا، بِدِّي بْزُور الْجِبْنِة.",
            "la2, biddi bzoor il-jibne.",
            "No, I want cheese seeds.",
            false,
            "Wait — that makes no sense! If cheese works, agree simply with أَكِيد or تَمَام."
          ),
          choice(
            "t6c",
            "لَيْسَ هُنَاكَ مُشْكِلَة.",
            "laysa hunaaka mushkila.",
            "There is no problem. (Fusha)",
            false,
            "Replace Fusha لَيْسَ هُنَاكَ with crisp spoken مَا فِيه مُشْكِلِة."
          ),
        ]
      ),
      npc(
        "t7",
        "Barista",
        "تْفَضَّل، صَحَّتِين وَهَنَا! الْحِسَاب بِالْكَاش أَوْ بِطَاقَة؟",
        "tfaDDal, sa77teen w hana! il-7saab bil-kaash aw biTaa2a?",
        "Here you go, enjoy! Cash or card for the bill?"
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
            "أَذْهَبُ إِلَى الشَّارِعِ. كَمِ السِّعْرُ؟",
            "adhhabu ila sh-shaari3. kam is-si3ru?",
            "I am going to the street. What is the price? (Fusha)",
            false,
            "Sounds like a news broadcast — drivers expect عَ + place and أَدِّيش الْأُجْرَة؟."
          ),
          choice(
            "t2c",
            "شْحَال لَبْسَك الْيُوم؟",
            "sh7aal labsak il-yoom?",
            "How much is your outfit? (Algerian)",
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
            "Crystal-clear directions using authentic Shami دُغْرِي and لِفّ يَمِين."
          ),
          choice(
            "t4b",
            "رُوح قَرِيب، بَعْد الْأَكِل.",
            "roo7 2areeb, ba3d il-akil.",
            "Go near, after the food.",
            false,
            "Wrong words — you need دُغْرِي (straight) and مَفْرَق (junction)."
          ),
          choice(
            "t4c",
            "مَا بِدِّي رُوح، هُون.",
            "ma biddi roo7, hoon.",
            "I don't want to go, here.",
            false,
            "Too vague and contradictory right after saying you want directions past the light."
          ),
        ]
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
            "قَفْ هُنَا مِنْ فَضْلِكَ.",
            "qif huna min faDlika.",
            "Halt here, please. (Fusha)",
            false,
            "Way too stiff — use وَقِّف هُون."
          ),
          choice(
            "t6c",
            "لَا تْوَقِّف! خَلِّينَا دُغْرِي.",
            "la twa22if! khalleena dughri.",
            "Don't stop! Keep going straight.",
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
            "شُكْراً، أَنَا جُوعَان بَسّ الْأَكِل قَدِيم.",
            "shukran, ana joo3aan bas il-akil 2adeem.",
            "Thanks, I'm hungry but the food is old.",
            false,
            "Calling a host's dinner قَدِيم (old) is a social disaster!"
          ),
          choice(
            "t2c",
            "هَاتِي الْحِسَاب لَوْ سَمَحْتِي.",
            "haati il-7saab law sama7ti.",
            "Bring the bill, please.",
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
            "مَشِي، طَعْمُهُ لَذِيذٌ جِدّاً.",
            "mashi, Ta3muhu ladheedhun jiddan.",
            "Okay, its taste is very delicious. (Fusha)",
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
            "لَأ خَلَاص، مَا بِدِّي أَكْثَر.",
            "la2 khalaaS, ma biddi akthar.",
            "No enough, I don't want more.",
            false,
            "A bit abrupt in a Levantine family home without praising the food or softening the refusal."
          ),
          choice(
            "t6c",
            "أَنَا جُوعَان كْتِير، هَاتِي!",
            "ana joo3aan kteer, haati!",
            "I'm really hungry, give it!",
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
            "عِنْدِي أُخْت زْغِير، وَالْأَبِي هُنَاك.",
            "3andi ukht zgheer, wil-abi hunaak.",
            "I have a small (m) sister, and the-my-dad there.",
            false,
            "Two classic traps: أُخْت needs feminine زْغِيرِة, and never add إِلْـ onto a possessed noun (أَبِي, never الْأَبِي)."
          ),
          choice(
            "t2c",
            "لَيْسَ عِنْدِي أُسْرَة هُنَا.",
            "laysa 3indi usra huna.",
            "I do not have family here. (Fusha)",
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
            "الطُّومُوبِيل تَاعِي!",
            "iT-Toomoobeel taa3i!",
            "The car is mine! (Algerian)",
            false,
            "Algerian leak! Both الطُّومُوبِيل and تَاعِي are Maghrebi — in Shami say السَّيَّارَة تَبَعِي."
          ),
          choice(
            "t4c",
            "آه، سَيَّارَة تَبَعِي.",
            "aah, sayyaara taba3i.",
            "Yeah, car of mine.",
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
            "لَأ، هُوَّ بَيْتِي كْبِير.",
            "la2, huwwe bayti kbeer.",
            "No, he is my big house.",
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
            "لَمْ آتِ أَمْسِ لِأَنَّنِي كُنْتُ مَشْغُولاً.",
            "lam aati amsi li2annani kuntu mashghoolan.",
            "I did not come yesterday because I was busy. (Fusha)",
            false,
            "Never use لَمْ + verb or أَمْسِ with a friend — use مَا إِجِيت and مْبَارِح."
          ),
          choice(
            "t2c",
            "مَا رُحْتْش بَارِح، سَامِحْنِي.",
            "ma ru7tsh baari7, saami7ni.",
            "I didn't go yesterday, sorry. (Algerian)",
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
            "أَنَا رَاحْت عَ الْمَكْتَب وَشَافْت صَاحْبِي.",
            "ana raa7t 3al-maktab w shaaft Saa7bi.",
            "I went to the office (unshortened vowel error).",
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
            "شُفْت الْفَلَافِل بِسّ مَا فْهِمْتُه.",
            "shuft il-falaafil bas ma fhimto.",
            "I saw the falafel but didn't understand it.",
            false,
            "Funny slip — you 'eat' falafel (أَكَلْنَا), not 'understand' it!"
          ),
          choice(
            "t6c",
            "أَنَا رَايِح بُكْرَا.",
            "ana raayi7 bukra.",
            "I'm going tomorrow.",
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
            "شَبَك يَا نُور؟ شَايْفَك مِش مَبْسُوط.",
            "shabak ya Noor? shaayfak mish mabsooT.",
            "What's wrong (m)? I see you (m) unhappy.",
            false,
            "Watch gender endings! Nour is female, so use شَبِك, شَايْفِك, and مَبْسُوطَة."
          ),
          choice(
            "t2c",
            "مَاذَا حَدَثَ مَعَكِ؟",
            "maadhaa 7adatha ma3aki?",
            "What happened with you? (Fusha)",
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
            "أَنَا مِش عَارِف وَمُعَصِّب كَمَان.",
            "ana mish 3aarif w mu3aSSib kamaan.",
            "I don't know and I'm stressed out too.",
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
            "لَا، رَايْحَة مَعِي إِنْتِي.",
            "la2, raay7a ma3i enti.",
            "No, you (f) are going with me.",
            false,
            "Sounds confusing/bossy right after agreeing to help!"
          ),
          choice(
            "t6c",
            "مَعَ السَّلَامِة، عَم بْشْرَب قَهْوَة.",
            "ma3 is-salaame, 3am bashrab 2ahwe.",
            "Bye, I'm drinking coffee.",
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
            "لَأ، سَوْفَ لَا أَذْهَبُ.",
            "la2, sawfa laa adhhabu.",
            "No, I shall not go. (Fusha)",
            false,
            "Double miss: blunt refusal AND Fusha سَوْفَ! Use مَا رَح قْدَر / مُرْتَبِط."
          ),
          choice(
            "t2c",
            "رَح بْرُوح مَع الْأَهِل بْسُرْعَة.",
            "ra7 broo7 ma3 il-ahil bsur3a.",
            "I will go (wrong ب after رَح) quickly.",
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
            "الدِّنْيَا السْخَانَة بَزَّاف.",
            "id-dinya is-skhaana bizzaaf.",
            "It's very hot out. (Algerian)",
            false,
            "Algerian leak! Shami uses شُوب (not سْخَانَة) and كْتِير (not بَزَّاف)."
          ),
          choice(
            "t4c",
            "مَعْلِش، الدِّنْيَا زَعْلَانِة.",
            "ma3lish, id-dinya za3laane.",
            "Sorry, the world is upset.",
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
            "أَكِيد، دَايْماً إِنْتَ ادْفَع.",
            "akeed, daayman enta idfa3.",
            "Sure, you always pay.",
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
            "مَعْلِش، عَشَان مَا عِنْدِي قَهْوَة.",
            "ma3lish, 3ashaan ma 3andi 2ahwe.",
            "Sorry, because I have no coffee.",
            false,
            "Wrong context — Maya was asking why you missed her calls."
          ),
          choice(
            "t2c",
            "أَنَا كِنْت نَاسِي بَسّ لَمْ أَرُدّ.",
            "ana kint naasi bas lam arudd.",
            "I had forgotten but I did not reply. (Fusha leak)",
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
            "عَنْجَدّ؟ الَّذِي كَانَ هُنَاكَ جَيِّد.",
            "3anjadd? alladhi kaana hunaaka jayyid.",
            "Really? The one that was there was good. (Fusha)",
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
            "لَأَنّو بِدِّي نُوم هَلَّق، بَاي!",
            "la2inno biddi noom halla2, baay!",
            "Because I want sleep now, bye!",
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
            "عِنْدِي صُدَاعٌ وَأَلَمٌ فِي الْحَلْقِ.",
            "3indi Sudaa3un wa alamun fil-7alqi.",
            "I have a headache and pain in the throat. (Fusha)",
            false,
            "Way too formal for a neighborhood pharmacy — locals say رَاسِي بْيُوجَعْنِي and حَلْقِي بْيُوجَعْنِي."
          ),
          choice(
            "t2c",
            "رَاسِي يْسَطَّر بَزَّاف.",
            "raasi ysaTTar bizzaaf.",
            "My head is pounding hard. (Algerian)",
            false,
            "Algerian leak! Switch back to Shami بْيُوجَعْنِي and كْتِير."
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
            "أَدِّيش سِعْر هَاد دَوَا؟",
            "2addeesh si3r haad dawa?",
            "How much is this medicine? (missing إِلْـ)",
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
            "نَعِيماً! مَبْرُوك!",
            "na3eeman! mabrook!",
            "Enjoy your shower/haircut! Congrats!",
            false,
            "Wrong social blessings — save نَعِيماً for haircuts/showers and مَبْرُوك for celebrations."
          ),
          choice(
            "t6c",
            "أَرِيدُ أَنْ أَدْفَعَ.",
            "areedu an adfa3a.",
            "I want to pay. (Fusha)",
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
];
