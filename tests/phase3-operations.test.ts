// ============================================================================
// SPORTXTREME EVENTS — Phase 3 Operations, RBAC, Sync & Admin Integration Tests
// ============================================================================

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuthService, DEMO_OFFICIALS } from '../src/services/auth.service';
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

  it('supports Master Admin featured match toggle, scheduling, umpire deactivation, and settings audit logs', () => {
    const store = useChampionshipStore.getState();
    const m = store.getMatch('mat-tt-102')!;
    const initialFeatured = Boolean(m.isFeatured);

    store.toggleMatchFeatured(m.id, 'Super Administrator');
    expect(Boolean(useChampionshipStore.getState().getMatch(m.id)!.isFeatured)).toBe(
      !initialFeatured
    );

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
    expect(logs.some((l) => l.action === 'toggle_featured_match')).toBe(true);
    expect(logs.some((l) => l.action === 'reschedule_match')).toBe(true);
    expect(logs.some((l) => l.action === 'toggle_official_active')).toBe(true);
  });
});
