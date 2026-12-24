# Architecture

## Overview

Speaq is a Next.js App Router (TypeScript) PWA backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`) with **FSRS v6** (`ts-fsrs`) scheduling.

- **Auth (`src/lib/auth.ts`):** Username + password only (zero email overhead). Passwords hashed with Node `crypto.scrypt` + per-user salt and verified with `timingSafeEqual`. Sessions store only the SHA-256 hash of the cookie token in `sessions` (60-day TTL for smooth mobile PWA use).
- **Strict Dialect Isolation:** Shami (`#10B981` emerald) and Algerian Darja (`#38BDF8` sky) maintain separate units, skills, grammar notes, lexemes, verb paradigms, scenarios, FSRS cards, daily activity, and error logs.
- **Dynamic Exercise Generator (`src/lib/engine/exercise-generator.ts`):** Synthesizes 10 interactive modalities (`meaning_choice`, `arabic_choice`, `type_arabizi`, `type_arabic`, `tile_build`, `cloze`, `verb_drill`, `contrast_pick`, `morphology_snap`, `free_translate`) dynamically from Postgres data + user FSRS state.
- **Adaptive Reinforcement Policy (`src/lib/engine/adaptive-policy.ts`):** UCB/bandit-style weakness priority scorer (`forgettingPressure + lapses + latency + missingTracks + activeErrorTags`), true 3-track mastery (`recognition` + `production` + `reading_plain`), sequential unit gating, live in-session remedial rule-repair bursts (`morphology_drills`), and error recovery tracking (`user_error_mastery`, 3 clean recoveries = cured).
- **Word Inspector & Connections (`/api/lexemes/inspect` + `<ClickableArabic>`):** Every Arabic word in passages, dialogues, stories, and examples opens a live drawer showing root siblings, conjugation snapshot, Shami ↔ Darja mirror, 3-track FSRS status, and 1-tap Save-to-FSRS.
- **Live Voice (`src/components/LiveVoicePanel.tsx`):** Real bidirectional mic/PCM WebSocket client powered by `gemini-4-live` using single-use `v1alpha` ephemeral tokens.
- **Adaptive Harakat Fading (`src/lib/arabic/translit.ts`):** Promotes/demotes each card across Stage 0 (full harakat), Stage 1 (partial — shadda + disambiguating vowels), and Stage 2 (unvoweled plain Arabic) as FSRS stability rises.
- **Error Diagnostics (`src/lib/arabic/diagnostics.ts`):** Deterministic classification before any AI call (`negation_sh_drop`, `dialect_leak`, `fusha_leak`, `prefix_verb`, `gender_flip`, `guttural_mix`, `emphatic_mix`, `vowel_length`, `shadda_miss`, `word_order`).
- **UI System (`src/app/globals.css`):** 1:1 port of `kirqtech/nateq`'s OLED canvas (`#000000`), specular rims, segmented pill tracks, daily activity ring, Arabic typeface switcher (`IBM Plex Sans Arabic`, `Amiri`, `Readex Pro`), and canvas `InvisibleInk` particle veil.
