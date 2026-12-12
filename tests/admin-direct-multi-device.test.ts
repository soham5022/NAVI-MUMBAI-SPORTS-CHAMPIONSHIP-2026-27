// ============================================================================
// SPORTXTREME EVENTS — Multi-Device Admin Scoring & Admin Direct Mode Tests
// ============================================================================

import fs from 'fs';
import path from 'path';
import { beforeAll, beforeEach, describe, it, expect, vi } from 'vitest';

vi.hoisted(() => {
  vi.stubEnv('VITE_APP_MODE', 'demo');
});

import { useChampionshipStore } from '../src/store/useChampionshipStore';
import { AuthService, DEMO_OFFICIALS, OfficialUser } from '../src/services/auth.service';
import { ScoringService } from '../src/services/scoring.service';
import { ScoringEngine } from '../src/features/scoring/engine/scoring-engine';

beforeAll(() => {
  if (typeof globalThis.localStorage === 'undefined') {
    const mem = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
        setItem: (k: string, v: string) => mem.set(k, v),
        removeItem: (k: string) => mem.delete(k),
        clear: () => mem.clear(),
      },
      configurable: true,
    });
  }
});

describe('Multi-Device Admin Direct Scoring Mode', () => {
  const adminAccount: OfficialUser = DEMO_OFFICIALS.find((o) => o.role === 'super_admin')!;
  const sportAdminAccount: OfficialUser = {
    id: 'adm-sportxtreme-01',
    name: 'SPORTXTREME Admin',
    email: 'admin@sportxtremeevents.com',
    role: 'admin',
    assignedSportIds: [],
    assignedMatchIds: [],
    isActive: true,
  };
  const regularUmpire: OfficialUser = DEMO_OFFICIALS.find((o) => o.role === 'umpire')!;

  beforeEach(() => {
    localStorage.clear();
    useChampionshipStore.getState().resetAllData();
    AuthService.setActiveOfficial(adminAccount);
  });

  it('allows Master Admin and SPORTXTREME Admin to create, start, and score Admin Managed matches simultaneously without an umpire', async () => {
    const store = useChampionshipStore.getState();
    const sportsToTest = [
      { id: 'badminton', code: 'BDM', cat: 'cat-badm-01', p1: 'Aarav Rao', p2: 'Rohan Kulkarni' },
      { id: 'cricket', code: 'CRK', cat: 'cat-crk-01', p1: 'Airoli Panthers', p2: 'Vashi Warriors' },
      { id: 'table-tennis', code: 'TTN', cat: 'cat-tt-01', p1: 'Kabir Mehta', p2: 'Samar Joshi' },
      { id: 'chess', code: 'CHS', cat: 'cat-chs-01', p1: 'Neha Deshmukh', p2: 'Aditi Patwardhan' },
    ];

    const createdIds: string[] = [];

    for (const spec of sportsToTest) {
      const id = `mat-adm-${spec.id}-01`;
      const p1Id = `p1-${spec.id}`;
      const p2Id = `p2-${spec.id}`;
      const initial = ScoringEngine.getInitialState(spec.id, { p1Id, p2Id });

      store.addMatch({
        id,
        matchNumber: `M-${spec.code}-ADM`,
        sportId: spec.id,
        categoryId: spec.cat,
        round: 'On-The-Spot Match',
        venueId: 'venue-asa-airoli',
        courtCourtNumber: 'Arena 1',
        scheduledTime: new Date().toISOString(),
        status: 'upcoming',
        assignedOfficialId: '', // Admin Managed — no umpire assigned
        scoringMode: 'admin_direct',
        participant1: { id: p1Id, name: spec.p1, shortName: spec.p1.split(' ')[0], clubId: 'asa', isTeam: false },
        participant2: { id: p2Id, name: spec.p2, shortName: spec.p2.split(' ')[0], clubId: 'nmsa', isTeam: false },
        score: { type: 'racquet', summaryText: 'Scheduled • Admin Managed' },
        scoreState: initial,
        scoreHistory: [],
        lastUpdated: 'Just now',
      });
      createdIds.push(id);
    }

    // Regular umpire cannot score an unassigned Admin Managed match
    AuthService.setActiveOfficial(regularUmpire);
    for (const id of createdIds) {
      const match = useChampionshipStore.getState().getMatch(id)!;
      expect(AuthService.isAuthorizedForMatch(regularUmpire, match)).toBe(false);
    }

    // Both Master Admin and SPORTXTREME Admin are authorized across all 4 sports simultaneously
    for (const id of createdIds) {
      const match = useChampionshipStore.getState().getMatch(id)!;
      expect(AuthService.isAuthorizedForMatch(adminAccount, match)).toBe(true);
      expect(AuthService.isAuthorizedForMatch(sportAdminAccount, match)).toBe(true);
    }

    // Simulate 4 simultaneous Admin devices starting & scoring different matches concurrently
    AuthService.setActiveOfficial(adminAccount);
    for (const id of createdIds) {
      await ScoringService.startMatch(id);
      const started = useChampionshipStore.getState().getMatch(id)!;
      expect(started.status).toBe('live');
    }

    // Device 1: Badminton point
    const bdm = useChampionshipStore.getState().getMatch('mat-adm-badminton-01')!;
    const bdmAction = await ScoringService.applyScoringAction(bdm.id, 'ADD_POINT', bdm.participant1.id);
    expect(bdmAction.success).toBe(true);

    // Device 2: Cricket boundary runs
    const crk = useChampionshipStore.getState().getMatch('mat-adm-cricket-01')!;
    const crkAction = await ScoringService.applyScoringAction(crk.id, 'BALL_DELIVERY', crk.participant1.id, { runs: 4 });
    expect(crkAction.success).toBe(true);

    // Device 3: Table Tennis point
    const tt = useChampionshipStore.getState().getMatch('mat-adm-table-tennis-01')!;
    const ttAction = await ScoringService.applyScoringAction(tt.id, 'ADD_POINT', tt.participant2.id);
    expect(ttAction.success).toBe(true);

    // Device 4: Chess completion
    const chs = useChampionshipStore.getState().getMatch('mat-adm-chess-01')!;
    const chsComplete = await ScoringService.completeMatch(
      chs.id,
      chs.participant1.id,
      'Neha Deshmukh wins (1-0)',
      'normal'
    );
    expect(chsComplete.success).toBe(true);

    // Public viewer visibility across all 4 independent matches
    const state = useChampionshipStore.getState();
    expect(state.getMatch('mat-adm-badminton-01')!.scoreState.sets[0].p1).toBe(1);
    expect(state.getMatch('mat-adm-cricket-01')!.scoreState.innings1.runs).toBe(4);
    expect(state.getMatch('mat-adm-table-tennis-01')!.scoreState.sets[0].p2).toBe(1);
    expect(state.getMatch('mat-adm-chess-01')!.status).toBe('completed');
    expect(state.getMatch('mat-adm-chess-01')!.winnerId).toBe(chs.participant1.id);

    // Device audit metadata recorded without invalidating shared Admin session
    const auditLogs = state.auditLogs;
    expect(auditLogs.some((l) => l.action === 'start_match' && l.summary.includes('dev-'))).toBe(true);
  });

  it('detects stale score version conflicts on same match instead of silently overwriting', async () => {
    const store = useChampionshipStore.getState();
    const matchId = 'mat-bdm-101';
    const initial = store.getMatch(matchId)!;

    // Device A scores -> scoreVersion advances to >= 2
    await ScoringService.applyScoringAction(
      matchId,
      'ADD_POINT',
      initial.participant1.id,
      undefined,
      initial.scoreVersion || 1
    );
    const liveMatch = useChampionshipStore.getState().getMatch(matchId)!;
    expect(liveMatch.scoreVersion).toBeGreaterThanOrEqual(2);

    // Device B sends stale expectedVersion=1 -> rejected with VERSION_CONFLICT
    await expect(
      ScoringService.applyScoringAction(
        matchId,
        'ADD_POINT',
        liveMatch.participant1.id,
        undefined,
        1
      )
    ).rejects.toThrow(/VERSION_CONFLICT/);
  });

  it('uses local-scoped signOut and exposes stable device session IDs for multi-device Admin logins', () => {
    const devId1 = AuthService.getDeviceSessionId();
    const devId2 = AuthService.getDeviceSessionId();
    expect(devId1).toMatch(/^dev-[a-z0-9-]+$/i);
    expect(devId2).toBe(devId1);

    const authSource = fs.readFileSync(path.resolve('src/services/auth.service.ts'), 'utf8');
    expect(authSource).toContain("signOut({ scope: 'local' })");
    expect(authSource).not.toMatch(/signOut\(\s*\)/);

    const sql015 = fs.readFileSync(
      path.resolve('supabase/migrations/20261212000015_admin_direct_scoring_and_device_audit.sql'),
      'utf8'
    );
    expect(sql015).toContain("p_scoring_mode TEXT DEFAULT 'umpire'");
    expect(sql015).toContain("IF v_scoring_mode = 'admin_direct'");
    expect(sql015).toContain('IF NOT public.is_championship_admin()');
    expect(sql015).toContain('p_device_session_id TEXT DEFAULT NULL');
  });
});
