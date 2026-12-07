-- ============================================================================
-- SPORTXTREME EVENTS — Migration 009: 5-Role Hierarchical RBAC & Chief Referee
-- Preserves 001–008 cleanly; strictly additive & idempotent.
-- Roles:
--   1. Developer / Owner     -> 'super_admin'
--   2. SPORTXTREME Admin     -> 'admin'
--   3. Head Umpire / Chief   -> 'chief_referee'
--   4. Umpire / Referee      -> 'umpire' | 'referee' | 'timekeeper' | 'scorer'
--   5. Public Viewer         -> anon (strictly read-only)
-- ============================================================================

-- 1. Extend official_role_type ENUM additively
ALTER TYPE public.official_role_type ADD VALUE IF NOT EXISTS 'admin';
ALTER TYPE public.official_role_type ADD VALUE IF NOT EXISTS 'chief_referee';

-- 2. Authoritative Role Helper Functions (comparing role::text avoids same-tx enum literal issues)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
          AND role::text = 'super_admin'
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_championship_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
          AND role::text IN ('super_admin', 'admin')
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_chief_referee()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
          AND role::text = 'chief_referee'
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_fixtures()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid()
          AND role::text IN ('super_admin', 'admin', 'chief_referee')
          AND is_active = true
    );
$$;

-- Chief Referee cannot alter scores directly unless separately assigned both match + sport scoring permission.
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
    );
$$;

-- 3. Self-Escalation & Developer/Owner Privilege Protection Trigger
CREATE OR REPLACE FUNCTION public.prevent_profile_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        -- SQL Editor / service_role migration context allowed
        RETURN NEW;
    END IF;

    -- Non-admin users cannot alter role or active status
    IF NOT public.is_championship_admin() THEN
        IF (NEW.role::text IS DISTINCT FROM OLD.role::text) OR (NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Only authorized admins can modify official roles or active status';
        END IF;
        RETURN NEW;
    END IF;

    -- SPORTXTREME Admin ('admin') CANNOT promote anyone to 'super_admin' or modify an existing 'super_admin'
    IF NOT public.is_super_admin() THEN
        IF OLD.role::text = 'super_admin' THEN
            IF (NEW.role::text IS DISTINCT FROM OLD.role::text)
               OR (NEW.is_active IS DISTINCT FROM OLD.is_active)
               OR (NEW.email IS DISTINCT FROM OLD.email) THEN
                RAISE EXCEPTION 'UNAUTHORIZED: Only Developer/Owner can modify Developer/Owner privileges';
            END IF;
        END IF;
        IF NEW.role::text = 'super_admin' AND OLD.role::text IS DISTINCT FROM 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: SPORTXTREME Admin cannot promote accounts to Developer/Owner (super_admin)';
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

-- 4. Updated RLS Policies Across All Five Access Levels
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
CREATE POLICY "Users can view their own profile"
ON profiles FOR SELECT
USING (id = auth.uid() OR public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin has full control on profiles" ON profiles;
CREATE POLICY "Championship admins can manage non-owner profiles"
ON profiles FOR ALL
TO authenticated
USING (public.is_championship_admin())
WITH CHECK (
    public.is_super_admin()
    OR (public.is_championship_admin() AND role::text <> 'super_admin')
);

DROP POLICY IF EXISTS "Officials can view own sport assignments" ON umpire_sport_assignments;
CREATE POLICY "Officials can view own sport assignments"
ON umpire_sport_assignments FOR SELECT
USING (official_user_id = auth.uid() OR public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin manages umpire sport assignments" ON umpire_sport_assignments;
CREATE POLICY "Admins and chief referee manage umpire sport assignments"
ON umpire_sport_assignments FOR ALL
TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Officials can view own category assignments" ON umpire_category_assignments;
CREATE POLICY "Officials can view own category assignments"
ON umpire_category_assignments FOR SELECT
USING (official_user_id = auth.uid() OR public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin manages umpire category assignments" ON umpire_category_assignments;
CREATE POLICY "Admins and chief referee manage umpire category assignments"
ON umpire_category_assignments FOR ALL
TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

-- Championship governance tables: Super Admin OR SPORTXTREME Admin
DROP POLICY IF EXISTS "Super admin has full control on championship" ON championship;
CREATE POLICY "Championship admins control championship"
ON championship FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on clubs" ON clubs;
CREATE POLICY "Championship admins control clubs"
ON clubs FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on sports" ON sports;
CREATE POLICY "Championship admins control sports"
ON sports FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on sport_events" ON sport_events;
CREATE POLICY "Championship admins control sport_events"
ON sport_events FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on venues" ON venues;
CREATE POLICY "Championship admins control venues"
ON venues FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on players" ON players;
CREATE POLICY "Championship admins control players"
ON players FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin can view private player info" ON player_private_info;
CREATE POLICY "Championship admins view private player info"
ON player_private_info FOR SELECT TO authenticated
USING (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on player_registrations" ON player_registrations;
CREATE POLICY "Championship admins control player_registrations"
ON player_registrations FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on teams" ON teams;
CREATE POLICY "Championship admins control teams"
ON teams FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on team_members" ON team_members;
CREATE POLICY "Championship admins control team_members"
ON team_members FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on announcements" ON announcements;
CREATE POLICY "Championship admins control announcements"
ON announcements FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on rule_books" ON rule_books;
CREATE POLICY "Championship admins control rule_books"
ON rule_books FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on standings" ON standings;
CREATE POLICY "Championship admins control standings"
ON standings FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

DROP POLICY IF EXISTS "Super admin has full control on medals" ON medals;
CREATE POLICY "Championship admins control medals"
ON medals FOR ALL TO authenticated
USING (public.is_championship_admin())
WITH CHECK (public.is_championship_admin());

-- Operational fixture & assignment tables: Owner + Admin + Chief Referee
DROP POLICY IF EXISTS "Super admin has full control on matches" ON matches;
CREATE POLICY "Fixture managers control matches"
ON matches FOR ALL TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin has full control on match_participants" ON match_participants;
CREATE POLICY "Fixture managers control match_participants"
ON match_participants FOR ALL TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin has full control on match_assignments" ON match_assignments;
CREATE POLICY "Fixture managers control match_assignments"
ON match_assignments FOR ALL TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin manages knockout brackets" ON knockout_brackets;
CREATE POLICY "Fixture managers manage knockout brackets"
ON knockout_brackets FOR ALL TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin manages tournament progression" ON tournament_progression;
CREATE POLICY "Fixture managers manage tournament progression"
ON tournament_progression FOR ALL TO authenticated
USING (public.can_manage_fixtures())
WITH CHECK (public.can_manage_fixtures());

DROP POLICY IF EXISTS "Super admin can read audit logs" ON audit_logs;
CREATE POLICY "Championship admins can read audit logs"
ON audit_logs FOR SELECT TO authenticated
USING (public.is_championship_admin());

-- 5. Updated RPC Authorization (5 Access Levels)

-- 5a. Championship Admin & Owner Only RPCs (Settings, Featured, Result Overrides, Official Provisioning)
CREATE OR REPLACE FUNCTION public.rpc_set_featured_match(
    p_match_id UUID,
    p_action TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_max INT;
    v_current_rank SMALLINT;
    v_swap_rank SMALLINT;
    v_swap_id UUID;
    v_count INT;
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin access required to modify featured matches';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    SELECT COALESCE(max_featured_matches, 3) INTO v_max
    FROM championship WHERE id = v_match.championship_id FOR UPDATE;

    CREATE TEMP TABLE IF NOT EXISTS _tmp_feat_order (id UUID, rank SMALLINT) ON COMMIT DROP;
    TRUNCATE _tmp_feat_order;

    IF p_action = 'remove' THEN
        UPDATE matches
        SET is_featured = false,
            featured_rank = NULL,
            featured_at = NULL,
            featured_by = NULL,
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;
        PERFORM public.recompact_featured_ranks(v_match.championship_id);

    ELSIF p_action = 'feature' THEN
        IF v_match.status IN ('completed', 'walkover', 'withdrawal', 'cancelled') THEN
            RAISE EXCEPTION 'INVALID_STATE: Only live, paused, or upcoming matches can be featured';
        END IF;
        IF v_match.is_featured AND v_match.featured_rank IS NOT NULL THEN
            RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'featured_rank', v_match.featured_rank);
        END IF;
        SELECT COUNT(*) INTO v_count FROM matches
        WHERE championship_id = v_match.championship_id AND is_featured = true AND featured_rank IS NOT NULL;
        IF v_count >= v_max THEN
            RAISE EXCEPTION 'LIMIT_REACHED: Featured match limit (%) reached. Remove an existing slot first.', v_max;
        END IF;
        UPDATE matches
        SET is_featured = true,
            featured_rank = (v_count + 1)::SMALLINT,
            featured_at = timezone('utc'::text, now()),
            featured_by = auth.uid(),
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;

    ELSIF p_action = 'set_primary' THEN
        IF v_match.status IN ('completed', 'walkover', 'withdrawal', 'cancelled') THEN
            RAISE EXCEPTION 'INVALID_STATE: Completed or cancelled matches cannot be Primary Featured';
        END IF;
        SELECT COUNT(*) INTO v_count FROM matches
        WHERE championship_id = v_match.championship_id AND is_featured = true AND featured_rank IS NOT NULL AND id <> p_match_id;
        IF NOT v_match.is_featured AND v_count >= v_max THEN
            RAISE EXCEPTION 'LIMIT_REACHED: Featured match limit (%) reached. Remove a slot before setting primary.', v_max;
        END IF;
        INSERT INTO _tmp_feat_order (id, rank)
        SELECT id, (ROW_NUMBER() OVER (ORDER BY featured_rank ASC NULLS LAST, featured_at ASC) + 1)::SMALLINT
        FROM matches
        WHERE championship_id = v_match.championship_id AND is_featured = true AND id <> p_match_id;

        UPDATE matches SET featured_rank = NULL
        WHERE championship_id = v_match.championship_id AND (is_featured = true OR id = p_match_id);

        UPDATE matches m SET is_featured = true, featured_rank = t.rank
        FROM _tmp_feat_order t WHERE m.id = t.id;

        UPDATE matches
        SET is_featured = true,
            featured_rank = 1,
            featured_at = COALESCE(featured_at, timezone('utc'::text, now())),
            featured_by = auth.uid(),
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;

    ELSIF p_action IN ('move_up', 'move_down') THEN
        v_current_rank := v_match.featured_rank;
        IF v_current_rank IS NULL THEN
            RAISE EXCEPTION 'INVALID_STATE: Match is not currently featured';
        END IF;
        v_swap_rank := CASE WHEN p_action = 'move_up' THEN v_current_rank - 1 ELSE v_current_rank + 1 END;
        IF v_swap_rank < 1 THEN
            RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'featured_rank', v_current_rank);
        END IF;
        SELECT id INTO v_swap_id FROM matches
        WHERE championship_id = v_match.championship_id AND is_featured = true AND featured_rank = v_swap_rank LIMIT 1;
        IF v_swap_id IS NULL THEN
            RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'featured_rank', v_current_rank);
        END IF;
        UPDATE matches SET featured_rank = NULL WHERE id IN (p_match_id, v_swap_id);
        UPDATE matches SET featured_rank = v_current_rank WHERE id = v_swap_id;
        UPDATE matches SET featured_rank = v_swap_rank, version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Unsupported featured action %', p_action;
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'featured_' || p_action, 'matches', p_match_id::text, jsonb_build_object('action', p_action));

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'action', p_action);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_set_featured_limit(p_championship_id UUID, p_max_featured INT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin access required';
    END IF;
    IF p_max_featured < 1 OR p_max_featured > 10 THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Featured limit must be between 1 and 10';
    END IF;
    UPDATE championship SET max_featured_matches = p_max_featured, updated_at = timezone('utc'::text, now()) WHERE id = p_championship_id;
    PERFORM public.recompact_featured_ranks(p_championship_id);
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'set_featured_limit', 'championship', p_championship_id::text, jsonb_build_object('max_featured_matches', p_max_featured));
    RETURN jsonb_build_object('success', true, 'max_featured_matches', p_max_featured);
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
    IF NOT public.is_championship_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin access required'; END IF;
    UPDATE championship
    SET name = COALESCE(NULLIF(trim(p_name), ''), name),
        tagline = COALESCE(NULLIF(trim(p_tagline), ''), tagline),
        display_dates = COALESCE(NULLIF(trim(p_display_dates), ''), display_dates),
        registration_url = COALESCE(NULLIF(trim(p_registration_url), ''), registration_url),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_championship_id;
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'update_championship_settings', 'championship', p_championship_id::text, jsonb_build_object('name', p_name));
    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_toggle_sport_or_event_status(
    p_entity_type TEXT,
    p_entity_id TEXT,
    p_is_enabled BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_championship_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin access required'; END IF;
    IF p_entity_type = 'sport' THEN
        UPDATE sports SET is_active = p_is_enabled WHERE id = p_entity_id;
    ELSIF p_entity_type = 'event' THEN
        UPDATE sport_events
        SET event_status = CASE WHEN p_is_enabled THEN 'Scheduled' ELSE 'Disabled' END
        WHERE id::text = p_entity_id OR code = p_entity_id;
    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Unknown entity type %', p_entity_type;
    END IF;
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'toggle_status', p_entity_type, p_entity_id, jsonb_build_object('is_enabled', p_is_enabled));
    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_event_rules(p_event_id TEXT, p_scoring_rules JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_championship_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin access required'; END IF;
    UPDATE sport_events SET scoring_rules = COALESCE(p_scoring_rules, '{}'::jsonb) WHERE id::text = p_event_id OR code = p_event_id;
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'update_event_rules', 'sport_events', p_event_id, p_scoring_rules);
    RETURN jsonb_build_object('success', true);
END;
$$;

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
    v_existing_role TEXT;
    v_sport TEXT;
    v_cat UUID;
BEGIN
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin privileges required to provision official accounts';
    END IF;

    -- Non-Owner Admin ('admin') cannot create/promote 'super_admin' or modify an existing 'super_admin'
    IF NOT public.is_super_admin() THEN
        IF p_role::text = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: Only Developer/Owner can assign Developer/Owner (super_admin) role';
        END IF;
        SELECT role::text INTO v_existing_role FROM profiles WHERE id = p_profile_id;
        IF v_existing_role = 'super_admin' THEN
            RAISE EXCEPTION 'UNAUTHORIZED: SPORTXTREME Admin cannot modify Developer/Owner account';
        END IF;
    END IF;

    INSERT INTO profiles (id, display_name, email, role, certified_federation, is_active)
    VALUES (p_profile_id, p_display_name, p_email, p_role, p_federation, true)
    ON CONFLICT (id) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        email = EXCLUDED.email,
        role = EXCLUDED.role,
        certified_federation = EXCLUDED.certified_federation,
        is_active = true,
        updated_at = timezone('utc'::text, now());

    DELETE FROM umpire_sport_assignments WHERE official_user_id = p_profile_id;
    FOREACH v_sport IN ARRAY COALESCE(p_sport_ids, '{}') LOOP
        INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
        VALUES (p_profile_id, v_sport, auth.uid(), true)
        ON CONFLICT (official_user_id, sport_id) DO UPDATE SET is_active = true;
    END LOOP;

    DELETE FROM umpire_category_assignments WHERE official_user_id = p_profile_id;
    FOREACH v_cat IN ARRAY COALESCE(p_category_ids, '{}') LOOP
        INSERT INTO umpire_category_assignments (official_user_id, sport_id, event_id, assigned_by, is_active)
        SELECT p_profile_id, sport_id, id, auth.uid(), true FROM sport_events WHERE id = v_cat
        ON CONFLICT (official_user_id, event_id) DO UPDATE SET is_active = true;
    END LOOP;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'provision_official', 'profiles', p_profile_id::text, jsonb_build_object('role', p_role::text, 'sports', p_sport_ids));

    RETURN jsonb_build_object('success', true, 'official_id', p_profile_id, 'role', p_role::text);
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
    IF NOT public.is_championship_admin() THEN RAISE EXCEPTION 'UNAUTHORIZED: Admin privileges required'; END IF;
    SELECT * INTO v_target FROM profiles WHERE id = p_official_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: Official not found'; END IF;
    IF v_target.role::text = 'super_admin' THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Cannot deactivate Developer/Owner account';
    END IF;
    v_next := NOT v_target.is_active;
    UPDATE profiles SET is_active = v_next, updated_at = timezone('utc'::text, now()) WHERE id = p_official_id;
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'toggle_official_active', 'profiles', p_official_id::text, jsonb_build_object('is_active', v_next));
    RETURN jsonb_build_object('success', true, 'is_active', v_next);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_reopen_match(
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
    v_new_version INT;
BEGIN
    v_user_id := auth.uid();
    IF NOT public.is_championship_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Championship Admin privileges required to reopen a completed match';
    END IF;
    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Mandatory audit reason is required to reopen match';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match % does not exist', p_match_id;
    END IF;

    v_new_version := v_match.version + 1;
    UPDATE matches SET status = 'paused', actual_end = NULL, winner_participant_id = NULL, version = v_new_version, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
    DELETE FROM match_results WHERE match_id = p_match_id;

    INSERT INTO score_events (match_id, action_type, actor_id, event_payload, resulting_state, sequence_number, correction_reason, idempotency_key)
    SELECT p_match_id, 'REOPEN', v_user_id, jsonb_build_object('reason', p_reason),
        COALESCE((SELECT score_state FROM match_scores WHERE match_id = p_match_id), '{}'::jsonb),
        COALESCE((SELECT MAX(sequence_number) FROM score_events WHERE match_id = p_match_id), 0) + 1, p_reason, p_idempotency_key;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (v_user_id, 'reopen_match', 'matches', p_match_id::text, jsonb_build_object('reason', p_reason));

    RETURN jsonb_build_object('success', true, 'status', 'paused', 'version', v_new_version);
END;
$$;

-- 5b. Fixture Management & Chief Referee RPCs (super_admin + admin + chief_referee)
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
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required to create matches';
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
        (v_match_id, COALESCE(p_p1->>'id', 'tbd-1'), COALESCE(p_p1->>'name', 'TBD'), COALESCE(p_p1->>'clubId', 'asa'), COALESCE((p_p1->>'isTeam')::boolean, false), 1, NULLIF(p_p1->>'seed', '')::int),
        (v_match_id, COALESCE(p_p2->>'id', 'tbd-2'), COALESCE(p_p2->>'name', 'TBD'), COALESCE(p_p2->>'clubId', 'asa'), COALESCE((p_p2->>'isTeam')::boolean, false), 2, NULLIF(p_p2->>'seed', '')::int);

    INSERT INTO match_scores (match_id, score_state, current_period, score_version, updated_by)
    VALUES (v_match_id, COALESCE(p_initial_score_state, '{}'::jsonb), 'Scheduled', 1, v_user_id);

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
    VALUES (v_user_id, 'create_match', 'matches', v_match_id::text, jsonb_build_object('match_code', p_match_code, 'sport_id', p_sport_id, 'event_id', p_event_id));

    RETURN jsonb_build_object('success', true, 'match_id', v_match_id, 'match_code', p_match_code);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_assign_umpire(p_match_id UUID, p_official_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_match matches%ROWTYPE;
    v_profile profiles%ROWTYPE;
BEGIN
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: Match does not exist'; END IF;

    SELECT * INTO v_profile FROM profiles WHERE id = p_official_user_id;
    IF NOT FOUND OR NOT v_profile.is_active THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Target official account does not exist or is deactivated';
    END IF;

    IF v_profile.role::text IN ('super_admin', 'admin') THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Assign match officiating duties to an active umpire/referee account';
    END IF;

    INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
    VALUES (p_official_user_id, v_match.sport_id, auth.uid(), true)
    ON CONFLICT (official_user_id, sport_id) DO UPDATE SET is_active = true, assigned_by = auth.uid(), updated_at = timezone('utc'::text, now());

    UPDATE match_assignments SET is_active = false WHERE match_id = p_match_id AND is_active = true;

    INSERT INTO match_assignments (match_id, official_user_id, assigned_by, is_active)
    VALUES (p_match_id, p_official_user_id, auth.uid(), true)
    ON CONFLICT (match_id, official_user_id) DO UPDATE SET is_active = true, assigned_by = auth.uid(), assigned_at = timezone('utc'::text, now());

    UPDATE matches SET version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (auth.uid(), 'assign_umpire', 'matches', p_match_id::text, jsonb_build_object('official_user_id', p_official_user_id, 'sport_id', v_match.sport_id));

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'official_user_id', p_official_user_id, 'sport_id', v_match.sport_id);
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
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: Match does not exist'; END IF;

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

CREATE OR REPLACE FUNCTION public.rpc_upsert_knockout_bracket(
    p_championship_id UUID,
    p_sport_id TEXT,
    p_event_id UUID,
    p_draw_mode TEXT,
    p_bracket_data JSONB,
    p_matches JSONB DEFAULT '[]'::jsonb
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
    v_p1 JSONB;
    v_p2 JSONB;
BEGIN
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required to manage knockout brackets';
    END IF;

    INSERT INTO knockout_brackets (championship_id, sport_id, event_id, draw_mode, bracket_data, generated_by, is_published)
    VALUES (p_championship_id, p_sport_id, p_event_id, COALESCE(p_draw_mode, 'seeded'), p_bracket_data, v_user_id, true)
    ON CONFLICT (event_id) DO UPDATE
    SET draw_mode = EXCLUDED.draw_mode, bracket_data = EXCLUDED.bracket_data, generated_by = v_user_id, is_published = true, updated_at = timezone('utc'::text, now())
    RETURNING id INTO v_bracket_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_matches, '[]'::jsonb)) LOOP
        INSERT INTO matches (match_code, championship_id, sport_id, event_id, venue_id, court_number, round, scheduled_start, status, scoring_type, is_published, is_demo, bracket_node_id)
        VALUES (
            v_item->>'matchCode', p_championship_id, p_sport_id, p_event_id,
            COALESCE(NULLIF(v_item->>'venueId', ''), 'venue-asa-airoli'),
            COALESCE(NULLIF(v_item->>'courtNumber', ''), 'Court 1'),
            COALESCE(NULLIF(v_item->>'round', ''), 'Round 1'),
            COALESCE(NULLIF(v_item->>'scheduledStart', '')::timestamptz, timezone('utc'::text, now())),
            'scheduled', COALESCE(NULLIF(v_item->>'scoringType', ''), p_sport_id), true, false, v_item->>'bracketNodeId'
        )
        ON CONFLICT (match_code) DO UPDATE
        SET round = EXCLUDED.round, scheduled_start = EXCLUDED.scheduled_start, bracket_node_id = EXCLUDED.bracket_node_id, updated_at = timezone('utc'::text, now())
        RETURNING id INTO v_match_id;

        v_p1 := COALESCE(v_item->'p1', '{}'::jsonb);
        v_p2 := COALESCE(v_item->'p2', '{}'::jsonb);
        DELETE FROM match_participants WHERE match_id = v_match_id;
        INSERT INTO match_participants (match_id, participant_id, participant_name, club_id, is_team, position, seed_number)
        VALUES
            (v_match_id, COALESCE(v_p1->>'id', 'tbd-1'), COALESCE(v_p1->>'name', 'TBD'), COALESCE(v_p1->>'clubId', 'asa'), COALESCE((v_p1->>'isTeam')::boolean, false), 1, NULLIF(v_p1->>'seed', '')::int),
            (v_match_id, COALESCE(v_p2->>'id', 'tbd-2'), COALESCE(v_p2->>'name', 'TBD'), COALESCE(v_p2->>'clubId', 'asa'), COALESCE((v_p2->>'isTeam')::boolean, false), 2, NULLIF(v_p2->>'seed', '')::int);

        INSERT INTO match_scores (match_id, score_state, current_period, score_version, updated_by)
        VALUES (v_match_id, COALESCE(v_item->'initialScoreState', '{}'::jsonb), 'Scheduled', 1, v_user_id)
        ON CONFLICT (match_id) DO NOTHING;
    END LOOP;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (v_user_id, 'upsert_knockout_bracket', 'knockout_brackets', v_bracket_id::text, jsonb_build_object('event_id', p_event_id, 'draw_mode', p_draw_mode));

    RETURN jsonb_build_object('success', true, 'bracket_id', v_bracket_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_resolve_knockout_tiebreak(p_match_id UUID, p_winner_id TEXT, p_method TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_match matches%ROWTYPE;
BEGIN
    IF NOT public.can_manage_fixtures() THEN RAISE EXCEPTION 'UNAUTHORIZED: Admin or Head Umpire access required'; END IF;
    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: Match does not exist'; END IF;

    UPDATE matches SET winner_participant_id = p_winner_id, result_type = 'tiebreak', requires_tiebreak_approval = false, version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
    UPDATE match_results SET winner_participant_id = p_winner_id, is_tiebreak = true, verification_status = 'verified', verified_by = v_user_id, verified_at = timezone('utc'::text, now()) WHERE match_id = p_match_id;
    UPDATE match_scores SET score_state = score_state || jsonb_build_object('requiresTieBreakApproval', false, 'requiresTieBreak', false, 'winnerParticipantId', p_winner_id, 'tieBreakMethod', p_method, 'lastActionSummary', 'Tie-Break Resolved (' || p_method || ')'), updated_by = v_user_id, updated_at = timezone('utc'::text, now()) WHERE match_id = p_match_id;

    PERFORM public.rpc_advance_knockout(p_match_id);
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (v_user_id, 'resolve_knockout_tiebreak', 'matches', p_match_id::text, jsonb_build_object('winner_id', p_winner_id, 'method', p_method));

    RETURN jsonb_build_object('success', true, 'winner_id', p_winner_id);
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
BEGIN
    IF NOT public.can_manage_fixtures() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Head Umpire or Admin access required to report result disputes';
    END IF;
    IF NULLIF(TRIM(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Dispute reason is required';
    END IF;

    UPDATE matches
    SET requires_admin_review = true,
        admin_review_reason = TRIM(p_reason),
        version = version + 1,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_match_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (v_user_id, 'report_match_dispute', 'matches', p_match_id::text, jsonb_build_object('reason', TRIM(p_reason)));

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'requires_admin_review', true);
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_report_match_dispute(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_report_match_dispute(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_championship_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_chief_referee() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_fixtures() TO authenticated;
