# Architecture

## Overview

Speaq is a Next.js App Router (TypeScript) PWA backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`) with **FSRS v6** (`ts-fsrs`) scheduling.

- **Auth (`src/lib/auth.ts`):** Username + password only (zero email overhead). Passwords hashed with Node `crypto.scrypt` + per-user salt and verified with `timingSafeEqual`. Sessions store only the SHA-256 hash of the cookie token in `sessions` (60-day TTL for smooth mobile PWA use).
- **Strict Dialect Isolation:** Shami (`#10B981` emerald) and Algerian Darja (`#38BDF8` sky) maintain separate units, skills, grammar notes, lexemes, verb paradigms, scenarios, FSRS cards, daily activity, and error logs.
- **Dynamic Exercise Generator (`src/lib/engine/exercise-generator.ts`):** Synthesizes 8 interactive modalities (`meaning_choice`, `arabic_choice`, `type_arabizi`, `type_arabic`, `tile_build`, `cloze`, `verb_drill`, `contrast_pick`) dynamically from Postgres data + user FSRS state.
- **Adaptive Harakat Fading (`src/lib/arabic/translit.ts`):** Promotes/demotes each card across Stage 0 (full harakat), Stage 1 (partial — shadda + disambiguating vowels), and Stage 2 (unvoweled plain Arabic) as FSRS stability rises.
- **Error Diagnostics (`src/lib/arabic/diagnostics.ts`):** Deterministic classification before any AI call (`negation_sh_drop`, `dialect_leak`, `fusha_leak`, `prefix_verb`, `gender_flip`, `guttural_mix`, `emphatic_mix`, `vowel_length`, `shadda_miss`, `word_order`).
- **UI System (`src/app/globals.css`):** 1:1 port of `kirqtech/nateq`'s OLED canvas (`#000000`), specular rims, segmented pill tracks, daily activity ring, Arabic typeface switcher (`IBM Plex Sans Arabic`, `Amiri`, `Readex Pro`), and canvas `InvisibleInk` particle veil.
