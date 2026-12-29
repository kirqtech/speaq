-- Additive, zero-downtime indexes for account deletion, passage progress,
-- error event lookups, and expired AI cache cleanup.
-- Safe to run on live databases: does not alter or drop any columns/data.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

CREATE INDEX IF NOT EXISTS ai_usage_user_idx
  ON ai_usage_log (user_id);

CREATE INDEX IF NOT EXISTS passage_prog_user_dialect_idx
  ON user_passage_progress (user_id, dialect_id);

CREATE INDEX IF NOT EXISTS error_events_user_dialect_created_idx
  ON error_events (user_id, dialect_id, created_at);

CREATE INDEX IF NOT EXISTS ai_cache_expires_at_idx
  ON ai_cache (expires_at);
