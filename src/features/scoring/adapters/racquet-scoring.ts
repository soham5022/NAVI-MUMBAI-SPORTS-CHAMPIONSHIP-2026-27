// ============================================================================
// SPORTXTREME EVENTS — Racquet Scoring Adapter (Badminton, Table Tennis & Squash)
// Supports configurable targetPoints, maxPoints, winByTwo, bestOfSets, undo & corrections
// ============================================================================

import { RacquetScoreState, ScoringAdapter } from '../engine/scoring-types';

export const createRacquetAdapter = (sportType: 'badminton' | 'table-tennis' | 'squash'): ScoringAdapter<RacquetScoreState> => {
  const isBadminton = sportType === 'badminton';
  const defaultTarget = isBadminton ? 21 : 11;
  const defaultMax = isBadminton ? 30 : 0; // 0 = no cap unless configured
  const defaultBestOf = isBadminton ? 3 : 5;

  const evaluateSetWin = (
    p1Pts: number,
    p2Pts: number,
    target: number,
    maxPts: number,
    winByTwo: boolean,
    p1Id: string,
    p2Id: string
  ): { setWon: boolean; winnerId?: string } => {
    if (maxPts > 0 && (p1Pts >= maxPts || p2Pts >= maxPts)) {
      return { setWon: true, winnerId: p1Pts >= p2Pts ? p1Id : p2Id };
    }
    const minMargin = winByTwo ? 2 : 1;
    if ((p1Pts >= target || p2Pts >= target) && Math.abs(p1Pts - p2Pts) >= minMargin) {
      return { setWon: true, winnerId: p1Pts > p2Pts ? p1Id : p2Id };
    }
    return { setWon: false };
  };

  return {
    sportType,
    scoringFamily: 'racquet',

    getInitialState: (config = {}) => {
      const bestOf = (config.bestOfSets as number) || defaultBestOf;
      const target = (config.targetPoints as number) || defaultTarget;
      const max = config.maxPoints !== undefined ? (config.maxPoints as number) : defaultMax;
      const winByTwo = config.winByTwo !== undefined ? Boolean(config.winByTwo) : true;
      const p1Id = (config.p1Id as string) || 'p1';
      const p2Id = (config.p2Id as string) || 'p2';

      const initialSets = Array.from({ length: bestOf }, () => ({ p1: 0, p2: 0 }));

      return {
        version: 1,
        isComplete: false,
        p1Id,
        p2Id,
        targetPoints: target,
        maxPoints: max,
        winByTwo,
        bestOfSets: bestOf,
        currentSetIndex: 0,
        sets: initialSets,
        gamesWon: { p1: 0, p2: 0 },
        isDeuce: false,
        servingParticipantId: p1Id,
        lastActionSummary: 'Match Initialized',
      };
    },

    validateAction: (state, action) => {
      if (state.isComplete && action.type !== 'CORRECT_SCORE') {
        return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
      }

      if (action.type === 'ADD_POINT' || action.type === 'SUBTRACT_POINT') {
        const participantId = action.participantId;
        if (!participantId || (participantId !== state.p1Id && participantId !== state.p2Id)) {
          return { isValid: false, errorCode: 'INVALID_PARTICIPANT', errorMessage: 'Invalid participant.' };
        }
      }

      return { isValid: true };
    },

    applyAction: (currentState, action) => {
      if (currentState.isComplete && action.type !== 'CORRECT_SCORE') return currentState;

      const state: RacquetScoreState = JSON.parse(JSON.stringify(currentState));
      state.version += 1;

      const currentSet = state.sets[state.currentSetIndex] || { p1: 0, p2: 0 };
      const isP1 = action.participantId === state.p1Id;

      if (action.type === 'ADD_POINT') {
        if (isP1) currentSet.p1 += 1;
        else currentSet.p2 += 1;

        state.servingParticipantId = action.participantId;

        const threshold = state.targetPoints - 1;
        state.isDeuce =
          state.winByTwo && currentSet.p1 >= threshold && currentSet.p2 >= threshold && currentSet.p1 === currentSet.p2;

        state.lastActionSummary = `Point to ${isP1 ? 'Participant 1' : 'Participant 2'} (${currentSet.p1}-${currentSet.p2})`;

        const { setWon, winnerId: setWinnerId } = evaluateSetWin(
          currentSet.p1,
          currentSet.p2,
          state.targetPoints,
          state.maxPoints,
          state.winByTwo,
          state.p1Id,
          state.p2Id
        );

        if (setWon && setWinnerId) {
          currentSet.winnerId = setWinnerId;
          if (setWinnerId === state.p1Id) state.gamesWon.p1 += 1;
          else state.gamesWon.p2 += 1;

          const requiredSets = Math.ceil(state.bestOfSets / 2);
          if (state.gamesWon.p1 >= requiredSets) {
            state.isComplete = true;
            state.winnerParticipantId = state.p1Id;
            state.resultStatus = 'normal';
            state.lastActionSummary = `Match Won (${state.gamesWon.p1}-${state.gamesWon.p2})`;
          } else if (state.gamesWon.p2 >= requiredSets) {
            state.isComplete = true;
            state.winnerParticipantId = state.p2Id;
            state.resultStatus = 'normal';
            state.lastActionSummary = `Match Won (${state.gamesWon.p1}-${state.gamesWon.p2})`;
          } else {
            state.currentSetIndex += 1;
            state.isDeuce = false;
            state.lastActionSummary = `Game ${state.currentSetIndex} Won. Starting Game ${state.currentSetIndex + 1}`;
          }
        }
      } else if (action.type === 'SUBTRACT_POINT') {
        if (isP1 && currentSet.p1 > 0) currentSet.p1 -= 1;
        if (!isP1 && currentSet.p2 > 0) currentSet.p2 -= 1;
        const threshold = state.targetPoints - 1;
        state.isDeuce =
          state.winByTwo && currentSet.p1 >= threshold && currentSet.p2 >= threshold && currentSet.p1 === currentSet.p2;
        state.lastActionSummary = `Point decremented (${currentSet.p1}-${currentSet.p2})`;
      } else if (action.type === 'CORRECT_SCORE') {
        const payload = (action.payload as { p1?: number; p2?: number; setIndex?: number; targetPoints?: number; bestOfSets?: number }) || {};
        if (typeof payload.targetPoints === 'number' && payload.targetPoints > 0) {
          state.targetPoints = payload.targetPoints;
        }
        if (typeof payload.bestOfSets === 'number' && payload.bestOfSets > 0) {
          state.bestOfSets = payload.bestOfSets;
        }
        const idx = typeof payload.setIndex === 'number' ? payload.setIndex : state.currentSetIndex;
        if (state.sets[idx]) {
          if (typeof payload.p1 === 'number') state.sets[idx].p1 = Math.max(0, payload.p1);
          if (typeof payload.p2 === 'number') state.sets[idx].p2 = Math.max(0, payload.p2);
          state.sets[idx].winnerId = undefined;
          const res = evaluateSetWin(
            state.sets[idx].p1,
            state.sets[idx].p2,
            state.targetPoints,
            state.maxPoints,
            state.winByTwo,
            state.p1Id,
            state.p2Id
          );
          if (res.setWon) state.sets[idx].winnerId = res.winnerId;
        }

        // Recalculate gamesWon & completion
        let g1 = 0;
        let g2 = 0;
        state.sets.forEach((s) => {
          if (s.winnerId === state.p1Id) g1++;
          else if (s.winnerId === state.p2Id) g2++;
        });
        state.gamesWon = { p1: g1, p2: g2 };
        const req = Math.ceil(state.bestOfSets / 2);
        if (g1 >= req) {
          state.isComplete = true;
          state.winnerParticipantId = state.p1Id;
        } else if (g2 >= req) {
          state.isComplete = true;
          state.winnerParticipantId = state.p2Id;
        } else {
          state.isComplete = false;
          state.winnerParticipantId = undefined;
        }
        state.lastActionSummary = `Score corrected: Set ${idx + 1} (${state.sets[idx]?.p1 ?? 0}-${state.sets[idx]?.p2 ?? 0})`;
      }

      if (action.type !== 'CORRECT_SCORE') {
        state.sets[Math.min(state.currentSetIndex, state.sets.length - 1)] = currentSet;
      }
      return state;
    },

    checkCompletion: (state) => {
      const requiredSets = Math.ceil(state.bestOfSets / 2);
      if (state.gamesWon.p1 >= requiredSets) {
        return { isComplete: true, winnerId: state.p1Id, finalSummary: `Won by Participant 1 (${state.gamesWon.p1}-${state.gamesWon.p2})` };
      }
      if (state.gamesWon.p2 >= requiredSets) {
        return { isComplete: true, winnerId: state.p2Id, finalSummary: `Won by Participant 2 (${state.gamesWon.p1}-${state.gamesWon.p2})` };
      }
      return { isComplete: false, finalSummary: 'Match in progress' };
    },

    formatScoreDisplay: (state) => {
      const currentSet = state.sets[state.currentSetIndex] || { p1: 0, p2: 0 };
      const gamesText = `Games: ${state.gamesWon.p1}-${state.gamesWon.p2}`;
      const currentText = `G${state.currentSetIndex + 1}: ${currentSet.p1}-${currentSet.p2}`;
      return `${gamesText} (${currentText})`;
    },
  };
};

export const badmintonAdapter = createRacquetAdapter('badminton');
export const tableTennisAdapter = createRacquetAdapter('table-tennis');
export const squashAdapter = createRacquetAdapter('squash');
