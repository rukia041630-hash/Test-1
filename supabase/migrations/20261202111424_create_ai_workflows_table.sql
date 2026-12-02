/*
# Create ai_workflows table

1. New Tables
- `ai_workflows`: stores AI-generated workflow definitions so the builder can re-display and edit them later.
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the authenticated user, references auth.users with cascade delete)
  - `task_name` (text, not null): short human-readable name of the automation
  - `description` (text, not null): one-paragraph summary of what the workflow does
  - `integrations` (jsonb, not null, default '[]'): array of required integrations, e.g. [{ "name": "Slack", "action": "post message" }]
  - `steps` (jsonb, not null, default '[]'): ordered array of execution steps, e.g. [{ "title": "Trigger", "detail": "..." }]
  - `permissions` (jsonb, not null, default '[]'): array of required permission strings, e.g. ["read:calendar"]
  - `source_prompt` (text, not null): the original natural-language instruction the user typed
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())
2. Modified Tables
- None. This migration only creates a new table.
3. Security
- Enable Row Level Security on `ai_workflows`.
- Grant SELECT, INSERT, UPDATE, DELETE to `authenticated` only (this milestone targets signed-in usage).
- Owner-scoped CRUD policies: users can only see and modify their own workflow rows, via `auth.uid() = user_id`.
  Four separate policies (SELECT / INSERT / UPDATE / DELETE) follow the least-privilege pattern.
4. Notes
- `user_id` has `DEFAULT auth.uid()` so client inserts that omit it are still owner-correct and pass the WITH CHECK.
- JSON columns are jsonb (not text) so steps/integrations/permissions are queryable and validated by Postgres.
- No data is destroyed or altered; the table is additive only.
*/

CREATE TABLE IF NOT EXISTS ai_workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  task_name text NOT NULL,
  description text NOT NULL,
  integrations jsonb NOT NULL DEFAULT '[]'::jsonb,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_prompt text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ai_workflows ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON ai_workflows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ai_workflows TO service_role;

DROP POLICY IF EXISTS "Users can view own workflows" ON ai_workflows;
CREATE POLICY "Users can view own workflows"
ON ai_workflows FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own workflows" ON ai_workflows;
CREATE POLICY "Users can create own workflows"
ON ai_workflows FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own workflows" ON ai_workflows;
CREATE POLICY "Users can update own workflows"
ON ai_workflows FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own workflows" ON ai_workflows;
CREATE POLICY "Users can delete own workflows"
ON ai_workflows FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
