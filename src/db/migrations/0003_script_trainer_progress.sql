-- Additive, zero-downtime migration for Script Trainer progress sync.
-- Safe to run on live databases: preserves all existing users, auth sessions, and learning data.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

CREATE TABLE IF NOT EXISTS user_script_trainer_progress (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  script_key text NOT NULL,
  seen_entry_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  mastered_entry_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  missed_entry_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  decoded_word_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  drill_attempts integer NOT NULL DEFAULT 0,
  drill_correct integer NOT NULL DEFAULT 0,
  last_stage text NOT NULL DEFAULT 'learn',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, script_key),
  CONSTRAINT user_script_trainer_progress_script_key_chk
    CHECK (script_key ~ '^[a-z0-9_-]{1,32}$'),
  CONSTRAINT user_script_trainer_progress_stage_chk
    CHECK (last_stage IN ('learn', 'forms', 'drill', 'decode')),
  CONSTRAINT user_script_trainer_progress_drill_counts_chk
    CHECK (drill_attempts >= 0 AND drill_correct >= 0 AND drill_correct <= drill_attempts)
);

CREATE INDEX IF NOT EXISTS user_script_trainer_progress_user_idx
  ON user_script_trainer_progress (user_id);
