// ============================================================================
// SPORTXTREME EVENTS — Phase 2 Knockout Bracket, Progression & Safety Tests
// Covers Bracket Generation, BYEs, Walkovers, Duplicate Advancement Prevention,
// Correction Admin Review Guard, Singles/Doubles, Multi-Participant & Store Sync
// ============================================================================

import { describe, it, expect, beforeEach } from 'vitest';
import {
  BracketParticipant,
  advanceBracketMatch,
  correctBracketMatchResult,
  evaluatePerformanceQualification,
  generateKnockoutBracket,
} from '../src/features/knockout/knockout-engine';
import { useChampionshipStore } from '../src/store/useChampionshipStore';
import { getCategoryRoster } from '../src/data/brackets';

function makeParticipants(count: number, doubles = false): BracketParticipant[] {
  const clubs = ['asa', 'nmsa', 'nerul-gymkhana', 'nmmg'];
  return Array.from({ length: count }, (_, i) => ({
    id: `p-${i + 1}`,
    name: doubles ? `Pair ${i + 1}A / ${i + 1}B` : `Player ${i + 1}`,
    shortName: doubles ? `PR-${i + 1}` : `P${i + 1}`,
    clubId: clubs[i % clubs.length],
    clubName: clubs[i % clubs.length].toUpperCase(),
    seed: i + 1,
    isTeam: doubles,
    participantType: doubles ? 'doubles' : 'singles',
  }));
}

describe('Phase 2 Knockout Bracket Engine', () => {
  it('generates only required rounds for 4, 8, 16, 32, and 64 competitors', () => {
    const b4 = generateKnockoutBracket({ sportId: 'badminton', categoryId: 'c4', participants: makeParticipants(4) });
    expect(b4.rounds.map((r) => r.roundName)).toEqual(['Semifinal', 'Final']);

    const b8 = generateKnockoutBracket({ sportId: 'badminton', categoryId: 'c8', participants: makeParticipants(8) });
    expect(b8.rounds.map((r) => r.roundName)).toEqual(['Quarterfinal', 'Semifinal', 'Final']);

    const b16 = generateKnockoutBracket({ sportId: 'badminton', categoryId: 'c16', participants: makeParticipants(16) });
    expect(b16.rounds.map((r) => r.roundName)).toEqual(['Round of 16', 'Quarterfinal', 'Semifinal', 'Final']);

    const b32 = generateKnockoutBracket({ sportId: 'badminton', categoryId: 'c32', participants: makeParticipants(32) });
    expect(b32.rounds.map((r) => r.roundName)).toEqual(['Round of 32', 'Round of 16', 'Quarterfinal', 'Semifinal', 'Final']);

    const b64 = generateKnockoutBracket({ sportId: 'badminton', categoryId: 'c64', participants: makeParticipants(64) });
    expect(b64.rounds.map((r) => r.roundName)).toEqual(['Round of 64', 'Round of 32', 'Round of 16', 'Quarterfinal', 'Semifinal', 'Final']);
  });

  it('places BYEs for non-power-of-two participant counts and auto-advances top seeds without BYE vs BYE', () => {
    // 6 participants -> 8-slot bracket -> 2 BYEs for Seed 1 & Seed 2
    const bracket6 = generateKnockoutBracket({
      sportId: 'badminton',
      categoryId: 'cat-badm-14',
      participants: makeParticipants(6),
      drawMode: 'seeded',
    });

    expect(bracket6.bracketSize).toBe(8);
    expect(bracket6.byeCount).toBe(2);

    const qfNodes = bracket6.rounds[0].nodes;
    const byeNodes = qfNodes.filter((n) => n.status === 'bye');
    expect(byeNodes.length).toBe(2);

    // Ensure no match ever pits BYE vs BYE
    for (const n of qfNodes) {
      expect(n.participant1?.isBye && n.participant2?.isBye).toBeFalsy();
    }

    // Semifinals already have Seed 1 (top half) & Seed 2 (bottom half) placed cleanly
    const sfNodes = bracket6.rounds[1].nodes;
    expect(sfNodes[0].participant1?.id).toBe('p-1');
    expect(sfNodes[1].participant2?.id).toBe('p-2');
  });

  it('supports random and manual draw placement alongside doubles pairs', () => {
    const doubles = makeParticipants(4, true);
    const manual = generateKnockoutBracket({
      sportId: 'pickleball',
      categoryId: 'cat-pck-02',
      participants: doubles,
      drawMode: 'manual',
    });
    expect(manual.drawMode).toBe('manual');
    expect(manual.participantCount).toBe(4);

    let seedVal = 42;
    const deterministicRng = () => {
      seedVal = (seedVal * 16807) % 2147483647;
      return (seedVal - 1) / 2147483646;
    };
    const randomBrk = generateKnockoutBracket({
      sportId: 'pickleball',
      categoryId: 'cat-pck-04',
      participants: makeParticipants(5, true),
      drawMode: 'random',
      rng: deterministicRng,
    });
    expect(randomBrk.bracketSize).toBe(8);
    expect(randomBrk.byeCount).toBe(3);
  });

  it('automatically advances winners through Quarterfinal -> Semifinal -> Final -> Champion and prevents duplicate advancement', () => {
    let brk = generateKnockoutBracket({
      sportId: 'badminton',
      categoryId: 'cat-badm-01',
      participants: makeParticipants(4),
      drawMode: 'seeded',
    });

    const sf1 = brk.rounds[0].nodes[0];
    const sf2 = brk.rounds[0].nodes[1];

    // Advance SF1 winner
    const res1 = advanceBracketMatch(brk, {
      nodeIdOrMatchId: sf1.id,
      winnerId: sf1.participant1!.id,
      p1Score: '2',
      p2Score: '0',
      scoreSummary: '21-15, 21-18',
    });
    brk = res1.bracket;
    expect(brk.rounds[1].nodes[0].participant1?.id).toBe(sf1.participant1!.id);

    // Duplicate advancement guard: repeating exact same advance produces 0 changed nodes
    const dupRes = advanceBracketMatch(brk, {
      nodeIdOrMatchId: sf1.id,
      winnerId: sf1.participant1!.id,
      p1Score: '2',
      p2Score: '0',
      scoreSummary: '21-15, 21-18',
    });
    expect(dupRes.changedNodeIds.length).toBe(0);
    // Ensure winner didn't accidentally end up in participant2 slot as well
    expect(brk.rounds[1].nodes[0].participant2).toBeNull();

    // Advance SF2 winner via walkover
    brk = advanceBracketMatch(brk, {
      nodeIdOrMatchId: sf2.id,
      winnerId: sf2.participant2!.id,
      resultType: 'walkover',
      scoreSummary: 'Walkover',
    }).bracket;
    expect(brk.rounds[1].nodes[0].participant2?.id).toBe(sf2.participant2!.id);
    expect(brk.rounds[1].nodes[0].status).toBe('scheduled');

    // Finish Final -> Champion crowned!
    const fnl = brk.rounds[1].nodes[0];
    brk = advanceBracketMatch(brk, {
      nodeIdOrMatchId: fnl.id,
      winnerId: fnl.participant1!.id,
      p1Score: '2',
      p2Score: '1',
      scoreSummary: '21-19, 18-21, 21-17',
    }).bracket;

    expect(brk.champion?.participantId).toBe(fnl.participant1!.id);
  });

  it('requires administrative review before overwriting downstream played matches during result correction', () => {
    let brk = generateKnockoutBracket({
      sportId: 'squash',
      categoryId: 'cat-sqh-01',
      participants: makeParticipants(4),
      drawMode: 'seeded',
    });

    const sf1 = brk.rounds[0].nodes[0];
    const sf2 = brk.rounds[0].nodes[1];
    const fnl = brk.rounds[1].nodes[0];

    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: sf1.id, winnerId: sf1.participant1!.id, scoreSummary: '3-0' }).bracket;
    brk = advanceBracketMatch(brk, { nodeIdOrMatchId: sf2.id, winnerId: sf2.participant1!.id, scoreSummary: '3-1' }).bracket;

    // Case 1: Final has NOT been played yet -> correcting SF2 winner updates Final automatically without requiring review!
    const safeCorr = correctBracketMatchResult(brk, {
      nodeIdOrMatchId: sf2.id,
      newWinnerId: sf2.participant2!.id,
      newScoreSummary: 'Score sheet fix: 2-3',
      reason: 'Score sheet entry transposed',
    });
    expect(safeCorr.requiresAdminReview).toBe(false);
    expect(safeCorr.bracket.rounds[1].nodes[0].participant2?.id).toBe(sf2.participant2!.id);

    // Play & complete Final
    brk = advanceBracketMatch(safeCorr.bracket, {
      nodeIdOrMatchId: fnl.id,
      winnerId: safeCorr.bracket.rounds[1].nodes[0].participant1!.id,
      scoreSummary: 'Final 3-1',
    }).bracket;

    // Case 2: Final IS ALREADY COMPLETED -> correcting SF1 without adminApproved MUST require review!
    const blockedCorr = correctBracketMatchResult(brk, {
      nodeIdOrMatchId: sf1.id,
      newWinnerId: sf1.participant2!.id,
      newScoreSummary: 'Overturn SF1',
      reason: 'Late technical appeal',
      adminApproved: false,
    });
    expect(blockedCorr.requiresAdminReview).toBe(true);
    expect(blockedCorr.affectedDownstreamIds).toContain(fnl.id);
    // Downstream Final must NOT be silently overwritten yet
    expect(blockedCorr.bracket.champion?.participantId).toBe(brk.champion?.participantId);

    // Case 3: Admin approves override -> safely recalculates & resets affected Final cleanly
    const approvedCorr = correctBracketMatchResult(blockedCorr.bracket, {
      nodeIdOrMatchId: sf1.id,
      newWinnerId: sf1.participant2!.id,
      newScoreSummary: 'Overturned SF1 (3-2)',
      reason: 'Chief Jury sustained technical appeal',
      adminApproved: true,
    });
    expect(approvedCorr.requiresAdminReview).toBe(false);
    expect(approvedCorr.bracket.rounds[1].nodes[0].participant1?.id).toBe(sf1.participant2!.id);
    expect(approvedCorr.bracket.rounds[1].nodes[0].status).toBe('scheduled');
    expect(approvedCorr.bracket.champion).toBeUndefined();
  });

  it('prevents Chess knockout draw auto-advancement until organizer approves tie-break', () => {
    const brk = generateKnockoutBracket({
      sportId: 'chess',
      categoryId: 'cat-chs-01',
      participants: makeParticipants(4),
      drawMode: 'seeded',
    });
    const sf1 = brk.rounds[0].nodes[0];

    const drawResult = advanceBracketMatch(brk, {
      nodeIdOrMatchId: sf1.id,
      resultType: 'draw',
      scoreSummary: 'Draw (1/2-1/2)',
    });
    expect(drawResult.requiresAdminReview).toBe(true);
    // Final P1 slot must remain NULL (nobody auto-advanced!)
    expect(drawResult.bracket.rounds[1].nodes[0].participant1).toBeNull();

    // After organizer-approved Blitz/Armageddon tiebreak winner
    const tiebreakWin = advanceBracketMatch(drawResult.bracket, {
      nodeIdOrMatchId: sf1.id,
      winnerId: sf1.participant2!.id,
      resultType: 'tiebreak',
      scoreSummary: 'Blitz Playoff Win (Organizer Approved)',
    });
    expect(tiebreakWin.requiresAdminReview).toBe(false);
    expect(tiebreakWin.bracket.rounds[1].nodes[0].participant1?.id).toBe(sf1.participant2!.id);
  });

  it('keeps multi-participant Swimming/CrossFit competitors pending until qualification rules are confirmed', () => {
    const entries = [
      { participantId: 's1', participantName: 'Swimmer 1', clubId: 'asa', rank: 1, finishTimeMillis: 26000, status: 'finished' },
      { participantId: 's2', participantName: 'Swimmer 2', clubId: 'nmsa', rank: 2, finishTimeMillis: 26500, status: 'finished' },
      { participantId: 's3', participantName: 'Swimmer 3', clubId: 'nmmg', rank: 3, finishTimeMillis: 27800, status: 'finished' },
    ];

    const unconfigured = evaluatePerformanceQualification(entries, {
      qualifyTopN: 2,
      qualificationConfigured: false,
    });
    expect(unconfigured.every((e) => e.qualificationStatus === 'pending')).toBe(true);

    const confirmed = evaluatePerformanceQualification(entries, {
      qualifyTopN: 2,
      qualificationConfigured: true,
    });
    expect(confirmed[0].qualificationStatus).toBe('qualified');
    expect(confirmed[1].qualificationStatus).toBe('qualified');
    expect(confirmed[2].qualificationStatus).toBe('eliminated');
  });

  it('keeps rosters isolated across categories and propagates live match completion inside store', () => {
    const rosterOpen = getCategoryRoster('badminton', 'cat-badm-01', 6);
    const rosterU15 = getCategoryRoster('badminton', 'cat-badm-14', 6);
    const openIds = new Set(rosterOpen.map((r) => r.id));
    for (const p of rosterU15) {
      expect(openIds.has(p.id)).toBe(false);
    }

    const store = useChampionshipStore.getState();
    store.resetAllData();

    // Add a target Final match linked from mat-bdm-101.nextMatchId to verify store propagation cleanly
    const sfMatch = store.getMatch('mat-bdm-101')!;
    const targetNextId = sfMatch.nextMatchId || 'mat-bdm-final-target';
    if (!sfMatch.nextMatchId) {
      store.linkMatchToBracket(sfMatch.id, sfMatch.bracketNodeId || 'SF-1', targetNextId, 'p1', 'Test');
    }
    store.addMatch({
      ...sfMatch,
      id: targetNextId,
      matchNumber: 'M-BDM-F-TEST',
      round: 'Championship Final',
      status: 'upcoming',
      participant1: { id: 'tbd-1', name: 'Winner SF-1', shortName: 'TBD', clubId: 'asa', isTeam: false },
      participant2: { id: 'ply-149', name: 'Rohan Sharma', shortName: 'R. Sharma', clubId: 'nerul-gymkhana', isTeam: false },
      scoreHistory: [],
    });

    // Finish mat-bdm-101 (Badminton Men's Singles SF1: Aryan Tendulkar vs Rohan Deshmukh)
    store.completeMatch('mat-bdm-101', 'ply-101', 'Aryan Tendulkar won 21-17, 19-21, 21-17');

    const updatedState = useChampionshipStore.getState();
    const updatedFinal = updatedState.matches.find((m) => m.id === targetNextId);
    expect(updatedFinal?.participant1.id).toBe('ply-101');
    expect(updatedFinal?.participant1.name).toBe('Aryan Tendulkar');
    expect(updatedState.brackets['cat-badm-01'].rounds[2].nodes[0].participant1?.id).toBe('ply-101');

    // Walkover progression via store action
    store.awardWalkoverOrWithdrawal('mat-chs-111', 'ply-110', 'walkover', 'No show');
    const updatedChess = useChampionshipStore.getState().matches.find((m) => m.id === 'mat-chs-111');
    expect(updatedChess?.status).toBe('walkover');
    expect(updatedChess?.winnerId).toBe('ply-110');
  });
});

beforeEach(() => {
  // Ensure fresh store isolation if localStorage mock absent
});
