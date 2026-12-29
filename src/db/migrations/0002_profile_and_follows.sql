-- Additive, zero-downtime migration for privacy-first learner profiles & social following (#60).
-- Safe to run on live databases: preserves all existing users, auth sessions, and learning data.
-- Note: this repo normally syncs schema via `drizzle-kit push`; keep this SQL
-- outside `drizzle/` so it does not interfere with `drizzle-kit generate` journals.

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  handle text UNIQUE,
  bio text,
  is_public boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_profiles_handle_format_chk
    CHECK (handle IS NULL OR handle ~ '^[a-z0-9_]{3,24}$'),
  CONSTRAINT user_profiles_bio_length_chk
    CHECK (bio IS NULL OR char_length(bio) <= 160)
);

CREATE INDEX IF NOT EXISTS user_profiles_public_handle_idx
  ON user_profiles (is_public, handle);

CREATE TABLE IF NOT EXISTS user_follows (
  follower_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT user_follows_no_self_follow_chk
    CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS user_follows_following_idx
  ON user_follows (following_id);

CREATE INDEX IF NOT EXISTS user_follows_follower_idx
  ON user_follows (follower_id);
