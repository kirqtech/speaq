# Architecture (Speaq 2.1)

## Overview

Speaq is a Next.js 16 App Router (TypeScript) **6.7" Android-first PWA** (`412×915`, standalone, portrait) backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`, 29 tables incl. `user_ai_keys`) with **FSRS v6** (`ts-fsrs`) scheduling and an English-only, calm warm-obsidian editorial interface.

- **Auth (`src/lib/auth.ts`):** Username + password only (`crypto.scrypt` + per-user salt, `timingSafeEqual`). Sessions store only SHA-256 hash of cookie token (60d TTL).
- **Warm Obsidian Design System (`src/app/globals.css`, `src/app/layout.tsx`, `src/lib/copy.ts`):**
  - Typography: `Space Grotesk` (UI), **`Fraunces`** (editorial display serif), `IBM Plex Sans Arabic` / `Amiri` (`--arabic-scale: 1.14`) / `Readex Pro` (`0.96`), `IBM Plex Mono` (phonetic/Arabizi/tabular numerals).
  - **Algerian Darja (default):** Warm Casbah Espresso (`#090706` → `#211a16`), Algiers Terracotta `#df7d54` (brand), Warm Brass `#e5c074` (notes), Mint `#3fbf92` (success), Rose `#e85d75` (error), Iris `#a99ff2` (Live Voice orb).
  - **Shami (Levantine):** Damascus Walnut (`#070908` → `#1a201c`), Cedar Emerald `#1ea67a` (brand), Warm Sand `#e0bd72` (notes), Sage `#43c995` (success), Rose `#e85d75` (error), Sea-Teal `#6ac7da` (Live Voice orb).
  - Human copy dictionary (`src/lib/copy.ts`): `friendlyErrorTag`, `friendlyModeName`, `friendlyVerbTense`, `friendlyPassageFormat`, `friendlyMasteryLabel`, and `splitCulturalNote` (zero raw codes or FSRS jargon in UI).
  - Synchronous `<head>` script prevents SSR dialect flashes before hydration (`localStorage` / cookie, defaulting to `algerian`).
- **6.7" Android PWA (`public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`):**
  - Nuqta resonance brand emblem rendered to `icon-192.png`, `icon-512.png`, `maskable-512.png`, and `apple-touch-icon-180.png`.
  - Manifest v2 with `display_override`, `#090706` theme/bg, and 3 home-screen shortcuts (`/?tab=today`, `/?tab=converse`, `/?tab=lab&tool=typing`).
  - Service Worker v2 (`speaq-shell-v2` + `speaq-tts-v1`): SWR static/fonts, network-first navigation, and **offline runtime FIFO cache (250 clips) for `POST /api/ai/tts` WAV blobs** (cleared on sign-out via `CLEAR_TTS_CACHE`).
  - Viewport `interactiveWidget: "resizes-content"`, `env(safe-area-inset-*)`, `overscroll-behavior-y: contain`, `>= 16px` mobile inputs, sticky `.thumb-dock` bottom action bars, and opaque `.mobile-tab-bar` with top fade scrim (`Today · Path · Talk · Lab · Progress`).
- **Modular Shell & De-monolithed Players:**
  - `SpeaqApp.tsx` shell orchestrating `TodayView.tsx`, `PathView.tsx`, `ChatView.tsx` + `LiveVoicePanel.tsx` (Talk Studio), `LabView.tsx` (`NateqTypingTrainer`, `ScenarioPlayer`, `LibraryView` with distraction-free Passage Reader), and `StatsView.tsx` (5-Axis Skill Cockpit).
  - `SessionPlayer.tsx` + `src/components/exercises/*` (`TeachCardView`, `ChoiceAndListenViews`, `ProductionAndMorphViews`, `SessionSummaryView`, `helpers`) supporting **17 exercise kinds** including ear-first `audio_first_pick`, `minimal_pair_snipe`, `dictation_arabizi`, `clitic_surgery`, `dialogue_sprint`, and `register_swap`.
  - `src/lib/audio/tactile.ts`: zero-asset Web Audio API micro-cues honoring `prefs.soundEffects`.
- **Phonology, Morphology & Adaptive Engine (`src/lib/arabic/*`, `src/lib/engine/*`, `src/lib/fsrs/scheduler.ts`):**
  - `phonology.ts`: sun-letter assimilation (`el-`/`il-`), Darja cluster annotations, whole-word register detection (distinguishing Algiers French loans from errors).
  - `minimal-pairs.ts`: 44 real HVPT pairs (22 Darja + 22 Shami) keyed to active `ErrorTag`s.
  - `morphology-engine.ts`: **46 clitic-surgery templates** (`26` Darja + `20` Shami) + `conjugateDarjaFrenchLoan()` (`-iw` plural standard) + 8/8 verb paradigm validator.
  - `diagnostics.ts`: whole-token Fusha/cross-dialect leak checks + gender-before-vowel-length ordering (verified by Monte Carlo simulation).
  - **Unified mastery predicate:** `getLexemeTrackStatus` + `computeAxisReadiness` shared across `adaptive-policy.ts`, `src/app/api/stats/route.ts`, and `StatsView.tsx` (`recognition`, `production`, `reading_plain`, `listening`).
- **AI Stack, BYOK Keys & Unlimited Live Boss Calls (`src/lib/ai/*`, `src/app/api/ai/*`):**
  - **BYOK (`src/lib/ai/byok.ts`):** Optional per-user Gemini keys resolved in strict precedence (`x-speaq-gemini-key` header → AES-256-GCM encrypted `user_ai_keys` row → server `GEMINI_API_KEY`). Zero-token validation via `POST /api/ai/key/test`. Deterministic A0–A2 core course works with no key required.
  - `gemini-4-live` (unlimited, unguarded): context-injected via `/api/ai/live-token` (active unit, up to 45 seen words, top 3 uncured `ErrorTag`s, register & pace), `AnalyserNode` reactive orb, persistent post-call debrief via `POST /api/ai/live-debrief` -> `voice_sessions`, 1-tap Save to FSRS, and `GET /api/ai/voice-sessions`.
  - `gemini-3.5-flash-lite` (`450` calls / `250K` tokens), `gemini-decision-2` (`9000` calls), `gemini-3.8-flash-lite-tts` (`10`), `gemini-3.8-flash-tts` (`10` fallback) — atomic Postgres advisory-lock isolation scoped to `key_source = 'server'` (BYOK users never blocked by server pool counts), Zod validation, optional static pack (`TTS_STATIC_BASE_URL` / `public/audio/tts/`), permanent shared `tts_audio_cache`, automatic Web Speech fallback (`src/lib/audio/web-speech.ts`), and `scripts/prewarm-tts.ts`.
