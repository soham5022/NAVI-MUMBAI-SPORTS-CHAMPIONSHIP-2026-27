// ============================================================================
// SPORTXTREME EVENTS — Supabase Database Types
// ============================================================================

export type MatchLifecycleStatus =
  | 'scheduled'
  | 'ready'
  | 'live'
  | 'paused'
  | 'completed'
  | 'postponed'
  | 'cancelled'
  | 'abandoned'
  | 'walkover';

export type OfficialRole =
  | 'super_admin'
  | 'admin'
  | 'chief_referee'
  | 'referee'
  | 'umpire'
  | 'timekeeper'
  | 'scorer';

export interface DatabaseProfile {
  id: string;
  display_name: string;
  email?: string;
  phone_number?: string;
  role: OfficialRole;
  certified_federation?: string;
  is_active: boolean;
  must_change_password?: boolean;
  created_at: string;
  updated_at: string;
}

export interface HeadUmpireTeamAssignment {
  id: string;
  head_umpire_user_id: string;
  umpire_user_id: string;
  sport_id: string;
  assigned_by?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DatabaseMatch {
  id: string;
  match_code: string;
  championship_id: string;
  sport_id: string;
  event_id: string;
  venue_id: string;
  court_number?: string;
  round: string;
  scheduled_start: string;
  actual_start?: string;
  actual_end?: string;
  status: MatchLifecycleStatus;
  scoring_type: string;
  scoring_config_snapshot: Record<string, unknown>;
  winner_participant_id?: string;
  is_published: boolean;
  is_featured?: boolean;
  featured_rank?: number | null;
  featured_at?: string | null;
  featured_by?: string | null;
  is_demo?: boolean;
  bracket_node_id?: string;
  next_match_id?: string;
  next_match_slot?: 1 | 2;
  result_type?: string;
  cancellation_reason?: string;
  requires_admin_review?: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface DatabaseMatchParticipant {
  id: string;
  match_id: string;
  participant_id: string;
  participant_name: string;
  club_id: string;
  is_team: boolean;
  position: number;
  lane_number?: number;
  seed_number?: number;
  result_status?: string;
  final_rank?: number;
}

export interface DatabaseMatchScore {
  match_id: string;
  score_state: Record<string, unknown>;
  current_period?: string;
  score_version: number;
  timing_data: {
    clock_started_at?: string;
    elapsed_seconds?: number;
    is_running?: boolean;
    period?: string;
  };
  updated_by?: string;
  updated_at: string;
}

export interface DatabaseScoreEvent {
  id: string;
  match_id: string;
  sequence_number: number;
  event_type: string;
  participant_id?: string;
  previous_score_state: Record<string, unknown>;
  new_score_state: Record<string, unknown>;
  updated_by?: string;
  idempotency_key: string;
  correction_ref?: string;
  correction_reason?: string;
  event_timestamp: string;
}

export interface DatabaseMatchResult {
  id: string;
  match_id: string;
  winner_participant_id?: string;
  result_type: string;
  final_score: string;
  rankings: Array<{
    participant_id: string;
    rank: number;
    scoreOrTime: string;
  }>;
  verified_by?: string;
  completed_at: string;
}

export interface DatabaseMatchAssignment {
  id: string;
  match_id: string;
  official_user_id: string;
  assigned_by?: string;
  is_active: boolean;
  assigned_at: string;
}

export interface UmpireSportAssignment {
  id: string;
  official_user_id: string;
  sport_id: string;
  assigned_by?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UmpireCategoryAssignment {
  id: string;
  official_user_id: string;
  sport_id: string;
  event_id: string;
  assigned_by?: string;
  is_active: boolean;
  created_at: string;
}

export interface DatabaseKnockoutBracket {
  id: string;
  championship_id: string;
  sport_id: string;
  event_id: string;
  bracket_mode: 'seeded' | 'random' | 'manual';
  status: 'draft' | 'active' | 'completed';
  rounds_count: number;
  champion_participant_id?: string;
  bracket_snapshot: Record<string, unknown>;
  is_published: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface DatabaseTournamentProgression {
  id: string;
  bracket_id: string;
  source_match_id: string;
  target_match_id: string;
  target_slot: 1 | 2;
  advanced_participant_id?: string;
  advanced_at?: string;
  verified_by?: string;
}

export interface DatabaseAuditLog {
  id: string;
  actor_id?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  payload: Record<string, unknown>;
  created_at: string;
}
