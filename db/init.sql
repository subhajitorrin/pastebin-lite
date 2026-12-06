CREATE TABLE IF NOT EXISTS pastes (
  id VARCHAR(21) PRIMARY KEY,
  content TEXT NOT NULL CHECK (char_length(content) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NULL,
  max_views INTEGER NULL CHECK (max_views IS NULL OR max_views > 0),
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0)
);
