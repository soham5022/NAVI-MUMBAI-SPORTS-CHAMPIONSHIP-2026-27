// ============================================================================
// SPORTXTREME EVENTS — CrossFit Scoring & Leaderboard Adapter
// Supports multi-competitor workouts (time/reps/weight), divisions & guarded qualification
// ============================================================================

import { CrossFitScoreState, ScoringAdapter } from '../engine/scoring-types';
import { evaluatePerformanceQualification } from '../../knockout/knockout-engine';

export const crossfitAdapter: ScoringAdapter<CrossFitScoreState> = {
  sportType: 'crossfit',
  scoringFamily: 'crossfit',

  getInitialState: (config = {}) => {
    const eventId = (config.eventId as string) || 'evt-crossfit-wod1';
    const wodName = (config.wodName as string) || 'Event 1 — Engine & Power';
    const wodType = (config.wodType as 'for_time' | 'amrap' | 'max_effort') || 'for_time';
    const timeCapMinutes = (config.timeCapMinutes as number) || 15;
    const qualifyTopN = (config.qualifyTopN as number) || 4;
    const qualificationConfigured = Boolean(config.qualificationConfigured);
    const initialAthletes = (config.athletes as Array<{ id: string; name: string; clubId: string }>) || [];

    return {
      version: 1,
      isComplete: false,
      eventId,
      wodName,
      wodType,
      timeCapMinutes,
      qualificationRule: {
        qualifyTopN,
        qualificationConfigured,
      },
      results: initialAthletes.map((a) => ({
        participantId: a.id,
        participantName: a.name,
        clubId: a.clubId,
        scoreType: wodType === 'for_time' ? 'time' : wodType === 'amrap' ? 'reps' : 'weight',
        status: 'pending',
        qualificationStatus: 'pending',
      })),
      lastActionSummary: 'CrossFit WOD initialized',
    };
  },

  validateAction: (state, action) => {
    if (action.type === 'CONFIGURE_QUALIFICATION' || action.type === 'CONFIRM_QUALIFICATIONS') {
      return { isValid: true };
    }
    if (state.isComplete) {
      return { isValid: false, errorCode: 'WOD_COMPLETED', errorMessage: 'CrossFit event is already finalized.' };
    }
    if (action.type === 'RECORD_SCORE') {
      const athleteId = action.participantId;
      const found = state.results.some((r) => r.participantId === athleteId);
      if (!found) {
        return { isValid: false, errorCode: 'ATHLETE_NOT_FOUND', errorMessage: 'Athlete not in event roster.' };
      }
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CONFIGURE_QUALIFICATION' && action.type !== 'CONFIRM_QUALIFICATIONS') {
      return currentState;
    }

    const state: CrossFitScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const rule = state.qualificationRule || { qualifyTopN: 4, qualificationConfigured: false };

    if (action.type === 'RECORD_SCORE') {
      const payload = action.payload as {
        timeSeconds?: number;
        timeDisplay?: string;
        repsCompleted?: number;
        weightKg?: number;
        status?: 'finished' | 'dnf' | 'dq';
      };

      const athlete = state.results.find((r) => r.participantId === action.participantId);
      if (athlete && payload) {
        if (payload.timeSeconds !== undefined) athlete.timeSeconds = payload.timeSeconds;
        if (payload.timeDisplay) athlete.timeDisplay = payload.timeDisplay;
        if (payload.repsCompleted !== undefined) athlete.repsCompleted = payload.repsCompleted;
        if (payload.weightKg !== undefined) athlete.weightKg = payload.weightKg;
        athlete.status = payload.status || 'finished';

        const finished = state.results.filter((r) => r.status === 'finished');
        if (state.wodType === 'for_time') {
          finished.sort((a, b) => (a.timeSeconds ?? 99999) - (b.timeSeconds ?? 99999));
        } else if (state.wodType === 'amrap') {
          finished.sort((a, b) => (b.repsCompleted ?? 0) - (a.repsCompleted ?? 0));
        } else {
          finished.sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0));
        }

        finished.forEach((r, idx) => {
          r.rank = idx + 1;
          r.pointsAwarded = Math.max(10, 100 - idx * 5);
        });

        state.results = evaluatePerformanceQualification(state.results, rule);
        state.lastActionSummary = `Logged score for ${athlete.participantName}: ${
          payload.timeDisplay || `${payload.repsCompleted ?? payload.weightKg} ${state.wodType === 'amrap' ? 'reps' : 'kg'}`
        }`;
      }
    } else if (action.type === 'CONFIGURE_QUALIFICATION' || action.type === 'CONFIRM_QUALIFICATIONS') {
      const payload = (action.payload as { qualifyTopN?: number; qualificationConfigured?: boolean }) || {};
      const nextRule = {
        qualifyTopN: payload.qualifyTopN ?? rule.qualifyTopN,
        qualificationConfigured: payload.qualificationConfigured ?? true,
      };
      state.qualificationRule = nextRule;
      state.results = evaluatePerformanceQualification(state.results, nextRule);
      state.lastActionSummary = nextRule.qualificationConfigured
        ? `CrossFit Qualification Confirmed: Top ${nextRule.qualifyTopN} advance`
        : 'Qualification criteria updated';
    } else if (action.type === 'FINALIZE_WOD') {
      state.isComplete = true;
      state.results = evaluatePerformanceQualification(state.results, rule);
      const winner = state.results.find((r) => r.rank === 1);
      state.winnerParticipantId = winner?.participantId;
      state.resultStatus = 'normal';
      state.lastActionSummary = `WOD Completed! 1st Place: ${winner?.participantName || 'TBD'}`;
    }

    return state;
  },

  checkCompletion: (state) => {
    if (state.isComplete) {
      const winner = state.results.find((r) => r.rank === 1);
      return {
        isComplete: true,
        winnerId: winner?.participantId,
        finalSummary: winner ? `1st Place: ${winner.participantName} (${winner.clubId})` : 'Completed',
      };
    }
    const finishedCount = state.results.filter((r) => r.status === 'finished').length;
    return {
      isComplete: false,
      finalSummary: `${finishedCount}/${state.results.length} athletes logged`,
    };
  },

  formatScoreDisplay: (state) => {
    const leader = state.results.find((r) => r.rank === 1);
    if (!leader) return `${state.results.length} Athletes`;
    return `Leader: ${leader.participantName} (${leader.timeDisplay || leader.repsCompleted || `${leader.weightKg}kg`})`;
  },
};
