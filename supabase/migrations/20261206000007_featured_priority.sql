-- ============================================================================
-- SPORTXTREME EVENTS — Migration 007: Admin-Controlled Featured Match Priority
-- Atomic Ordered Showcase (Priority 1 Primary, Priority 2-3 Secondary)
-- ============================================================================

-- 1. Extend championship & matches tables cleanly
ALTER TABLE championship
    ADD COLUMN IF NOT EXISTS max_featured_matches INT NOT NULL DEFAULT 3 CHECK (max_featured_matches BETWEEN 1 AND 10);

ALTER TABLE matches
    ADD COLUMN IF NOT EXISTS featured_rank SMALLINT CHECK (featured_rank IS NULL OR featured_rank >= 1),
    ADD COLUMN IF NOT EXISTS featured_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS featured_by UUID REFERENCES profiles(id);

-- Enforce strict rank uniqueness among active featured matches per championship
CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_active_featured_rank
    ON matches(championship_id, featured_rank)
    WHERE featured_rank IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_matches_featured_rank
    ON matches(championship_id, featured_rank)
    WHERE featured_rank IS NOT NULL AND status = 'live';

-- 2. Trigger: Automatically clear featured rank when match is finalized or cancelled
CREATE OR REPLACE FUNCTION public.clear_featured_on_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.status IN ('completed', 'walkover', 'withdrawal', 'cancelled', 'abandoned') THEN
        NEW.is_featured := false;
        NEW.featured_rank := NULL;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clear_featured_on_completion ON matches;
CREATE TRIGGER trg_clear_featured_on_completion
    BEFORE UPDATE ON matches
    FOR EACH ROW
    WHEN (NEW.status IS DISTINCT FROM OLD.status)
    EXECUTE FUNCTION public.clear_featured_on_completion();

-- 3. Helper: Re-compact active featured_rank values sequentially (1, 2, 3...) without gaps
CREATE OR REPLACE FUNCTION public.recompact_featured_ranks(p_championship_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_rec RECORD;
    v_idx INT := 1;
    v_max INT;
BEGIN
    SELECT COALESCE(max_featured_matches, 3) INTO v_max
    FROM championship WHERE id = p_championship_id;

    -- Temporarily clear featured_rank before reassigning densely to avoid unique constraint collision
    CREATE TEMP TABLE IF NOT EXISTS _tmp_feat_order (
        match_id UUID,
        ord INT
    ) ON COMMIT DROP;
    TRUNCATE _tmp_feat_order;

    FOR v_rec IN
        SELECT id
        FROM matches
        WHERE championship_id = p_championship_id
          AND featured_rank IS NOT NULL
          AND status = 'live'
        ORDER BY featured_rank ASC, featured_at ASC
    LOOP
        IF v_idx <= v_max THEN
            INSERT INTO _tmp_feat_order (match_id, ord) VALUES (v_rec.id, v_idx);
            v_idx := v_idx + 1;
        ELSE
            UPDATE matches
            SET is_featured = false, featured_rank = NULL
            WHERE id = v_rec.id;
        END IF;
    END LOOP;

    UPDATE matches
    SET featured_rank = NULL
    WHERE championship_id = p_championship_id AND featured_rank IS NOT NULL;

    UPDATE matches m
    SET featured_rank = t.ord,
        is_featured = true
    FROM _tmp_feat_order t
    WHERE m.id = t.match_id;
END;
$$;

-- 4. Master Admin RPC: Atomic Featured Match Management
-- p_action IN ('feature', 'remove', 'set_primary', 'move_up', 'move_down')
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
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'UNAUTHORIZED: Only Master Admin can modify featured matches';
    END IF;

    SELECT * INTO v_match FROM matches WHERE id = p_match_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_FOUND: Match does not exist';
    END IF;

    SELECT COALESCE(max_featured_matches, 3) INTO v_max
    FROM championship WHERE id = v_match.championship_id FOR UPDATE;

    -- Lock all active featured matches in this championship for atomic swap/reorder
    PERFORM id FROM matches
    WHERE championship_id = v_match.championship_id AND featured_rank IS NOT NULL
    FOR UPDATE;

    IF p_action = 'remove' THEN
        UPDATE matches
        SET is_featured = false,
            featured_rank = NULL,
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;

        PERFORM public.recompact_featured_ranks(v_match.championship_id);

    ELSIF p_action = 'feature' THEN
        IF v_match.status <> 'live' THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: Only active live matches can be featured';
        END IF;

        IF v_match.featured_rank IS NULL THEN
            SELECT COUNT(*) INTO v_count
            FROM matches
            WHERE championship_id = v_match.championship_id
              AND featured_rank IS NOT NULL
              AND status = 'live';

            IF v_count >= v_max THEN
                RAISE EXCEPTION 'LIMIT_REACHED: Maximum % featured matches allowed. Remove one or increase limit.', v_max;
            END IF;

            UPDATE matches
            SET is_featured = true,
                featured_rank = v_count + 1,
                featured_at = timezone('utc'::text, now()),
                featured_by = auth.uid(),
                version = version + 1,
                updated_at = timezone('utc'::text, now())
            WHERE id = p_match_id;
        END IF;

    ELSIF p_action = 'set_primary' THEN
        IF v_match.status <> 'live' THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: Only active live matches can be set as primary featured match';
        END IF;

        -- Safely reorder via temp table so partial unique index uq_matches_active_featured_rank never collides
        CREATE TEMP TABLE IF NOT EXISTS _tmp_feat_primary (
            match_id UUID,
            ord INT
        ) ON COMMIT DROP;
        TRUNCATE _tmp_feat_primary;

        INSERT INTO _tmp_feat_primary (match_id, ord)
        SELECT id, ROW_NUMBER() OVER (ORDER BY featured_rank ASC, featured_at ASC) + 1
        FROM matches
        WHERE championship_id = v_match.championship_id
          AND featured_rank IS NOT NULL
          AND status = 'live'
          AND id <> p_match_id;

        UPDATE matches
        SET featured_rank = NULL
        WHERE championship_id = v_match.championship_id
          AND featured_rank IS NOT NULL;

        UPDATE matches m
        SET featured_rank = CASE WHEN t.ord <= v_max THEN t.ord ELSE NULL END,
            is_featured = (t.ord <= v_max)
        FROM _tmp_feat_primary t
        WHERE m.id = t.match_id;

        UPDATE matches
        SET is_featured = true,
            featured_rank = 1,
            featured_at = timezone('utc'::text, now()),
            featured_by = auth.uid(),
            version = version + 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = p_match_id;

    ELSIF p_action IN ('move_up', 'move_down') THEN
        v_current_rank := v_match.featured_rank;
        IF v_current_rank IS NULL THEN
            RAISE EXCEPTION 'VALIDATION_FAILED: Match is not currently featured';
        END IF;

        v_swap_rank := CASE WHEN p_action = 'move_up' THEN v_current_rank - 1 ELSE v_current_rank + 1 END;
        SELECT id INTO v_swap_id
        FROM matches
        WHERE championship_id = v_match.championship_id
          AND featured_rank = v_swap_rank
        LIMIT 1;

        IF v_swap_id IS NOT NULL THEN
            UPDATE matches SET featured_rank = NULL WHERE id = p_match_id;
            UPDATE matches SET featured_rank = v_current_rank, version = version + 1 WHERE id = v_swap_id;
            UPDATE matches SET featured_rank = v_swap_rank, version = version + 1, updated_at = timezone('utc'::text, now()) WHERE id = p_match_id;
        END IF;

    ELSE
        RAISE EXCEPTION 'VALIDATION_FAILED: Unsupported featured action %', p_action;
    END IF;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'featured_match_update',
        'matches',
        p_match_id::text,
        jsonb_build_object('action', p_action)
    );

    RETURN jsonb_build_object('success', true, 'match_id', p_match_id, 'action', p_action);
END;
$$;

-- 5. Master Admin RPC: Configure Max Featured Slots
CREATE OR REPLACE FUNCTION public.rpc_set_featured_limit(
    p_championship_id UUID,
    p_max_featured INT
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

    IF p_max_featured < 1 OR p_max_featured > 10 THEN
        RAISE EXCEPTION 'VALIDATION_FAILED: Featured limit must be between 1 and 10';
    END IF;

    UPDATE championship
    SET max_featured_matches = p_max_featured,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_championship_id;

    PERFORM public.recompact_featured_ranks(p_championship_id);

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload)
    VALUES (
        auth.uid(),
        'update_featured_limit',
        'championship',
        p_championship_id::text,
        jsonb_build_object('max_featured_matches', p_max_featured)
    );

    RETURN jsonb_build_object('success', true, 'max_featured_matches', p_max_featured);
END;
$$;
