// ============================================================================
// SPORTXTREME EVENTS — Team Points Scoring Adapter
// (Basketball, Volleyball, Kabaddi, Kho Kho, Throwball)
// ============================================================================

import { TeamPointsScoreState, ScoringAdapter } from '../engine/scoring-types';

export const createTeamPointsAdapter = (
  sport: 'basketball' | 'volleyball' | 'kabaddi' | 'kho_kho' | 'throwball'
): ScoringAdapter<TeamPointsScoreState> => {
  return {
    sportType: sport,
    scoringFamily: 'team_points',

    getInitialState: (config = {}) => {
      const p1Id = (config.p1Id as string) || 'team-1';
      const p2Id = (config.p2Id as string) || 'team-2';

      let initialPeriod = 'Period 1';
      if (sport === 'basketball') initialPeriod = 'Q1';
      else if (sport === 'volleyball' || sport === 'throwball') initialPeriod = 'Set 1';
      else if (sport === 'kabaddi') initialPeriod = '1st Half';
      else if (sport === 'kho_kho') initialPeriod = 'Turn 1';

      return {
        version: 1,
        isComplete: false,
        p1Id,
        p2Id,
        sport,
        p1Points: 0,
        p2Points: 0,
        currentPeriod: initialPeriod,
        sets: sport === 'volleyball' || sport === 'throwball' ? [{ p1: 0, p2: 0 }] : undefined,
        kabaddiStats: sport === 'kabaddi' ? { p1Bonus: 0, p2Bonus: 0, p1AllOut: 0, p2AllOut: 0 } : undefined,
        lastActionSummary: `${sport.toUpperCase()} match initialized`,
      };
    },

    validateAction: (state, action) => {
      if (state.isComplete) {
        return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
      }
      return { isValid: true };
    },

    applyAction: (currentState, action) => {
      if (currentState.isComplete) return currentState;

      const state: TeamPointsScoreState = JSON.parse(JSON.stringify(currentState));
      state.version += 1;

      const isP1 = action.participantId === state.p1Id;
      const points = (action.payload as { points?: number })?.points || 1;

      if (action.type === 'ADD_POINTS') {
        if (isP1) state.p1Points += points;
        else state.p2Points += points;

        if (state.sets && state.sets.length > 0) {
          const currentSet = state.sets[state.sets.length - 1];
          if (isP1) currentSet.p1 += points;
          else currentSet.p2 += points;
        }

        state.lastActionSummary = `+${points} pts to ${isP1 ? 'Team 1' : 'Team 2'} (${state.p1Points}-${state.p2Points})`;
      } else if (action.type === 'KABADDI_EVENT') {
        const payload = (action.payload as { eventType: 'touch' | 'bonus' | 'super_tackle' | 'all_out' }) || { eventType: 'touch' };
        let pts = 1;
        if (payload.eventType === 'super_tackle' || payload.eventType === 'all_out') pts = 2;

        if (isP1) {
          state.p1Points += pts;
          if (payload.eventType === 'bonus') state.kabaddiStats!.p1Bonus += 1;
          if (payload.eventType === 'all_out') state.kabaddiStats!.p1AllOut += 1;
        } else {
          state.p2Points += pts;
          if (payload.eventType === 'bonus') state.kabaddiStats!.p2Bonus += 1;
          if (payload.eventType === 'all_out') state.kabaddiStats!.p2AllOut += 1;
        }

        state.lastActionSummary = `${payload.eventType.toUpperCase()} (+${pts}) — ${state.p1Points} : ${state.p2Points}`;
      } else if (action.type === 'SET_PERIOD') {
        const payload = (action.payload as { period: string }) || {};
        if (payload.period) {
          state.currentPeriod = payload.period;
          if (state.sets && (sport === 'volleyball' || sport === 'throwball')) {
            state.sets.push({ p1: 0, p2: 0 });
          }
          state.lastActionSummary = `Period advanced to: ${state.currentPeriod}`;
        }
      } else if (action.type === 'COMPLETE_MATCH') {
        state.isComplete = true;
        if (state.p1Points > state.p2Points) {
          state.winnerParticipantId = state.p1Id;
          state.resultStatus = 'normal';
        } else if (state.p2Points > state.p1Points) {
          state.winnerParticipantId = state.p2Id;
          state.resultStatus = 'normal';
        } else {
          state.resultStatus = 'draw';
        }
        state.lastActionSummary = `Final Result: ${state.p1Points} - ${state.p2Points}`;
      }

      return state;
    },

    checkCompletion: (state) => {
      if (state.isComplete) {
        if (state.p1Points > state.p2Points) {
          return { isComplete: true, winnerId: state.p1Id, finalSummary: `Won by Team 1 (${state.p1Points}-${state.p2Points})` };
        }
        if (state.p2Points > state.p1Points) {
          return { isComplete: true, winnerId: state.p2Id, finalSummary: `Won by Team 2 (${state.p2Points}-${state.p1Points})` };
        }
        return { isComplete: true, finalSummary: `Drawn (${state.p1Points}-${state.p2Points})` };
      }
      return { isComplete: false, finalSummary: 'Match in progress' };
    },

    formatScoreDisplay: (state) => {
      return `${state.p1Points} - ${state.p2Points} (${state.currentPeriod})`;
    },
  };
};

export const basketballAdapter = createTeamPointsAdapter('basketball');
export const volleyballAdapter = createTeamPointsAdapter('volleyball');
export const kabaddiAdapter = createTeamPointsAdapter('kabaddi');
export const khoKhoAdapter = createTeamPointsAdapter('kho_kho');
export const throwballAdapter = createTeamPointsAdapter('throwball');
