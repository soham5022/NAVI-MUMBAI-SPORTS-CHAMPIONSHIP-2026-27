-- ============================================================================
-- SPORTXTREME EVENTS — Migration 013: Temporary Password & Head Umpire Provisioning Guard
-- Additive only: preserves migrations 001–012 and all existing data.
-- ============================================================================

-- 1. Track mandatory password change after temporary password provisioning
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;

-- 2. Database-level authorization check for Head Umpires provisioning regular Umpires
-- Head Umpires (chief_referee) may ONLY provision/assign regular 'umpire' accounts
-- within their own active authorized sports.
CREATE OR REPLACE FUNCTION public.can_head_umpire_provision_umpire(p_sport_ids TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN auth.uid() IS NULL THEN false
        WHEN public.is_championship_admin() THEN true
        WHEN public.is_chief_referee() THEN
            COALESCE(array_length(p_sport_ids, 1), 0) > 0
            AND NOT EXISTS (
                SELECT 1
                FROM unnest(p_sport_ids) AS req_sport(id)
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM public.umpire_sport_assignments usa
                    WHERE usa.official_user_id = auth.uid()
                      AND usa.sport_id = req_sport.id
                      AND usa.is_active = true
                )
            )
        ELSE false
    END;
$$;

-- 3. Clear must_change_password safely once the authenticated user updates their password via Auth
CREATE OR REPLACE FUNCTION public.rpc_clear_must_change_password()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Login required';
    END IF;

    UPDATE public.profiles
    SET must_change_password = false,
        updated_at = timezone('utc'::text, now())
    WHERE id = v_user_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'password_updated_first_login',
        'profiles',
        v_user_id::text,
        jsonb_build_object('must_change_password', false)
    );

    RETURN jsonb_build_object('success', true, 'user_id', v_user_id, 'must_change_password', false);
END;
$$;

REVOKE ALL ON FUNCTION public.can_head_umpire_provision_umpire(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_head_umpire_provision_umpire(TEXT[]) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_clear_must_change_password() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_clear_must_change_password() TO authenticated;
