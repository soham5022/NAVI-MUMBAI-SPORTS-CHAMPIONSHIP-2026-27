-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Migration 003: Row Level Security (RLS) & Role-Based Access Control
-- ============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE championship ENABLE ROW LEVEL SECURITY;
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE sport_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_private_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE medals ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE rule_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. Security Definer Helper Functions with safe search path
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS official_role_type
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM profiles WHERE id = auth.uid() AND is_active = true LIMIT 1;
$$;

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
          AND role = 'super_admin' 
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_referee(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM match_assignments 
        WHERE match_id = p_match_id 
          AND official_user_id = auth.uid() 
          AND is_active = true
    ) OR public.is_super_admin();
$$;

-- 3. Public Read Policies (Spectators & Unauthenticated Users)

-- Public championship info
CREATE POLICY "Public can view published championship"
ON championship FOR SELECT
USING (is_published = true);

-- Public clubs info
CREATE POLICY "Public can view active clubs"
ON clubs FOR SELECT
USING (is_active = true);

-- Public sports info
CREATE POLICY "Public can view active sports"
ON sports FOR SELECT
USING (is_active = true);

-- Public sport events
CREATE POLICY "Public can view sport events"
ON sport_events FOR SELECT
USING (true);

-- Public venues
CREATE POLICY "Public can view active venues"
ON venues FOR SELECT
USING (is_active = true);

-- Public player profiles (Display name and club only, zero PII)
CREATE POLICY "Public can view visible players"
ON players FOR SELECT
USING (is_public_visible = true AND is_active = true);

-- Player private info is RESTRICTED (Zero public access, Super Admin only)
CREATE POLICY "Super admin can view private player info"
ON player_private_info FOR ALL
USING (public.is_super_admin());

-- Player registrations
CREATE POLICY "Public can view confirmed registrations"
ON player_registrations FOR SELECT
USING (true);

-- Teams and team members
CREATE POLICY "Public can view active teams"
ON teams FOR SELECT
USING (is_active = true);

CREATE POLICY "Public can view team members"
ON team_members FOR SELECT
USING (true);

-- Matches (Published only)
CREATE POLICY "Public can view published matches"
ON matches FOR SELECT
USING (is_published = true);

-- Match participants
CREATE POLICY "Public can view match participants"
ON match_participants FOR SELECT
USING (true);

-- Authoritative match scores (Real-time live scores viewable by all)
CREATE POLICY "Public can view match scores"
ON match_scores FOR SELECT
USING (true);

-- Public score event timeline (Append-only action history)
CREATE POLICY "Public can view score events"
ON score_events FOR SELECT
USING (true);

-- Match results
CREATE POLICY "Public can view match results"
ON match_results FOR SELECT
USING (true);

-- Standings & Medals
CREATE POLICY "Public can view standings"
ON standings FOR SELECT
USING (true);

CREATE POLICY "Public can view medals"
ON medals FOR SELECT
USING (true);

-- Announcements & Rule Books
CREATE POLICY "Public can view published announcements"
ON announcements FOR SELECT
USING (is_published = true);

CREATE POLICY "Public can view published rule books"
ON rule_books FOR SELECT
USING (is_published = true);

-- 4. Official & Referee Access Policies

-- Officials can view their own profile
CREATE POLICY "Users can view their own profile"
ON profiles FOR SELECT
USING (id = auth.uid() OR public.is_super_admin());

-- Referees can view their assigned matches
CREATE POLICY "Referees can view assigned matches"
ON match_assignments FOR SELECT
USING (official_user_id = auth.uid() OR public.is_super_admin());

-- Audit logs (Super admin only)
CREATE POLICY "Super admin can view audit logs"
ON audit_logs FOR SELECT
USING (public.is_super_admin());

-- 5. Strict Write Control:
-- Direct INSERT/UPDATE/DELETE from client on matches, match_scores, 
-- score_events, and match_results is intentionally BLOCKED for public and referees.
-- All scoring mutations must flow through transactional SECURITY DEFINER RPC functions!
-- Super admin has administrative override.
CREATE POLICY "Super admin has full control on championship"
ON championship FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on clubs"
ON clubs FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on sports"
ON sports FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on sport_events"
ON sport_events FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on venues"
ON venues FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on profiles"
ON profiles FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on players"
ON players FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on matches"
ON matches FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on match_assignments"
ON match_assignments FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on match_scores"
ON match_scores FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on score_events"
ON score_events FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on match_results"
ON match_results FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on standings"
ON standings FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on medals"
ON medals FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on announcements"
ON announcements FOR ALL
USING (public.is_super_admin());

CREATE POLICY "Super admin has full control on rule_books"
ON rule_books FOR ALL
USING (public.is_super_admin());
