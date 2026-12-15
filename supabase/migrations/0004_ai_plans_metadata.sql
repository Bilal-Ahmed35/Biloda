-- =============================================================================
-- BILODA Migration 0004: Additive AI Planner Metadata Columns
-- Preserves all existing data and RLS policies.
-- =============================================================================

ALTER TABLE public.ai_plans
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'Moderate',
  ADD COLUMN IF NOT EXISTS estimated_duration TEXT,
  ADD COLUMN IF NOT EXISTS budget_notes TEXT;

ALTER TABLE public.plan_tasks
  ADD COLUMN IF NOT EXISTS estimated_duration TEXT;
