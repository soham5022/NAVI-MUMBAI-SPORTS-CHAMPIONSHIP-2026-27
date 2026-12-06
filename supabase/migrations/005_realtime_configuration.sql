-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 005: Supabase Realtime Publication Configuration
-- ============================================================================

-- Enable replication on key tables for full row images in realtime payloads
ALTER TABLE matches REPLICA IDENTITY FULL;
ALTER TABLE match_scores REPLICA IDENTITY FULL;
ALTER TABLE score_events REPLICA IDENTITY FULL;
ALTER TABLE match_results REPLICA IDENTITY FULL;
ALTER TABLE standings REPLICA IDENTITY FULL;

-- Add tables to the standard supabase_realtime publication
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE matches;
        ALTER PUBLICATION supabase_realtime ADD TABLE match_scores;
        ALTER PUBLICATION supabase_realtime ADD TABLE score_events;
        ALTER PUBLICATION supabase_realtime ADD TABLE match_results;
        ALTER PUBLICATION supabase_realtime ADD TABLE standings;
    END IF;
EXCEPTION WHEN others THEN
    -- Fallback if publication exists or is managed by Supabase UI
    null;
END $$;
