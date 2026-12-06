// ============================================================================
// SPORTXTREME EVENTS — Pickleball Scoring Adapter (Singles & Doubles)
// ============================================================================

import { PickleballScoreState, ScoringAdapter } from '../engine/scoring-types';

export const pickleballAdapter: ScoringAdapter<PickleballScoreState> = {
  sportType: 'pickleball',
  scoringFamily: 'pickleball',

  getInitialState: (config = {}) => {
    const bestOf = (config.bestOfSets as number) || 3;
    const target = (config.targetPoints as number) || 11;
    const winByTwo = config.winByTwo !== undefined ? Boolean(config.winByTwo) : true;
    const format = (config.format as 'singles' | 'doubles') || 'singles';
    const p1Id = (config.p1Id as string) || 'p1';
    const p2Id = (config.p2Id as string) || 'p2';

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      targetPoints: target,
      winByTwo,
      bestOfSets: bestOf,
      currentSetIndex: 0,
      sets: Array.from({ length: bestOf }, () => ({ p1: 0, p2: 0 })),
      gamesWon: { p1: 0, p2: 0 },
      servingParticipantId: p1Id,
      serverNumber: format === 'doubles' ? 2 : 1, // In doubles, starting team starts on Server 2
      isSecondServer: format === 'doubles',
      format,
      lastActionSummary: `Pickleball (${format}) match started`,
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete && action.type !== 'CORRECT_SCORE') {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    if (action.type === 'ADD_POINT' || action.type === 'SUBTRACT_POINT') {
      const id = action.participantId;
      if (!id || (id !== state.p1Id && id !== state.p2Id)) {
        return { isValid: false, errorCode: 'INVALID_PARTICIPANT', errorMessage: 'Invalid participant.' };
      }
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CORRECT_SCORE') return currentState;

    const state: PickleballScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const currentSet = state.sets[state.currentSetIndex] || { p1: 0, p2: 0 };
    const isP1 = action.participantId === state.p1Id;

    if (action.type === 'ADD_POINT') {
      if (isP1) currentSet.p1 += 1;
      else currentSet.p2 += 1;

      state.servingParticipantId = action.participantId;
      state.lastActionSummary = `Point won by ${isP1 ? 'Team 1' : 'Team 2'} (${currentSet.p1}-${currentSet.p2})`;

      const minLead = state.winByTwo ? 2 : 1;
      if (
        (currentSet.p1 >= state.targetPoints || currentSet.p2 >= state.targetPoints) &&
        Math.abs(currentSet.p1 - currentSet.p2) >= minLead
      ) {
        const winnerId = currentSet.p1 > currentSet.p2 ? state.p1Id : state.p2Id;
        currentSet.winnerId = winnerId;
        if (winnerId === state.p1Id) state.gamesWon.p1 += 1;
        else state.gamesWon.p2 += 1;

        const setsNeeded = Math.ceil(state.bestOfSets / 2);
        if (state.gamesWon.p1 >= setsNeeded || state.gamesWon.p2 >= setsNeeded) {
          state.isComplete = true;
          state.winnerParticipantId = winnerId;
          state.resultStatus = 'normal';
          state.lastActionSummary = `Game over! Winner: ${winnerId === state.p1Id ? 'Participant 1' : 'Participant 2'}`;
        } else {
          state.currentSetIndex += 1;
          state.lastActionSummary = `Game won (${currentSet.p1}-${currentSet.p2}). Starting Game ${state.currentSetIndex + 1}`;
        }
      }
    } else if (action.type === 'SUBTRACT_POINT') {
      if (isP1 && currentSet.p1 > 0) currentSet.p1 -= 1;
      if (!isP1 && currentSet.p2 > 0) currentSet.p2 -= 1;
      state.lastActionSummary = `Point decremented (${currentSet.p1}-${currentSet.p2})`;
    } else if (action.type === 'SIDE_OUT') {
      if (state.format === 'doubles' && state.serverNumber === 1) {
        state.serverNumber = 2;
        state.isSecondServer = true;
        state.lastActionSummary = `Second Server activated for ${state.servingParticipantId === state.p1Id ? 'Team 1' : 'Team 2'}`;
      } else {
        state.servingParticipantId = state.servingParticipantId === state.p1Id ? state.p2Id : state.p1Id;
        state.serverNumber = 1;
        state.isSecondServer = false;
        state.lastActionSummary = `Side Out! Service switched to ${state.servingParticipantId === state.p1Id ? 'Team 1' : 'Team 2'} (Server 1)`;
      }
    } else if (action.type === 'CORRECT_SCORE') {
      const payload = action.payload as { p1?: number; p2?: number };
      if (payload) {
        if (typeof payload.p1 === 'number') currentSet.p1 = Math.max(0, payload.p1);
        if (typeof payload.p2 === 'number') currentSet.p2 = Math.max(0, payload.p2);
        state.lastActionSummary = `Score corrected: ${currentSet.p1}-${currentSet.p2}`;
      }
    }

    return state;
  },

  checkCompletion: (state) => {
    const setsNeeded = Math.ceil(state.bestOfSets / 2);
    if (state.gamesWon.p1 >= setsNeeded) {
      return { isComplete: true, winnerId: state.p1Id, finalSummary: `Participant 1 won ${state.gamesWon.p1}-${state.gamesWon.p2}` };
    }
    if (state.gamesWon.p2 >= setsNeeded) {
      return { isComplete: true, winnerId: state.p2Id, finalSummary: `Participant 2 won ${state.gamesWon.p2}-${state.gamesWon.p1}` };
    }
    return { isComplete: false, finalSummary: `In progress (${state.gamesWon.p1}-${state.gamesWon.p2})` };
  },

  formatScoreDisplay: (state) => {
    const current = state.sets[state.currentSetIndex] || { p1: 0, p2: 0 };
    const srvTag = state.format === 'doubles' ? ` S${state.serverNumber}` : '';
    return `[${state.gamesWon.p1}-${state.gamesWon.p2}] Current: ${current.p1}-${current.p2}${srvTag}`;
  },
};
