-- HealthIT Arena: evaluation and learning foundation
-- Run once in the Supabase SQL Editor.
-- This migration adds infrastructure alongside the existing submissions/admin workflow.
-- It does not replace or modify the existing review_submission() function.

BEGIN;

-- 1. Evaluation configuration
-- One challenge can contain multiple ordered evaluation stages.
CREATE TABLE IF NOT EXISTS public.challenge_evaluation_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id INTEGER NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (challenge_id, version)
);

CREATE UNIQUE INDEX IF NOT EXISTS one_active_evaluation_config_per_challenge
ON public.challenge_evaluation_configs (challenge_id)
WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.challenge_evaluation_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id UUID NOT NULL REFERENCES public.challenge_evaluation_configs(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL CHECK (stage_key ~ '^[a-z0-9_]{2,60}$'),
  display_name TEXT NOT NULL CHECK (char_length(BTRIM(display_name)) BETWEEN 1 AND 120),
  evaluator_type TEXT NOT NULL CHECK (
    evaluator_type IN ('mcq', 'json_schema', 'sql_tests', 'python_tests', 'fhir_validator', 'llm_rubric')
  ),
  stage_order INTEGER NOT NULL CHECK (stage_order > 0),
  weight NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (weight >= 0 AND weight <= 100),
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuration) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (config_id, stage_key),
  UNIQUE (config_id, stage_order)
);

CREATE INDEX IF NOT EXISTS challenge_evaluation_stages_config_idx
ON public.challenge_evaluation_stages (config_id, stage_order);

-- 2. Evaluation queue
-- Only trusted backend workers should claim or update these records.
CREATE TABLE IF NOT EXISTS public.evaluation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'running', 'completed', 'failed', 'cancelled')
  ),
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  claimed_at TIMESTAMPTZ,
  worker_id TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
  error_code TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (submission_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS evaluation_jobs_queue_idx
ON public.evaluation_jobs (status, available_at, created_at);

CREATE INDEX IF NOT EXISTS evaluation_jobs_submission_idx
ON public.evaluation_jobs (submission_id, created_at DESC);

-- 3. Evaluation result
-- One row per completed evaluation job; stage-level evidence is stored in stage_results.
CREATE TABLE IF NOT EXISTS public.challenge_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL UNIQUE REFERENCES public.evaluation_jobs(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  config_id UUID REFERENCES public.challenge_evaluation_configs(id) ON DELETE SET NULL,
  evaluator_version TEXT NOT NULL,
  rubric_version TEXT,
  status TEXT NOT NULL CHECK (status IN ('accepted', 'rejected', 'needs_retry', 'error')),
  score NUMERIC(7,2) CHECK (score IS NULL OR score >= 0),
  max_score NUMERIC(7,2) CHECK (max_score IS NULL OR max_score > 0),
  points_awarded INTEGER NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  feedback TEXT,
  stage_results JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(stage_results) = 'array'),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (score IS NULL OR max_score IS NULL OR score <= max_score)
);

CREATE INDEX IF NOT EXISTS challenge_evaluations_submission_idx
ON public.challenge_evaluations (submission_id, created_at DESC);

-- 4. Meaningful learning activity
-- idempotency_key prevents duplicate activity events when jobs are retried.
CREATE TABLE IF NOT EXISTS public.learning_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN (
      'lesson_completed',
      'quiz_completed',
      'challenge_attempted',
      'challenge_solved',
      'practice_completed'
    )
  ),
  challenge_id INTEGER REFERENCES public.challenges(id) ON DELETE SET NULL,
  submission_id UUID REFERENCES public.submissions(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  activity_date DATE NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS learning_activities_user_date_idx
ON public.learning_activities (user_id, activity_date DESC);

-- 5. Cached streak summary. The activity table remains the source of truth.
CREATE TABLE IF NOT EXISTS public.learning_streaks (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= current_streak),
  last_activity_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on learner-readable tables.
ALTER TABLE public.challenge_evaluation_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_evaluation_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_streaks ENABLE ROW LEVEL SECURITY;

-- Configurations and job queue are backend-only. No client policies are created.
REVOKE ALL ON public.challenge_evaluation_configs FROM anon, authenticated;
REVOKE ALL ON public.challenge_evaluation_stages FROM anon, authenticated;
REVOKE ALL ON public.evaluation_jobs FROM anon, authenticated;

-- Learners can read only evaluation results associated with their own submissions.
DROP POLICY IF EXISTS "Users can view their own challenge evaluations" ON public.challenge_evaluations;
CREATE POLICY "Users can view their own challenge evaluations"
ON public.challenge_evaluations
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.submissions s
    WHERE s.id = challenge_evaluations.submission_id
      AND s.user_id = (SELECT auth.uid())
  )
);

-- Learners can read their own activity and streak summaries.
DROP POLICY IF EXISTS "Users can view their own learning activities" ON public.learning_activities;
CREATE POLICY "Users can view their own learning activities"
ON public.learning_activities
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view their own learning streak" ON public.learning_streaks;
CREATE POLICY "Users can view their own learning streak"
ON public.learning_streaks
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.challenge_evaluations FROM anon, authenticated;
GRANT SELECT ON public.challenge_evaluations TO authenticated;

REVOKE ALL ON public.learning_activities FROM anon, authenticated;
GRANT SELECT ON public.learning_activities TO authenticated;

REVOKE ALL ON public.learning_streaks FROM anon, authenticated;
GRANT SELECT ON public.learning_streaks TO authenticated;

COMMIT;

-- Security notes:
-- * Do not expose the Supabase service-role key in the browser.
-- * A trusted backend worker using the service role will create jobs, evaluations,
--   learning activity events, and update streak summaries.
-- * Do not connect this queue to the existing submission form until the worker
--   and evaluator have been implemented and tested.
