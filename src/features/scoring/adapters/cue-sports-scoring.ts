// ============================================================================
// SPORTXTREME EVENTS — Billiards & Snooker Scoring Adapter
// Supports Points, Frames, Break Tracking, Fouls & Time/Points Formats
// ============================================================================

import { CueSportsScoreState, ScoringAdapter } from '../engine/scoring-types';

export const cueSportsAdapter: ScoringAdapter<CueSportsScoreState> = {
  sportType: 'billiards-snooker',
  scoringFamily: 'cue_sports',

  getInitialState: (config = {}) => {
    const bestOf = (config.bestOfFrames as number) || 3;
    const scoringFormat = (config.cueScoringFormat as 'frames' | 'time_points') || 'frames';
    const frameDurationMinutes = (config.frameDurationMinutes as number) || 30;
    const p1Id = (config.p1Id as string) || 'p1';
    const p2Id = (config.p2Id as string) || 'p2';

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      bestOfFrames: bestOf,
      scoringFormat,
      frameDurationMinutes,
      currentFrameIndex: 0,
      currentFrameScore: { p1: 0, p2: 0 },
      currentBreak: 0,
      activeParticipantId: p1Id,
      framesWon: { p1: 0, p2: 0 },
      frameHistory: [],
      highestBreak: { participantId: p1Id, points: 0 },
      lastActionSummary: 'Frame 1 started',
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete && action.type !== 'CORRECT_SCORE') {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    if (action.type === 'POT_BALL' || action.type === 'FOUL') {
      const id = action.participantId;
      if (!id || (id !== state.p1Id && id !== state.p2Id)) {
        return { isValid: false, errorCode: 'INVALID_PARTICIPANT', errorMessage: 'Invalid participant.' };
      }
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CORRECT_SCORE') return currentState;

    const state: CueSportsScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const isP1 = action.participantId === state.p1Id;

    if (action.type === 'POT_BALL') {
      const points = (action.payload as { points?: number })?.points || 1;
      if (isP1) state.currentFrameScore.p1 += points;
      else state.currentFrameScore.p2 += points;

      state.currentBreak += points;
      if (!state.highestBreak || state.currentBreak > state.highestBreak.points) {
        state.highestBreak = { participantId: action.participantId!, points: state.currentBreak };
      }

      state.lastActionSummary = `+${points} pts (${isP1 ? 'P1' : 'P2'}), current break: ${state.currentBreak}`;
    } else if (action.type === 'END_BREAK') {
      state.currentBreak = 0;
      state.activeParticipantId = state.activeParticipantId === state.p1Id ? state.p2Id : state.p1Id;
      state.lastActionSummary = `Break ended. Turn passed to ${state.activeParticipantId === state.p1Id ? 'Player 1' : 'Player 2'}`;
    } else if (action.type === 'FOUL') {
      const penalty = (action.payload as { penalty?: number })?.penalty || 4;
      if (isP1) state.currentFrameScore.p2 += penalty;
      else state.currentFrameScore.p1 += penalty;
      state.currentBreak = 0;
      state.activeParticipantId = isP1 ? state.p2Id : state.p1Id;
      state.lastActionSummary = `Foul! +${penalty} penalty awarded to opponent.`;
    } else if (action.type === 'END_FRAME') {
      const winnerId = state.currentFrameScore.p1 >= state.currentFrameScore.p2 ? state.p1Id : state.p2Id;
      state.frameHistory.push({
        p1: state.currentFrameScore.p1,
        p2: state.currentFrameScore.p2,
        winnerId,
      });

      if (winnerId === state.p1Id) state.framesWon.p1 += 1;
      else state.framesWon.p2 += 1;

      const framesNeeded = Math.ceil(state.bestOfFrames / 2);
      if (state.framesWon.p1 >= framesNeeded || state.framesWon.p2 >= framesNeeded) {
        state.isComplete = true;
        state.winnerParticipantId = winnerId;
        state.resultStatus = 'normal';
        state.lastActionSummary = `Match complete! Winner: ${winnerId === state.p1Id ? 'Player 1' : 'Player 2'}`;
      } else {
        state.currentFrameIndex += 1;
        state.currentFrameScore = { p1: 0, p2: 0 };
        state.currentBreak = 0;
        state.lastActionSummary = `Frame ${state.currentFrameIndex} won. Moving to Frame ${state.currentFrameIndex + 1}`;
      }
    } else if (action.type === 'CORRECT_SCORE') {
      const payload = (action.payload as { p1?: number; p2?: number }) || {};
      if (typeof payload.p1 === 'number') state.currentFrameScore.p1 = Math.max(0, payload.p1);
      if (typeof payload.p2 === 'number') state.currentFrameScore.p2 = Math.max(0, payload.p2);
      state.lastActionSummary = `Frame score corrected: ${state.currentFrameScore.p1}-${state.currentFrameScore.p2}`;
    }

    return state;
  },

  checkCompletion: (state) => {
    const framesNeeded = Math.ceil(state.bestOfFrames / 2);
    if (state.framesWon.p1 >= framesNeeded) {
      return { isComplete: true, winnerId: state.p1Id, finalSummary: `Player 1 won ${state.framesWon.p1}-${state.framesWon.p2} frames` };
    }
    if (state.framesWon.p2 >= framesNeeded) {
      return { isComplete: true, winnerId: state.p2Id, finalSummary: `Player 2 won ${state.framesWon.p2}-${state.framesWon.p1} frames` };
    }
    return { isComplete: false, finalSummary: `In progress (${state.framesWon.p1}-${state.framesWon.p2})` };
  },

  formatScoreDisplay: (state) => {
    return `Frames: [${state.framesWon.p1}-${state.framesWon.p2}] | Frame ${state.currentFrameIndex + 1}: ${state.currentFrameScore.p1} - ${state.currentFrameScore.p2}`;
  },
};
