// ============================================================================
// SPORTXTREME EVENTS — Chess Scoring Adapter (Rapid / Knockout Tie-Break Guard)
// Knockout draws (1/2-1/2) NEVER auto-advance; organizer-approved tiebreak required.
// ============================================================================

import { ChessScoreState, ScoringAdapter } from '../engine/scoring-types';

export const chessAdapter: ScoringAdapter<ChessScoreState> = {
  sportType: 'chess',
  scoringFamily: 'chess',

  getInitialState: (config = {}) => {
    const whiteId = (config.whiteParticipantId as string) || (config.p1Id as string) || 'white-player';
    const blackId = (config.blackParticipantId as string) || (config.p2Id as string) || 'black-player';
    const timeControl = (config.timeControl as string) || '15+10 Rapid';

    return {
      version: 1,
      isComplete: false,
      whiteParticipantId: whiteId,
      blackParticipantId: blackId,
      moveCount: 0,
      currentTurn: 'white',
      result: '*',
      whiteClockTime: timeControl.startsWith('10') ? '10:00' : '15:00',
      blackClockTime: timeControl.startsWith('10') ? '10:00' : '15:00',
      timeControl,
      isKnockout: config.isKnockout !== undefined ? Boolean(config.isKnockout) : true,
      requiresTieBreakApproval: false,
      tieBreakApprovedByOrganizer: false,
      lastActionSummary: 'Match Started — White to Move',
    };
  },

  validateAction: (state, action) => {
    if (action.type === 'RECORD_TIEBREAK_WINNER' || action.type === 'CORRECT_SCORE') {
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
      action.type !== 'RECORD_TIEBREAK_WINNER' &&
      action.type !== 'CORRECT_SCORE'
    ) {
      return currentState;
    }

    const state: ChessScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    if (action.type === 'RECORD_MOVE') {
      state.moveCount += 1;
      state.currentTurn = state.currentTurn === 'white' ? 'black' : 'white';
      state.lastActionSummary = `Move ${state.moveCount} played — ${state.currentTurn.toUpperCase()} to move`;
    } else if (action.type === 'RECORD_RESULT') {
      const payload = (action.payload as {
        result: '1-0' | '0-1' | '1/2-1/2';
        reason?: string;
        walkover?: boolean;
      }) || { result: '1/2-1/2' };

      state.isComplete = true;
      state.result = payload.result;

      if (payload.result === '1-0') {
        state.winnerParticipantId = state.whiteParticipantId;
        state.requiresTieBreakApproval = false;
        state.resultStatus = payload.walkover ? 'walkover' : 'normal';
        state.lastActionSummary = `${payload.walkover ? 'White Won by Walkover' : 'White Won'} (1-0)${payload.reason ? ` — ${payload.reason}` : ''}`;
      } else if (payload.result === '0-1') {
        state.winnerParticipantId = state.blackParticipantId;
        state.requiresTieBreakApproval = false;
        state.resultStatus = payload.walkover ? 'walkover' : 'normal';
        state.lastActionSummary = `${payload.walkover ? 'Black Won by Walkover' : 'Black Won'} (0-1)${payload.reason ? ` — ${payload.reason}` : ''}`;
      } else {
        // Knockout Draw: NEVER automatically choose a winner!
        state.winnerParticipantId = undefined;
        state.resultStatus = 'draw';
        state.requiresTieBreakApproval = state.isKnockout !== false;
        state.tieBreakApprovedByOrganizer = false;
        state.lastActionSummary = `Draw Agreed (1/2-1/2)${payload.reason ? ` — ${payload.reason}` : ''} • Organizer Tie-Break Approval Required for Advancement`;
      }
    } else if (action.type === 'RECORD_TIEBREAK_WINNER') {
      const payload = (action.payload as {
        winnerId: string;
        tieBreakMethod?: string;
        approvedByOrganizer?: boolean;
      }) || { winnerId: '' };

      if (!payload.approvedByOrganizer) {
        state.lastActionSummary = 'Tie-break rejection: organizer approval flag is required.';
        return state;
      }

      if (payload.winnerId === state.whiteParticipantId || payload.winnerId === state.blackParticipantId) {
        state.isComplete = true;
        state.winnerParticipantId = payload.winnerId;
        state.resultStatus = 'tiebreak';
        state.requiresTieBreakApproval = false;
        state.tieBreakApprovedByOrganizer = true;
        state.tieBreakMethod = payload.tieBreakMethod || 'Blitz / Armageddon Playoff';
        state.lastActionSummary = `Draw (1/2-1/2) resolved via ${state.tieBreakMethod} — Organizer Approved`;
      }
    } else if (action.type === 'CORRECT_SCORE') {
      const payload = (action.payload as { result?: '1-0' | '0-1' | '1/2-1/2' | '*'; reason?: string }) || {};
      if (payload.result === '*') {
        state.isComplete = false;
        state.result = '*';
        state.winnerParticipantId = undefined;
        state.resultStatus = undefined;
        state.requiresTieBreakApproval = false;
      }
      state.lastActionSummary = `Chess state corrected: ${payload.reason || state.result}`;
    }

    return state;
  },

  checkCompletion: (state) => {
    if (state.isComplete) {
      if (state.resultStatus === 'draw' && state.isKnockout !== false && !state.winnerParticipantId) {
        return {
          isComplete: true,
          winnerId: undefined,
          finalSummary: `Drawn (1/2-1/2) — Tie-Break Decision Pending Organizer Approval`,
        };
      }
      return {
        isComplete: true,
        winnerId: state.winnerParticipantId,
        finalSummary: state.lastActionSummary || 'Match Completed',
      };
    }
    return { isComplete: false, finalSummary: 'Match in progress' };
  },

  formatScoreDisplay: (state) => {
    if (state.isComplete) {
      return state.tieBreakApprovedByOrganizer
        ? `Result: ${state.result} (${state.tieBreakMethod || 'Tie-Break'})`
        : `Result: ${state.result}`;
    }
    return `Move ${state.moveCount} (${state.currentTurn === 'white' ? 'White to move' : 'Black to move'})`;
  },
};
