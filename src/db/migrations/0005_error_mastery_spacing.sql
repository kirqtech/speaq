-- Additive migration for issue #92: require spaced multi-day + productive
-- recall before marking a grammar error tag as cured.
-- Safe to run on live databases: defaults preserve existing rows without data loss.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

ALTER TABLE user_error_mastery
  ADD COLUMN IF NOT EXISTS distinct_days_correct integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_correct_date text,
  ADD COLUMN IF NOT EXISTS productive_correct_count integer NOT NULL DEFAULT 0;
