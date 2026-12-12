-- ============================================================================
-- SPORTXTREME EVENTS — Migration 014: Remove Temporary Completed & Upcoming Test Matches
-- Safely cleans up temporary test completed and scheduled/upcoming matches while
-- preserving live matches, user profiles, RBAC, immutability triggers, and Realtime.
-- ============================================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_immutable_score_events') THEN
        ALTER TABLE public.score_events DISABLE TRIGGER trg_immutable_score_events;
    END IF;
END $$;

DELETE FROM public.matches
WHERE id IN (
    'aaaaaaaa-0000-0000-0000-000000000101',
    '6cf0618c-de64-4827-9256-98fae99f5121',
    'f13a359b-eab4-41da-aac6-f63ee994bd5a'
)
OR match_code IN ('TST-BDM-LIVE-01', 'M-TTN-22', 'M-BDM-90');

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_immutable_score_events') THEN
        ALTER TABLE public.score_events ENABLE TRIGGER trg_immutable_score_events;
    END IF;
END $$;
