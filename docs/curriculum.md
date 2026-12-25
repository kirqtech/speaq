# Curriculum Overview (V3 — Verified & Seeded)

Validated by `npm run curriculum:validate` (**0 errors**, 11 minor interjection warnings like `آه` / `آب` / `بـ`) and upserted cleanly into Neon Postgres via `npm run curriculum:seed` (preserves all user progress).

| Dataset | Units (`0..15`) | Grammar Notes | Skills (5 stages each) | Curated Lexemes | Nateq Corpus | Morphology Drills | Reading Passages | Verbs (linked) | Scenarios (branching) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Shami (Levantine)** | **16** | **16** | **68** (340 stages) | **520** (all Tier-1) | **2,517** (SHA-256 IDs, 0 collisions) | **90** | **14** (42 Qs) | **20** (20/20 linked) | **13** (31 `nextTurnId` links) |
| **Algerian Darja (Algiers)** | **16** | **16** | **68** (340 stages) | **999** (535 T1, 464 T2; 400/400 expansion linked to `skillId`) | — | **90** | **14** (42 Qs) | **20** (20/20 linked) | **13** (20 `nextTurnId` links) |
| **Contrast Pairs (Shami ↔ Darja)** | — | — | — | **84** pairs | — | — | — | — | — |

**Total curated + corpus:** **1,519 curated lexemes** + **2,517 unique Nateq entries** · **680 mastery-gated stages** · **180 morphology drills (zero empty units in either dialect)** · **28 graded reading passages** · **40 verb paradigms (40/40 linked to `lexemes`)** · **26 real-life dialogues (genuinely branching)** · **84 contrast pairs** · **32 grammar cards**.

## What Changed in V3
- Added **4 new micro-skill units (5–6 items/skill)** per dialect: `u00` (Sounds, Arabizi, Sun Letters & Glue Words), `u13` (Numbers, Prices & Clock Time — placed at **Unit 4** before Cafés & Shopping), `u14` (Days, Months, Colors, Clothes & Descriptors — **Unit 8**), and `u15` (Work, Study, Countries, Travel, Body & Emergencies — **Unit 15**).
- Preserved **100% of existing IDs** (`u01`–`u12`, skills, lexemes, verbs, scenarios) while adding `literal_gloss` morpheme breakdowns on new items and key multi-word chunks.
- Linked all **20/20 Shami verbs** via `lexemeId` (previously `0/20`), assigned `skillId` to all **400 Algerian expansion items**, standardized `pos: "pronoun"`, removed trailing `؟`/`...` from Shami `arabicVoweled`, fixed all translit/orthography/harakat defects (`ousbough` → `ousbou3`, `sherna` → `s-herna`, `Daruuri` → `Daroori`, `وَلَا` → `وَلَّا`, `وَلَالَاغْرِيب` → `وَلَّا لَاغْرِيب`, `يُوجَعْنِي` → `يْضُرْنِي`, Algerian `q` → `9`, French accents removed), and cleaned early-unit forward references.
- Fixed `scripts/import-nateq.ts` base64url truncation collision by switching to SHA-256 IDs (recovering 186 previously dropped rows).
- Expanded `scripts/validate-curriculum.ts` to validate `ALGERIAN_EXPANSION`, `MORPHOLOGY_DRILLS`, `READING_PASSAGES`, `nateq-levantine.json`, contiguous unit numbers `0..15`, `verb.lexemeId`, `pos` consistency, and practical A1 numbers in `u13`.

See [Pedagogy & Zero-to-A1 Learning Engine](pedagogy.md) for the exact stage mechanics and SLA design.
