import type { PassageLine, PassageQuestion, readingPassages } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { ALGERIAN_A2_PASSAGES } from "./algerian/a2-passages";
import { SHAMI_A2_PASSAGES } from "./shami/a2-passages";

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

export const READING_PASSAGES: PassageInsert[] = [
  // =========================================================================
  // SHAMI (Urban Levantine) — 12 Graded Passages (A0+ → A2-bridge)
  // =========================================================================
  {
    id: "shami-rp01",
    dialectId: "shami",
    unitId: "shami-u01",
    slug: "hosting-german-friend-amman",
    title: "Welcome to Amman, Lukas!",
    format: "dialogue",
    cefrBand: "A0+",
    difficulty: 1,
    culturalNote:
      "In the Levant, hospitality starts in the doorway. Saying الْبَيْت بَيْتَك ('the house is your house') isn't just poetry — guests are offered water, tea, or coffee within the first minute, and refusing politely right away rarely stops the kettle from boiling. Key words: أَهْلًا وَسَهْلًا = welcome · لُوكَاس = Lukas · طَارِق = Tariq · يَاسْمِين = Yasmin · هُون = here · لِسَّا = still · شَاي = tea · قَهْوَة = coffee · نَعْنَع = mint · كَاسَة = glass · فُوتْ = come in · تْفَضَّل = please (m.) · تْفَضَّلِي = please (f.) · اقْعُد = sit down · أُخْتِي = my sister · السَّفْرَة = the trip · بَتْعَلَّم = I'm learning · آسْفَة = sorry (f.) · بَحْكِي = I speak · بْسُرْعَة = fast · تَعْبَان = tired · جِيبِي = bring (f.) · وَلَّا = or · بِدَّك = you want (m.) · مَبْسُوط = happy · مُمْتَاز = great · جْدِيد = new.",
    germanNote: null,
    sortOrder: 1,
    lines: [
      L(
        "يَا مِية أَهْلًا وَسَهْلًا يَا لُوكَاس! فُوتْ، الْبَيْت بَيْتَك.",
        "ya meet ahlan wa sahlan ya Lukas! foot, il-beet beetak.",
        "A hundred welcomes, Lukas! Come in, make yourself at home.",
        "Tariq"
      ),
      L(
        "أَهْلًا طَارِق! اللَّه يِسَلِّمَك، مَبْسُوط إِنِّي هُون.",
        "ahlan Taari2! alla ysallmak, mabsooT inni hoon.",
        "Hi Tariq! Thank you, I'm happy to be here.",
        "Lukas"
      ),
      L(
        "تْفَضَّل اقْعُد هُون. هَيْ أُخْتِي يَاسْمِين.",
        "tfaDDal 2o3od hoon. hay ukhti Yasmeen.",
        "Please sit here. This is my sister Yasmin.",
        "Tariq"
      ),
      L(
        "تْشَرَّفْنَا يَا لُوكَاس! كِيفَك؟ وَكِيف كَانَت السَّفْرَة؟",
        "tsharrafna ya Lukas! keefak? w keef kaanat is-safra?",
        "Nice to meet you, Lukas! How are you? How was the trip?",
        "Yasmin"
      ),
      L(
        "شْوَيّ شْوَيّ بِاللَّه، أَنَا لِسَّا بَتْعَلَّم عَرَبِي!",
        "shway shway billa, ana lissa bat3allam 3arabi!",
        "Slowly please, I'm still learning Arabic!",
        "Lukas"
      ),
      L(
        "آسْفَة! بَحْكِي بْسُرْعَة، صَحّ! إِنْتَ تَعْبَان؟",
        "aasfe! ba7ki b-sur3a, Sa77! inta ta3baan?",
        "Sorry! I talk fast, right! Are you tired?",
        "Yasmin"
      ),
      L(
        "تْفَضَّلِي يَا يَاسْمِين جِيبِي كَاسَة شَاي، وَلَّا إِنْتَ بِدَّك قَهْوَة؟",
        "tfaDDali ya Yasmeen jeebi kaaset shaay, walla inta biddak 2ahwe?",
        "Go ahead Yasmin, bring a glass of tea — or do you want coffee?",
        "Tariq"
      ),
      L(
        "شَاي مَعْ نَعْنَع مُمْتَاز! أَنَا لِسَّا جْدِيد بِالْعَرَبِي، بَسّ بَحِبّ الشَّاي.",
        "shaay ma3 na3na3 mumtaaz! ana lissa jdeed bil-3arabi, bass ba7ibb ish-shaay.",
        "Mint tea is great! I'm still new to Arabic, but I love tea.",
        "Lukas"
      ),
    ],
    questions: [
      Q(
        "shami-rp01-q1",
        "Why does Tariq say تْفَضَّل in line 3, but تْفَضَّلِي in line 7?",
        [
          "Line 3 is formal and line 7 is casual",
          "Line 3 is addressed to Lukas (m.) and line 7 is addressed to Yasmin (f.)",
          "Line 3 asks someone to leave and line 7 asks someone to stay",
          "Line 3 is plural for both guests",
        ],
        1,
        "Shami marks gender directly on imperatives: تْفَضَّل (m.) addresses Lukas, while تْفَضَّلِي (f.) addresses his sister Yasmin."
      ),
      Q(
        "shami-rp01-q2",
        "What does Lukas ask Yasmin to do in line 5?",
        [
          "Bring him coffee instead of tea",
          "Switch to German because he doesn't understand anything",
          "Repeat her brother's name",
          "Slow down because he is still learning Arabic",
        ],
        3,
        "شْوَيّ شْوَيّ means 'slowly / little by little' — Lukas adds أَنَا لِسَّا بِتْعَلَّم عَرَبِي ('I'm still learning Arabic')."
      ),
      Q(
        "shami-rp01-q3",
        "What drink does Lukas choose in the end?",
        [
          "Tea with mint",
          "Black coffee with no sugar",
          "Cold water only",
          "Whatever Tariq recommends",
        ],
        0,
        "When offered tea or coffee, Lukas picks شَاي مَعْ نَعْنَع ('tea with mint') and jokes that he loves tea even if his Arabic isn't perfect."
      ),
    ],
  },

  {
    id: "shami-rp02",
    dialectId: "shami",
    unitId: "shami-u05",
    slug: "morning-cafe-sugar-preference",
    title: "Morning Coffee: Medium or Bitter?",
    format: "menu_street",
    cefrBand: "A0+",
    difficulty: 1,
    culturalNote:
      "Levantine coffee sweetness follows four exact codes: سَادَة (no sugar), خَفِيف (light), وَسَط (medium), and حِلْو (sweet). Asking for سَادَة sounds ten times more local than translating 'without sugar' word for word, and cardamom (هِيل) is the signature aroma. In Amman/Jordan, prices use the Jordanian dinar (1 JD = 100 piasters / قِرْش), and locals often pronounce قَدِّيش as 'gaddeesh' instead of Beirut/Damascus '2addeesh'. Key words: بْزَعْتَر = with thyme · كَعْك = sesame bread ring · بْنَعْنَع = with mint · عَرَبِيَّة = Arabic (f.) · وَحْدَة = one (f.) · بِتْحِبِّي = you like (f.) · تِشْرَبِي = you drink (f.) · نَفْس = same · الشِّي = thing · السُّكَّر = sugar · جِيبْلُو = bring him · طَازَة = fresh · عْطِينِي = give me · سَفَرِي = takeaway · تْلَات = three · دَنَانِير = dinars · صَحَّة وَهَنَا = enjoy.",
    germanNote: null,
    sortOrder: 2,
    lines: [
      L(
        "قَهْوَة عَرَبِيَّة: دِينَار | شَاي بْنَعْنَع: دِينَار | كَعْك بْزَعْتَر: نُصّ دِينَار",
        "2ahwe 3arabiyye: deenaar | shaay b-na3na3: deenaar | ka3ek b-za3tar: nuSS deenaar",
        "Arabic coffee: 1 JD | Mint tea: 1 JD | Thyme ka'ek bread: 0.5 JD",
        "Menu"
      ),
      L(
        "صَبَاح الْخِير! أَهْلًا، شُو بِتْحِبِّي تِشْرَبِي الْيُوم؟",
        "Sabaa7 il-kheer! ahla, shu bit7ibbi tishrabi il-yoom?",
        "Good morning! Welcome, what would you like to drink today?",
        "Barista"
      ),
      L(
        "صَبَاح النُّور! بِدِّي وَحْدَة قَهْوَة وَسَط مَعْ هِيل.",
        "Sabaa7 in-noor! biddi wa7de 2ahwe wasaT ma3 heel.",
        "Morning! I'd like one medium-sweet coffee with cardamom.",
        "Maya"
      ),
      L(
        "تَمَام. وَلَصَاحْبِك، نَفْس الشِّي؟",
        "tamaam. w la-Saa7bik, nafs ish-shi?",
        "Got it. And for your friend, the same thing?",
        "Barista"
      ),
      L(
        "لَا، هُوَّ مَا بِحِبّ السُّكَّر. جِيبْلُو قَهْوَة سَادَة بِلَا سُكَّر.",
        "la2, huwwe ma bi7ibb is-sukkar. jeeblo 2ahwe saade bila sukkar.",
        "No, he doesn't like sugar. Bring him a plain coffee without sugar.",
        "Maya"
      ),
      L(
        "وَكَعْك بْزَعْتَر طَازَة؟ بِتْلَاقِيه لِسَّا سُخْن.",
        "w ka3ek b-za3tar Taaza? bitla2ee lissa sukhn.",
        "And fresh thyme ka'ek? You'll find it's still warm.",
        "Barista"
      ),
      L(
        "أَيَوَا، عْطِينِي تْنَيْن سَفَرِي بِاللَّه. قَدِّيش الْحِسَاب كُلُّو؟",
        "aywa, 3Teeni tneen safari billa. 2addeesh il-7saab kullo?",
        "Yes, give me two to go please. How much is the total?",
        "Maya"
      ),
      L(
        "تْلَات دَنَانِير، يَا سِتِّي. صَحَّة وَهَنَا!",
        "tlat danaaneer, ya sitti. Sa77a w hana!",
        "Three dinars, ma'am. Enjoy!",
        "Barista"
      ),
    ],
    questions: [
      Q(
        "shami-rp02-q1",
        "How do Maya's and her friend's coffees differ?",
        [
          "Maya wants hers cold and her friend wants his hot",
          "Maya wants tea and her friend wants coffee",
          "Maya's is medium-sweet with cardamom; her friend's has no sugar (سَادَة)",
          "Both want plain sugar-free coffee",
        ],
        2,
        "Maya orders وَسَط مَعْ هِيل (medium sweet with cardamom) for herself, while her friend gets سَادَة بِلَا سُكَّر (plain, no sugar)."
      ),
      Q(
        "shami-rp02-q2",
        "How does the bill reach 3 dinars?",
        [
          "Two coffees (2 JD) + two ka'ek (1 JD)",
          "Two coffees (2 JD) + one mint tea (1 JD)",
          "One coffee (1 JD) + two ka'ek (2 JD)",
          "Three coffees (3 JD)",
        ],
        0,
        "From the menu: each Arabic coffee is 1 JD (2 × 1 = 2 JD) and each ka'ek is 0.5 JD (2 × 0.5 = 1 JD), totaling 3 JD."
      ),
      Q(
        "shami-rp02-q3",
        "Are Maya and her friend sitting at the café?",
        [
          "It's not mentioned",
          "Yes, they ask for a table by the window",
          "Maya stays, her friend leaves",
          "No, she asks for the order to go (سَفَرِي)",
        ],
        3,
        "سَفَرِي means 'takeaway / to go' in Levantine Arabic — the opposite of مَحَلِّي ('for here')."
      ),
    ],
  },

  {
    id: "shami-rp03",
    dialectId: "shami",
    unitId: "shami-u02",
    slug: "dukkane-vegetable-bargaining",
    title: "At Abu Khaled's Corner Produce Stall",
    format: "menu_street",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "Greeting a working shopkeeper with يَعْطِيك الْعَافْيَة ('may God give you strength/health') is the golden opener before pointing at produce. Friendly teasing over the price of 2 kilos is normal at small stalls, and vendors often toss in a free bunch of mint or parsley for regulars. Key words: دِينَار = dinar · دَنَانِير = dinars · بَنْدُورَة = tomatoes · الْبَنْدُورَة = the tomatoes · خِيَار = cucumbers · الْخِيَار = the cucumbers · نَعْنَع = mint · لَيْمُون = lemons · بَقْدُونِس = parsley · لِلتَّبُّولَة = for tabbouleh · أَبُو خَالِد = Abu Khaled · نُصّ = half · وَنُصّ = and a half · الْخُضْرَة = the produce · تَبَعَك = your (m.) · طَازَة = fresh · بِنْتِي = my daughter · جْدِيد = fresh/new · خَلَّص = ran out · الصُّبْح = morning · طَيِّب = okay · كِيلُو = kilo · كِيلُويْن = two kilos · غَالْيَة = pricey (f.) · آخُد = I take · احْسِبْهَا = count/price it · بْدِينَارَيْن = for two dinars · تِكْرَمِي = you got it (f.) · سِتِّي = ma'am · تْلَات = three · لِلْكُلّ = for all · رُبْطَة = bunch · مِنِّي لِك = from me to you.",
    germanNote: null,
    sortOrder: 3,
    lines: [
      L(
        "بَنْدُورَة: دِينَار وَنُصّ | خِيَار: دِينَار | لَيْمُون: دِينَار | نَعْنَع: نُصّ دِينَار",
        "bandoora: deenaar w nuSS | khiyaar: deenaar | laymoon: deenaar | na3na3: nuSS deenaar",
        "Tomatoes: 1.5 JD | Cucumbers: 1 JD | Lemons: 1 JD | Mint: 0.5 JD",
        "Sign"
      ),
      L(
        "يَعْطِيك الْعَافْيَة يَا أَبُو خَالِد! الْخُضْرَة تَبَعَك طَازَة الْيُوم.",
        "ya3Teek il-3aafye ya abu Khaalid! il-khuDra taba3ak Taaza il-yoom.",
        "May God give you strength, Abu Khaled! Your produce looks fresh today.",
        "Nadia"
      ),
      L(
        "اللَّه يْعَافِيكِي يَا بِنْتِي! أَهْلَا، شُو بِدِّك؟",
        "alla y3aafeeki ya binti! ahla, shu biddik?",
        "May He give you health too, daughter! Welcome, what do you want?",
        "Abu Khaled"
      ),
      L(
        "عِنْدَك بَقْدُونِس جْدِيد لِلتَّبُّولَة؟",
        "3indak ba2doonis jdeed lit-tabboole?",
        "Do you have fresh parsley for tabbouleh?",
        "Nadia"
      ),
      L(
        "وَاللَّه لَا، مَا عِنْدِي بَقْدُونِس الْيُوم، خَلَّص الصُّبْح.",
        "walla la2, ma 3indi ba2doonis il-yoom, khallaS iS-Sub7.",
        "Honestly no, I don't have parsley today, it ran out this morning.",
        "Abu Khaled"
      ),
      L(
        "طَيِّب، مِش مُشْكِلَة. بِدِّي كِيلُو خِيَار وَكِيلُويْن بَنْدُورَة.",
        "Tayyib, mish mushkile. biddi keelo khiyaar w keeloween bandoora.",
        "Okay, no problem. I want one kilo of cucumbers and two kilos of tomatoes.",
        "Nadia"
      ),
      L(
        "تَمَام، الْخِيَار بْدِينَار وَالْبَنْدُورَة بْتْلَات دَنَانِير.",
        "tamaam, il-khiyaar b-deenaar w il-bandoora b-tlat danaaneer.",
        "Alright, cucumbers are one dinar and tomatoes are three dinars.",
        "Abu Khaled"
      ),
      L(
        "أَبُو خَالِد، الْبَنْدُورَة غَالْيَة شْوَيّ! بِدِّي آخُد كِيلُويْن، احْسِبْهَا بْدِينَارَيْن.",
        "abu Khaalid, il-bandoora ghaaliye shway! biddi aakhod keeloween, i7sibha b-deenaareen.",
        "Abu Khaled, the tomatoes are a bit pricey! I'm taking two kilos, make it two dinars.",
        "Nadia"
      ),
      L(
        "تِكْرَمِي يَا سِتِّي! تْلَات دَنَانِير لِلْكُلّ، وَهَيْ رُبْطَة نَعْنَع مِنِّي لِك.",
        "tikrami ya sitti! tlat danaaneer lil-kull, w hay rubTet na3na3 minni lik.",
        "You got it, ma'am! Three dinars for everything, and here's a bunch of mint on me.",
        "Abu Khaled"
      ),
    ],
    questions: [
      Q(
        "shami-rp03-q1",
        "Which item is Abu Khaled out of today?",
        [
          "Cucumbers (خِيَار)",
          "Tomatoes (بَنْدُورَة)",
          "Mint (نَعْنَع)",
          "Parsley (بَقْدُونِس)",
        ],
        3,
        "He says مَا عِنْدِي بَقْدُونِس الْيُوم, خَلَّص الصُّبْح ('I don't have parsley today, it ran out this morning')."
      ),
      Q(
        "shami-rp03-q2",
        "How much money does Nadia save compared to the posted board prices (including the mint)?",
        [
          "1 dinar",
          "1.5 dinars",
          "2 dinars",
          "0.5 dinar",
        ],
        1,
        "Board prices: 2 kg tomatoes (3 JD) + 1 kg cucumbers (1 JD) + mint (0.5 JD) = 4.5 JD. She pays 3 JD total, saving 1.5 JD."
      ),
      Q(
        "shami-rp03-q3",
        "Why does Abu Khaled give Nadia the bunch of mint for free?",
        [
          "She traded lemons for it",
          "It is already wilted and nobody wants it",
          "It is a friendly bonus after her polite opening and bargaining",
          "He forgot to give her change",
        ],
        2,
        "تِكْرَمِي ... مِنِّي لِك ('you got it ... from me to you') is classic stall generosity toward a warm, polite shopper."
      ),
    ],
  },

  {
    id: "shami-rp04",
    dialectId: "shami",
    unitId: "shami-u04",
    slug: "taxi-across-amman",
    title: "Taxi to Jabal Al-Weibdeh",
    format: "dialogue",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "Always ask the driver to switch on الْعَدَّاد (the meter) politely as soon as you sit down — it keeps the ride friendly and transparent. Most Levantine cities navigate by landmarks, roundabouts (دَوَّار), and shops rather than street numbers. Key words: فَاضِي = free · جَبَل الْوَيْبْدِة = Jabal Al-Weibdeh · صَاحْبِي = my friend · اطْلَع = hop in · بِالضَّبْط = exactly · بَارِيس = Paris · وَمُمْكِن = and could · تْشَغِّل = turn on · شَغَّال = running · نِرُوح = we go · نْلِفّ = we turn · عَالْيَمِين = to the right · لَحَدّ = up to · الْإِشَارَة = the traffic light · بَعْدَيْن = then · خُدْ = take · الشَّوَارِع = the streets · زَحْمَة = traffic · بْنُوصَل = we arrive · خَلِّيك = stay/stop · قَبْل = before · الدَّوَّار = the roundabout · بِشْوَيّ = a little · تْفَضَّل = here you go · خَمْس دَنَانِير = five dinars · سَعِيد = happy/great.",
    germanNote: null,
    sortOrder: 4,
    lines: [
      L(
        "يَعْطِيك الْعَافْيَة! فَاضِي؟ رَايِح عَلَى جَبَل الْوَيْبْدِة.",
        "ya3Teek il-3aafye! faaDi? raaye7 3ala Jabal il-Weibde.",
        "Hi there! Are you free? I'm heading to Jabal Al-Weibdeh.",
        "Omar"
      ),
      L(
        "أَهْلًا يَا صَاحْبِي، اطْلَع. وِين بِالضَّبْط؟",
        "ahla ya Saa7bi, iTla3. ween biD-DabT?",
        "Hey my friend, hop in. Where exactly?",
        "Driver"
      ),
      L(
        "قَرِيب مِن دَوَّار بَارِيس. وَمُمْكِن تْشَغِّل الْعَدَّاد بِاللَّه؟",
        "2areeb min dawwaar Baarees. w mumkin tshaghghil il-3addaad billa?",
        "Near Paris Circle. And could you turn on the meter, please?",
        "Omar"
      ),
      L(
        "أَكِيد، مَا فِي مُشْكِلَة، هَيْ الْعَدَّاد شَغَّال.",
        "akeed, ma fi mushkile, hay il-3addaad shaghghaal.",
        "Sure, no problem, there — the meter is on.",
        "Driver"
      ),
      L(
        "مِن هُون نِرُوح دُغْرِي وَلَّا نْلِفّ عَالْيَمِين؟",
        "min hoon nroo7 dughri walla nliff 3al-yameen?",
        "From here do we go straight or turn right?",
        "Driver"
      ),
      L(
        "دُغْرِي لَحَدّ الْإِشَارَة، بَعْدَيْن خُدْ يَمِين.",
        "dughri la-7add il-ishaara, ba3deen khud yameen.",
        "Straight until the traffic light, then take a right.",
        "Omar"
      ),
      L(
        "الْيُوم الشَّوَارِع زَحْمَة شْوَيّ، بَسّ بْنُوصَل بِسُرْعَة.",
        "il-yoom ish-shawaari3 za7me shway, bass bnooSal b-sur3a.",
        "The streets are a bit crowded today, but we'll get there quickly.",
        "Driver"
      ),
      L(
        "خَلِّيك هُون، قَبْل الدَّوَّار بِشْوَيّ. تْفَضَّل، خَمْس دَنَانِير، خَلِّي الْبَاقِي.",
        "khalleek hoon, 2abl id-dawwaar b-shway. tfaDDal, khams danaaneer, khalli il-baa2i.",
        "Stop here, just before the roundabout. Here's five dinars, keep the change.",
        "Omar"
      ),
      L(
        "يَسْلَمُو! يَعْطِيك الْعَافْيَة وَنْهَارَك سَعِيد.",
        "yislamu! ya3Teek il-3aafye w nhaarak sa3eed.",
        "Thanks! Take care and have a great day.",
        "Driver"
      ),
    ],
    questions: [
      Q(
        "shami-rp04-q1",
        "What does Omar request right after saying where he's going?",
        [
          "To turn on the meter (الْعَدَّاد)",
          "To open the window",
          "To wait for a friend",
          "To lower the music",
        ],
        0,
        "مُمْكِن تْشَغِّل الْعَدَّاد بِاللَّه؟ politely asks the driver to run the taxi meter."
      ),
      Q(
        "shami-rp04-q2",
        "Where exactly does Omar get out of the taxi?",
        [
          "Right in the middle of the roundabout",
          "After passing the roundabout",
          "Just before reaching the roundabout",
          "At the traffic light before turning right",
        ],
        2,
        "قَبْل الدَّوَّار بِشْوَيّ means 'a little bit before the roundabout'."
      ),
      Q(
        "shami-rp04-q3",
        "What does خَلِّي الْبَاقِي tell you about the fare?",
        [
          "The meter was broken so they guessed",
          "The ride cost less than five dinars, and Omar tipped the rest",
          "The ride cost exactly five dinars",
          "The ride cost more than five dinars",
        ],
        1,
        "خَلِّي الْبَاقِي ('keep the change') implies the metered fare was under the 5 JD bill Omar handed over."
      ),
    ],
  },

  {
    id: "shami-rp05",
    dialectId: "shami",
    unitId: "shami-u03",
    slug: "coworker-coffee-break-stress",
    title: "Ten-Minute Break Between Meetings",
    format: "dialogue",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "Even when venting about brutal deadlines, Levantine coworkers rarely skip الْحَمْدُ لِلَّه ('thank God') at the end of a sigh — it cushions complaints with perspective and humor. Sharing a quick 5-minute coffee on the balcony is the unofficial reset button. Key words: السَّاعَة = o'clock · نَفْس = same · قَهْوَة = coffee · سَامِر = Samer · دِينَا = Dina · مَالَك = what's wrong · تَعْبَان = tired · مَضْغُوط = stressed · لِيش = why · اجْتِمَاعَات = meetings · تْمَانْيَة = eight · التَّقْرِير = the report · الْمُدِير = the boss · بِرِنّ = calls/rings · خَلَّصْت = you finished · بِالْعَادَة = usually · فِنْجَانَيْن = two cups · شِرِبْت = I drank · تْلَاتِة = three · الْحَال = the situation · طَيِّب = okay · بْتِطْلَعِي = you go out (f.) · عَالْغَدَا = for lunch · بَعْد = after · وَحْدَة = one (o'clock) · إِيمِيل = email · قَبْل = first/before · بِخَلّصُو = I'll finish it · وَبِلْحَقَك = and catch up · يْكَتِّر خِيرِك = thank you so much · بْجِيبِلْنَا = I'll grab us.",
    germanNote: null,
    sortOrder: 5,
    lines: [
      L(
        "يَعْطِيك الْعَافْيَة سَامِر! مَالَك تَعْبَان الْيُوم؟",
        "ya3Teek il-3aafye Saamir! maalak ta3baan il-yoom?",
        "Hey Samer, hope work's going well! What's wrong, you look tired today?",
        "Dina"
      ),
      L(
        "اللَّه يْعَافِيكِي دِينَا. وَاللَّه مَضْغُوط مِن الصُّبْح.",
        "alla y3aafeeki Deena. walla maDghooT min iS-Sub7.",
        "Thanks Dina. Honestly I've been slammed since this morning.",
        "Samer"
      ),
      L(
        "لِيش؟ عِنْدَك اجْتِمَاعَات كْتِير وَلَّا شُو؟",
        "leesh? 3indak ijtimaa3aat kteer walla shu?",
        "Why? Do you have lots of meetings or what?",
        "Dina"
      ),
      L(
        "مِن السَّاعَة تْمَانْيَة وَأَنَا عَم بِشْتِغِل عَلَى نَفْس التَّقْرِير.",
        "min is-saa3a tmaanye w ana 3am bishtighil 3ala nafs it-ta2reer.",
        "Since 8 o'clock I've been working on the exact same report.",
        "Samer"
      ),
      L(
        "وَكُلّ شْوَيّ الْمُدِير عَم بِرِنّ عَلَيّ: 'خَلَّصْت وَلَّا لِسَّا؟'",
        "w kull shway il-mudeer 3am birinn 3alayy: 'khallaSt walla lissa?'",
        "And every few minutes the boss keeps calling me: 'Done or not yet?'",
        "Samer"
      ),
      L(
        "أُوف! أَنَا بِالْعَادَة بِشْرَب فِنْجَانَيْن قَهْوَة الصُّبْح، بَسّ الْيُوم شِرِبْت تْلَاتِة!",
        "oof! ana bil-3aade bishrab finjaaneen 2ahwe iS-Sub7, bass il-yoom shiribt tlaate!",
        "Ugh! Normally I drink two cups of coffee in the morning, but today I drank three!",
        "Dina"
      ),
      L(
        "نَفْس الْحَال! طَيِّب، بْتِطْلَعِي عَالْغَدَا بَعْد السَّاعَة وَحْدَة؟",
        "nafs il-7aal! Tayyib, btiTla3i 3al-ghada ba3d is-saa3a wa7de?",
        "Same story! Anyway, are you heading out for lunch after one?",
        "Samer"
      ),
      L(
        "يَا رَيْت! بَسّ عِنْدِي إِيمِيل ضَرُورِي قَبْل، بِخَلّصُو وَبِلْحَقَك.",
        "ya reet! bass 3indi emeel Daroori 2abl, bkhallSo w bil7a2ak.",
        "I wish I could right away! Just have an urgent email first, I'll finish it and catch up with you.",
        "Dina"
      ),
      L(
        "تَمَام، اللَّه يْكَتِّر خِيرِك. بَرُوح بْجِيبِلْنَا قَهْوَة هَلَّق!",
        "tamaam, alla ykattir kheerik. baroo7 bjeebilna 2ahwe halla2!",
        "Alright, thanks so much. I'll go grab us coffee right now!",
        "Samer"
      ),
    ],
    questions: [
      Q(
        "shami-rp05-q1",
        "Which line describes a daily habit rather than something happening only today?",
        [
          "Samer going to grab coffee right now (هَلَّق)",
          "Samer's boss calling every few minutes (عَم بِرِنّ)",
          "Dina normally drinking two cups of coffee in the morning (بِالْعَادَة بِشْرَب)",
          "Dina having an urgent email to finish right now",
        ],
        2,
        "بِالْعَادَة بِشْرَب ('usually I drink') uses the habitual ب- prefix without عَم, contrasting with the three cups she drank today."
      ),
      Q(
        "shami-rp05-q2",
        "Why is Samer stressed since 8 AM?",
        [
          "He lost an important email",
          "He's been stuck on one report while his boss keeps checking in",
          "He arrived late to the office",
          "His internet stopped working",
        ],
        1,
        "He has been working on the same report (نَفْس التَّقْرِير) since 8 AM while his boss calls repeatedly asking if it's done."
      ),
      Q(
        "shami-rp05-q3",
        "Can Dina join Samer for lunch immediately?",
        [
          "Yes, she puts her coat on right away",
          "No, she has to skip lunch completely today",
          "She says she never eats lunch at work",
          "Not immediately — she has to finish one urgent email first, then catch up",
        ],
        3,
        "بِخَلّصُو وَبِلْحَقَك means 'I'll finish it and join/catch up with you' — she's coming right after the email."
      ),
    ],
  },

  {
    id: "shami-rp06",
    dialectId: "shami",
    unitId: "shami-u06",
    slug: "family-dinner-teta-hospitality",
    title: "Sunday Lunch at Teta's House",
    format: "story",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "The polite back-and-forth around second helpings is called تَعَازِيم. Refusing once or twice is expected etiquette — and insisting you are 'full' (شَبْعَان) will almost always earn a loving smile from Grandma and one more spoonful anyway. Always praise the cook with يِسْلَمُو إِيدِيكِي ('may your hands stay blessed'). Key words: تِيتَا = grandma · الْأَكْل = the food · وَقَالَتْ = and she said · شِي = thing · خُدْ = take · الْأَحَد = Sunday · رِحْنَا = we went · وَأُخْتِي = and my sister · بَيْت = house · لِلْغَدَا = for lunch · رِيحِة = smell of · تَبَع = of · كَانَت = was (f.) · وَاصْلَة = reaching · لَعِنْد = up to · الشَّارِع = the street · حَطَّتْ = she put · صَحْن = plate · الصَّحْن = the plate · صَحْنِي = my plate · قُدَّامِي = in front of me · صَايِر = having become · ضْعِيف = thin · أَكَلْت = I ate · الْمَقْلُوبَة = maqluba · أَزْكَى = tastier · بِالدُّنْيَا = in the world · خَلَّصْت = I finished · قُلْت = I said · وَاللَّه = honestly · ضَحْكِت = she laughed · كَمَان = more · مَامَا = mom · وَقْفَتْ = she stood · وَرَاهَا = behind her · وَهَمَسَتْ = and whispered · تْجَادِلْهَا = argue with her · مَلْعَقَة = spoonful · صْغِيرَة = small · وَخَلَاص = and that's it · ضَحَكْنَا = we laughed · كُلّنَا = all of us · وَرَجَعَتْ = and went back · عَبَّتْ = refilled · تَانِي = again · قَعَدْنَا = we sat · بِالْبَلَكُون = on the balcony · نِشْرَب = drinking · بْمَيْرَمِيَّة = with sage.",
    germanNote: null,
    sortOrder: 6,
    lines: [
      L(
        "يُوم الْأَحَد رِحْنَا أَنَا وَأُخْتِي عَلَى بَيْت تِيتَا لِلْغَدَا.",
        "yoom il-a7ad ri7na ana w ukhti 3ala beet teeta lil-ghada.",
        "On Sunday my sister and I went to Grandma's house for lunch."
      ),
      L(
        "رِيحِة الْأَكْل تَبَع تِيتَا كَانَت وَاصْلَة لَعِنْد الشَّارِع!",
        "ree7et il-akl taba3 teeta kaanat waaSle la-3ind ish-shaari3!",
        "The smell of Grandma's cooking reached all the way to the street!"
      ),
      L(
        "حَطَّتْ صَحْن كْبِير قُدَّامِي وَقَالَتْ: 'كُل، إِنْتَ صَايِر ضْعِيف!'",
        "7aTTat Sa7n kbeer 2uddaami w 2aalat: 'kul, inta Saayir D3eef!'",
        "She put a huge plate in front of me and said: 'Eat, you've gotten skinny!'"
      ),
      L(
        "أَكَلْت كُلّ الصَّحْن، وَكَانَت الْمَقْلُوبَة أَزْكَى شِي بِالدُّنْيَا.",
        "akalt kull iS-Sa7n, w kaanat il-ma2loobe azka shi bid-dunya.",
        "I ate the whole plate, and the maqluba was the tastiest thing in the world."
      ),
      L(
        "بَسّ خَلَّصْت، قُلْت: 'شَبْعَان وَاللَّه يَا تِيتَا، يِسْلَمُو إِيدِيكِي!'",
        "bass khallaSt, 2ult: 'shab3aan walla ya teeta, yislamu eedeeki!'",
        "When I finished, I said: 'I'm honestly full Grandma, bless your hands!'"
      ),
      L(
        "ضَحْكِت وَقَالَتْ: 'لَا وَلَا شِي! هَادِي مِش أَكْل، خُدْ كَمَان شْوَيّ!'",
        "Di7kit w 2aalat: 'la2 wala shi! haadi mish akl, khud kamaan shway!'",
        "She laughed and said: 'No, that was nothing! That's barely food, take a little more!'"
      ),
      L(
        "مَامَا وَقْفَتْ وَرَاهَا وَهَمَسَتْ: 'مَا تْجَادِلْهَا، خُدْ مَلْعَقَة صْغِيرَة وَخَلَاص.'",
        "maama wa2fat waraaha w hamasat: 'ma tjaadilha, khud mal3a2a Sgheere w khalaaS.'",
        "Mom stood behind her and whispered: 'Don't argue with her, take a small spoonful and that's it.'"
      ),
      L(
        "ضَحَكْنَا كُلّنَا، وَرَجَعَتْ عَبَّتْ صَحْنِي تَانِي.",
        "Di7akna kullna, w raja3at 3abbat Sa7ni taani.",
        "We all laughed, and she refilled my plate again."
      ),
      L(
        "وَبَعْد الْأَكْل، قَعَدْنَا بِالْبَلَكُون نِشْرَب شَاي بْمَيْرَمِيَّة مَعْ بَعْض.",
        "w ba3d il-akl, 2a3adna bil-balakoon nishrab shaay b-meeramiyye ma3 ba3D.",
        "And after lunch, we sat on the balcony drinking sage tea together."
      ),
    ],
    questions: [
      Q(
        "shami-rp06-q1",
        "Who is narrating this story?",
        [
          "A male grandchild (indicated by ضْعِيف and شَبْعَان)",
          "A female grandchild (indicated by شَبْعَان)",
          "A German neighbor visiting for lunch",
          "Grandma's sister",
        ],
        0,
        "Grandma says إِنْتَ صَايِر ضْعِيف ('you [m.] got thin') and the narrator calls himself شَبْعَان (masculine singular 'full')."
      ),
      Q(
        "shami-rp06-q2",
        "Why does the narrator still get a second plate after saying he is full?",
        [
          "Mom told Grandma to give him double",
          "He actually told Grandma he was still hungry",
          "His sister secretly switched their plates",
          "Grandma insists his first huge plate 'wasn't anything' — classic hospitality",
        ],
        3,
        "In Levantine hospitality, hosts playfully dismiss a polite شَبْعَان and refill the plate anyway (هَادِي مِش أَكْل)."
      ),
      Q(
        "shami-rp06-q3",
        "What practical advice does the narrator's mom give?",
        [
          "Leave the table early for the balcony",
          "Take one small spoonful instead of arguing with Grandma",
          "Give his plate to his sister",
          "Refuse loudly so Grandma stops",
        ],
        1,
        "Mom whispers مَا تْجَادِلْهَا، خُدْ مَلْعَقَة صْغِيرَة وَخَلَاص ('don't argue with her, take a small spoonful and that's it')."
      ),
    ],
  },

  {
    id: "shami-rp07",
    dialectId: "shami",
    unitId: "shami-u07",
    slug: "whatsapp-apartment-hunt-noise",
    title: "Apartment Viewing: Nice Balcony, Crazy Street",
    format: "whatsapp",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "During Levantine summers, asking about AC (مُكَيِّف), rooftop water tanks, and street noise (ضَجَّة) matters more than freshly painted walls. Advertised rents are often quoted بِلَا فَوَاتِير (without electricity, water, or building service fees). Here prices are in Jordanian dinars (1 JD = 100 piasters / قِرْش, so 'won't drop a single قِرْش' means zero discount!), and Amman speakers often say قَدِّيش as 'gaddeesh' alongside Beirut/Damascus '2addeesh'. Key words: الشَّقَّة = the apartment · اللِّي = that/which · طْلِعْت = I left · بِالتَّانِي = on the 2nd · الْفِكْرَة = the idea · مَشَاكِل = problems · كَبِيرَة = big · صْغِيرَة = small · الْمَطْبَخ = the kitchen · وَاسِع = spacious · وَالصَّالُون = and living room · مْضَوِّي = bright · الْمَصْعَد = the elevator · خَرْبَان = broken · طَابِق تَانِي = 2nd floor · التَّكْيِيف = AC · وَالْحَرّ = and heat · الْمَوْضُوع = the issue · بِالْمَرَّة = at all · وَالْجَوّ = and weather · جُوَّا = inside · مِتِل = like · الْفُرْن = the oven · وَالشَّارِع = and street · بِاللِّيل = at night · تَحْت = downstairs · كَافِيه = café · وَزَمَامِير = and honking · الْإِيجَار = the rent · تْلَتمِيَّة وَخَمْسِين = 350 · كَهْرَبَا = electricity · رَاضِي = willing · يِنَزِّل = lower (price) · خَلَاص = forget it · نَافِع = worth it · اسْتَنِّي = wait (f.) · نْشُوف = we see · الْحَدِيقَة = the park.",
    germanNote: null,
    sortOrder: 7,
    lines: [
      L(
        "هَلَّق طْلِعْت مِن الشَّقَّة اللِّي بِالتَّانِي. الْفِكْرَة حِلْوَة، بَسّ فِيه مَشَاكِل.",
        "halla2 Tli3t min ish-sha22a illi bit-taani. il-fikra 7ilwe, bass fee mashaakil.",
        "Just stepped out of the apartment on the 2nd floor. The idea is nice, but there are problems.",
        "Layla"
      ),
      L(
        "شُو؟ كَبِيرَة وَلَّا صْغِيرَة؟",
        "shu? kbeere walla Sgheere?",
        "What happened? Is it big or small?",
        "Rami"
      ),
      L(
        "الْمَطْبَخ وَاسِع وَالصَّالُون مْضَوِّي، بَسّ الْمَصْعَد خَرْبَان.",
        "il-maTbakh waasi3 w iS-Saaloon mDawwi, bass il-maS3ad kharbaan.",
        "The kitchen is spacious and the living room is bright, but the elevator is broken.",
        "Layla"
      ),
      L(
        "مِش مُشْكِلَة، طَابِق تَانِي. كِيف التَّكْيِيف وَالْحَرّ؟",
        "mish mushkile, Taabe2 taani. keef it-takyeef w il-7arr?",
        "No big deal, it's only the 2nd floor. How's the AC and the heat?",
        "Rami"
      ),
      L(
        "هَاد هُوَّ الْمَوْضُوع! مَا فِيه مُكَيِّف بِالْمَرَّة، وَالْجَوّ جُوَّا مِتِل الْفُرْن!",
        "haad huwwe il-mawDoo3! ma fee mukayyif bil-marra, w il-jaww juwwa mitl il-furn!",
        "That's the thing! There's no AC at all, and it's like an oven inside!",
        "Layla"
      ),
      L(
        "أُوف! وَالشَّارِع هَادِي بِاللِّيل؟",
        "oof! w ish-shaari3 haadi bil-leel?",
        "Ugh! And is the street quiet at night?",
        "Rami"
      ),
      L(
        "وَلَا بِالْأَحْلَام! تَحْت الْبَيْت كَافِيه، ضَجَّة وَزَمَامِير لَنُصّ اللِّيل.",
        "wala bil-a7laam! ta7t il-beet kaafee, Dajje w zamaameer la-nuSS il-leel.",
        "Not in your dreams! There's a café downstairs — noise and honking until midnight.",
        "Layla"
      ),
      L(
        "وَقَدِّيش الْإِيجَار؟",
        "w 2addeesh il-eejaar?",
        "And how much is the rent?",
        "Rami"
      ),
      L(
        "تْلَتمِيَّة وَخَمْسِين دِينَار، وَهَاد بِلَا كَهْرَبَا وَلَا مَيّ. صَاحِب الْبَيْت مِش رَاضِي يِنَزِّل قِرْش.",
        "tlatmiyye w khamseen deenaar, w haad bila kahraba walla mayy. Saa7ib il-beet mish raaDi ynazzil 2irsh.",
        "350 dinars, and that's without electricity or water. The landlord won't drop a single piaster.",
        "Layla"
      ),
      L(
        "خَلَاص، مِش نَافِع! اسْتَنِّي نْشُوف الشَّقَّة اللِّي قَرِيب مِن الْحَدِيقَة بُكْرَا.",
        "khalaaS, mish naafi3! istanni nshoof ish-sha22a illi 2areeb min il-7adee2a bukra.",
        "Forget it, not worth it! Wait till we see the apartment near the park tomorrow.",
        "Rami"
      ),
    ],
    questions: [
      Q(
        "shami-rp07-q1",
        "Which feature of the apartment did Layla actually LIKE?",
        [
          "Landlord flexible on rent",
          "Quiet street at night",
          "Working air conditioning",
          "Bright living room and spacious kitchen",
        ],
        3,
        "Layla opens with positives — الْمَطْبَخ وَاسِع وَالصَّالُون مْضَوِّي ('spacious kitchen and bright living room') — before listing the dealbreakers."
      ),
      Q(
        "shami-rp07-q2",
        "What is NOT included in the 350 JD monthly rent?",
        [
          "Use of the kitchen",
          "The café downstairs",
          "Electricity and water bills",
          "Access to the second floor",
        ],
        2,
        "بِلَا كَهْرَبَا وَلَا مَيّ means 'without electricity or water' — those utilities come on top of the 350 JD."
      ),
      Q(
        "shami-rp07-q3",
        "How does Rami react to the broken elevator vs the noise and heat?",
        [
          "He shrugs off the elevator (2nd floor) but drops the flat after hearing about no AC, café noise, and rigid rent",
          "He tells Layla to sign the lease tonight",
          "He asks to negotiate the electricity bill with the café",
          "He refuses immediately because of the elevator",
        ],
        0,
        "Rami says مِش مُشْكِلَة، طَابِق تَانِي for the elevator, then finally concludes مِش نَافِع and pivots to the park apartment tomorrow."
      ),
    ],
  },

  {
    id: "shami-rp08",
    dialectId: "shami",
    unitId: "shami-u08",
    slug: "voice-note-chaotic-yesterday",
    title: "Voice Note: You Won't Believe Yesterday",
    format: "voice_note",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "Fast Shami disaster stories lean on punchy fillers like تْخَيَّل ('imagine!') and عَن جَدّ ('for real!'), then wrap everything up with عَلَى كُلّ حَال ('anyway') and a laugh — drama told lightly so your friends giggle instead of worrying. Key words: إِمْبَارِح = yesterday · أَغْرَب = weirdest · بِحَيَاتِي = in my life · الْمُنَبِّه = the alarm · رَنّ = rang · فَنِمْت = so I slept · زِيَادَة = extra · وَصِحِيت = and woke up · لَبِسْت = I got dressed · وَرَكِضْت = and ran · عَالْمَوْقِف = to the stop · الْبَاص = the bus · رَاح = left · قَبْلِي = before me · بِدَقِيقَة = by a minute · قَهْوَتِي = my coffee · بِالسَّيَّارَة = in the car · وَقَّفْت = I braked · وَكَبَّيْتْهَا = and spilled it · قَمِيصِي الْأَبْيَض = my white shirt · رِجِعْت = I went back · عَالْبَيْت = home · عَشَان = to · أَغَيِّر = change · وَلَمَّا = and when · سَكَّرْت = I shut · الْبَاب = the door · انْتَبَهْت = I realized · الْمَفَاتِيح = the keys · جُوَّا = inside · وَكَمَان = and also · طَفَى شَحْن = died (battery) · أَرِنّ = I call · أَخُوي = my brother · ضَلَّيْت = I kept · أَسْتَنَّى = waiting · عَالدَّرَج = on the stairs · كَامْلَة = full · بِالشَّمْس = in the sun · لَحَدّ = until · رَجِع = came back · بِالْآخِر = in the end · أَكَلْنَا = we ate · سَوَا = together · ضِحِك = laughter.",
    germanNote: null,
    sortOrder: 8,
    lines: [
      L(
        "تْخَيَّل شُو صَار مَعِي إِمْبَارِح! كَان أَغْرَب يُوم بِحَيَاتِي.",
        "tkhayyal shu Saar ma3i imbaari7! kaan aghrab yoom b-7ayaati.",
        "Imagine what happened to me yesterday! It was the weirdest day of my life."
      ),
      L(
        "الْمُنَبِّه مَا رَنّ الصُّبْح، فَنِمْت زِيَادَة وَصِحِيت السَّاعَة تِسْعَة!",
        "il-munabbih ma rann iS-Sub7, fa-nimt ziyaade w Si7eet is-saa3a tis3a!",
        "The alarm didn't go off in the morning, so I overslept and woke up at nine!"
      ),
      L(
        "لَبِسْت بِسُرْعَة وَرَكِضْت عَالْمَوْقِف، بَسّ الْبَاص رَاح قَبْلِي بِدَقِيقَة.",
        "labist b-sur3a w rakiDt 3al-maw2if, bass il-baaS raa7 2abli b-da2ee2a.",
        "I got dressed fast and ran to the stop, but the bus left a minute before me."
      ),
      L(
        "وَأَنَا بِشْرَب قَهْوَتِي بِالسَّيَّارَة، وَقَّفْت فَجْأَة وَكَبَّيْتْهَا عَلَى قَمِيصِي الْأَبْيَض!",
        "w ana bishrab 2ahwti bis-sayyaara, wa22aft faj2a w kabbeetha 3ala 2ameeSi il-abyaD!",
        "While drinking my coffee in the car, I braked suddenly and spilled it on my white shirt!"
      ),
      L(
        "رِجِعْت عَالْبَيْت عَشَان أَغَيِّر، وَلَمَّا سَكَّرْت الْبَاب انْتَبَهْت: نْسِيت الْمَفَاتِيح جُوَّا!",
        "riji3t 3al-beet 3ashaan aghayyir, w lamma sakkart il-baab intabaht: nseet il-mafaatee7 juwwa!",
        "I went back home to change, and when I shut the door I realized: I forgot the keys inside!"
      ),
      L(
        "وَكَمَان، تِلِيفُونِي طَفَى شَحْن! مَا عَرَفْت كِيف أَرِنّ عَلَى أَخُوي.",
        "w kamaan, teleefooni Tafa sha7n! ma 3araft keef arinn 3ala akhooy.",
        "And on top of that, my phone died! I couldn't figure out how to call my brother."
      ),
      L(
        "ضَلَّيْت أَسْتَنَّى عَالدَّرَج سَاعَة كَامْلَة بِالشَّمْس لَحَدّ مَا رَجِع!",
        "Dalleet astanna 3ad-daraj saa3a kaamle bish-shams la-7add ma raji3!",
        "I ended up waiting on the stairs a full hour in the sun until he came back!"
      ),
      L(
        "بِالْآخِر أَكَلْنَا شَاوَرْمَا سَوَا وَفَرَطْنَا ضِحِك عَلَى كُلّ الْمَوْقِف.",
        "bil-aakhir akalna shaawarma sawa w faraTna Di7ik 3ala kull il-maw2if.",
        "In the end we ate shawarma together and cracked up laughing at the whole situation."
      ),
      L(
        "عَلَى كُلّ حَال، الْحَمْدُ لِلَّه عَلَى السَّلَامَة. دِقّلِي اللِّيلَة وَبَحْكِيلَك الْبَاقِي!",
        "3ala kull 7aal, il-7amdu lilla 3as-salaame. di22li il-leela w ba7keelak il-baa2i!",
        "Anyway, thank God I survived. Call me tonight and I'll tell you the rest!"
      ),
    ],
    questions: [
      Q(
        "shami-rp08-q1",
        "What started the whole chain reaction of mishaps?",
        [
          "He lost his wallet on the bus",
          "His alarm didn't ring, so he woke up late at nine",
          "His brother locked him out as a prank",
          "His car ran out of gas",
        ],
        1,
        "Line 2 reveals the trigger: الْمُنَبِّه مَا رَنّ الصُّبْح ('the alarm didn't ring in the morning'), causing him to wake up at 9."
      ),
      Q(
        "shami-rp08-q2",
        "Why couldn't he call his brother after locking himself out?",
        [
          "His phone battery died (طَفَى شَحْن)",
          "He was too embarrassed to call",
          "He didn't know his brother's number",
          "He left his phone inside next to the keys",
        ],
        0,
        "تِلِيفُونِي طَفَى شَحْن literally means 'my phone went out of charge' — so he waited on the stairs for an hour."
      ),
      Q(
        "shami-rp08-q3",
        "How does the speaker feel about yesterday by the end of the voice note?",
        [
          "Still furious at his brother",
          "Anxious about tomorrow morning",
          "Good-humored and laughing it off over shawarma",
          "Regretful that he went outside at all",
        ],
        2,
        "فَرَطْنَا ضِحِك ('we burst out laughing') and الْحَمْدُ لِلَّه عَلَى السَّلَامَة show he turned the chaos into a funny story."
      ),
    ],
  },

  {
    id: "shami-rp09",
    dialectId: "shami",
    unitId: "shami-u09",
    slug: "whatsapp-late-friend-traffic",
    title: "On My Way (Stuck at the Circle)",
    format: "whatsapp",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "In Amman, Beirut, and Damascus, خَمْس دَقَايِق ('five minutes') from a friend in أَزْمَة (rush-hour traffic) famously stretches into half an hour. Showing up with a cold coffee peace offering (جَايِبْلِك) buys instant forgiveness! Key words: رَشْوَة = bribe · يَزَن = Yazan · صِرْت = you got to · قَاعِدَة = sitting (f.) · بِالْكَافِيه = at the café · هَيِّنِي = here I am · عَالطَّرِيق = on the road · وَبَكُون = and I'll be · احْكِيلِي = tell me · الصَّرَاحَة = the truth · اعْتِرَاف = confession · عَالْقَان = stuck · بِالْأَزْمَة = in traffic · عِنْد = near/at · الدَّوَّار الْخَامِس = 5th Circle · الشَّارِع كُلُّو = the whole street · حَدَا = anyone · بِتْحَرَّك = is moving · أَخَذْت = I took · تَحْوِيلَة جَانِبِيَّة = side detour · بِتُوصَل = you arrive · قَبْل = before · يِبْرُد = gets cold · الْأَكْل = the food · أَطْلُب = I order · لَحَالِي = by myself · اسْتَنِّي = wait (f.) · مَارِق = passing by · حَيّ = neighborhood · الْقَهْوَة = coffee · آيْس لَاتِيه = iced latte · مَقْبُولَة = acceptable · تْكُون = be · بَارْدَة = cold · سُخْنَة = hot.",
    germanNote: null,
    sortOrder: 9,
    lines: [
      L(
        "يَزَن، وِين صِرْت؟ سَاعَة وَأَنَا قَاعِدَة بَسْتَنَّى بِالْكَافِيه!",
        "Yazan, ween Sirt? saa3a w ana 2aa3de bastanna bil-kaafee!",
        "Yazan, where are you at? I've been sitting here waiting at the café forever!",
        "Hana"
      ),
      L(
        "هَيِّنِي جَاي عَالطَّرِيق! خَمْس دَقَايِق وَبَكُون عِنْدِك.",
        "hayyini jaay 3aT-Taree2! khams da2aayi2 w bakoon 3indik.",
        "I'm right on the way! Five minutes and I'll be there.",
        "Yazan"
      ),
      L(
        "خَمْس دَقَايِق وَلَّا خَمْس دَقَايِق تَبَعَك؟ احْكِيلِي الصَّرَاحَة!",
        "khams da2aayi2 walla khams da2aayi2 taba3ak? i7keeli iS-Saraa7a!",
        "Real five minutes or your kind of five minutes? Tell me the truth!",
        "Hana"
      ),
      L(
        "طَيِّب اعْتِرَاف: أَنَا عَالْقَان بِالْأَزْمَة عِنْد الدَّوَّار الْخَامِس.",
        "Tayyib i3tiraaf: ana 3aal2aan bil-azme 3ind id-dawwaar il-khaamis.",
        "Okay confession: I'm stuck in traffic near the 5th Circle.",
        "Yazan"
      ),
      L(
        "عَرَفْت! الشَّارِع كُلُّو وَاقِف؟",
        "3araft! ish-shaari3 kullo waa2if?",
        "I knew it! Is the whole street at a standstill?",
        "Hana"
      ),
      L(
        "وَاقِف تَمَام، مَا حَدَا عَم بِتْحَرَّك! بَسّ أَخَذْت تَحْوِيلَة جَانِبِيَّة هَلَّق.",
        "waa2if tamaam, ma 7ada 3am bit7arrak! bass akhadht ta7weele jaanibiyye halla2.",
        "Completely stopped, nobody's moving! Though I just took a side detour.",
        "Yazan"
      ),
      L(
        "لِسَّا بِتُوصَل قَبْل مَا يِبْرُد الْأَكْل وَلَّا أَطْلُب لَحَالِي؟",
        "lissa btooSal 2abl ma yibrud il-akl walla aTlub la-7aali?",
        "Are you still getting here before food gets cold, or should I order for myself?",
        "Hana"
      ),
      L(
        "اسْتَنِّي، أَنَا مَارِق مِن حَيّ الْقَهْوَة — جَايِبْلِك آيْس لَاتِيه رَشْوَة!",
        "istanni, ana maari2 min 7ayy il-2ahwe — jaayiblik aays laatee rashwe!",
        "Hold on, I'm passing by the coffee shop — I'm bringing you an iced latte as a bribe!",
        "Yazan"
      ),
      L(
        "هُف! هَيْ رَشْوَة مَقْبُولَة — بَسّ تْكُون بَارْدَة، مَا بِدِّي يَاهَا سُخْنَة!",
        "huf! hay rashwe ma2boole — bass tkoon baarde, ma biddi yaaha sukhne!",
        "Phew! That's an acceptable bribe — as long as it's cold, I don't want it lukewarm!",
        "Hana"
      ),
    ],
    questions: [
      Q(
        "shami-rp09-q1",
        "How do we know from the Arabic grammar that Hana is female?",
        [
          "She uses أَطْلُب instead of بَطْلُب",
          "She uses the feminine participle قَاعِدَة, and Yazan uses -ِك in عِنْدِك and جَايِبْلِك",
          "Yazan calls her يَا أُخْتِي directly",
          "The café name is feminine",
        ],
        1,
        "قَاعِدَة ('sitting', f.) plus the feminine 2nd-person suffixes in عِنْدِك ('with you'), جَايِبْلِك ('bringing you'), and اسْتَنِّي ('wait', f.) confirm Hana is female."
      ),
      Q(
        "shami-rp09-q2",
        "Why doesn't Hana believe Yazan when he first says 'five minutes'?",
        [
          "He already canceled earlier",
          "His car is at the mechanic",
          "She can see him sitting across the street",
          "She teases him about his habit of stretching 'five minutes' — and he admits he's stuck at the 5th Circle",
        ],
        3,
        "Hana distinguishes 'real five minutes' from خَمْس دَقَايِق تَبَعَك ('your five minutes'), pushing Yazan to confess he's stuck in traffic."
      ),
      Q(
        "shami-rp09-q3",
        "What peace offering convinces Hana to wait instead of ordering alone?",
        [
          "A cold iced latte he's grabbing on the way",
          "Swearing he won't be late next week",
          "Paying for the whole dinner",
          "A free taxi ride home",
        ],
        0,
        "Yazan calls the iced latte a رَشْوَة ('bribe'), and Hana immediately softens on condition it stays cold."
      ),
    ],
  },

  {
    id: "shami-rp10",
    dialectId: "shami",
    unitId: "shami-u10",
    slug: "whatsapp-weekend-dead-sea-ajloun",
    title: "Dead Sea or Ajloun Mountains This Friday?",
    format: "whatsapp",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "Friday (يُوم الْجُمْعَة) is the centerpiece of the Levantine weekend. Because low-lying valleys like the Dead Sea turn scorching in summer, friends head north into cool pine-covered hills like Ajloun (Jordan) or Mount Lebanon to picnic in the breeze. Key words: رَأْيْكُم = your opinion · نِنْزِل = we go down · عَالْبَحْر الْمَيِّت = to the Dead Sea · زَيْد = Zaid · الطَّقْس = the weather · يْكُون = will be · نَار = scorching · وَتْلَاتِين = and thirty · دَرَجَة = degrees · حَقّ = right · حَدَا = anyone · بِقْدَر = can · يِتْنَفَّس = breathe · الْحَرّ = the heat · فِكْرَة = idea · غَابَات عَجْلُون = Ajloun forests · هْنَاك = there · بَرَّاد = cool · بَيْن = between · الشَّجَر = the trees · خَلَاص = alright · مُوَافِق = agreed · إِمْتَى = when · أَحْسَن = better · عَشَان = because of · خَلُّونَا = let's · أَجِيب = I bring · سَنْدْوِيشَات = sandwiches · وَفَوَاكِه = and fruit · الْقَهْوَة = coffee · وَالْمَيّ الْبَارْدَة = and cold water · إِذَا = if · نِزْلِت = fell · بْنِقْعُد = we sit · بِكَافِيه = in a café · الْقَلْعَة = the castle.",
    germanNote: null,
    sortOrder: 10,
    lines: [
      L(
        "شُو رَأْيْكُم نِنْزِل عَالْبَحْر الْمَيِّت يُوم الْجُمْعَة؟",
        "shu ra2ykum ninzil 3al-ba7r il-mayyit yoom il-jum3a?",
        "What do you guys think about heading down to the Dead Sea on Friday?",
        "Zaid"
      ),
      L(
        "لَا يَا زَيْد! شِفْت الطَّقْس؟ رَح يْكُون شُوب نَار، تِسْعَة وَتْلَاتِين دَرَجَة!",
        "la2 ya Zeed! shift iT-Ta2s? ra7 ykoon shoob naar, tis3a w tlateen daraje!",
        "No way, Zaid! Did you check the weather? It's gonna be blazing hot — 39 degrees!",
        "Nour"
      ),
      L(
        "مَعِك حَقّ، مَا حَدَا بِقْدَر يِتْنَفَّس بِهَاد الْحَرّ!",
        "ma3ik 7a22, ma 7ada bi2dar yitnaffas b-haad il-7arr!",
        "You're right, nobody can even breathe in heat like that!",
        "Firas"
      ),
      L(
        "طَيِّب، فِكْرَة تَانْيَة: نِطْلَع عَلَى غَابَات عَجْلُون؟",
        "Tayyib, fikra taanye: niTla3 3ala ghaabaat 3ajloon?",
        "Okay, alternative plan: head up to the Ajloun forests?",
        "Firas"
      ),
      L(
        "يَا سَلَام! هْنَاك بَرَّاد وَفِيه هَوَا بَارِد بَيْن الشَّجَر.",
        "ya salaam! hnaak barraad w fee hawa baarid been ish-shajar.",
        "Oh awesome! It's cool up there with a nice breeze through the trees.",
        "Nour"
      ),
      L(
        "خَلَاص مُوَافِق! إِمْتَى رَح نِطْلَع؟ بَكِّير أَحْسَن عَشَان الشَّمْس.",
        "khalaaS muwaafi2! eemta ra7 niTla3? bakkeer a7san 3ashaan ish-shams.",
        "Alright, I'm in! When are we leaving? Early is better because of the sun.",
        "Zaid"
      ),
      L(
        "خَلُّونَا نِطْلَع السَّاعَة تْمَانْيَة الصُّبْح. وَأَنَا رَح أَجِيب مَعِي سَنْدْوِيشَات وَفَوَاكِه.",
        "khalloona niTla3 is-saa3a tmaanye iS-Sub7. w ana ra7 ajeeb ma3i sandweeshaat w fawaakih.",
        "Let's head out at 8 in the morning. And I'll bring sandwiches and fruit with me.",
        "Firas"
      ),
      L(
        "وَأَنَا رَح أَجِيب الْقَهْوَة وَالْمَيّ الْبَارْدَة!",
        "w ana ra7 ajeeb il-2ahwe w il-mayy il-baarde!",
        "And I'll bring the coffee and cold water!",
        "Nour"
      ),
      L(
        "إِذَا نِزْلِت شِتَا فَجْأَة، مَا فِي مُشْكِلَة: بْنِقْعُد بِكَافِيه قَرِيب مِن الْقَلْعَة!",
        "idha nizlit shita faj2a, ma fi mushkile: bni23ud b-kaafee 2areeb min il-2al3a!",
        "If it suddenly rains, no problem: we'll sit in a café near the castle!",
        "Zaid"
      ),
    ],
    questions: [
      Q(
        "shami-rp10-q1",
        "Why does Nour reject Zaid's first idea of going to the Dead Sea?",
        [
          "She dislikes swimming with friends",
          "She doesn't have a car to drive there",
          "The forecast says it will be scorching hot (39°C)",
          "The Dead Sea is closed on Fridays",
        ],
        2,
        "Nour warns رَح يْكُون شُوب نَار, تِسْعَة وَتْلَاتِين دَرَجَة ('it's going to be blazing hot, 39 degrees')."
      ),
      Q(
        "shami-rp10-q2",
        "Who is responsible for bringing coffee and cold water?",
        [
          "Nour",
          "They plan to buy everything at the castle café",
          "Zaid",
          "Firas",
        ],
        0,
        "Firas brings sandwiches and fruit; Nour follows with وَأَنَا رَح أَجِيب الْقَهْوَة وَالْمَيّ الْبَارْدَة ('I'll bring the coffee and cold water')."
      ),
      Q(
        "shami-rp10-q3",
        "What is the group's backup plan if sudden rain hits?",
        [
          "Drive straight back to Amman",
          "Wait inside the car until it clears",
          "Reschedule for Saturday",
          "Sit in a café near the castle",
        ],
        3,
        "Zaid sets the Plan B: إِذَا نِزْلِت شِتَا فَجْأَة ... بْنِقْعُد بِكَافِيه قَرِيب مِن الْقَلْعَة."
      ),
    ],
  },

  {
    id: "shami-rp11",
    dialectId: "shami",
    unitId: "shami-u12",
    slug: "pharmacy-headache-cold",
    title: "Late-Evening Stop at the Pharmacy",
    format: "dialogue",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "Neighborhood pharmacists (صَيْدَلِي) across the Levant are trusted first stops for colds, headaches, and everyday aches — greeting them as دُكْتُور is natural respect. Care blessings like سَلَامْتِك and مَا عَلِيكِي شَرّ ('may no harm touch you') are essential social warmth. Key words: لِلصُّدَاع = for headache · وَالرَّشْح = and cold · وَسَلَامْتِك = get well (f.) · بِتْحِسِّي = you feel (f.) · بِالضَّبْط = exactly · إِمْبَارِح = yesterday · جِسْمِي = my body · مْكَسَّر = aching · وَتَعْبَانَة = and tired (f.) · قُحَّة = cough · رَشْح = cold · وَمُنْخَارِي = and my nose · مْسَكَّر = blocked · مُمْتَاز = good · خُدِي = take (f.) · الْحُبُوب = the pills · الْأَكْل = eating · تْلَت مَرَّات = three times · بِالْيُوم = a day · الْبَخَّاخ = the spray · لِلْمُنْخَار = for the nose · انْتِبْهِي = be careful (f.) · بِتْنَعِّس = makes sleepy · النَّوْم = sleep.",
    germanNote: null,
    sortOrder: 11,
    lines: [
      L(
        "مَسَا الْخِير دُكْتُور. مُمْكِن شِي لِلصُّدَاع وَالرَّشْح؟",
        "masa il-kheer duktoor. mumkin shi liS-Sudaa3 w ir-rash7?",
        "Good evening, doctor. Could I get something for a headache and a cold?",
        "Tala"
      ),
      L(
        "أَهْلًا وَسَلَامْتِك! شُو بِتْحِسِّي بِالضَّبْط؟",
        "ahla w salaamtik! shu bit7issi biD-DabT?",
        "Hello and get well soon! What are you feeling exactly?",
        "Pharmacist"
      ),
      L(
        "رَاسِي بْيُوجَعْنِي كْتِير مِن إِمْبَارِح، وَحَاسَّة جِسْمِي كُلُّو مْكَسَّر وَتَعْبَانَة.",
        "raasi byooja3ni kteer min imbaari7, w 7aasse jismi kullo mkassar w ta3baane.",
        "My head has been hurting a lot since yesterday, and my whole body feels wrecked and exhausted.",
        "Tala"
      ),
      L(
        "عِنْدِك حَرَارَة وَلَّا قُحَّة؟",
        "3indik 7araara walla 2u77a?",
        "Do you have a fever or a cough?",
        "Pharmacist"
      ),
      L(
        "لَا، مَا عِنْدِي حَرَارَة، بَسّ رَشْح خَفِيف وَمُنْخَارِي مْسَكَّر.",
        "la2, ma 3indi 7araara, bass rash7 khafeef w munkhaari msakkar.",
        "No, I don't have a fever, just a mild cold and a stuffy nose.",
        "Tala"
      ),
      L(
        "مُمْتَاز. وَعِنْدِك حَسَاسِيَّة مِن أَيّ دَوَا؟",
        "mumtaaz. w 3indik 7asaasiyye min ayy dawa?",
        "Good. And do you have an allergy to any medication?",
        "Pharmacist"
      ),
      L(
        "لَا، الْحَمْدُ لِلَّه مَا عِنْدِي حَسَاسِيَّة.",
        "la2, il-7amdu lilla ma 3indi 7asaasiyye.",
        "No, thank God I don't have any allergies.",
        "Tala"
      ),
      L(
        "تَمَام، خُدِي هَيْ الْحُبُوب: حَبَّة بَعْد الْأَكْل تْلَت مَرَّات بِالْيُوم، وَهَاد الْبَخَّاخ لِلْمُنْخَار.",
        "tamaam, khudi hay il-7uboob: 7abbe ba3d il-akl tlat marraat bil-yoom, w haad il-bakhkhaakh lil-munkhaar.",
        "Alright, take these pills: one pill after eating, three times a day, and this spray for your nose.",
        "Pharmacist"
      ),
      L(
        "انْتِبْهِي، حَبِّة اللِّيل بِتْنَعِّس شْوَيّ، خُدِيهَا قَبْل النَّوْم. مَا عَلِيكِي شَرّ!",
        "intibhi, 7abbet il-leel bitna33is shway, khudeeha 2abl in-noom. ma 3aleeki sharr!",
        "Be careful, the night pill makes you a bit sleepy, take it before bed. Hope you feel better soon!",
        "Pharmacist"
      ),
    ],
    questions: [
      Q(
        "shami-rp11-q1",
        "Which symptom does Tala explicitly say she does NOT have?",
        [
          "Stuffy nose",
          "Body aches / tiredness",
          "Headache",
          "Fever (حَرَارَة)",
        ],
        3,
        "She answers لَا، مَا عِنْدِي حَرَارَة ('no, I don't have a fever'), confirming only a headache, exhaustion, and a mild cold."
      ),
      Q(
        "shami-rp11-q2",
        "How should Tala take the pills?",
        [
          "Three pills all at once at night",
          "One pill after eating, three times a day",
          "Two pills every time her nose feels blocked",
          "One pill before breakfast only",
        ],
        1,
        "حَبَّة بَعْد الْأَكْل تْلَت مَرَّات بِالْيُوم specifies one pill after meals, three times daily."
      ),
      Q(
        "shami-rp11-q3",
        "Why does the pharmacist tell Tala to take the night pill before bed?",
        [
          "It tastes extremely bitter",
          "It only works if taken with cold water",
          "It makes you sleepy (بِتْنَعِّس)",
          "She is slightly allergic to it",
        ],
        2,
        "بِتْنَعِّس شْوَيّ ('it makes you a little sleepy') explains why the pharmacist warns her to save it for bedtime."
      ),
    ],
  },

  {
    id: "shami-rp12",
    dialectId: "shami",
    unitId: "shami-u11",
    slug: "late-night-balcony-future-plans",
    title: "Midnight Tea on the Balcony",
    format: "dialogue",
    cefrBand: "A2-bridge",
    difficulty: 5,
    culturalNote:
      "Late-night heart-to-hearts (فَضْفَضَة) over quiet balcony tea are where real Shami fluency shines. Closing uncertain life choices with اللَّه يِكْتِب اللِّي فِيه الْخِير ('may God write whatever holds goodness') isn't giving up — it gives permission to breathe. Key words: صَرَاحَة = honestly · عَلَيْك = for you · هُمِّي = they · رَنَا = Rana · صَارْلِك = you've been (f.) · سَاكْتَة = quiet (f.) · بَالِك = your mind · بِسْمَعَك = I listen to you · بِفَكِّر = I'm thinking · أَتْرُك = leave · وَأَفْتَح = and open · مَشْرُوعِي = my project · الصْغِير = small · عَن جَدّ = seriously · شُغْلَك = your job · ثَابِت = stable · وَمَعَاشُو = and its pay · الْمُشْكِل = the problem · كَامْلَة = full · فَاهْمَة = understanding (f.) · الْأَمَان = security · لَحَالُو = alone · بِكْفِي = is enough · مْخَنُوق = suffocated · أَحْكِي = talk · أَهْلِي = my family · بِحِبُّو = love (pl.) · الْوَظِيفَة الثَّابْتَة = steady job · حَقّ = right · خَايْفِين = worried (pl.) · ضِدَّك = against you · جَرِّب = try · بِالْمَشْرُوع = with the project · عَجَنَب = on the side · الْأَوَّل = first · فِكْرَة ذَكِيَّة = smart idea · خُطْوَة بِخُطْوَة = step by step · بِصِير = happens · الْوَقْت = time · خُدْ وَقْتَك = take your time.",
    germanNote: null,
    sortOrder: 12,
    lines: [
      L(
        "رَنَا، صَارْلِك نُصّ سَاعَة سَاكْتَة! مَشْغُول بَالِك بْشِي؟",
        "Rana, Saarlik nuSS saa3a saakte! mashghool baalik b-shi?",
        "Rana, you've been quiet for half an hour! Something on your mind?",
        "Bilal"
      ),
      L(
        "لَا، بَسّ أَنَا اللِّي عَم بِسْمَعَك. صَرَاحَة، كَمَان إِنْتَ هَادِي الْيُوم.",
        "la2, bass ana illi 3am bisma3ak. Saraa7a, kamaan inta haadi il-yoom.",
        "No, I'm just listening to you. Honestly, you've been unusually quiet too today.",
        "Rana"
      ),
      L(
        "صَرَاحَة إِي، عَم بِفَكِّر أَتْرُك شُغْلِي وَأَفْتَح مَشْرُوعِي الصْغِير.",
        "Saraa7a ee, 3am bifakkir atruk shughli w afta7 mashroo3i iS-Sgheer.",
        "Honestly yeah, I'm thinking about leaving my job and opening my own small project.",
        "Bilal"
      ),
      L(
        "عَن جَدّ؟ بَسّ شُغْلَك ثَابِت وَمَعَاشُو مْنِيح!",
        "3an jadd? bass shughlak thaabit w ma3aasho mnee7!",
        "Seriously? But your job is stable and pays well!",
        "Rana"
      ),
      L(
        "هَاد هُوَّ الْمُشْكِل! يَعْنِي، سَنَة كَامْلَة وَأَنَا حَاسِّس إِنِّي مِش مَبْسُوط فِيه.",
        "haad huwwe il-mushkil! ya3ni, sane kaamle w ana 7aassis inni mish mabsooT fee.",
        "That's the whole problem! I mean, it's been a full year and I feel like I'm not happy there.",
        "Bilal"
      ),
      L(
        "فَاهْمَة عَلَيْك. لَأَنّو الْأَمَان لَحَالُو مَا بِكْفِي إِذَا إِنْتَ كُلّ يُوم مْخَنُوق.",
        "faahme 3aleek. la2enno il-amaan la-7aalo ma bikfi idha inta kull yoom mkhanoo2.",
        "I get you. Because stability alone isn't enough if you feel suffocated every day.",
        "Rana"
      ),
      L(
        "بَسّ خَايِف أَحْكِي مَعْ أَهْلِي، عَشَان هُمِّي بِحِبُّو الْوَظِيفَة الثَّابْتَة.",
        "bass khaayif a7ki ma3 ahli, 3ashaan hummi bi7ibbu il-waZeefe ith-thaabte.",
        "I'm just scared to talk to my family, because they really love a steady desk job.",
        "Bilal"
      ),
      L(
        "مَعَك حَقّ، بَسّ هُمِّي خَايْفِين عَلَيْك، مِش ضِدَّك. جَرِّب ابْدَا بِالْمَشْرُوع عَجَنَب الْأَوَّل.",
        "ma3ak 7a22, bass hummi khaayfeen 3aleek, mish Diddak. jarrib ibda bil-mashroo3 3a-janab il-awwal.",
        "Fair point, though they're worried about you, not against you. Try starting the project on the side first.",
        "Rana"
      ),
      L(
        "وَاللَّه فِكْرَة ذَكِيَّة! خُطْوَة بِخُطْوَة، وَبَشُوف اللِّي بِصِير مَعْ الْوَقْت.",
        "walla fikra dhakiyye! khuTwe b-khuTwe, w bashoof illi biSeer ma3 il-wa2t.",
        "That's genuinely a smart idea! Step by step, and I'll see what happens over time.",
        "Bilal"
      ),
      L(
        "خُدْ وَقْتَك يَا صَاحْبِي. وَاللَّه يِكْتِبْلَك اللِّي فِيه الْخِير!",
        "khud wa2tak ya Saa7bi. w alla yiktiblak illi fee il-kheer!",
        "Take your time, my friend. And may God write whatever holds the best for you!",
        "Rana"
      ),
    ],
    questions: [
      Q(
        "shami-rp12-q1",
        "What is the core tension keeping Bilal up at night?",
        [
          "He's torn between a stable, well-paid job and being unhappy for a whole year",
          "He wants to move to Germany immediately without telling anyone",
          "Rana doesn't want him to change careers",
          "He got fired from his job and needs fast cash",
        ],
        0,
        "He acknowledges his job is stable (ثَابِت), yet confesses سَنَة كَامْلَة وَأَنَا حَاسِّس إِنِّي مِش مَبْسُوط ('a full year feeling unhappy')."
      ),
      Q(
        "shami-rp12-q2",
        "How does Rana reframe Bilal's fear of telling his family?",
        [
          "She tells him to hide it from them forever",
          "She agrees they are controlling and against him",
          "She says they worry out of care (خَايْفِين عَلَيْك), not because they're against him (مِش ضِدَّك)",
          "She offers to call his parents for him tomorrow",
        ],
        2,
        "Rana distinguishes خَايْفِين عَلَيْك ('worried for you') from ضِدَّك ('against you') — warm realism rather than blind cheerleading."
      ),
      Q(
        "shami-rp12-q3",
        "What practical compromise does Rana suggest?",
        [
          "Quit tomorrow morning before anyone notices",
          "Start the project on the side first (عَجَنَب) before quitting",
          "Ask his boss for a promotion instead",
          "Wait five more years before trying anything",
        ],
        1,
        "جَرِّب ابْدَا بِالْمَشْرُوع عَجَنَب الْأَوَّل proposes starting the side project first so Bilal can move step by step (خُطْوَة بِخُطْوَة)."
      ),
    ],
  },

  {
    id: "shami-rp13",
    dialectId: "shami",
    unitId: "shami-u13",
    slug: "cafe-bill-and-clock-time-amman",
    title: "Splitting the Bill at 6:30",
    format: "menu_street",
    cefrBand: "A1",
    difficulty: 2,
    culturalNote:
      "In Amman cafés, friends often playfully fight to pay the whole bill (عَلَى حْسَابِي — 'on me!'). Clock times pair السَّاعَة with نُصّ ('half past') and رُبْع ('quarter past'), and bills are quoted in Jordanian dinars (دِينَار) and piasters (قِرْش). Key words: دَنَانِير = dinars · الْبَاقِي = the change · قَدِّيش = how much · بَحِسّ = I feel · صَار = became · وَقْت = time · نِطْلَع = we leave · الْحِسَاب = the bill · هُون = here · تْفَضَّلُوا = here you go (pl.) · شَاي = tea · بْنَعْنَع = with mint · وَحْدِة = one (f.) · قَهْوَة وَسَط = medium coffee · وَكَاسِة مَيّ = and glass of water · الْكُلّ = total · تْمَان = eight · خَلَاص = that's it · عَشَر = ten · وَاللَّه = really · مَرَّة = time · بِتِدْفَع = you pay · خَلِّينِي = let me · أَدْفَع = I pay · أَرْبَع = four · بِتْحِبُّوا = would you like (pl.) · صَرْف فْكَّة = small change · خَلِّي = keep · لَإِلَك = for you · إِيدَيْك = your hands · صَحْتِين = enjoy.",
    germanNote: null,
    sortOrder: 13,
    lines: [
      L(
        "قَدِّيش السَّاعَة هَلَّق؟ بَحِسّ إنّو صَار وَقْت نِطْلَع.",
        "2addeesh is-saa3a halla2? ba7iss inno Saar wa2t niTla3.",
        "What time is it now? I feel like it's time for us to head out.",
        "Nadia"
      ),
      L(
        "السَّاعَة سِتِّة وَنُصّ! لَوْ سَمَحْت، الْحِسَاب هُون.",
        "is-saa3a sitte w nuSS! law sama7t, il-7saab hoon.",
        "It's six thirty! Excuse me, the bill here please.",
        "Karim"
      ),
      L(
        "تْفَضَّلُوا: تْنَيْن شَاي بْنَعْنَع، وَحْدِة قَهْوَة وَسَط، وَكَاسِة مَيّ. الْكُلّ تْمَان دَنَانِير وَنُصّ.",
        "tfaDDalu: tneen shaay b-na3na3, wa7de 2ahwe wasaT, w kaaset mayy. il-kull tmaan danaaneer w nuSS.",
        "Here you go: two mint teas, one medium coffee, and a glass of water. That's eight and a half dinars total.",
        "Waiter"
      ),
      L(
        "خَلَاص، عَلَى حْسَابِي الْيُوم! مَعِي عَشَر دَنَانِير.",
        "khalaaS, 3ala 7saabi il-yoom! ma3i 3ashar danaaneer.",
        "That's it, it's on me today! I have ten dinars on me.",
        "Karim"
      ),
      L(
        "لَا وَاللَّه، كُلّ مَرَّة إِنْتَ بِتِدْفَع! خَلِّينِي أَدْفَع أَرْبَع دَنَانِير.",
        "la2 walla, kull marra inta btidfa3! khalleeni adfa3 arba3 danaaneer.",
        "No really, you pay every time! Let me pay four dinars.",
        "Nadia"
      ),
      L(
        "الْبَاقِي دِينَار وَنُصّ. بِتْحِبُّوا صَرْف فْكَّة؟",
        "il-baa2i deenaar w nuSS. bit7ibbu Sarf fakke?",
        "The change is one and a half dinars. Would you like small change?",
        "Waiter"
      ),
      L(
        "خَلِّي الْبَاقِي لَإِلَك، يِسْلَمُو إِيدَيْك! صَحْتِين وَبْنِشُوفَك بُكْرَا.",
        "khalli il-baa2i la-ilak, yislamu eedeek! sa7teen w bnishoofak bukra.",
        "Keep the change for yourself, bless your hands! Thanks and we'll see you tomorrow.",
        "Karim"
      ),
    ],
    questions: [
      Q(
        "shami-rp13-q1",
        "What time is it when Nadia asks?",
        [
          "Five fifteen",
          "Six thirty (سِتِّة وَنُصّ)",
          "Seven forty-five",
          "Eight thirty",
        ],
        1,
        "Karim answers السَّاعَة سِتِّة وَنُصّ ('it is six thirty')."
      ),
      Q(
        "shami-rp13-q2",
        "How much is the total café bill?",
        [
          "Five dinars",
          "Ten dinars",
          "Eight and a half dinars (تْمَان دَنَانِير وَنُصّ)",
          "Four dinars",
        ],
        2,
        "The waiter states الْكُلّ تْمَان دَنَانِير وَنُصّ ('eight and a half dinars total')."
      ),
      Q(
        "shami-rp13-q3",
        "What does Karim tell the waiter to do with the 1.5 JD change?",
        [
          "Keep it as a tip (خَلِّي الْبَاقِي لَإِلَك)",
          "Split it into two coins for Nadia",
          "Use it to pay for another coffee",
          "Bring back a receipt only",
        ],
        0,
        "خَلِّي الْبَاقِي لَإِلَك is the natural Levantine way to say 'keep the change'."
      ),
    ],
  },

  {
    id: "shami-rp14",
    dialectId: "shami",
    unitId: "shami-u15",
    slug: "airport-desk-lost-bag-shami",
    title: "Airport Desk: Where Is My Bag?",
    format: "dialogue",
    cefrBand: "A1+",
    difficulty: 3,
    culturalNote:
      "At Levantine airports, stay calm and lead with لَوْ سَمَحْت + سَاعِدْنِي. Knowing simple words for passport (جَوَاز سَفَر), suitcase (شَنْطَة), and phone number (رَقَم تِلِيفُون) solves 90% of travel hiccups fast. Key words: الطَّيَّارَة = the plane · الشَّنْطَة = the suitcase · تْسَاعِدْنِي = help me · شَنْطِتِي = my suitcase · يْهِمَّك = worry you · أَخِي = my brother · السَّفَر = travel · وَتَذْكِرِة = and ticket · إِيه = yes · سَوْدَا = black (f.) · وَكْبِيرَة = and big (f.) · وَعَلَيْهَا = and on it · فِيهَا = in it · الدْوَا = medicine · وَاللَّابْتُوب = and laptop · بِشَنْطِة الضَّهْر = in the backpack · أَوَاعِي = clothes · حَطَّيْتْهُم = you put them · عْطِينِي = give me · تِلِيفُونَك = your phone · وَعِنْوَان = and address · الْأُوتِيل = the hotel · عَرَبِيِّي = my Arabic · بَسِيط = simple · قَدِّيش = how long · بْتِاخُد = it takes · لَتُوصَل = to arrive · مُمْتَاز = great · بْتُوصَلَك = reaches you · نِتَّصِل = we call.",
    germanNote: null,
    sortOrder: 14,
    lines: [
      L(
        "لَوْ سَمَحْت، مُمْكِن تْسَاعِدْنِي؟ شَنْطِتِي مَا طِلْعِت مَعَ الطَّيَّارَة.",
        "law sama7t, mumkin tsaa3idni? shanTiti ma Til3it ma3 iT-Tayyaara.",
        "Excuse me, could you help me? My suitcase didn't come off the plane.",
        "Omar"
      ),
      L(
        "وَلَا يْهِمَّك، أَخِي. مَعَك جَوَاز السَّفَر وَتَذْكِرِة الطَّيَّارَة؟",
        "wala yhimmak, akhi. ma3ak jawaaz is-safar w tadhkiret iT-Tayyaara?",
        "Don't worry at all, brother. Do you have your passport and plane ticket with you?",
        "Agent"
      ),
      L(
        "إِيه، تْفَضَّل. الشَّنْطَة سَوْدَا وَكْبِيرَة، وَعَلَيْهَا اِسْمِي.",
        "ee, tfaDDal. ish-shanTa sooda w kbeere, w 3aleeha ismi.",
        "Yes, here you go. The suitcase is black and big, and my name is on it.",
        "Omar"
      ),
      L(
        "تَمَام. فِيهَا دْوَا ضَرُورِي أَوْ شِي غَالِي؟",
        "tamaam. feeha dwa Daroori aw shi ghaali?",
        "Got it. Is there urgent medicine or anything expensive inside?",
        "Agent"
      ),
      L(
        "لَا، الدْوَا وَاللَّابْتُوب مَعِي بِشَنْطِة الضَّهْر. بَسّ أَوَاعِي الشُّغُل هْنِيك.",
        "la2, id-dwa w il-laabtoob ma3i b-shanTet iD-Dahr. bass awaa3i ish-shughl hneek.",
        "No, the medicine and laptop are with me in my backpack. Just my work clothes are in there.",
        "Omar"
      ),
      L(
        "مْنِيح إِنَّك حَطَّيْتْهُم مَعَك! عْطِينِي رَقَم تِلِيفُونَك وَعِنْوَان الْأُوتِيل.",
        "mnee7 innak 7aTTeethum ma3ak! 3Teeni ra2am teleefoonak w 3inwaan il-ooteel.",
        "Good thing you kept them with you! Give me your phone number and hotel address.",
        "Agent"
      ),
      L(
        "آسِف، عَرَبِيِّي شْوَيّ بَسِيط. قَدِّيش بْتِاخُد الشَّنْطَة لَتُوصَل؟",
        "aasif, 3arabiyyi shway baseeT. 2addeesh btaakhud ish-shanTa la-tooSal?",
        "Sorry, my Arabic is a bit simple. How long does the suitcase take to arrive?",
        "Omar"
      ),
      L(
        "مَا تِقْلَق، عَرَبِيَّك مُمْتَاز! بُكْرَا الصُّبْح بْتُوصَلَك عَالْأُوتِيل، رَح نِتَّصِل فِيك.",
        "ma ti2la2, 3arabiyyak mumtaaz! bukra iS-Sub7 btooSalak 3al-ooteel, ra7 nittaSil feek.",
        "Don't worry, your Arabic is great! It'll reach your hotel tomorrow morning, we'll call you.",
        "Agent"
      ),
    ],
    questions: [
      Q(
        "shami-rp14-q1",
        "Which items did Omar keep safely in his backpack?",
        [
          "His work clothes and shoes",
          "His medicine and laptop",
          "Only his hotel reservation",
          "A second black suitcase",
        ],
        1,
        "Omar says الدْوَا وَاللَّابْتُوب مَعِي بِشَنْطِة الضَّهْر ('the medicine and laptop are with me in the backpack')."
      ),
      Q(
        "shami-rp14-q2",
        "How does Omar describe his missing suitcase?",
        [
          "Small and red with stickers",
          "Blue and unlocked",
          "Large and black with his name on it",
          "Gray without a name tag",
        ],
        2,
        "Line 3: الشَّنْطَة سَوْدَا وَكْبِيرَة، وَعَلَيْهَا اِسْمِي ('black and big, with my name on it')."
      ),
      Q(
        "shami-rp14-q3",
        "When does the agent promise the suitcase will reach the hotel?",
        [
          "Tomorrow morning (بُكْرَا الصُّبْح)",
          "Within twenty minutes",
          "Next Thursday",
          "He tells Omar to come back to the airport next week",
        ],
        0,
        "The agent reassures him: بُكْرَا الصُّبْح بْتُوصَلَك عَالْأُوتِيل ('it'll reach you at the hotel tomorrow morning')."
      ),
    ],
  },

  // =========================================================================
  // ALGERIAN DARJA (Algiers Urban) — 12 Graded Passages (A0+ → A2-bridge)
  // =========================================================================
  {
    id: "algerian-rp01",
    dialectId: "algerian",
    unitId: "algerian-u01",
    slug: "hosting-german-friend-algiers",
    title: "Welcome to Algiers, Jonas!",
    format: "dialogue",
    cefrBand: "A0+",
    difficulty: 1,
    culturalNote:
      "In Algiers, الدَّار دَارَك ('the house is your house') sets the tone immediately. Algerians light up whenever a foreign guest tries even a handful of real Darja phrases like لَابَاس ('all good'), تْعَيِّش ('please'), and شْوِيَّة شْوِيَّة ('slowly') instead of stiff textbook Arabic! Key words: بْزَّاف = a lot · بِيك = with you · يُونَاس = Jonas · أَمِين = Amine · مَرْيَم = Meriem · رَانِي = I am · مْلِيح = good/well · أَتَاي = tea · بْالنَّعْنَاع = with mint · قَهْوَة = coffee · ادْخُل = come in · صَحَّة = thanks · خُويَا = brother · فَرْحَان = happy · هْنَا = here · هَادَا = this · صَاحْبِي = my friend · أَلْمَانْيَا = Germany · الْعَاصِمَة = the capital · نَتْعَلَّم = I'm learning · الدَّارْجَة = Darja · تَهْدَرْهَا = you speak it · تَحَبّ = you want · وَلَّا = or · شَابَّة = beautiful (f.) · تْعَيِّشِي = please (f.) · يْعَيِّشْكُم = thank you (pl.).",
    germanNote: null,
    sortOrder: 1,
    lines: [
      L(
        "مَرْحْبَا بِيك يَا يُونَاس! ادْخُل، الدَّار دَارَك.",
        "mar7ba bik ya Jonas! dkhol, ddar darek.",
        "Welcome, Jonas! Come in, make yourself at home.",
        "Amine"
      ),
      L(
        "السَّلَام أَمِين! صَحَّة خُويَا، فَرْحَان رَانِي هْنَا.",
        "ssalam Amin! sa77a khouya, fer7an rani hna.",
        "Peace Amine! Thanks brother, I'm happy to be here.",
        "Jonas"
      ),
      L(
        "وَاش رَاكِي يَا مَرْيَم؟ هَادَا صَاحْبِي يُونَاس مْن أَلْمَانْيَا.",
        "wach raki ya Meryem? hada sa7bi Jonas men almanya.",
        "How are you, Meriem? This is my friend Jonas from Germany.",
        "Amine"
      ),
      L(
        "مَرْحْبَا بِيك فِي الْعَاصِمَة! وَاش رَاك، لَابَاس؟",
        "mar7ba bik f l3asima! wach rak, labas?",
        "Welcome to Algiers! How are you, all good?",
        "Meriem"
      ),
      L(
        "لَابَاس الْحَمْدُ لِلَّه! شْوِيَّة شْوِيَّة تْعَيِّشِي، رَانِي نَتْعَلَّم الدَّارْجَة.",
        "labas l7amdoullah! chwiya chwiya t3ayychi, rani net3allem ddarja.",
        "All good, thank God! Slowly please, I'm learning Darja.",
        "Jonas"
      ),
      L(
        "بْصَحَّتَك! تَهْدَرْهَا مْلِيح بْزَّاف.",
        "bsa77tek! tehderha mli7 bezzaf.",
        "Good on you! You speak it really well.",
        "Meriem"
      ),
      L(
        "تَحَبّ قَهْوَة وَلَّا أَتَاي بْالنَّعْنَاع؟",
        "t7ebb 9ahwa wella atay b nna3na3?",
        "Do you want coffee or mint tea?",
        "Amine"
      ),
      L(
        "أَتَاي مْلِيح بْزَّاف، صَحَّة يْعَيِّشْكُم! دْزَايَر شَابَّة بْزَّاف!",
        "atay mli7 bezzaf, sa77a y3ayyechkoum! dzayer chabba bezzaf!",
        "Tea is awesome, thanks so much! Algiers is really beautiful!",
        "Jonas"
      ),
    ],
    questions: [
      Q(
        "algerian-rp01-q1",
        "Notice Amine uses وَاش رَاكِي in line 3, while Meriem uses وَاش رَاك in line 4. Why?",
        [
          "They mean completely different questions",
          "وَاش رَاكِي is for family members only",
          "وَاش رَاكِي addresses a woman (Meriem) and وَاش رَاك addresses a man (Jonas)",
          "وَاش رَاكِي is more polite for strangers",
        ],
        2,
        "Algerian copula رَا- marks gender on 'you': رَاك (m.) for Jonas vs رَاكِي (f.) for Meriem."
      ),
      Q(
        "algerian-rp01-q2",
        "Why does Jonas say شْوِيَّة شْوِيَّة تْعَيِّشِي?",
        [
          "He wants a small cup of tea",
          "He is asking Meriem to speak slowly because he is learning Darja",
          "He is telling them he's a bit tired",
          "He only wants to stay for a short while",
        ],
        1,
        "شْوِيَّة شْوِيَّة means 'slowly / take it easy' and تْعَيِّشِي is polite feminine 'please' (to Meriem), followed by رَانِي نَتْعَلَّم الدَّارْجَة ('I'm learning Darja')."
      ),
      Q(
        "algerian-rp01-q3",
        "Which drink does Jonas choose?",
        [
          "Cold water",
          "Black coffee",
          "Half-milk coffee",
          "Mint tea (أَتَاي)",
        ],
        3,
        "When Amine offers coffee or mint tea, Jonas immediately picks أَتَاي ('tea')."
      ),
    ],
  },

  {
    id: "algerian-rp02",
    dialectId: "algerian",
    unitId: "algerian-u05",
    slug: "morning-cafe-nouss-nouss",
    title: "Café Counter: Nouss-Nouss & No Sugar",
    format: "menu_street",
    cefrBand: "A0+",
    difficulty: 1,
    culturalNote:
      "The classic Algiers morning cup is a نُصْ نُصْ — literally 'half-half' (half espresso, half hot milk). When the waiter hands it over saying بْصَحَّتَك ('to your health'), answering يْسَلْمَك ('may God keep you safe') is instant local polish. Key words: دْج = DA (dinars) · كْرُوَاسُون = croissant · خُويَا = brother · وَحْدَة = one (f.) · حَاضَر = sure thing · كِيفْكِيف = same · يْحَبّش = doesn't like · جِيبْلُو = bring him · بْسُكَّر قْلِيل = lightly sweetened · الْفُور = the oven · وَسَبْعِين = and seventy.",
    germanNote: null,
    sortOrder: 2,
    lines: [
      L(
        "قَهْوَة كَحْلَة: 50 دْج | نُصْ نُصْ: 60 دْج | أَتَاي: 70 دْج | كْرُوَاسُون: 40 دْج",
        "9ahwa ka7la: 50 DA | nouss nouss: 60 DA | atay: 70 DA | krwasoun: 40 DA",
        "Black coffee: 50 DA | Half-milk coffee: 60 DA | Tea: 70 DA | Croissant: 40 DA",
        "Board"
      ),
      L(
        "صَبَاح الْخِير خُويَا! وَاش تَشْرَب الصْبَاح؟",
        "sba7 lkhir khouya! wach techreb ssba7?",
        "Good morning, brother! What are you drinking this morning?",
        "Serveur"
      ),
      L(
        "صَبَاح النُّور، تْعَيِّش وَحْدَة نُصْ نُصْ بْلَا سُكَّر.",
        "sba7 nnour, t3ayyech wa7da nouss nouss bla soukker.",
        "Morning, one nouss-nouss without sugar please.",
        "Karim"
      ),
      L(
        "حَاضَر! وَلْصَاحْبَك، كِيفْكِيف؟",
        "7aDer! w l sa7bek, kifkif?",
        "Sure thing! And for your friend, the same?",
        "Serveur"
      ),
      L(
        "لَالَا، هُوَ مَا يْحَبّش الْقَهْوَة. جِيبْلُو أَتَاي حْلُو بْسُكَّر قْلِيل بَرْك.",
        "lala, houwa ma y7ebbch l9ahwa. jiblou atay 7lou b soukker 9lil berk.",
        "No, he doesn't like coffee. Bring him tea, lightly sweetened only.",
        "Karim"
      ),
      L(
        "تَحَبّ كْرُوَاسُون سْخُون؟ عَادْ خْرَج مْن الْفُور!",
        "t7ebb krwasoun skhoun? 3ad khrej men lfour!",
        "Want a warm croissant? It just came out of the oven!",
        "Serveur"
      ),
      L(
        "إِيه تْعَيِّش، وَاحَد كْرُوَاسُون. شْحَال لَادِيسْيُون قَاع؟",
        "ih t3ayyech, wa7ed krwasoun. ch7al ladisiyoun ga3?",
        "Yes please, one croissant. How much is the whole bill?",
        "Karim"
      ),
      L(
        "مِيَّة وَسَبْعِين دِينَار خُويَا. بْصَحَّتَك!",
        "miya w seb3in dinar khouya. bsa77tek!",
        "170 dinars brother. Enjoy!",
        "Serveur"
      ),
      L(
        "يْسَلْمَك! تَبْقَى عَلَى خِير.",
        "ysellmek! teb9a 3la khir.",
        "Thanks, blessings to you! Take care.",
        "Karim"
      ),
    ],
    questions: [
      Q(
        "algerian-rp02-q1",
        "What does Karim's friend dislike, and what does he get instead?",
        [
          "He dislikes coffee, so he gets lightly sweetened tea",
          "He dislikes tea, so he gets a nouss-nouss",
          "He dislikes milk, so he gets black coffee",
          "He dislikes sugar, so he gets unsweetened tea",
        ],
        0,
        "مَا يْحَبّش الْقَهْوَة ('he doesn't like coffee') — so Karim orders أَتَاي ... بْسُكَّر قْلِيل بَرْك ('tea with just a little sugar')."
      ),
      Q(
        "algerian-rp02-q2",
        "Check the chalkboard: how does the bill total 170 DA?",
        [
          "Two nouss-nouss (120) + black coffee (50)",
          "Black coffee (50) + two croissants (80) + tea (40)",
          "Two teas (140) + one croissant (30)",
          "Nouss-nouss (60) + tea (70) + croissant (40)",
        ],
        3,
        "60 DA (nouss-nouss) + 70 DA (atay) + 40 DA (croissant) = 170 DA (مِيَّة وَسَبْعِين دِينَار)."
      ),
      Q(
        "algerian-rp02-q3",
        "What is the natural Algerian reply to بْصَحَّتَك?",
        [
          "لَابَاس",
          "يْسَلْمَك",
          "مَا كَايَنْش",
          "مِنْ فَضْلَك",
        ],
        1,
        "يْسَلْمَك ('may God keep you safe') is the automatic echo to بْصَحَّتَك in Algiers cafés."
      ),
    ],
  },

  {
    id: "algerian-rp03",
    dialectId: "algerian",
    unitId: "algerian-u02",
    slug: "hanout-market-bargaining",
    title: "At the Neighborhood Hanout & Market",
    format: "menu_street",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "Every Algiers neighborhood revolves around its الْحَانُوت (corner shop) and produce stall. Calling the seller خُويَا (brother) or عَمِّي (uncle, for older men) keeps friendly bargaining light — and getting a free sprig of mint tossed in is a warm sign of goodwill. Key words: دْج = DA · تْشِينَة = oranges · التْشِينَة = the oranges · طُومَاطِيش = tomatoes · نَعْنَاع = mint · الْيُوم = today · زُوج = two · كِيلُو = kilo · بِرْبَعْ = for four · مِيَّة = hundred · مْلِيحَة = good (f.) · وَعَلَيْكُم = and upon you · وْلِيدِي = my son · هَادِي = these · مْتِيجَة = Mitidja · حْلُوَّة = sweet · الْبَيْض = eggs · نَشْرِي = I buy · عَشْر حَبَّات = ten pieces · كَايَنْش = there isn't · بْكَرِي = early · الصْبَاح = morning · شْحَال = how much · غَالْيَة = pricey · نْدِيرْهَا = I do it · بِمِيَّتَيْن = for 200 · وَعِشْرِين = and 20 · قَدّ = as much as · تْدِي = you take · نْسَاعْدَك = I help you · صَافِي = alright · نْدِي = I take · دِيرْهُمْلِي = make them for me · هَادُو = these · فَابُور = free.",
    germanNote: null,
    sortOrder: 3,
    lines: [
      L(
        "طُومَاطِيش: 180 دْج | تْشِينَة: 220 دْج | نَعْنَاع: 50 دْج",
        "ToumaTich: 180 DA | tchina: 220 DA | na3na3: 50 DA",
        "Tomatoes: 180 DA/kg | Oranges: 220 DA/kg | Mint: 50 DA",
        "Sign"
      ),
      L(
        "السَّلَام عَمِّي! كَايَن تْشِينَة مْلِيحَة الْيُوم؟",
        "ssalam 3ammi! kayen tchina mli7a lyoum?",
        "Hello uncle! Are there good oranges today?",
        "Sofiane"
      ),
      L(
        "وَعَلَيْكُم السَّلَام وْلِيدِي! هَادِي تْشِينَة تَاع مْتِيجَة، حْلُوَّة عْسَل.",
        "w 3alikoum ssalam wlidi! hadi tchina ta3 mtija, 7louwa 3sel.",
        "Peace to you, son! These oranges are from Mitidja, sweet as honey.",
        "Vendor"
      ),
      L(
        "وَالْبَيْض، عَنْدَك؟ نَحَبّ نَشْرِي عَشْر حَبَّات.",
        "w lbayD, 3andek? n7ebb nechri 3achr 7abbat.",
        "And eggs, do you have any? I want to buy ten.",
        "Sofiane"
      ),
      L(
        "مَا كَايَنْش الْبَيْض الْيُوم خُويَا، خْلَاص بْكَرِي الصْبَاح.",
        "makaynch lbayD lyoum khouya, khlas bekri ssba7.",
        "There are no eggs today brother, they sold out early this morning.",
        "Vendor"
      ),
      L(
        "مَا عَلِيش. شْحَال التْشِينَة؟ رَاهِي غَالْيَة شْوِيَّة!",
        "ma 3lich. ch7al ttchina? rahi ghalya chwiya!",
        "No worries. How much are the oranges? They're a little pricey!",
        "Sofiane"
      ),
      L(
        "رَانِي نْدِيرْهَا لَك بِمِيَّتَيْن وَعِشْرِين. قَدّ مَا تْدِي نْسَاعْدَك.",
        "rani ndirha lek b mitin w 3echrin. 9edd ma tdi nsa3dek.",
        "I've got them at 220. The more you take, the better deal I'll give you.",
        "Vendor"
      ),
      L(
        "صَافِي، نْدِي زُوج كِيلُو. دِيرْهُمْلِي بِرْبَعْ مِيَّة تْعَيِّش!",
        "safi, ndi zouj kilou. dirhoumli b rba3 miya t3ayyech!",
        "Alright, I'll take two kilos. Make them 400 for me please!",
        "Sofiane"
      ),
      L(
        "يَرْحَم بَابَاك، هَادُو زُوج كِيلُو بِرْبَعْ مِيَّة — وَهَادَا نَعْنَاع مْن عَنْدِي فَابُور!",
        "yer7am babak, hadou zouj kilou b rba3 miya — w hada na3na3 men 3andi fabour!",
        "Bless you, here are two kilos for 400 — and here's mint from me for free!",
        "Vendor"
      ),
    ],
    questions: [
      Q(
        "algerian-rp03-q1",
        "Which product is completely unavailable today?",
        [
          "Tomatoes (طُومَاطِيش)",
          "Oranges (تْشِينَة)",
          "Mint (نَعْنَاع)",
          "Eggs (الْبَيْض)",
        ],
        3,
        "مَا كَايَنْش الْبَيْض الْيُوم ('there are no eggs today') — they sold out early in the morning."
      ),
      Q(
        "algerian-rp03-q2",
        "How much did Sofiane save on the oranges and free mint combined vs the posted sign?",
        [
          "40 DA",
          "50 DA",
          "90 DA",
          "100 DA",
        ],
        2,
        "Sign prices: 2 kg oranges (2 × 220 = 440 DA) + mint (50 DA) = 490 DA. Sofiane paid 400 DA, saving 90 DA total."
      ),
      Q(
        "algerian-rp03-q3",
        "What does مْن عَنْدِي فَابُور mean in the vendor's last line?",
        [
          "From me for free",
          "Wait until tomorrow",
          "Put it in a separate bag",
          "You owe me extra",
        ],
        0,
        "فَابُور (from Portuguese/Mediterranean 'favor') is classic Algerian street slang for 'free of charge'."
      ),
    ],
  },

  {
    id: "algerian-rp04",
    dialectId: "algerian",
    unitId: "algerian-u04",
    slug: "yassir-ride-algiers",
    title: "Taking a Yassir from Hydra to Bab El Oued",
    format: "dialogue",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "يَاسِير (Yassir) is Algiers' favorite ride-hailing app alongside street taxis. Navigating the city naturally weaves French landmarks — الْفُو رُوج (traffic light), الرُّونْبْوَان (roundabout), السَّنْتْر (downtown) — straight into Darja sentences. Key words: خُويَا = brother · الْبْحَر = the sea · الْفَارْمَاسِي = pharmacy · حَيْدْرَا = Hydra · طَالَع = coming up · وَاقَف = parked · السِّيَارَة الْبَيْضَا = white car · اطْلَع = hop in · فَضْلَك = please · بَاش = so that · نَهَرْبُو = we escape · الزَّحْمَة = traffic · مْلِيحَة = clear · دْرُوك = right now · بَاب الْوَاد = Bab El Oued · بِالضَّبْط = exactly · تَنْزَل = you get off · الْيَمِين = right · وَرُوح = and go · دِيرِيكْت = straight · لَحْدَا = right by · الْقَهْوَة = the café · صَافِي = alright · وْصَلْنَا = we arrived · التَّارِيف = the fare · التَّطْبِيق = the app · وَخَمْسِين = and fifty · هَاك = here · خَمْس = five.",
    germanNote: null,
    sortOrder: 4,
    lines: [
      L(
        "السَّلَام خُويَا، رَانِي قُدَّام الْفَارْمَاسِي تَاع حَيْدْرَا. نْتَا طَالَع؟",
        "ssalam khouya, rani 9ouddam lfarmasi ta3 7aydra. nta Tale3?",
        "Hey brother, I'm right in front of the Hydra pharmacy. Are you coming up?",
        "Nassim"
      ),
      L(
        "إِيه، رَانِي وَاقَف حْدَا السِّيَارَة الْبَيْضَا. تْفَضَّل اطْلَع!",
        "ih, rani wa9ef 7da ssiyara lbayDa. tfaDDal Tla3!",
        "Yes, I'm parked next to the white car. Go ahead, hop in!",
        "Driver"
      ),
      L(
        "مْن فَضْلَك نْرُوحُو عْلَى طْرِيق الْبْحَر، بَاش نَهَرْبُو مْن الزَّحْمَة؟",
        "men faDlek nrou7ou 3la Tri9 lb7ar, bach nherbou men zza7ma?",
        "Could we take the coastal road, so we escape the traffic?",
        "Nassim"
      ),
      L(
        "مَا كَايَن مُشْكِل! طْرِيق الْبْحَر مْلِيحَة دْرُوك.",
        "ma kayen mouchkil! Tri9 lb7ar mli7a drouk.",
        "No problem! The coastal road is clear right now.",
        "Driver"
      ),
      L(
        "وِين فِي بَاب الْوَاد بِالضَّبْط تَحَبّ تَنْزَل؟",
        "win f bab lwad biDDabT t7ebb tenzel?",
        "Where in Bab El Oued exactly do you want to get off?",
        "Driver"
      ),
      L(
        "قْبَل الْفُو رُوج دُور عْلَى الْيَمِين، وَرُوح دِيرِيكْت لَحْدَا الْقَهْوَة.",
        "9bel lfou rouj dour 3la lyamin, w rou7 direkt l 7da l9ahwa.",
        "Turn right before the red light, then go straight to right by the café.",
        "Nassim"
      ),
      L(
        "صَافِي، رَانَا وْصَلْنَا! شْحَال طْلَع التَّارِيف فِي التَّطْبِيق؟",
        "safi, rana wSalna! ch7al Tla3 ttarif f ttaTbi9?",
        "Alright, we made it! How much did the fare come to on the app?",
        "Driver"
      ),
      L(
        "رَبْع مِيَّة وَخَمْسِين دِينَار. هَاك خَمْس مِيَّة، خَلِّي الصَّرْف!",
        "rba3 miya w khamsin dinar. hak khams miya, khalli SSarf!",
        "450 dinars. Here's 500, keep the change!",
        "Nassim"
      ),
      L(
        "يَرْحَم بَابَاك خُويَا! نْهَارَك مَبْرُوك.",
        "yer7am babak khouya! nharek mabrouk.",
        "Bless you brother! Have a great day.",
        "Driver"
      ),
    ],
    questions: [
      Q(
        "algerian-rp04-q1",
        "Where does Nassim suggest meeting the driver at pickup?",
        [
          "Next to the red traffic light in Bab El Oued",
          "In front of the Hydra pharmacy",
          "Inside the café by the beach",
          "At the bus station",
        ],
        1,
        "Nassim says رَانِي قُدَّام الْفَارْمَاسِي تَاع حَيْدْرَا ('I'm in front of the Hydra pharmacy')."
      ),
      Q(
        "algerian-rp04-q2",
        "Why do they pick the coastal road (طْرِيق الْبْحَر)?",
        [
          "To avoid traffic congestion (الزَّحْمَة)",
          "The driver wanted to stop for fish",
          "It's shorter than the highway",
          "The pharmacy is right on the beach",
        ],
        0,
        "بَاش نَهَرْبُو مْن الزَّحْمَة literally means 'so we flee from the traffic'."
      ),
      Q(
        "algerian-rp04-q3",
        "How much tip does Nassim leave the driver?",
        [
          "150 dinars",
          "Zero — he paid exact change",
          "50 dinars",
          "100 dinars",
        ],
        2,
        "The fare was 450 DA (رَبْع مِيَّة وَخَمْسِين) and he hands over 500 DA (خَمْس مِيَّة), saying خَلِّي الصَّرْف ('keep the change' = 50 DA)."
      ),
    ],
  },

  {
    id: "algerian-rp05",
    dialectId: "algerian",
    unitId: "algerian-u03",
    slug: "office-coffee-break-algiers",
    title: "Five-Minute Escape From the Bureau",
    format: "dialogue",
    cefrBand: "A1.1",
    difficulty: 2,
    culturalNote:
      "In Algiers offices, French nouns like الْبِيرُو (office), الدُّوسْيِي (file), الشَّاف (boss), and الْمِيل (email) even wear the Arabic definite article الـ! Saying اللَّه يْعَاوَن ('may God help you') is the warm everyday greeting for anyone hard at work. Key words: دْرُوك = now · مَهْدِي = Mehdi · إِينَاس = Ines · عَيَّانَة = exhausted (f.) · يْعَاوَنَا = help us · صْرَا = happened · تْلَاتَا = Tuesday · نَفْس = same · وَلْيُوم = and today · طْلَب = asked for · تْلَات = three · تَبْدِيلَات = changes · مَرَّة وَحْدَة = at once · نَشْرَب = I drink · ثْلَات = three · قْهَاوِي = coffees · بَصَّح = but · شْرَبْت = I drank · رَبْعَة = four · نَسْتَنَّى = I'm waiting · الْكْلِيَان = the client · بْعَتْش = hasn't sent · لَحَدّ = until · نَخْدْمُو = we work · هَاكْدَا = like this · لَلْخَمْسَة = till five · وَبَعْدَهَا = and after · نْنَسَاو = we forget · تَخْرُج = step out · تْشْرَب = drink · قَهْوَة = coffee · بَرَّا = outside · خَمْس دْقَايَق = five minutes · هَايْلَة = great · دَقِيقَة = minute · اللَّابْتُوب = laptop.",
    germanNote: null,
    sortOrder: 5,
    lines: [
      L(
        "اللَّه يْعَاوَن مَهْدِي! رَانِي عَيَّانَة بْزَّاف مْن الصْبَاح.",
        "allah y3awen Mehdi! rani 3ayyana bezzaf men ssba7.",
        "Keep at it, Mehdi! I've been totally wiped out since this morning.",
        "Ines"
      ),
      L(
        "يْعَاوَنَا قَاع إِينَاس! وَاش صْرَا الْيُوم؟",
        "y3awenna ga3 Ines! wach Sra lyoum?",
        "May He help us all, Ines! What happened today?",
        "Mehdi"
      ),
      L(
        "كُلّ تْلَاتَا نَخْدَم عْلَى نَفْس الدُّوسْيِي، وَلْيُوم الشَّاف طْلَب تْلَات تَبْدِيلَات مَرَّة وَحْدَة!",
        "kull tlata nakhdem 3la nefs ddousyi, w lyoum chchaf Tleb tlat tebdilat marra wa7da!",
        "Every Tuesday I work on the same file, and today the boss asked for three changes at once!",
        "Ines"
      ),
      L(
        "أُوف! أَنَا كُلّ يُوم نَشْرَب ثْلَات قْهَاوِي، بَصَّح الْيُوم شْرَبْت رَبْعَة!",
        "ouf! ana kull youm nechreb tlat 9hawi, bessa7 lyoum chrebt rab3a!",
        "Ugh! Every day I drink three coffees, but today I drank four!",
        "Mehdi"
      ),
      L(
        "دْرُوك رَانِي نَسْتَنَّى الْمِيل تَاع الْكْلِيَان، مَا بْعَتْش لَحَدّ دْرُوك.",
        "drouk rani nestenna lmil ta3 lkliyan, ma b3atch l 7add drouk.",
        "Right now I'm waiting for the client's email — he hasn't sent it yet.",
        "Ines"
      ),
      L(
        "نَخْدْمُو هَاكْدَا حَتَّى لَلْخَمْسَة، وَبَعْدَهَا نْنَسَاو الْبِيرُو!",
        "nakhdmou hakda 7atta l lkhamsa, w ba3dha nensaw lbirou!",
        "We grind like this until five, and after that we forget the office exists!",
        "Mehdi"
      ),
      L(
        "يَا رَيْت! تَخْرُج تْشْرَب قَهْوَة بَرَّا خَمْس دْقَايَق؟",
        "ya rit! tokhrej techreb 9ahwa barra khams d9aye9?",
        "I wish! Wanna step out for coffee outside for five minutes?",
        "Ines"
      ),
      L(
        "إِيه وَاللَّه، فِكْرَة هَايْلَة! دَقِيقَة نْسَكَّر اللَّابْتُوب وْنَخْرُج مْعَاك.",
        "ih wallah, fikra hayla! d9i9a nsakker llaptoub w nokhrej m3ak.",
        "Yes seriously, brilliant idea! Give me a minute to shut the laptop and I'll come out with you.",
        "Mehdi"
      ),
    ],
    questions: [
      Q(
        "algerian-rp05-q1",
        "Contrast نَخْدَم (line 3) with نَخْدْمُو (line 6). What is the difference?",
        [
          "نَخْدَم is past tense, نَخْدْمُو is future tense",
          "نَخْدَم means 'I work' (singular), نَخْدْمُو means 'we work' (plural)",
          "نَخْدَم is masculine, نَخْدْمُو is feminine",
          "نَخْدَم is formal French-influenced Arabic",
        ],
        1,
        "In Algerian Darja, ن- marks 'I' (نَخْدَم = I work), while adding -و turns it into 'we' (نَخْدْمُو = we work)."
      ),
      Q(
        "algerian-rp05-q2",
        "What is Ines waiting for right now?",
        [
          "The elevator to arrive at five",
          "Mehdi to fix her laptop",
          "A fourth cup of coffee from the boss",
          "A client's email that still hasn't arrived",
        ],
        3,
        "رَانِي نَسْتَنَّى الْمِيل تَاع الْكْلِيَان، مَا بْعَتْش لَحَدّ دْرُوك ('I'm waiting on the client's email, hasn't sent yet')."
      ),
      Q(
        "algerian-rp05-q3",
        "How does Mehdi respond to the idea of a 5-minute outdoor coffee break?",
        [
          "He calls it a great idea and closes his laptop to go with her",
          "He warns her the boss might see them",
          "He refuses because it's not five o'clock yet",
          "He asks Ines to bring one back to his desk",
        ],
        0,
        "إِيه وَاللَّه، فِكْرَة هَايْلَة! ('yes honestly, awesome idea!') — he shuts his laptop immediately to join her."
      ),
    ],
  },

  {
    id: "algerian-rp06",
    dialectId: "algerian",
    unitId: "algerian-u06",
    slug: "friday-couscous-yemma-hospitality",
    title: "Friday Couscous at Yemma's Table",
    format: "story",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "Friday midday couscous — called طْعَام in Algiers — is the weekly family anchor. Saying يَمَّا for 'Mom' feels instantly intimate and Algerian, and post-lunch mint tea is always served alongside roasted peanuts (كَاوْكَاو) or sweets. Key words: كْلِيت = I ate · شْبَعْت = I'm full · جُمْعَة = Friday · وْخُويَا = and my brother · لَلْدَّار = to the house · جَال = sake (عْلَى جَال = for) · الطْعَام = couscous · الْمَرْقَة = broth · تْفُوح = wafts · بَاب الْعِمَارَة = building door · وَبَنَاتْهَا = and her daughters · كَانُو = were · هْنَاك = there · وَالطَّابْلَة = and table · كَانَت = was · مَعَمَّرَة = overflowing · وَبَرَكَة = and plenty · الصَّحْن الْأَوَّل = first plate · كَايَنْش = there isn't · كِيفُو = like it · كِي = when · قُلْت = I said · شَافَتْ = she looked · فِيَّا = at me · وَقَالَتْ = and said · تَهْدَرْش = don't talk · زِيد = take more · بَابَا = dad · ضْحَك = laughed · وَقَال = and said · تْضَارَبْش = don't fight · يَمَّاك = your mom · تَرْبَحْش = you won't win · مْعَاهَا = against her · صَافِي = alright · زَدْت = I took more · مْغَرْفَة وَحْدَة = one spoonful · وَضَحَكْنَا = and we laughed · السُّفْرَة = the table.",
    germanNote: null,
    sortOrder: 6,
    lines: [
      L(
        "كُلّ جُمْعَة نْرُوحُو أَنَا وْخُويَا لَلْدَّار تَاع يَمَّا عْلَى جَال الطْعَام.",
        "kull jem3a nrou7ou ana w khouya l ddar ta3 yemma 3la jal TT3am.",
        "Every Friday my brother and I go to Mom's house for couscous."
      ),
      L(
        "رِيحَة الْمَرْقَة تَاع يَمَّا تْفُوح مْن بَاب الْعِمَارَة!",
        "ri7et lmer9a ta3 yemma tfou7 men bab l3imara!",
        "The smell of Mom's broth wafts right out from the building door!"
      ),
      L(
        "خَالْتِي وَبَنَاتْهَا كَانُو هْنَاك، وَالطَّابْلَة كَانَت مَعَمَّرَة خِير وَبَرَكَة.",
        "khalti w bnatha kanou hnak, w TTabla kanet m3ammra khir w baraka.",
        "My aunt and her daughters were there, and the table was overflowing with food."
      ),
      L(
        "كْلِيت الصَّحْن الْأَوَّل قَاع، وَطْعَام يَمَّا مَا كَايَنْش كِيفُو.",
        "klit SSa7n l'awwel ga3, w T3am yemma makaynch kifou.",
        "I ate the whole first plate, and there's nothing like Mom's couscous."
      ),
      L(
        "كِي شْبَعْت، قُلْت: 'يَعْطِيك الصَّحَّة يَمَّا، وَاللَّه شْبَعْت مْلِيح!'",
        "ki chba3t, 9oult: 'ya3Tik SSa77a yemma, wallah chba3t mli7!'",
        "When I got full, I said: 'Bless you Mom, honestly I'm totally full!'"
      ),
      L(
        "هِيَ شَافَتْ فِيَّا وَقَالَتْ: 'مَا تَهْدَرْش! مَا كْلِيت وَالُو، زِيد شْوِيَّة بَرْك!'",
        "hiya chafet fiyya w 9alet: 'ma tehderch! ma klit walou, zid chwiya berk!'",
        "She looked at me and said: 'Don't talk nonsense! You ate nothing, take just a little more!'"
      ),
      L(
        "بَابَا ضْحَك وَقَال: 'مَا تْضَارَبْش مْعَ يَمَّاك، مَا تَرْبَحْش مْعَاهَا!'",
        "baba D7ak w 9al: 'ma tDarebch m3a yemmak, ma terba7ch m3aha!'",
        "Dad laughed and said: 'Don't fight with your mom, you'll never win against her!'"
      ),
      L(
        "صَافِي، زَدْت مْغَرْفَة وَحْدَة وَضَحَكْنَا قَاع عْلَى السُّفْرَة.",
        "safi, zedt mgharfa wa7da w D7akna ga3 3la ssoufra.",
        "So I took one more spoonful and we all laughed around the table."
      ),
      L(
        "وَبَعْد الْغَدَا، قْعَدْنَا نَشْرْبُو أَتَاي بْالنَّعْنَاع مْعَ كَاوْكَاو حَتَّى الْعَشِيَّة.",
        "w ba3d lghda, 93adna nechrbou atay b nna3na3 m3a kawkaw 7atta l3achiyya.",
        "And after lunch, we sat drinking mint tea with peanuts until late afternoon."
      ),
    ],
    questions: [
      Q(
        "algerian-rp06-q1",
        "What does طْعَام refer to in this Algiers story?",
        [
          "Bakery bread",
          "Grilled lamb",
          "Friday family couscous",
          "Sweet mint tea",
        ],
        2,
        "In Algiers and central Algeria, طْعَام is the everyday word for couscous (traditionally eaten together every Friday midday)."
      ),
      Q(
        "algerian-rp06-q2",
        "What is Dad's playful advice when Mom insists on refilling the narrator's plate?",
        [
          "Don't argue with your mom — you can't win!",
          "Go straight to the kitchen to make tea",
          "Pass the extra spoonful to the aunt",
          "Say he doesn't like the broth",
        ],
        0,
        "مَا تْضَارَبْش مْعَ يَمَّاك، مَا تَرْبَحْش مْعَاهَا literally translates to 'don't fight your mom, you won't win against her!'"
      ),
      Q(
        "algerian-rp06-q3",
        "Who else joined the Friday lunch besides Mom, Dad, the narrator, and his brother?",
        [
          "His coworkers from the office",
          "His grandmother alone",
          "A German neighbor",
          "His aunt and her daughters",
        ],
        3,
        "Line 3 mentions خَالْتِي وَبَنَاتْهَا ('my maternal aunt and her daughters')."
      ),
    ],
  },

  {
    id: "algerian-rp07",
    dialectId: "algerian",
    unitId: "algerian-u07",
    slug: "whatsapp-algiers-apartment-hunt",
    title: "Flat Viewing: Great Sea View, No AC",
    format: "whatsapp",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "Algerians still quote rent and cars in centimes! So رَبْع مْلَايَن ('four million' / 4 ملايين) means 40,000 DA a month — drop two zeros mentally every time. And apartment sizes use French notation: F3 means 2 bedrooms plus a living room. Key words: وَلَّا = or · كَايَنْش = there isn't · سَامِي = Sami · دْرُوك = just now · خْرَجْت = I left · الْإِف = F- (flat) · الْكَاتْرِيَام إِيتَاج = 4th floor · هَايْلَة = great · عْجَبَتْكْش = didn't like · الشُّوفَة = the view · الْبْحَر = the sea · تْهَبَّل = amazing · بَصَّح = but · لَاسَانْسُور = elevator · طَوَابَق = floors · وَالسْخَانَة = and heat · الْبِيت الْكْبِيرَة = main bedroom · كِيمَا = like · الْفُور = the oven · لَاكْلِيم = AC · الشَّمْس = sun · النْهَار = day · وَالدَّنْيَا = and area · هَادْيَة = quiet · تَحْت = under · الْعِمَارَة = building · كْبِيرَة = big · حَسّ = noise · وَغْنَا = and singing · لَلْوَحْدَة = till 1 AM · وَالْكْرَا = and rent · لَلشْهَر = per month · دَاخِلَاش = not included · التْرِيسِيتِي = electricity · الْمَا = water · وَلْكَرَّاي = and landlord · حَبّش = wouldn't · يْنَقَّص = lower · خَاطِيك = skip it · تْصْلَحْش = not suitable · نْشُوفُو = we'll see · الْأُخْرَى = the other · غُدْوَة = tomorrow.",
    germanNote: null,
    sortOrder: 7,
    lines: [
      L(
        "سَامِي، دْرُوك خْرَجْت مْن الْإِف تْلَاتَة تَاع الْكَاتْرِيَام إِيتَاج!",
        "Sami, drouk khrejt men l'F3 ta3 lkatriyam itaj!",
        "Sami, just walked out of the 2-bedroom flat on the 4th floor!",
        "Kenza"
      ),
      L(
        "هَايْلَة وَلَّا مَا عْجَبَتْكْش؟",
        "hayla wella ma 3jebtekch?",
        "Awesome or didn't you like it?",
        "Sami"
      ),
      L(
        "الشُّوفَة عْلَى الْبْحَر تْهَبَّل، بَصَّح مَا كَايَنْش لَاسَانْسُور!",
        "chchoufa 3la lb7ar thabbel, bessa7 makaynch lasansour!",
        "The sea view is gorgeous, but there's NO elevator!",
        "Kenza"
      ),
      L(
        "أُوف، رَبْع طَوَابَق بْلَا أَسَانْسُور بْزَّاف! وَالسْخَانَة كِيفَاش؟",
        "ouf, rba3 Twabe9 bla asansour bezzaf! w sskhana kifach?",
        "Oof, four floors with no elevator is rough! And how's the heat?",
        "Sami"
      ),
      L(
        "الْبِيت الْكْبِيرَة كِيمَا الْفُور! مَا كَايَنْش لَاكْلِيم قَاع، غِير الشَّمْس كُلّ النْهَار.",
        "lbit lkbira kima lfour! makaynch laklim ga3, ghir chchems kull nnhar.",
        "The main bedroom is like an oven! No AC at all, just sun all day.",
        "Kenza"
      ),
      L(
        "وَالدَّنْيَا هَادْيَة فِي اللِّيل؟",
        "w ddenya hadya f llil?",
        "And is the neighborhood quiet at night?",
        "Sami"
      ),
      L(
        "وَالُو! تَحْت الْعِمَارَة قَهْوَة كْبِيرَة، حَسّ وَغْنَا حَتَّى لَلْوَحْدَة تَاع اللِّيل.",
        "walou! ta7t l3imara 9ahwa kbira, 7ess w ghna 7atta l lwa7da ta3 llil.",
        "Not at all! Under the building there's a big café — noise and singing until 1 AM.",
        "Kenza"
      ),
      L(
        "وَالْكْرَا شْحَال؟",
        "w lkra ch7al?",
        "And how much is the rent?",
        "Sami"
      ),
      L(
        "رَبْع مْلَايَن لَلشْهَر، وَمَا دَاخِلَاش التْرِيسِيتِي وَلَا الْمَا. وَلْكَرَّاي مَا حَبّش يْنَقَّص.",
        "rba3 mlayen l chchhar, w ma dakhlach ttrisiti wala lma. w lkarray ma 7ebbch yna99aS.",
        "4 million centimes (40,000 DA) a month, utilities not included. And the landlord wouldn't budge.",
        "Kenza"
      ),
      L(
        "لَا خَاطِيك، مَا تْصْلَحْش! نْشُوفُو الدَّار الْأُخْرَى غُدْوَة إِنْ شَاءَ اللَّه.",
        "la khaTik, ma tSla7ch! nchoufou ddar l'okhra ghoudwa nchallah.",
        "Nah skip it, it won't do! Let's check the other place tomorrow, God willing.",
        "Sami"
      ),
    ],
    questions: [
      Q(
        "algerian-rp07-q1",
        "Which of the following is NOT one of the problems Kenza reports?",
        [
          "Oven-hot bedroom with no AC",
          "Café noise underneath until 1 AM",
          "Broken / missing elevator up to the 4th floor",
          "Bad view facing a brick wall",
        ],
        3,
        "Actually the VIEW is the one thing she loves — الشُّوفَة عْلَى الْبْحَر تْهَبَّل ('the sea view is amazing')."
      ),
      Q(
        "algerian-rp07-q2",
        "What does رَبْع مْلَايَن represent in actual Algerian dinars?",
        [
          "4,000 dinars",
          "40,000 dinars (4 million centimes)",
          "400,000 dinars",
          "4 million dinars",
        ],
        1,
        "Algerians count big prices in centimes (100 centimes = 1 DA), so 4 million centimes equals 40,000 DA per month."
      ),
      Q(
        "algerian-rp07-q3",
        "What does Sami conclude at the end?",
        [
          "Offer 3 million centimes tonight",
          "Buy a portable AC and move in immediately",
          "Skip this flat (مَا تْصْلَحْش) and view the other place tomorrow",
          "Wait until winter when it's cooler",
        ],
        2,
        "لَا خَاطِيك، مَا تْصْلَحْش ('nope, not for you / not suitable') — he pivots straight to tomorrow's viewing."
      ),
    ],
  },

  {
    id: "algerian-rp08",
    dialectId: "algerian",
    unitId: "algerian-u08",
    slug: "voice-note-chaotic-yesterday-algiers",
    title: "Voice Note: Worst Tuesday Ever",
    format: "voice_note",
    cefrBand: "A1.2",
    difficulty: 3,
    culturalNote:
      "Fast Algiers voice notes sprinkle French everyday nouns — رُوتَار (late), الطْرَام (tram), بُوشُون (traffic jam), الْبُورْتْفُوي (wallet) — and soften bad luck with dry humor like وَاللَّه غِير ('I swear!') and الْحَمْدُ لِلَّه. Key words: بَصَّح = but · النْهَار = the day · تْآمَنْش = you won't believe · صْرَالِي = happened to me · عَجِيب غَرِيب = wild/strange · الرِّيفِي = alarm · صَوْنَاش = didn't ring · نُضْت = I woke up · الثْمَانْيَة = eight · جْرِيت = I ran · لْلَارِي = to the stop · فَجْأَة = suddenly · بْسَبَب = because of · شَدِّيت = I grabbed · وْحَصَلْنَا = and we got stuck · تَحَرَّكْش = didn't move · كِي = when · لَلْبِيرُو = to the office · طَاحَتْ = spilled · الْأَوْرَاق = papers · نَشْرِي = I buy · فْطُور = lunch · جَبْتْش = I didn't bring · وَتِيلِيفُونِي = and my phone · طْفَا = died · قْدَرْتْش = I couldn't · نْعَيَّط = I call · يْسَلَّفْنِي = lend me · مْشِي = walking · رَجْلَيَّ = my feet · اللِّيلَة = tonight.",
    germanNote: null,
    sortOrder: 8,
    lines: [
      L(
        "وَاللَّه غِير مَا تْآمَنْش وَاش صْرَالِي الْبَارَح! نْهَار عَجِيب غَرِيب.",
        "wallah ghir ma t'amench wach Srali lbare7! nhar 3ajib gharib.",
        "I swear you won't believe what happened to me yesterday! What a bizarre day."
      ),
      L(
        "الرِّيفِي مَا صَوْنَاش الصْبَاح، نُضْت رُوتَار عْلَى الثْمَانْيَة وَنُصّ!",
        "rrifi ma Sownach ssba7, nouDt routar 3la thmanya w nouss!",
        "The alarm didn't ring in the morning, so I woke up late at 8:30!"
      ),
      L(
        "جْرِيت لْلَارِي تَاع الطْرَام، بَصَّح الطْرَام حْبَس فَجْأَة بْسَبَب بَان!",
        "jrit l lari ta3 TTram, bessa7 TTram 7bes faj'a bsbab pan!",
        "I ran to the tram stop, but the tram stopped suddenly because of a breakdown!"
      ),
      L(
        "شَدِّيت طَاكْسِي، وْحَصَلْنَا فِي بُوشُون كْبِير مَا تَحَرَّكْش عَشْرِين دَقِيقَة.",
        "cheddit Taksi, w 7Salna f bouchoun kbir ma t7arrekch 3echrin d9i9a.",
        "I grabbed a taxi, and we got trapped in a huge jam that didn't budge for 20 minutes."
      ),
      L(
        "كِي وْصَلْت لَلْبِيرُو، طَاحَتْ الْقَهْوَة عْلَى الْأَوْرَاق تَاعِي قَاع!",
        "ki wSalt l lbirou, Ta7et l9ahwa 3la l'awra9 ta3i ga3!",
        "When I reached the office, my coffee spilled all over my papers!"
      ),
      L(
        "فِي نُصّ النْهَار حَبِّيت نَشْرِي فْطُور، بَصَّح لْقِيت بْلِي مَا جَبْتْش الْبُورْتْفُوي!",
        "f nouss nnhar 7abbit nechri fTour, bessa7 l9it bli ma jibtch lbourtfouy!",
        "At midday I wanted to buy lunch, only to discover I didn't bring my wallet!"
      ),
      L(
        "وَتِيلِيفُونِي طْفَا مَا قْدَرْتْش نْعَيَّط لْحَتَّى وَاحَد يْسَلَّفْنِي.",
        "w tilifouni Tfa ma 9dertch n3ayyeT l 7atta wa7ed ysellefni.",
        "And my phone died so I couldn't call a single person to spot me."
      ),
      L(
        "رَجَعْت لَلدَّار مْشِي عْلَى رَجْلَيَّ، عَيَّان مَا تْسَاقْسِينِيش!",
        "rja3t l ddar mchi 3la rejliyya, 3ayyan ma tsa9sinich!",
        "I walked all the way home on foot — so wiped out, don't even ask!"
      ),
      L(
        "الْحَمْدُ لِلَّه خْلَاص النْهَار. نَشْرْبُو قَهْوَة اللِّيلَة وْنَضْحْكُو عْلِيهَا!",
        "l7amdoullah khlas nnhar. nechrbou 9ahwa llila w naD7kou 3liha!",
        "Thank God the day is over. Let's grab coffee tonight and laugh about it!"
      ),
    ],
    questions: [
      Q(
        "algerian-rp08-q1",
        "Why did he switch from the tram to a taxi?",
        [
          "The tram broke down and stopped suddenly",
          "The tram was too expensive",
          "He left his wallet on the tram",
          "He missed the last tram by two minutes",
        ],
        0,
        "الطْرَام حْبَس فَجْأَة بْسَبَب بَان ('the tram stopped suddenly due to a breakdown' — French 'panne')."
      ),
      Q(
        "algerian-rp08-q2",
        "What stopped him from buying lunch at midday?",
        [
          "All the restaurants were closed",
          "He was too busy cleaning coffee off his papers",
          "He had forgotten his wallet at home (مَا جَبْتْش الْبُورْتْفُوي)",
          "He didn't have an appetite",
        ],
        2,
        "مَا جَبْتْش الْبُورْتْفُوي ('I didn't bring the wallet') left him unable to buy lunch, and his dead phone blocked him from borrowing cash."
      ),
      Q(
        "algerian-rp08-q3",
        "How did he finally get home?",
        [
          "His brother picked him up",
          "He walked home on foot (مْشِي عْلَى رَجْلَيَّ)",
          "He took a Yassir ride",
          "The tram restarted after 20 minutes",
        ],
        1,
        "رَجَعْت لَلدَّار مْشِي عْلَى رَجْلَيَّ ('I went back home walking on my feet')."
      ),
    ],
  },

  {
    id: "algerian-rp09",
    dialectId: "algerian",
    unitId: "algerian-u09",
    slug: "whatsapp-late-friend-bouchon",
    title: "Five Minutes Away (Stuck in a Bouchon)",
    format: "whatsapp",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "In Algiers, calling '5 minutes away!' (خَمْس دْقَايَق) while frozen in a بُوشُون on the highway is a national running joke. Walking in with a warm box of bakery pastries (مِيل فُوي or قَاطُو) instantly turns irritation into laughter. Key words: تَمْشِي = moving · فْرِي = fresh · بِلَال = Bilal · رِيم = Rym · نَسْتَنَّى = waiting · السَّنْتْر = downtown · وْنَكُون = and I'll be · مَرَّة = time · بِالضَّبْط = exactly · الصَّرَاحَة = honestly · لُوتُورُوت = the highway · كُنْت عَارْفَة = I knew (f.) · تْعَطَّل = delayed · الطْرِيق = the road · بْدَات = started · الرُّونْبْوَان = roundabout · الزُّوَار = Ezzouar · تْزَعْفِيش = don't get mad (f.) · الْبَاتِيسْرِي = patisserie · نْجِيبْلَك = I'm bringing you · هَاكْدَا = like that · نَسْمَحْلَك = I forgive you · بَصَّح = but · يْكُون = be · بِالْمِيَّة = percent · عَشْر = ten · مَاكْسِيمُوم = max.",
    germanNote: null,
    sortOrder: 9,
    lines: [
      L(
        "بِلَال، وِين رَاك؟ رَانِي نَسْتَنَّى فِي السَّنْتْر نُصْ سَاعَة!",
        "Bilal, win rak? rani nestenna f ssantr nouss sa3a!",
        "Bilal, where are you? I've been waiting downtown for half an hour!",
        "Rym"
      ),
      L(
        "رَانِي جَاي يَا رِيم! خَمْس دْقَايَق بَرْك وْنَكُون عَنْدَك.",
        "rani jay ya Rym! khams d9aye9 berk w nkoun 3andek.",
        "I'm on the way, Rym! Just five minutes and I'll be there.",
        "Bilal"
      ),
      L(
        "كُلّ مَرَّة تْقُول خَمْس دْقَايَق! وِين رَاك بِالضَّبْط دْرُوك؟",
        "kull marra t9oul khams d9aye9! win rak biDDabT drouk?",
        "Every single time you say five minutes! Where are you EXACTLY right now?",
        "Rym"
      ),
      L(
        "الصَّرَاحَة رَانِي حَاصَل فِي بُوشُون كْبِير فِي لُوتُورُوت.",
        "SSara7a rani 7aSel f bouchoun kbir f loutourout.",
        "Honestly I'm stuck in a massive traffic jam on the highway.",
        "Bilal"
      ),
      L(
        "كُنْت عَارْفَة! تْعَطَّل بْزَّاف وَلَّا الطْرِيق رَاهِي تَمْشِي؟",
        "kount 3arfa! t3aTTel bezzaf wella TTri9 rahi temchi?",
        "I knew it! Will you be super late or is traffic moving at all?",
        "Rym"
      ),
      L(
        "دْرُوك بْدَات تَمْشِي شْوِيَّة. رَانِي خَارَج مْن الرُّونْبْوَان تَاع بَاب الزُّوَار.",
        "drouk bdat temchi chwiya. rani kharej men rrounbwan ta3 bab zzewar.",
        "It just started moving a bit. I'm exiting the Bab Ezzouar roundabout.",
        "Bilal"
      ),
      L(
        "مَا تْزَعْفِيش عْلَيَّ، رَانِي فَات عْلَى الْبَاتِيسْرِي نْجِيبْلَك مِيل فُوي!",
        "ma tza3fich 3liyya, rani fat 3la lbatisri njiblek mil fouy!",
        "Don't stay mad at me, I'm passing the patisserie to grab you a mille-feuille!",
        "Bilal"
      ),
      L(
        "آه، هَاكْدَا بْدَيْت نَسْمَحْلَك! بَصَّح لَازَم يْكُون فْرِي!",
        "ah, hakda bdit nesma7lek! bessa7 lazem ykoun fri!",
        "Oh, now I'm starting to forgive you! But it better be fresh!",
        "Rym"
      ),
      L(
        "فْرِي مِيَّة بِالْمِيَّة، عَشْر دْقَايَق مَاكْسِيمُوم وَرَانِي عَنْدَك!",
        "fri miya b lmiya, 3achr d9aye9 maksimoum w rani 3andek!",
        "100% fresh — ten minutes max and I'm right there!",
        "Bilal"
      ),
    ],
    questions: [
      Q(
        "algerian-rp09-q1",
        "How long has Rym already been waiting when she sends the first text?",
        [
          "Five minutes",
          "Ten minutes",
          "Half an hour (نُصْ سَاعَة)",
          "A full hour",
        ],
        2,
        "Rym states رَانِي نَسْتَنَّى فِي السَّنْتْر نُصْ سَاعَة ('waiting downtown for half an hour')."
      ),
      Q(
        "algerian-rp09-q2",
        "Which Arabic form confirms that Rym is female?",
        [
          "خَمْس دْقَايَق",
          "مَا تْزَعْفِيش and كُنْت عَارْفَة",
          "رَانِي حَاصَل",
          "تَمْشِي شْوِيَّة",
        ],
        1,
        "Rym calls herself عَارْفَة (feminine participle) and Bilal begs her مَا تْزَعْفِيش (feminine negative imperative 'don't be mad')."
      ),
      Q(
        "algerian-rp09-q3",
        "What makes Rym start to forgive Bilal?",
        [
          "He blames the police for closing the road",
          "He turns back and promises to meet tomorrow",
          "He admits the exact roundabout he's at",
          "He stops at the patisserie to buy her a fresh mille-feuille",
        ],
        3,
        "When Bilal offers a bakery mille-feuille (مِيل فُوي), Rym replies هَاكْدَا بْدَيْت نَسْمَحْلَك ('like that I've started forgiving you!')."
      ),
    ],
  },

  {
    id: "algerian-rp10",
    dialectId: "algerian",
    unitId: "algerian-u10",
    slug: "whatsapp-weekend-tipaza-chrea",
    title: "Tipaza Beach or Chréa Mountains?",
    format: "whatsapp",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "Algeria's weekend falls on Friday and Saturday! Algiers locals constantly debate two classic day trips: west to Tipaza's Roman ruins and Mediterranean coves, or up into Chréa's cool cedar forests above Blida whenever the coast gets humid. Key words: نْجِيب = I bring · رَايْكُم = your opinion · هَاد = this · نْعُومُو = we swim · الْأَحْوَال = forecast · الْجُمْعَة = Friday · تْكُون = will be · سْخُونَة = hot · ثْمَانْيَة وَتْلَاتِين = 38 · دَرَجَة = degrees · الْحَقّ = right · مَلَا = so/then · نَطْلْعُو = we go up · لَلْجْبَل = to the mountain · الشْرِيعَة = Chréa · هْنَاك = there · الْهْوَا = the air · تَحْت = under · الشَّجَر = trees · كَايَنْش = there isn't · الزَّحْمَة = crowd · كِيمَا = like · السَّبْعَة = seven · السَّيَّارَات = cars · السَّنْدْوِيتْشَات = sandwiches · وَالْفَاكْيَة = and fruit · لَلْقَاعْدَة = for the picnic · الْمَا الْبَارَد = cold water · وَتِيرْمُوس = and thermos · تْصُبّش = doesn't pour · فَجْأَة = suddenly · خَرْجَة شَابَّة = lovely outing.",
    germanNote: null,
    sortOrder: 10,
    lines: [
      L(
        "وَاش رَايْكُم فِي هَاد الْوِيكَاند نْرُوحُو لْتِيبَازَة نْعُومُو؟",
        "wach raykoum f had lwikand nrou7ou l tibaza n3oumou?",
        "What do you guys think about heading to Tipaza this weekend to swim?",
        "Yasmine"
      ),
      L(
        "شَفْت الْأَحْوَال؟ الْجُمْعَة رَاح تْكُون سْخُونَة بْزَّاف، ثْمَانْيَة وَتْلَاتِين دَرَجَة!",
        "cheft l'a7wal? ljem3a ra7 tkoun skhouna bezzaf, thmanya w tlatin daraja!",
        "Did you check the forecast? Friday is gonna be scorching — 38 degrees!",
        "Tariq"
      ),
      L(
        "وَكَايَن الرِّيح فِي الْعَشِيَّة، الْبْحَر مَا يْكُونْش مْلِيح لَلْعُوم.",
        "w kayen rri7 f l3achiyya, lb7ar ma ykounch mli7 l l3oum.",
        "And there's wind in the afternoon, so the sea won't be good for swimming.",
        "Tariq"
      ),
      L(
        "عَنْدَك الْحَقّ! مَلَا نَطْلْعُو لَلْجْبَل فِي الشْرِيعَة نْهَار السَّبْت؟",
        "3andek l7a99! mella naTl3ou l ljbel f chchri3a nhar ssebt?",
        "You're right! Then shall we head up to Chréa mountains on Saturday?",
        "Walid"
      ),
      L(
        "هَايْلَة! هْنَاك الْهْوَا بَارَد تَحْت الشَّجَر وَمَا كَايَنْش الزَّحْمَة كِيمَا الْبْحَر.",
        "hayla! hnak lhwa bared ta7t chchejer w makaynch zza7ma kima lb7ar.",
        "Awesome! The air is cool under the trees there and there's no crowd like the beach.",
        "Yasmine"
      ),
      L(
        "صَافِي، غَادِي نْرُوحُو عْلَى السَّبْعَة الصْبَاح قْبَل السَّيَّارَات قَاع!",
        "safi, ghadi nrou7ou 3la sseb3a ssba7 9bel ssiyarat ga3!",
        "Done, we'll head out at 7 AM before all the cars hit the road!",
        "Tariq"
      ),
      L(
        "أَنَا رَاح نْجِيب السَّنْدْوِيتْشَات وَالْفَاكْيَة لَلْقَاعْدَة.",
        "ana ra7 njib ssandwitchat w lfakya l l9a3da.",
        "I'll bring the sandwiches and fruit for the picnic.",
        "Yasmine"
      ),
      L(
        "وَأَنَا نْجِيب الْمَا الْبَارَد وَتِيرْمُوس تَاع أَتَاي بْالنَّعْنَاع!",
        "w ana njib lma lbared w tirmous ta3 atay b nna3na3!",
        "And I'll bring cold water and a thermos of mint tea!",
        "Walid"
      ),
      L(
        "إِنْ شَاءَ اللَّه مَا تْصُبّش الشْتَا فَجْأَة، وَتْفُوت خَرْجَة شَابَّة!",
        "nchallah ma tSoubbch chchta faj'a, w tfout kharja chabba!",
        "Hopefully rain doesn't pour suddenly, and it turns out to be a lovely outing!",
        "Tariq"
      ),
    ],
    questions: [
      Q(
        "algerian-rp10-q1",
        "Why do they cancel the Friday beach plan in Tipaza?",
        [
          "It will be 38°C AND windy in the afternoon, bad for swimming",
          "Walid doesn't know how to swim",
          "Rain is guaranteed all Friday",
          "Tipaza is closed for repairs",
        ],
        0,
        "Tariq flags both Friday's extreme heat (38°C) and afternoon wind making the sea unpleasant (مَا يْكُونْش مْلِيح لَلْعُوم)."
      ),
      Q(
        "algerian-rp10-q2",
        "Which day and departure time do they lock in for Chréa?",
        [
          "Saturday at noon",
          "Sunday at 7 AM",
          "Friday at 8 AM",
          "Saturday at 7 AM",
        ],
        3,
        "Walid suggests نْهَار السَّبْت (Saturday) and Tariq locks in السَّبْعَة الصْبَاح (7 AM) before traffic builds."
      ),
      Q(
        "algerian-rp10-q3",
        "What does Walid offer to bring for the trip?",
        [
          "Blankets and chairs",
          "Cold water and a thermos of mint tea",
          "Coffee from Algiers Centre",
          "Sandwiches and fruit",
        ],
        1,
        "Yasmine brings sandwiches and fruit; Walid handles الْما الْبَارَد وَتِيرْمُوس تَاع أَتَاي بْالنَّعْنَاع."
      ),
    ],
  },

  {
    id: "algerian-rp11",
    dialectId: "algerian",
    unitId: "algerian-u12",
    slug: "pharmacy-algiers-headache",
    title: "At the Neighborhood Pharmacy",
    format: "dialogue",
    cefrBand: "A1+",
    difficulty: 4,
    culturalNote:
      "In Algeria, stepping into a neighborhood pharmacy (فَارْمَاسِي) is warm and personal — blessings like مَا يْكُون عَنْدَك بَاس ('may no harm be with you') and بْالشْفَا عَلِيك ('wishing you healing') frame medical advice with genuine care. Key words: دُكْتُور = doctor · مُمْكِن = could · لْرَاسِي = for my head · لَاغْرِيب = flu · تْحَسِّي = you feel (f.) · مْرْشْحَة = having a cold (f.) · وَعَيَّانَة = and tired (f.) · نِيفِي = my nose · مْغْلُوق = blocked · حْلْقِي = my throat · يْحْرَقْنِي = burns/hurts · نْظُنّش = I don't think · عُمْرِي = never (with مَا) · كَانَتْ = was · خُذِي = take (f.) · الدْوَا = the medicine · الْمَاكْلَة = food · ثْلَات مْرَّات = three times · النْهَار = the day · وَبَخَّاخ = and spray · لْنِيفَك = for your nose · رُدِّي = watch out (f.) · الْحَبَّة = the pill · تْرَقَّد = makes sleepy · اشْرَبِيهَا = take it (f.) · الرْقَاد = sleeping.",
    germanNote: null,
    sortOrder: 11,
    lines: [
      L(
        "مَسَا الْخِير دُكْتُور. مُمْكِن دْوَا لْرَاسِي وَلَّا لَاغْرِيب؟",
        "masa lkhir duktour. mumkin dwa l rasi wella lagrip?",
        "Good evening doctor. Could I get medicine for my head or the flu?",
        "Lina"
      ),
      L(
        "أَهْلًا بِيْك، مَا يْكُون عَنْدَك بَاس! وَاش رَاكِي تْحَسِّي؟",
        "ahla bik, ma ykoun 3andek bas! wach raki t7essi?",
        "Welcome, may you be well soon! What are you feeling?",
        "Pharmacist"
      ),
      L(
        "رَاسِي رَاهُو يْضُرْنِي مْن الْبَارَح، وَرَانِي مْرْشْحَة وَعَيَّانَة بْزَّاف.",
        "rasi rahou yDorni men lbare7, w rani mrach7a w 3ayyana bezzaf.",
        "My head has been hurting since yesterday, and I've got a cold and feel exhausted.",
        "Lina"
      ),
      L(
        "عَنْدَك السْخَانَة وَلَّا السَّعْلَة؟",
        "3andek sskhana wella ssa3la?",
        "Do you have a fever or a cough?",
        "Pharmacist"
      ),
      L(
        "لَالَا، مَا عَنْدِيش السْخَانَة. غِير نِيفِي مْغْلُوق وَشْوِيَّة حْلْقِي يْحْرَقْنِي.",
        "lala, ma 3andich sskhana. ghir nifi mghlou9 w chwiya 7el9i y7re9ni.",
        "No, I don't have a fever. Just a blocked nose and a bit of a sore throat.",
        "Lina"
      ),
      L(
        "مْلِيح. عَنْدَك حَسَاسِيَّة مْن أَيّ دْوَا؟",
        "mli7. 3andek 7asasiyya men ayy dwa?",
        "Good. Do you have an allergy to any medicine?",
        "Pharmacist"
      ),
      L(
        "مَا نْظُنّش، عُمْرِي مَا كَانَتْ عَنْدِي حَسَاسِيَّة.",
        "ma nDhonnch, 3omri ma kanet 3andi 7asasiyya.",
        "I don't think so, I've never had an allergy.",
        "Lina"
      ),
      L(
        "صَافِي، خُذِي هَاد الدْوَا: حَبَّة مْرَا الْمَاكْلَة ثْلَات مْرَّات فِي النْهَار، وَبَخَّاخ لْنِيفَك.",
        "safi, khoudi had ddwa: 7abba mra lmakla tlat merrat f nnhar, w bakhkhakh l nifek.",
        "Alright, take this medicine: one pill after eating, three times a day, and a spray for your nose.",
        "Pharmacist"
      ),
      L(
        "رُدِّي بَالَك، الْحَبَّة تَاع اللِّيل تْرَقَّد شْوِيَّة، اشْرَبِيهَا قْبَل الرْقَاد. بْالشْفَا عَلِيك!",
        "rouddi balek, l7abba ta3 llil tra99ad chwiya, chrebiha 9bel rr9ad. b chchfa 3lik!",
        "Watch out, the night pill makes you a bit sleepy — take it before sleeping. Wishing you healing!",
        "Pharmacist"
      ),
    ],
    questions: [
      Q(
        "algerian-rp11-q1",
        "Which symptom does Lina NOT experience?",
        [
          "Exhaustion since yesterday",
          "Sore throat",
          "Blocked nose",
          "Fever (السْخَانَة)",
        ],
        3,
        "Lina says مَا عَنْدِيش السْخَانَة ('I don't have a fever'), though her nose is blocked and her throat burns a little."
      ),
      Q(
        "algerian-rp11-q2",
        "What does the pharmacist ask before handing over the medicine?",
        [
          "Whether she already drank mint tea today",
          "Whether she works downtown",
          "Whether she has any medication allergies (حَسَاسِيَّة)",
          "Whether she prefers syrup over pills",
        ],
        2,
        "Line 6 checks safety first: عَنْدَك حَسَاسِيَّة مْن أَيّ دْوَا؟ ('do you have any allergy to a medicine?')."
      ),
      Q(
        "algerian-rp11-q3",
        "What is the warning about the night pill (الْحَبَّة تَاع اللِّيل)?",
        [
          "It makes you sleepy (تْرَقَّد)",
          "Take two of them if the cold worsens",
          "Keep it inside the fridge",
          "Don't take it after dinner",
        ],
        0,
        "تْرَقَّد شْوِيَّة literally means 'it puts you to sleep a bit', so the pharmacist tells her to take it before bedtime."
      ),
    ],
  },

  {
    id: "algerian-rp12",
    dialectId: "algerian",
    unitId: "algerian-u11",
    slug: "late-night-terrace-future-plans",
    title: "Midnight Tea on the Algiers Terrace",
    format: "dialogue",
    cefrBand: "A2-bridge",
    difficulty: 5,
    culturalNote:
      "Late-night terrace conversations over mint tea often circle back to الْغُرْبَة — living abroad versus staying close to family in Algiers. Closing big crossroads with اللَّه يْدِير اللِّي فِيهَا الْخِير ('may God arrange what holds the best') gives calm perspective without forcing an answer tonight. Key words: نَفْس = same · مُرَاد = Mourad · سَلِيمَة = Salima · سَاكْتَة = quiet (f.) · السَّهْرَة = the evening · شَاغْلَة = occupying · صَرَاحَة = honestly · حَايْرَة = torn (f.) · جَاتْنِي = came to me · فُرْصَة = opportunity · الْفُرْصَة = the chance · نْكَمَّل = finish · الْمَاسْتَر = master's · مَبْرُوك = congrats · مْقَلْقَة = worried (f.) · نْبَعَّد = move away · نْضَيَّع = waste · فَاهْمَك = I get you · غَيَّرْت = I changed · خَدْمْتِي = my job · الْخَلْعَة = the fear · تْخَوَّف = scary · وَحْدَك = alone · صْحَابَك = your friends · يَمَّاك = your mom · تْجَرّبِي = try (f.) · تْشُوفِي = see (f.) · تْحَسِّي = feel (f.) · وْلَازَم = and must · نْجَرَّب = try · دَايْمًا = always · إِذَا = if · تَرْجْعِي = come back (f.) · عَادِي = normally · رَيَّحْتْنِي = you calmed me.",
    germanNote: null,
    sortOrder: 12,
    lines: [
      L(
        "سَلِيمَة، رَاكِي سَاكْتَة مْن الصْبَاح تَاع السَّهْرَة! كَايَن حَاجَة شَاغْلَة بَالَك؟",
        "Salima, raki sakta men ssba7 ta3 ssahra! kayen 7aja chaghla balek?",
        "Salima, you've been quiet all evening! Is something on your mind?",
        "Mourad"
      ),
      L(
        "صَرَاحَة إِيه، رَانِي حَايْرَة بْزَّاف. جَاتْنِي فُرْصَة نْكَمَّل الْمَاسْتَر بَرَّا.",
        "SSara7a ih, rani 7ayra bezzaf. jatni fourSa nkemmel lmaster barra.",
        "Honestly yes, I'm really torn. I got an opportunity to finish my master's abroad.",
        "Salima"
      ),
      L(
        "يَا سَلَام، مَبْرُوك! مَلَا عْلَاش رَاكِي مْقَلْقَة؟",
        "ya salaam, mabrouk! mella 3lach raki m9al9a?",
        "Whoa, congrats! So why are you worried?",
        "Mourad"
      ),
      L(
        "خَاطَر مَا نَقْدَرْش نْبَعَّد عْلَى الدَّار، بَصَّح فِي نَفْس الْوَقْت مَا حَبِّيتْش نْضَيَّع الْفُرْصَة!",
        "khaTer ma na9derch nba33ed 3la ddar, bessa7 f nefs lwa9t ma 7abbitch nDayya3 lfourSa!",
        "Because I can't bear moving far from family, yet at the same time I don't want to waste the chance!",
        "Salima"
      ),
      L(
        "فَاهْمَك مْلِيح. كِي غَيَّرْت خَدْمْتِي الْعَام اللِّي فَات، كَانَتْ عَنْدِي نَفْس الْخَلْعَة.",
        "fahmek mli7. ki ghayyert khedmti l3am lli fat, kanet 3andi nefs lkhal3a.",
        "I get you completely. When I switched jobs last year, I had the exact same fear.",
        "Mourad"
      ),
      L(
        "بَصَّح الْغُرْبَة تْخَوَّف يَا مُرَاد، تْعِيش وَحْدَك بْلَا صْحَابَك وَلَا يَمَّاك!",
        "bessa7 lghourba tkhawwaf ya Mourad, t3ich wa7dek bla s7abek wala yemmak!",
        "Living abroad is scary though, Mourad — living alone without your friends or your mom!",
        "Salima"
      ),
      L(
        "عَنْدَك الْحَقّ، مَاشِي سَاهْلَة. بَالَاك تْجَرّبِي عَام وَاحَد بَرْك، بَاش تْشُوفِي كِيفَاش تْحَسِّي؟",
        "3andek l7a99, machi sahla. balak tjerbi 3am wa7ed berk, bach tchoufi kifach t7essi?",
        "You're right, it's not easy. Maybe just try one year, so you see how you feel?",
        "Mourad"
      ),
      L(
        "إِيه، الْوَقْت دْرُوك مَا يْحَبّسْش، وْلَازَم نْجَرَّب مَلَا.",
        "ih, lwa9t drouk ma y7abbesch, w lazem njerreb mella.",
        "Yeah, time doesn't stop, and I guess I have to give it a shot then.",
        "Salima"
      ),
      L(
        "وْكِيفْكِيف، بَاب الدَّار دَايْمًا مَفْتُوح! إِذَا مَا عْجَبَكْش الْحَال، تَرْجْعِي عَادِي.",
        "w kifkif, bab ddar dayman meftou7! idha ma 3jebekch l7al, tarj3i 3adi.",
        "And besides, home's door is always open! If you don't like it, you just come back.",
        "Mourad"
      ),
      L(
        "يَعْطِيك الصَّحَّة مُرَاد، رَيَّحْتْنِي بْزَّاف! اللَّه يْدِير اللِّي فِيهَا الْخِير.",
        "ya3Tik SSa77a Mourad, rayya7tni bezzaf! allah ydir lli fiha lkhir.",
        "Bless you Mourad, you calmed me down so much! May God arrange what holds the best.",
        "Salima"
      ),
    ],
    questions: [
      Q(
        "algerian-rp12-q1",
        "What dilemma is Salima struggling with?",
        [
          "She failed her university exams and has to retake them",
          "She's torn between studying her master's abroad and leaving her family behind",
          "She can't decide between moving to Tipaza or Blida",
          "Her mom refused to let her leave Algiers",
        ],
        1,
        "Salima explains خَاطَر مَا نَقْدَرْش نْبَعَّد عْلَى الدَّار، بَصَّح ... مَا حَبِّيتْش نْضَيَّع الْفُرْصَة ('can't stay far from home, yet don't want to waste the chance')."
      ),
      Q(
        "algerian-rp12-q2",
        "What practical middle-ground does Mourad propose?",
        [
          "Try just one year (عَام وَاحَد بَرْك) and remember she can always come back",
          "Ask the university to delay admission for ten years",
          "Turn down the master's degree completely",
          "Take the whole family abroad immediately",
        ],
        0,
        "بَالَاك تْجَرّبِي عَام وَاحَد بَرْك ('maybe try just one year') paired with 'home's door is always open' removes the all-or-nothing panic."
      ),
      Q(
        "algerian-rp12-q3",
        "How does Salima feel at the end of the talk compared to the beginning?",
        [
          "Undecided and still refusing to talk",
          "More anxious than before",
          "Relieved and calmer (رَيَّحْتْنِي بْزَّاف), open to trying",
          "Angry that Mourad pushed her to leave",
        ],
        2,
        "رَيَّحْتْنِي بْزَّاف ('you put me so much at ease') and لَازَم نْجَرَّب مَلَا show a real shift from paralysis to calm courage."
      ),
    ],
  },

  {
    id: "algerian-rp13",
    dialectId: "algerian",
    unitId: "algerian-u13",
    slug: "cafe-bill-and-time-algiers",
    title: "Splitting the Bill at Half Past Six",
    format: "menu_street",
    cefrBand: "A1",
    difficulty: 2,
    culturalNote:
      "In Algiers cafés, small everyday bills are quoted straight in dinars (دِينَار), e.g. مْيَاتَيْن ('200 DA') or أَلْف ('1,000 DA' = 100,000 centimes — always listen for context!). Saying أَنَا نْخَلَّص ('I'll pay') is a classic warm gesture between friends. Key words: دْرُوك = now · تْضْلَام = gets dark · خُويَا = brother · الْخْلَاص = the bill · قَهْوَة كَحْلَة = black coffee · أَتَاي = tea · بْالنَّعْنَاع = with mint · وَقَرْعَة = and bottle · سْتّمْيَات = 600 · صَحَّا = alright · مَرَّة = time · لْفَاتَتْ = last · خَلَّصْت = you paid · خَلِّينِي = let me · نْمَدّ = I put in · ثْلَاتْمْيَات = 300 · الصَّرْف = the change · صَرْف صْغِير = small bills · رَبْعْمْيَات = 400 · تَحَبُّوا = would you like (pl.) · مْيَات = 100 · لِيك = for you.",
    germanNote: null,
    sortOrder: 13,
    lines: [
      L(
        "شْحَال السَّاعَة دْرُوك؟ لَازَم نْخْرْجُو قْبَل مَا تْضْلَام.",
        "ch7al essa3a drouk? lazem nokhrjou 9bel ma tDlam.",
        "What time is it now? We have to leave before it gets dark.",
        "Yasmine"
      ),
      L(
        "السَّاعَة سِتَّة وَنُصّ! تْعَيِّش خُويَا، شْحَال الْخْلَاص؟",
        "essa3a setta w nuSS! t3ayyech khouya, ch7al lekhlas?",
        "It's six thirty! Excuse me brother, how much is the bill?",
        "Sofiane"
      ),
      L(
        "زُوج قَهْوَة كَحْلَة، وَاحَد أَتَاي بْالنَّعْنَاع، وَقَرْعَة مَا. كُلّشِي سْتّمْيَات دِينَار.",
        "zouj 9ahwa ka7la, wa7ed atay b nna3na3, w 9er3a ma. kullchi settmyat dinar.",
        "Two black coffees, one mint tea, and a bottle of water. Altogether six hundred dinars.",
        "Waiter"
      ),
      L(
        "صَحَّا، أَنَا نْخَلَّص الْيُوم! عَنْدِي أَلْف دِينَار.",
        "sa77a, ana nkhalles lyoum! 3andi alf dinar.",
        "Cool, I'll pay today! I have a thousand dinars.",
        "Sofiane"
      ),
      L(
        "لَالَا، مَرَّة لْفَاتَتْ إِنْتَ خَلَّصْت! خَلِّينِي نْمَدّ ثْلَاتْمْيَات دِينَار.",
        "lala, marra lfatet nta khalleSt! khallini nmedd tlatmyat dinar.",
        "No no, last time you paid! Let me put in three hundred dinars.",
        "Yasmine"
      ),
      L(
        "الصَّرْف رَبْعْمْيَات دِينَار. تَحَبُّوا صَرْف صْغِير؟",
        "eSSarf rba3myat dinar. t7ebbou Sarf Sghir?",
        "The change is four hundred dinars. Would you like small bills?",
        "Waiter"
      ),
      L(
        "خَلِّي مْيَات دِينَار لِيك، يْعَيِّشَك! بْقَا عْلَى خِير.",
        "khalli myat dinar lik, y3ayychek! b9a 3la khir.",
        "Keep a hundred dinars for yourself, thank you! Take care.",
        "Sofiane"
      ),
    ],
    questions: [
      Q(
        "algerian-rp13-q1",
        "How many coffees did Sofiane and Yasmine order?",
        [
          "One black coffee",
          "Two black coffees (زُوج قَهْوَة كَحْلَة)",
          "Three mint teas",
          "Two coffees with milk",
        ],
        1,
        "Algerian uses زُوج for 'two': زُوج قَهْوَة كَحْلَة ('two black coffees')."
      ),
      Q(
        "algerian-rp13-q2",
        "What is the total bill and the change from 1,000 DA?",
        [
          "Total 600 DA, change 400 DA",
          "Total 400 DA, change 600 DA",
          "Total 300 DA, change 700 DA",
          "Total 800 DA, change 200 DA",
        ],
        0,
        "كُلّْشِي سْتّْمْيَات دِينَار ('600 DA total') minus أَلْف دِينَار ('1,000 DA') leaves رَبْعْمْيَات دِينَار ('400 DA change')."
      ),
      Q(
        "algerian-rp13-q3",
        "How much does Sofiane leave as a tip?",
        [
          "All 400 dinars",
          "Nothing",
          "300 dinars",
          "100 dinars (مْيَات دِينَار)",
        ],
        3,
        "Line 7: خَلِّي مْيَات دِينَار لِيك ('keep 100 dinars for yourself')."
      ),
    ],
  },

  {
    id: "algerian-rp14",
    dialectId: "algerian",
    unitId: "algerian-u15",
    slug: "airport-desk-lost-suitcase-algiers",
    title: "Airport Desk: Where Is My Suitcase?",
    format: "dialogue",
    cefrBand: "A1+",
    difficulty: 3,
    culturalNote:
      "At Houari Boumediene Airport in Algiers, French travel words (فَالِيزَة = suitcase, بَاسْبُور = passport, أُوتِيل = hotel) blend seamlessly into Darja sentences. Open politely with سْمَحْلِي / تْعَيِّش and ask عَاوِنِّي ('help me'). Key words: الْفَالِيزَة = the suitcase · الطَّيَّارَة = the plane · تْعَاوِنِّي = help me · خْرَجَتْش = didn't come out · الْبَاسْبُور = passport · وْتِيكِي = and ticket · هَاك = here · وَكْبِيرَة = and big (f.) · وْفِيهَا = and in it · غَالْيَة = expensive (f.) · دَاخْلْهَا = inside it · الدْوَا = medicine · وَاللَّابْتُوب = and laptop · مْعَايَا = with me · الْخَدْمَة = work · لْتَمَّ = inside there · مَدّلِي = give me · نُومِيرُو = phone number · وَعِنْوَان = and address · الْأُوتِيل = the hotel · الدَّارْجَة = Darja · خْفِيفَة = basic · تَدِّي = takes · تَهْدَر = you speak · غُدْوَة = tomorrow · تُوصَلَك = reaches you · نْعَيّطُولَك = we'll call you.",
    germanNote: null,
    sortOrder: 14,
    lines: [
      L(
        "سْمَحْلِي خُويَا، تَقْدَر تْعَاوِنِّي؟ الْفَالِيزَة تَاعِي مَا خْرَجَتْش مْعَ الطَّيَّارَة.",
        "sma7li khouya, te9der t3awenni? lfaliza ta3i ma khrejtch m3a TTayyara.",
        "Excuse me brother, can you help me? My suitcase didn't come off the plane.",
        "Mehdi"
      ),
      L(
        "مَا تْخَافْش، عَنْدَك الْبَاسْبُور وْتِيكِي تَاع الطَّيَّارَة؟",
        "ma tkhafch, 3andek lbasbour w tiki ta3 TTayyara?",
        "Don't worry, do you have your passport and plane ticket?",
        "Agent"
      ),
      L(
        "إِيه، هَاك! الْفَالِيزَة كَحْلَة وَكْبِيرَة، وْفِيهَا اسْمِي.",
        "ih, hak! lfaliza ka7la w kbira, w fiha smi.",
        "Yes, here you go! The suitcase is black and big, and my name is on it.",
        "Mehdi"
      ),
      L(
        "صَحَّا. كَايْن دْوَا وَلَّا حَاجَة غَالْيَة دَاخْلْهَا؟",
        "sa77a. kayen dwa wella 7aja ghalya dakhlha?",
        "Okay. Is there medicine or anything expensive inside it?",
        "Agent"
      ),
      L(
        "لَالَا، الدْوَا وَاللَّابْتُوب رَاهُم مْعَايَا. غِير حْوَايْج الْخَدْمَة لْتَمَّ.",
        "lala, ddwa w llaptoub rahoum m3aya. ghir 7wayej lkhedma ltemma.",
        "No no, the medicine and laptop are with me. Just my work clothes are in there.",
        "Mehdi"
      ),
      L(
        "مْلِيح! مَدّلِي نُومِيرُو تَاعَك وَعِنْوَان الْأُوتِيل.",
        "mli7! meddli noumirou ta3ek w 3inwan l'outil.",
        "Good! Give me your phone number and the hotel address.",
        "Agent"
      ),
      L(
        "الدَّارْجَة تَاعِي شْوِيَّة خْفِيفَة. شْحَال تَدِّي الْفَالِيزَة بَاش تُوصَل؟",
        "ddarja ta3i chwiya khfifa. ch7al teddi lfaliza bach touSal?",
        "My Darja is a bit basic. How long does the suitcase take to arrive?",
        "Mehdi"
      ),
      L(
        "مَا كَايْن مُشْكِل، تَهْدَر مْلِيح! غُدْوَة الصّبَاح تُوصَلَك لَلْأُوتِيل، نْعَيّطُولَك.",
        "ma kayen mouchkel, tehder mli7! ghodwa eSSba7 touSalek l l'outil, n3ayyToulek.",
        "No problem, you speak well! Tomorrow morning it'll reach your hotel, we'll call you.",
        "Agent"
      ),
    ],
    questions: [
      Q(
        "algerian-rp14-q1",
        "What is inside the missing suitcase?",
        [
          "His passport and ticket",
          "His medicine and laptop",
          "His work clothes (حْوَايْج الْخَدْمَة)",
          "Food and gifts",
        ],
        2,
        "Mehdi kept medicine and laptop with him and says غِير حْوَايْج الْخَدْمَة لْتَمَّ ('only my work clothes are in there')."
      ),
      Q(
        "algerian-rp14-q2",
        "What does نْعَيّطُولَك mean in the agent's final line?",
        [
          "We'll shout at you",
          "We'll call you on the phone",
          "We'll fly back with you",
          "We'll pay for your hotel",
        ],
        1,
        "Classic Algerian false friend: عَيَّط means 'to call (by phone)' in Darja, not 'to cry / shout'!"
      ),
      Q(
        "algerian-rp14-q3",
        "When will the suitcase arrive at Mehdi's hotel?",
        [
          "Tomorrow morning (غُدْوَة الصّْبَاح)",
          "Late tonight",
          "Next Monday",
          "He has to pick it up himself",
        ],
        0,
        "The agent promises: غُدْوَة الصّْبَاح تُوصَلَك لَلْأُوتِيل ('tomorrow morning it reaches you at the hotel')."
      ),
    ],
  },
  ...ALGERIAN_A2_PASSAGES,
  ...SHAMI_A2_PASSAGES,
];
