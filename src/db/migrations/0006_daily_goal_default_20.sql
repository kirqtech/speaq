-- Migration for issue #93: lower default daily goal from 40 to 20 cards (~5-7 min)
-- for new users only. Existing user_preferences rows are intentionally left untouched.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

ALTER TABLE user_preferences
  ALTER COLUMN daily_goal_cards SET DEFAULT 20;
