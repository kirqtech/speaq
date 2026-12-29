# Contributing to speaq

Thanks for helping make `speaq` better! Every track is built to teach languages as people actually speak them — natural, honest, privacy-respecting, and mobile-first.

## Local Development Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/kirqtech/speaq.git
   cd speaq
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure at minimum:
   - `DATABASE_URL` — Postgres connection string (e.g. [Neon](https://neon.tech))
   - `SESSION_SECRET` — `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(optional, recommended)* — `openssl rand -hex 32` for AES-256-GCM encrypted BYOK storage
3. Push the schema, validate curriculum data, and seed Postgres (idempotent upsert; preserves user progress):
   ```bash
   npm run db:push
   npm run curriculum:validate
   npm run curriculum:seed
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```

Core learning flows, reviews, Unit 00 previews, and Web Speech playback all work **without** a Gemini API key.

## Verification Checklist

Run these checks before opening a PR:

```bash
npm run typecheck
npm test
npm run curriculum:validate
```

For UI changes, visually audit rendered screenshots on both mobile (`412×915`) and desktop (`1440×900`) with the zero-dependency Chrome CDP script:

```bash
node scripts/audit-ui.mjs --url http://localhost:3000 --out /tmp/speaq-audit --viewports mobile,desktop
```

Do not silence errors with `any`, `@ts-ignore`, empty `catch` blocks, or weakened tests.

## Branch, PR & Issue Conventions

- Branch from `origin/main` using a clear prefix: `feat/`, `fix/`, `docs/`, `chore/`, or `curriculum/`.
- Keep PRs focused and scoped so unrelated changes do not conflict.
- Link issues in your PR description (`Fixes #123`).
- For Arabic dialect errors, Fusha leaks, or phrasing fixes, use the [dialect slip issue template](.github/ISSUE_TEMPLATE/dialect-slip.yml) or check [docs/native-qa.md](docs/native-qa.md).
- For German, Bulgarian, and Lithuanian starter packs, use [docs/native-review-checklist.md](docs/native-review-checklist.md).

## Security & Pure-BYOK Rule

- **Pure BYOK at runtime:** `resolveGeminiKey()` in `src/lib/ai/byok.ts` must **never** read `process.env.GEMINI_API_KEY`. The web server holds no shared Gemini key pool (`serverConfigured` stays `false`).
- Never commit API keys, secrets, `.env.local`, or plaintext user credentials.
- Never log decrypted BYOK keys, session tokens, or ciphertext.
- `GEMINI_API_KEY` is strictly CLI-only for `scripts/prewarm-tts.ts --run`.

## Multi-Language Pack Isolation

- Every language track lives behind the `LanguagePack` contract in `src/lib/languages/` (`algerian`, `shami`, `german`, `bulgarian`, `lithuanian`).
- Keep Arabic-specific phonology, harakat, Arabizi, morphology, and dialect-contrast guards scoped inside `arabicPack` — do not leak RTL/Arabic assumptions into Latin or Cyrillic tracks.
- Lazy-load pack curriculum via `loadCurriculum` so unused tracks stay out of initial bundles.
- Use additive DB migrations only; never break or overwrite existing user progress.

## Design System Compliance

- Follow the warm dialect-tinted obsidian tokens and rules in [docs/design-system.md](docs/design-system.md) (paired with `AGENTS.md` for Next.js 16 conventions).
- Respect the typography roles: `Space Grotesk` (UI), `Fraunces` (editorial display serif), `Sofia Sans` (Bulgarian/Cyrillic with `locl` feature + Latin-ext), and `IBM Plex Sans Arabic` / `Amiri` / `Readex Pro` (Arabic). Do not reintroduce `IBM Plex Mono` or `#000000` flat OLED surfaces.
- Use `<bdi>` isolation for mixed RTL/LTR inline text, maintain `>= 4.5:1` WCAG AA contrast, keep mobile inputs `>= 16px`, and keep zero horizontal overflow from `360px` to `1440px`.
