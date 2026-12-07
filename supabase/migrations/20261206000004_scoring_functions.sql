-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 004: Transactional Scoring Operations & RPC Functions
-- ============================================================================

-- Function: Start Match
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

    -- Verify referee assignment or super admin
    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: You are not assigned to referee this match';
    END IF;

    -- Idempotency check
    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_current_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object('success', true, 'idempotent', true, 'score_state', v_current_score.score_state, 'status', 'live');
    END IF;

    -- Lock match row
    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF v_match.status NOT IN ('scheduled', 'ready') THEN
        RAISE EXCEPTION 'INVALID_TRANSITION: Match is already % and cannot be started', v_match.status;
    END IF;

    -- Update match lifecycle
    UPDATE matches 
    SET status = 'live',
        actual_start = COALESCE(actual_start, timezone('utc'::text, now())),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    -- Fetch or initialize score row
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

    -- Sequence number
    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    -- Record event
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


-- Function: Pause Match
CREATE OR REPLACE FUNCTION public.rpc_pause_match(
    p_match_id UUID,
    p_reason TEXT,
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
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    -- Check idempotency
    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        RETURN jsonb_build_object('success', true, 'idempotent', true);
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF v_match.status != 'live' THEN
        RAISE EXCEPTION 'INVALID_TRANSITION: Match must be live to pause';
    END IF;

    UPDATE matches 
    SET status = 'paused', version = version + 1, updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, previous_score_state,
        new_score_state, updated_by, idempotency_key, correction_reason, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_paused', v_score.score_state,
        v_score.score_state, v_user_id, p_idempotency_key, p_reason, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object('success', true, 'status', 'paused');
END;
$$;


-- Function: Resume Match
CREATE OR REPLACE FUNCTION public.rpc_resume_match(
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
    v_score match_scores%ROWTYPE;
    v_seq INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        RETURN jsonb_build_object('success', true, 'idempotent', true);
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF v_match.status != 'paused' THEN
        RAISE EXCEPTION 'INVALID_TRANSITION: Match must be paused to resume';
    END IF;

    UPDATE matches 
    SET status = 'live', version = version + 1, updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, previous_score_state,
        new_score_state, updated_by, idempotency_key, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_resumed', v_score.score_state,
        v_score.score_state, v_user_id, p_idempotency_key, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object('success', true, 'status', 'live');
END;
$$;


-- Function: Apply Validated Scoring Action
CREATE OR REPLACE FUNCTION public.rpc_apply_scoring_action(
    p_match_id UUID,
    p_action_type TEXT,
    p_new_score_state JSONB,
    p_expected_version INT,
    p_participant_id TEXT,
    p_idempotency_key TEXT,
    p_period TEXT DEFAULT NULL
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
    v_prev_state JSONB;
    v_seq INT;
    v_new_version INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    -- Strict authorization check
    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Official is not assigned to match %', p_match_id;
    END IF;

    -- Idempotency check: if identical command already ran, return current authoritative state
    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object(
            'success', true,
            'idempotent', true,
            'score_state', v_score.score_state,
            'score_version', v_score.score_version
        );
    END IF;

    -- Lock match and ensure it is live
    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF v_match.status != 'live' THEN
        RAISE EXCEPTION 'INVALID_STATE: Match is not live (current status: %)', v_match.status;
    END IF;

    -- Lock authoritative score row
    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match score row not initialized';
    END IF;

    -- Optimistic Concurrency Control
    IF p_expected_version IS NOT NULL AND v_score.score_version != p_expected_version THEN
        RAISE EXCEPTION 'CONCURRENCY_CONFLICT: Server score version is %, expected %', 
            v_score.score_version, p_expected_version;
    END IF;

    v_prev_state := v_score.score_state;
    v_new_version := v_score.score_version + 1;

    -- Sequence number
    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    -- Append to immutable audit trail
    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, event_timestamp
    ) VALUES (
        p_match_id, v_seq, p_action_type, p_participant_id,
        v_prev_state, p_new_score_state, v_user_id,
        p_idempotency_key, timezone('utc'::text, now())
    );

    -- Update authoritative state
    UPDATE match_scores
    SET score_state = p_new_score_state,
        current_period = COALESCE(p_period, current_period),
        score_version = v_new_version,
        updated_by = v_user_id,
        updated_at = timezone('utc'::text, now())
    WHERE match_id = p_match_id;

    -- Bump match version
    UPDATE matches 
    SET version = version + 1, updated_at = timezone('utc'::text, now()) 
    WHERE id = p_match_id;

    RETURN jsonb_build_object(
        'success', true,
        'score_state', p_new_score_state,
        'score_version', v_new_version,
        'sequence_number', v_seq
    );
END;
$$;


-- Function: Undo Last Scoring Action
CREATE OR REPLACE FUNCTION public.rpc_undo_last_action(
    p_match_id UUID,
    p_reason TEXT,
    p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_last_event score_events%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_seq INT;
    v_new_version INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF EXISTS (SELECT 1 FROM score_events WHERE idempotency_key = p_idempotency_key) THEN
        SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id;
        RETURN jsonb_build_object('success', true, 'idempotent', true, 'score_state', v_score.score_state);
    END IF;

    -- Find the last eligible scoring event that changed state
    SELECT * INTO v_last_event
    FROM score_events
    WHERE match_id = p_match_id 
      AND event_type NOT IN ('score_undo', 'match_started', 'match_paused', 'match_resumed')
    ORDER BY sequence_number DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NO_ACTION_TO_UNDO: No previous scoring actions recorded';
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    v_new_version := v_score.score_version + 1;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    -- Record reversal event
    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, correction_ref, correction_reason, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'score_undo', v_last_event.participant_id,
        v_score.score_state, v_last_event.previous_score_state, v_user_id,
        p_idempotency_key, v_last_event.id, COALESCE(p_reason, 'Undone by official'), timezone('utc'::text, now())
    );

    -- Restore previous state
    UPDATE match_scores
    SET score_state = v_last_event.previous_score_state,
        score_version = v_new_version,
        updated_by = v_user_id,
        updated_at = timezone('utc'::text, now())
    WHERE match_id = p_match_id;

    UPDATE matches 
    SET version = version + 1, updated_at = timezone('utc'::text, now()) 
    WHERE id = p_match_id;

    RETURN jsonb_build_object(
        'success', true,
        'score_state', v_last_event.previous_score_state,
        'score_version', v_new_version,
        'undone_event_id', v_last_event.id
    );
END;
$$;


-- Function: Correct Score with Mandatory Reason
CREATE OR REPLACE FUNCTION public.rpc_correct_score(
    p_match_id UUID,
    p_new_score_state JSONB,
    p_reason TEXT,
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
    v_new_version INT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF p_reason IS NULL OR trim(p_reason) = '' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Correction reason is mandatory';
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;
    v_new_version := v_score.score_version + 1;

    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, correction_reason, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'score_corrected',
        v_score.score_state, p_new_score_state, v_user_id,
        p_idempotency_key, p_reason, timezone('utc'::text, now())
    );

    UPDATE match_scores
    SET score_state = p_new_score_state,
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
        'score_version', v_new_version
    );
END;
$$;


-- Function: Complete Match & Record Final Result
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
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    -- Lock match
    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF v_match.status NOT IN ('live', 'paused') THEN
        RAISE EXCEPTION 'INVALID_STATE: Match status is %, cannot complete', v_match.status;
    END IF;

    SELECT * INTO v_score FROM match_scores WHERE match_id = p_match_id FOR UPDATE;

    -- Update match
    UPDATE matches
    SET status = 'completed',
        winner_participant_id = p_winner_id,
        actual_end = timezone('utc'::text, now()),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    -- Upsert into match_results
    INSERT INTO match_results (
        match_id, winner_participant_id, result_type,
        final_score, rankings, verified_by, completed_at
    ) VALUES (
        p_match_id, p_winner_id, p_result_type,
        p_final_score, COALESCE(p_rankings, '[]'::jsonb), v_user_id, timezone('utc'::text, now())
    )
    ON CONFLICT (match_id) DO UPDATE
    SET winner_participant_id = EXCLUDED.winner_participant_id,
        result_type = EXCLUDED.result_type,
        final_score = EXCLUDED.final_score,
        rankings = EXCLUDED.rankings,
        completed_at = EXCLUDED.completed_at;

    -- Record final event
    SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq 
    FROM score_events WHERE match_id = p_match_id;

    INSERT INTO score_events (
        match_id, sequence_number, event_type, participant_id,
        previous_score_state, new_score_state, updated_by,
        idempotency_key, event_timestamp
    ) VALUES (
        p_match_id, v_seq, 'match_completed', p_winner_id,
        v_score.score_state, v_score.score_state, v_user_id,
        p_idempotency_key, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object(
        'success', true,
        'status', 'completed',
        'winner_id', p_winner_id,
        'final_score', p_final_score
    );
END;
$$;


-- Function: Super Admin Reopen Match
CREATE OR REPLACE FUNCTION public.rpc_reopen_match(
    p_match_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Super admin role required to reopen completed matches';
    END IF;

    IF p_reason IS NULL OR trim(p_reason) = '' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Reopen reason is mandatory';
    END IF;

    UPDATE matches
    SET status = 'live',
        winner_participant_id = NULL,
        actual_end = NULL,
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    DELETE FROM match_results WHERE match_id = p_match_id;

    -- Log audit entry
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'reopen_match', 'matches', p_match_id::text, jsonb_build_object('reason', p_reason));

    RETURN jsonb_build_object('success', true, 'status', 'live');
END;
$$;
