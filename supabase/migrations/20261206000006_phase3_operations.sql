-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 006: Phase 3 Tournament Operations, RBAC & Bracket Progression
-- ============================================================================

-- 1. Safe Enum Extensions
ALTER TYPE sport_family_type ADD VALUE IF NOT EXISTS 'tennis';
ALTER TYPE sport_family_type ADD VALUE IF NOT EXISTS 'pickleball';
ALTER TYPE sport_family_type ADD VALUE IF NOT EXISTS 'cue_sports';
ALTER TYPE sport_family_type ADD VALUE IF NOT EXISTS 'fitness_crossfit';
ALTER TYPE match_lifecycle_status ADD VALUE IF NOT EXISTS 'withdrawal';

-- 2. Extend Existing Core Tables for Phase 3 Operations
ALTER TABLE sports
    ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE sport_events
    ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS scoring_rules JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE matches
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS bracket_node_id TEXT,
    ADD COLUMN IF NOT EXISTS next_match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS next_match_slot SMALLINT CHECK (next_match_slot IN (1, 2)),
    ADD COLUMN IF NOT EXISTS result_type TEXT,
    ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
    ADD COLUMN IF NOT EXISTS requires_admin_review BOOLEAN NOT NULL DEFAULT false;

-- 3. Phase 3 Tables

-- Umpire Sport Permissions (Strict Sport-Level Access)
CREATE TABLE IF NOT EXISTS umpire_sport_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    official_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_umpire_sport_assignment UNIQUE (official_user_id, sport_id)
);

-- Umpire Category Permissions (Optional Narrowing Within Assigned Sports)
CREATE TABLE IF NOT EXISTS umpire_category_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    official_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_umpire_category_assignment UNIQUE (official_user_id, event_id)
);

-- Category-Wise Knockout Brackets (Independent Per Category of 113 Events)
CREATE TABLE IF NOT EXISTS knockout_brackets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE CASCADE,
    bracket_mode TEXT NOT NULL DEFAULT 'seeded' CHECK (bracket_mode IN ('seeded', 'random', 'manual')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'completed')),
    rounds_count INT NOT NULL DEFAULT 1,
    champion_participant_id TEXT,
    bracket_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_knockout_bracket_per_event UNIQUE (championship_id, event_id)
);

-- Auditable Knockout Progression Links
CREATE TABLE IF NOT EXISTS tournament_progression (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bracket_id UUID NOT NULL REFERENCES knockout_brackets(id) ON DELETE CASCADE,
    source_match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    target_match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    target_slot SMALLINT NOT NULL CHECK (target_slot IN (1, 2)),
    advanced_participant_id TEXT,
    advanced_at TIMESTAMPTZ,
    verified_by UUID REFERENCES profiles(id),
    CONSTRAINT uq_progression_source_match UNIQUE (source_match_id)
);

-- 4. Indexes for Fast Phase 3 Queries
CREATE INDEX IF NOT EXISTS idx_matches_featured_live
    ON matches(is_featured, status, scheduled_start)
    WHERE is_published = true;

CREATE INDEX IF NOT EXISTS idx_matches_next_match
    ON matches(next_match_id)
    WHERE next_match_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_umpire_sport_lookup
    ON umpire_sport_assignments(official_user_id, sport_id)
    WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_umpire_cat_lookup
    ON umpire_category_assignments(official_user_id, event_id)
    WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_knockout_brackets_event
    ON knockout_brackets(event_id, sport_id);

-- 5. Enable RLS on New Phase 3 Tables
ALTER TABLE umpire_sport_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE umpire_category_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE knockout_brackets ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_progression ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Officials can view own sport assignments" ON umpire_sport_assignments;
CREATE POLICY "Officials can view own sport assignments"
ON umpire_sport_assignments FOR SELECT
TO authenticated
USING (official_user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admin manages umpire sport assignments" ON umpire_sport_assignments;
CREATE POLICY "Super admin manages umpire sport assignments"
ON umpire_sport_assignments FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Officials can view own category assignments" ON umpire_category_assignments;
CREATE POLICY "Officials can view own category assignments"
ON umpire_category_assignments FOR SELECT
TO authenticated
USING (official_user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admin manages umpire category assignments" ON umpire_category_assignments;
CREATE POLICY "Super admin manages umpire category assignments"
ON umpire_category_assignments FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Public can view published knockout brackets" ON knockout_brackets;
CREATE POLICY "Public can view published knockout brackets"
ON knockout_brackets FOR SELECT
USING (is_published = true OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admin manages knockout brackets" ON knockout_brackets;
CREATE POLICY "Super admin manages knockout brackets"
ON knockout_brackets FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Public can view tournament progression" ON tournament_progression;
CREATE POLICY "Public can view tournament progression"
ON tournament_progression FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Super admin manages tournament progression" ON tournament_progression;
CREATE POLICY "Super admin manages tournament progression"
ON tournament_progression FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- 6. Prevent Privilege Escalation on Profiles Table
CREATE OR REPLACE FUNCTION public.prevent_profile_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
        RETURN NEW;
    END IF;

    IF NOT public.is_super_admin() THEN
        IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Only Master Admin may modify official role or account active status';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_self_escalation ON profiles;
CREATE TRIGGER trg_prevent_profile_self_escalation
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_profile_self_escalation();

-- 7. Upgrade is_assigned_referee to Enforce Active Profile + Sport + Match (+ Category) Permission
CREATE OR REPLACE FUNCTION public.is_assigned_referee(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM matches m
            JOIN profiles p
              ON p.id = auth.uid()
             AND p.is_active = true
             AND p.role IN ('referee', 'umpire', 'timekeeper', 'scorer')
            JOIN match_assignments ma
              ON ma.match_id = m.id
             AND ma.official_user_id = p.id
             AND ma.is_active = true
            JOIN umpire_sport_assignments usa
              ON usa.official_user_id = p.id
             AND usa.sport_id = m.sport_id
             AND usa.is_active = true
            WHERE m.id = p_match_id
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

-- 8. Harden rpc_correct_score to Lock Completed Matches Unless Master Admin Overrides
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
    v_match matches%ROWTYPE;
    v_score match_scores%ROWTYPE;
    v_seq INT;
    v_new_version INT;
    v_downstream_exists BOOLEAN;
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

    IF v_match.status IN ('completed', 'walkover', 'withdrawal', 'cancelled') AND NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'FINALIZED_LOCK: Match is finalized (%). Master Admin verification is required for post-completion corrections.', v_match.status;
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

    SELECT EXISTS (
        SELECT 1 FROM matches
        WHERE id = v_match.next_match_id
          AND status IN ('live', 'paused', 'completed')
    ) INTO v_downstream_exists;

    UPDATE matches
    SET version = version + 1,
        requires_admin_review = CASE WHEN v_downstream_exists THEN true ELSE requires_admin_review END,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        v_user_id,
        'score_corrected',
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'reason', p_reason,
            'downstream_impacted', v_downstream_exists,
            'score_version', v_new_version
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'score_state', p_new_score_state,
        'score_version', v_new_version,
        'downstream_impacted', v_downstream_exists
    );
END;
$$;

-- 9. Phase 3 Server-Side RPCs (Knockout Progression & Master Admin Operations)

-- Advance winner to next knockout match or finalize bracket champion
CREATE OR REPLACE FUNCTION public.rpc_advance_knockout(p_match_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_match matches%ROWTYPE;
    v_winner_row match_participants%ROWTYPE;
    v_prog tournament_progression%ROWTYPE;
    v_target_slot SMALLINT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    IF NOT public.is_assigned_referee(p_match_id) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF v_match.winner_participant_id IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: No winner recorded on match %', p_match_id;
    END IF;

    SELECT * INTO v_winner_row
    FROM match_participants
    WHERE match_id = p_match_id
      AND participant_id = v_match.winner_participant_id
    LIMIT 1;

    SELECT * INTO v_prog
    FROM tournament_progression
    WHERE source_match_id = p_match_id;

    -- Case A: Explicit next_match_id link exists on match or tournament_progression
    IF COALESCE(v_prog.target_match_id, v_match.next_match_id) IS NOT NULL THEN
        v_target_slot := COALESCE(v_prog.target_slot, v_match.next_match_slot, 1);

        IF FOUND AND v_winner_row.id IS NOT NULL THEN
            DELETE FROM match_participants
            WHERE match_id = COALESCE(v_prog.target_match_id, v_match.next_match_id)
              AND position = v_target_slot;

            INSERT INTO match_participants (
                match_id, participant_id, participant_name, club_id, is_team, position
            ) VALUES (
                COALESCE(v_prog.target_match_id, v_match.next_match_id),
                v_winner_row.participant_id,
                v_winner_row.participant_name,
                v_winner_row.club_id,
                v_winner_row.is_team,
                v_target_slot
            );
        END IF;

        IF v_prog.id IS NOT NULL THEN
            UPDATE tournament_progression
            SET advanced_participant_id = v_match.winner_participant_id,
                advanced_at = timezone('utc'::text, now()),
                verified_by = v_user_id
            WHERE id = v_prog.id;
        END IF;

        UPDATE matches
        SET version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = COALESCE(v_prog.target_match_id, v_match.next_match_id);

        RETURN jsonb_build_object(
            'success', true,
            'advanced_to_match_id', COALESCE(v_prog.target_match_id, v_match.next_match_id),
            'slot', v_target_slot,
            'winner_id', v_match.winner_participant_id
        );
    END IF;

    -- Case B: Final match — crown bracket champion
    UPDATE knockout_brackets
    SET status = 'completed',
        champion_participant_id = v_match.winner_participant_id,
        updated_at = timezone('utc'::text, now())
    WHERE championship_id = v_match.championship_id
      AND event_id = v_match.event_id;

    RETURN jsonb_build_object(
        'success', true,
        'champion_id', v_match.winner_participant_id,
        'bracket_completed', true
    );
END;
$$;

-- Master Admin: Toggle Featured Match for Homepage & Live Centre
CREATE OR REPLACE FUNCTION public.rpc_toggle_featured_match(
    p_match_id UUID,
    p_is_featured BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin access required';
    END IF;

    UPDATE matches
    SET is_featured = p_is_featured,
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'toggle_featured_match',
        'matches',
        p_match_id::text,
        jsonb_build_object('is_featured', p_is_featured)
    );

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'is_featured', p_is_featured);
END;
$$;

-- Ensure composite uniqueness on (match_id, official_user_id) for safe reassignment upserts
CREATE UNIQUE INDEX IF NOT EXISTS uq_match_assignments_match_official
    ON match_assignments(match_id, official_user_id);

-- Master Admin: Assign or Reassign Umpire (Enforcing Active Account & Sport Permission)
CREATE OR REPLACE FUNCTION public.rpc_assign_umpire(
    p_match_id UUID,
    p_official_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_profile profiles%ROWTYPE;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin access required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    SELECT * INTO v_profile FROM profiles WHERE id = p_official_user_id;
    IF NOT FOUND OR NOT v_profile.is_active THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target official account does not exist or is deactivated';
    END IF;

    IF v_profile.role = 'super_admin' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Assign match officiating duties to an active umpire/referee account';
    END IF;

    -- Ensure sport permission exists so RLS scoring guard accepts this assignment cleanly
    INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
    VALUES (p_official_user_id, v_match.sport_id, auth.uid(), true)
    ON CONFLICT (official_user_id, sport_id) DO UPDATE
    SET is_active = true,
        assigned_by = auth.uid(),
        updated_at = timezone('utc'::text, now());

    UPDATE match_assignments
    SET is_active = false
    WHERE match_id = p_match_id AND is_active = true;

    INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active)
    VALUES (p_match_id, p_official_user_id, auth.uid(), true)
    ON CONFLICT (match_id, official_user_id) DO UPDATE
    SET is_active = true,
        assigned_by = auth.uid(),
        assigned_at = timezone('utc'::text, now());

    UPDATE matches
    SET version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'assign_umpire',
        'matches',
        p_match_id::text,
        jsonb_build_object('official_user_id', p_official_user_id, 'sport_id', v_match.sport_id)
    );

    RETURN jsonb_build_object(
        'success', true,
        'match_id', p_match_id,
        'official_user_id', p_official_user_id,
        'sport_id', v_match.sport_id
    );
END;
$$;

-- Master Admin: Reschedule or Cancel Match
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
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Master Admin access required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    IF p_action = 'cancel' THEN
        IF v_match.status = 'completed' THEN
            RAISE EXCEPTION 'INVALID_TRANSITION: Completed matches cannot be cancelled';
        END IF;

        UPDATE matches
        SET status = 'cancelled',
            cancellation_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by Master Admin'),
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;

    ELSIF p_action = 'reschedule' THEN
        IF p_scheduled_start IS NULL THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: New scheduled start timestamp is required';
        END IF;

        UPDATE matches
        SET scheduled_start = p_scheduled_start,
            venue_id = COALESCE(NULLIF(trim(p_venue_id), ''), venue_id),
            court_number = COALESCE(NULLIF(trim(p_court_number), ''), court_number),
            status = CASE WHEN status IN ('postponed', 'cancelled') THEN 'scheduled'::match_lifecycle_status ELSE status END,
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;
    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Unsupported action %', p_action;
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        CASE WHEN p_action = 'cancel' THEN 'cancel_match' ELSE 'reschedule_match' END,
        'matches',
        p_match_id::text,
        jsonb_build_object(
            'scheduled_start', p_scheduled_start,
            'venue_id', p_venue_id,
            'court_number', p_court_number,
            'reason', p_reason
        )
    );

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'action', p_action);
END;
$$;

-- 10. Expand Supabase Realtime Publication Safely
ALTER TABLE IF EXISTS knockout_brackets REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS match_assignments REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS umpire_sport_assignments REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS announcements REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS sport_events REPLICA IDENTITY FULL;

DO $$
BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE knockout_brackets; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE match_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE umpire_sport_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE announcements; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE sport_events; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
