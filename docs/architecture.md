# Architecture

## Overview

Speaq is a Next.js 16 App Router (TypeScript) **mobile-first PWA** (`412×915` primary Android viewport, standalone, portrait, desktop-responsive at `1440×900`) backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`, 29 tables incl. `user_ai_keys` and `voice_sessions`; additive zero-downtime indexes live in `src/db/migrations/0004_additive_indexes.sql` outside `drizzle/` journals) with **FSRS v6** (`ts-fsrs`) scheduling and an English-only, calm warm-obsidian editorial interface.

- **Auth (`src/lib/auth.ts`):** Username + password only (`crypto.scrypt` + per-user salt, `timingSafeEqual`). Sessions store only SHA-256 hash of cookie token (60d TTL).
- **5-Track `LanguagePack` Architecture (`src/lib/languages/`):**
  - Unified `LanguagePack` contract covering **Algerian Darja** (`algerian`, flagship A0–A2), **Levantine Shami** (`shami`, flagship A0–A2), **German** (`german`, Unit 00 starter), **Bulgarian** (`bulgarian`, Unit 00 starter), and **Lithuanian** (`lithuanian`, Unit 00 starter).
  - Lazy curriculum loaders (`loadCurriculum`) keep inactive tracks out of initial client bundles and cold API routes.
  - Optional language adapters (`phonology`, `morphology`, `diagnostics`) keep Arabic harakat, Arabizi, morphology, Nateq bridge, and dialect-contrast guards isolated inside `arabicPack`.
  - Script-aware shell toggles `dir` (`rtl`/`ltr`), `htmlLang`, `data-dialect`, Web Speech BCP-47 priority lists, and track-specific fonts dynamically.
- **Warm Dialect-Tinted Obsidian Design System (`src/app/globals.css`, `src/app/layout.tsx`, `src/lib/copy.ts`):**
  - Typography: `Space Grotesk` (UI), **`Fraunces`** (editorial display serif), **`Sofia Sans`** (Bulgarian/Cyrillic with `[lang="bg"] { font-feature-settings: "locl" 1; }` and Latin-ext for Lithuanian diacritics), and `IBM Plex Sans Arabic` / `Amiri` (`--arabic-scale: 1.14`) / `Readex Pro` (`0.96`).
  - **Algerian Darja (default):** Warm Casbah Espresso (`#090706` → `#211a16`), Algiers Terracotta `#df7d54` (brand), Warm Brass `#e5c074` (notes), Mint `#3fbf92` (success), Rose `#e85d75` (error), Iris `#a99ff2` (Live Voice orb).
  - **Levantine Shami:** Damascus Walnut (`#070908` → `#1a201c`), Cedar Emerald `#1ea67a` (brand), Warm Sand `#e0bd72` (notes), Sage `#43c995` (success), Rose `#e85d75` (error), Sea-Teal `#6ac7da` (Live Voice orb).
  - **German (*Umgangssprache*):** Warm Graphite (`#090807` → `#1e1c19`), Brass `#cfae62`.
  - **Bulgarian:** Deep Forest Slate (`#070908` → `#181f1b`), Balkan Sage `#5ca37e`.
  - **Lithuanian:** Baltic Obsidian (`#090806` → `#1a1e19`), Amber `#d89c46`.
  - Human copy dictionary (`src/lib/copy.ts`): `friendlyErrorTag`, `friendlyModeName`, `friendlyVerbTense`, `friendlyPassageFormat`, `friendlyMasteryLabel`, and `splitCulturalNote` (zero raw codes or FSRS jargon in UI).
  - Synchronous `<head>` script prevents SSR track/font flashes before hydration (`localStorage` / cookie, defaulting to `algerian`).
  - Shared design primitives in `src/components/ui/*` are tracked alongside [docs/design-system.md](design-system.md) (PR #53).
- **Mobile-First PWA (`public/manifest.webmanifest`, `public/sw.js`, `public/icons/*`):**
  - Nuqta resonance brand emblem rendered to `icon-192.png`, `icon-512.png`, `maskable-512.png`, and `apple-touch-icon-180.png`.
  - Manifest with `display_override`, `#090706` theme/bg, and home-screen shortcuts (`/?tab=today`, `/?tab=converse`, `/?tab=lab&tool=typing`).
  - Service Worker (`public/sw.js`): currently `speaq-shell-v3` on `origin/main` (bumping to `speaq-shell-v4` in PR #54) + `speaq-tts-v1` — SWR static/fonts, network-first navigation, and **offline runtime FIFO cache (250 clips) for `POST /api/ai/tts` audio blobs** (cleared on sign-out via `CLEAR_TTS_CACHE`).
  - Viewport `interactiveWidget: "resizes-visual"`, `env(safe-area-inset-*)`, `overscroll-behavior-y: contain`, `>= 16px` mobile inputs, sticky `.thumb-dock` bottom action bars, and opaque `.mobile-tab-bar` with top fade scrim (`Today · Path · Talk · Lab · Progress`).
- **Modular Shell, Onboarding & Players:**
  - **Unauthenticated landing (`AuthGate.tsx`):** Interactive 3D **`SpeaqGlobe`** (`src/components/globe/SpeaqGlobe.tsx`) + zero-account **`Unit00Preview`** (`src/components/Unit00Preview.tsx`) with live Web Speech playback.
  - **`SpeaqApp.tsx` shell:** Orchestrates `TodayView.tsx`, `PathView.tsx`, `ChatView.tsx` + `LiveVoicePanel.tsx` (Talk Studio with Guided Echo & Call soft-lock), `LabView.tsx` (`NateqTypingTrainer`, `ScenarioPlayer`, `LibraryView` with distraction-free Passage Reader), **`ScriptBootcampModal.tsx`** (optional Arabic & Cyrillic script basics), and `StatsView.tsx` (5-Axis Skill Cockpit).
  - **`SessionPlayer.tsx` + `src/components/exercises/*`** (`TeachCardView`, `ChoiceAndListenViews`, `ProductionAndMorphViews`, `SessionSummaryView`, `helpers`) supporting **19 exercise kinds**:
    `teach_card`, `meaning_choice`, `arabic_choice`, `type_arabizi`, `type_arabic`, `type_target`, `tile_build`, `cloze`, `verb_drill`, `contrast_pick`, `morphology_snap`, `free_translate`, `audio_first_pick`, `minimal_pair_snipe`, `dictation_arabizi`, `dictation`, `clitic_surgery`, `dialogue_sprint`, and `register_swap`.
  - `src/lib/audio/tactile.ts`: zero-asset Web Audio API micro-cues honoring `prefs.soundEffects`.
- **Phonology, Morphology & Adaptive Engine (`src/lib/arabic/*`, `src/lib/engine/*`, `src/lib/fsrs/scheduler.ts`):**
  - `phonology.ts`: sun-letter assimilation (`el-`/`il-`), Darja cluster annotations, whole-word register detection (distinguishing Algiers French loans from errors).
  - `minimal-pairs.ts`: 44 real HVPT pairs (22 Darja + 22 Shami) keyed to active `ErrorTag`s.
  - `morphology-engine.ts`: **46 clitic-surgery templates** (`26` Darja + `20` Shami) + `conjugateDarjaFrenchLoan()` (`-iw` plural standard) + 8/8 verb paradigm validator.
  - `diagnostics.ts`: whole-token Fusha/cross-dialect leak checks + gender-before-vowel-length ordering (verified by Monte Carlo simulation).
  - **Unified mastery predicate:** `getLexemeTrackStatus` + `computeAxisReadiness` shared across `adaptive-policy.ts`, `src/app/api/stats/route.ts`, and `StatsView.tsx` (`recognition`, `production`, `reading_plain`, `listening`). Includes leech detection (`computeLeechStatus`) and spiral revisits.
- **Pure-BYOK AI Stack & Live TTS Fallback (`src/lib/ai/*`, `src/app/api/ai/*`):**
  - **Pure BYOK (`src/lib/ai/byok.ts`):** `resolveGeminiKey()` **never** reads `process.env.GEMINI_API_KEY` (`serverConfigured: false`). Keys resolve strictly in precedence: ephemeral `x-speaq-gemini-key` header → AES-256-GCM encrypted `user_ai_keys` row → `null`. Zero-token validation via `POST /api/ai/key/test`. Deterministic core learning works with no key required.
  - **`gemini-4-live` (unguarded):** Context-injected via `/api/ai/live-token` (active unit, up to 45 seen words, top 3 uncured `ErrorTag`s, register & pace), `AnalyserNode` reactive orb, persistent post-call debrief via `POST /api/ai/live-debrief` → `voice_sessions`, 1-tap Save to FSRS, and `GET /api/ai/voice-sessions`.
  - **One-shot Live TTS fallback (`src/lib/ai/live-tts.ts`, `src/lib/ai/tts.ts`, client playback unified in `src/lib/audio/player.ts`):** Serves pre-warmed static packs (`TTS_STATIC_BASE_URL` / `public/audio/tts/`) and permanent Postgres `tts_audio_cache` first; tries `gemini-3.8-flash-lite-tts` then `gemini-3.8-flash-tts` up to `GEMINI_TTS_DAILY_CAP` (default `10` RPD each per user); automatically falls back to one-shot verbatim `gemini-4-live` PCM16→WAV synthesis and caches permanently in `tts_audio_cache`. Falls back to Web Speech (`src/lib/audio/web-speech.ts`) when keyless or offline. On the client, `src/lib/audio/player.ts` centralizes playback, bounded LRU blob URL caching, single active audio cancellation, and `stopAllAppAudio()`.
  - **`gemini-3.5-flash-lite` & `gemini-decision-2`:** Roleplay turns, `i+1` micro-stories, rule coaching, Call debriefs, and semantic second-opinion grading with Zod validation and SHA-256 `ai_cache`.
