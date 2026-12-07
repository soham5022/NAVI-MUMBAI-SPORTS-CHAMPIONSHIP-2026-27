// ============================================================================
// SPORTXTREME EVENTS — Phase 3 Operations, RBAC, Sync & Admin Integration Tests
// ============================================================================

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  vi.stubEnv('VITE_APP_MODE', 'demo');
});
import { AuthService, DEMO_OFFICIALS } from '../src/services/auth.service';
import { FeaturedService } from '../src/services/featured.service';
import { ScoringService } from '../src/services/scoring.service';
import { useChampionshipStore } from '../src/store/useChampionshipStore';

// Ensure browser-like localStorage exists in Node Vitest runs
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

describe('Phase 3 Tournament Operations & Security', () => {
  beforeEach(() => {
    localStorage.clear();
    useChampionshipStore.getState().resetAllData();
  });

  it('blocks unauthorized or sport-mismatched umpire scoring & allows authorized scoring with idempotency guard', async () => {
    const cricketOfficial = DEMO_OFFICIALS.find((o) => o.id === 'off-3')!;
    const badmintonOfficial = DEMO_OFFICIALS.find((o) => o.id === 'off-1')!;
    const matchId = 'mat-bdm-101';

    // 1. Cricket scorer attempts to score assigned Badminton match -> blocked!
    AuthService.setActiveOfficial(cricketOfficial);
    await expect(
      ScoringService.applyScoringAction(matchId, 'ADD_POINT', 'ply-101')
    ).rejects.toThrow(/UNAUTHORIZED/);

    // 2. Authorized Badminton umpire scores point +1 with explicit idempotency key
    AuthService.setActiveOfficial(badmintonOfficial);
    const initialMatch = useChampionshipStore.getState().getMatch(matchId)!;
    const p1Id = initialMatch.participant1.id;
    const beforeSetIdx = initialMatch.scoreState?.currentSetIndex ?? 0;
    const beforeP1 = initialMatch.scoreState?.sets?.[beforeSetIdx]?.p1 ?? 0;

    const firstAttempt = await ScoringService.applyScoringAction(
      matchId,
      'ADD_POINT',
      p1Id,
      undefined,
      initialMatch.scoreVersion || 1,
      'idem-phase3-double-tap-001'
    );
    expect(firstAttempt.success).toBe(true);
    expect(firstAttempt.idempotent).toBeUndefined();

    const afterFirst = useChampionshipStore.getState().getMatch(matchId)!;
    expect(afterFirst.scoreState.sets[beforeSetIdx].p1).toBe(beforeP1 + 1);

    // 3. Replaying same idempotency key must NOT double-increment score
    const replayAttempt = await ScoringService.applyScoringAction(
      matchId,
      'ADD_POINT',
      p1Id,
      undefined,
      initialMatch.scoreVersion || 1,
      'idem-phase3-double-tap-001'
    );
    expect(replayAttempt.idempotent).toBe(true);
    const afterReplay = useChampionshipStore.getState().getMatch(matchId)!;
    expect(afterReplay.scoreState.sets[beforeSetIdx].p1).toBe(beforeP1 + 1);
  });

  it('locks finalized matches against additional point edits unless Master Admin uses audited override', async () => {
    const badmintonOfficial = DEMO_OFFICIALS.find((o) => o.id === 'off-1')!;
    const matchId = 'mat-bdm-101';
    AuthService.setActiveOfficial(badmintonOfficial);

    const match = useChampionshipStore.getState().getMatch(matchId)!;
    await ScoringService.completeMatch(
      matchId,
      match.participant1.id,
      `${match.participant1.name} wins 21-15, 21-17`
    );

    const finalized = useChampionshipStore.getState().getMatch(matchId)!;
    expect(finalized.status).toBe('completed');
    expect(finalized.winnerId).toBe(match.participant1.id);

    // Additional regular point tap is locked
    await expect(
      ScoringService.applyScoringAction(matchId, 'ADD_POINT', match.participant1.id)
    ).rejects.toThrow(/FINALIZED_LOCK/);

    // Non-admin score correction on finalized match is also blocked
    await expect(
      ScoringService.correctScore(matchId, finalized.scoreState, 'Late change by umpire')
    ).rejects.toThrow(/FINALIZED_LOCK/);
  });

  it('updates only the targeted match during selective realtime updates without overwriting sibling matches', () => {
    const store = useChampionshipStore.getState();
    const target = store.getMatch('mat-bdm-101')!;
    const sibling = store.getMatch('mat-ftb-108')!;
    const siblingBeforeSummary = sibling.score.summaryText;

    store.applyRealtimeMatchScore(
      target.id,
      {
        ...target.scoreState,
        lastActionSummary: 'Selective Sync 18-14 Set 2',
      },
      99,
      'Supabase Realtime'
    );

    const updatedTarget = useChampionshipStore.getState().getMatch('mat-bdm-101')!;
    const untouchedSibling = useChampionshipStore.getState().getMatch('mat-ftb-108')!;

    expect(updatedTarget.score.summaryText).toBe('Selective Sync 18-14 Set 2');
    expect(updatedTarget.scoreVersion).toBe(99);
    expect(untouchedSibling.score.summaryText).toBe(siblingBeforeSummary);
  });

  it('supports Master Admin scheduling, umpire deactivation, settings & audit logs', () => {
    const store = useChampionshipStore.getState();
    const m = store.getMatch('mat-tt-102')!;

    store.rescheduleMatch(m.id, '2026-12-15T16:30', 'venue-asa-airoli', 'Table 3', 'Super Administrator');
    const rescheduled = useChampionshipStore.getState().getMatch(m.id)!;
    expect(rescheduled.scheduledTime).toBe('2026-12-15T16:30');
    expect(rescheduled.courtCourtNumber).toBe('Table 3');

    // Toggle official active state blocks match authorization immediately
    const official2 = store.officials.find((o) => o.id === 'off-2')!;
    expect(AuthService.isAuthorizedForMatch(official2, m)).toBe(true);

    store.toggleOfficialActive('off-2', 'Super Administrator');
    const deactivated = useChampionshipStore
      .getState()
      .officials.find((o) => o.id === 'off-2')!;
    expect(deactivated.isActive).toBe(false);
    expect(AuthService.isAuthorizedForMatch(deactivated, m)).toBe(false);

    // Update championship title
    store.updateChampionshipSettings({ name: 'NAVI MUMBAI PREMIER CLUB GAMES 2026' }, 'Super Administrator');
    expect(useChampionshipStore.getState().championshipSettings.name).toBe(
      'NAVI MUMBAI PREMIER CLUB GAMES 2026'
    );

    // Verify audit entries recorded
    const logs = useChampionshipStore.getState().auditLogs;
    expect(logs.some((l) => l.action === 'reschedule_match')).toBe(true);
    expect(logs.some((l) => l.action === 'toggle_official_active')).toBe(true);
  });

  it('enforces Master Admin featured priority ordering, RBAC isolation, and completion auto-removal', async () => {
    // 1. Seeded Demo Featured Scenarios: Priority 1 Badminton Final, Priority 2 Tennis SF, Priority 3 Cricket Final
    const seededFeatured = useChampionshipStore.getState().getOrderedFeaturedMatches();
    expect(seededFeatured.map((m) => m.id)).toEqual([
      'mat-bdm-final-demo',
      'mat-ten-107',
      'mat-lcrk-110',
    ]);
    expect(seededFeatured.map((m) => m.featuredRank)).toEqual([1, 2, 3]);

    // 2. Unauthenticated spectator & authenticated Umpire CANNOT modify featured showcase
    AuthService.setActiveOfficial(null);
    await expect(FeaturedService.removeFeaturedMatch('mat-ten-107')).rejects.toThrow(/UNAUTHORIZED/);

    AuthService.setActiveOfficial(DEMO_OFFICIALS.find((o) => o.id === 'off-1')!);
    await expect(FeaturedService.setPrimaryFeaturedMatch('mat-ten-107')).rejects.toThrow(/UNAUTHORIZED/);
    await expect(FeaturedService.moveFeaturedMatch('mat-ten-107', 'up')).rejects.toThrow(/UNAUTHORIZED/);

    // 3. Master Admin promotes Cricket Final to Priority 1 (replaces Badminton Final as primary)
    const admin = DEMO_OFFICIALS.find((o) => o.role === 'super_admin')!;
    AuthService.setActiveOfficial(admin);

    const promoteRes = await FeaturedService.setPrimaryFeaturedMatch('mat-lcrk-110');
    expect(promoteRes.ok).toBe(true);
    const afterPromote = useChampionshipStore.getState().getOrderedFeaturedMatches();
    expect(afterPromote.map((m) => m.id)).toEqual([
      'mat-lcrk-110',
      'mat-bdm-final-demo',
      'mat-ten-107',
    ]);
    expect(afterPromote.map((m) => m.featuredRank)).toEqual([1, 2, 3]);

    // 4. Attempting to feature a 4th match while limit=3 fails cleanly until limit changed or slot freed
    const overLimitRes = await FeaturedService.featureMatch('mat-tt-102');
    expect(overLimitRes.ok).toBe(false);

    // 5. Move Priority 2 up -> swaps back with Priority 1 atomically without rank collisions
    await FeaturedService.moveFeaturedMatch('mat-bdm-final-demo', 'up');
    expect(useChampionshipStore.getState().getOrderedFeaturedMatches().map((m) => m.id)).toEqual([
      'mat-bdm-final-demo',
      'mat-lcrk-110',
      'mat-ten-107',
    ]);

    // 6. Remove Tennis SF from featured -> returns to normal live list, does NOT delete match
    await FeaturedService.removeFeaturedMatch('mat-ten-107');
    const afterRemove = useChampionshipStore.getState().getOrderedFeaturedMatches();
    expect(afterRemove.map((m) => m.id)).toEqual(['mat-bdm-final-demo', 'mat-lcrk-110']);
    const removedMatch = useChampionshipStore.getState().getMatch('mat-ten-107')!;
    expect(removedMatch.status).toBe('live');
    expect(removedMatch.isFeatured).toBe(false);
    expect(removedMatch.featuredRank).toBeNull();

    // 7. Complete Primary Featured match -> removes from active featured WITHOUT inventing a replacement
    const bdmFinal = useChampionshipStore.getState().getMatch('mat-bdm-final-demo')!;
    await ScoringService.completeMatch(
      bdmFinal.id,
      bdmFinal.participant1.id,
      `${bdmFinal.participant1.name} wins Championship Gold`
    );
    const afterCompletion = useChampionshipStore.getState().getOrderedFeaturedMatches();
    expect(afterCompletion.map((m) => m.id)).toEqual(['mat-lcrk-110']);
    expect(afterCompletion[0].featuredRank).toBe(1);
    expect(useChampionshipStore.getState().getMatch('mat-bdm-final-demo')!.isFeatured).toBe(false);

    // 8. Configurable limit update permits featuring additional live match cleanly
    await FeaturedService.setMaxFeaturedMatches(4);
    const addedRes = await FeaturedService.featureMatch('mat-tt-102');
    expect(addedRes.ok).toBe(true);
    expect(useChampionshipStore.getState().getOrderedFeaturedMatches().map((m) => m.id)).toEqual([
      'mat-lcrk-110',
      'mat-tt-102',
    ]);
  });
});
