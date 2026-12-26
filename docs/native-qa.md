# Native Dialect QA Checklist (Pre-Launch Review)

Before public promotion, Speaq needs a quick human pass from native speakers on the onboarding units learners hit first:

- **Algiers Darja (Algiers / Central):** Units **00–05** (353 lexemes total)
- **Levantine Shami (Damascus / Beirut / Amman):** Units **00–03** (128 lexemes total)

Found something off? Drop a quick note via the **[Spot a dialect slip?](../.github/ISSUE_TEMPLATE/dialect-slip.yml)** issue template (or submit a PR directly to the source file listed below).

## What to Check

- **Authenticity (zero Fusha bleed):** Would a 25-year-old actually say this aloud with friends or at a shop?
- **No cross-dialect slips:** Algiers Darja (no Moroccan `daba`/`chnou`, Egyptian, or Shami leaks) · Shami (no Algerian/Egyptian/Fusha leaks).
- **Harakat & pronunciation:** Do the vowels drive natural TTS pronunciation?
- **Gender / number agreement:** Match between prompts, examples, and masculine/feminine forms (`-ek`/`-ik`, `تْعَيِّش`/`تْعَيِّشِي`, etc.).
- **Arabizi accuracy:** Natural spelling matching the Arabic (`7`, `3`, `2`, `9`, `kh`, `gh`, `ch`).
- **Register clarity:** Street vs polite forms clearly labeled.

---

## Priority Open Questions (Pre-Flagged for Review)

1. **Algiers Darja — Promote `تْعَيِّش` (`alg-x002`) into Tier-1 `alg-l023`?**
   - Currently `alg-l023` (`src/data/algerian/lexemes-part1.ts`, `a1Tier: 1`, `algerian-u01-s3`) is `مِنْ فَضْلَك` (`men faDlek`, *"please — polite / neutral"*), with a `regionNote` explaining Algiers prefers `تْعَيِّش` / `تْعَيِّشِي` / `تْعَيِّشُو` or `يْعَيِّشَك`.
   - Meanwhile `alg-x002` (`src/data/algerian/expansion-part1.ts`, `a1Tier: 2`, `algerian-u01-s3`) is `تْعَيِّش` (`t3ayyech`, *"please / do me a favor — warm"*).
   - **Question for Algiers native:** Should `تْعَيِّش` swap into Tier-1 `alg-l023` (moving `مِنْ فَضْلَك` to Tier-2 `alg-x002`), and confirm the best example gender below?
2. **Algiers Darja — Gender check on `alg-x002` example sentence**
   - `exampleAr` currently reads: `تْعَيِّش خْتِي، خَلِّيلِي الْبَاب مَفْتُوح شُوَيَّة.` (*"Please sis, leave the door open a little."*)
   - Uses masculine `تْعَيِّش` with feminine `خْتِي` — check whether Algiers speakers say `تْعَيِّشِي خْتِي` (`t3ayyechi khti`) or naturally invariable `تْعَيِّش خْتِي`.
3. **Algiers Darja — `alg-l539` (`سَاشِي`, plastic bag)**
   - Listed as masculine `m` in `src/data/algerian/extra-lexemes.ts`. Confirm whether Algiers speakers treat `سَاشِي` as masculine (`سَاشِي وَاحَد`) or feminine (`سَاشِي وَاحْدَة`).
4. **Shami — Harakat vs Arabizi alignment on `shami-l083` & `shami-l084`**
   - `shami-l083` (`src/data/shami/lexemes.ts`): `عَم بِحْكِي` (kasra on `بِ`) paired with `translit[0]`: `ba7ki` (fat7a `a`). Should both be `بَحْكِي`/`ba7ki` or `بِحْكِي`/`bi7ki`?
   - `shami-l084` (`src/data/shami/lexemes.ts`): `عَم بِدْرُس` paired with `translit[0]`: `biddrus` (double `dd`). Confirm single `d` (`bidrus`) vs geminate.

---

## 1. Algiers Darja — Units 00–05 (by `unitNumber`)

> Note: Unit `#4` is ID `algerian-u13` (inserted into progression order during curriculum v3), and Unit `#5` is ID `algerian-u04`.

- [ ] **Unit 00 — Sounds, Arabizi & First Words** (`algerian-u00`, A0, 29 lexemes — `src/data/algerian/extra-lexemes.ts`)
  - Spot-check: `alg-l483` قَلْب (`9elb`), `alg-l489` طْرِيق (`Tri9`, f.), `alg-l495` الصُّبْح (`SSoub7`), `alg-l496` الطَّاكْسِي (`TTaksi`), `alg-l504` يْعَيِّشَك (`y3aychek`), `alg-l508` مَا عْلِيش (`ma 3lich`), `alg-l509` بْالصَّحَّة (`bSSa77a`).
- [ ] **Unit 01 — First Contact & Survival** (`algerian-u01`, A0+, 74 lexemes — `lexemes-part1.ts` + `expansion-part1.ts`)
  - Spot-check: `alg-l005` وَاش رَاك (`wach rak`), `alg-l010` تَبْقَى عَلَى خِير (`teb9a 3la khir`), `alg-l020` مِنْ وِين (`men win` / `mnin`), `alg-l022` مَاكَايْنْش مُشْكِل (`makaynch mouchkil`), `alg-l023` مِنْ فَضْلَك (`men faDlek`), `alg-l024` يَرْحَم بَابَاك (`yer7am babak`), `alg-l025` صَحِّيت (`sa77it`), `alg-x002` تْعَيِّش (`t3ayyech`).
- [ ] **Unit 02 — Copula رَانِي, Wants & مَا...ش** (`algerian-u02`, A0+, 72 lexemes — `lexemes-part1.ts` + `expansion-part1.ts`)
  - Spot-check: `alg-l044` رَاهُو (`rahou` / `rah`), `alg-l045` رَاهِي (`rahi`), `alg-l050` تَمَّا (`temma` / `lhih`), `alg-l057` كَايْن (`kayen`), `alg-l058` مَاكَايْنْش (`makaynch`), `alg-l062` نَحَبّ (`n7ebb`), `alg-l071` مَاشِي (`machi`), `alg-l072` مَاشِي هَكَذَا (`machi hakda` / `hakka`).
- [ ] **Unit 03 — Present Tense ن-...(-و) & Daily Rhythm** (`algerian-u03`, A0+, 74 lexemes — `lexemes-part1.ts` + `expansion-part1.ts`)
  - Spot-check: `alg-v-dar` دَار (`dar`), `alg-l102` نَرُوحُو (`nrou7ou`), `alg-l106` نَتْلَاقَاو (`netla9aw`), `alg-l109` نْحَوَّسُو (`n7awwsou`), `alg-l111` دُرْك (`dourk`), `alg-l113` غُدْوَا (`ghoudwa`), `alg-l116` بْكَرِي (`bekri`), `alg-x082` نْسَقْسِي (`nsa9si`).
- [ ] **Unit 04 — Numbers, Prices & Clock Time** (`algerian-u13`, A1.1, 30 lexemes — `src/data/algerian/extra-lexemes.ts`)
  - Spot-check: `alg-l512` زُوج (`zouj`), `alg-l513` تْلَاتَة (`tlata`), `alg-l521` مِيَّة (`mya`), `alg-l525` دِينَار (`dinar`), `alg-l526` سَنْتِيم (`santim`), `alg-l531` غِير رُبْع (`ghir rbou3`), `alg-l536` بْشْحَال (`bch7al`), `alg-l539` سَاشِي (`sachi`).
- [ ] **Unit 05 — Questions & Getting Around** (`algerian-u04`, A1.1 checkpoint, 74 lexemes — `lexemes-part1.ts` + `expansion-part1.ts`)
  - Spot-check: `alg-l121` وَاش (`wach`), `alg-l126` وَقْتَاش (`wa9tach`), `alg-l128` وِين رَاك رَايَح (`win rak raye7`), `alg-l135` عْلَى لِيسَار (`3la lisar` vs Fr. `la gauche`), `alg-l142` كُورْسَا (`koursa`), `alg-l156` مَا عَنْدِيش الصَّرْف (`ma 3andich ssarf`), `alg-l158` رَانِي ضَايَع (`rani Daye3`), `alg-l159` عْلَى قَدَّاش (`3la geddach`).

**Reviewer sign-off (Algiers Darja):**
- Reviewer / city: ______________________ · Date: ______________ · Issues filed: ______________

---

## 2. Levantine Shami — Units 00–03 (by `unitNumber`)

- [ ] **Unit 00 — Sounds, Arabizi & First Words** (`shami-u00`, A0, 28 lexemes — `src/data/shami/extra-lexemes.ts`)
  - Spot-check: `shami-l405` حَبِيبِي (`7abeebi`), `shami-l407` قَلْب (`2alb`), `shami-l413` طَرِيق (`Tareeq`, note `q` vs urban `2`), `shami-l416` الشَّمْس (`ish-shams`), `shami-l426` أَيْوَا (`aywa`), `shami-l427` آسِف (`aasif`), `shami-l429` كْتِير (`kteer`).
- [ ] **Unit 01 — First Contact & Survival** (`shami-u01`, A0+, 32 lexemes — `src/data/shami/lexemes.ts`)
  - Spot-check: `shami-l001` مَرْحَبَا (`mar7aba`), `shami-l004` شُو أَخْبَارَك (`shu akhbaarak`), `shami-l011` إِنْتَ (`enta`), `shami-l015` إِحْنَا (`e7na`), `shami-l017` هُنَّ (`hunne`), `shami-l018` إِي (`ee`), `shami-l023` يَعْطِيك الْعَافْيِة (`ya3Teek il-3aafye`), `shami-l025` يَسْلَمُو (`yislamu`).
- [ ] **Unit 02 — Wants, Needs & Haves** (`shami-u02`, A0+, 34 lexemes — `src/data/shami/lexemes.ts`)
  - Spot-check: `shami-l036` بِدَّك (`biddak`), `shami-l039` بِدَّها (`biddha` / `bidda`), `shami-l041` بِدْكُن (`biddkon`), `shami-l052` فِيه (`fee`), `shami-l057` مِش لَازِم (`mish laazim`), `shami-l061` مِش (`mish`), `shami-l062` مُو (`mu`), `shami-l063` وَلَا إِشِي (`wala ishi`).
- [ ] **Unit 03 — Present ب- & عَم Progressive** (`shami-u03`, A0+, 34 lexemes — `src/data/shami/lexemes.ts`)
  - Spot-check: `shami-l070` بِيجِي (`beeji`), `shami-l079` شُو عَم تِعْمِل (`shu 3am ti3mil`), `shami-l080` عَم بَشْرَب (`3am bashrab`), `shami-l083` عَم بِحْكِي (`ba7ki` check!), `shami-l084` عَم بِدْرُس (`biddrus` check!), `shami-l086` هَلَّق (`halla2`), `shami-l089` مْبَارِح (`mbaari7`), `shami-l100` بَكِّير (`bakkeer`).

**Reviewer sign-off (Levantine Shami):**
- Reviewer / city: ______________________ · Date: ______________ · Issues filed: ______________
