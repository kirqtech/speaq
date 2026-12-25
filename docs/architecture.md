# Architecture

## Overview

Speaq is a Next.js 16 App Router (TypeScript) PWA backed by **Neon Serverless Postgres** (`drizzle-orm/neon-http`) with **FSRS v6** (`ts-fsrs`) scheduling and an English-only, calm OLED interface.

- **Auth (`src/lib/auth.ts`):** Username + password only (Node `crypto.scrypt` + per-user salt, verified via `timingSafeEqual`). Sessions store only the SHA-256 hash of the cookie token (60-day TTL).
- **Strict Dialect Isolation & Serene OLED Palette (`src/app/globals.css`, `src/app/layout.tsx`):**
  - Shami uses a calm emerald palette (`#10b981` / `#34d399`); Algerian Darja uses a harmonized sky-only palette (`#38bdf8` / `#56b6f5` / `#7dd3fc`) with **zero blue/green clash** — `--correct`, `--correct-soft`, and `--correct-line` switch cleanly with `data-dialect`.
  - Synchronous `<head>` script reads `speaq_dialect` from `localStorage` / cookie before first paint to eliminate emerald SSR flash on Darja reloads.
  - Reduced glow budget, flat inner surfaces (no nested `backdrop-filter` blur stacking), responsive `clamp()` Arabic sizing (`ARABIC_SIZE_MAP`), and comfortable Arabic `line-height` (`1.65–1.75`) for dense harakat.
- **Pedagogy & Exercise Engine (`src/lib/engine/*`, `src/lib/fsrs/scheduler.ts`):**
  - Zero-untaught-item invariant, micro-wave Stage 1 (≤5 new items per sitting, never slicing off items), honest first-try mastery gates, neutral `teach_card` introduction snapshots (`reps: 0`), 3-level progressive hint ladder (`nudge` → `shape` → `reveal`), fixed exact-word `cloze` with `vowels` peek + audio, unit- & tense-gated verb drills, and unhyphenated morphology chip display.
  - See [docs/pedagogy.md](pedagogy.md) for the full scientific design.
- **Transliteration & Diagnostics (`src/lib/arabic/*`):**
  - Extended `NateqTranslit` port with sun-letter assimilation (`ish-shams`, `in-noor`), word-by-word multi-word Arabizi generation (no DFS cap blowout), progressive hints, targeted Arabizi digit legends, and gentle `softNote` tips on dropped shadda / lowercase emphatics.
  - `GRAMMAR_TAG_TO_ERROR_TAGS` connects curriculum `grammarTag` fields directly to diagnostic `ErrorTag`s for live adaptive priority and cross-exercise error curing.
- **Players:**
  - `SessionPlayer.tsx`: flattened calm `teach_card`, first-try accuracy scoring, 3-level hints, inline rule intros, and harmonized feedback panels.
  - `ScenarioPlayer.tsx`: interactive `nextTurnId` branching, consistent `Plain`/`Voweled` history, `SpeakButton` per turn, English toggle, and retry option on wrong picks.
  - `NateqTypingTrainer.tsx`: 1:1 Nateq speed typing trainer with first-try clean word accuracy tracking, `Shift+Tab` restart guard (plain `Tab` shows hint), and responsive `--arabic-sample-size`.
- **AI Stack & Live Voice (`src/lib/ai/*`, `src/components/LiveVoicePanel.tsx`, `src/components/ChatView.tsx`):**
  - Gemini Live (`gemini-4-live`) has **no quota guard**, uses single-use `v1alpha` ephemeral tokens (`30m` TTL), `AudioWorklet` PCM capture with native-rate downsampling to 16 kHz, barge-in interruption handling, and live `inputAudioTranscription`/`outputAudioTranscription`.
  - Flash-Lite, Decision-2, TTS-Lite, and TTS-Flash enforce **strict isolated per-family daily quotas** with atomic Postgres advisory-lock reservations. See [docs/ai-quota.md](ai-quota.md).
- **Database Schema (`src/db/schema.ts`):**
  - All curriculum, progress, FSRS, error mastery, AI cache, usage logs, and permanent `tts_audio_cache` tables live in Neon Postgres. `lexemes.literal_gloss` stores morpheme-by-morpheme breakdowns.
  - `scripts/seed.ts` performs safe upserts (`onConflictDoUpdate`) plus two-phase `unit_number` shifting (`+100` then final `0..15`) so re-seeding updates curriculum content without touching user progress.
