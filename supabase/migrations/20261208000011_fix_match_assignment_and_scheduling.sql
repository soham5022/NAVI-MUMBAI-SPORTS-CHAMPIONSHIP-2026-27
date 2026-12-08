-- ============================================================================
-- SPORTXTREME EVENTS — Migration 011: Atomic Match Assignment & Scheduling Fix
-- Additive only: preserves migrations 001–010 and all live championship data.
-- Fixes:
--   1. Enforces mandatory, active, sport/category-eligible umpire on rpc_create_match
--   2. Rejects invalid, inactive, admin, or sport-mismatched officials (atomic rollback)
--   3. Enforces sport/category eligibility on rpc_assign_umpire without silent grants
--   4. Restores category-scope enforcement inside is_assigned_referee
--   5. Requires explicit scheduled timestamp when p_start_now = false
--   6. Completes Realtime publication & RLS policies for assignment sync
-- ============================================================================

-- 1. Enforce sport + category + active official check in is_assigned_referee
CREATE OR REPLACE FUNCTION public.is_assigned_referee(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.is_championship_admin()
    OR EXISTS (
        SELECT 1
        FROM match_assignments ma
        JOIN matches m ON m.id = ma.match_id
        JOIN profiles p ON p.id = ma.official_user_id
        JOIN umpire_sport_assignments usa
          ON usa.official_user_id = ma.official_user_id
         AND usa.sport_id = m.sport_id
         AND usa.is_active = true
        WHERE ma.match_id = p_match_id
          AND ma.official_user_id = auth.uid()
          AND ma.is_active = true
          AND p.is_active = true
          AND p.role::text IN ('umpire', 'referee', 'timekeeper', 'scorer', 'chief_referee')
          AND (
              NOT EXISTS (
                  SELECT 1
                  FROM umpire_category_assignments uca_any
                  WHERE uca_any.official_user_id = p.id
                    AND uca_any.sport_id = m.sport_id
                    AND uca_any.is_active = true
              )
              OR EXISTS (
                  SELECT 1
                  FROM umpire_category_assignments uca_match
                  WHERE uca_match.official_user_id = p.id
                    AND uca_match.event_id = m.event_id
                    AND uca_match.is_active = true
              )
          )
    );
$$;

-- 2. Harden rpc_create_match: Atomic match + mandatory eligible umpire assignment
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

    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required to create matches';
    END IF;

    -- Validate sport & event category alignment
    SELECT * INTO v_event FROM sport_events WHERE id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Selected event category does not exist';
    END IF;
    IF v_event.sport_id <> p_sport_id THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Event category (%) does not belong to sport (%)', p_event_id, p_sport_id;
    END IF;

    -- Validate scheduling mode & timestamp
    IF v_start_now THEN
        v_scheduled_ts := COALESCE(p_scheduled_start, v_now);
    ELSE
        IF p_scheduled_start IS NULL THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: Separate Match Date and Match Time are required when scheduling a match';
        END IF;
        v_scheduled_ts := p_scheduled_start;
    END IF;

    -- Mandatory active & eligible umpire validation (never silently ignore invalid IDs)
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

    -- Guard against duplicate active fixtures for the same pair in the same event category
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

    -- Step 1: Create scheduled match atomically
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

    -- Step 2: Persist active umpire assignment atomically (rolls back whole match on failure)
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

    -- Step 3: When Start Now is chosen, start match through standard scoring workflow transition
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

-- 3. Harden rpc_assign_umpire: Reject inactive or sport/category-ineligible officials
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

    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required';
    END IF;

    IF p_official_user_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target official UUID is required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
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

    -- Deactivate previous official assignment so Realtime propagates removal cleanly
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

-- 4. Ensure match_assignments RLS SELECT covers umpires & fixture managers explicitly
DROP POLICY IF EXISTS "Referees can view assigned matches" ON match_assignments;
CREATE POLICY "Referees can view assigned matches"
ON match_assignments FOR SELECT
TO authenticated
USING (official_user_id = auth.uid() OR public.can_manage_fixtures());

-- 5. Complete Supabase Realtime coverage for live assignment & permission updates
ALTER TABLE IF EXISTS profiles REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS match_assignments REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS umpire_sport_assignments REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS umpire_category_assignments REPLICA IDENTITY FULL;

DO $$
BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE profiles; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE match_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE umpire_sport_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE umpire_category_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

REVOKE ALL ON FUNCTION public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN
) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_assign_umpire(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_assign_umpire(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_assigned_referee(UUID) TO authenticated;
