// ============================================================================
// SPORTXTREME EVENTS — Shared Cricket Scoring Engine
// Shared across Leather Cricket, Tennis Cricket & Ladies Turf Cricket
// with independent category/sport configurations (overs, wickets, tie-break)
// ============================================================================

import { CricketScoreState, ScoringAdapter } from '../engine/scoring-types';

export const formatOvers = (legalDeliveries: number): string => {
  const completedOvers = Math.floor(legalDeliveries / 6);
  const remainingBalls = legalDeliveries % 6;
  return `${completedOvers}.${remainingBalls}`;
};

export const cricketAdapter: ScoringAdapter<CricketScoreState> = {
  sportType: 'cricket',
  scoringFamily: 'cricket',

  getInitialState: (config = {}) => {
    const p1Id = (config.p1Id as string) || 'team-1';
    const p2Id = (config.p2Id as string) || 'team-2';
    const maxOvers = (config.maxOvers as number) || 10;
    const maxWickets = (config.maxWickets as number) || 10;
    const sportVariant = config.sportVariant as CricketScoreState['sportVariant'];
    const tieBreakMode = (config.tieBreakMode as CricketScoreState['tieBreakMode']) || 'super_over';

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      maxOvers,
      maxWickets,
      sportVariant,
      tieBreakMode,
      isKnockout: config.isKnockout !== undefined ? Boolean(config.isKnockout) : true,
      requiresSuperOver: false,
      currentInningsIndex: 1,
      innings1: {
        battingParticipantId: p1Id,
        runs: 0,
        wickets: 0,
        legalDeliveries: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        currentOverBalls: [],
      },
      lastActionSummary: `Match Initialized (${maxOvers} Overs Format)`,
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete && action.type !== 'CORRECT_SCORE' && action.type !== 'RECORD_SUPER_OVER') {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CORRECT_SCORE' && action.type !== 'RECORD_SUPER_OVER') {
      return currentState;
    }

    const state: CricketScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const currentInnings = state.currentInningsIndex === 1 ? state.innings1 : state.innings2!;
    const maxBalls = state.maxOvers * 6;
    const maxWickets = state.maxWickets || 10;

    if (action.type === 'END_INNINGS' && state.currentInningsIndex === 1) {
      state.targetRuns = state.innings1.runs + 1;
      state.currentInningsIndex = 2;
      state.innings2 = {
        battingParticipantId: state.p2Id,
        runs: 0,
        wickets: 0,
        legalDeliveries: 0,
        extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        currentOverBalls: [],
      };
      state.lastActionSummary = `Innings 1 Declared / Closed. Target: ${state.targetRuns} in ${state.maxOvers} overs`;
      return state;
    }

    if (action.type === 'RECORD_SUPER_OVER') {
      const payload = (action.payload as { p1Runs: number; p2Runs: number }) || { p1Runs: 0, p2Runs: 0 };
      state.superOver = {
        p1Runs: payload.p1Runs,
        p2Runs: payload.p2Runs,
        completed: payload.p1Runs !== payload.p2Runs,
      };
      if (payload.p1Runs !== payload.p2Runs) {
        state.isComplete = true;
        state.requiresSuperOver = false;
        state.winnerParticipantId = payload.p1Runs > payload.p2Runs ? state.p1Id : state.p2Id;
        state.resultStatus = 'tiebreak';
        state.lastActionSummary = `Super Over Result: ${
          payload.p1Runs > payload.p2Runs ? 'Team 1' : 'Team 2'
        } won Super Over (${payload.p1Runs}-${payload.p2Runs})`;
      } else {
        state.lastActionSummary = `Super Over Tied (${payload.p1Runs}-${payload.p2Runs}) — Replay Required`;
      }
      return state;
    }

    if (action.type === 'CORRECT_SCORE') {
      const payload = (action.payload as {
        innings?: 1 | 2;
        runs?: number;
        wickets?: number;
        legalDeliveries?: number;
      }) || {};
      const targetInn = payload.innings === 2 && state.innings2 ? state.innings2 : state.innings1;
      if (typeof payload.runs === 'number') targetInn.runs = Math.max(0, payload.runs);
      if (typeof payload.wickets === 'number') targetInn.wickets = Math.min(maxWickets, Math.max(0, payload.wickets));
      if (typeof payload.legalDeliveries === 'number') targetInn.legalDeliveries = Math.max(0, payload.legalDeliveries);
      if (state.innings2) {
        state.targetRuns = state.innings1.runs + 1;
      }
      state.lastActionSummary = `Cricket score corrected: ${targetInn.runs}/${targetInn.wickets}`;
      return state;
    }

    if (action.type === 'BALL_DELIVERY') {
      const payload = (action.payload as {
        runs?: number;
        isWicket?: boolean;
        extraType?: 'wide' | 'noBall' | 'bye' | 'legBye' | null;
      }) || {};

      const runs = payload.runs || 0;
      const isWicket = Boolean(payload.isWicket);
      const extraType = payload.extraType;

      if (extraType === 'wide') {
        currentInnings.runs += 1 + runs;
        currentInnings.extras.wides += 1 + runs;
        currentInnings.currentOverBalls.push(`Wd${runs > 0 ? `+${runs}` : ''}`);
        state.lastActionSummary = `Wide + ${runs} run(s)`;
      } else if (extraType === 'noBall') {
        currentInnings.runs += 1 + runs;
        currentInnings.extras.noBalls += 1 + runs;
        currentInnings.currentOverBalls.push(`Nb${runs > 0 ? `+${runs}` : ''}`);
        state.lastActionSummary = `No Ball + ${runs} run(s)`;
      } else {
        currentInnings.legalDeliveries += 1;
        currentInnings.runs += runs;

        if (extraType === 'bye') {
          currentInnings.extras.byes += runs;
          currentInnings.currentOverBalls.push(`B${runs}`);
        } else if (extraType === 'legBye') {
          currentInnings.extras.legByes += runs;
          currentInnings.currentOverBalls.push(`Lb${runs}`);
        } else if (isWicket) {
          currentInnings.wickets += 1;
          currentInnings.currentOverBalls.push(runs > 0 ? `W+${runs}` : 'W');
          state.lastActionSummary = `WICKET! (${currentInnings.runs}/${currentInnings.wickets})`;
        } else {
          currentInnings.currentOverBalls.push(runs.toString());
          state.lastActionSummary = `${runs} run(s) scored`;
        }
      }

      if (currentInnings.legalDeliveries % 6 === 0 && extraType !== 'wide' && extraType !== 'noBall') {
        currentInnings.currentOverBalls = [];
      }

      if (state.currentInningsIndex === 1) {
        if (currentInnings.legalDeliveries >= maxBalls || currentInnings.wickets >= maxWickets) {
          state.targetRuns = currentInnings.runs + 1;
          state.currentInningsIndex = 2;
          state.innings2 = {
            battingParticipantId: state.p2Id,
            runs: 0,
            wickets: 0,
            legalDeliveries: 0,
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
            currentOverBalls: [],
          };
          state.lastActionSummary = `Innings 1 Complete. Target: ${state.targetRuns} in ${state.maxOvers} overs`;
        }
      } else if (state.currentInningsIndex === 2) {
        const target = state.targetRuns || 0;
        if (currentInnings.runs >= target) {
          state.isComplete = true;
          state.winnerParticipantId = state.p2Id;
          const wicketsRemaining = maxWickets - currentInnings.wickets;
          state.resultStatus = 'normal';
          state.lastActionSummary = `Team 2 won by ${wicketsRemaining} wicket(s)!`;
        } else if (currentInnings.legalDeliveries >= maxBalls || currentInnings.wickets >= maxWickets) {
          if (currentInnings.runs === target - 1) {
            state.resultStatus = 'draw';
            if (state.isKnockout) {
              // Require Super Over / tie-break resolution in knockout
              state.isComplete = false;
              state.requiresSuperOver = true;
              state.lastActionSummary = `Match Tied (${currentInnings.runs}-${currentInnings.runs}) — Super Over Required`;
            } else {
              state.isComplete = true;
              state.lastActionSummary = `Match Tied! Both teams scored ${currentInnings.runs}`;
            }
          } else {
            state.isComplete = true;
            state.winnerParticipantId = state.p1Id;
            const runDiff = target - 1 - currentInnings.runs;
            state.resultStatus = 'normal';
            state.lastActionSummary = `Team 1 won by ${runDiff} run(s)!`;
          }
        }
      }
    }

    return state;
  },

  checkCompletion: (state) => {
    if (state.isComplete) {
      return {
        isComplete: true,
        winnerId: state.winnerParticipantId,
        finalSummary: state.lastActionSummary || 'Match Completed',
      };
    }
    return { isComplete: false, finalSummary: 'Match in progress' };
  },

  formatScoreDisplay: (state) => {
    const inn1 = state.innings1;
    const ov1 = formatOvers(inn1.legalDeliveries);
    const inn1Text = `${inn1.runs}/${inn1.wickets} (${ov1} ov)`;

    if (state.currentInningsIndex === 1) {
      return inn1Text;
    }

    const inn2 = state.innings2!;
    const ov2 = formatOvers(inn2.legalDeliveries);
    const inn2Text = `${inn2.runs}/${inn2.wickets} (${ov2} ov)`;

    return `${inn1Text} vs ${inn2Text} [Target: ${state.targetRuns}]`;
  },
};
