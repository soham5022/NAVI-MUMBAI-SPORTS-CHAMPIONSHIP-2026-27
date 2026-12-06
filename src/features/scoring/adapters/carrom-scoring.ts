// ============================================================================
// SPORTXTREME EVENTS — Carrom Scoring Adapter
// Tracks Board Number, Per-Board Points, Queen Carry & Match Winner
// ============================================================================

import { CarromScoreState, ScoringAdapter } from '../engine/scoring-types';

export const carromAdapter: ScoringAdapter<CarromScoreState> = {
  sportType: 'carrom',
  scoringFamily: 'carrom',

  getInitialState: (config = {}) => {
    const p1Id = (config.p1Id as string) || 'p1';
    const p2Id = (config.p2Id as string) || 'p2';
    const targetPoints = (config.targetPoints as number) || 25;
    const maxBoards = (config.maxBoards as number) || 8;

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      boards: [],
      currentBoardNumber: 1,
      targetPoints,
      maxBoards,
      p1TotalPoints: 0,
      p2TotalPoints: 0,
      requiresTieBreakApproval: false,
      lastActionSummary: 'Carrom Match Initialized',
    };
  },

  validateAction: (state, action) => {
    if (action.type === 'CORRECT_BOARD' || action.type === 'RECORD_TIEBREAK_WINNER') {
      return { isValid: true };
    }
    if (state.isComplete) {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (
      currentState.isComplete &&
      action.type !== 'CORRECT_BOARD' &&
      action.type !== 'RECORD_TIEBREAK_WINNER'
    ) {
      return currentState;
    }

    const state: CarromScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    if (action.type === 'RECORD_BOARD') {
      const payload = (action.payload as {
        p1Points: number;
        p2Points: number;
        queenWonBy?: string;
      }) || { p1Points: 0, p2Points: 0 };

      state.boards.push({
        boardNumber: state.currentBoardNumber,
        p1Points: Math.max(0, payload.p1Points),
        p2Points: Math.max(0, payload.p2Points),
        queenWonBy: payload.queenWonBy,
      });

      state.p1TotalPoints = state.boards.reduce((s, b) => s + b.p1Points, 0);
      state.p2TotalPoints = state.boards.reduce((s, b) => s + b.p2Points, 0);

      state.lastActionSummary = `Board ${state.currentBoardNumber} ended (${payload.p1Points}-${payload.p2Points}). Total: ${state.p1TotalPoints}-${state.p2TotalPoints}`;

      if (state.p1TotalPoints >= state.targetPoints) {
        state.isComplete = true;
        state.winnerParticipantId = state.p1Id;
        state.resultStatus = 'normal';
        state.lastActionSummary = `Participant 1 won by reaching ${state.p1TotalPoints} points!`;
      } else if (state.p2TotalPoints >= state.targetPoints) {
        state.isComplete = true;
        state.winnerParticipantId = state.p2Id;
        state.resultStatus = 'normal';
        state.lastActionSummary = `Participant 2 won by reaching ${state.p2TotalPoints} points!`;
      } else if (state.currentBoardNumber >= state.maxBoards) {
        state.isComplete = true;
        if (state.p1TotalPoints > state.p2TotalPoints) {
          state.winnerParticipantId = state.p1Id;
          state.resultStatus = 'normal';
        } else if (state.p2TotalPoints > state.p1TotalPoints) {
          state.winnerParticipantId = state.p2Id;
          state.resultStatus = 'normal';
        } else {
          state.resultStatus = 'draw';
          state.requiresTieBreakApproval = true;
          state.lastActionSummary = `Level at ${state.p1TotalPoints}-${state.p2TotalPoints} after ${state.maxBoards} boards — Decider Board Required`;
        }
      } else {
        state.currentBoardNumber += 1;
      }
    } else if (action.type === 'CORRECT_BOARD') {
      const payload = (action.payload as { boardNumber: number; p1Points: number; p2Points: number }) || {
        boardNumber: state.boards.length,
        p1Points: 0,
        p2Points: 0,
      };
      const board = state.boards.find((b) => b.boardNumber === payload.boardNumber);
      if (board) {
        board.p1Points = Math.max(0, payload.p1Points);
        board.p2Points = Math.max(0, payload.p2Points);
      }
      state.p1TotalPoints = state.boards.reduce((s, b) => s + b.p1Points, 0);
      state.p2TotalPoints = state.boards.reduce((s, b) => s + b.p2Points, 0);
      state.lastActionSummary = `Board ${payload.boardNumber} corrected. Total: ${state.p1TotalPoints}-${state.p2TotalPoints}`;
    } else if (action.type === 'RECORD_TIEBREAK_WINNER') {
      const payload = (action.payload as { winnerId: string; method?: string }) || { winnerId: '' };
      if (payload.winnerId === state.p1Id || payload.winnerId === state.p2Id) {
        state.isComplete = true;
        state.winnerParticipantId = payload.winnerId;
        state.requiresTieBreakApproval = false;
        state.resultStatus = 'tiebreak';
        state.tieBreakMethod = payload.method || 'Decider Board';
        state.lastActionSummary = `Winner decided by ${state.tieBreakMethod}`;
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
    return `${state.p1TotalPoints} - ${state.p2TotalPoints} (Board ${state.currentBoardNumber}/${state.maxBoards})`;
  },
};
