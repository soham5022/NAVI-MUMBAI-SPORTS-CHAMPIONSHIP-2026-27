-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 001: Initial Relational Database Schema
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Types
DO $$ BEGIN
    CREATE TYPE match_lifecycle_status AS ENUM (
        'scheduled', 'ready', 'live', 'paused', 'completed', 
        'postponed', 'cancelled', 'abandoned', 'walkover'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE official_role_type AS ENUM (
        'super_admin', 'referee', 'umpire', 'timekeeper', 'scorer'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE sport_family_type AS ENUM (
        'racquet', 'goal', 'cricket', 'combat-kabaddi', 'board', 'track-field', 'aquatics'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 1. Championship Table
CREATE TABLE IF NOT EXISTS championship (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    edition TEXT NOT NULL DEFAULT '2026-27',
    season TEXT NOT NULL DEFAULT 'Winter 2026-27',
    organizer_name TEXT NOT NULL DEFAULT 'Airoli Sports Association',
    organizer_short_name TEXT NOT NULL DEFAULT 'ASA',
    organizer_logo TEXT NOT NULL DEFAULT '/logos/asa.webp',
    management_name TEXT NOT NULL DEFAULT 'SPORTXTREME EVENTS',
    management_tagline TEXT NOT NULL DEFAULT 'THE PLAN BEHIND THE PLAY',
    management_logo TEXT NOT NULL DEFAULT '/logos/sportxtreme-events.jpg',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active', -- 'Upcoming', 'Active', 'Completed'
    registration_url TEXT NOT NULL DEFAULT 'https://registration.sportxtremeevents.com/navimumbai-2026',
    is_demo BOOLEAN NOT NULL DEFAULT false,
    is_published BOOLEAN NOT NULL DEFAULT true,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Participating Clubs Table (Strictly 4 Official Clubs)
CREATE TABLE IF NOT EXISTS clubs (
    id TEXT PRIMARY KEY, -- 'asa', 'nmsa', 'nerul-gymkhana', 'nmmg'
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    logo TEXT NOT NULL,
    founded_year INTEGER,
    home_locality TEXT NOT NULL,
    primary_color TEXT NOT NULL DEFAULT '#FF0000',
    accent_color TEXT NOT NULL DEFAULT '#141414',
    description TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Sports Table (14 Championship Sports)
CREATE TABLE IF NOT EXISTS sports (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    type sport_family_type NOT NULL,
    scoring_type TEXT NOT NULL, -- 'badminton', 'table_tennis', 'tennis', 'cricket', 'football', 'basketball', 'volleyball', 'kabaddi', 'kho_kho', 'throwball', 'chess', 'carrom', 'athletics_track', 'athletics_field', 'swimming'
    hero_image TEXT NOT NULL,
    thumbnail TEXT NOT NULL,
    icon_name TEXT NOT NULL,
    description TEXT NOT NULL,
    rules_summary TEXT NOT NULL,
    official_rule_book_url TEXT,
    default_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Sport Events / Categories Table
CREATE TABLE IF NOT EXISTS sport_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- e.g. "Men's Singles", "Under-17 Girls 100M"
    category_type TEXT NOT NULL DEFAULT 'individual', -- 'individual', 'doubles', 'team'
    gender TEXT NOT NULL DEFAULT 'Open', -- 'Men', 'Women', 'Mixed', 'Open'
    age_group TEXT NOT NULL DEFAULT 'Open', -- 'Open', 'Under-14', 'Under-17', 'Veterans 40+'
    participant_format TEXT NOT NULL DEFAULT '1v1', -- '1v1', 'multilane', 'team_vs_team'
    scoring_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    tournament_format TEXT NOT NULL DEFAULT 'Knockout', -- 'Knockout', 'League + Knockout', 'Heats & Finals'
    event_status TEXT NOT NULL DEFAULT 'Scheduled',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Venues Table
CREATE TABLE IF NOT EXISTS venues (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    locality TEXT NOT NULL,
    address TEXT NOT NULL,
    facilities TEXT[] NOT NULL DEFAULT '{}',
    court_pitch_count INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Profiles Table (Linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY, -- References auth.users(id)
    display_name TEXT NOT NULL,
    email TEXT,
    role official_role_type NOT NULL DEFAULT 'referee',
    certified_federation TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. Public Players Table (No PII Exposed)
CREATE TABLE IF NOT EXISTS players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_ref TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
    avatar_url TEXT,
    gender TEXT NOT NULL,
    age_category TEXT NOT NULL,
    is_public_visible BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Restricted Player Private Information (Zero Public Access)
CREATE TABLE IF NOT EXISTS player_private_info (
    player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
    full_legal_name TEXT NOT NULL,
    phone_number TEXT,
    email_address TEXT,
    date_of_birth DATE,
    id_proof_ref TEXT,
    emergency_contact_phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Player Registrations Table
CREATE TABLE IF NOT EXISTS player_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Confirmed',
    eligibility_verified BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_player_event_reg UNIQUE (player_id, event_id)
);

-- 10. Teams Table (Doubles pairs, relay teams, team sports)
CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
    captain_player_id UUID REFERENCES players(id) ON DELETE SET NULL,
    logo_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Team Members Table
CREATE TABLE IF NOT EXISTS team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    membership_status TEXT NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_team_member UNIQUE (team_id, player_id)
);

-- 12. Matches Table
CREATE TABLE IF NOT EXISTS matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_code TEXT NOT NULL UNIQUE, -- Human readable, e.g. "BAD-MS-SF-01"
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE RESTRICT,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE RESTRICT,
    court_number TEXT,
    round TEXT NOT NULL, -- 'Group Stage', 'Quarter-Final', 'Semi-Final', 'Final'
    scheduled_start TIMESTAMPTZ NOT NULL,
    actual_start TIMESTAMPTZ,
    actual_end TIMESTAMPTZ,
    status match_lifecycle_status NOT NULL DEFAULT 'scheduled',
    scoring_type TEXT NOT NULL,
    scoring_config_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    winner_participant_id TEXT,
    is_published BOOLEAN NOT NULL DEFAULT true,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. Match Participants Table
CREATE TABLE IF NOT EXISTS match_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    participant_id TEXT NOT NULL, -- Player UUID string or Team UUID string
    participant_name TEXT NOT NULL,
    club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
    is_team BOOLEAN NOT NULL DEFAULT false,
    position INTEGER NOT NULL DEFAULT 1, -- 1 for P1, 2 for P2, or lane/board #
    lane_number INTEGER,
    seed_number INTEGER,
    result_status TEXT, -- 'winner', 'loser', 'draw', 'dns', 'dnf', 'dq'
    final_rank INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_match_participant_slot UNIQUE (match_id, position)
);

-- 14. Match Assignments Table (1 active primary referee per match)
CREATE TABLE IF NOT EXISTS match_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    official_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES profiles(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. Authoritative Current Match Scores Table (One row per match)
CREATE TABLE IF NOT EXISTS match_scores (
    match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE CASCADE,
    score_state JSONB NOT NULL DEFAULT '{}'::jsonb,
    current_period TEXT,
    score_version INTEGER NOT NULL DEFAULT 1,
    timing_data JSONB NOT NULL DEFAULT '{}'::jsonb, -- authoritative clock timestamps
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 16. Score Events Table (Append-Only Audit Trail)
CREATE TABLE IF NOT EXISTS score_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    sequence_number INTEGER NOT NULL,
    event_type TEXT NOT NULL, -- 'point_added', 'score_undo', 'score_corrected', 'period_advanced', etc.
    participant_id TEXT,
    previous_score_state JSONB NOT NULL,
    new_score_state JSONB NOT NULL,
    updated_by UUID REFERENCES profiles(id),
    idempotency_key TEXT NOT NULL UNIQUE,
    correction_ref UUID REFERENCES score_events(id),
    correction_reason TEXT,
    event_timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 17. Match Results Table
CREATE TABLE IF NOT EXISTS match_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
    winner_participant_id TEXT,
    result_type TEXT NOT NULL, -- 'normal', 'tiebreak', 'draw', 'walkover', 'forfeit', 'abandoned'
    final_score TEXT NOT NULL,
    rankings JSONB NOT NULL DEFAULT '[]'::jsonb,
    verified_by UUID REFERENCES profiles(id),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 18. Standings Table
CREATE TABLE IF NOT EXISTS standings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
    gold_count INTEGER NOT NULL DEFAULT 0,
    silver_count INTEGER NOT NULL DEFAULT 0,
    bronze_count INTEGER NOT NULL DEFAULT 0,
    total_points INTEGER NOT NULL DEFAULT 0,
    rank INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_championship_club_standing UNIQUE (championship_id, club_id)
);

-- 19. Medals Table
CREATE TABLE IF NOT EXISTS medals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE RESTRICT,
    event_id UUID NOT NULL REFERENCES sport_events(id) ON DELETE RESTRICT,
    medal_type TEXT NOT NULL, -- 'gold', 'silver', 'bronze'
    recipient_type TEXT NOT NULL, -- 'player', 'team'
    recipient_id TEXT NOT NULL,
    club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE RESTRICT,
    awarded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_event_medal_rank UNIQUE (event_id, medal_type)
);

-- 20. Announcements Table
CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    championship_id UUID NOT NULL REFERENCES championship(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    badge_text TEXT NOT NULL DEFAULT 'OFFICIAL',
    is_urgent BOOLEAN NOT NULL DEFAULT false,
    is_published BOOLEAN NOT NULL DEFAULT true,
    published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 21. Rule Books Table
CREATE TABLE IF NOT EXISTS rule_books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    document_url TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT 'v1.0',
    file_size_text TEXT NOT NULL DEFAULT '1.4 MB',
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 22. Audit Logs Table (Privileged Access)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES profiles(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
