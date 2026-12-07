-- ============================================================================
-- SPORTXTREME EVENTS — Migration 008: Complete PostgreSQL Live Integration
-- Fixes remaining enum/RLS gaps, enforces append-only history triggers, adds
-- deterministic 113-category mapping keys, and implements full server-side RPCs
-- for match creation, knockout persistence, tiebreaks, overrides, and admin ops.
-- ============================================================================

-- 1. Safe Enum Additions (Comparisons below use ::text to avoid uncommitted 55P04)
ALTER TYPE match_lifecycle_status ADD VALUE IF NOT EXISTS 'upcoming';
ALTER TYPE match_lifecycle_status ADD VALUE IF NOT EXISTS 'delayed';
ALTER TYPE match_lifecycle_status ADD VALUE IF NOT EXISTS 'bye';

-- 2. Extend Existing Schema Tables Cleanly Without Duplicating Tables
ALTER TABLE championship
    ALTER COLUMN start_date DROP NOT NULL,
    ALTER COLUMN end_date DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS display_dates TEXT,
    ADD COLUMN IF NOT EXISTS contact_desk TEXT,
    ADD COLUMN IF NOT EXISTS contact_phone TEXT,
    ADD COLUMN IF NOT EXISTS contact_email TEXT,
    ADD COLUMN IF NOT EXISTS rules_summary TEXT;

ALTER TABLE sports
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

ALTER TABLE sport_events
    ADD COLUMN IF NOT EXISTS code TEXT,
    ADD COLUMN IF NOT EXISTS max_participants INT NOT NULL DEFAULT 32,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

CREATE UNIQUE INDEX IF NOT EXISTS uq_sport_events_championship_code
    ON sport_events(championship_id, code)
    WHERE code IS NOT NULL;

ALTER TABLE players
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

ALTER TABLE teams
    ADD COLUMN IF NOT EXISTS sport_id TEXT REFERENCES sports(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS category_code TEXT,
    ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

-- 3. Complete Missing Super Admin RLS Write Policies (Gap in 003)
DROP POLICY IF EXISTS "Super admin has full control on player_registrations" ON player_registrations;
CREATE POLICY "Super admin has full control on player_registrations"
ON player_registrations FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admin has full control on teams" ON teams;
CREATE POLICY "Super admin has full control on teams"
ON teams FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admin has full control on team_members" ON team_members;
CREATE POLICY "Super admin has full control on team_members"
ON team_members FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admin has full control on match_participants" ON match_participants;
CREATE POLICY "Super admin has full control on match_participants"
ON match_participants FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admin can append audit logs" ON audit_logs;
CREATE POLICY "Super admin can append audit logs"
ON audit_logs FOR INSERT
TO authenticated
WITH CHECK (public.is_super_admin());

-- 4. Append-Only Immutability Enforcement on score_events & audit_logs
CREATE OR REPLACE FUNCTION public.enforce_append_only_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RAISE EXCEPTION 'APPEND_ONLY_VIOLATION: Records in % are strictly immutable and cannot be updated or deleted.', TG_TABLE_NAME;
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_score_events ON score_events;
CREATE TRIGGER trg_immutable_score_events
    BEFORE UPDATE OR DELETE ON score_events
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_append_only_history();

DROP TRIGGER IF EXISTS trg_immutable_audit_logs ON audit_logs;
CREATE TRIGGER trg_immutable_audit_logs
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_append_only_history();

-- 5. Upgraded rpc_start_match (accepts 'scheduled', 'ready', and 'upcoming' safely)
CREATE OR REPLACE FUNCTION public.rpc_start_match(
    p_match_id UUID,
    p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_match matches%ROWTYPE;
    v_current_score match_scores%ROWTYPE;
    v_seq INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: You are not assigned to referee this match';
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_current_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object(
            'success', true,
            'idempotent', true,
            'score_state', COALESCE(v_current_score.score_state, '{}'::jsonb),
            'score_version', COALESCE(v_current_score.score_version, 1),
            'status', 'live'
        );
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF v_match.status::text NOT IN ('scheduled', 'ready', 'upcoming') THEN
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
        new_score_state, updated_by, idempotency_key, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_started', '{}'::jsonb,
        v_current_score.score_state, v_user_id, p_idempotency_key, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object(
        'success', true,
        'status', 'live',
        'score_version', v_current_score.score_version,
        'score_state', v_current_score.score_state
    );
END;
$$;

-- 6. Upgraded rpc_complete_match (handles walkovers, participant result_status, atomic progression)
CREATE OR REPLACE FUNCTION public.rpc_complete_match(
    p_match_id UUID,
    p_winner_id TEXT,
    p_result_type TEXT,
    p_final_score TEXT,
    p_rankings JSONB,
    p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_match matches%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_seq INT;
    v_next_status match_lifecycle_status;
    v_adv_result JSONB := NULL;
BEGIN
    v_user_id := auth.uid();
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
        idempotency_key, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_completed', p_winner_id,
        COALESCE(v_score.score_state, '{}'::jsonb), COALESCE(v_score.score_state, '{}'::jsonb),
        v_user_id, p_idempotency_key, timezone('utc'::text, now())
    );

    -- Atomically advance winner inside same transaction if winner decided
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

-- 7. Record Knockout Draw Requiring Tie-Break + Master Admin Tie-Break Resolution
CREATE OR REPLACE FUNCTION public.rpc_record_draw_tiebreak(
    p_match_id UUID,
    p_summary TEXT,
    p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_score match_scores%ROWTYPE;
    v_seq INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
    IF NOT public.is_assigned_referee(p_match_id) THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        RETURN jsonb_build_object('success', true, 'idempotent', true);
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;

    UPDATE matches
    SET status = 'paused',
        result_type = 'draw',
        requires_admin_review = true,
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, previous_score_state,
        new_score_state, updated_by, idempotency_key, correction_reason, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'draw_awaiting_tiebreak', COALESCE(v_score.score_state, '{}'::jsonb),
        COALESCE(v_score.score_state, '{}'::jsonb), v_user_id, p_idempotency_key, p_summary, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object('success', true, 'requires_admin_review', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_resolve_knockout_tiebreak(
    p_match_id UUID,
    p_winner_id TEXT,
    p_summary TEXT,
    p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_key TEXT := COALESCE(p_idempotency_key, 'tb-' || p_match_id::text || '-' || extract(epoch from now())::text);
    v_res JSONB;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin verification required to resolve knockout tie-breaks';
    END IF;

    v_res := public.rpc_complete_match(
        p_match_id,
        p_winner_id,
        'tiebreak',
        COALESCE(NULLIF(trim(p_summary), ''), 'Resolved via Organizer Tie-Break'),
        '[]'::jsonb,
        v_key
    );

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'resolve_tiebreak',
        'matches',
        p_match_id::text,
        jsonb_build_object('winner_id', p_winner_id, 'summary', p_summary)
    );

    RETURN v_res;
END;
$$;

-- 8. Master Admin Audited Post-Completion Result Correction
CREATE OR REPLACE FUNCTION public.rpc_correct_match_result(
    p_match_id UUID,
    p_new_winner_id TEXT,
    p_new_summary TEXT,
    p_reason TEXT,
    p_admin_approved BOOLEAN DEFAULT false,
    p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
    v_downstream matches%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_seq INT;
    v_key TEXT := COALESCE(p_idempotency_key, 'corr-res-' || p_match_id::text || '-' || extract(epoch from now())::text);
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin role required for match result overrides';
    END IF;

    IF p_reason IS NULL OR trim(p_reason) = '' OR length(trim(p_reason)) < 5 THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Correction reason (min 5 characters) is mandatory';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    -- Safety Check: Protect downstream match that has already started/completed
    IF v_match.next_match_id IS NOT NULL THEN
        SELECT * INTO v_downstream FROM matches WHERE id = v_match.next_match_id FOR UPDATE;
        IF FOUND AND v_downstream.status IN ('live', 'paused', 'completed', 'walkover') AND NOT p_admin_approved THEN
            RETURN jsonb_build_object(
                'ok', false,
                'requires_admin_review', true,
                'affected_match_ids', jsonb_build_array(v_downstream.id),
                'message', format('Downstream match %s has already started/completed (%s). Explicitly approve downstream reset to continue.', v_downstream.match_code, v_downstream.status)
            );
        END IF;

        IF FOUND AND p_admin_approved THEN
            UPDATE matches
            SET status = 'scheduled',
                winner_participant_id = NULL,
                result_type = NULL,
                actual_end = NULL,
                version = version + 1,
                updated_at = timezone('utc'::text, now())
            WHERE id = v_downstream.id;

            DELETE FROM match_results WHERE match_id = v_downstream.id;
        END IF;
    END IF;

    UPDATE matches
    SET status = 'completed',
        winner_participant_id = p_new_winner_id,
        result_type = 'admin_override',
        requires_admin_review = false,
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    UPDATE match_participants
    SET result_status = CASE WHEN participant_id = p_new_winner_id THEN 'winner' ELSE 'loser' END
    WHERE match_id = p_match_id;

    INSERT INTO match_results (
        match_id, winner_participant_id, result_type, final_score, verified_by, completed_at
    ) VALUES (
        p_match_id, p_new_winner_id, 'admin_override', p_new_summary, v_user_id, timezone('utc'::text, now())
    )
    ON CONFLICT (match_id) DO UPDATE
    SET winner_participant_id = EXCLUDED.winner_participant_id,
        result_type = 'admin_override',
        final_score = EXCLUDED.final_score,
        verified_by = v_user_id,
        completed_at = timezone('utc'::text, now());

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, correction_reason, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'admin_result_override', p_new_winner_id,
        COALESCE(v_score.score_state, '{}'::jsonb), COALESCE(v_score.score_state, '{}'::jsonb), v_user_id,
        v_key, p_reason, timezone('utc'::text, now())
    );

    PERFORM public.rpc_advance_knockout(p_match_id);

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'correct_match_result',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'new_winner_id', p_new_winner_id,
            'new_summary', p_new_summary,
            'reason', p_reason,
            'admin_approved_downstream', p_admin_approved
        )
    );

    RETURN jsonb_build_object(
        'ok', true,
        'requires_admin_review', false,
        'match_id', p_match_id,
        'winner_id', p_new_winner_id,
        'message', 'Audited result correction saved and propagated.'
    );
END;
$$;

-- 9. Master Admin: Atomic Match Creation RPC
CREATE OR REPLACE FUNCTION public.rpc_create_match(
    p_championship_id UUID,
    p_match_code TEXT,
    p_sport_id TEXT,
    p_event_id UUID,
    p_venue_id TEXT,
    p_court_number TEXT,
    p_round TEXT,
    p_scheduled_start TIMESTAMPTZ,
    p_scoring_type TEXT,
    p_p1 JSONB,
    p_p2 JSONB,
    p_initial_score_state JSONB,
    p_official_user_id UUID DEFAULT NULL,
    p_bracket_node_id TEXT DEFAULT NULL,
    p_next_match_id UUID DEFAULT NULL,
    p_next_match_slot SMALLINT DEFAULT NULL,
    p_is_demo BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match_id UUID;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin access required to create matches';
    END IF;

    INSERT INTO matches (
        match_code, championship_id, sport_id, event_id, venue_id, court_number,
        round, scheduled_start, status, scoring_type, is_published, is_demo,
        bracket_node_id, next_match_id, next_match_slot
    ) VALUES (
        p_match_code, p_championship_id, p_sport_id, p_event_id, p_venue_id, p_court_number,
        COALESCE(NULLIF(trim(p_round), ''), 'Round 1'), COALESCE(p_scheduled_start, timezone('utc'::text, now())),
        'scheduled', COALESCE(NULLIF(trim(p_scoring_type), ''), p_sport_id), true, COALESCE(p_is_demo, false),
        p_bracket_node_id, p_next_match_id, p_next_match_slot
    )
    RETURNING id INTO v_match_id;

    INSERT INTO match_participants (match_id, participant_id, participant_name, club_id, is_team, position, seed_number)
    VALUES
        (
            v_match_id,
            COALESCE(p_p1->>'id', 'tbd-1'),
            COALESCE(p_p1->>'name', 'TBD'),
            COALESCE(p_p1->>'clubId', 'asa'),
            COALESCE((p_p1->>'isTeam')::boolean, false),
            1,
            NULLIF(p_p1->>'seed', '')::int
        ),
        (
            v_match_id,
            COALESCE(p_p2->>'id', 'tbd-2'),
            COALESCE(p_p2->>'name', 'TBD'),
            COALESCE(p_p2->>'clubId', 'asa'),
            COALESCE((p_p2->>'isTeam')::boolean, false),
            2,
            NULLIF(p_p2->>'seed', '')::int
        );

    INSERT INTO match_scores (match_id, score_state, current_period, score_version, updated_by)
    VALUES (v_match_id, COALESCE(p_initial_score_state, '{}'::jsonb), 'Scheduled', 1, v_user_id);

    IF p_official_user_id IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM profiles WHERE id = p_official_user_id AND is_active = true AND role <> 'super_admin') THEN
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
        jsonb_build_object('match_code', p_match_code, 'sport_id', p_sport_id, 'event_id', p_event_id)
    );

    RETURN jsonb_build_object('success', true, 'match_id', v_match_id, 'match_code', p_match_code);
END;
$$;

-- 10. Master Admin: Persist Full Category Knockout Bracket + Matches + Progression Links
CREATE OR REPLACE FUNCTION public.rpc_upsert_knockout_bracket(
    p_championship_id UUID,
    p_sport_id TEXT,
    p_event_id UUID,
    p_bracket_mode TEXT,
    p_rounds_count INT,
    p_bracket_snapshot JSONB,
    p_matches_payload JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_bracket_id UUID;
    v_item JSONB;
    v_match_id UUID;
    v_node_to_match JSONB := '{}'::jsonb;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin access required';
    END IF;

    INSERT INTO knockout_brackets (
        championship_id, sport_id, event_id, bracket_mode, status,
        rounds_count, bracket_snapshot, is_published, created_by
    ) VALUES (
        p_championship_id, p_sport_id, p_event_id, COALESCE(p_bracket_mode, 'seeded'),
        'active', COALESCE(p_rounds_count, 1), p_bracket_snapshot, true, v_user_id
    )
    ON CONFLICT (championship_id, event_id) DO UPDATE
    SET bracket_mode = EXCLUDED.bracket_mode,
        rounds_count = EXCLUDED.rounds_count,
        bracket_snapshot = EXCLUDED.bracket_snapshot,
        updated_at = timezone('utc'::text, now())
    RETURNING id INTO v_bracket_id;

    -- Pass 1: Materialize all bracket node matches
    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_matches_payload, '[]'::jsonb))
    LOOP
        INSERT INTO matches (
            match_code, championship_id, sport_id, event_id, venue_id, court_number,
            round, scheduled_start, status, scoring_type, is_published, bracket_node_id
        ) VALUES (
            v_item->>'matchCode',
            p_championship_id,
            p_sport_id,
            p_event_id,
            COALESCE(v_item->>'venueId', 'venue-asa-airoli'),
            COALESCE(v_item->>'courtNumber', 'Court 1'),
            COALESCE(v_item->>'round', 'Round 1'),
            COALESCE((v_item->>'scheduledStart')::timestamptz, timezone('utc'::text, now())),
            'scheduled',
            COALESCE(v_item->>'scoringType', p_sport_id),
            true,
            v_item->>'nodeId'
        )
        ON CONFLICT (match_code) DO UPDATE
        SET round = EXCLUDED.round,
            bracket_node_id = EXCLUDED.bracket_node_id,
            updated_at = timezone('utc'::text, now())
        RETURNING id INTO v_match_id;

        v_node_to_match := jsonb_set(v_node_to_match, ARRAY[v_item->>'nodeId'], to_jsonb(v_match_id::text));

        DELETE FROM match_participants WHERE match_id = v_match_id;
        INSERT INTO match_participants (match_id, participant_id, participant_name, club_id, is_team, position, seed_number)
        VALUES
            (
                v_match_id,
                COALESCE(v_item->'p1'->>'id', 'tbd-1'),
                COALESCE(v_item->'p1'->>'name', 'TBD'),
                COALESCE(NULLIF(v_item->'p1'->>'clubId', ''), 'asa'),
                COALESCE((v_item->'p1'->>'isTeam')::boolean, false),
                1,
                NULLIF(v_item->'p1'->>'seed', '')::int
            ),
            (
                v_match_id,
                COALESCE(v_item->'p2'->>'id', 'tbd-2'),
                COALESCE(v_item->'p2'->>'name', 'TBD'),
                COALESCE(NULLIF(v_item->'p2'->>'clubId', ''), 'asa'),
                COALESCE((v_item->'p2'->>'isTeam')::boolean, false),
                2,
                NULLIF(v_item->'p2'->>'seed', '')::int
            );

        INSERT INTO match_scores (match_id, score_state, current_period, score_version, updated_by)
        VALUES (v_match_id, COALESCE(v_item->'initialScoreState', '{}'::jsonb), 'Scheduled', 1, v_user_id)
        ON CONFLICT (match_id) DO NOTHING;
    END LOOP;

    -- Pass 2: Link next_match_id & tournament_progression rows between materialized rounds
    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_matches_payload, '[]'::jsonb))
    LOOP
        IF COALESCE(v_item->>'nextNodeId', '') <> '' AND (v_node_to_match ? (v_item->>'nextNodeId')) THEN
            UPDATE matches
            SET next_match_id = (v_node_to_match->>(v_item->>'nextNodeId'))::uuid,
                next_match_slot = COALESCE(NULLIF(v_item->>'nextMatchSlot', '')::smallint, 1)
            WHERE id = (v_node_to_match->>(v_item->>'nodeId'))::uuid;

            INSERT INTO tournament_progression (bracket_id, source_match_id, target_match_id, target_slot)
            VALUES (
                v_bracket_id,
                (v_node_to_match->>(v_item->>'nodeId'))::uuid,
                (v_node_to_match->>(v_item->>'nextNodeId'))::uuid,
                COALESCE(NULLIF(v_item->>'nextMatchSlot', '')::smallint, 1)
            )
            ON CONFLICT (source_match_id) DO UPDATE
            SET target_match_id = EXCLUDED.target_match_id,
                target_slot = EXCLUDED.target_slot;
        END IF;
    END LOOP;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'upsert_knockout_bracket',
        'knockout_brackets',
        v_bracket_id::text,
        jsonb_build_object('sport_id', p_sport_id, 'event_id', p_event_id, 'mode', p_bracket_mode)
    );

    RETURN jsonb_build_object('success', true, 'bracket_id', v_bracket_id, 'node_match_map', v_node_to_match);
END;
$$;

-- 11. Master Admin: Officials, Sports, Settings, Players & Content RPCs
CREATE OR REPLACE FUNCTION public.rpc_provision_official(
    p_profile_id UUID,
    p_display_name TEXT,
    p_email TEXT,
    p_role official_role_type,
    p_federation TEXT DEFAULT 'SPORTXTREME Certified Official',
    p_sport_ids TEXT[] DEFAULT '{}',
    p_category_ids UUID[] DEFAULT '{}'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT;
    v_eid UUID;
    v_ev_sport TEXT;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF p_profile_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: A valid Supabase Auth User UUID is required to provision a live official profile.';
    END IF;

    INSERT INTO profiles (id, display_name, email, role, certified_federation, is_active)
    VALUES (p_profile_id, trim(p_display_name), lower(trim(p_email)), p_role, p_federation, true)
    ON CONFLICT (id) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        email = EXCLUDED.email,
        role = EXCLUDED.role,
        certified_federation = EXCLUDED.certified_federation,
        is_active = true,
        updated_at = timezone('utc'::text, now());

    UPDATE umpire_sport_assignments SET is_active = false WHERE official_user_id = p_profile_id;
    FOREACH v_sid IN ARRAY COALESCE(p_sport_ids, '{}')
    LOOP
        INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
        VALUES (p_profile_id, v_sid, auth.uid(), true)
        ON CONFLICT (official_user_id, sport_id) DO UPDATE SET is_active = true, assigned_by = auth.uid(), updated_at = timezone('utc'::text, now());
    END LOOP;

    UPDATE umpire_category_assignments SET is_active = false WHERE official_user_id = p_profile_id;
    FOREACH v_eid IN ARRAY COALESCE(p_category_ids, '{}')
    LOOP
        SELECT sport_id INTO v_ev_sport FROM sport_events WHERE id = v_eid;
        IF v_ev_sport IS NOT NULL THEN
            INSERT INTO umpire_category_assignments (official_user_id, sport_id, event_id, assigned_by, is_active)
            VALUES (p_profile_id, v_ev_sport, v_eid, auth.uid(), true)
            ON CONFLICT (official_user_id, event_id) DO UPDATE SET is_active = true, assigned_by = auth.uid();
        END IF;
    END LOOP;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'provision_official', 'profiles', p_profile_id::text, jsonb_build_object('email', p_email, 'role', p_role));

    RETURN jsonb_build_object('success', true, 'profile_id', p_profile_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_toggle_official_active(p_official_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_target profiles%ROWTYPE;
    v_next BOOLEAN;
BEGIN
    IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
    SELECT * INTO v_target FROM profiles WHERE id = p_official_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
    IF v_target.role = 'super_admin' THEN RAISE EXCEPTION 'VALIDATION_FAILED: Cannot deactivate Master Admin account'; END IF;

    v_next := NOT COALESCE(v_target.is_active, true);
    UPDATE profiles SET is_active = v_next, updated_at = timezone('utc'::text, now()) WHERE id = p_official_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'toggle_official_active', 'profiles', p_official_id::text, jsonb_build_object('is_active', v_next));

    RETURN jsonb_build_object('success', true, 'official_id', p_official_id, 'is_active', v_next);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_championship_settings(
    p_championship_id UUID,
    p_name TEXT DEFAULT NULL,
    p_tagline TEXT DEFAULT NULL,
    p_display_dates TEXT DEFAULT NULL,
    p_registration_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

    UPDATE championship
    SET name = COALESCE(NULLIF(trim(p_name), ''), name),
        management_tagline = COALESCE(NULLIF(trim(p_tagline), ''), management_tagline),
        display_dates = COALESCE(p_display_dates, display_dates),
        registration_url = COALESCE(NULLIF(trim(p_registration_url), ''), registration_url),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_championship_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'update_settings', 'championship', p_championship_id::text, jsonb_build_object('name', p_name, 'display_dates', p_display_dates));

    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_toggle_sport_or_event_status(
    p_entity_type TEXT, -- 'sport' or 'event'
    p_entity_id TEXT,
    p_is_enabled BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

    IF p_entity_type = 'sport' THEN
        UPDATE sports SET is_enabled = p_is_enabled, updated_at = timezone('utc'::text, now()) WHERE id = p_entity_id;
    ELSIF p_entity_type = 'event' THEN
        UPDATE sport_events
        SET is_enabled = p_is_enabled, updated_at = timezone('utc'::text, now())
        WHERE id::text = p_entity_id OR code = p_entity_id;
    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Invalid entity type';
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'toggle_enabled_status', p_entity_type, p_entity_id, jsonb_build_object('is_enabled', p_is_enabled));

    RETURN jsonb_build_object('success', true, 'is_enabled', p_is_enabled);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_event_rules(
    p_event_id TEXT,
    p_scoring_rules JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

    UPDATE sport_events
    SET scoring_rules = COALESCE(p_scoring_rules, '{}'::jsonb),
        updated_at = timezone('utc'::text, now())
    WHERE id::text = p_event_id OR code = p_event_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'update_event_rules', 'sport_events', p_event_id, p_scoring_rules);

    RETURN jsonb_build_object('success', true);
END;
$$;

-- 12. Ensure Comprehensive Supabase Realtime Coverage
ALTER TABLE IF EXISTS championship REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS match_participants REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS tournament_progression REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS sports REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS players REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS teams REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS rule_books REPLICA IDENTITY FULL;

DO $$
BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE championship; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE match_participants; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE tournament_progression; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE sports; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE players; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE teams; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE rule_books; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- 13. Explicit PostgREST Role Grants (Fixes 42501 Permission Denied with Publishable Key)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
REVOKE ALL ON public.player_private_info FROM anon;
REVOKE ALL ON public.audit_logs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO authenticated;
