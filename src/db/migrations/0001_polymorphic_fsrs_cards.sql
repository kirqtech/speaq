-- Additive, zero-downtime migration for polymorphic FSRS cards & review logs.
-- Safe to run on live databases: preserves all existing rows, lexeme FKs, and indexes.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

ALTER TABLE user_fsrs_cards
  ADD COLUMN IF NOT EXISTS card_kind text NOT NULL DEFAULT 'lexeme',
  ADD COLUMN IF NOT EXISTS card_key text;

ALTER TABLE user_fsrs_cards
  ALTER COLUMN lexeme_id DROP NOT NULL;

UPDATE user_fsrs_cards
SET card_key = lexeme_id
WHERE card_key IS NULL AND lexeme_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS fsrs_user_dialect_card_key_skill_uidx
  ON user_fsrs_cards (user_id, dialect_id, card_key, skill);

CREATE INDEX IF NOT EXISTS fsrs_user_dialect_kind_due_idx
  ON user_fsrs_cards (user_id, dialect_id, card_kind, due_at);

ALTER TABLE review_logs
  ADD COLUMN IF NOT EXISTS card_kind text NOT NULL DEFAULT 'lexeme',
  ADD COLUMN IF NOT EXISTS card_key text;

ALTER TABLE review_logs
  ALTER COLUMN lexeme_id DROP NOT NULL;

UPDATE review_logs
SET card_key = lexeme_id
WHERE card_key IS NULL AND lexeme_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS revlogs_user_dialect_card_key_idx
  ON review_logs (user_id, dialect_id, card_key, created_at);
