// ============================================================================
// SPORTXTREME EVENTS — Scoring Adapters Unit Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { badmintonAdapter, tableTennisAdapter, squashAdapter } from '../src/features/scoring/adapters/racquet-scoring';
import { tennisAdapter } from '../src/features/scoring/adapters/tennis-scoring';
import { cricketAdapter, formatOvers } from '../src/features/scoring/adapters/cricket-scoring';
import { goalAdapter } from '../src/features/scoring/adapters/goal-scoring';
import { athleticsTrackAdapter, swimmingAdapter } from '../src/features/scoring/adapters/timed-event-scoring';
import { chessAdapter } from '../src/features/scoring/adapters/chess-scoring';
import { carromAdapter } from '../src/features/scoring/adapters/carrom-scoring';
import { pickleballAdapter } from '../src/features/scoring/adapters/pickleball-scoring';
import { cueSportsAdapter } from '../src/features/scoring/adapters/cue-sports-scoring';
import { crossfitAdapter } from '../src/features/scoring/adapters/crossfit-scoring';

describe('Badminton Scoring Adapter', () => {
  it('correctly manages target score, deuce at 20-20, and win by 2', () => {
    let state = badmintonAdapter.getInitialState({ targetPoints: 21, bestOfSets: 3, p1Id: 'p1', p2Id: 'p2' });
    expect(state.sets[0].p1).toBe(0);
    expect(state.sets[0].p2).toBe(0);

    // Simulate to 20-20
    for (let i = 0; i < 20; i++) {
      state = badmintonAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
      state = badmintonAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p2' });
    }
    expect(state.sets[0].p1).toBe(20);
    expect(state.sets[0].p2).toBe(20);
    expect(state.isDeuce).toBe(true);

    // At 21-20, game is not over because win by 2 is required
    state = badmintonAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.sets[0].p1).toBe(21);
    expect(state.gamesWon.p1).toBe(0);

    // At 22-20, game is won by p1
    state = badmintonAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.gamesWon.p1).toBe(1);
    expect(state.currentSetIndex).toBe(1);
  });

  it('enforces hard cap at 30 points if configured', () => {
    let state = badmintonAdapter.getInitialState({ targetPoints: 21, maxPoints: 30, p1Id: 'p1', p2Id: 'p2' });
    state.sets[0].p1 = 29;
    state.sets[0].p2 = 29;

    // At 30-29, cap triggers set win even without lead of 2
    state = badmintonAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.gamesWon.p1).toBe(1);
  });
});

describe('Table Tennis Scoring Adapter', () => {
  it('wins at 11 points or deuce at 10-10 with 2-point margin', () => {
    let state = tableTennisAdapter.getInitialState({ targetPoints: 11, bestOfSets: 5, p1Id: 'p1', p2Id: 'p2' });

    for (let i = 0; i < 10; i++) {
      state = tableTennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
      state = tableTennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p2' });
    }
    expect(state.isDeuce).toBe(true);

    state = tableTennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    state = tableTennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.gamesWon.p1).toBe(1);
  });
});

describe('Lawn Tennis Scoring Adapter', () => {
  it('progresses 0 -> 15 -> 30 -> 40 -> Game', () => {
    let state = tennisAdapter.getInitialState({ p1Id: 'p1', p2Id: 'p2' });
    expect(state.currentPoints.p1).toBe('0');

    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.currentPoints.p1).toBe('15');

    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.currentPoints.p1).toBe('30');

    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.currentPoints.p1).toBe('40');

    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.currentGames.p1).toBe(1);
    expect(state.currentPoints.p1).toBe('0');
  });

  it('handles Deuce and Advantage cycle', () => {
    let state = tennisAdapter.getInitialState({ p1Id: 'p1', p2Id: 'p2' });
    state.currentPoints.p1 = '40';
    state.currentPoints.p2 = '40';

    // P1 scores -> Advantage P1
    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.currentPoints.p1).toBe('AD');

    // P2 scores -> Returns to 40-40 (Deuce)
    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p2' });
    expect(state.currentPoints.p1).toBe('40');
    expect(state.currentPoints.p2).toBe('40');

    // P2 scores again -> Advantage P2
    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p2' });
    expect(state.currentPoints.p2).toBe('AD');

    // P2 scores again -> Wins Game
    state = tennisAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p2' });
    expect(state.currentGames.p2).toBe(1);
  });
});

describe('Cricket Scoring Adapter', () => {
  it('stores legal deliveries as integer and computes over notation', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(1)).toBe('0.1');
    expect(formatOvers(5)).toBe('0.5');
    expect(formatOvers(6)).toBe('1.0');
    expect(formatOvers(52)).toBe('8.4');
  });

  it('handles wide delivery: increments runs without incrementing legal balls', () => {
    let state = cricketAdapter.getInitialState({ p1Id: 'p1', p2Id: 'p2', maxOvers: 10 });
    expect(state.innings1.legalDeliveries).toBe(0);
    expect(state.innings1.runs).toBe(0);

    state = cricketAdapter.applyAction(state, {
      type: 'BALL_DELIVERY',
      payload: { runs: 0, extraType: 'wide' },
    });

    expect(state.innings1.runs).toBe(1);
    expect(state.innings1.extras.wides).toBe(1);
    expect(state.innings1.legalDeliveries).toBe(0); // Legal balls remain 0!
  });

  it('handles regular runs and boundary scoring', () => {
    let state = cricketAdapter.getInitialState({ p1Id: 'p1', p2Id: 'p2', maxOvers: 10 });
    state = cricketAdapter.applyAction(state, {
      type: 'BALL_DELIVERY',
      payload: { runs: 6 },
    });
    expect(state.innings1.runs).toBe(6);
    expect(state.innings1.legalDeliveries).toBe(1);
  });
});

describe('Football Scoring Adapter', () => {
  it('records goals and updates timeline', () => {
    let state = goalAdapter.getInitialState({ p1Id: 'p1', p2Id: 'p2' });
    expect(state.p1Goals).toBe(0);

    state = goalAdapter.applyAction(state, {
      type: 'ADD_GOAL',
      participantId: 'p1',
      payload: { minute: 23, scorerName: 'Aryan T.' },
    });

    expect(state.p1Goals).toBe(1);
    expect(state.goals.length).toBe(1);
    expect(state.goals[0].minute).toBe(23);
  });
});

describe('Timed Events (Athletics & Swimming)', () => {
  it('sorts finish times ascending for electronic ranking', () => {
    let state = athleticsTrackAdapter.getInitialState({
      participants: [
        { participantId: 'p1', participantName: 'Runner A', clubId: 'asa', lane: 1 },
        { participantId: 'p2', participantName: 'Runner B', clubId: 'nmsa', lane: 2 },
      ],
    });

    state = athleticsTrackAdapter.applyAction(state, {
      type: 'RECORD_FINISH_TIME',
      payload: { participantId: 'p1', finishTimeMillis: 11420, finishTimeDisplay: '11.42s' },
    });

    state = athleticsTrackAdapter.applyAction(state, {
      type: 'RECORD_FINISH_TIME',
      payload: { participantId: 'p2', finishTimeMillis: 10890, finishTimeDisplay: '10.89s' },
    });

    // Runner B is faster (10.89s < 11.42s), so Runner B should be Rank 1!
    const runnerB = state.results.find((r) => r.participantId === 'p2');
    const runnerA = state.results.find((r) => r.participantId === 'p1');
    expect(runnerB?.rank).toBe(1);
    expect(runnerA?.rank).toBe(2);
  });
});

describe('Chess Scoring Adapter', () => {
  it('alternates turns and handles result records', () => {
    let state = chessAdapter.getInitialState({ whiteParticipantId: 'p1', blackParticipantId: 'p2' });
    expect(state.currentTurn).toBe('white');

    state = chessAdapter.applyAction(state, { type: 'RECORD_MOVE' });
    expect(state.currentTurn).toBe('black');
    expect(state.moveCount).toBe(1);

    state = chessAdapter.applyAction(state, {
      type: 'RECORD_RESULT',
      payload: { result: '1/2-1/2', reason: 'Draw by mutual agreement' },
    });
    expect(state.isComplete).toBe(true);
    expect(state.resultStatus).toBe('draw');
  });
});

describe('Pickleball Scoring Adapter', () => {
  it('handles sideout/points to 11 and win by 2', () => {
    let state = pickleballAdapter.getInitialState({ targetPoints: 11, bestOfSets: 3, p1Id: 'p1', p2Id: 'p2' });
    expect(state.sets[0].p1).toBe(0);

    for (let i = 0; i < 11; i++) {
      state = pickleballAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    }
    // 11-0 with 2-point lead should win game 1!
    expect(state.gamesWon.p1).toBe(1);
    expect(state.currentSetIndex).toBe(1);
  });
});

describe('Cue Sports (Billiards & Snooker) Adapter', () => {
  it('records ball potting, breaks, fouls and frame transitions', () => {
    let state = cueSportsAdapter.getInitialState({ bestOfFrames: 3, p1Id: 'p1', p2Id: 'p2' });
    expect(state.currentFrameScore.p1).toBe(0);

    // Pot a red (1 pt) and black (7 pts)
    state = cueSportsAdapter.applyAction(state, { type: 'POT_BALL', participantId: 'p1', payload: { points: 1 } });
    state = cueSportsAdapter.applyAction(state, { type: 'POT_BALL', participantId: 'p1', payload: { points: 7 } });
    expect(state.currentFrameScore.p1).toBe(8);
    expect(state.currentBreak).toBe(8);

    // Foul gives penalty points to opponent (p2)
    state = cueSportsAdapter.applyAction(state, { type: 'FOUL', participantId: 'p1', payload: { penalty: 4 } });
    expect(state.currentFrameScore.p2).toBe(4);
    expect(state.currentBreak).toBe(0);

    // Conclude frame
    state = cueSportsAdapter.applyAction(state, { type: 'END_FRAME' });
    expect(state.framesWon.p1).toBe(1);
    expect(state.currentFrameIndex).toBe(1);
  });
});

describe('CrossFit Scoring Adapter', () => {
  it('ranks athletes correctly based on For Time performance', () => {
    let state = crossfitAdapter.getInitialState({
      wodType: 'for_time',
      athletes: [
        { id: 'ath-1', name: 'Athlete Alpha', clubId: 'asa' },
        { id: 'ath-2', name: 'Athlete Beta', clubId: 'nmsa' },
      ],
    });

    state = crossfitAdapter.applyAction(state, {
      type: 'RECORD_SCORE',
      participantId: 'ath-1',
      payload: { timeSeconds: 320, timeDisplay: '05:20', status: 'finished' },
    });

    state = crossfitAdapter.applyAction(state, {
      type: 'RECORD_SCORE',
      participantId: 'ath-2',
      payload: { timeSeconds: 295, timeDisplay: '04:55', status: 'finished' },
    });

    // Athlete Beta is faster (295s < 320s), so Beta should be Rank 1
    const beta = state.results.find((r) => r.participantId === 'ath-2');
    const alpha = state.results.find((r) => r.participantId === 'ath-1');
    expect(beta?.rank).toBe(1);
    expect(alpha?.rank).toBe(2);
    // Qualification remains pending until organizer confirms criteria
    expect(beta?.qualificationStatus).toBe('pending');
    state = crossfitAdapter.applyAction(state, {
      type: 'CONFIRM_QUALIFICATIONS',
      payload: { qualifyTopN: 1, qualificationConfigured: true },
    });
    expect(state.results.find((r) => r.participantId === 'ath-2')?.qualificationStatus).toBe('qualified');
    expect(state.results.find((r) => r.participantId === 'ath-1')?.qualificationStatus).toBe('eliminated');
  });
});

describe('Phase 2 Sport-Specific Configs, Cricket Variants, Football Tiebreak, Chess & Carrom', () => {
  it('supports Squash configurable Best-of-3 & win-by-1 sudden-death override', () => {
    let state = squashAdapter.getInitialState({ bestOfSets: 3, targetPoints: 11, winByTwo: false, p1Id: 'p1', p2Id: 'p2' });
    state.sets[0] = { p1: 10, p2: 10 };
    state = squashAdapter.applyAction(state, { type: 'ADD_POINT', participantId: 'p1' });
    expect(state.gamesWon.p1).toBe(1);
  });

  it('tracks Pickleball Doubles server hand rotation before side-out switch', () => {
    let state = pickleballAdapter.getInitialState({ format: 'doubles', p1Id: 't1', p2Id: 't2' });
    expect(state.servingParticipantId).toBe('t1');
    expect(state.serverNumber).toBe(2); // opening service starts at Server 2
    state = pickleballAdapter.applyAction(state, { type: 'SIDE_OUT' });
    expect(state.servingParticipantId).toBe('t2');
    expect(state.serverNumber).toBe(1);
    state = pickleballAdapter.applyAction(state, { type: 'SIDE_OUT' });
    expect(state.servingParticipantId).toBe('t2');
    expect(state.serverNumber).toBe(2);
  });

  it('shares Cricket adapter cleanly across 6-over Tennis Cricket and resolves ties via Super Over', () => {
    let state = cricketAdapter.getInitialState({ p1Id: 't1', p2Id: 't2', maxOvers: 1, sportVariant: 'tennis-cricket', isKnockout: true });
    // Innings 1: 6 legal balls totaling 8 runs
    for (let i = 0; i < 6; i++) {
      state = cricketAdapter.applyAction(state, { type: 'BALL_DELIVERY', payload: { runs: i === 0 ? 3 : 1 } });
    }
    expect(state.currentInningsIndex).toBe(2);
    expect(state.targetRuns).toBe(9);
    // Innings 2: 6 balls totaling exact 8 runs -> Super Over required!
    for (let i = 0; i < 6; i++) {
      state = cricketAdapter.applyAction(state, { type: 'BALL_DELIVERY', payload: { runs: i === 0 ? 3 : 1 } });
    }
    expect(state.isComplete).toBe(false);
    expect(state.requiresSuperOver).toBe(true);
    state = cricketAdapter.applyAction(state, { type: 'RECORD_SUPER_OVER', payload: { p1Runs: 14, p2Runs: 9 } });
    expect(state.isComplete).toBe(true);
    expect(state.winnerParticipantId).toBe('t1');
    expect(state.resultStatus).toBe('tiebreak');
  });

  it('requires Penalty Shootout when knockout Football finishes level at Full Time', () => {
    let state = goalAdapter.getInitialState({ p1Id: 't1', p2Id: 't2', isKnockout: true });
    state = goalAdapter.applyAction(state, { type: 'ADD_GOAL', participantId: 't1' });
    state = goalAdapter.applyAction(state, { type: 'ADD_GOAL', participantId: 't2' });
    state = goalAdapter.applyAction(state, { type: 'SET_PERIOD', payload: { period: 'Full Time' } });
    expect(state.isComplete).toBe(false);
    expect(state.requiresTieBreak).toBe(true);

    state = goalAdapter.applyAction(state, { type: 'SET_PERIOD', payload: { period: 'Penalties' } });
    state = goalAdapter.applyAction(state, { type: 'ADD_GOAL', participantId: 't2' });
    state = goalAdapter.applyAction(state, { type: 'CONCLUDE_SHOOTOUT' });
    expect(state.isComplete).toBe(true);
    expect(state.winnerParticipantId).toBe('t2');
  });

  it('requires organizer-approved tie-break winner on knockout Chess draws and tracks Carrom boards', () => {
    let chess = chessAdapter.getInitialState({ whiteParticipantId: 'w', blackParticipantId: 'b', isKnockout: true });
    chess = chessAdapter.applyAction(chess, { type: 'RECORD_RESULT', payload: { result: '1/2-1/2' } });
    expect(chess.winnerParticipantId).toBeUndefined();
    expect(chess.requiresTieBreakApproval).toBe(true);

    chess = chessAdapter.applyAction(chess, {
      type: 'RECORD_TIEBREAK_WINNER',
      payload: { winnerId: 'b', tieBreakMethod: 'Armageddon', approvedByOrganizer: true },
    });
    expect(chess.winnerParticipantId).toBe('b');
    expect(chess.requiresTieBreakApproval).toBe(false);

    let carrom = carromAdapter.getInitialState({ p1Id: 'c1', p2Id: 'c2', targetPoints: 25, maxBoards: 8 });
    carrom = carromAdapter.applyAction(carrom, { type: 'RECORD_BOARD', payload: { p1Points: 8, p2Points: 0 } });
    expect(carrom.currentBoardNumber).toBe(2);
    expect(carrom.p1TotalPoints).toBe(8);
  });

  it('handles Swimming Relay multi-lane finish timing and guarded qualification confirmation', () => {
    let swim = swimmingAdapter.getInitialState({
      participants: [
        { participantId: 'r1', participantName: 'ASA Relay', clubId: 'asa', lane: 2 },
        { participantId: 'r2', participantName: 'NMSA Relay', clubId: 'nmsa', lane: 3 },
      ],
    });
    swim = swimmingAdapter.applyAction(swim, {
      type: 'RECORD_FINISH_TIME',
      payload: { participantId: 'r1', finishTimeMillis: 101200, finishTimeDisplay: '01:41.20' },
    });
    swim = swimmingAdapter.applyAction(swim, {
      type: 'RECORD_FINISH_TIME',
      payload: { participantId: 'r2', finishTimeMillis: 105400, finishTimeDisplay: '01:45.40' },
    });
    expect(swim.results[0].qualificationStatus).toBe('pending');
    expect(swim.results[1].qualificationStatus).toBe('pending');
    swim = swimmingAdapter.applyAction(swim, {
      type: 'CONFIRM_QUALIFICATIONS',
      payload: { qualifyTopN: 1, qualificationConfigured: true },
    });
    expect(swim.results.find((r) => r.participantId === 'r1')?.qualificationStatus).toBe('qualified');
    expect(swim.results.find((r) => r.participantId === 'r2')?.qualificationStatus).toBe('eliminated');
  });
});

