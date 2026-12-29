## Summary

<!-- Briefly describe what changed and why. -->

## Linked Issue

<!-- e.g. Closes #123 or Refs #123 -->

## Checklist

- [ ] `npm run typecheck` passes
- [ ] `npm test` passes
- [ ] `npm run curriculum:validate` passes (if curriculum, morphology, scenario, passage, or language-pack data changed)
- [ ] Design-system rules respected:
  - No monospace fonts (`font-mono`, `monospace`, `IBM Plex Mono`, `JetBrains Mono`) in `src/`
  - No undefined `var(--...)` tokens in `src/components/`
  - No idle pulsing or neon glows
  - Ran `node scripts/audit-ui.mjs` visual check (for UI PRs)
- [ ] BYOK & privacy check: no shared server `GEMINI_API_KEY`, no secrets or user keys logged/committed
- [ ] Language-pack isolation: changes do not leak track-specific logic or break other packs (`algerian`, `shami`, `german`, `bulgarian`, `lithuanian`)

## Testing Notes

<!-- Commands run, screenshots for UI changes, or any known follow-up items. -->
