// ============================================================================
// SPORTXTREME EVENTS — Timed Event Adapter (Athletics Track & Swimming)
// Supports multi-competitor lanes, individual swimmers & relay teams, heats,
// finish times, rankings & guarded organizer qualification confirmation.
// ============================================================================

import { TimedEventScoreState, ScoringAdapter } from '../engine/scoring-types';
import { evaluatePerformanceQualification } from '../../knockout/knockout-engine';

export const createTimedEventAdapter = (sportType: 'athletics-track' | 'swimming'): ScoringAdapter<TimedEventScoreState> => {
  return {
    sportType,
    scoringFamily: 'timed_event',

    getInitialState: (config = {}) => {
      const eventId = (config.eventId as string) || 'event-1';
      const heatNumber = (config.heatNumber as number) || 1;
      const qualifyTopN = (config.qualifyTopN as number) || 4;
      const qualificationConfigured = Boolean(config.qualificationConfigured);
      const initialParticipants = (config.participants as Array<{
        participantId: string;
        participantName: string;
        clubId: string;
        lane: number;
      }>) || [
        { participantId: 'p1', participantName: 'Aarav Mehta', clubId: 'asa', lane: 1 },
        { participantId: 'p2', participantName: 'Rohan Deshmukh', clubId: 'nmsa', lane: 2 },
        { participantId: 'p3', participantName: 'Vikram Joshi', clubId: 'nerul-gymkhana', lane: 3 },
        { participantId: 'p4', participantName: 'Kunal Patil', clubId: 'nmmg', lane: 4 },
      ];

      return {
        version: 1,
        isComplete: false,
        eventId,
        heatNumber,
        qualificationRule: {
          qualifyTopN,
          qualifyingTimeMillis: config.qualifyingTimeMillis as number | undefined,
          qualificationConfigured,
        },
        results: initialParticipants.map((p) => ({
          participantId: p.participantId,
          participantName: p.participantName,
          clubId: p.clubId,
          lane: p.lane,
          status: 'pending',
          qualificationStatus: 'pending',
        })),
        lastActionSummary: `${sportType === 'swimming' ? 'Swimming Heat' : 'Athletics Sprint'} Initialized`,
      };
    },

    validateAction: (state, action) => {
      if (state.isComplete && action.type !== 'CONFIRM_QUALIFICATIONS' && action.type !== 'CONFIGURE_QUALIFICATION') {
        return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Event is already finalized.' };
      }
      return { isValid: true };
    },

    applyAction: (currentState, action) => {
      if (currentState.isComplete && action.type !== 'CONFIRM_QUALIFICATIONS' && action.type !== 'CONFIGURE_QUALIFICATION') {
        return currentState;
      }

      const state: TimedEventScoreState = JSON.parse(JSON.stringify(currentState));
      state.version += 1;

      const rule = state.qualificationRule || { qualifyTopN: 4, qualificationConfigured: false };

      if (action.type === 'RECORD_FINISH_TIME') {
        const payload = (action.payload as {
          participantId: string;
          finishTimeMillis: number;
          finishTimeDisplay: string;
        }) || {};

        const target = state.results.find((r) => r.participantId === payload.participantId);
        if (target) {
          target.finishTimeMillis = payload.finishTimeMillis;
          target.finishTimeDisplay = payload.finishTimeDisplay;
          target.status = 'finished';
        }

        const finished = state.results.filter((r) => r.status === 'finished' && r.finishTimeMillis !== undefined);
        finished.sort((a, b) => a.finishTimeMillis! - b.finishTimeMillis!);

        finished.forEach((r, idx) => {
          r.rank = idx + 1;
        });

        state.results = evaluatePerformanceQualification(state.results, rule);
        state.lastActionSummary = `Time recorded for ${target?.participantName}: ${payload.finishTimeDisplay}`;
      } else if (action.type === 'SET_PARTICIPANT_STATUS') {
        const payload = (action.payload as {
          participantId: string;
          status: 'dns' | 'dnf' | 'dq';
        }) || {};

        const target = state.results.find((r) => r.participantId === payload.participantId);
        if (target) {
          target.status = payload.status;
          target.rank = undefined;
        }
        state.results = evaluatePerformanceQualification(state.results, rule);
        state.lastActionSummary = `${target?.participantName} marked as ${payload.status?.toUpperCase()}`;
      } else if (action.type === 'CONFIGURE_QUALIFICATION' || action.type === 'CONFIRM_QUALIFICATIONS') {
        const payload = (action.payload as {
          qualifyTopN?: number;
          qualifyingTimeMillis?: number;
          qualificationConfigured?: boolean;
        }) || {};

        const nextRule = {
          qualifyTopN: payload.qualifyTopN ?? rule.qualifyTopN,
          qualifyingTimeMillis: payload.qualifyingTimeMillis ?? rule.qualifyingTimeMillis,
          qualificationConfigured: payload.qualificationConfigured ?? true,
        };
        state.qualificationRule = nextRule;
        state.results = evaluatePerformanceQualification(state.results, nextRule);
        state.lastActionSummary = nextRule.qualificationConfigured
          ? `Qualification Confirmed: Top ${nextRule.qualifyTopN} advance`
          : 'Qualification rule updated (pending confirmation)';
      } else if (action.type === 'FINALIZE_EVENT') {
        state.isComplete = true;
        state.results = evaluatePerformanceQualification(state.results, rule);
        const winner = state.results.find((r) => r.rank === 1);
        if (winner) {
          state.winnerParticipantId = winner.participantId;
          state.resultStatus = 'normal';
          state.lastActionSummary = `1st Place: ${winner.participantName} (${winner.finishTimeDisplay})`;
        }
      }

      return state;
    },

    checkCompletion: (state) => {
      const winner = state.results.find((r) => r.rank === 1);
      if (state.isComplete && winner) {
        return { isComplete: true, winnerId: winner.participantId, finalSummary: `1st: ${winner.participantName} (${winner.finishTimeDisplay})` };
      }
      return { isComplete: false, finalSummary: 'Event in progress' };
    },

    formatScoreDisplay: (state) => {
      const leader = state.results.find((r) => r.rank === 1);
      if (leader && leader.finishTimeDisplay) {
        return `Leader: ${leader.participantName} (${leader.finishTimeDisplay})`;
      }
      return `Heat ${state.heatNumber} — ${state.results.length} Lanes`;
    },
  };
};

export const athleticsTrackAdapter = createTimedEventAdapter('athletics-track');
export const swimmingAdapter = createTimedEventAdapter('swimming');
