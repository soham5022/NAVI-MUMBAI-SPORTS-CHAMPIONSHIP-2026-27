-- ============================================================================
-- SPORTXTREME EVENTS — NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026-27
-- TEST / DEVELOPMENT Environment Seed (Includes 14 Sports + 113 Categories + Fictional Test Data)
-- ============================================================================

-- 1. Championship Metadata (TBA dates/registration until organizer sign-off)
INSERT INTO championship (
    id, name, edition, season, organizer_name, organizer_short_name, organizer_logo,
    management_name, management_tagline, management_logo, start_date, end_date,
    display_dates, status, registration_url, is_demo, is_published
) VALUES (
    'c1000000-0000-0000-0000-000000000001',
    'NAVI MUMBAI SPORTS CHAMPIONSHIP 2026–27',
    '2026–27',
    '2026–27 Edition',
    'Airoli Sports Association',
    'ASA',
    '',
    'SPORTXTREME EVENTS',
    'THE PLAN BEHIND THE PLAY',
    '/logos/sportxtreme-events.jpg',
    NULL,
    NULL,
    'Dates To Be Announced',
    'Upcoming',
    '',
    false,
    true
) ON CONFLICT (id) DO NOTHING;

-- 2. Participating Clubs (Strictly 4 Affiliated Clubs)
INSERT INTO clubs (id, name, short_name, code, logo, founded_year, home_locality, primary_color, accent_color, description)
VALUES
('asa', 'Airoli Sports Association', 'ASA', 'ASA', '', 1998, 'Airoli, Sector 8', '#FB0102', '#141414', 'Affiliated host club in Airoli governing certified indoor arenas and multi-sport facilities.'),
('nmsa', 'Navi Mumbai Sports Association', 'NMSA', 'NMSA', '', 1982, 'Vashi, Sector 1A', '#0055A5', '#FFCC00', 'Affiliated multi-sport association hosting tennis, pickleball, football, and turf cricket venues in Vashi.'),
('nerul-gymkhana', 'Nerul Gymkhana', 'NG', 'NG', '', 1995, 'Nerul, Sector 28', '#1B5E20', '#D4AF37', 'Affiliated sports hub in Nerul hosting the Olympic 50m aquatics pool and athletics facilities.'),
('nmmg', 'Navi Mumbai Merchant''s Gymkhana', 'NMMG', 'NMMG', '', 2001, 'Sanpada, Sector 14', '#B71C1C', '#F57F17', 'Affiliated gymkhana in Sanpada hosting championship chess and carrom halls.')
ON CONFLICT (id) DO NOTHING;

-- 3. 14 Championship Sports
INSERT INTO sports (id, name, slug, code, type, scoring_type, hero_image, thumbnail, icon_name, description, rules_summary)
VALUES
('badminton', 'Badminton', 'badminton', 'BDM', 'racquet', 'racquet', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=600&auto=format&fit=crop', 'Activity', 'Fast-paced indoor racquet sport contested across 22 Singles, Doubles and Mixed categories.', 'BWF standard rally point scoring. Early rounds 21 points; Finals Best of 3 sets.'),
('chess', 'Chess', 'chess', 'CHS', 'board', 'chess', 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?q=80&w=600&auto=format&fit=crop', 'Crown', 'FIDE Rapid Chess tournament across 4 official categories.', 'Swiss System / Knockout rapid format. Arbitrator decision final.'),
('table-tennis', 'Table Tennis', 'table-tennis', 'TTN', 'racquet', 'racquet', 'https://images.unsplash.com/photo-1534158914592-062992fbe900?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1534158914592-062992fbe900?q=80&w=600&auto=format&fit=crop', 'CircleDot', 'High-speed table tennis across 18 official categories.', 'ITTF / TTFI rules: Best of 5 games to 11 points; Finals Best of 7.'),
('carrom', 'Carrom', 'carrom', 'CAR', 'board', 'carrom', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop', 'LayoutGrid', 'Inter-club carrom competition across 5 official categories.', 'Best of 3 boards under Indian Carrom Federation guidelines.'),
('swimming', 'Swimming', 'swimming', 'SWM', 'aquatics', 'timed_event', 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?q=80&w=600&auto=format&fit=crop', 'Waves', 'Competitive 50m swimming championship across 24 individual and relay events.', 'Electronic touchpad timing with FINA standard start/turn verification.'),
('leather-cricket', 'Leather Cricket', 'leather-cricket', 'LCRI', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=600&auto=format&fit=crop', 'ShieldAlert', 'Full-pitch leather ball cricket championship for affiliated men squads.', 'T10 / limited overs format with Super Over tiebreaker.'),
('tennis-cricket', 'Tennis Cricket', 'tennis-cricket', 'TCRI', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=600&auto=format&fit=crop', 'Flame', 'High-octane 6-over tennis ball cricket competition on turf grounds.', '6 overs per side with Power Play and knockout elimination.'),
('football', 'Football', 'football', 'FTB', 'goal', 'goal', 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=600&auto=format&fit=crop', 'Trophy', '7-a-side turf football championship with rolling substitutions.', 'Two halves with immediate penalty shootout tiebreak in knockout rounds.'),
('squash', 'Squash', 'squash', 'SQH', 'racquet', 'racquet', 'https://images.unsplash.com/photo-1558365849-6ebd8b0454b2?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1558365849-6ebd8b0454b2?q=80&w=600&auto=format&fit=crop', 'Zap', 'Glass-court squash championship across 12 categories under SRFI/PSA rules.', 'PAR 11 Best of 5 games (55+ Veterans Best of 3).'),
('crossfit', 'CrossFit', 'crossfit', 'CRF', 'fitness_crossfit', 'performance_ranking', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=600&auto=format&fit=crop', 'Dumbbell', 'Functional fitness championship across 12 RX, Competitive & Scaled divisions.', 'Cumulative WOD points leading to Final Fitness Gauntlet.'),
('billiards-snooker', 'Billiards / Snooker', 'billiards-snooker', 'SNK', 'cue_sports', 'cue_sports', 'https://images.unsplash.com/photo-1588497859490-85d1c17db96d?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1588497859490-85d1c17db96d?q=80&w=600&auto=format&fit=crop', 'Disc', 'Precision cue sports championship across Men Open and Women Open.', 'Frame-based scoring with highest break tracking.'),
('lawn-tennis', 'Lawn Tennis', 'lawn-tennis', 'TEN', 'tennis', 'tennis', 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?q=80&w=600&auto=format&fit=crop', 'Disc', 'Championship hard-court lawn tennis across 6 Junior & Open categories.', 'ITF/AITA set scoring with tiebreak protocols.'),
('pickleball', 'Pickleball', 'pickleball', 'PCK', 'pickleball', 'pickleball', 'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?q=80&w=600&auto=format&fit=crop', 'Sparkles', 'Paddle sport championship across 4 Open Singles & Doubles categories.', 'Games to 11 points win by 2 under AIPA/IPF rules.'),
('ladies-turf-cricket', 'Ladies Turf Cricket', 'ladies-turf-cricket', 'WTCRI', 'cricket', 'cricket', 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?q=80&w=1600&auto=format&fit=crop', 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?q=80&w=600&auto=format&fit=crop', 'Award', 'Women championship cricket played on enclosed turf grounds.', 'Limited overs turf format advancing top squads to knockout finals.')
ON CONFLICT (id) DO NOTHING;

-- 4. All 113 Official Sport Event Categories
INSERT INTO sport_events (id, championship_id, sport_id, code, name, category_type, gender, age_group, participant_format, tournament_format)
VALUES
('e1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-01', 'Men''s Singles Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-02', 'Men''s Doubles Open', 'doubles', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-03', 'Men''s Singles 35+', 'individual', 'Men', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-04', 'Men''s Doubles 35+', 'doubles', 'Men', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000005', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-05', 'Men''s Singles 45+', 'individual', 'Men', '45+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000006', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-06', 'Men''s Doubles 45+', 'doubles', 'Men', '45+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000007', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-07', 'Women''s Singles Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000008', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-08', 'Women''s Doubles Open', 'doubles', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000009', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-09', 'Women''s Singles 35+', 'individual', 'Women', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000010', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-10', 'Women''s Doubles 35+', 'doubles', 'Women', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000011', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-11', 'Mixed Doubles Open', 'doubles', 'Mixed', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000012', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-12', 'Mixed Doubles 35+', 'doubles', 'Mixed', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000013', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-13', 'Boys Singles U11', 'individual', 'Men', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000014', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-14', 'Boys Singles U15', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000015', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-15', 'Boys Singles U19', 'individual', 'Men', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000016', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-16', 'Girls Singles U11', 'individual', 'Women', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000017', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-17', 'Girls Singles U15', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000018', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-18', 'Girls Singles U19', 'individual', 'Women', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000019', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-19', 'Boys Doubles U15', 'doubles', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000020', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-20', 'Boys Doubles U19', 'doubles', 'Men', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000021', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-21', 'Girls Doubles U15', 'doubles', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000022', 'c1000000-0000-0000-0000-000000000001', 'badminton', 'cat-badm-22', 'Girls Doubles U19', 'doubles', 'Women', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000023', 'c1000000-0000-0000-0000-000000000001', 'chess', 'cat-chs-01', 'Men''s Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000024', 'c1000000-0000-0000-0000-000000000001', 'chess', 'cat-chs-02', 'Women''s Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000025', 'c1000000-0000-0000-0000-000000000001', 'chess', 'cat-chs-03', 'U15 Boys', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000026', 'c1000000-0000-0000-0000-000000000001', 'chess', 'cat-chs-04', 'U15 Girls', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000027', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-01', 'Men''s Singles Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000028', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-02', 'Men''s Doubles Open', 'doubles', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000029', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-03', 'Men''s Singles 35+', 'individual', 'Men', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000030', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-04', 'Men''s Doubles 35+', 'doubles', 'Men', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000031', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-05', 'Men''s Singles 45+', 'individual', 'Men', '45+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000032', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-06', 'Men''s Doubles 45+', 'doubles', 'Men', '45+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000033', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-07', 'Women''s Singles Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000034', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-08', 'Women''s Doubles Open', 'doubles', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000035', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-09', 'Women''s Singles 35+', 'individual', 'Women', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000036', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-10', 'Women''s Doubles 35+', 'doubles', 'Women', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000037', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-11', 'Mixed Doubles Open', 'doubles', 'Mixed', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000038', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-12', 'Mixed Doubles 35+', 'doubles', 'Mixed', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000039', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-13', 'Boys Singles U11', 'individual', 'Men', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000040', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-14', 'Boys Singles U15', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000041', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-15', 'Boys Singles U19', 'individual', 'Men', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000042', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-16', 'Girls Singles U11', 'individual', 'Women', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000043', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-17', 'Girls Singles U15', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000044', 'c1000000-0000-0000-0000-000000000001', 'table-tennis', 'cat-tt-18', 'Girls Singles U19', 'individual', 'Women', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000045', 'c1000000-0000-0000-0000-000000000001', 'carrom', 'cat-car-01', 'Men''s Singles Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000046', 'c1000000-0000-0000-0000-000000000001', 'carrom', 'cat-car-02', 'Men''s Doubles Open', 'doubles', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000047', 'c1000000-0000-0000-0000-000000000001', 'carrom', 'cat-car-03', 'Women''s Singles Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000048', 'c1000000-0000-0000-0000-000000000001', 'carrom', 'cat-car-04', 'U15 Boys', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000049', 'c1000000-0000-0000-0000-000000000001', 'carrom', 'cat-car-05', 'U15 Girls', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000050', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-01', 'Boys U-11', 'individual', 'Men', 'U11', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000051', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-02', 'Boys U-13', 'individual', 'Men', 'U13', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000052', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-03', 'Boys U-15', 'individual', 'Men', 'U15', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000053', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-04', 'Boys U-17', 'individual', 'Men', 'U17', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000054', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-05', 'Boys U-19', 'individual', 'Men', 'U19', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000055', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-06', 'Girls U-11', 'individual', 'Women', 'U11', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000056', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-07', 'Girls U-13', 'individual', 'Women', 'U13', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000057', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-08', 'Girls U-15', 'individual', 'Women', 'U15', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000058', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-09', 'Girls U-17', 'individual', 'Women', 'U17', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000059', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-10', 'Girls U-19', 'individual', 'Women', 'U19', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000060', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-11', 'Men''s Open', 'individual', 'Men', 'Open', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000061', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-12', 'Men''s 35+', 'individual', 'Men', '35+', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000062', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-13', 'Men''s 45+', 'individual', 'Men', '45+', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000063', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-14', 'Women''s Open', 'individual', 'Women', 'Open', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000064', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-15', 'Women''s 35+', 'individual', 'Women', '35+', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000065', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-16', 'Women''s 45+', 'individual', 'Women', '45+', '1v1', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000066', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-17', 'Medley Relay 4×50 mtrs (Boys)', 'relay', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000067', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-18', 'Medley Relay 4×50 mtrs (Girls)', 'relay', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000068', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-19', 'Medley Relay 4×50 mtrs (Men)', 'relay', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000069', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-20', 'Medley Relay 4×50 mtrs (Women)', 'relay', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000070', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-21', 'Freestyle Relay 4×50 mtrs (Boys)', 'relay', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000071', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-22', 'Freestyle Relay 4×50 mtrs (Girls)', 'relay', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000072', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-23', 'Freestyle Relay 4×50 mtrs (Men)', 'relay', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000073', 'c1000000-0000-0000-0000-000000000001', 'swimming', 'cat-swm-24', 'Freestyle Relay 4×50 mtrs (Women)', 'relay', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000074', 'c1000000-0000-0000-0000-000000000001', 'leather-cricket', 'cat-lcri-01', 'Men''s – Open category', 'team', 'Men', 'Open', 'team_vs_team', 'Knockout'),
('e1000000-0000-0000-0000-000000000075', 'c1000000-0000-0000-0000-000000000001', 'tennis-cricket', 'cat-tcri-01', 'Men''s – Open category', 'team', 'Men', 'Open', 'team_vs_team', 'Knockout'),
('e1000000-0000-0000-0000-000000000076', 'c1000000-0000-0000-0000-000000000001', 'football', 'cat-ftb-01', 'Open', 'team', 'Open', 'Open', 'team_vs_team', 'Knockout'),
('e1000000-0000-0000-0000-000000000077', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-01', 'Men''s Singles Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000078', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-02', 'Men''s Singles 35+', 'individual', 'Men', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000079', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-03', 'Men''s Singles 45+', 'individual', 'Men', '45+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000080', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-04', 'Men''s Singles 55+', 'individual', 'Men', '55+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000081', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-05', 'Women''s Singles Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000082', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-06', 'Women''s Singles 35+', 'individual', 'Women', '35+', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000083', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-07', 'Boys Singles U11', 'individual', 'Men', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000084', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-08', 'Boys Singles U15', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000085', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-09', 'Boys Singles U19', 'individual', 'Men', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000086', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-10', 'Girls Singles U11', 'individual', 'Women', 'U11', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000087', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-11', 'Girls Singles U15', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000088', 'c1000000-0000-0000-0000-000000000001', 'squash', 'cat-sqh-12', 'Girls Singles U19', 'individual', 'Women', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000089', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-01', 'Men''s Open RX', 'multi_participant', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000090', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-02', 'Men''s Open Competitive', 'multi_participant', 'Men', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000091', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-03', 'Women''s Open RX', 'multi_participant', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000092', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-04', 'Women''s Open Competitive', 'multi_participant', 'Women', 'Open', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000093', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-05', 'Men''s 35+ Scaled', 'multi_participant', 'Men', '35+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000094', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-06', 'Men''s 35+ Competitive', 'multi_participant', 'Men', '35+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000095', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-07', 'Women''s 35+ Scaled', 'multi_participant', 'Women', '35+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000096', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-08', 'Women''s 35+ Competitive', 'multi_participant', 'Women', '35+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000097', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-09', 'Men''s 45+ Scaled', 'multi_participant', 'Men', '45+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000098', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-10', 'Men''s 45+ Competitive', 'multi_participant', 'Men', '45+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000099', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-11', 'Women''s 45+ Scaled', 'multi_participant', 'Women', '45+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000100', 'c1000000-0000-0000-0000-000000000001', 'crossfit', 'cat-crf-12', 'Women''s 45+ Competitive', 'multi_participant', 'Women', '45+', 'multilane', 'Heats & Finals'),
('e1000000-0000-0000-0000-000000000101', 'c1000000-0000-0000-0000-000000000001', 'billiards-snooker', 'cat-snk-01', 'Men''s Singles Open', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000102', 'c1000000-0000-0000-0000-000000000001', 'billiards-snooker', 'cat-snk-02', 'Women''s Open', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000103', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-01', 'Boys Singles U15', 'individual', 'Men', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000104', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-02', 'Girls Singles U15', 'individual', 'Women', 'U15', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000105', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-03', 'Boys Singles U19', 'individual', 'Men', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000106', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-04', 'Girls Singles U19', 'individual', 'Women', 'U19', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000107', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-05', 'Men''s Open Singles', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000108', 'c1000000-0000-0000-0000-000000000001', 'lawn-tennis', 'cat-ten-06', 'Women''s Open Singles', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000109', 'c1000000-0000-0000-0000-000000000001', 'pickleball', 'cat-pck-01', 'Men''s Open Singles', 'individual', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000110', 'c1000000-0000-0000-0000-000000000001', 'pickleball', 'cat-pck-02', 'Men''s Open Doubles', 'doubles', 'Men', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000111', 'c1000000-0000-0000-0000-000000000001', 'pickleball', 'cat-pck-03', 'Women''s Open Singles', 'individual', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000112', 'c1000000-0000-0000-0000-000000000001', 'pickleball', 'cat-pck-04', 'Women''s Open Doubles', 'doubles', 'Women', 'Open', '1v1', 'Knockout'),
('e1000000-0000-0000-0000-000000000113', 'c1000000-0000-0000-0000-000000000001', 'ladies-turf-cricket', 'cat-wtcri-01', 'Women''s Open', 'team', 'Women', 'Open', 'team_vs_team', 'Knockout')
ON CONFLICT (id) DO NOTHING;

-- 5. Venues Catalog
INSERT INTO venues (id, name, locality, address, facilities, court_pitch_count)
VALUES
('venue-asa-airoli', 'Airoli Sports Association (ASA)', 'Airoli, Sector 8', 'Plot 4, Sector 8, Airoli, Navi Mumbai 400708', ARRAY['Badminton Courts', 'Squash Glass Courts', 'Snooker Room', 'CrossFit Arena', 'Table Tennis Arena'], 12),
('venue-nmsa-vashi', 'Navi Mumbai Sports Association (NMSA)', 'Vashi, Sector 1A', 'Near Vashi Railway Station, Sector 1A, Vashi, Navi Mumbai 400703', ARRAY['Lawn Tennis Hard Courts', 'Pickleball Courts', 'Football Turf Arena', 'Box Cricket Turf'], 8),
('venue-merchant-sanpada', 'Navi Mumbai Merchant''s Gymkhana (NMMG)', 'Sanpada, Sector 14', 'Plot 12, Sector 14, Sanpada, Navi Mumbai 400705', ARRAY['Chess Hall', 'Carrom Arena', 'Player Lounge'], 16),
('venue-nerul-gymkhana', 'Nerul Gymkhana', 'Nerul, Sector 28', 'Plot 3, Sector 28, Nerul West, Navi Mumbai 400706', ARRAY['Olympic 50m Swimming Pool', 'Electronic Touchpad System', 'Spectator Gallery'], 8),
('venue-cricket-tba', 'Championship Cricket Ground (TBA)', 'Navi Mumbai', 'Designated Championship Ground (TBA)', ARRAY['Standard Turf Pitch', 'Pavilion'], 2)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- TEST / DEVELOPMENT ONLY FIXTURES — DO NOT EXECUTE ON PRODUCTION DATABASES!
-- ============================================================================

-- Mark championship row explicitly as test/demo in isolated test DB runs if needed:
UPDATE championship SET is_demo = true WHERE id = 'c1000000-0000-0000-0000-000000000001';

-- Fictional Test Official Profiles (Replace UUIDs with real Supabase Auth UIDs in Auth > Users)
INSERT INTO profiles (id, display_name, email, role, certified_federation)
VALUES
('00000000-0000-0000-0000-000000000001', 'Rajesh Shinde (Test)', 'referee.shinde@sportxtremeevents.com', 'referee', 'BAI & SRFI Test Panel'),
('00000000-0000-0000-0000-000000000002', 'Amit Patil (Test)', 'referee.patil@sportxtremeevents.com', 'referee', 'MCA & AIFF Test Panel'),
('00000000-0000-0000-0000-000000000003', 'Pooja Kadam (Test)', 'official.kadam@sportxtremeevents.com', 'timekeeper', 'Aquatics Test Panel'),
('00000000-0000-0000-0000-000000000004', 'Vikram Naik (Test)', 'umpire.naik@sportxtremeevents.com', 'umpire', 'TTFI & FIDE Test Panel'),
('00000000-0000-0000-0000-000000000099', 'Super Administrator', 'superadmin@sportxtremeevents.com', 'super_admin', 'SPORTXTREME Technical Committee')
ON CONFLICT (id) DO NOTHING;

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

-- Fictional Test Athletes (Isolated Test Environment Only)
INSERT INTO players (id, registration_ref, display_name, club_id, gender, age_category, is_demo)
VALUES
('f1000000-0000-0000-0000-000000000001', 'TEST-REG-001', 'Aarav Test Player', 'asa', 'Male', 'Open', true),
('f1000000-0000-0000-0000-000000000002', 'TEST-REG-002', 'Vivaan Test Player', 'nmsa', 'Male', 'Open', true),
('f1000000-0000-0000-0000-000000000003', 'TEST-REG-003', 'Rohan Test Player', 'nerul-gymkhana', 'Male', 'Open', true),
('f1000000-0000-0000-0000-000000000004', 'TEST-REG-004', 'Kabir Test Player', 'nmmg', 'Male', 'Open', true)
ON CONFLICT (id) DO NOTHING;
