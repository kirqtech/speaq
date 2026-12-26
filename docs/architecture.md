# Architecture (Speaq 2.0)

## Overview

Speaq is a Next.js 16 App Router (TypeScript) **6.7" Android-first PWA** (`412×915`, standalone, portrait) backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`, 28 tables) with **FSRS v6** (`ts-fsrs`) scheduling and an English-only, calm multi-role dark interface.

- **Auth (`src/lib/auth.ts`):** Username + password only (`crypto.scrypt` + per-user salt, `timingSafeEqual`). Sessions store only SHA-256 hash of cookie token (60d TTL).
- **4-Elevation × 5-Role Semantic Palette (`src/app/globals.css`, `src/app/layout.tsx`):**
  - Layered obsidian neutrals: `#060709` → `#0d0f14` → `#12151c` → `#181c25`.
  - **Algerian Darja (default, first-time):** Algiers Terracotta `#de7d55` (brand), Warm Brass `#e6bf70` (`literalGloss`/grammar), **Distinct Mint `#3fbf92`** (success/mastered — zero blue-on-blue collapse!), Muted Rose `#e85d75` (error), Soft Iris `#b4a7fa` (Live Voice/AI).
  - **Shami (Levantine):** Cedar Emerald `#10b981` (brand), Warm Sand `#e2be73` (notes), Crisp Sage `#34d399` (success), Muted Rose `#e85d75` (error), Cool Sea-Teal `#6bcce0` (Live Voice/AI).
  - Synchronous `<head>` script prevents SSR dialect flashes before hydration (`localStorage` / cookie, defaulting to `algerian`).
- **6.7" Android PWA (`public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`):**
  - Nuqta resonance brand emblem rendered to `icon-192.png`, `icon-512.png`, `maskable-512.png`, and `apple-touch-icon-180.png`.
  - Manifest v2 with `display_override`, `#07080b` theme/bg, and 3 home-screen shortcuts (`/?tab=today`, `/?tab=converse`, `/?tab=lab&tool=typing`).
  - Service Worker v2 (`speaq-shell-v2` + `speaq-tts-v1`): SWR static/fonts, network-first navigation, and **offline runtime FIFO cache (250 clips) for `POST /api/ai/tts` WAV blobs**.
  - Viewport `interactiveWidget: "resizes-content"`, `env(safe-area-inset-*)`, `overscroll-behavior-y: contain`, `>= 16px` mobile inputs, sticky `.thumb-dock` bottom action bars, and opaque `.mobile-tab-bar` (`Today · Path · Talk · Lab · Stats`).
- **Modular Shell & De-monolithed Players:**
  - `SpeaqApp.tsx` shell orchestrating `TodayView.tsx`, `PathView.tsx`, `ChatView.tsx` + `LiveVoicePanel.tsx` (Converse Studio), `LabView.tsx` (`NateqTypingTrainer`, `ScenarioPlayer`, `LibraryView`), and `StatsView.tsx` (5-Axis CEFR Cockpit).
  - `SessionPlayer.tsx` + `src/components/exercises/*` (`TeachCardView`, `ChoiceAndListenViews`, `ProductionAndMorphViews`, `SessionSummaryView`, `helpers`) supporting **17 exercise kinds** including ear-first `audio_first_pick`, `minimal_pair_snipe`, `dictation_arabizi`, `clitic_surgery`, `dialogue_sprint`, and `register_swap`.
  - `src/lib/audio/tactile.ts`: zero-asset Web Audio API micro-cues honoring `prefs.soundEffects`.
- **Phonology, Morphology & Adaptive Engine (`src/lib/arabic/*`, `src/lib/engine/*`, `src/lib/fsrs/scheduler.ts`):**
  - `phonology.ts`: sun-letter assimilation (`el-`/`il-`), Darja cluster annotations, whole-word register detection (distinguishing Algiers French loans from errors).
  - `minimal-pairs.ts`: 44 real HVPT pairs (22 Darja + 22 Shami) keyed to active `ErrorTag`s.
  - `morphology-engine.ts`: 36 clitic-surgery templates + `conjugateDarjaFrenchLoan()` (`-iw` plural standard) + 8/8 verb paradigm validator.
  - `diagnostics.ts`: whole-token Fusha/cross-dialect leak checks + gender-before-vowel-length ordering (verified by Monte Carlo simulation).
  - **Unified mastery predicate:** `getLexemeTrackStatus` + `computeAxisReadiness` shared across `adaptive-policy.ts`, `src/app/api/stats/route.ts`, and `StatsView.tsx` (`recognition`, `production`, `reading_plain`, `listening`).
- **AI Stack & Unlimited Live Boss Calls (`src/lib/ai/*`, `src/app/api/ai/*`):**
  - `gemini-4-live` (unlimited, unguarded): context-injected via `/api/ai/live-token` (active unit, up to 45 seen words, top 3 uncured `ErrorTag`s, register & pace), `AnalyserNode` reactive orb, persistent post-call debrief via `POST /api/ai/live-debrief` -> `voice_sessions`, 1-tap Save to FSRS, and `GET /api/ai/voice-sessions`.
  - `gemini-3.5-flash-lite` (250 calls / 250k tokens), `gemini-decision-2` (500 calls), `gemini-3.8-flash-lite-tts` (400), `gemini-3.8-flash-tts` (60) — atomic Postgres advisory-lock isolation + Zod validation + permanent `tts_audio_cache` + `scripts/prewarm-tts.ts`.
