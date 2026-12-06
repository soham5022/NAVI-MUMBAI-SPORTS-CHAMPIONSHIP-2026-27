// ============================================================================
// SPORTXTREME EVENTS — Distance Event Adapter (Athletics Field: Long Jump, etc.)
// ============================================================================

import { DistanceEventScoreState, ScoringAdapter } from '../engine/scoring-types';

export const distanceEventAdapter: ScoringAdapter<DistanceEventScoreState> = {
  sportType: 'athletics-field',
  scoringFamily: 'distance_event',

  getInitialState: (config = {}) => {
    const eventId = (config.eventId as string) || 'field-1';
    const initialParticipants = (config.participants as Array<{
      participantId: string;
      participantName: string;
      clubId: string;
    }>) || [
      { participantId: 'p1', participantName: 'Aditya Shinde', clubId: 'asa' },
      { participantId: 'p2', participantName: 'Sanjay More', clubId: 'nmsa' },
      { participantId: 'p3', participantName: 'Nikhil Kadam', clubId: 'nerul-gymkhana' },
    ];

    return {
      version: 1,
      isComplete: false,
      eventId,
      results: initialParticipants.map((p) => ({
        participantId: p.participantId,
        participantName: p.participantName,
        clubId: p.clubId,
        attempts: [],
        bestMarkMeters: 0,
      })),
      lastActionSummary: 'Field Event Initialized',
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete) {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Event finalized.' };
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete) return currentState;

    const state: DistanceEventScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    if (action.type === 'RECORD_ATTEMPT') {
      const payload = (action.payload as {
        participantId: string;
        attemptNumber: number;
        distanceMeters: number;
        isFoul: boolean;
      }) || {};

      const target = state.results.find((r) => r.participantId === payload.participantId);
      if (target) {
        target.attempts.push({
          attemptNumber: payload.attemptNumber || target.attempts.length + 1,
          distanceMeters: payload.distanceMeters,
          isFoul: payload.isFoul,
        });

        if (!payload.isFoul && payload.distanceMeters > target.bestMarkMeters) {
          target.bestMarkMeters = payload.distanceMeters;
        }

        // Recompute ranks descending
        state.results.sort((a, b) => b.bestMarkMeters - a.bestMarkMeters);
        state.results.forEach((r, idx) => {
          r.rank = idx + 1;
        });

        state.lastActionSummary = payload.isFoul
          ? `Attempt Foul for ${target.participantName}`
          : `Attempt ${payload.distanceMeters.toFixed(2)}m recorded for ${target.participantName}`;
      }
    } else if (action.type === 'FINALIZE_EVENT') {
      state.isComplete = true;
      const winner = state.results[0];
      if (winner && winner.bestMarkMeters > 0) {
        state.winnerParticipantId = winner.participantId;
        state.resultStatus = 'normal';
        state.lastActionSummary = `Gold / 1st Place: ${winner.participantName} (${winner.bestMarkMeters.toFixed(2)}m)`;
      }
    }

    return state;
  },

  checkCompletion: (state) => {
    const winner = state.results[0];
    if (state.isComplete && winner) {
      return { isComplete: true, winnerId: winner.participantId, finalSummary: `1st: ${winner.participantName} (${winner.bestMarkMeters.toFixed(2)}m)` };
    }
    return { isComplete: false, finalSummary: 'Event in progress' };
  },

  formatScoreDisplay: (state) => {
    const leader = state.results[0];
    if (leader && leader.bestMarkMeters > 0) {
      return `Leader: ${leader.participantName} (${leader.bestMarkMeters.toFixed(2)}m)`;
    }
    return 'Field Event in Progress';
  },
};
