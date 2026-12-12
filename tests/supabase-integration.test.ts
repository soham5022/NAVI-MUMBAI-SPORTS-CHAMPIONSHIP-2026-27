// ============================================================================
// SPORTXTREME EVENTS — Supabase Integration, Security & Schema Verification Tests
// ============================================================================

import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import {
  resolveAppMode,
  getLiveModeConfigError,
  isSupabaseConfiguredIn,
  isDemoToolsAllowed,
} from '../src/config/app-mode';
import { createIsolatedSupabaseClient } from '../src/lib/supabase';
import { DEMO_RULEBOOKS } from '../src/data/rulebooks';
import { DEMO_SPORTS } from '../src/data/sports';
import { DEMO_EVENT_CATEGORIES } from '../src/data/events';
import { useChampionshipStore } from '../src/store/useChampionshipStore';
import { SupabaseDataService } from '../src/services/supabaseData.service';
import { buildCompletedResultsCsv } from '../src/utils/exportResultsCsv';

const hasIsolatedSupabaseEnv = Boolean(
  process.env.TEST_SUPABASE_URL &&
  process.env.TEST_SUPABASE_ANON_KEY &&
  process.env.TEST_ADMIN_EMAIL &&
  process.env.TEST_ADMIN_PASSWORD &&
  process.env.TEST_UMPIRE_EMAIL &&
  process.env.TEST_UMPIRE_PASSWORD
);

describe('Supabase Mode Separation, Security & Schema Compatibility', () => {
  it('enforces explicit Demo vs Live mode with zero silent fallback on missing Live credentials', () => {
    expect(resolveAppMode({ VITE_APP_MODE: 'demo' })).toBe('demo');
    expect(resolveAppMode({ VITE_APP_MODE: 'live' })).toBe('live');

    // Never silently degrades to 'demo' when VITE_APP_MODE=live lacks keys
    const err = getLiveModeConfigError({
      VITE_APP_MODE: 'live',
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_PUBLISHABLE_KEY: '',
    });
    expect(err).toContain('LIVE MODE CONFIGURATION ERROR');
    expect(err).toContain('Silent fallback to Demo Mode is disabled');

    // Rejects placeholder template values
    expect(
      isSupabaseConfiguredIn({
        VITE_SUPABASE_URL: 'https://your-project-id.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sbp_your_public_anon_key_here',
      })
    ).toBe(false);

    // Accepts realistic project config
    expect(
      isSupabaseConfiguredIn({
        VITE_SUPABASE_URL: 'https://abcdefg.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_public_anon_key',
      })
    ).toBe(true);
    expect(
      getLiveModeConfigError({
        VITE_APP_MODE: 'live',
        VITE_SUPABASE_URL: 'https://abcdefg.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_public_anon_key',
      })
    ).toBeNull();
  });

  it('locks Demo Controller and one-click Demo logins in public production and Live environments', () => {
    expect(isDemoToolsAllowed({ VITE_APP_MODE: 'demo', DEV: false, MODE: 'production' })).toBe(false);
    expect(isDemoToolsAllowed({ VITE_APP_MODE: 'live', DEV: true, MODE: 'development' })).toBe(false);
    expect(isDemoToolsAllowed({ VITE_APP_MODE: 'demo', DEV: true, MODE: 'development' })).toBe(true);
    expect(isDemoToolsAllowed({ VITE_APP_MODE: 'demo', DEV: false, MODE: 'test' })).toBe(true);
  });

  it('never embeds service_role keys, database passwords, or postgres connection strings in frontend source', () => {
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(full);
      }
    };
    walk(path.resolve('src'));

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text).not.toMatch(/SUPABASE_SERVICE_ROLE/i);
      expect(text).not.toMatch(/postgres:\/\//i);
      expect(text).not.toMatch(/postgresql:\/\//i);
    }
  });

  it('verifies all 15 SQL migrations and catalog/test seeds are clean and free of fixed schema bugs', () => {
    const mDir = path.resolve('supabase/migrations');
    const files = fs.readdirSync(mDir).sort();
    expect(files).toEqual([
      '20261206000001_initial_schema.sql',
      '20261206000002_indexes_constraints.sql',
      '20261206000003_access_control.sql',
      '20261206000004_scoring_functions.sql',
      '20261206000005_realtime_configuration.sql',
      '20261206000006_phase3_operations.sql',
      '20261206000007_featured_priority.sql',
      '20261206000008_complete_live_integration.sql',
      '20261206000009_five_role_rbac.sql',
      '20261207000010_on_the_spot_match_ops.sql',
      '20261208000011_fix_match_assignment_and_scheduling.sql',
      '20261208000012_officials_management_system.sql',
      '20261208000013_temporary_password_reset_flow.sql',
      '20261212000014_cleanup_temp_matches.sql',
      '20261212000015_admin_direct_scoring_and_device_audit.sql',
    ]);

    const sql015 = fs.readFileSync(
      path.join(mDir, '20261212000015_admin_direct_scoring_and_device_audit.sql'),
      'utf8'
    );
    expect(sql015).toContain('scoring_mode');
    expect(sql015).toContain('admin_direct');
    expect(sql015).toContain('device_session_id');
    expect(sql015).toContain('Admin Managed');
    expect(sql015).toContain('is_championship_admin');

    const sql006 = fs.readFileSync(path.join(mDir, '20261206000006_phase3_operations.sql'), 'utf8');
    expect(sql006).not.toContain('match_status_type');
    expect(sql006).not.toMatch(/event_id TEXT NOT NULL REFERENCES sport_events/);
    expect(sql006).toContain('uq_match_assignments_match_official');

    const sql007 = fs.readFileSync(path.join(mDir, '20261206000007_featured_priority.sql'), 'utf8');
    expect(sql007).toContain('_tmp_feat_primary');
    expect(sql007).not.toContain('SET featured_rank = featured_rank + 1');

    const sql008 = fs.readFileSync(path.join(mDir, '20261206000008_complete_live_integration.sql'), 'utf8');
    expect(sql008).toContain('trg_immutable_score_events');
    expect(sql008).toContain('trg_immutable_audit_logs');
    expect(sql008).toContain('rpc_create_match');
    expect(sql008).toContain('rpc_upsert_knockout_bracket');

    const sql011 = fs.readFileSync(
      path.join(mDir, '20261208000011_fix_match_assignment_and_scheduling.sql'),
      'utf8'
    );
    expect(sql011).toContain('p_official_user_id IS NULL');
    expect(sql011).toContain('PERMISSION_DENIED');
    expect(sql011).toContain('umpire_category_assignments');
    expect(sql011).toContain('assignment_id');
    expect(sql011).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE profiles');
    expect(sql011).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE umpire_category_assignments');

    const sql012 = fs.readFileSync(
      path.join(mDir, '20261208000012_officials_management_system.sql'),
      'utf8'
    );
    expect(sql012).toContain('head_umpire_team_assignments');
    expect(sql012).toContain('can_manage_sport_fixtures');
    expect(sql012).toContain('rpc_change_official_role');
    expect(sql012).toContain('rpc_assign_umpire_to_head_umpire');
    expect(sql012).toContain('DUPLICATE_ACCOUNT');
    expect(sql012).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE public.head_umpire_team_assignments');

    const sql014 = fs.readFileSync(
      path.join(mDir, '20261212000014_cleanup_temp_matches.sql'),
      'utf8'
    );
    expect(sql014).toContain('TST-BDM-LIVE-01');
    expect(sql014).toContain('M-TTN-22');
    expect(sql014).toContain('M-BDM-90');
    expect(sql014).toContain('ENABLE TRIGGER trg_immutable_score_events');

    const edgeFnPath = path.resolve('supabase/functions/admin-provision-official/index.ts');
    expect(fs.existsSync(edgeFnPath)).toBe(true);
    const edgeFnText = fs.readFileSync(edgeFnPath, 'utf8');
    expect(edgeFnText).toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(edgeFnText).toContain('createUser');
    expect(edgeFnText).not.toMatch(/defaultPassword|tempPassword/i);

    const catalogSql = fs.readFileSync(path.resolve('supabase/seed_catalog.sql'), 'utf8');
    expect(catalogSql).toContain("'fitness_crossfit'");
    expect(catalogSql).not.toContain('photo-1531415074868-036b1c57e329');
    expect(catalogSql).toContain("'cat-badm-01'");
    expect(catalogSql).toContain("'cat-wtcri-01'");
  });

  it('verifies all 14 sport images are valid and all 15 rulebook PDF assets exist on disk', () => {
    for (const s of DEMO_SPORTS) {
      expect(s.heroImage).not.toContain('photo-1531415074868-036b1c57e329');
      expect(s.thumbnail).not.toContain('photo-1531415074868-036b1c57e329');
    }

    expect(DEMO_EVENT_CATEGORIES.length).toBe(120);

    for (const rb of DEMO_RULEBOOKS) {
      const relative = rb.pdfUrl.replace(/^\//, '');
      const absPath = path.resolve('public', relative);
      expect(fs.existsSync(absPath)).toBe(true);
      const header = fs.readFileSync(absPath, 'utf8').slice(0, 8);
      expect(header).toBe('%PDF-1.4');
    }
  });

  it('hydrates store cleanly via setLiveHydratedState and propagates realtime score & featured priority rows', () => {
    const store = useChampionshipStore.getState();
    store.setLiveHydratedState({
      championshipId: 'c1000000-0000-0000-0000-000000000001',
      matches: [
        {
          id: 'live-uuid-001',
          matchNumber: 'BDM-TEST-01',
          sportId: 'badminton',
          categoryId: 'cat-badm-01',
          round: 'Semi-Final',
          venueId: 'venue-asa-airoli',
          scheduledTime: '2026-12-20T10:00:00Z',
          status: 'live',
          participant1: { id: 'p1', name: 'Test Player One', shortName: 'Player 1', clubId: 'asa', isTeam: false },
          participant2: { id: 'p2', name: 'Test Player Two', shortName: 'Player 2', clubId: 'nmsa', isTeam: false },
          score: { type: 'racquet', summaryText: '0 - 0' },
          scoreState: { version: 1, currentSetIndex: 0, sets: [{ p1: 0, p2: 0 }], gamesWon: { p1: 0, p2: 0 } },
          scoreHistory: [],
          assignedOfficialId: 'u1',
          lastUpdated: 'Synced',
          isFeatured: true,
          featuredRank: 1,
          scoreVersion: 1,
        },
      ],
      brackets: {},
      categoryRuleConfigs: store.categoryRuleConfigs,
      officials: [],
      headUmpireTeamAssignments: [],
      players: [],
      teams: [],
      announcements: [],
      ruleBooks: [],
      disabledSportIds: [],
      disabledCategoryIds: [],
      championshipSettings: store.championshipSettings,
      auditLogs: [],
      eventUuidByCode: { 'cat-badm-01': 'e1000000-0000-0000-0000-000000000001' },
      eventCodeByUuid: { 'e1000000-0000-0000-0000-000000000001': 'cat-badm-01' },
    });

    expect(useChampionshipStore.getState().matches.length).toBe(1);
    expect(useChampionshipStore.getState().eventUuidByCode['cat-badm-01']).toBe(
      'e1000000-0000-0000-0000-000000000001'
    );

    // Simulate incoming Postgres Realtime score payload from second device
    store.applyRealtimeMatchScore(
      'live-uuid-001',
      {
        version: 2,
        currentSetIndex: 0,
        sets: [{ p1: 11, p2: 8 }],
        gamesWon: { p1: 0, p2: 0 },
        lastActionSummary: '11-8 Set 1',
      },
      2,
      'Supabase Realtime'
    );

    const synced = useChampionshipStore.getState().getMatch('live-uuid-001')!;
    expect(synced.scoreVersion).toBe(2);
    expect(synced.score.summaryText).toBe('11-8 Set 1');
    expect(synced.scoreState.sets[0]).toEqual({ p1: 11, p2: 8 });
  });

  it('exports verified match results CSV with resolved club names and CSV escaping', () => {
    const csv = buildCompletedResultsCsv([
      {
        id: 'm-csv-1',
        matchNumber: 'BDM-101',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
        round: 'Final',
        venueId: 'venue-asa-airoli',
        courtCourtNumber: 'Court 1',
        scheduledTime: '2026-12-06T10:00:00Z',
        status: 'completed',
        participant1: { id: 'p1', name: 'Rohan "Ace" Patil', shortName: 'R. Patil', clubId: 'asa', isTeam: false },
        participant2: { id: 'p2', name: '=CMD_TEST', shortName: 'CMD', clubId: 'nmsa', isTeam: false },
        score: { type: 'racquet', summaryText: '21-18, 19-21, 21-15' },
        scoreState: {},
        scoreHistory: [],
        assignedOfficialId: 'off-1',
        lastUpdated: '2026-12-06T10:45:00Z',
        winnerId: 'p1',
        resultType: 'normal',
      },
    ]);

    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Match Number,Sport,Category,Round');
    expect(lines[1]).toContain('BDM-101,Badminton,');
    expect(lines[1]).toContain('"Rohan ""Ace"" Patil"');
    expect(lines[1]).toContain("'=CMD_TEST");
    expect(lines[1]).toContain('Airoli Sports Association');
  });

  it('rejects non-UUID demo official IDs and missing umpire/schedule inputs in Live match creation & assignment', async () => {
    await expect(
      SupabaseDataService.createMatchLive({
        matchNumber: 'M-BDM-99',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
        round: 'Round of 16',
        venueId: 'venue-asa-airoli',
        courtNumber: 'Court 1',
        scheduledTime: '2026-12-11T10:00:00+05:30',
        scoringType: 'racquet',
        participant1: { id: 'p1', name: 'Test 1', clubId: 'asa', isTeam: false },
        participant2: { id: 'p2', name: 'Test 2', clubId: 'nmsa', isTeam: false },
        initialScoreState: {},
        assignedOfficialId: 'off-1',
      })
    ).rejects.toThrow(/INVALID_OFFICIAL_ID/i);

    await expect(
      SupabaseDataService.createMatchLive({
        matchNumber: 'M-BDM-99',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
        round: 'Round of 16',
        venueId: 'venue-asa-airoli',
        courtNumber: 'Court 1',
        scheduledTime: '2026-12-11T10:00:00+05:30',
        scoringType: 'racquet',
        participant1: { id: 'p1', name: 'Test 1', clubId: 'asa', isTeam: false },
        participant2: { id: 'p2', name: 'Test 2', clubId: 'nmsa', isTeam: false },
        initialScoreState: {},
        assignedOfficialId: '',
      })
    ).rejects.toThrow(/INVALID_OFFICIAL_ID/i);

    await expect(
      SupabaseDataService.createMatchLive({
        matchNumber: 'M-BDM-99',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
        round: 'Round of 16',
        venueId: 'venue-asa-airoli',
        courtNumber: 'Court 1',
        scoringType: 'racquet',
        participant1: { id: 'p1', name: 'Test 1', clubId: 'asa', isTeam: false },
        participant2: { id: 'p2', name: 'Test 2', clubId: 'nmsa', isTeam: false },
        initialScoreState: {},
        assignedOfficialId: '11111111-1111-1111-1111-111111111111',
        startNow: false,
      })
    ).rejects.toThrow(/VALIDATION_FAILED/i);

    await expect(
      SupabaseDataService.assignUmpireLive('aaaaaaaa-0000-0000-0000-000000000101', 'off-1')
    ).rejects.toThrow(/INVALID_OFFICIAL_ID/i);
  });
});

describe.skipIf(!hasIsolatedSupabaseEnv)(
  'Isolated Live Supabase TEST Database E2E Integration',
  () => {
    it('executes Admin create -> Assign Umpire -> Umpire score -> Public realtime/persistence across clients', async () => {
      const url = process.env.TEST_SUPABASE_URL!;
      const anonKey = process.env.TEST_SUPABASE_ANON_KEY!;

      const adminClient = createIsolatedSupabaseClient(url, anonKey);
      const umpireClient = createIsolatedSupabaseClient(url, anonKey);
      const publicSpectatorClient = createIsolatedSupabaseClient(url, anonKey);

      const { error: adminAuthErr } = await adminClient.auth.signInWithPassword({
        email: process.env.TEST_ADMIN_EMAIL!,
        password: process.env.TEST_ADMIN_PASSWORD!,
      });
      expect(adminAuthErr).toBeNull();

      const { data: umpireAuthData, error: umpireAuthErr } = await umpireClient.auth.signInWithPassword({
        email: process.env.TEST_UMPIRE_EMAIL!,
        password: process.env.TEST_UMPIRE_PASSWORD!,
      });
      expect(umpireAuthErr).toBeNull();
      const umpireUuid = umpireAuthData.user!.id;

      // 1. Admin creates match atomically & assigns umpire
      const matchCode = `TST-BDM-${Date.now().toString().slice(-6)}`;
      const { data: created, error: createErr } = await adminClient.rpc('rpc_create_match', {
        p_championship_id: 'c1000000-0000-0000-0000-000000000001',
        p_match_code: matchCode,
        p_sport_id: 'badminton',
        p_event_id: 'e1000000-0000-0000-0000-000000000001',
        p_venue_id: 'venue-asa-airoli',
        p_court_number: 'Test Court 1',
        p_round: 'Quarter-Final',
        p_scheduled_start: new Date().toISOString(),
        p_scoring_type: 'racquet',
        p_p1: { id: 'f1000000-0000-0000-0000-000000000001', name: 'Aarav Test Player', clubId: 'asa', isTeam: false },
        p_p2: { id: 'f1000000-0000-0000-0000-000000000002', name: 'Vivaan Test Player', clubId: 'nmsa', isTeam: false },
        p_initial_score_state: { sets: [{ p1: 0, p2: 0 }], currentSetIndex: 0, gamesWon: { p1: 0, p2: 0 }, version: 1 },
        p_official_user_id: umpireUuid,
        p_is_demo: true,
      });
      expect(createErr).toBeNull();
      expect(created.assignment_id).toBeTruthy();
      expect(created.official_user_id).toBe(umpireUuid);
      const matchId = created.match_id as string;

      // Verify umpire can read their own active match_assignments row via RLS
      const { data: ownAssignment, error: ownAssignErr } = await umpireClient
        .from('match_assignments')
        .select('id, match_id, official_user_id, is_active')
        .eq('match_id', matchId)
        .eq('is_active', true)
        .single();
      expect(ownAssignErr).toBeNull();
      expect(ownAssignment?.official_user_id).toBe(umpireUuid);

      // Verify match creation rejects missing umpire atomically
      const { error: missingUmpireErr } = await adminClient.rpc('rpc_create_match', {
        p_championship_id: 'c1000000-0000-0000-0000-000000000001',
        p_match_code: `TST-FAIL-${Date.now().toString().slice(-6)}`,
        p_sport_id: 'badminton',
        p_event_id: 'e1000000-0000-0000-0000-000000000001',
        p_venue_id: 'venue-asa-airoli',
        p_court_number: 'Test Court 2',
        p_round: 'Quarter-Final',
        p_scheduled_start: new Date().toISOString(),
        p_scoring_type: 'racquet',
        p_p1: { id: 'f1000000-0000-0000-0000-000000000003', name: 'Fail Player 1', clubId: 'asa', isTeam: false },
        p_p2: { id: 'f1000000-0000-0000-0000-000000000004', name: 'Fail Player 2', clubId: 'nmsa', isTeam: false },
        p_initial_score_state: {},
        p_official_user_id: null,
        p_is_demo: true,
      });
      expect(missingUmpireErr).not.toBeNull();

      // 2. Public spectator cannot write directly (RLS blocked)
      const { error: rlsBlockErr } = await publicSpectatorClient
        .from('matches')
        .update({ status: 'completed' })
        .eq('id', matchId);
      expect(rlsBlockErr).not.toBeNull();

      // 3. Assigned umpire starts match & saves score via transactional RPCs
      const { error: startErr } = await umpireClient.rpc('rpc_start_match', {
        p_match_id: matchId,
        p_idempotency_key: `e2e-start-${Date.now()}`,
      });
      expect(startErr).toBeNull();

      const nextScore = { sets: [{ p1: 21, p2: 14 }], currentSetIndex: 0, gamesWon: { p1: 1, p2: 0 }, version: 2, lastActionSummary: '21-14 Game 1' };
      const { error: scoreErr } = await umpireClient.rpc('rpc_apply_scoring_action', {
        p_match_id: matchId,
        p_action_type: 'ADD_POINT',
        p_new_score_state: nextScore,
        p_expected_version: 1,
        p_participant_id: 'f1000000-0000-0000-0000-000000000001',
        p_idempotency_key: `e2e-score-${Date.now()}`,
      });
      expect(scoreErr).toBeNull();

      // 4. Complete match & advance knockout
      const { error: compErr } = await umpireClient.rpc('rpc_complete_match', {
        p_match_id: matchId,
        p_winner_id: 'f1000000-0000-0000-0000-000000000001',
        p_result_type: 'normal',
        p_final_score: '21-14, 21-16',
        p_rankings: [],
        p_idempotency_key: `e2e-comp-${Date.now()}`,
      });
      expect(compErr).toBeNull();

      // 5. Public anonymous spectator queries DB (simulating fresh refresh on second device)
      const { data: persistedMatch } = await publicSpectatorClient
        .from('matches')
        .select('id, status, winner_participant_id')
        .eq('id', matchId)
        .single();
      expect(persistedMatch?.status).toBe('completed');
      expect(persistedMatch?.winner_participant_id).toBe('f1000000-0000-0000-0000-000000000001');
    });
  }
);
