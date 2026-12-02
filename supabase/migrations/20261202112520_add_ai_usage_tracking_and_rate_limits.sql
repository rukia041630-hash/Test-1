/*
# AI usage tracking, per-user rate limits, and anonymous workflow ownership

1. New Tables
- `ai_usage_log`: one row per AI provider call attempt (success or failure), used for usage tracking and cost monitoring.
  - `id` (uuid, primary key)
  - `client_id` (text, not null): anonymous per-browser identifier sent by the frontend; identifies the "user" for quota purposes until real auth exists
  - `provider` (text, not null): "gemini" or "groq"
  - `model` (text, not null): exact model id used
  - `status` (text, not null): "success" or "error"
  - `error_message` (text, nullable): failure detail when status is "error"
  - `prompt_tokens`, `completion_tokens` (int, nullable): reported token usage when the provider returns it
  - `duration_ms` (int, nullable): request duration
  - `created_at` (timestamptz, default now())
- `ai_rate_limits`: per-client daily request limit overrides.
  - `client_id` (text, primary key)
  - `daily_limit` (int, not null, default 20): maximum successful generations per UTC day; when no row exists the server default (20) applies
  - `updated_at` (timestamptz, default now())
2. Modified Tables
- `ai_workflows`: `user_id` becomes nullable (anonymous visitors without a Supabase session can also save generated workflows) and a new
  `client_id text` column links the row to the anonymous browser identity used for rate limiting.
3. Security
- RLS enabled on both new tables. No policies and no grants to anon/authenticated: only `service_role` (the edge function) may read or
  write them, so usage data and limit overrides are server-side only.
- `ai_workflows` policies are unchanged; the existing owner-scoped policies still apply for authenticated users. Service-role inserts on
  behalf of anonymous users bypass RLS by design (trusted server code).
4. Notes
- Additive only; no data is dropped or destroyed. `DROP NOT NULL` on `user_id` widens, never deletes.
- Index on `ai_usage_log (client_id, created_at)` keeps the daily quota count fast.
*/

CREATE TABLE IF NOT EXISTS ai_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  status text NOT NULL,
  error_message text,
  prompt_tokens int,
  completion_tokens int,
  duration_ms int,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ai_usage_log ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON ai_usage_log TO service_role;

CREATE TABLE IF NOT EXISTS ai_rate_limits (
  client_id text PRIMARY KEY,
  daily_limit int NOT NULL DEFAULT 20,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ai_rate_limits ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE, INSERT ON ai_rate_limits TO service_role;

ALTER TABLE ai_workflows ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE ai_workflows ADD COLUMN IF NOT EXISTS client_id text;

CREATE INDEX IF NOT EXISTS idx_ai_usage_log_client_created
ON ai_usage_log (client_id, created_at);
