import { describe, it, expect } from 'vitest';
import {
  findDuplicateActiveFixture,
  isMatchAwaitingNextRound,
} from '../src/utils/fixtureValidation';
import { Match } from '../src/types';
import { useChampionshipStore } from '../src/store/useChampionshipStore';

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 'm-1',
    matchNumber: 'M-BDM-101',
    sportId: 'badminton',
    categoryId: 'cat-badm-01',
    round: 'On-The-Spot Match',
    venueId: 'venue-asa-airoli',
    courtCourtNumber: 'Court 1',
    scheduledTime: new Date().toISOString(),
    status: 'live',
    participant1: {
      id: 'p1',
      name: 'Rohan Sharma',
      shortName: 'Rohan',
      clubId: 'asa',
      isTeam: false,
    },
    participant2: {
      id: 'p2',
      name: 'Arjun Verma',
      shortName: 'Arjun',
      clubId: 'nmsa',
      isTeam: false,
    },
    score: { type: 'racquet', summaryText: 'Live' },
    scoreHistory: [],
    assignedOfficialId: 'off-1',
    lastUpdated: 'now',
    ...overrides,
  };
}

describe('On-The-Spot Match Validation & Flexible Knockout', () => {
  it('blocks duplicate active fixtures regardless of participant order or case', () => {
    const active = makeMatch({ status: 'live' });
    const dupForward = findDuplicateActiveFixture(
      [active],
      'cat-badm-01',
      'rohan sharma',
      'arjun verma'
    );
    const dupReverse = findDuplicateActiveFixture(
      [active],
      'cat-badm-01',
      'Arjun Verma',
      'Rohan Sharma'
    );
    const diffCat = findDuplicateActiveFixture(
      [active],
      'cat-badm-02',
      'Rohan Sharma',
      'Arjun Verma'
    );

    expect(dupForward?.matchNumber).toBe('M-BDM-101');
    expect(dupReverse?.matchNumber).toBe('M-BDM-101');
    expect(diffCat).toBeNull();
  });

  it('allows new match if prior fixture is completed or cancelled', () => {
    const completed = makeMatch({ status: 'completed' });
    const cancelled = makeMatch({ id: 'm-2', status: 'cancelled' });
    expect(
      findDuplicateActiveFixture([completed, cancelled], 'cat-badm-01', 'Rohan Sharma', 'Arjun Verma')
    ).toBeNull();
  });

  it('flags completed unlinked non-final matches as awaiting next-round assignment', () => {
    const unlinked = makeMatch({
      status: 'completed',
      winnerId: 'p1',
      round: 'On-The-Spot Match',
      nextMatchId: undefined,
    });
    const linked = makeMatch({
      status: 'completed',
      winnerId: 'p1',
      round: 'Quarter-Final',
      nextMatchId: 'm-sf-1',
      nextMatchSlot: 'p1',
    });
    const finalMatch = makeMatch({
      status: 'completed',
      winnerId: 'p1',
      round: 'Championship Final',
      nextMatchId: undefined,
    });

    expect(isMatchAwaitingNextRound(unlinked)).toBe(true);
    expect(isMatchAwaitingNextRound(linked)).toBe(false);
    expect(isMatchAwaitingNextRound(finalMatch)).toBe(false);
  });

  it('completes an immediate match without a bracket and allows linking later', () => {
    const store = useChampionshipStore.getState();
    const id = `mat-spot-${Date.now()}`;
    store.addMatch(
      makeMatch({
        id,
        matchNumber: 'M-SPOT-99',
        categoryId: 'cat-ten-13',
        status: 'live',
      })
    );

    store.completeMatch(id, 'p1', '21-15, 21-18', 'normal');
    let saved = useChampionshipStore.getState().matches.find((m) => m.id === id);
    expect(saved?.status).toBe('completed');
    expect(saved?.winnerId).toBe('p1');
    expect(isMatchAwaitingNextRound(saved!)).toBe(true);

    store.linkMatchToBracket(id, 'QF-1', 'mat-sf-target', 'p2', 'Master Admin');
    saved = useChampionshipStore.getState().matches.find((m) => m.id === id);
    expect(saved?.bracketNodeId).toBe('QF-1');
    expect(saved?.nextMatchId).toBe('mat-sf-target');
    expect(saved?.nextMatchSlot).toBe('p2');
    expect(isMatchAwaitingNextRound(saved!)).toBe(false);
  });
});
