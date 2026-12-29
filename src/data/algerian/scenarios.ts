import type { ScenarioTurn, ScenarioTurnChoice, scenarios } from "@/db/schema";
import { stripArabicDiacritics } from "../../lib/arabic/translit";
import { ALGERIAN_A2_SCENARIOS } from "./a2-verbs-scenarios";

type ScenarioInsert = typeof scenarios.$inferInsert;

function c(
  id: string,
  ar: string,
  tr: string,
  en: string,
  isBest: boolean,
  feedback: string,
  nextTurnId?: string
): ScenarioTurnChoice {
  return {
    id,
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    isBest,
    feedback,
    nextTurnId,
  };
}

function npc(
  id: string,
  speakerName: string,
  ar: string,
  tr: string,
  en: string,
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "npc",
    speakerName,
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    hint,
  };
}

function user(
  id: string,
  ar: string,
  tr: string,
  en: string,
  choices: ScenarioTurnChoice[],
  hint?: string
): ScenarioTurn {
  return {
    id,
    speaker: "user",
    speakerName: "You",
    ar,
    plain: stripArabicDiacritics(ar),
    tr,
    en,
    hint,
    choices,
  };
}

export const ALGERIAN_SCENARIOS: ScenarioInsert[] = [
  // 1. Café in Algiers Centre
  {
    id: "algerian-sc01",
    dialectId: "algerian",
    unitId: "algerian-u05",
    slug: "algiers-cafe-order",
    title: "Terrace Café in Algiers Centre",
    setting: "A sunlit sidewalk café near Grande Poste during the mid-morning rush.",
    difficulty: 1,
    objective: "Greet the waiter, order a nouss-nouss and cold water, handle the blessing, and ask for the bill.",
    roleplayPrompt:
      "You are a friendly café waiter in Algiers Centre speaking pure urban Algerian Darja (no Fusha, no Shami).",
    vocabFocus: ["قَهْوَة", "نُصْ نُصْ", "مَا بَارَد", "تْعَيِّش", "بْصَحَّتَك", "لَادِيسْيُون"],
    sortOrder: 6,
    turns: [
      npc("t1", "Serveur", "السَّلَام خُويَا، صَبَاح الْخِير! وَاش تَشْرَب؟", "ssalam khouya, sba7 lkhir! wach techreb?", "Peace brother, good morning! What'll you drink?"),
      user(
        "t2",
        "صَبَاح النُّور، تْعَيِّش وَحْدَة نُصْ نُصْ بْلَا سُكَّر.",
        "sba7 nnour, t3ayyech wa7da nouss nouss bla soukker.",
        "Morning, one half-milk coffee without sugar please.",
        [
          c("c1", "صَبَاح النُّور، تْعَيِّش وَحْدَة نُصْ نُصْ بْلَا سُكَّر.", "sba7 nnour, t3ayyech wa7da nouss nouss bla soukker.", "Morning, one nouss-nouss without sugar please.", true, "Spot on! Feminine وَحْدَة matches قَهْوَة, and تْعَيِّش sounds effortlessly local in Algiers.", "t3"),
          c("c2", "صَبَاح الْخِير خُويَا، جِيبْلِي وَحْدَة قَهْوَة كَحْلَة تْعَيِّش.", "sba7 lkhir khouya, jibli wa7da 9ahwa ka7la t3ayyech.", "Good morning brother, bring me one black coffee please.", false, "Very natural Darja too! Switch to نُصْ نُصْ next if you want half-milk.", "t2_rec"),
          c("c3", "صَبَاح النُّور، أَعْطِينِي قَهْوَة كَحْلَة لَوْ سَمَحْت.", "sba7 nnour, a3Tini 9ahwa ka7la law sama7t.", "Good morning, give me black coffee if you please.", false, "لَوْ سَمَحْت feels stiff/Fusha — switch to تْعَيِّش or يَرْحَم بَابَاك in Algiers cafés.", "t3"),
        ]
      ),
      npc("t2_rec", "Serveur", "وَحْدَة كَحْلَة، مْتْأَكَّد خُويَا وَلَّا تَحَبّ نُصْ نُصْ؟", "wa7da ka7la, mt'ekked khouya wella t7ebb nouss nouss?", "One black coffee, sure brother or do you want half-milk?"),
      user(
        "t2b",
        "سْمَحْلِي، بْدَّلْت رَايِي — وَحْدَة نُصْ نُصْ تْعَيِّش.",
        "sma7li, beddelt rayi — wa7da nouss nouss t3ayyech.",
        "Sorry, I changed my mind — one nouss-nouss please.",
        [
          c("c1", "سْمَحْلِي، بْدَّلْت رَايِي — وَحْدَة نُصْ نُصْ تْعَيِّش.", "sma7li, beddelt rayi — wa7da nouss nouss t3ayyech.", "Sorry, I changed my mind — one nouss-nouss please.", true, "Smooth recovery with Algiers بْدَّلْت رَايِي ('I changed my mind')!", "t3"),
          c("c2", "صَافِي، خَلِّيهَا كَحْلَة بْلَا سُكَّر مَعَ كَاس مَا تْعَيِّش.", "safi, khalliha ka7la bla soukker ma3a kas ma t3ayyech.", "Okay, keep it black without sugar with a glass of water please.", false, "Totally natural too — both work cleanly in Algiers cafés!", "t3"),
        ],
        "Branch follow-up: confirm your coffee order."
      ),
      npc("t3", "Serveur", "حَاضَر! تَحَبّ مْعَاهَا قَارُورَة مَا بَارَد؟", "7aDer! t7ebb m3aha 9aroura ma bared?", "Sure thing! Want a bottle of cold water with it?"),
      user(
        "t4",
        "إِيه تْعَيِّش، مَا بَارَد.",
        "ih t3ayyech, ma bared.",
        "Yes please, cold water.",
        [
          c("c1", "إِيه تْعَيِّش، مَا بَارَد.", "ih t3ayyech, ma bared.", "Yes please, cold water.", true, "Short, authentic Algiers response — إِيه + تْعَيِّش nails it."),
          c("c2", "نَعَم، مَا بَارَد مِنْ فَضْلِك.", "na3am, ma bared men faDlik.", "Yes, cold water please.", false, "نَعَم sounds formal/textbook. Use إِيه and تْعَيِّش (or neutral مِنْ فَضْلَك) instead."),
          c("c3", "لَالَا، مَاكَايْنْش، غِير الْقَهْوَة.", "lala, makaynch, ghir l9ahwa.", "No, nothing, just the coffee.", false, "مَاكَايْنْش means 'there isn't any' — better to say مَا نَسْحَقْش ('I don't need it') if declining."),
        ]
      ),
      npc("t5", "Serveur", "تَفْضَل خُويَا، بْصَحَّتَك!", "tfaDDel khouya, bsa7tek!", "Here you go brother, enjoy!"),
      user(
        "t6",
        "اللَّه يْسَلْمَك، يَعْطِيك الصَّحَّة.",
        "llah yselmek, ya3Tik ssa77a.",
        "God keep you safe, thank you (bless your health).",
        [
          c("c1", "اللَّه يْسَلْمَك، يَعْطِيك الصَّحَّة.", "llah yselmek, ya3Tik ssa77a.", "God keep you safe, thanks a lot.", true, "Textbook Algiers etiquette! The waiter will instantly respect your Darja."),
          c("c2", "صَحِّيت خُويَا، يَعْطِيك الصَّحَّة وَنَهَارَك مَبْرُوك.", "sa77it khouya, ya3Tik ssa77a w nharek mebrouk.", "Thanks brother, bless you and have a blessed day.", false, "Warm and accurate — pairing with يْسَلْمَك is the classic reply to بْصَحَّتَك."),
          c("c3", "عَفْوًا!", "3afwan!", "You're welcome!", false, "Watch out: عَفْوًا means 'you're welcome', not the reply to بْصَحَّتَك."),
        ]
      ),
      npc("t7", "Serveur", "صَافِي، كُلّ شِي مْلِيح؟", "safi, koul chi mli7?", "All set, everything good?"),
      user(
        "t8",
        "بْنِينَة بَزَّاف، شْحَال لَادِيسْيُون تْعَيِّش؟",
        "bnina bezzaf, ch7al ladisyoun t3ayyech?",
        "Super delicious, how much is the bill please?",
        [
          c("c1", "بْنِينَة بَزَّاف، شْحَال لَادِيسْيُون تْعَيِّش؟", "bnina bezzaf, ch7al ladisyoun t3ayyech?", "Super delicious, how much is the bill please?", true, "Perfect! Feminine بْنِينَة matches قَهْوَة, plus شْحَال لَادِيسْيُون."),
          c("c2", "شْحَال الْحْسَاب تَاع الْقَهْوَة وَالْمَا خُويَا؟", "ch7al l7sab ta3 l9ahwa w lma khouya?", "How much is the tab for the coffee and water brother?", false, "Completely natural too! Adding a quick compliment (بْنِينَة بَزَّاف) makes it extra warm."),
          c("c3", "أَدِّيش لْحْسَاب تَاع الْقَهْوَة هَاي خُويَا؟", "addich l7sab ta3 l9ahwa hay khouya?", "How much is the bill for this coffee brother?", false, "Shami leak! Swap أَدِّيش for Algerian شْحَال."),
        ]
      ),
    ],
  },

  // 2. Yassir / Taxi ride
  {
    id: "algerian-sc02",
    dialectId: "algerian",
    unitId: "algerian-u04",
    slug: "yassir-taxi-algiers",
    title: "Yassir / Taxi Across Algiers",
    setting: "Flagging a ride outside Bab Ezzouar heading toward Audin.",
    difficulty: 2,
    objective: "Confirm the destination, check traffic, direct the driver to stop, and pay cleanly.",
    roleplayPrompt:
      "You are an Algiers taxi/Yassir driver chatting naturally in urban Algerian Darja about traffic and directions.",
    vocabFocus: ["كُورْسَا", "سِيرْكُولَاسْيُون", "نِيشَان", "حْبَس هْنَا", "الصَّرْف", "خَلَّص"],
    sortOrder: 4,
    turns: [
      npc("t1", "Chauffeur", "السَّلَام، وِين رَاك رَايَح خُويَا؟", "ssalam, win rak raye7 khouya?", "Peace, where are you headed brother?"),
      user(
        "t2",
        "رَانِي رَايَح لْأُودَان، شْحَال لَاكُورْسَا؟",
        "rani raye7 l oudan, ch7al la coursa?",
        "I'm heading to Audin, how much is the ride?",
        [
          c("c1", "رَانِي رَايَح لْأُودَان، شْحَال لَاكُورْسَا؟", "rani raye7 l oudan, ch7al la coursa?", "I'm heading to Audin, how much is the ride?", true, "Crisp! رَانِي رَايَح + شْحَال لَاكُورْسَا sounds 100% local."),
          c("c2", "سْمَحْلِي خُويَا، وِين رَاهِي بْلَاصَة أُودَان؟", "sma7li khouya, win rahi blaSet oudan?", "Sorry brother, where is the Audin square?", false, "That asks for location instead of asking to go there."),
          c("c3", "أَنَا رَاح أُودَان، مُمْكِن تْقُولِّي كَم السِّعْر؟", "ana ra7 oudan, moumkin t9oulli kam ssi3r?", "I'll Audin, can you tell me the price?", false, "Missing the verb or preposition — use رَانِي رَايَح لْـ or نَرُوح لْـ."),
        ]
      ),
      npc("t3", "Chauffeur", "أَرْوَح اطْلَع، بَصَّح رَاهِي كَايْنَة سِيرْكُولَاسْيُون بَزَّاف الْيُوم!", "arwa7 aTla3, bassa7 rahi kayna sirkoulasyoun bezzaf lyoum!", "Come hop in, though there's heavy traffic today!"),
      user(
        "t4",
        "مَاكَايْنْش مُشْكِل، رَانِي مَاشِي مَقْلَق.",
        "makaynch mouchkil, rani machi me9le9.",
        "No problem, I'm not in a rush.",
        [
          c("c1", "مَاكَايْنْش مُشْكِل، رَانِي مَاشِي مَقْلَق.", "makaynch mouchkil, rani machi me9le9.", "No problem, I'm not in a rush.", true, "Great negation! مَاشِي before the participle/adjective مَقْلَق."),
          c("c2", "مَا فِي مُشْكِلَة.", "ma fi mouchkila.", "No problem.", false, "Shami leak! In Algiers say مَاكَايْنْش مُشْكِل."),
          c("c3", "بَصَّح، نْحَبّ نْوَصَّل دُرْك خَاطَر رَانِي مْتْأَخَّر بَزَّاف.", "bassa7, n7ebb nwassel dourk khater rani mte'akhkher bezzaf.", "But I want to arrive now because I'm very late.", false, "Understandable, though a bit blunt with a friendly driver in heavy traffic."),
        ]
      ),
      npc("t5", "Chauffeur", "وَصَلْنَا لَلْأُودَان، وِين نْحَبْسْلَك؟", "wSalna l l'oudan, win n7abbeslek?", "We reached Audin, where should I stop for you?"),
      user(
        "t6",
        "رُوح نِيشَان شْوِيَّة وَحْبَس هْنَا عْلَى لِيمِين.",
        "rou7 nichan chwiya w 7bes hna 3la limin.",
        "Go straight a bit and stop here on the right.",
        [
          c("c1", "رُوح نِيشَان شْوِيَّة وَحْبَس هْنَا عْلَى لِيمِين.", "rou7 nichan chwiya w 7bes hna 3la limin.", "Go straight a bit and stop here on the right.", true, "Flawless Algiers street directions! نِيشَان + حْبَس هْنَا.", "t7"),
          c("c2", "دُور عْلَى لِيسَار هْنَا وَحْبَسْ قُدَّام الْمَحَلّ الْكْبِير.", "dour 3la lisar hna w 7bes 9oudam lma7all lkbir.", "Turn left here and stop in front of the big shop.", false, "Valid Darja for turning left — clarify to stop on the right next.", "t6_rec"),
          c("c3", "خْلَاص هْنَا!", "khlas hna!", "Enough here!", false, "Understandable, though حْبَس هْنَا sounds much clearer and more natural.", "t7"),
        ]
      ),
      npc("t6_rec", "Chauffeur", "عْلَى لِيسَار خُويَا؟ كَايْنَة سِيرْكُولَاسْيُون تَمَّا!", "3la lisar khouya? kayna sirkoulasyoun temma!", "On the left brother? There's traffic over there!"),
      user(
        "t6b",
        "لَالَا سْمَحْلِي، عْلَى لِيمِين وَحْبَس هْنَا!",
        "lala sma7li, 3la limin w 7bes hna!",
        "No sorry, on the right and stop here!",
        [
          c("c1", "لَالَا سْمَحْلِي، عْلَى لِيمِين وَحْبَس هْنَا!", "lala sma7li, 3la limin w 7bes hna!", "No sorry, on the right and stop here!", true, "Clean correction! عْلَى لِيمِين + حْبَس هْنَا.", "t7"),
          c("c2", "صَافِي، حْبَس هْنَا قُدَّام لَابُوسْت حْدَا الْمَطْعَم.", "safi, 7bes hna 9oudam lapost 7da lmaT3am.", "Okay, stop here in front of the post office next to the restaurant.", false, "Also very natural Algiers drop-off direction!", "t7"),
        ],
        "Branch follow-up: guide the driver to the right curb."
      ),
      npc("t7", "Chauffeur", "عَنْدَك الصَّرْف وَلَّا مَا عَنْدَكْش؟", "3andek ssarf wella ma 3andekch?", "Do you have small change or not?"),
      user(
        "t8",
        "إِيه عَنْدِي، هَاك الصَّرْف، يَعْطِيك الصَّحَّة خُويَا.",
        "ih 3andi, hak ssarf, ya3Tik ssa77a khouya.",
        "Yeah I do, here's the change, thanks brother.",
        [
          c("c1", "إِيه عَنْدِي، هَاك الصَّرْف، يَعْطِيك الصَّحَّة خُويَا.", "ih 3andi, hak ssarf, ya3Tik ssa77a khouya.", "Yeah I do, here's the change, thanks brother.", true, "هَاك ('here, take it') is a huge Algiers bonus unlock!"),
          c("c2", "سْمَحْلِي خُويَا، مَا عَنْدِيش الصَّرْف دُرْك.", "sma7li khouya, ma 3andich ssarf dourk.", "Sorry brother, I don't have change right now.", false, "Great fallback phrase with perfect مَا...ش negation if you truly have no coins."),
          c("c3", "سْمَحْلِي، مَا عَنْدِي الصَّرْف دُرْك خُويَا.", "sma7li, ma 3andi ssarf dourk khouya.", "Sorry, I don't have change right now brother.", false, "Dropped the closing -ش! Always close with مَا عَنْدِيش."),
        ]
      ),
    ],
  },

  // 3. Running into an acquaintance (Labas loop)
  {
    id: "algerian-sc03",
    dialectId: "algerian",
    unitId: "algerian-u01",
    slug: "street-greeting-labas",
    title: "Quick Street Greeting in Hydra",
    setting: "Meeting a friendly local named Karim outside a café in Hydra.",
    difficulty: 1,
    objective: "Exchange simple labas greetings, introduce yourself, say where you're from, and say goodbye.",
    roleplayPrompt:
      "You are a warm friend from Algiers doing a beginner-friendly labas greeting and introduction.",
    vocabFocus: ["وَاش رَاك", "لَابَاس", "الْحَمْدُ لِلَّه", "إِسْمِي", "مْن وِين", "تَبْقَى عَلَى خِير"],
    sortOrder: 1,
    turns: [
      npc("t1", "Karim", "سَلَام! صَبَاح الْخِير، وَاش رَاك؟", "ssalam! sba7 lkhir, wach rak?", "Peace! Good morning, how are you?"),
      user(
        "t2",
        "صَبَاح النُّور. لَابَاس الْحَمْدُ لِلَّه، وَنْتَا؟",
        "sba7 nnour. labas l7amdoullah, w nta?",
        "Good morning. All good thank God, and you?",
        [
          c("c1", "صَبَاح النُّور. لَابَاس الْحَمْدُ لِلَّه، وَنْتَا؟", "sba7 nnour. labas l7amdoullah, w nta?", "Good morning. All good thank God, and you?", true, "Warm, natural, and core Unit 01 Darja!"),
          c("c2", "مَسَا الْخِير! لَابَاس الْحَمْدُ لِلَّه، وَنْتَا؟", "msa lkhir! labas l7amdoullah, w nta?", "Good evening! All good thank God, and you?", false, "Good reply structure, but Karim said صَبَاح الْخِير ('good morning') — reply with صَبَاح النُّور!"),
          c("c3", "صَبَاح النُّور! تَبْقَى عَلَى خِير خُويَا.", "sba7 nnour! teb9a 3la khir khouya.", "Good morning! Take care brother.", false, "Watch the context: تَبْقَى عَلَى خِير is a goodbye, not an answer to وَاش رَاك."),
        ]
      ),
      npc("t3", "Karim", "بْخِير الْحَمْدُ لِلَّه! وَاش إِسْمَك؟", "bkhir l7amdoullah! wach ismek?", "Doing well thank God! What's your name?"),
      user(
        "t4",
        "إِسْمِي سَامِي، تْشَرَّفْنَا.",
        "ismi sami, tcharrafna.",
        "My name is Sami, nice to meet you.",
        [
          c("c1", "إِسْمِي سَامِي، تْشَرَّفْنَا.", "ismi sami, tcharrafna.", "My name is Sami, nice to meet you.", true, "Short, warm, and spot-on!"),
          c("c2", "إِسْمِي سَامِي، تَبْقَى عَلَى خِير!", "ismi sami, teb9a 3la khir!", "My name is Sami, take care!", false, "تَبْقَى عَلَى خِير is for saying goodbye — after giving your name, say تْشَرَّفْنَا!"),
          c("c3", "إِسْمِي سَامِي، يَا هَلَا فِيك كْتِير!", "ismi sami, ya hala fik ktir!", "My name is Sami, so glad to meet you!", false, "Shami leak! Algiers uses تْشَرَّفْنَا and مَرْحْبَا بْك, never كْتِير."),
        ]
      ),
      npc("t5", "Karim", "تْشَرَّفْنَا سَامِي! نْتَا مْن وِين؟", "tcharrafna sami! nta men win?", "Nice to meet you Sami! Where are you from?"),
      user(
        "t6",
        "نَسْكُن ف دْزَايَر، نَهْدَر شْوِيَّة دَارْجَة.",
        "neskoun f dzayer, nehder chwiya darja.",
        "I live in Algiers, I speak a little Darja.",
        [
          c("c1", "نَسْكُن ف دْزَايَر، نَهْدَر شْوِيَّة دَارْجَة.", "neskoun f dzayer, nehder chwiya darja.", "I live in Algiers, I speak a little Darja.", true, "Great! Right out of Unit 01 — نَسْكُن ف دْزَايَر + شْوِيَّة دَارْجَة."),
          c("c2", "سْمَحْلِي، مَا فْهَمْتْش مْلِيح.", "sma7li, ma fhemtch mli7.", "Sorry, I didn't understand well.", false, "Handy survival phrase, though here Karim just asked where you're from."),
          c("c3", "عَاوَدْلِي بْشْوِيَّة مِنْ فَضْلَك.", "3awedli bchwiya men faDlek.", "Repeat slowly for me please.", false, "Great if you missed it — try answering with نَسْكُن ف دْزَايَر!"),
        ]
      ),
      npc("t7", "Karim", "مَرْحْبَا بْك! سْمَحْلِي، تَبْقَى عَلَى خِير!", "mar7ba bik! sma7li, teb9a 3la khir!", "Welcome! Excuse me, take care!"),
      user(
        "t8",
        "صَحِّيت. تَبْقَى عَلَى خِير.",
        "sa77it. teb9a 3la khir.",
        "Thanks. Take care.",
        [
          c("c1", "صَحِّيت. تَبْقَى عَلَى خِير.", "sa77it. teb9a 3la khir.", "Thanks. Take care.", true, "Classic Unit 01 sign-off — crisp and warm!"),
          c("c2", "شُكْرًا جَزِيلًا، إِلَى اللِّقَاء غُدْوَا.", "choukran jazilan, ila lli9a ghoudwa.", "Thank you very much, farewell tomorrow.", false, "Too formal (Fusha) — use صَحِّيت and تَبْقَى عَلَى خِير."),
          c("c3", "سَلَام، مَرْحْبَا بْك دُرْك.", "salam, mar7ba bik dourk.", "Peace, welcome right now.", false, "مَرْحْبَا بْك is for welcoming someone, not saying goodbye!"),
        ]
      ),
    ],
  },

  // 4. WhatsApp plans (plain unvoweled feel)
  {
    id: "algerian-sc04",
    dialectId: "algerian",
    unitId: "algerian-u12",
    slug: "whatsapp-evening-plans",
    title: "WhatsApp Plans Tonight",
    setting: "Unvoweled casual texting with your friend Amine about grabbing dinner.",
    difficulty: 3,
    objective: "Read plain unvoweled texts, confirm timing, apologize for a slight delay, and lock the spot.",
    roleplayPrompt:
      "You are Amine texting casually in unvoweled Algerian Darja on WhatsApp. Keep texts snappy and realistic.",
    vocabFocus: ["مِيسَاج", "نَتْلَاقَاو", "عْلَى قَدَّاش", "نْعَطِّل شْوِيَّة", "صَافِي"],
    sortOrder: 12,
    turns: [
      npc("t1", "Amine (WhatsApp)", "واش خويا راك فارغ الليلة؟ نخرجو نتعشاو برا", "wach khouya rak faragh llila? nakherjou net3achaw barra", "Hey bro, free tonight? Let's go out for dinner", "Unvoweled text practice: واش / راك / نخرجو / نتعشاو"),
      user(
        "t2",
        "إيه راني فارغ، وين تحب نتلاقاو؟",
        "ih rani faragh, win t7ebb netla9aw?",
        "Yeah I'm free, where do you want to meet?",
        [
          c("c1", "إيه راني فارغ، وين تحب نتلاقاو؟", "ih rani faragh, win t7ebb netla9aw?", "Yeah I'm free, where do you want to meet?", true, "Spot-on Algiers texting rhythm!"),
          c("c2", "إيه بدي نطلع الليلة، فينك ووين نتلاقى؟", "ih beddi naTla3 llila, finek w win netla9a?", "Yeah I wanna go out tonight, where are you and where shall we meet?", false, "Double leak: بدي is Shami, فين is Moroccan/Egyptian — use نَحَبّ and وِين."),
          c("c3", "أين نلتقي الليلة؟", "ayna nalta9i llila?", "Where shall we meet tonight?", false, "Pure Fusha — far too stiff for WhatsApp!"),
        ]
      ),
      npc("t3", "Amine (WhatsApp)", "نديروها ف السونتر حدا لابوست، على قداش تواتيك؟", "ndirouha f ssountr 7da lapost, 3la geddach twatik?", "Let's do downtown near the post office, what time suits you?"),
      user(
        "t4",
        "تواتيني، بصح بالك نعطل شوية خاطر السيركولاسيون.",
        "twatini, bassa7 balak n3aTTel chwiya khater ssirkoulasyoun.",
        "Works for me, though maybe I'll be a bit late because of traffic.",
        [
          c("c1", "تواتيني، بصح بالك نعطل شوية خاطر السيركولاسيون.", "twatini, bassa7 balak n3aTTel chwiya khater ssirkoulasyoun.", "Works for me, though maybe I'll be a bit late because of traffic.", true, "Connector masterclass: بَصَّح + بَالَاك + خَاطَر in one WhatsApp message!"),
          c("c2", "مليح، بس يمكن أتأخر لأنو في زحمة كتير على الطريق اليوم.", "mli7, bas yemken at'akhkhar la'enno fi za7ma ktir 3la TTri9 lyoum.", "Good, just maybe I'll be late because there's lots of traffic on the road today.", false, "Shami connectors leaked in — switch to بَصَّح / خَاطَر / كَايْن!"),
          c("c3", "مليح، ما نجيش.", "mli7, ma njich.", "Good, I won't come.", false, "Contradictory — مْلِيح says yes while مَا نْجِيش says you're canceling!"),
        ]
      ),
      npc("t5", "Amine (WhatsApp)", "مكانش مشكل، كي توصل عيطلي ولا بعّثلي ميساج", "makanch mouchkil, ki twassel 3ayyeTli wella b3athli misaj", "No problem, when you arrive call me or send a message"),
      user(
        "t6",
        "صافي متفاهمين، لا كونيكسيون راهي ضعيفة هنا بصح نعيطلك.",
        "safi mtefahmin, la kouniksyoun rahi D3ifa hna bassa7 n3ayyeTlek.",
        "Deal, agreed — connection's weak here but I'll call you.",
        [
          c("c1", "صافي متفاهمين، لا كونيكسيون راهي ضعيفة هنا بصح نعيطلك.", "safi mtefahmin, la kouniksyoun rahi D3ifa hna bassa7 n3ayyeTlek.", "Deal, agreed — connection's weak here but I'll call you.", true, "Sounds indistinguishable from a real Algiers group chat."),
          c("c2", "صافي متفاهمين، بصح ما نقدرش نهدر ولا نعيطلك درك.", "safi mtefahmin, bassa7 ma ne9derch nehder wella n3ayyeTlek dourk.", "Okay agreed, though I can't talk or call you right now.", false, "Doesn't reassure him you'll call when you arrive."),
          c("c3", "شكرا خويا، سأرسل لك رسالة قصيرة عندما أصل هناك.", "choukran khouya, sa'oursil laka risala 9asira 3indama aSil hounak.", "Thanks brother, I will send you a short message when I arrive there.", false, "Fusha leak! Never text formal future verbs on WhatsApp."),
        ]
      ),
    ],
  },

  // 5. Corner shop (Hanout)
  {
    id: "algerian-sc05",
    dialectId: "algerian",
    unitId: "algerian-u07",
    slug: "hanout-grocery-run",
    title: "Corner Shop (حَانُوت) Run",
    setting: "Picking up bread, milk, and eggs at your neighborhood hanout.",
    difficulty: 1,
    objective: "Ask what is in stock, request items politely, ask price, and thank the shopkeeper.",
    roleplayPrompt:
      "You run a cozy neighborhood حَانُوت in Algiers. Answer warmly using كَايْن / مَاكَايْنْش.",
    vocabFocus: ["حَانُوت", "خُبْز", "كَايْن", "مَاكَايْنْش", "شْحَال", "صَحَّا"],
    sortOrder: 9,
    turns: [
      npc("t1", "Moul l-hanout", "السَّلَام خُويَا، مَرْحْبَا بْك، وَاش تَسْحَق؟", "ssalam khouya, mar7ba bik, wach tes7a9?", "Peace brother, welcome, what do you need?"),
      user(
        "t2",
        "السَّلَام، تْعَيِّش كَايْن خُبْز سْخُون دُرْك؟",
        "ssalam, t3ayyech kayen khobz skhoun dourk?",
        "Peace, please is there warm bread right now?",
        [
          c("c1", "السَّلَام، تْعَيِّش كَايْن خُبْز سْخُون دُرْك؟", "ssalam, t3ayyech kayen khobz skhoun dourk?", "Peace, please is there warm bread right now?", true, "Super idiomatic! كَايْن + دُرْك is everyday hanout gold.", "t3"),
          c("c2", "كَايْن خُبْز سْخُون عَنْدَك دُرْك، وَلَّا خْلَاص الْيُوم الصَّبَاح؟", "kayen khobz skhoun 3andek dourk, wella khlas lyoum sba7?", "Do you have warm bread right now, or did it run out this morning?", false, "Works, though adding السَّلَام and تْعَيِّش is essential Algiers politeness.", "t2_rec"),
          c("c3", "فِيه خُبْز هَلَّق؟", "fih khobz halla9?", "Is there bread right now?", false, "Shami leak! Swap فِيه/هَلَّق for كَايْن/دُرْك.", "t3"),
        ]
      ),
      npc("t2_rec", "Moul l-hanout", "السَّلَام خُويَا! قُول السَّلَام قْبَل، مَازَال كَايْن!", "ssalam khouya! 9oul ssalam 9bel, mazal kayen!", "Peace brother! Say peace first — there's still some!"),
      user(
        "t2b",
        "سْمَحْلِي، السَّلَام خُويَا، تْعَيِّش كَايْن خُبْز سْخُون؟",
        "sma7li, ssalam khouya, t3ayyech kayen khobz skhoun?",
        "Sorry, peace brother — please is there warm bread?",
        [
          c("c1", "سْمَحْلِي، السَّلَام خُويَا، تْعَيِّش كَايْن خُبْز سْخُون؟", "sma7li, ssalam khouya, t3ayyech kayen khobz skhoun?", "Sorry, peace brother — please is there warm bread?", true, "Warm Algiers repair! Always open with السَّلَام + تْعَيِّش.", "t3"),
          c("c2", "السَّلَام خُويَا، صَافِي خُبْز وَمَا بَارَد يْعَيِّشَك.", "ssalam khouya, safi khobz w ma bared y3aychek.", "Peace brother, alright bread and cold water please.", false, "Classic Algiers يْعَيِّشَك — warm and polite!", "t3"),
        ],
        "Branch follow-up: soften your request with Algiers politeness."
      ),
      npc("t3", "Moul l-hanout", "إِيه رَاهُو عَاد خْرَج مِن الْكُوشَة! حَاجَة وَحْدُخْرَى؟", "ih rahou 3ad khrej mel koucha! 7aja wa7doukhra?", "Yes it just came out of the oven! Anything else?"),
      user(
        "t4",
        "أَعْطِينِي مْعَاه حْلِيب بَارَد وَقَارُورَة مَا.",
        "a3Tini m3ah 7lib bared w 9aroura ma.",
        "Give me cold milk and a bottle of water with it.",
        [
          c("c1", "أَعْطِينِي مْعَاه حْلِيب بَارَد وَقَارُورَة مَا.", "a3Tini m3ah 7lib bared w 9aroura ma.", "Give me cold milk and a bottle of water with it.", true, "Perfect hanout phrasing with مْعَاه ('with it')."),
          c("c2", "بِدِّي عُلْبِة حْلِيب بَارَد وَقَارُورِة مَيّ بَارْدِة مَعُو.", "beddi 3oulbet 7lib bared w 9arouret mayy barde ma3o.", "I want a carton of cold milk and a bottle of cold water with it.", false, "Shami leak! Use أَعْطِينِي/نَحَبّ and مَا instead of مَيّ."),
          c("c3", "لَا، مَازَالْش.", "la, mazalch.", "No, not yet.", false, "Awkward reply — say صَافِي، غِير الْخُبْز if you don't want anything else."),
        ]
      ),
      npc("t5", "Moul l-hanout", "سْمَحْلِي، الْحْلِيب خْلَاص الْيُوم، بَصَّح كَايْن الْيَاوُورْت.", "sma7li, l7lib khlas lyoum, bassa7 kayen lyawourt.", "Sorry, milk ran out today, but there's yogurt."),
      user(
        "t6",
        "مَاكَايْنْش مُشْكِل، خَلِّي غِير الْخُبْز وَالْمَا. شْحَال كُلّ شِي؟",
        "makaynch mouchkil, khalli ghir lkhoubz w lma. ch7al koul chi?",
        "No problem, just leave the bread and water. How much is everything?",
        [
          c("c1", "مَاكَايْنْش مُشْكِل، خَلِّي غِير الْخُبْز وَالْمَا. شْحَال كُلّ شِي؟", "makaynch mouchkil, khalli ghir lkhoubz w lma. ch7al koul chi?", "No problem, just leave the bread and water. How much is everything?", true, "Smooth recovery using خَلِّي غِير ('just keep')!"),
          c("c2", "وِين رَاه الْحْلِيب الْيُوم؟ كُنْت نَحَبّ نَشْرِي قَارُورَة حْلِيب بَارَد مْعَا الْخُبْز.", "win rah l7lib lyoum? kount n7ebb nechri 9aroura 7lib bared m3a lkhoubz.", "Where is the milk today? I wanted to buy cold milk with the bread.", false, "He already told you it ran out (خْلَاص)!"),
          c("c3", "وَلَّه غِير غَالِي بَزَّاف الْيُوم، خَلِّيه خُويَا مَا نَسْحَقْش.", "wellah ghir ghali bezzaf lyoum, khallih khouya ma nes7a9ch.", "Honestly way too expensive today, leave it brother I don't need it.", false, "He hasn't even told you the price yet!"),
        ]
      ),
      npc("t7", "Moul l-hanout", "تَفْضَل خُويَا، رَبِّي يْخَلِّيك!", "tfaDDel khouya, rabbi ykhallik!", "Here you go brother, may God keep you!"),
      user(
        "t8",
        "صَحَّا خُويَا، نَهَارَك مَبْرُوك.",
        "sa77a khouya, nharek mebrouk.",
        "Thanks brother, have a blessed day.",
        [
          c("c1", "صَحَّا خُويَا، نَهَارَك مَبْرُوك.", "sa77a khouya, nharek mebrouk.", "Thanks brother, have a blessed day.", true, "Classic Algiers shopkeeper goodbye — warm and effortless!"),
          c("c2", "وَالُو خُويَا، يَعْطِيك الصَّحَّة وَبَاسْلَامَة!", "walou khouya, ya3Tik ssa77a w bsalama!", "Nothing brother, bless you and bye!", false, "وَالُو means 'nothing / you're welcome' — not ideal when thanking him."),
          c("c3", "يَلَّا بَاي خُويَا!", "yalla bay khouya!", "Come on bye bro!", false, "Okay with close peers, less respectful for a neighborhood elder/shopkeeper."),
        ]
      ),
    ],
  },

  // 6. Restaurant order
  {
    id: "algerian-sc06",
    dialectId: "algerian",
    unitId: "algerian-u05",
    slug: "algiers-restaurant-dinner",
    title: "Traditional Diner in Algiers",
    setting: "Ordering dinner at a lively Algiers family restaurant.",
    difficulty: 2,
    objective: "Ask what's cooked today, order food without spice, compliment the meal, and settle the tab.",
    roleplayPrompt:
      "You are a cheerful server at a traditional Algiers restaurant offering couscous, chorba, and bourek.",
    vocabFocus: ["كُسْكْسِي", "شُورْبَة", "بُورَاك", "بْلَا", "حَارّ", "بْنِين"],
    sortOrder: 7,
    turns: [
      npc("t1", "Serveur", "مَرْحْبَا بْكُم! وَاش كَايْن الْيُوم؟ عَنْدْنَا كُسْكْسِي وَشُورْبَة وَبُورَاك.", "mar7ba bikoum! wach kayen lyoum? 3andna kousksi w chorba w bourek.", "Welcome! Today we have couscous, chorba, and bourek."),
      user(
        "t2",
        "هَايْل. جِيبْلِي شُورْبَة وَبُورَاك، بَصَّح مَا نَحَبّْش الْحَارّ.",
        "hayel. jibli chorba w bourek, bassa7 ma n7ebbch l7arr.",
        "Awesome. Bring me chorba and bourek, but I don't like spicy.",
        [
          c("c1", "هَايْل. جِيبْلِي شُورْبَة وَبُورَاك، بَصَّح مَا نَحَبّْش الْحَارّ.", "hayel. jibli chorba w bourek, bassa7 ma n7ebbch l7arr.", "Awesome. Bring me chorba and bourek, but I don't like spicy.", true, "Rich natural flow: هَايْل + مَا نَحَبّْش الْحَارّ!"),
          c("c2", "مْنِيح، أُرِيدُ طَبَق شُورْبَة وَبُورَاك بِدُون فُلْفُل حَارّ مِنْ فَضْلِك.", "mni7, ouridou Taba9 chorba w bourek bidoun foulfoul 7arr men faDlik.", "Good, I want a bowl of soup and bourek without hot pepper please.", false, "Fusha leak (أُرِيدُ / بِدُون)! Use نَحَبّ / جِيبْلِي and بْلَا."),
          c("c3", "صَحِّيت خُويَا، بَصَّح رَانِي شَبْعَان بَزَّاف الْيُوم.", "sa77it khouya, bassa7 rani cheb3an bezzaf lyoum.", "Thanks brother, but I'm very full today.", false, "شَبْعَان means full — the opposite of ordering dinner!"),
        ]
      ),
      npc("t3", "Serveur", "مَا تْقَلَّقْش، الشُّورْبَة مَاشِي حَارَّة بَزَّاف! تَحَبّ مْعَاهَا الْكُسْكْسِي؟", "ma t9elle9ch, chchorba machi 7arra bezzaf! t7ebb m3aha lkousksi?", "Don't worry, the chorba isn't too spicy! Want couscous with it?"),
      user(
        "t4",
        "إِيه بَاللَّه، نَاكْلُو شْوِيَّة كُسْكْسِي مْعَاهَا.",
        "ih bellah, naklou chwiya kousksi m3aha.",
        "Yeah sure, let's have a bit of couscous with it.",
        [
          c("c1", "إِيه بَاللَّه، نَاكْلُو شْوِيَّة كُسْكْسِي مْعَاهَا.", "ih bellah, naklou chwiya kousksi m3aha.", "Yeah sure, let's have a bit of couscous with it.", true, "Nice Maghrebi plural نَاكْلُو ('we eat') + شْوِيَّة!"),
          c("c2", "إِيه أَكِيد، بْنَاكُل كُسْكْسِي مَعَ الشُّورْبَة الْيُوم.", "ih akid, bnakoul kousksi ma3a chchorba lyoum.", "Yes sure, I eat couscous with the soup today.", false, "Shami ب- prefix leak — always نَاكُل (sg.) / نَاكْلُو (pl.) in Darja!"),
          c("c3", "لَالَا، مَا كْلِيتْش الْكُسْكْسِي الْيُوم.", "lala, ma klitch lkousksi lyoum.", "No, I didn't eat couscous today.", false, "That answers in the past tense instead of ordering!"),
        ]
      ),
      npc("t5", "Serveur", "كِيفَاش جَاتْكُم الْمَاكْلَة؟", "kifach jatkum lmakla?", "How did you find the food?"),
      user(
        "t6",
        "وَلَّه غِير بْنِينَة بَزَّاف، يَعْطِيكُم الصَّحَّة.",
        "wellah ghir bnina bezzaf, ya3Tikoum ssa77a.",
        "Honestly super delicious, bless you all.",
        [
          c("c1", "وَلَّه غِير بْنِينَة بَزَّاف، يَعْطِيكُم الصَّحَّة.", "wellah ghir bnina bezzaf, ya3Tikoum ssa77a.", "Honestly super delicious, bless you all.", true, "وَلَّه غِير + feminine بْنِينَة (for مَاكْلَة) + plural يَعْطِيكُم — A+!"),
          c("c2", "يَسْلَمُو إِيدِيكُم، الْأَكِل كَان طَيِّب كْتِير وَمَا شَبِعْنَا مِنْهُ!", "yeslamou idikoum, l'akel kan Tayyib ktir w ma chebi3na minno!", "Bless your hands, the food was really tasty and we couldn't get enough of it!", false, "Shami compliment! In Algiers, يَعْطِيك الصَّحَّة is king."),
          c("c3", "مَاكْلَة مَاشِي مْلِيح.", "makla machi mli7.", "Food not good.", false, "Rude AND wrong gender (مَاكْلَة is feminine → مْلِيحَة)."),
        ]
      ),
      npc("t7", "Serveur", "بْصَحَّتْكُم! هَايْلَة كِي عَجْبَتْكُم. نْجِيبْلْكُم أَتَاي؟", "bsa7tkoum! hayla ki 3ejbetkoum. njiblkoum atay?", "Enjoy! Awesome that you liked it. Shall I bring mint tea?"),
      user(
        "t8",
        "اللَّه يْسَلْمَك، إِيه أَتَاي بِالنَّعْنَاع وَمِنْ بَعْد لَادِيسْيُون تْعَيِّش.",
        "llah yselmek, ih atay bnna3na3 w men ba3d ladisyoun t3ayyech.",
        "God keep you safe, yes mint tea and then the bill please.",
        [
          c("c1", "اللَّه يْسَلْمَك، إِيه أَتَاي بِالنَّعْنَاع وَمِنْ بَعْد لَادِيسْيُون تْعَيِّش.", "llah yselmek, ih atay bnna3na3 w men ba3d ladisyoun t3ayyech.", "God keep you safe, yes mint tea and then the bill please.", true, "Everything clicks: blessing reply + order + connector مِنْ بَعْد + bill!"),
          c("c2", "يَعْطِيك الصَّحَّة، شْحَال أَتَاي وَالْكُسْكْسِي وَالشُّورْبَة؟", "ya3Tik ssa77a, ch7al atay w lkousksi w chchorba?", "Thanks, how much is the tea, couscous, and soup?", false, "Asks the price rather than accepting the tea and requesting the check."),
          c("c3", "لَالَا، مَاكَايْنْش وَقْت لَلْأَتَاي الْيُوم، خَلِّي غُدْوَا.", "lala, makaynch wa9t l l'atay lyoum, khalli ghoudwa.", "No, there's no time for tea today, leave it for tomorrow.", false, "If declining tea, say لَالَا صَحِّيت instead of saying there's no time."),
        ]
      ),
    ],
  },

  // 7. Visiting a friend's family
  {
    id: "algerian-sc07",
    dialectId: "algerian",
    unitId: "algerian-u06",
    slug: "family-visit-hosting",
    title: "Hosted by an Algerian Family",
    setting: "Visiting your friend Yasmine's parents' apartment in Kouba for coffee.",
    difficulty: 2,
    objective: "Greet the host warmly, introduce yourself, compliment the home, and deflect endless food politely.",
    roleplayPrompt:
      "You are an affectionate Algerian mother welcoming a guest into your home with endless hospitality.",
    vocabFocus: ["الْوَالِدَة", "دَار", "شَبْعَان", "شَابَّة", "رَبِّي يْخَلِّيك", "تَاعْكُم"],
    sortOrder: 8,
    turns: [
      npc("t1", "Yasmine's Mom", "أَهْلًا بْك وْلِيدِي، مَرْحْبَا بْك فِي دَارْنَا! تَفْضَل ادْخُل.", "ahlan bik wlidi, mar7ba bik f darna! tfaDDel edkhoul.", "Welcome my son, welcome to our home! Please come in."),
      user(
        "t2",
        "رَبِّي يْخَلِّيك خَالْتِي، تْشَرَّفْنَا، الدَّار تَاعْكُم شَابَّة بَزَّاف.",
        "rabbi ykhallik khalti, tcharrafna, ddar ta3koum chabba bezzaf.",
        "God keep you auntie, honored, your home is gorgeous.",
        [
          c("c1", "رَبِّي يْخَلِّيك خَالْتِي، تْشَرَّفْنَا، الدَّار تَاعْكُم شَابَّة بَزَّاف.", "rabbi ykhallik khalti, tcharrafna, ddar ta3koum chabba bezzaf.", "God keep you auntie, honored, your home is gorgeous.", true, "Calling an older woman خَالْتِي ('auntie') + feminine شَابَّة wins hearts instantly!"),
          c("c2", "شُكْرًا يَا خَالْتِي، بَيْتَكُم كْبِير وَحِلْو كْتِير مَا شَاءَ اللَّه!", "choukran ya khalti, baytkoum kbir w 7elou ktir machallah!", "Thanks auntie, your house is big and really pretty ma sha Allah!", false, "Sounds Levantine/formal. In Algiers say الدَّار تَاعْكُم شَابَّة / كْبِيرَة."),
          c("c3", "السَّلَام خَالْتِي، أَنَا جِيعَان بَزَّاف وَنَحَبّ نَاكُل دُرْك.", "ssalam khalti, ana ji3an bezzaf w n7ebb nakoul dourk.", "Peace auntie, I'm very hungry and I want to eat right now.", false, "Funny with close friends, way too bold as your very first line to mom!"),
        ]
      ),
      npc("t3", "Yasmine's Mom", "يْعَيَّشَك، أَقْعَد رَانِي جَايْبَتْلَك الْقَهْوَة وَالْحَلْوَة. كُلّ، مَا تْحْشَمْش!", "y3aychek, a93ed rani jaybetlek l9ahwa w l7alwa. koul, ma t7chemch!", "Bless you, sit down I'm bringing coffee and sweets. Eat, don't be shy!"),
      user(
        "t4",
        "يَعْطِيك الصَّحَّة خَالْتِي، وَلَّه كُلّ شِي بْنِين.",
        "ya3Tik ssa77a khalti, wellah koul chi bnin.",
        "Bless you auntie, honestly everything is tasty.",
        [
          c("c1", "يَعْطِيك الصَّحَّة خَالْتِي، وَلَّه كُلّ شِي بْنِين.", "ya3Tik ssa77a khalti, wellah koul chi bnin.", "Bless you auntie, honestly everything is tasty.", true, "The gold-standard Algerian guest response!"),
          c("c2", "مَاشِي مْلِيحَة الْحَلْوَة.", "machi mli7a l7alwa.", "The sweets aren't good.", false, "Instant hospitality disaster!"),
          c("c3", "سْمَحْلِي خَالْتِي، مَا كْلِيت وَالُو الْيُوم وَرَانِي مْزَرُوب شْوِيَّة.", "sma7li khalti, ma klit walou lyoum w rani mzroub chwiya.", "Sorry auntie, I didn't eat anything today and I'm a bit in a rush.", false, "Grammatically good negative concord, though doesn't compliment the host."),
        ]
      ),
      npc("t5", "Yasmine's Mom", "زِيد شْوِيَّة، مَا كْلِيت وَالُو! وَنْتَا مْن أَلْمَانْيَا، صَحّ؟", "zid chwiya, ma klit walou! w nta men almanya, sa77?", "Have some more, you didn't eat anything! And you're from Germany, right?"),
      user(
        "t6",
        "إِيه مْن أَلْمَانْيَا، بَصَّح صَافِي رَانِي شَبْعَان الْحَمْدُ لِلَّه.",
        "ih men almanya, bassa7 safi rani cheb3an l7amdoullah.",
        "Yes from Germany, though that's plenty I'm full thank God.",
        [
          c("c1", "إِيه مْن أَلْمَانْيَا، بَصَّح صَافِي رَانِي شَبْعَان الْحَمْدُ لِلَّه.", "ih men almanya, bassa7 safi rani cheb3an l7amdoullah.", "Yes from Germany, though that's plenty I'm full thank God.", true, "Warm, respectful, and uses صَافِي + رَانِي شَبْعَان + الْحَمْدُ لِلَّه."),
          c("c2", "لَالَا، مَا نَحَبّْش الْحَلْوَة بَزَّاف، عَنْدِيش سُكَّر.", "lala, ma n7ebbch l7alwa bezzaf, 3andich soukker.", "No, I don't like sweets much, I don't want sugar.", false, "A bit blunt after she baked/prepared them — better say شَبْعَان الْحَمْدُ لِلَّه."),
          c("c3", "إِيه مْن أَلْمَانْيَا، وَقْتَاش نَرُوحُو لَلدَّار تَاعْنَا؟", "ih men almanya, wa9tach nrou7ou l ddar ta3na?", "Yes from Germany, when are we going back to our place?", false, "Definitely don't ask the host when you can leave!"),
        ]
      ),
      npc("t7", "Yasmine's Mom", "مَرْحْبَا بْك وَقْت مَا حَبِّيت، سَلِّم عْلَى الْوَالِد وَالْوَالِدَة!", "mar7ba bik wa9t ma 7abbit, sellem 3la lwalid w lwalida!", "Welcome anytime you like, send greetings to your dad and mom!"),
      user(
        "t8",
        "رَبِّي يْخَلِّيك خَالْتِي، بَارَك اللَّه فِيك، تَبْقَاو عَلَى خِير.",
        "rabbi ykhallik khalti, barak llah fik, teb9aw 3la khir.",
        "God keep you auntie, bless you, take care all.",
        [
          c("c1", "رَبِّي يْخَلِّيك خَالْتِي، بَارَك اللَّه فِيك، تَبْقَاو عَلَى خِير.", "rabbi ykhallik khalti, barak llah fik, teb9aw 3la khir.", "God keep you auntie, bless you, take care all.", true, "Plural تَبْقَاو عَلَى خِير addresses the whole household cleanly."),
          c("c2", "صَحَّا خَالْتِي، رَانِي رَايَح دُرْك، نْشُوفَك غُدْوَا إِنْ شَاءَ اللَّه.", "sa77a khalti, rani raye7 dourk, nchoufek ghoudwa nchallah.", "Thanks auntie, I'm going now, see you tomorrow God willing.", false, "Friendly for roommates, a bit casual when leaving a parent's home without تَبْقَاو عَلَى خِير."),
          c("c3", "رَبِّي يْخَلِّيك، وَنْتِي كِيفَاش سَافْرْتِي الْعَام اللِّي فَات؟", "rabbi ykhallik, w nti kifach saferti l3am lli fat?", "God keep you, and how did you travel last year?", false, "Off-topic when saying goodbye! Close with a warm blessing."),
        ]
      ),
    ],
  },

  // 8. Asking directions in Algiers
  {
    id: "algerian-sc08",
    dialectId: "algerian",
    unitId: "algerian-u04",
    slug: "directions-grande-poste",
    title: "Finding the Metro Near Grande Poste",
    setting: "You're slightly lost near Didouche Mourad looking for the metro station.",
    difficulty: 2,
    objective: "Apologize to interrupt, ask where the metro is, confirm distance, and repeat the route.",
    roleplayPrompt:
      "You are a helpful Algiers pedestrian giving concise directions toward the metro station.",
    vocabFocus: ["سْمَحْلِي", "وِين", "الْمِيتْرُو", "قْرِيب", "بْعِيد", "نِيشَان"],
    sortOrder: 5,
    turns: [
      user(
        "t1",
        "سْمَحْلِي خُويَا، تْعَيِّش وِين مَحَطَّة الْمِيتْرُو؟",
        "sma7li khouya, t3ayyech win ma7aTTet lmitrou?",
        "Excuse me brother, please where is the metro station?",
        [
          c("c1", "سْمَحْلِي خُويَا، تْعَيِّش وِين مَحَطَّة الْمِيتْرُو؟", "sma7li khouya, t3ayyech win ma7aTTet lmitrou?", "Excuse me brother, please where is the metro station?", true, "Textbook Algiers opener: سْمَحْلِي + تْعَيِّش + وِين!"),
          c("c2", "أَيْنَ مَحَطَّة الْمِتْرُو الْقَرِيبَة مِنْ هُنَا مِنْ فَضْلِك؟", "ayna ma7aTTat lmitrou l9ariba men houna men faDlik?", "Where is the metro station close to here please?", false, "Fusha leak (أَيْنَ)! Always say وِين."),
          c("c3", "سْمَحْلِي خُويَا، رَانِي ضَايَع بَزَّاف الْيُوم هْنَا.", "sma7li khouya, rani Daye3 bezzaf lyoum hna.", "Sorry brother, I am really lost here today.", false, "Good context, just add your actual question right after!"),
        ]
      ),
      npc("t2", "Passant", "مَاشِي بْعِيدَة! هْبَط دِيرِيكْت وَمِنْ بَعْد دُور عْلَى لِيمِين حْدَا الْجَامَع.", "machi b3ida! hbaT direkt w men ba3d dour 3la limin 7da ljama3.", "It's not far! Go straight down and then turn right next to the mosque."),
      user(
        "t3",
        "سْمَحْلِي، مَا فْهَمْتْش مْلِيح. عَاوَدْلِي بْشْوِيَّة تْعَيِّش.",
        "sma7li, ma fhemtch mli7. 3awedli bchwiya t3ayyech.",
        "Sorry, I didn't understand well. Repeat slowly for me please.",
        [
          c("c1", "سْمَحْلِي، مَا فْهَمْتْش مْلِيح. عَاوَدْلِي بْشْوِيَّة تْعَيِّش.", "sma7li, ma fhemtch mli7. 3awedli bchwiya t3ayyech.", "Sorry, I didn't understand well. Repeat slowly for me please.", true, "Your #1 street survival superpower — locals instantly slow down and smile!"),
          c("c2", "سْمَحْلِي خُويَا، أَنَا مَا فْهَمْت وَاش قُلْتْلِي دُرْك.", "sma7li khouya, ana ma fhemt wach 9oultli dourk.", "Sorry brother, I didn't understand what you told me just now.", false, "Dropped the closing -ش! Always say مَا فْهَمْتْش."),
          c("c3", "صَافِي مْلِيح، نْشُوف الْمَحَطَّة غُدْوَا فِي الصَّبَاح إِنْ شَاءَ اللَّه.", "safi mli7, nchouf lma7aTTa ghoudwa f SSba7 nchallah.", "Okay good, I'll look for the station tomorrow morning God willing.", false, "Doesn't help when you need directions right now."),
        ]
      ),
      npc("t4", "Passant", "هَانِي نْعَاوْدْلَك بْشْوِيَّة: رُوح نِيشَان، وَمِنْ بَعْد دُور عْلَى لِيمِين.", "hani n3awedlek bchwiya: rou7 nichan, w men ba3d dour 3la limin.", "Here I'll repeat slowly: go straight, then turn right."),
      user(
        "t5",
        "صَافِي فْهَمْت! قْرِيبَة عْلَى رَجْلِيَّا؟",
        "safi fhemt! 9riba 3la rejliya?",
        "Got it, I understood! Is it close on foot?",
        [
          c("c1", "صَافِي فْهَمْت! قْرِيبَة عْلَى رَجْلِيَّا؟", "safi fhemt! 9riba 3la rejliya?", "Got it, I understood! Is it close on foot?", true, "Bonus phrase! عْلَى رَجْلِيَّا = on foot; feminine قْرِيبَة matches مَحَطَّة."),
          c("c2", "وَاش مَحَطَّة الْمِيتْرُو بْعِيدَة بَزَّاف مْن هْنَا وَلَّا قْرِيبَة؟", "wach ma7aTTet lmitrou b3ida bezzaf men hna wella 9riba?", "Is the metro station very far from here or close?", false, "Super natural question too!"),
          c("c3", "كِيفَاش نَاكُل؟", "kifach nakoul?", "How do I eat?", false, "Off-topic — keep asking about distance/route."),
        ]
      ),
      npc("t6", "Passant", "إِيه قْرِيبَة بَزَّاف، رَبْعَة دْقَايْق عْلَى رَجْلِيك!", "ih 9riba bezzaf, rab3a d9aye9 3la rejlik!", "Yes really close, four minutes on foot!"),
      user(
        "t7",
        "صَحِّيت خُويَا، يَعْطِيك الصَّحَّة، نَهَارَك مَبْرُوك.",
        "sa77it khouya, ya3Tik ssa77a, nharek mebrouk.",
        "Thanks brother, bless you, have a good day.",
        [
          c("c1", "صَحِّيت خُويَا، يَعْطِيك الصَّحَّة، نَهَارَك مَبْرُوك.", "sa77it khouya, ya3Tik ssa77a, nharek mebrouk.", "Thanks brother, bless you, have a good day.", true, "Clean, authentic Algiers send-off!"),
          c("c2", "مَاكَايْنْش مُشْكِل خُويَا، رَانِي لْقِيت الطْرِيق دُرْك، بَاسْلَامَة!", "makaynch mouchkil khouya, rani l9it TTri9 dourk, bsalama!", "No problem brother, I found the way now, bye!", false, "He helped you — thank him with صَحِّيت instead of 'no problem'."),
          c("c3", "وَالُو خُويَا، بَاسْلَامَة رَانِي رَايَح.", "walou khouya, bsalama rani raye7.", "Nothing brother, bye I'm heading out.", false, "Too abrupt for thanking a stranger who gave directions."),
        ]
      ),
    ],
  },

  // 9. Pharmacy visit
  {
    id: "algerian-sc09",
    dialectId: "algerian",
    unitId: "algerian-u12",
    slug: "pharmacy-algiers-sick",
    title: "At the Pharmacy (فَارْمَاسِي)",
    setting: "You caught a cold in Algiers and head to the neighborhood pharmacy.",
    difficulty: 3,
    objective: "Explain your headache and fever, answer when it started, get medicine, and close politely.",
    roleplayPrompt:
      "You are a caring Algerian pharmacist explaining dosing simply in Algiers Darja.",
    vocabFocus: ["فَارْمَاسِي", "رَاسِي يْضُرْنِي", "السْخَانَة", "دْوَا", "طْبِيب", "رَبِّي يْشَافِيك"],
    sortOrder: 13,
    turns: [
      npc("t1", "Pharmacien", "مَرْحْبَا بْك خُويَا، وَاش بْك؟ خِير إِنْ شَاءَ اللَّه؟", "mar7ba bik khouya, wach bik? khir nchallah?", "Welcome brother, what's wrong? Everything okay God willing?"),
      user(
        "t2",
        "رَانِي مَرِيض، رَاسِي يْضُرْنِي وَعَنْدِي السْخَانَة.",
        "rani mriD, rasi yDorni w 3andi sskhana.",
        "I'm sick, my head hurts and I have a fever.",
        [
          c("c1", "رَانِي مَرِيض، رَاسِي يْضُرْنِي وَعَنْدِي السْخَانَة.", "rani mriD, rasi yDorni w 3andi sskhana.", "I'm sick, my head hurts and I have a fever.", true, "Perfect Algiers medical phrasing: يْضُرْنِي + السْخَانَة!"),
          c("c2", "أَنَا تَعْبَان كْتِير، رَاسِي عَم يْوَجِّعْنِي وَعِنْدِي حَرَارَة عَالْيِة.", "ana ta3ban ktir, rasi 3am ywajje3ni w 3andi 7arara 3alye.", "I'm very tired, my head is hurting and I have a high fever.", false, "Shami leak (عَم + يْوَجِّعْنِي)! Use رَاسِي يْضُرْنِي."),
          c("c3", "عَنْدِي الْبَرْد.", "3andi lberd.", "I have cold weather.", false, "الْبَرْد usually means cold weather/chill; specify السْخَانَة or مَرِيض."),
        ]
      ),
      npc("t3", "Pharmacien", "مِنْ وَقْتَاش؟ وَكَايْن دُوخَة وَلَّا كَرْشَك تْضُرَّك؟", "men wa9tach? w kayen doukha wella kerchek tDorrek?", "Since when? Any dizziness or stomach pain?"),
      user(
        "t4",
        "مِنْ الْبَارَح، كَايْن دُوخَة بَصَّح كْرْشِي لَابَاس.",
        "men lbare7, kayen doukha bassa7 kerchi labas.",
        "Since yesterday, some dizziness but my stomach is fine.",
        [
          c("c1", "مِنْ الْبَارَح، كَايْن دُوخَة بَصَّح كْرْشِي لَابَاس.", "men lbare7, kayen doukha bassa7 kerchi labas.", "Since yesterday, some dizziness but my stomach is fine.", true, "Clear, calm, and uses لَابَاس idiomatically for a healthy body part!"),
          c("c2", "كْرْشِي تْضُرْنِي بَزَّاف، مَا نَعْرَفْش وَقْتَاش بْدَات.", "kerchi tDorni bezzaf, ma na3refch wa9tach bdat.", "My stomach hurts a lot, I don't know when it started.", false, "Contradicts the headache symptom prompt, though the grammar tDorni (f.) is accurate."),
          c("c3", "سْمَحْلِي خُويَا، مَا فْهَمْت السُّؤَال تَاعَك مْلِيح.", "sma7li khouya, ma fhemt ssou'al ta3ek mli7.", "Sorry brother, I didn't understand your question well.", false, "Always close negated past with -ش: مَا فْهَمْتْش."),
        ]
      ),
      npc("t5", "Pharmacien", "هَاك هَذَا الدْوَا، تَاخْدُو مْرَّة الصَّبَاح وَمْرَّة فِي اللِّيل. وَإِذَا مَا تَحْسَنْتْش، شُوف الطْبِيب.", "hak hada ddwa, takhdou merra sba7 w merra f llil. w ida ma t7assentch, chouf TTbib.", "Take this medicine, once in the morning and once at night. If you don't improve, see a doctor."),
      user(
        "t6",
        "صَافِي فْهَمْت، شْحَال الْحْسَاب تْعَيِّش؟",
        "safi fhemt, ch7al l7sab t3ayyech?",
        "Got it, understood — how much is it please?",
        [
          c("c1", "صَافِي فْهَمْت، شْحَال الْحْسَاب تْعَيِّش؟", "safi fhemt, ch7al l7sab t3ayyech?", "Got it, understood — how much is it please?", true, "Clear confirmation + polite payment check.", "t7"),
          c("c2", "وَقْتَاش نَاخُد الدْوَا؟ قْبَل الْمَاكْلَة وَلَّا بَعْد الْمَاكْلَة؟", "wa9tach nakhoud ddwa? 9bel lmakla wella ba3d lmakla?", "When do I take the medicine? Before eating or after eating?", false, "Good check! Confirm the timing and ask the price next.", "t6_rec"),
          c("c3", "أَدِّيش الدْوَا؟", "addich ddwa?", "How much is the medicine?", false, "Shami أَدِّيش leak — always شْحَال!", "t7"),
        ]
      ),
      npc("t6_rec", "Pharmacien", "بَعْد الْمَاكْلَة خُويَا، بَاش مَا يْضُرَّكْش كَرْشَك.", "ba3d lmakla khouya, bach ma yDorrekch kerchek.", "After eating brother, so it doesn't upset your stomach."),
      user(
        "t6b",
        "مْرَّة الصَّبَاح وَمْرَّة فِي اللِّيل، صَحّ؟ شْحَال الْحْسَاب؟",
        "merra sba7 w merra f llil, sa77? ch7al l7sab?",
        "Once morning and once at night, right? How much is the bill?",
        [
          c("c1", "مْرَّة الصَّبَاح وَمْرَّة فِي اللِّيل، صَحّ؟ شْحَال الْحْسَاب؟", "merra sba7 w merra f llil, sa77? ch7al l7sab?", "Once morning and once at night, right? How much is the bill?", true, "Smart safety confirmation + natural شْحَال الْحْسَاب!", "t7"),
          c("c2", "صَافِي، عَاوَدْلِي بْشْوِيَّة وَشْحَال الدْوَا.", "safi, 3awedli bchwiya w ch7al ddwa.", "Got it, repeat slowly and how much is the medicine.", false, "Also handy when double-checking a prescription!", "t7"),
        ],
        "Branch follow-up: confirm dosing and ask the price."
      ),
      npc("t7", "Pharmacien", "رَبِّي يْشَافِيك خُويَا، ارْتَاح مْلِيح!", "rabbi ychafik khouya, rta7 mli7!", "May God heal you brother, rest well!"),
      user(
        "t8",
        "اللَّه يْسَلْمَك، بَارَك اللَّه فِيك.",
        "llah yselmek, barak llah fik.",
        "God keep you safe, bless you.",
        [
          c("c1", "اللَّه يْسَلْمَك، بَارَك اللَّه فِيك.", "llah yselmek, barak llah fik.", "God keep you safe, bless you.", true, "Warm, natural reply to رَبِّي يْشَافِيك."),
          c("c2", "سْمَحْلِي، بْصَحَّتَك خُويَا وَنَهَارَك مَبْرُوك إِنْ شَاءَ اللَّه!", "sma7li, bsa7tek khouya w nharek mebrouk nchallah!", "Excuse me, enjoy brother and have a blessed day God willing!", false, "Funny mix-up — don't say بْصَحَّتَك when leaving sick with medicine!"),
          c("c3", "صَحَّا خُويَا، سَاهْلَة بَزَّاف!", "sa77a khouya, sahla bezzaf!", "Thanks bro, super easy!", false, "Doesn't fit as a reply to a healing blessing."),
        ]
      ),
    ],
  },

  // 10. Weekend beach plans
  {
    id: "algerian-sc10",
    dialectId: "algerian",
    unitId: "algerian-u10",
    slug: "weekend-beach-tipaza",
    title: "Weekend Beach Plans to Tipaza",
    setting: "Planning a Saturday drive along the coast to Sidi Fredj or Tipaza with friends.",
    difficulty: 3,
    objective: "Use رَاح/غَادِي for future plans, check the weather, coordinate the car, and lock the departure.",
    roleplayPrompt:
      "You are an energetic friend from Algiers planning a beach weekend in Tipaza using natural Darja.",
    vocabFocus: ["الْوِيكَاند", "رَاح نَرُوحُو", "الْبْحَر", "الْحَال سْخُون", "الطُّومُوبِيل", "إِنْ شَاءَ اللَّه"],
    sortOrder: 11,
    turns: [
      npc("t1", "Meriem", "وَاش الْبْرُوقْرَام تَاع الْوِيكَاند؟ نَرُوحُو لَلْبْحَر فِي تِيبَازَا؟", "wach lprogram ta3 lweekend? nrou7ou l lb7ar f tipaza?", "What's the weekend plan? Shall we go to the beach in Tipaza?"),
      user(
        "t2",
        "فِكْرَة هَايْلَة! وَقْتَاش غَادِي يْكُون الْحَال سْخُون؟",
        "fikra hayla! wa9tach ghadi ykoun l7al skhoun?",
        "Awesome idea! When is the weather going to be hot?",
        [
          c("c1", "فِكْرَة هَايْلَة! وَقْتَاش غَادِي يْكُون الْحَال سْخُون؟", "fikra hayla! wa9tach ghadi ykoun l7al skhoun?", "Awesome idea! When is the weather going to be hot?", true, "Great Algiers weather grammar: غَادِي يْكُون + الْحَال سْخُون!", "t3"),
          c("c2", "سَوْفَ نَذْهَب لَلْبَحْر فِي تِيبَازَا هَذَا الأُسْبُوع إِنْ شَاءَ اللَّه.", "sawfa nadhhab l lba7r f tipaza hada l'ousbou3 nchallah.", "We will go to the sea in Tipaza this week God willing.", false, "Fusha leak (سَوْفَ)! Switch to رَاح نَرُوحُو / غَادِي نَرُوحُو next.", "t2_rec"),
          c("c3", "الطَّقْس شُوب؟", "TTa9s choub?", "Is the weather hot?", false, "Shami phrasing — Algiers always says الْحَال سْخُون!", "t3"),
        ]
      ),
      npc("t2_rec", "Meriem", "هَاهَا سَوْفَ؟ اهْدَر دَارْجَة خُويَا!", "haha sawfa? hder darja khouya!", "Haha 'sawfa'? Speak Darja brother!"),
      user(
        "t2b",
        "يَعْنِي رَاح نَرُوحُو كِي يْكُون الْحَال سْخُون.",
        "ya3ni ra7 nrou7ou ki ykoun l7al skhoun.",
        "I mean we'll go when it's warm.",
        [
          c("c1", "يَعْنِي رَاح نَرُوحُو كِي يْكُون الْحَال سْخُون.", "ya3ni ra7 nrou7ou ki ykoun l7al skhoun.", "I mean we'll go when it's warm.", true, "Much better! Natural Algiers رَاح نَرُوحُو + الْحَال سْخُون.", "t3"),
          c("c2", "الْحَال سْخُون فِي تِيبَازَا هَاد الْوِيكَاند؟", "l7al skhoun f tipaza had lwikand?", "Is it hot in Tipaza this weekend?", false, "Also clean Algiers Darja!", "t3"),
        ],
        "Branch follow-up: rephrase in spoken Algiers Darja."
      ),
      npc("t3", "Meriem", "السَّبْت الصَّبَاح رَاهْ كَايْنَة الشَّمْس وَالْحَال تْرَانْكِيل، بَصَّح مَاكَايْنْش طُومُوبِيل.", "ssebt sba7 rah kayna chchems w l7al trankil, bassa7 makaynch Toumoubil.", "Saturday morning it'll be sunny and calm, though there's no car."),
      user(
        "t4",
        "مَا تْقَلَّقِيش، نْشُوفو مْعَا خُويَا عْلَى الطُّومُوبِيل.",
        "ma t9ell9ich, nchoufou m3a khouya 3la TToumoubil.",
        "Don't worry (f.), we'll check with my brother about the car.",
        [
          c("c1", "مَا تْقَلَّقِيش، نْشُوفو مْعَا خُويَا عْلَى الطُّومُوبِيل.", "ma t9ell9ich, nchoufou m3a khouya 3la TToumoubil.", "Don't worry (f.), we'll check with my brother about the car.", true, "Feminine مَا تْقَلَّقِيش for Meriem + نْشُوفو — natural and crisp!"),
          c("c2", "مَا تْقَلَّقْش، الطُّومُوبِيل دْيَالِي رَاهِي هْنَا قْرِيبَة.", "ma t9elle9ch, TToumoubil dyali rahi hna 9riba.", "Don't worry (m.), my car is here close by.", false, "Watch gender (Meriem → تْقَلَّقِيش) and prefer Algiers تَاعِي over Moroccan دْيَالِي."),
          c("c3", "عَنْدِيش طُومُوبِيل الْيُوم بَصَّح بَالَاك خُويَا يْجِيبْهَالْنَا.", "3andich Toumoubil lyoum bassa7 balak khouya yjibhalna.", "I have no car today but maybe my brother brings it to us.", false, "Keep the opening مَا in negation: مَا عَنْدِيش!"),
        ]
      ),
      npc("t5", "Meriem", "هَايْلَة! مَلَا رَاح نَخَرْجُو بْكَرِي بَاش مَا نَتْعَطَّلُوش فِي السِّيرْكُولَاسْيُون؟", "hayla! mala ra7 nakherjou bekri bach ma net3aTTlouch f ssirkoulasyoun?", "Awesome! So we'll leave early so we don't get stuck in traffic?"),
      user(
        "t6",
        "إِيه بَالَاك نَخَرْجُو الصَّبَاح بْكَرِي إِنْ شَاءَ اللَّه.",
        "ih balak nakherjou sba7 bekri nchallah.",
        "Yeah maybe we'll head out early morning God willing.",
        [
          c("c1", "إِيه بَالَاك نَخَرْجُو الصَّبَاح بْكَرِي إِنْ شَاءَ اللَّه.", "ih balak nakherjou sba7 bekri nchallah.", "Yeah maybe we'll head out early morning God willing.", true, "Natural Algiers cadence: بَالَاك + plural نَخَرْجُو + بْكَرِي + إِنْ شَاءَ اللَّه."),
          c("c2", "لَا، أَنَا نَخَرْج بْكَرِي الصَّبَاح وَحْدِي بْلَا السِّيرْكُولَاسْيُون.", "la, ana nakhrej bekri SSba7 wa7di bla ssirkoulasyoun.", "No, I leave early morning alone without traffic.", false, "Mixes 'I' instead of 'we' (نَخَرْجُو) and says 'no' before agreeing."),
          c("c3", "غُدْوَا الصَّبَاح كُنْت فِي الْبْحَر مْعَا صْحَابِي.", "ghoudwa SSba7 kount f lb7ar m3a s7abi.", "Tomorrow morning I was at the beach with my friends.", false, "Tense clash — future غُدْوَا takes رَاح نْكُون, not past كُنْت."),
        ]
      ),
      npc("t7", "Meriem", "صَافِي رَانَا مْتَفَقِّين! رَاسْلْنِي الْجُمْعَة فِي اللِّيل.", "safi rana mtef9in! raselni ljem3a f llil.", "Set, we're agreed! Text me Friday night."),
      user(
        "t8",
        "صَافِي، غِير نَأَكَّدْلَك فِي وَاتْسَاب، بَاسْلَامَة.",
        "safi, ghir n'ekkedlek f watsab, bsalama.",
        "Deal, I'll confirm on WhatsApp, bye.",
        [
          c("c1", "صَافِي، غِير نَأَكَّدْلَك فِي وَاتْسَاب، بَاسْلَامَة.", "safi, ghir n'ekkedlek f watsab, bsalama.", "Deal, I'll confirm on WhatsApp, bye.", true, "Pure Algiers closer — crisp, modern, and warm!"),
          c("c2", "مَلَا وَيْن الْبْحَر تَاع تِيبَازَا؟ مَازَال مَا شُفْتُوش قْبَل!", "mala win lb7ar ta3 tipaza? mazal ma chouftouch 9bel!", "So where's the beach in Tipaza? I haven't seen it before!", false, "You already agreed on Tipaza — confirm the plan instead."),
          c("c3", "سْمَحْلِي مَرْيَم، رَانِي مَا فْهَمْت وَالُو دُرْك.", "sma7li meryem, rani ma fhemt walou dourk.", "Sorry Meriem, I didn't understand anything right now.", false, "Wait — don't backtrack now!"),
        ]
      ),
    ],
  },

  // 11. Unit 2 — Checking in, wants & ma...ch negation
  {
    id: "algerian-sc11",
    dialectId: "algerian",
    unitId: "algerian-u02",
    slug: "rani-wants-negation-checkin",
    title: "Checking In at a Friend's Place",
    setting: "A quick check-in with your friend Reda before heading over to his place.",
    difficulty: 1,
    objective: "Use رَانِي to say where you are, state what you have/want, and negate cleanly with مَا...ش and مَاشِي.",
    roleplayPrompt:
      "You are Reda in Algiers chatting simply with a friend using Unit 02 core words: رَانِي, كَايْن, عَنْد-, نَحَبّ, مَاشِي, and مَا...ش.",
    vocabFocus: ["رَانِي", "عَنْدِي", "مَا عَنْدِيش", "مَاكَايْنْش", "مَاشِي", "نَحَبّ"],
    sortOrder: 2,
    turns: [
      npc("t1", "Reda", "سَلَام! وِين رَاك؟ رَانِي هْنَا.", "ssalam! win rak? rani hna.", "Peace! Where are you? I'm here."),
      user(
        "t2",
        "رَانِي هْنَا، لَابَاس.",
        "rani hna, labas.",
        "I'm here, all good.",
        [
          c("c1", "رَانِي هْنَا، لَابَاس.", "rani hna, labas.", "I'm here, all good.", true, "Crisp! رَانِي matches 'I am (right now)' in Unit 02."),
          c("c2", "أَنَا هَلَّق هْنَا قْرِيب عْلَى بَيْتَك!", "ana halla9 hna 9rib 3la baytek!", "I'm here right now close to your house!", false, "Shami هَلَّق leak — swap for دُرْك and رَانِي!"),
          c("c3", "مَا رَانِي هْنَا.", "ma rani hna.", "I'm not here.", false, "Missing the closing -ش! Negated copula is مَا رَانِيش / مَاشِي."),
        ]
      ),
      npc("t3", "Reda", "هَايْل! عَنْدَك سُكَّر؟ مَاكَايْنْش هْنَا.", "hayel! 3andek soukker? makaynch hna.", "Awesome! Do you have sugar? There's none here."),
      user(
        "t4",
        "سْمَحْلِي، مَا عَنْدِيش سُكَّر. بَصَّح عَنْدِي أَتَاي.",
        "sma7li, ma 3andich soukker. bassa7 3andi atay.",
        "Sorry, I have no sugar. But I have tea.",
        [
          c("c1", "سْمَحْلِي، مَا عَنْدِيش سُكَّر. بَصَّح عَنْدِي أَتَاي.", "sma7li, ma 3andich soukker. bassa7 3andi atay.", "Sorry, I have no sugar. But I have tea.", true, "Clean مَا عَنْدِيش contrast with عَنْدِي!"),
          c("c2", "سْمَحْلِي خُويَا، مَا عَنْدِي سُكَّر دُرْك هْنَا.", "sma7li khouya, ma 3andi soukker dourk hna.", "Sorry bro, I have no sugar right now here.", false, "Dropped the obligatory -ش! Say مَا عَنْدِيش."),
          c("c3", "سْمَحْلِي، لَيْسَ عَنْدِي سُكَّر فِي الدَّار.", "sma7li, laysa 3andi soukker f ddar.", "Sorry, I do not have sugar in the house.", false, "Fusha leak (لَيْسَ)! Never use it in Algiers Darja."),
        ]
      ),
      npc("t5", "Reda", "يْعَيِّشَك! تَحَبّ قَهْوَة وَلَّا أَتَاي؟", "y3aychek! t7ebb 9ahwa wella atay?", "Bless you! Want coffee or mint tea?"),
      user(
        "t6",
        "نَحَبّ قَهْوَة، مَاشِي أَتَاي.",
        "n7ebb 9ahwa, machi atay.",
        "I want coffee, not tea.",
        [
          c("c1", "نَحَبّ قَهْوَة، مَاشِي أَتَاي.", "n7ebb 9ahwa, machi atay.", "I want coffee, not tea.", true, "Perfect! نَحَبّ for wanting + مَاشِي before nouns!"),
          c("c2", "بِدِّي فِنْجَان قَهْوَة، مَا بِدِّي أَتَاي.", "beddi finjan 9ahwa, ma beddi atay.", "I want a cup of coffee, I don't want tea.", false, "Shami leak (بِدِّي)! Use نَحَبّ or حَبِّيت."),
          c("c3", "مَاشِي نَحَبّ أَتَاي.", "machi n7ebb atay.", "I don't want tea.", false, "Use مَا...ش around conjugated verbs: مَا نَحَبّْش أَتَاي."),
        ]
      ),
    ],
  },

  // 12. Unit 3 — Daily routine chat (n- / n-...-ou)
  {
    id: "algerian-sc12",
    dialectId: "algerian",
    unitId: "algerian-u03",
    slug: "daily-routine-algiers",
    title: "Daily Routine Chat in Algiers",
    setting: "Catching up with your classmate Lina over morning coffee about weekdays.",
    difficulty: 2,
    objective: "Use Maghrebi ن- (I) and ن-...-و (we) present verbs with daily time words like الصَّبَاح, غُدْوَا, and كُلّ يُوم.",
    roleplayPrompt:
      "You are Lina, an Algiers uni student talking casually about everyday routines using ن- / ن-...-و present tense.",
    vocabFocus: ["نَخْدَم", "نَقْرَا", "نَرُوحُو", "نَشْرْبُو", "كُلّ يُوم", "بْكَرِي"],
    sortOrder: 3,
    turns: [
      npc("t1", "Lina", "وَاش رَاك؟ كُلّ يُوم تْجِي بْكَرِي لَلْجَامْعَة؟", "wach rak? koul youm tji bekri l ljam3a?", "How are you? Do you come early to uni every day?"),
      user(
        "t2",
        "إِيه، كُلّ يُوم نَشْرَب قَهْوَة بْكَرِي وَمِنْ بَعْد نَرُوح نَقْرَا.",
        "ih, koul youm nechreb 9ahwa bekri w men ba3d nrou7 ne9ra.",
        "Yes, every day I drink coffee early and then go study.",
        [
          c("c1", "إِيه، كُلّ يُوم نَشْرَب قَهْوَة بْكَرِي وَمِنْ بَعْد نَرُوح نَقْرَا.", "ih, koul youm nechreb 9ahwa bekri w men ba3d nrou7 ne9ra.", "Yes, every day I drink coffee early and then go study.", true, "Triple Maghrebi ن- unlock: نَشْرَب, نَرُوح, نَقْرَا!"),
          c("c2", "إِيه، كُلّ يُوم بَشْرَب قَهْوَة الصَّبَاح بْكَرِي وَبَعْدِين بَرُوح عَالشُّغُل.", "ih, koul youm bachreb 9ahwa SSba7 bekri w ba3den barou7 3achchoughl.", "Yes, every day I drink coffee early in the morning and then go to work.", false, "Shami ب- prefix leak! Algiers uses ن- for 'I'."),
          c("c3", "أَنَا أَشْرَبُ قَهْوَة كُلّ يُوم وَأَذْهَب إِلَى الْجَامِعَة.", "ana achrabou 9ahwa koul youm w adhhab ila ljami3a.", "I drink coffee every day and go to the university.", false, "Too formal/Fusha — switch أَشْرَبُ to نَشْرَب."),
        ]
      ),
      npc("t3", "Lina", "هَايْل! وَفِي الْعْشِيَّة وَاش تْدِير نْتَا وَصَاحْبَك؟", "hayel! w f l3chiya wach tdir nta w sa7bek?", "Awesome! And in the afternoon what do you and your friend do?"),
      user(
        "t4",
        "نَخْدْمُو شْوِيَّة فِي الْبِيرُو وَمِنْ بَعْد نَخَرْجُو نَشْرْبُو أَتَاي.",
        "nakhdmou chwiya f lbirou w men ba3d nakherjou ncherbou atay.",
        "We work a bit in the office and then we go out to drink tea.",
        [
          c("c1", "نَخْدْمُو شْوِيَّة فِي الْبِيرُو وَمِنْ بَعْد نَخَرْجُو نَشْرْبُو أَتَاي.", "nakhdmou chwiya f lbirou w men ba3d nakherjou ncherbou atay.", "We work a bit in the office and then we go out to drink tea.", true, "Effortless ن-...-و plural rhythm across all three verbs!"),
          c("c2", "نَخْدَم فِي الْبِيرُو وَحْدِي، وَمِنْ بَعْد نَرُوح لَلدَّار نَقْرَا شْوِيَّة.", "nakhdem f lbirou wa7di, w men ba3d nrou7 l ddar ne9ra chwiya.", "I work in the office alone, and then I go home to study a bit.", false, "She asked about both of you — add -و for 'we': نَخْدْمُو."),
          c("c3", "هَلَّق عَم نَشْتِغِل بِالْمَكْتَب وَبَعْدِين بْنِشْرَب شَاي مَع بَعْض.", "halla9 3am nechteghel bilmaktab w ba3den bnechreb chay ma3 ba3D.", "Right now we're working at the office and later we drink tea together.", false, "Shami عَم leak! Just use plain نَخْدْمُو in Darja."),
        ]
      ),
      npc("t5", "Lina", "وَغُدْوَا تَخْرُجُو مْعَانَا فِي الْعْشِيَّة؟", "w ghoudwa takherjou m3ana f l3chiya?", "And tomorrow will you guys come out with us in the evening?"),
      user(
        "t6",
        "إِيه بَاللَّه، غُدْوَا نَتْلَاقَاو بْكَرِي فِي السُّونْتْر.",
        "ih bellah, ghoudwa netla9aw bekri f ssountr.",
        "Yeah sure, tomorrow we'll meet early downtown.",
        [
          c("c1", "إِيه بَاللَّه، غُدْوَا نَتْلَاقَاو بْكَرِي فِي السُّونْتْر.", "ih bellah, ghoudwa netla9aw bekri f ssountr.", "Yeah sure, tomorrow we'll meet early downtown.", true, "Natural نَتْلَاقَاو ('we meet') + غُدْوَا + بْكَرِي!"),
          c("c2", "إِيه، الْبَارَح نَتْلَاقَاو بْكَرِي فِي السُّونْتْر!", "ih, lbare7 netla9aw bekri f ssountr!", "Yes, yesterday we meet early downtown!", false, "Time clash — الْبَارَح means yesterday, not tomorrow (غُدْوَا)."),
          c("c3", "سْمَحْلِي، مَا نَجِي غُدْوَا فِي الْعْشِيَّة مْعَاكُم.", "sma7li, ma nji ghoudwa f l3chiya m3akoum.", "Sorry, I don't come tomorrow evening with you guys.", false, "Forgot the closing -ش! Say مَا نْجِيش."),
        ]
      ),
    ],
  },

  // 13. Unit 8 — Past tense recap
  {
    id: "algerian-sc13",
    dialectId: "algerian",
    unitId: "algerian-u08",
    slug: "recapping-yesterday-past",
    title: "Recapping Yesterday Evening",
    setting: "Chatting with your neighbor Samir the morning after a Friday evening out.",
    difficulty: 2,
    objective: "Narrate yesterday with regular, hollow, and defective past verbs (رُحْت, شُفْت, كْلِيت, هْدَرْت) and close negation with -ش.",
    roleplayPrompt:
      "You are Samir asking a friend how yesterday went in pure Algiers Darja past tense.",
    vocabFocus: ["الْبَارَح", "رُحْت", "كْلِيت", "شُفْت", "مَا رُحْتْش", "ضْحَكْنَا"],
    sortOrder: 10,
    turns: [
      npc("t1", "Samir", "صَبَاح الْخِير! وَاش دَرْت الْبَارَح فِي اللِّيل؟", "sba7 lkhir! wach dert lbare7 f llil?", "Morning! What did you do last night?"),
      user(
        "t2",
        "رُحْت لَلسُّونْتْر مْعَا خُويَا وَكْلِينَا بُورَاك.",
        "rou7t l ssountr m3a khouya w klina bourek.",
        "I went downtown with my brother and we ate bourek.",
        [
          c("c1", "رُحْت لَلسُّونْتْر مْعَا خُويَا وَكْلِينَا بُورَاك.", "rou7t l ssountr m3a khouya w klina bourek.", "I went downtown with my brother and we ate bourek.", true, "Hollow رُحْت + defective كْلِينَا — textbook Algiers past tense!"),
          c("c2", "رِحْت عَالسُّونْتْر مَعَ أَخُويَا الْبَارِح وَأَكَلْنَا بُورَاك.", "ri7t 3a ssountr ma3a akhouya lbari7 w akalna bourek.", "I went downtown with my brother yesterday and we ate bourek.", false, "Shami vowel (رِحْت)! Algiers rounds hollow رَاح to رُحْت (rou7t)."),
          c("c3", "الْبَارَح أَكَلْت بُورَاك مَعَ أَخِي فِي السُّونْتْر.", "lbare7 akalt bourek ma3a akhi f ssountr.", "Yesterday I ate bourek with my brother downtown.", false, "Fusha/eastern hamza! Algiers drops it: كْلِيت / كْلِينَا."),
        ]
      ),
      npc("t3", "Samir", "هَايْل! وَشُفْت كَرِيم تَمَّا وَلَّا مَا جَاش؟", "hayel! w chouft karim temma wella ma jach?", "Awesome! Did you see Karim there or didn't he come?"),
      user(
        "t4",
        "إِيه شُفْتُو وَهْدَرْنَا بَزَّاف، وَلَّه غِير ضْحَكْنَا.",
        "ih chouftou w hderna bezzaf, wellah ghir D7akna.",
        "Yeah I saw him and we talked a lot, honestly laughed tons.",
        [
          c("c1", "إِيه شُفْتُو وَهْدَرْنَا بَزَّاف، وَلَّه غِير ضْحَكْنَا.", "ih chouftou w hderna bezzaf, wellah ghir D7akna.", "Yeah I saw him and we talked a lot, honestly laughed tons.", true, "Pure Algiers storytelling: شُفْتُو + هْدَرْنَا + ضْحَكْنَا!"),
          c("c2", "إِيه، شُفْتُو وَحَكِينَا كْتِير عَنْ الشُّغُل وَضْحِكْنَا سَوَا!", "ih, chouftou w 7kina ktir 3an chchoughl w D7ikna sawa!", "Yeah, I saw him and we talked a lot about work and laughed together!", false, "Shami كْتِير leak — swap for بَزَّاف (and Algiers prefers هْدَرْنَا for talking)."),
          c("c3", "لَالَا، مَا شُفْت كَرِيم الْبَارَح فِي السُّونْتْر.", "lala, ma chouft karim lbare7 f ssountr.", "No, I didn't see Karim yesterday downtown.", false, "Dropped the closing -ش! Say مَا شُفْتُوش / مَا شُفْتْش."),
        ]
      ),
      npc("t5", "Samir", "وَرَجَعْت بْكَرِي لَلدَّار؟", "w rja3t bekri l ddar?", "And did you get back home early?"),
      user(
        "t6",
        "لَالَا، مَا رَجَعْتْش بْكَرِي، رْقَدْت عْلَى السَّاعَة زُوج.",
        "lala, ma rja3tch bekri, rgedt 3la ssa3a zouj.",
        "No, I didn't get back early, I slept at two.",
        [
          c("c1", "لَالَا، مَا رَجَعْتْش بْكَرِي، رْقَدْت عْلَى السَّاعَة زُوج.", "lala, ma rja3tch bekri, rgedt 3la ssa3a zouj.", "No, I didn't get back early, I slept at two.", true, "Tight مَا رَجَعْتْش + Algerian رْقَدْت ('I slept') + زُوج!"),
          c("c2", "لَالَا، مَا رَجَعْت بْكَرِي، قْعَدْت بَرَّا حَتَّى السَّاعَة زُوج فِي اللِّيل!", "lala, ma rja3t bekri, 93adt barra 7etta ssa3a zouj f llil!", "No, I didn't return early, I stayed out until two at night!", false, "Always close negated past verbs with -ش: مَا رَجَعْتْش."),
          c("c3", "إِيه، نِمْت بْكَرِي الْبَارَح فِي الدَّار.", "ih, nimt bekri lbare7 f ddar.", "Yes, I slept early yesterday at home.", false, "Shami نِمْت! Algiers Darja uses رْقَدْت (rgedt)."),
        ]
      ),
    ],
  },
  ...ALGERIAN_A2_SCENARIOS,
];
