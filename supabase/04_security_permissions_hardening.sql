-- HealthIT Arena: security permissions hardening
-- Records the permission and profile timestamp changes applied in Supabase.
-- Run in the Supabase SQL Editor as the project database owner.
--
-- This migration is intentionally idempotent for the grants, revokes, and trigger.
-- It does not recreate tables, policies, or existing application functions.

BEGIN;

-- Remove unnecessary powerful table privileges from browser-facing roles.
REVOKE TRUNCATE, REFERENCES, TRIGGER
ON ALL TABLES IN SCHEMA public
FROM anon, authenticated;

-- The service role is backend-only. Never expose its key in browser code.
GRANT ALL PRIVILEGES
ON ALL TABLES IN SCHEMA public
TO service_role;

-- Grant sequence access to the backend role.
GRANT USAGE, SELECT
ON ALL SEQUENCES IN SCHEMA public
TO service_role;

-- Learners may edit only these profile fields.
-- Do not grant table-level UPDATE: points and solved counts are server-managed.
GRANT UPDATE (full_name, username, avatar_url)
ON TABLE public.profiles
TO authenticated;

-- Keep updated_at database-managed.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profiles_updated_at
ON public.profiles;

CREATE TRIGGER set_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

REVOKE UPDATE (updated_at)
ON TABLE public.profiles
FROM authenticated;

-- Trigger-only functions must not be directly callable by API roles.
REVOKE ALL ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.set_updated_at()
FROM PUBLIC, anon, authenticated, service_role;

-- Retain authenticated execution for functions used by RLS and the admin UI.
REVOKE ALL ON FUNCTION public.is_current_user_admin()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.is_current_user_admin()
TO authenticated;

REVOKE ALL ON FUNCTION public.review_submission(uuid, text, text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.review_submission(uuid, text, text)
TO authenticated;

COMMIT;

-- Notes:
-- SECURITY DEFINER functions still perform their own authorization checks.
-- review_submission() must continue checking is_current_user_admin() internally.
-- Re-audit default privileges separately so future tables/sequences receive
-- only the intended grants.
