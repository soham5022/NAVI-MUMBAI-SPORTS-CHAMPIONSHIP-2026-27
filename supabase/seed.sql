-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- Seed Script: Development & Demonstration Seed Data
-- ============================================================================

-- 1. Championship
INSERT INTO championship (
    id, name, edition, season, organizer_name, organizer_short_name, organizer_logo,
    management_name, management_tagline, management_logo, start_date, end_date,
    status, registration_url, is_demo, is_published
) VALUES (
    'c1000000-0000-0000-0000-000000000001',
    'Navi Mumbai Inter Club Sports Championship 2026–27',
    '2026–27',
    'Winter 2026–27',
    'Airoli Sports Association',
    'ASA',
    '/logos/asa.webp',
    'SPORTXTREME EVENTS',
    'THE PLAN BEHIND THE PLAY',
    '/logos/sportxtreme-events.jpg',
    '2026-12-15',
    '2026-12-28',
    'Active',
    'https://registration.sportxtremeevents.com/navimumbai-2026',
    true,
    true
) ON CONFLICT (id) DO NOTHING;

-- 2. Participating Clubs (Strictly 4 Official Clubs)
INSERT INTO clubs (id, name, short_name, code, logo, founded_year, home_locality, primary_color, accent_color, description)
VALUES 
(
    'asa',
    'Airoli Sports Association',
    'ASA',
    'ASA',
    '/logos/asa.webp',
    1998,
    'Airoli, Sector 8',
    '#FB0102',
    '#141414',
    'The premier sports institution of Airoli and official host of the 2026-27 championship.'
),
(
    'nmsa',
    'Navi Mumbai Sports Association',
    'NMSA',
    'NMSA',
    '/logos/nmsa.webp',
    1982,
    'Vashi, Sector 1A',
    '#0055A5',
    '#FFCC00',
    'One of Navi Mumbai''s oldest sports institutions with an Olympic-standard multisport complex.'
),
(
    'nerul-gymkhana',
    'Nerul Gymkhana',
    'NG',
    'NG',
    '/logos/nerul-gymkhana.webp',
    1995,
    'Nerul, Sector 28',
    '#1B5E20',
    '#D4AF37',
    'A hub of athletic excellence in Nerul offering professional facilities and coaching academies.'
),
(
    'nmmg',
    'Navi Mumbai Merchant''s Gymkhana',
    'NMMG',
    'NMMG',
    '/logos/nmmg.webp',
    2001,
    'Sanpada, Sector 14',
    '#B71C1C',
    '#F57F17',
    'Prominent sports community committed to developing top-tier sportsmanship and competitive talent.'
)
ON CONFLICT (id) DO NOTHING;

-- 3. 14 Championship Sports
INSERT INTO sports (id, name, slug, code, type, scoring_type, hero_image, thumbnail, icon_name, description, rules_summary)
VALUES
('badminton', 'Badminton', 'badminton', 'BDM', 'racquet', 'badminton', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=400&q=80', 'Activity', 'Fast-paced singles and doubles badminton tournaments across 22 categories.', 'BWF standard rules. Best of 3 sets to 21 points with win-by-two condition up to 30. Reporting 15-30m early.'),
('chess', 'Chess', 'chess', 'CHS', 'board', 'chess', 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=400&q=80', 'Activity', 'FIDE Rapid Chess tournament across 4 categories.', '15 minutes + 10 seconds increment per move. Swiss system 7 rounds.'),
('table-tennis', 'Table Tennis', 'table-tennis', 'TT', 'racquet', 'table_tennis', 'https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=400&q=80', 'Activity', 'High-speed table tennis singles and doubles across 18 categories.', 'ITTF standard. Best of 5 games to 11 points, deuce requires a 2-point lead.'),
('carrom', 'Carrom', 'carrom', 'CRM', 'board', 'carrom', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80', 'Activity', 'Competitive inter-club carrom championship across 5 categories.', 'AICF rules: 8 boards or 25 points. Queen carries 3 points with mandatory cover.'),
('swimming', 'Swimming', 'swimming', 'SWM', 'aquatics', 'swimming', 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?auto=format&fit=crop&w=400&q=80', 'Activity', 'Olympic-pool competitive swimming championship across 24 events.', 'FINA regulations. Electronic touchpads and lane timekeeper records.'),
('leather-cricket', 'Leather Ball Cricket', 'leather-cricket', 'LCK', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1531415074868-036b1c57e329?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1531415074868-036b1c57e329?auto=format&fit=crop&w=400&q=80', 'Activity', 'Premier leather ball cricket competition for Men Open.', 'MCA / BCCI standard limited overs rules.'),
('tennis-cricket', 'Tennis Ball Cricket (Men)', 'tennis-cricket', 'TCK', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=400&q=80', 'Activity', 'High-energy tennis ball cricket competition for Men Open.', 'Overarm bowling, limited overs format.'),
('football', 'Football (7-a-side)', 'football', 'FTB', 'goal', 'football', 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=400&q=80', 'Activity', 'High-intensity 7-a-side football tournament on turf.', 'FIFA 7s rules. Rolling substitutions.'),
('squash', 'Squash', 'squash', 'SQS', 'racquet', 'squash', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=400&q=80', 'Activity', 'Professional glass-court squash championship across 12 categories.', 'WSF PARS 11 scoring. Best of 5 games, win by 2.'),
('crossfit', 'CrossFit', 'crossfit', 'CFT', 'fitness', 'crossfit', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=400&q=80', 'Activity', 'Elite functional fitness championship across RX, Competitive & Scaled divisions.', 'WOD workouts judged on time, reps or max load with point-table ranking.'),
('billiards-snooker', 'Billiards & Snooker', 'billiards-snooker', 'CUE', 'cue_sports', 'cue_sports', 'https://images.unsplash.com/photo-1577741314755-048d8525d31e?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1577741314755-048d8525d31e?auto=format&fit=crop&w=400&q=80', 'Activity', 'Championship cue sports in dedicated arena.', 'WPBSA rules. Best of frames with break tracking.'),
('lawn-tennis', 'Lawn Tennis', 'lawn-tennis', 'TEN', 'racquet', 'tennis', 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=400&q=80', 'Activity', 'Championship lawn tennis matches on hard courts across 6 categories.', 'ITF rules. Standard 15-30-40 deuce, best of 3 sets.'),
('pickleball', 'Pickleball', 'pickleball', 'PB', 'racquet', 'pickleball', 'https://images.unsplash.com/photo-1628891890467-b79f2c8ba9dc?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1628891890467-b79f2c8ba9dc?auto=format&fit=crop&w=400&q=80', 'Activity', 'Exciting pickleball singles and doubles competition across 4 categories.', 'USAPA rules. Games to 11 win by 2, best of 3 games.'),
('ladies-turf-cricket', 'Ladies Turf Cricket', 'ladies-turf-cricket', 'LTC', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=400&q=80', 'Activity', 'Exclusively for Women Open category on enclosed box turf.', '6 overs per side, turf rules.')
ON CONFLICT (id) DO NOTHING;

-- 4. Venues (Official Championship Venues)
INSERT INTO venues (id, name, locality, address, facilities, court_pitch_count)
VALUES
('venue-asa-airoli', 'Airoli Sports Association', 'Airoli, Sector 8', 'Plot 4, Sector 8, Airoli, Navi Mumbai 400708', ARRAY['Indoor Badminton Hall', 'Table Tennis Arena', 'Squash Courts', 'Billiards Room', 'Fitness Arena'], 10),
('venue-nmsa-vashi', 'Navi Mumbai Sports Association', 'Vashi, Sector 1A', 'Near Vashi Railway Station, Sector 1A, Vashi, Navi Mumbai 400703', ARRAY['Pickleball Courts', 'Hard Tennis Courts', 'FIFA Turf Pitch', 'Box Cricket Turf'], 8),
('venue-merchant-sanpada', 'Navi Mumbai Merchant''s Gymkhana', 'Sanpada, Sector 14', 'Sector 14, Sanpada, Navi Mumbai 400705', ARRAY['Grand Masters Chess Hall', 'Carrom Arena', 'Pavilion'], 6),
('venue-nerul-gymkhana', 'Nerul Gymkhana', 'Nerul, Sector 28', 'Sector 28, Nerul West, Navi Mumbai 400706', ARRAY['Olympic 50m Swimming Pool', 'Aquatics Centre', 'Spectator Pavilion'], 8),
('venue-cricket-tba', 'Championship Ground TBA', 'Navi Mumbai', 'Main Pavilion Grounds, Navi Mumbai', ARRAY['Turf Cricket Wickets', 'Practice Nets'], 4)
ON CONFLICT (id) DO NOTHING;

-- 5. Demonstration Referees & Officials
INSERT INTO profiles (id, display_name, email, role, certified_federation)
VALUES
('00000000-0000-0000-0000-000000000001', 'Rajesh Shinde', 'referee.shinde@sportxtremeevents.com', 'referee', 'Badminton & Tennis Federation'),
('00000000-0000-0000-0000-000000000002', 'Amit Patil', 'referee.patil@sportxtremeevents.com', 'referee', 'Maharashtra Cricket & Football Association'),
('00000000-0000-0000-0000-000000000003', 'Pooja Kadam', 'official.kadam@sportxtremeevents.com', 'timekeeper', 'Athletics & Aquatics Federation of India'),
('00000000-0000-0000-0000-000000000004', 'Vikram Naik', 'umpire.naik@sportxtremeevents.com', 'umpire', 'State Table Tennis & Chess Association'),
('00000000-0000-0000-0000-000000000099', 'Super Administrator', 'superadmin@sportxtremeevents.com', 'super_admin', 'SPORTXTREME Technical Committee')
ON CONFLICT (id) DO NOTHING;

-- 6. Phase 3 Sport Permissions for Seeded Officials
-- Passwords are NEVER stored in SQL seeds; link profiles after creating users in Supabase Auth.
INSERT INTO umpire_sport_assignments (official_user_id, sport_id, assigned_by, is_active)
VALUES
('00000000-0000-0000-0000-000000000001', 'badminton', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000001', 'squash', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000001', 'lawn-tennis', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000002', 'leather-cricket', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000002', 'tennis-cricket', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000002', 'ladies-turf-cricket', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000002', 'football', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000003', 'swimming', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000003', 'crossfit', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000004', 'table-tennis', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000004', 'pickleball', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000004', 'chess', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000004', 'carrom', '00000000-0000-0000-0000-000000000099', true),
('00000000-0000-0000-0000-000000000004', 'billiards-snooker', '00000000-0000-0000-0000-000000000099', true)
ON CONFLICT (official_user_id, sport_id) DO NOTHING;
