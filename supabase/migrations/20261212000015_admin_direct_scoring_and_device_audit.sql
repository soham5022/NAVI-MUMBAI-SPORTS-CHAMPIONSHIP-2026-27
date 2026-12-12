-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 015: Admin Direct Scoring Mode & Multi-Device Session Audit
-- ============================================================================

-- 1. Track scoring mode cleanly on matches ('umpire' default vs 'admin_direct')
ALTER TABLE public.matches
    ADD COLUMN IF NOT EXISTS scoring_mode TEXT NOT NULL DEFAULT 'umpire';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_matches_scoring_mode'
    ) THEN
        ALTER TABLE public.matches
            ADD CONSTRAINT chk_matches_scoring_mode
            CHECK (scoring_mode IN ('umpire', 'admin_direct'));
    END IF;
END $$;

-- 2. Track non-secret per-device session identifier on score_events audit trail
ALTER TABLE public.score_events
    ADD COLUMN IF NOT EXISTS device_session_id TEXT;

-- 3. Replace rpc_create_match (drop 18-arg overload so PostgREST resolves cleanly)
DROP FUNCTION IF EXISTS public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT,
    JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN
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
    p_start_now BOOLEAN DEFAULT false,
    p_scoring_mode TEXT DEFAULT 'umpire'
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
    v_assignment_id UUID := NULL;
    v_event sport_events%ROWTYPE;
    v_profile profiles%ROWTYPE;
    v_p1_name TEXT := COALESCE(NULLIF(trim(p_p1->>'name'), ''), 'Participant 1');
    v_p2_name TEXT := COALESCE(NULLIF(trim(p_p2->>'name'), ''), 'Participant 2');
    v_start_now BOOLEAN := COALESCE(p_start_now, false);
    v_scoring_mode TEXT := COALESCE(NULLIF(lower(trim(p_scoring_mode)), ''), 'umpire');
    v_status match_lifecycle_status := 'scheduled'::match_lifecycle_status;
    v_scheduled_ts TIMESTAMPTZ;
    v_existing_code TEXT;
    v_init_state JSONB := COALESCE(p_initial_score_state, '{}'::jsonb);
    v_official_id UUID := NULL;
    v_official_name TEXT := 'Admin Managed';
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required';
    END IF;

    IF v_scoring_mode NOT IN ('umpire', 'admin_direct') THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Invalid scoring mode (%)', v_scoring_mode;
    END IF;

    IF v_scoring_mode = 'admin_direct' THEN
        IF NOT public.is_championship_admin() THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Only Master Admin or SPORTXTREME Admin can create Admin Direct Scoring matches';
        END IF;
    ELSE
        IF NOT public.can_manage_sport_fixtures(p_sport_id) THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Admin or sport-authorized Head Umpire access required for sport %', p_sport_id;
        END IF;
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

    IF v_scoring_mode = 'umpire' THEN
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

        v_official_id := p_official_user_id;
        v_official_name := v_profile.display_name;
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
        round, scheduled_start, actual_start, status, scoring_type, scoring_mode,
        is_published, is_demo, bracket_node_id, next_match_id, next_match_slot
    ) VALUES (
        p_match_code, p_championship_id, p_sport_id, p_event_id, p_venue_id, p_court_number,
        COALESCE(NULLIF(trim(p_round), ''), 'Round 1'),
        v_scheduled_ts,
        NULL,
        'scheduled'::match_lifecycle_status,
        COALESCE(NULLIF(trim(p_scoring_type), ''), p_sport_id),
        v_scoring_mode,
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

    IF v_scoring_mode = 'umpire' THEN
        INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active, assigned_at)
        VALUES (v_match_id, v_official_id, v_user_id, true, v_now)
        ON CONFLICT (match_id, official_user_id) DO UPDATE
        SET is_active = true,
            assigned_by = v_user_id,
            assigned_at = v_now
        RETURNING id INTO v_assignment_id;

        IF v_assignment_id IS NULL THEN
            RAISE EXCEPTION 'ASSIGNMENT_FAILED: Match assignment could not be verified in PostgreSQL';
        END IF;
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
            'scoring_mode', v_scoring_mode,
            'official_user_id', v_official_id,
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
        'scoring_mode', v_scoring_mode,
        'assignment_id', v_assignment_id,
        'official_user_id', v_official_id,
        'official_name', v_official_name
    );
END;
$$;

-- 4. Device-audited scoring RPCs (preserve server version checks & authorization)
DROP FUNCTION IF EXISTS public.rpc_start_match(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.rpc_start_match(
    p_match_id UUID,
    p_idempotency_key TEXT,
    p_device_session_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
    v_current_score match_scores%ROWTYPE;
    v_seq INT;
    v_device_id TEXT := NULLIF(trim(COALESCE(p_device_session_id, '')), '');
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: You are not assigned to referee this match';
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_current_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object('success', true, 'idempotent', true, 'score_state', v_current_score.score_state, 'status', 'live');
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF v_match.status NOT IN ('scheduled', 'ready') THEN
        RAISE EXCEPTION 'INVALID_TRANSITION: Match is already % and cannot be started', v_match.status;
    END IF;

    UPDATE matches
    SET status = 'live',
        actual_start = COALESCE(actual_start, timezone('utc'::text, now())),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    SELECT * INTO v_current_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        INSERT INTO match_scores (match_id, score_state, current_period, score_version, timing_data, updated_by, updated_at)
        VALUES (
            p_match_id,
            '{}'::jsonb,
            'Period 1',
            1,
            jsonb_build_object('clock_started_at', timezone('utc'::text, now()), 'elapsed_seconds', 0, 'is_running', true),
            v_user_id,
            timezone('utc'::text, now())
        )
        RETURNING * INTO v_current_score;
    ELSE
        UPDATE match_scores
        SET timing_data = jsonb_build_object('clock_started_at', timezone('utc'::text, now()), 'elapsed_seconds', 0, 'is_running', true),
            updated_by = v_user_id,
            updated_at = timezone('utc'::text, now())
        WHERE match_id = p_match_id
        RETURNING * INTO v_current_score;
    END IF;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, previous_score_state,
        new_score_state, updated_by, idempotency_key, device_session_id, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_started', '{}'::jsonb,
        v_current_score.score_state, v_user_id, p_idempotency_key, v_device_id, timezone('utc'::text, now())
    );

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'start_match',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'match_code', v_match.match_code,
            'scoring_mode', v_match.scoring_mode,
            'device_session_id', v_device_id
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'status', 'live',
        'score_version', v_current_score.score_version,
        'score_state', v_current_score.score_state
    );
END;
$$;

DROP FUNCTION IF EXISTS public.rpc_apply_scoring_action(
    UUID, TEXT, JSONB, INT, TEXT, TEXT, TEXT
);

CREATE OR REPLACE FUNCTION public.rpc_apply_scoring_action(
    p_match_id UUID,
    p_action_type TEXT,
    p_new_score_state JSONB,
    p_expected_version INT,
    p_participant_id TEXT,
    p_idempotency_key TEXT,
    p_period TEXT DEFAULT NULL,
    p_device_session_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_prev_state JSONB;
    v_seq INT;
    v_new_version INT;
    v_device_id TEXT := NULLIF(trim(COALESCE(p_device_session_id, '')), '');
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Official is not assigned to match %', p_match_id;
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object(
            'success', true,
            'idempotent', true,
            'score_state', v_score.score_state,
            'score_version', v_score.score_version
        );
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;
    IF v_match.status != 'live' THEN
        RAISE EXCEPTION 'INVALID_STATE: Match is not live (current status: %)', v_match.status;
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match score row not initialized';
    END IF;

    IF p_expected_version IS NOT NULL AND v_score.score_version != p_expected_version THEN
        RAISE EXCEPTION 'CONCURRENCY_CONFLICT: Server score version is %, expected %',
            v_score.score_version, p_expected_version;
    END IF;

    v_prev_state := v_score.score_state;
    v_new_version := v_score.score_version + 1;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, device_session_id, event_timestamp
    ) VALUES (
        p_match_id, v_seq, p_action_type, p_participant_id,
        v_prev_state, p_new_score_state, v_user_id,
        p_idempotency_key, v_device_id, timezone('utc'::text, now())
    );

    UPDATE match_scores
    SET score_state = p_new_score_state,
        current_period = COALESCE(p_period, current_period),
        score_version = v_new_version,
        updated_by = v_user_id,
        updated_at = timezone('utc'::text, now())
    WHERE match_id = p_match_id;

    UPDATE matches
    SET version = version + 1, updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    RETURN jsonb_build_object(
        'success', true,
        'score_state', p_new_score_state,
        'score_version', v_new_version,
        'sequence_number', v_seq,
        'device_session_id', v_device_id
    );
END;
$$;

DROP FUNCTION IF EXISTS public.rpc_complete_match(
    UUID, TEXT, TEXT, TEXT, JSONB, TEXT
);

CREATE OR REPLACE FUNCTION public.rpc_complete_match(
    p_match_id UUID,
    p_winner_id TEXT,
    p_result_type TEXT,
    p_final_score TEXT,
    p_rankings JSONB,
    p_idempotency_key TEXT,
    p_device_session_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_seq INT;
    v_next_status match_lifecycle_status;
    v_adv_result JSONB := NULL;
    v_device_id TEXT := NULLIF(trim(COALESCE(p_device_session_id, '')), '');
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_match FROM matches WHERE id = p_match_id;
        RETURN jsonb_build_object(
            'success', true,
            'idempotent', true,
            'status', v_match.status,
            'winner_id', v_match.winner_participant_id
        );
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF v_match.status::text IN ('completed', 'walkover', 'cancelled') AND v_match.requires_admin_review = false THEN
        RAISE EXCEPTION 'FINALIZED_LOCK: Match status is %, cannot re-complete without Master Admin override', v_match.status;
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;

    v_next_status := CASE
        WHEN p_result_type = 'walkover' THEN 'walkover'::match_lifecycle_status
        ELSE 'completed'::match_lifecycle_status
    END;

    UPDATE matches
    SET status = v_next_status,
        winner_participant_id = p_winner_id,
        result_type = COALESCE(p_result_type, 'normal'),
        requires_admin_review = false,
        actual_end = timezone('utc'::text, now()),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    UPDATE match_participants
    SET result_status = CASE
        WHEN p_result_type = 'draw' THEN 'draw'
        WHEN participant_id = p_winner_id THEN 'winner'
        ELSE 'loser'
    END
    WHERE match_id = p_match_id;

    INSERT INTO match_results (
        match_id, winner_participant_id, result_type,
        final_score, rankings, verified_by, completed_at
    ) VALUES (
        p_match_id, p_winner_id, COALESCE(p_result_type, 'normal'),
        COALESCE(NULLIF(trim(p_final_score), ''), 'Match Completed'),
        COALESCE(p_rankings, '[]'::jsonb), v_user_id, timezone('utc'::text, now())
    )
    ON CONFLICT (match_id) DO UPDATE
    SET winner_participant_id = EXCLUDED.winner_participant_id,
        result_type = EXCLUDED.result_type,
        final_score = EXCLUDED.final_score,
        rankings = EXCLUDED.rankings,
        verified_by = EXCLUDED.verified_by,
        completed_at = EXCLUDED.completed_at;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, device_session_id, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_completed', p_winner_id,
        COALESCE(v_score.score_state, '{}'::jsonb), COALESCE(v_score.score_state, '{}'::jsonb),
        v_user_id, p_idempotency_key, v_device_id, timezone('utc'::text, now())
    );

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'complete_match',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'match_code', v_match.match_code,
            'winner_id', p_winner_id,
            'result_type', COALESCE(p_result_type, 'normal'),
            'device_session_id', v_device_id
        )
    );

    IF p_winner_id IS NOT NULL AND p_result_type <> 'draw' THEN
        v_adv_result := public.rpc_advance_knockout(p_match_id);
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'status', v_next_status,
        'winner_id', p_winner_id,
        'final_score', p_final_score,
        'progression', v_adv_result
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.rpc_create_match(
    UUID, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT,
    JSONB, JSONB, JSONB, UUID, TEXT, UUID, SMALLINT, BOOLEAN, BOOLEAN, TEXT
) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_start_match(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_apply_scoring_action(UUID, TEXT, JSONB, INT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_complete_match(UUID, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) TO authenticated;
