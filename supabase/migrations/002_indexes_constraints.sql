-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 002: Indexes and Integrity Constraints
-- ============================================================================

-- Fast lookup for published matches by status and sport
CREATE INDEX IF NOT EXISTS idx_matches_status_sport 
ON matches(status, sport_id) 
WHERE is_published = true;

-- Fast index for upcoming fixtures ordering
CREATE INDEX IF NOT EXISTS idx_matches_scheduled_start 
ON matches(scheduled_start ASC);

-- Fast lookup for match codes
CREATE INDEX IF NOT EXISTS idx_matches_code 
ON matches(match_code);

-- Single active score lookup per match
CREATE INDEX IF NOT EXISTS idx_match_scores_match_id 
ON match_scores(match_id);

-- Append-only score event sequence lookup for replay and undo
CREATE INDEX IF NOT EXISTS idx_score_events_match_seq 
ON score_events(match_id, sequence_number DESC);

-- Fast lookup of match participants
CREATE INDEX IF NOT EXISTS idx_match_participants_match_id 
ON match_participants(match_id);

CREATE INDEX IF NOT EXISTS idx_match_participants_participant_id 
ON match_participants(participant_id);

-- Fast lookup of active referee assignments
CREATE INDEX IF NOT EXISTS idx_match_assignments_active 
ON match_assignments(official_user_id, match_id) 
WHERE is_active = true;

-- Ensure only ONE active referee per match at a time
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_referee_per_match 
ON match_assignments(match_id) 
WHERE is_active = true;

-- Fast player lookups by club
CREATE INDEX IF NOT EXISTS idx_players_club_id 
ON players(club_id) 
WHERE is_active = true;

-- Fast sport event lookups
CREATE INDEX IF NOT EXISTS idx_sport_events_sport_id 
ON sport_events(sport_id);

-- Result lookups
CREATE INDEX IF NOT EXISTS idx_match_results_completed_at 
ON match_results(completed_at DESC);

-- Audit log lookups
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_entity 
ON audit_logs(actor_id, entity_type, entity_id);
