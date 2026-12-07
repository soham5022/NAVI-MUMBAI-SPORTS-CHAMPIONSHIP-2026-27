-- ============================================================================
-- SPORTXTREME EVENTS — Migration 010: On-The-Spot Match Operations
-- Additive only: preserves migrations 001–009 and existing live records.
-- ============================================================================

-- Replace 17-arg signature cleanly so PostgREST has a single unambiguous rpc_create_match
DROP FUNCTION IF EXISTS public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN
);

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
    v_match_id UUID;
    v_p1_name TEXT := COALESCE(NULLIF(trim(p_p1->>'name'), ''), 'Participant 1');
    v_p2_name TEXT := COALESCE(NULLIF(trim(p_p2->>'name'), ''), 'Participant 2');
    v_start_now BOOLEAN := COALESCE(p_start_now, false);
    v_status match_lifecycle_status := CASE WHEN COALESCE(p_start_now, false) THEN 'live'::match_lifecycle_status ELSE 'scheduled'::match_lifecycle_status END;
    v_scheduled_ts TIMESTAMPTZ := COALESCE(p_scheduled_start, timezone('utc'::text, now()));
    v_existing_code TEXT;
BEGIN
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required to create matches';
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
      AND m.status::text IN ('scheduled', 'ready', 'live', 'paused')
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
        CASE WHEN v_start_now THEN timezone('utc'::text, now()) ELSE NULL END,
        v_status,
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
    VALUES (
        v_match_id,
        COALESCE(p_initial_score_state, '{}'::jsonb),
        CASE WHEN v_start_now THEN 'Live' ELSE 'Scheduled' END,
        1,
        v_user_id
    );

    IF v_start_now THEN
        INSERT INTO score_events (
            match_id, sequence_number, event_type,
            previous_score_state, new_score_state, updated_by,
            idempotency_key, event_timestamp
        ) VALUES (
            v_match_id, 1, 'match_started',
            COALESCE(p_initial_score_state, '{}'::jsonb),
            COALESCE(p_initial_score_state, '{}'::jsonb),
            v_user_id,
            'start-' || v_match_id::text || '-' || extract(epoch from now())::text,
            timezone('utc'::text, now())
        );
    END IF;

    IF p_official_user_id IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM profiles WHERE id = p_official_user_id AND is_active = true AND role::text NOT IN ('super_admin', 'admin')) THEN
            INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
            VALUES (p_official_user_id, p_sport_id, v_user_id, true)
            ON CONFLICT (official_user_id, sport_id) DO UPDATE SET is_active = true, updated_at = timezone('utc'::text, now());

            INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active)
            VALUES (v_match_id, p_official_user_id, v_user_id, true)
            ON CONFLICT (match_id, official_user_id) DO UPDATE SET is_active = true, assigned_at = timezone('utc'::text, now());
        END IF;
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
            'start_now', v_start_now,
            'bracket_node_id', p_bracket_node_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'match_id', v_match_id,
        'match_code', p_match_code,
        'status', v_status
    );
END;
$$;

-- Link an on-the-spot match to an approved knockout bracket node / next-round fixture later
CREATE OR REPLACE FUNCTION public.rpc_link_match_to_bracket(
    p_match_id UUID,
    p_bracket_node_id TEXT DEFAULT NULL,
    p_next_match_id UUID DEFAULT NULL,
    p_next_match_slot SMALLINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
BEGIN
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    UPDATE matches
    SET bracket_node_id = NULLIF(trim(COALESCE(p_bracket_node_id, '')), ''),
        next_match_id = p_next_match_id,
        next_match_slot = p_next_match_slot,
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'link_match_to_bracket',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'bracket_node_id', p_bracket_node_id,
            'next_match_id', p_next_match_id,
            'next_match_slot', p_next_match_slot
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'match_id', p_match_id,
        'bracket_node_id', p_bracket_node_id,
        'next_match_id', p_next_match_id
    );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN
) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_link_match_to_bracket(UUID, TEXT, UUID, SMALLINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_link_match_to_bracket(UUID, TEXT, UUID, SMALLINT) TO authenticated;
