// ============================================================================
// SPORTXTREME EVENTS — Football Scoring Adapter (Configurable Timer & Tie-Break)
// ============================================================================

import { GoalScoreState, ScoringAdapter } from '../engine/scoring-types';

export const goalAdapter: ScoringAdapter<GoalScoreState> = {
  sportType: 'football',
  scoringFamily: 'goal',

  getInitialState: (config = {}) => {
    const p1Id = (config.p1Id as string) || 'team-1';
    const p2Id = (config.p2Id as string) || 'team-2';
    const halfDurationMinutes = (config.halfDurationMinutes as number) || 10;
    const tieBreakProcedure =
      (config.tieBreakProcedure as GoalScoreState['tieBreakProcedure']) || 'penalties';

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      p1Goals: 0,
      p2Goals: 0,
      currentPeriod: '1st Half',
      clockElapsedSeconds: 0,
      clockIsRunning: true,
      goals: [],
      halfDurationMinutes,
      tieBreakProcedure,
      isKnockout: config.isKnockout !== undefined ? Boolean(config.isKnockout) : true,
      requiresTieBreak: false,
      lastActionSummary: 'Match Kickoff',
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete && action.type !== 'CORRECT_SCORE') {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CORRECT_SCORE') return currentState;

    const state: GoalScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const isP1 = action.participantId === state.p1Id;

    if (action.type === 'ADD_GOAL') {
      const payload = (action.payload as { minute?: number; scorerName?: string }) || {};
      const minute = payload.minute || Math.floor(state.clockElapsedSeconds / 60) + 1;

      if (state.currentPeriod === 'Penalties') {
        if (!state.penaltiesScore) state.penaltiesScore = { p1: 0, p2: 0 };
        if (isP1) state.penaltiesScore.p1 += 1;
        else state.penaltiesScore.p2 += 1;
        state.lastActionSummary = `Penalty Converted (${isP1 ? 'Team 1' : 'Team 2'}) — Pens: ${state.penaltiesScore.p1}-${state.penaltiesScore.p2}`;
      } else {
        if (isP1) state.p1Goals += 1;
        else state.p2Goals += 1;

        state.goals.push({
          participantId: action.participantId!,
          scorerName: payload.scorerName || (isP1 ? 'Team 1' : 'Team 2'),
          minute,
          period: state.currentPeriod,
        });

        state.lastActionSummary = `GOAL! ${payload.scorerName || (isP1 ? 'Team 1' : 'Team 2')} (${minute}') — ${state.p1Goals} : ${state.p2Goals}`;
      }
    } else if (action.type === 'SUBTRACT_GOAL') {
      if (state.currentPeriod === 'Penalties' && state.penaltiesScore) {
        if (isP1 && state.penaltiesScore.p1 > 0) state.penaltiesScore.p1 -= 1;
        if (!isP1 && state.penaltiesScore.p2 > 0) state.penaltiesScore.p2 -= 1;
        state.lastActionSummary = `Penalty reversed: ${state.penaltiesScore.p1}-${state.penaltiesScore.p2}`;
      } else {
        if (isP1 && state.p1Goals > 0) {
          state.p1Goals -= 1;
          const idx = [...state.goals].reverse().findIndex((g) => g.participantId === state.p1Id);
          if (idx >= 0) {
            state.goals.splice(state.goals.length - 1 - idx, 1);
          }
        } else if (!isP1 && state.p2Goals > 0) {
          state.p2Goals -= 1;
          const idx = [...state.goals].reverse().findIndex((g) => g.participantId === state.p2Id);
          if (idx >= 0) {
            state.goals.splice(state.goals.length - 1 - idx, 1);
          }
        }
        state.lastActionSummary = `Goal reversed: ${state.p1Goals} : ${state.p2Goals}`;
      }
    } else if (action.type === 'TICK_CLOCK' || action.type === 'SET_CLOCK') {
      const payload = (action.payload as { deltaSeconds?: number; elapsedSeconds?: number }) || {};
      if (typeof payload.elapsedSeconds === 'number') {
        state.clockElapsedSeconds = Math.max(0, payload.elapsedSeconds);
      } else {
        state.clockElapsedSeconds = Math.max(0, state.clockElapsedSeconds + (payload.deltaSeconds ?? 60));
      }
      const mins = Math.floor(state.clockElapsedSeconds / 60);
      const secs = state.clockElapsedSeconds % 60;
      state.lastActionSummary = `Match Clock: ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else if (action.type === 'CONCLUDE_SHOOTOUT') {
      const p = state.penaltiesScore || { p1: 0, p2: 0 };
      if (p.p1 !== p.p2) {
        state.isComplete = true;
        state.clockIsRunning = false;
        state.requiresTieBreak = false;
        state.resultStatus = 'tiebreak';
        state.winnerParticipantId = p.p1 > p.p2 ? state.p1Id : state.p2Id;
        state.lastActionSummary = `Full Time (${state.p1Goals}-${state.p2Goals}) • Won ${p.p1}-${p.p2} on Penalties`;
      }
    } else if (action.type === 'SET_PERIOD') {
      const payload = (action.payload as { period: GoalScoreState['currentPeriod'] }) || {};
      if (payload.period) {
        state.currentPeriod = payload.period;
        if (payload.period === 'Half Time') {
          state.halfTimeScore = { p1: state.p1Goals, p2: state.p2Goals };
          state.clockIsRunning = false;
        } else if (payload.period === '2nd Half' || payload.period === 'Extra Time') {
          state.clockIsRunning = true;
        } else if (payload.period === 'Penalties') {
          state.clockIsRunning = false;
          if (!state.penaltiesScore) state.penaltiesScore = { p1: 0, p2: 0 };
        } else if (payload.period === 'Full Time') {
          state.clockIsRunning = false;
          if (state.p1Goals > state.p2Goals) {
            state.isComplete = true;
            state.winnerParticipantId = state.p1Id;
            state.resultStatus = 'normal';
          } else if (state.p2Goals > state.p1Goals) {
            state.isComplete = true;
            state.winnerParticipantId = state.p2Id;
            state.resultStatus = 'normal';
          } else if (state.isKnockout) {
            // In knockout football, drawn regulation requires Extra Time or Penalty Shootout
            state.isComplete = false;
            state.requiresTieBreak = true;
            state.resultStatus = 'draw';
            state.lastActionSummary = `Level ${state.p1Goals}-${state.p2Goals} at Full Time — ${state.tieBreakProcedure === 'extra_time_then_penalties' ? 'Extra Time / Penalties' : 'Penalty Shootout'} Required`;
            return state;
          } else {
            state.isComplete = true;
            state.resultStatus = 'draw';
          }
        }
        state.lastActionSummary = `Period changed: ${state.currentPeriod}`;
      }
    } else if (action.type === 'CORRECT_SCORE') {
      const payload = (action.payload as { p1Goals?: number; p2Goals?: number }) || {};
      if (typeof payload.p1Goals === 'number') state.p1Goals = Math.max(0, payload.p1Goals);
      if (typeof payload.p2Goals === 'number') state.p2Goals = Math.max(0, payload.p2Goals);
      state.lastActionSummary = `Score corrected: ${state.p1Goals} - ${state.p2Goals}`;
    }

    return state;
  },

  checkCompletion: (state) => {
    if (state.isComplete) {
      if (state.winnerParticipantId === state.p1Id) {
        const penStr = state.penaltiesScore ? ` (Pens ${state.penaltiesScore.p1}-${state.penaltiesScore.p2})` : '';
        return { isComplete: true, winnerId: state.p1Id, finalSummary: `Team 1 won ${state.p1Goals}-${state.p2Goals}${penStr}` };
      }
      if (state.winnerParticipantId === state.p2Id) {
        const penStr = state.penaltiesScore ? ` (Pens ${state.penaltiesScore.p1}-${state.penaltiesScore.p2})` : '';
        return { isComplete: true, winnerId: state.p2Id, finalSummary: `Team 2 won ${state.p2Goals}-${state.p1Goals}${penStr}` };
      }
      return { isComplete: true, finalSummary: `Match Drawn ${state.p1Goals}-${state.p2Goals}` };
    }
    return { isComplete: false, finalSummary: 'Match in progress' };
  },

  formatScoreDisplay: (state) => {
    const base = `${state.p1Goals} - ${state.p2Goals} (${state.currentPeriod})`;
    if (state.penaltiesScore) {
      return `${base} [Pens ${state.penaltiesScore.p1}-${state.penaltiesScore.p2}]`;
    }
    return base;
  },
};
