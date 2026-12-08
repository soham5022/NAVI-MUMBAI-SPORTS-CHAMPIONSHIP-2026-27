-- ============================================================================
-- SPORTXTREME EVENTS — Migration 012: Complete Officials Management System
-- Additive only: preserves migrations 001–011 and all existing live data.
-- Implements:
--   1. profiles.phone_number optional field
--   2. head_umpire_team_assignments (sport-scoped Head Umpire -> Umpire mapping)
--   3. Strict sport-scoped Head Umpire fixture authorization (can_manage_sport_fixtures)
--   4. Lock umpire_sport_assignments & umpire_category_assignments writes to Admins only
--   5. Enhanced rpc_provision_official, rpc_change_official_role, rpc_assign_umpire_to_head_umpire
--   6. Realtime publication for head_umpire_team_assignments
-- ============================================================================

-- 1. Extend profiles with optional phone_number cleanly
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS phone_number TEXT;

-- 2. Head Umpire-to-Umpire Supervision Table (Per Sport, No Duplicate Relationships)
CREATE TABLE IF NOT EXISTS public.head_umpire_team_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    head_umpire_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    umpire_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES public.sports(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT chk_head_umpire_not_self CHECK (head_umpire_user_id <> umpire_user_id),
    CONSTRAINT uq_head_umpire_umpire_sport UNIQUE (umpire_user_id, sport_id)
);

CREATE INDEX IF NOT EXISTS idx_head_umpire_team_head
    ON public.head_umpire_team_assignments(head_umpire_user_id, sport_id)
    WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_head_umpire_team_umpire
    ON public.head_umpire_team_assignments(umpire_user_id, sport_id)
    WHERE is_active = true;

ALTER TABLE public.head_umpire_team_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Officials and admins view head umpire team assignments" ON public.head_umpire_team_assignments;
CREATE POLICY "Officials and admins view head umpire team assignments"
ON public.head_umpire_team_assignments FOR SELECT
TO authenticated
USING (
    public.is_championship_admin()
    OR head_umpire_user_id = auth.uid()
    OR umpire_user_id = auth.uid()
);

DROP POLICY IF EXISTS "Admins manage head umpire team assignments" ON public.head_umpire_team_assignments;
CREATE POLICY "Admins manage head umpire team assignments"
ON public.head_umpire_team_assignments FOR ALL
TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

-- 3. Sport-Scoped Head Umpire Authorization Helper
CREATE OR REPLACE FUNCTION public.can_manage_sport_fixtures(p_sport_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.is_championship_admin()
    OR EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.umpire_sport_assignments usa
          ON usa.official_user_id = p.id
         AND usa.sport_id = p_sport_id
         AND usa.is_active = true
        WHERE p.id = auth.uid()
          AND p.is_active = true
          AND p.role::text = 'chief_referee'
    );
$$;

-- 4. Lock Sport/Category Eligibility Tables to Championship Admins Only
-- (Head Umpires may view them but must NEVER alter user roles or sport eligibility)
DROP POLICY IF EXISTS "Admins and chief referee manage umpire sport assignments" ON public.umpire_sport_assignments;
CREATE POLICY "Admins manage umpire sport assignments"
ON public.umpire_sport_assignments FOR ALL
TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Admins and chief referee manage umpire category assignments" ON public.umpire_category_assignments;
CREATE POLICY "Admins manage umpire category assignments"
ON public.umpire_category_assignments FOR ALL
TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

-- 5. Scope Direct Match & Assignment Policies for Chief Referees to Authorized Sports
DROP POLICY IF EXISTS "Fixture managers control matches" ON public.matches;
CREATE POLICY "Fixture managers control matches"
ON public.matches FOR ALL
TO authenticated
USING (public.can_manage_sport_fixtures(sport_id))
WITH CHECK (public.can_manage_sport_fixtures(sport_id));

DROP POLICY IF EXISTS "Fixture managers control match_participants" ON public.match_participants;
CREATE POLICY "Fixture managers control match_participants"
ON public.match_participants FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
          AND public.can_manage_sport_fixtures(m.sport_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
          AND public.can_manage_sport_fixtures(m.sport_id)
    )
);

DROP POLICY IF EXISTS "Fixture managers control match_assignments" ON public.match_assignments;
CREATE POLICY "Fixture managers control match_assignments"
ON public.match_assignments FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
          AND public.can_manage_sport_fixtures(m.sport_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.matches m
        WHERE m.id = match_id
          AND public.can_manage_sport_fixtures(m.sport_id)
    )
);

-- 6. Enhanced rpc_provision_official (supports optional phone_number & is_active, prevents duplicate emails)
DROP FUNCTION IF EXISTS public.rpc_provision_official(UUID, TEXT, TEXT, official_role_type, TEXT, TEXT[], UUID[]);

CREATE OR REPLACE FUNCTION public.rpc_provision_official(
    p_profile_id UUID,
    p_display_name TEXT,
    p_email TEXT,
    p_role official_role_type,
    p_federation TEXT DEFAULT 'SPORTXTREME Certified Official',
    p_sport_ids TEXT[] DEFAULT '{}',
    p_category_ids UUID[] DEFAULT '{}',
    p_phone_number TEXT DEFAULT NULL,
    p_is_active BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_existing profiles%ROWTYPE;
    v_has_existing BOOLEAN := false;
    v_clean_email TEXT := lower(trim(COALESCE(p_email, '')));
    v_clean_name TEXT := trim(COALESCE(p_display_name, ''));
    v_clean_phone TEXT := NULLIF(trim(COALESCE(p_phone_number, '')), '');
    v_active BOOLEAN := COALESCE(p_is_active, true);
    v_sport TEXT;
    v_cat UUID;
    v_sports_arr TEXT[] := COALESCE(p_sport_ids, '{}');
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin privileges required to provision official accounts';
    END IF;

    IF p_profile_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: A valid Supabase Auth User UUID is required';
    END IF;
    IF v_clean_name = '' OR v_clean_email = '' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Full Name and Email Address are required';
    END IF;

    -- Prevent duplicate profile for the same email under a different Auth UUID
    IF EXISTS (
        SELECT 1 FROM public.profiles
        WHERE lower(trim(email)) = v_clean_email
          AND id <> p_profile_id
    ) THEN
        RAISE EXCEPTION 'DUPLICATE_ACCOUNT: Email % is already registered to another official profile', v_clean_email;
    END IF;

    SELECT * INTO v_existing FROM public.profiles WHERE id = p_profile_id FOR UPDATE;
    v_has_existing := FOUND;

    -- SPORTXTREME Admin cannot promote to super_admin or alter an existing super_admin
    IF NOT public.is_super_admin() THEN
        IF p_role::text = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Only Developer/Owner can assign Developer/Owner (super_admin) role';
        END IF;
        IF v_has_existing AND v_existing.role::text = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: SPORTXTREME Admin cannot modify Developer/Owner account';
        END IF;
    END IF;

    INSERT INTO public.profiles (
        id, display_name, email, phone_number, role, certified_federation, is_active
    ) VALUES (
        p_profile_id,
        v_clean_name,
        v_clean_email,
        v_clean_phone,
        p_role,
        COALESCE(NULLIF(trim(p_federation), ''), 'SPORTXTREME Certified Official'),
        v_active
    )
    ON CONFLICT (id) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        email = EXCLUDED.email,
        phone_number = EXCLUDED.phone_number,
        role = EXCLUDED.role,
        certified_federation = EXCLUDED.certified_federation,
        is_active = EXCLUDED.is_active,
        updated_at = timezone('utc'::text, now());

    -- Soft-update sport permissions cleanly without wiping historical timestamps unnecessarily
    UPDATE public.umpire_sport_assignments
    SET is_active = false, updated_at = timezone('utc'::text, now())
    WHERE official_user_id = p_profile_id
      AND NOT (sport_id = ANY(v_sports_arr));

    FOREACH v_sport IN ARRAY v_sports_arr LOOP
        INSERT INTO public.umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
        VALUES (p_profile_id, v_sport, auth.uid(), true)
        ON CONFLICT (official_user_id, sport_id) DO UPDATE
        SET is_active = true,
            assigned_by = auth.uid(),
            updated_at = timezone('utc'::text, now());
    END LOOP;

    UPDATE public.umpire_category_assignments
    SET is_active = false
    WHERE official_user_id = p_profile_id
      AND NOT (event_id = ANY(COALESCE(p_category_ids, '{}')));

    FOREACH v_cat IN ARRAY COALESCE(p_category_ids, '{}') LOOP
        INSERT INTO public.umpire_category_assignments (official_user_id, sport_id, event_id, assigned_by, is_active)
        SELECT p_profile_id, sport_id, id, auth.uid(), true
        FROM public.sport_events WHERE id = v_cat
        ON CONFLICT (official_user_id, event_id) DO UPDATE
        SET is_active = true,
            assigned_by = auth.uid();
    END LOOP;

    -- Keep Head Umpire supervision links aligned with active status, role & sports
    IF NOT v_active OR p_role::text <> 'chief_referee' THEN
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE head_umpire_user_id = p_profile_id AND is_active = true;
    ELSE
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE head_umpire_user_id = p_profile_id
          AND is_active = true
          AND NOT (sport_id = ANY(v_sports_arr));
    END IF;

    IF NOT v_active OR p_role::text NOT IN ('umpire', 'referee', 'timekeeper', 'scorer') THEN
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE umpire_user_id = p_profile_id AND is_active = true;
    ELSE
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE umpire_user_id = p_profile_id
          AND is_active = true
          AND NOT (sport_id = ANY(v_sports_arr));
    END IF;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        CASE
            WHEN v_has_existing AND v_existing.role::text IS DISTINCT FROM p_role::text THEN 'change_official_role'
            WHEN v_has_existing THEN 'update_official'
            ELSE 'provision_official'
        END,
        'profiles',
        p_profile_id::text,
        jsonb_build_object(
            'email', v_clean_email,
            'old_role', CASE WHEN v_has_existing THEN v_existing.role::text ELSE NULL END,
            'new_role', p_role::text,
            'is_active', v_active,
            'sports', v_sports_arr
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'official_id', p_profile_id,
        'role', p_role::text,
        'is_active', v_active
    );
END;
$$;

-- 7. Audited Role Change RPC (super_admin + admin only, super_admin protected)
CREATE OR REPLACE FUNCTION public.rpc_change_official_role(
    p_official_id UUID,
    p_new_role official_role_type
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_target public.profiles%ROWTYPE;
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin privileges required to change official roles';
    END IF;

    SELECT * INTO v_target FROM public.profiles WHERE id = p_official_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Official profile does not exist';
    END IF;

    IF NOT public.is_super_admin() THEN
        IF p_new_role::text = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: SPORTXTREME Admin cannot promote an account to super_admin';
        END IF;
        IF v_target.role::text = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: SPORTXTREME Admin cannot change Developer/Owner role';
        END IF;
    END IF;

    UPDATE public.profiles
    SET role = p_new_role,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_official_id;

    IF p_new_role::text <> 'chief_referee' THEN
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE head_umpire_user_id = p_official_id AND is_active = true;
    END IF;
    IF p_new_role::text NOT IN ('umpire', 'referee', 'timekeeper', 'scorer') THEN
        UPDATE public.head_umpire_team_assignments
        SET is_active = false, updated_at = timezone('utc'::text, now())
        WHERE umpire_user_id = p_official_id AND is_active = true;
    END IF;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'change_official_role',
        'profiles',
        p_official_id::text,
        jsonb_build_object(
            'old_role', v_target.role::text,
            'new_role', p_new_role::text,
            'email', v_target.email
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'official_id', p_official_id,
        'old_role', v_target.role::text,
        'new_role', p_new_role::text
    );
END;
$$;

-- 8. Assign or Unlink Subordinate Umpire to Head Umpire Per Sport
CREATE OR REPLACE FUNCTION public.rpc_assign_umpire_to_head_umpire(
    p_head_umpire_id UUID,
    p_umpire_id UUID,
    p_sport_id TEXT,
    p_is_active BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_head public.profiles%ROWTYPE;
    v_umpire public.profiles%ROWTYPE;
    v_active BOOLEAN := COALESCE(p_is_active, true);
    v_link_id UUID;
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin privileges required to manage officiating teams';
    END IF;

    IF p_umpire_id IS NULL OR NULLIF(trim(COALESCE(p_sport_id, '')), '') IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Umpire UUID and sport are required';
    END IF;

    IF NOT v_active THEN
        UPDATE public.head_umpire_team_assignments
        SET is_active = false,
            updated_at = timezone('utc'::text, now())
        WHERE umpire_user_id = p_umpire_id
          AND sport_id = p_sport_id
          AND (p_head_umpire_id IS NULL OR head_umpire_user_id = p_head_umpire_id)
          AND is_active = true;

        INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, payload)
        VALUES (
            auth.uid(),
            'unlink_head_umpire_team',
            'head_umpire_team_assignments',
            p_umpire_id::text,
            jsonb_build_object('head_umpire_id', p_head_umpire_id, 'sport_id', p_sport_id)
        );

        RETURN jsonb_build_object('success', true, 'is_active', false, 'sport_id', p_sport_id);
    END IF;

    IF p_head_umpire_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Head Umpire UUID is required';
    END IF;
    IF p_head_umpire_id = p_umpire_id THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: An official cannot supervise themselves';
    END IF;

    SELECT * INTO v_head FROM public.profiles WHERE id = p_head_umpire_id;
    IF NOT FOUND OR NOT v_head.is_active OR v_head.role::text <> 'chief_referee' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target supervisor must be an active Head Umpire (chief_referee)';
    END IF;

    SELECT * INTO v_umpire FROM public.profiles WHERE id = p_umpire_id;
    IF NOT FOUND OR NOT v_umpire.is_active OR v_umpire.role::text NOT IN ('umpire', 'referee', 'timekeeper', 'scorer') THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Subordinate must be an active umpire/referee official';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.umpire_sport_assignments
        WHERE official_user_id = p_head_umpire_id AND sport_id = p_sport_id AND is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Head Umpire % is not assigned to sport %', v_head.display_name, p_sport_id;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.umpire_sport_assignments
        WHERE official_user_id = p_umpire_id AND sport_id = p_sport_id AND is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Umpire % is not assigned to sport %', v_umpire.display_name, p_sport_id;
    END IF;

    INSERT INTO public.head_umpire_team_assignments (
        head_umpire_user_id, umpire_user_id, sport_id, assigned_by, is_active
    ) VALUES (
        p_head_umpire_id, p_umpire_id, p_sport_id, auth.uid(), true
    )
    ON CONFLICT (umpire_user_id, sport_id) DO UPDATE
    SET head_umpire_user_id = EXCLUDED.head_umpire_user_id,
        assigned_by = auth.uid(),
        is_active = true,
        updated_at = timezone('utc'::text, now())
    RETURNING id INTO v_link_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'assign_head_umpire_team',
        'head_umpire_team_assignments',
        v_link_id::text,
        jsonb_build_object(
            'head_umpire_id', p_head_umpire_id,
            'umpire_id', p_umpire_id,
            'sport_id', p_sport_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'link_id', v_link_id,
        'head_umpire_id', p_head_umpire_id,
        'umpire_id', p_umpire_id,
        'sport_id', p_sport_id,
        'is_active', true
    );
END;
$$;

-- 9. Enforce Sport-Scoped Chief Referee Checks in Match Operations RPCs
CREATE OR REPLACE FUNCTION public.rpc_create_match(
    p_championship_id UUID,
    p_match_code TEXT,
    p_sport_id TEXT,
    p_event_id UUID,
    p_venue_id TEXT,
    p_court_number TEXT,
    p_round TEXT,
    p_scheduled_start TIMESTAMPTZ DEFAULT NULL,
    p_scoring_type TEXT DEFAULT NULL,
    p_p1 JSONB DEFAULT '{}'::jsonb,
    p_p2 JSONB DEFAULT '{}'::jsonb,
    p_initial_score_state JSONB DEFAULT '{}'::jsonb,
    p_official_user_id UUID DEFAULT NULL,
    p_bracket_node_id TEXT DEFAULT NULL,
    p_next_match_id UUID DEFAULT NULL,
    p_next_match_slot SMALLINT DEFAULT NULL,
    p_is_demo BOOLEAN DEFAULT false,
    p_start_now BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_match_id UUID;
    v_assignment_id UUID;
    v_event sport_events%ROWTYPE;
    v_profile profiles%ROWTYPE;
    v_p1_name TEXT := COALESCE(NULLIF(trim(p_p1->>'name'), ''), 'Participant 1');
    v_p2_name TEXT := COALESCE(NULLIF(trim(p_p2->>'name'), ''), 'Participant 2');
    v_start_now BOOLEAN := COALESCE(p_start_now, false);
    v_status match_lifecycle_status := 'scheduled'::match_lifecycle_status;
    v_scheduled_ts TIMESTAMPTZ;
    v_existing_code TEXT;
    v_init_state JSONB := COALESCE(p_initial_score_state, '{}'::jsonb);
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required';
    END IF;

    IF NOT public.can_manage_sport_fixtures(p_sport_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or sport-authorized Head Umpire access required for sport %', p_sport_id;
    END IF;

    SELECT * INTO v_event FROM sport_events WHERE id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Selected event category does not exist';
    END IF;
    IF v_event.sport_id <> p_sport_id THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Event category (%) does not belong to sport (%)', p_event_id, p_sport_id;
    END IF;

    IF v_start_now THEN
        v_scheduled_ts := COALESCE(p_scheduled_start, v_now);
    ELSE
        IF p_scheduled_start IS NULL THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: Separate Match Date and Match Time are required when scheduling a match';
        END IF;
        v_scheduled_ts := p_scheduled_start;
    END IF;

    IF p_official_user_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: An active eligible umpire must be selected when creating a match';
    END IF;

    SELECT * INTO v_profile FROM profiles WHERE id = p_official_user_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Selected official profile (%) does not exist', p_official_user_id;
    END IF;

    IF NOT v_profile.is_active THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Official % is inactive and cannot be assigned to a match', v_profile.display_name;
    END IF;

    IF v_profile.role::text NOT IN ('umpire', 'referee', 'timekeeper', 'scorer', 'chief_referee') THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Official % holds role % and cannot be assigned match officiating duty', v_profile.display_name, v_profile.role;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM umpire_sport_assignments usa
        WHERE usa.official_user_id = p_official_user_id
          AND usa.sport_id = p_sport_id
          AND usa.is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Official % is not authorized for sport %', v_profile.display_name, p_sport_id;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM umpire_category_assignments uca_any
        WHERE uca_any.official_user_id = p_official_user_id
          AND uca_any.sport_id = p_sport_id
          AND uca_any.is_active = true
    ) AND NOT EXISTS (
        SELECT 1
        FROM umpire_category_assignments uca_match
        WHERE uca_match.official_user_id = p_official_user_id
          AND uca_match.event_id = p_event_id
          AND uca_match.is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Official % is not authorized for category %', v_profile.display_name, v_event.name;
    END IF;

    IF lower(v_p1_name) = lower(v_p2_name) THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Participant 1 and Participant 2 must be different';
    END IF;

    SELECT m.match_code INTO v_existing_code
    FROM matches m
    JOIN match_participants mp1 ON mp1.match_id = m.id AND mp1.position = 1
    JOIN match_participants mp2 ON mp2.match_id = m.id AND mp2.position = 2
    WHERE m.championship_id = p_championship_id
      AND m.event_id = p_event_id
      AND m.status::text IN ('upcoming', 'scheduled', 'ready', 'live', 'paused')
      AND (
          (lower(mp1.participant_name) = lower(v_p1_name) AND lower(mp2.participant_name) = lower(v_p2_name))
          OR
          (lower(mp1.participant_name) = lower(v_p2_name) AND lower(mp2.participant_name) = lower(v_p1_name))
      )
    LIMIT 1;

    IF v_existing_code IS NOT NULL THEN
        RAISE EXCEPTION 'DUPLICATE_FIXTURE: Active match % already exists for these participants in this category', v_existing_code;
    END IF;

    INSERT INTO matches (
        match_code, championship_id, sport_id, event_id, venue_id, court_number,
        round, scheduled_start, actual_start, status, scoring_type, is_published, is_demo,
        bracket_node_id, next_match_id, next_match_slot
    ) VALUES (
        p_match_code, p_championship_id, p_sport_id, p_event_id, p_venue_id, p_court_number,
        COALESCE(NULLIF(trim(p_round), ''), 'Round 1'),
        v_scheduled_ts,
        NULL,
        'scheduled'::match_lifecycle_status,
        COALESCE(NULLIF(trim(p_scoring_type), ''), p_sport_id),
        true,
        COALESCE(p_is_demo, false),
        p_bracket_node_id,
        p_next_match_id,
        p_next_match_slot
    )
    RETURNING id INTO v_match_id;

    INSERT INTO match_participants (match_id, participant_id, participant_name, club_id, is_team, position, seed_number)
    VALUES
        (v_match_id, COALESCE(p_p1->>'id', 'tbd-1'), v_p1_name, COALESCE(p_p1->>'clubId', 'asa'), COALESCE((p_p1->>'isTeam')::boolean, false), 1, NULLIF(p_p1->>'seed', '')::int),
        (v_match_id, COALESCE(p_p2->>'id', 'tbd-2'), v_p2_name, COALESCE(p_p2->>'clubId', 'asa'), COALESCE((p_p2->>'isTeam')::boolean, false), 2, NULLIF(p_p2->>'seed', '')::int);

    INSERT INTO match_scores (match_id, score_state, current_period, score_version, updated_by)
    VALUES (v_match_id, v_init_state, 'Scheduled', 1, v_user_id);

    INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active, assigned_at)
    VALUES (v_match_id, p_official_user_id, v_user_id, true, v_now)
    ON CONFLICT (match_id, official_user_id) DO UPDATE
    SET is_active = true,
        assigned_by = v_user_id,
        assigned_at = v_now
    RETURNING id INTO v_assignment_id;

    IF v_assignment_id IS NULL THEN
        RAISE EXCEPTION 'ASSIGNMENT_FAILED: Match assignment could not be verified in PostgreSQL';
    END IF;

    IF v_start_now THEN
        v_status := 'live'::match_lifecycle_status;

        UPDATE matches
        SET status = v_status,
            actual_start = v_now,
            version = version + 1,
            updated_at = v_now
        WHERE id = v_match_id;

        UPDATE match_scores
        SET current_period = 'Period 1',
            timing_data = jsonb_build_object('clock_started_at', v_now, 'elapsed_seconds', 0, 'is_running', true),
            updated_by = v_user_id,
            updated_at = v_now
        WHERE match_id = v_match_id;

        INSERT INTO score_events (
            match_id, sequence_number, event_type,
            previous_score_state, new_score_state, updated_by,
            idempotency_key, event_timestamp
        ) VALUES (
            v_match_id, 1, 'match_started',
            v_init_state,
            v_init_state,
            v_user_id,
            'start-' || v_match_id::text || '-' || extract(epoch from v_now)::text,
            v_now
        );
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'create_match',
        'matches',
        v_match_id::text,
        jsonb_build_object(
            'match_code', p_match_code,
            'sport_id', p_sport_id,
            'event_id', p_event_id,
            'official_user_id', p_official_user_id,
            'assignment_id', v_assignment_id,
            'scheduled_start', v_scheduled_ts,
            'start_now', v_start_now,
            'bracket_node_id', p_bracket_node_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'match_id', v_match_id,
        'match_code', p_match_code,
        'status', v_status,
        'scheduled_start', v_scheduled_ts,
        'assignment_id', v_assignment_id,
        'official_user_id', p_official_user_id,
        'official_name', v_profile.display_name
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_assign_umpire(p_match_id UUID, p_official_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_match matches%ROWTYPE;
    v_profile profiles%ROWTYPE;
    v_assignment_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required';
    END IF;

    IF p_official_user_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target official UUID is required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF NOT public.can_manage_sport_fixtures(v_match.sport_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or sport-authorized Head Umpire access required for sport %', v_match.sport_id;
    END IF;

    SELECT * INTO v_profile FROM profiles WHERE id = p_official_user_id;
    IF NOT FOUND OR NOT v_profile.is_active THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target official account does not exist or is deactivated';
    END IF;

    IF v_profile.role::text NOT IN ('umpire', 'referee', 'timekeeper', 'scorer', 'chief_referee') THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Assign match officiating duties to an active umpire/referee account';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM umpire_sport_assignments usa
        WHERE usa.official_user_id = p_official_user_id
          AND usa.sport_id = v_match.sport_id
          AND usa.is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Official % is not authorized for sport %', v_profile.display_name, v_match.sport_id;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM umpire_category_assignments uca_any
        WHERE uca_any.official_user_id = p_official_user_id
          AND uca_any.sport_id = v_match.sport_id
          AND uca_any.is_active = true
    ) AND NOT EXISTS (
        SELECT 1
        FROM umpire_category_assignments uca_match
        WHERE uca_match.official_user_id = p_official_user_id
          AND uca_match.event_id = v_match.event_id
          AND uca_match.is_active = true
    ) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Official % is not authorized for this event category', v_profile.display_name;
    END IF;

    UPDATE match_assignments
    SET is_active = false
    WHERE match_id = p_match_id
      AND is_active = true
      AND official_user_id <> p_official_user_id;

    INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active, assigned_at)
    VALUES (p_match_id, p_official_user_id, v_user_id, true, v_now)
    ON CONFLICT (match_id, official_user_id) DO UPDATE
    SET is_active = true,
        assigned_by = v_user_id,
        assigned_at = v_now
    RETURNING id INTO v_assignment_id;

    UPDATE matches
    SET version = version + 1,
        updated_at = v_now
    WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'assign_umpire',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'official_user_id', p_official_user_id,
            'assignment_id', v_assignment_id,
            'sport_id', v_match.sport_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'match_id', p_match_id,
        'assignment_id', v_assignment_id,
        'official_user_id', p_official_user_id,
        'official_name', v_profile.display_name,
        'sport_id', v_match.sport_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_reschedule_cancel_match(
    p_match_id UUID,
    p_action TEXT,
    p_scheduled_start TIMESTAMPTZ DEFAULT NULL,
    p_venue_id TEXT DEFAULT NULL,
    p_court_number TEXT DEFAULT NULL,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_match matches%ROWTYPE;
BEGIN
    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF NOT public.can_manage_sport_fixtures(v_match.sport_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or sport-authorized Head Umpire access required for sport %', v_match.sport_id;
    END IF;

    IF p_action = 'cancel' THEN
        IF v_match.status = 'completed' THEN RAISE EXCEPTION 'INVALID_TRANSITION: Completed matches cannot be cancelled'; END IF;
        UPDATE matches SET status = 'cancelled', cancellation_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by Authorized Official'), version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
    ELSIF p_action = 'reschedule' THEN
        IF p_scheduled_start IS NULL THEN RAISE EXCEPTION 'VALIDATION_FAILED: New scheduled start timestamp is required'; END IF;
        UPDATE matches SET scheduled_start = p_scheduled_start, venue_id = COALESCE(NULLIF(trim(p_venue_id), ''), venue_id), court_number = COALESCE(NULLIF(trim(p_court_number), ''), court_number), status = CASE WHEN status IN ('postponed', 'cancelled') THEN 'scheduled'::match_lifecycle_status ELSE status END, version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Unsupported action %', p_action;
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), CASE WHEN p_action = 'cancel' THEN 'cancel_match' ELSE 'reschedule_match' END, 'matches', p_match_id::text, jsonb_build_object('scheduled_start', p_scheduled_start, 'venue_id', p_venue_id, 'court_number', p_court_number, 'reason', p_reason));

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'action', p_action);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_report_match_dispute(p_match_id UUID, p_reason TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
BEGIN
    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Dispute reason is required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF NOT public.can_manage_sport_fixtures(v_match.sport_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Head Umpire or Admin access required for sport %', v_match.sport_id;
    END IF;

    UPDATE matches
    SET requires_admin_review = true,
        admin_review_reason = TRIM(p_reason),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (v_user_id, 'report_match_dispute', 'matches', p_match_id::text, jsonb_build_object('reason', TRIM(p_reason), 'sport_id', v_match.sport_id));

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'requires_admin_review', true);
END;
$$;

-- 10. Realtime Publication & Explicit Grants
ALTER TABLE IF EXISTS public.head_umpire_team_assignments REPLICA IDENTITY FULL;

DO $$
BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.head_umpire_team_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

REVOKE ALL ON FUNCTION public.rpc_provision_official(UUID, TEXT, TEXT, official_role_type, TEXT, TEXT[], UUID[], TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_provision_official(UUID, TEXT, TEXT, official_role_type, TEXT, TEXT[], UUID[], TEXT, BOOLEAN) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_change_official_role(UUID, official_role_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_change_official_role(UUID, official_role_type) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_assign_umpire_to_head_umpire(UUID, UUID, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_assign_umpire_to_head_umpire(UUID, UUID, TEXT, BOOLEAN) TO authenticated;

GRANT EXECUTE ON FUNCTION public.can_manage_sport_fixtures(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_create_match(UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_assign_umpire(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_reschedule_cancel_match(UUID, TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_report_match_dispute(UUID, TEXT) TO authenticated;
