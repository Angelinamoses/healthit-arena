-- HealthIT Arena: secure administrator review workflow
-- Run once in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

CREATE POLICY "Admins can view all submissions"
ON public.submissions
FOR SELECT
TO authenticated
USING (public.is_current_user_admin());

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS reviewer_feedback TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id);

CREATE UNIQUE INDEX IF NOT EXISTS one_accepted_submission_per_challenge
ON public.submissions (user_id, challenge_id)
WHERE status = 'accepted';

REVOKE UPDATE, DELETE ON public.submissions FROM authenticated;

CREATE OR REPLACE FUNCTION public.review_submission(
  p_submission_id UUID,
  p_decision TEXT,
  p_feedback TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_submission public.submissions%ROWTYPE;
  v_points INTEGER := 0;
BEGIN
  IF (SELECT auth.uid()) IS NULL
     OR NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_decision NOT IN ('accepted', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be accepted or rejected';
  END IF;

  SELECT *
  INTO v_submission
  FROM public.submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found';
  END IF;

  IF v_submission.status <> 'pending' THEN
    RAISE EXCEPTION 'This submission has already been reviewed';
  END IF;

  IF p_decision = 'accepted' THEN
    IF EXISTS (
      SELECT 1
      FROM public.submissions
      WHERE user_id = v_submission.user_id
        AND challenge_id = v_submission.challenge_id
        AND status = 'accepted'
    ) THEN
      RAISE EXCEPTION 'This learner has already earned points for this challenge';
    END IF;

    SELECT points INTO v_points
    FROM public.challenges
    WHERE id = v_submission.challenge_id;

    IF v_points IS NULL THEN
      RAISE EXCEPTION 'Challenge points could not be found';
    END IF;
  END IF;

  UPDATE public.submissions
  SET status = p_decision,
      points_awarded = v_points,
      reviewer_feedback = NULLIF(BTRIM(p_feedback), ''),
      reviewed_at = NOW(),
      reviewed_by = (SELECT auth.uid())
  WHERE id = p_submission_id;

  IF p_decision = 'accepted' THEN
    UPDATE public.profiles
    SET total_points = total_points + v_points,
        challenges_solved = challenges_solved + 1,
        updated_at = NOW()
    WHERE id = v_submission.user_id;
  END IF;

  RETURN jsonb_build_object(
    'submission_id', p_submission_id,
    'status', p_decision,
    'points_awarded', v_points
  );
END;
$$;

REVOKE ALL ON FUNCTION public.review_submission(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_submission(UUID, TEXT, TEXT) TO authenticated;

-- After running this script, grant admin access to your account:
-- Replace the email below with the email used to sign in to HealthIT Arena.
-- INSERT INTO public.admin_users (user_id)
-- SELECT id FROM auth.users WHERE email = 'YOUR_LOGIN_EMAIL'
-- ON CONFLICT (user_id) DO NOTHING;
