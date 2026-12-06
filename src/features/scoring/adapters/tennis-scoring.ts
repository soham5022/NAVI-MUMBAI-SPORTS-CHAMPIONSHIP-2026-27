// ============================================================================
// SPORTXTREME EVENTS — Lawn Tennis Scoring Adapter
// Supports Love/15/30/40/Deuce/AD, Configurable Sets, Tie-break & Match Tiebreak
// ============================================================================

import { TennisPoint, TennisScoreState, ScoringAdapter } from '../engine/scoring-types';

const POINT_SEQUENCE: TennisPoint[] = ['0', '15', '30', '40'];

export const tennisAdapter: ScoringAdapter<TennisScoreState> = {
  sportType: 'lawn-tennis',
  scoringFamily: 'tennis',

  getInitialState: (config = {}) => {
    const p1Id = (config.p1Id as string) || 'p1';
    const p2Id = (config.p2Id as string) || 'p2';

    return {
      version: 1,
      isComplete: false,
      p1Id,
      p2Id,
      currentPoints: { p1: '0', p2: '0' },
      currentGames: { p1: 0, p2: 0 },
      sets: [{ p1: 0, p2: 0 }],
      currentSetIndex: 0,
      isTiebreak: false,
      tiebreakPoints: { p1: 0, p2: 0 },
      servingParticipantId: p1Id,
      bestOfSets: (config.bestOfSets as number) || 3,
      gamesPerSet: (config.gamesPerSet as number) || 6,
      tiebreakAt: (config.tiebreakAt as number) || 6,
      tiebreakTarget: (config.tiebreakTarget as number) || 7,
      useMatchTiebreakDecider: Boolean(config.useMatchTiebreakDecider),
      noAdScoring: Boolean(config.noAdScoring),
      lastActionSummary: 'Match Initialized',
    };
  },

  validateAction: (state, action) => {
    if (state.isComplete && action.type !== 'CORRECT_SCORE') {
      return { isValid: false, errorCode: 'MATCH_COMPLETED', errorMessage: 'Match is already completed.' };
    }
    if (action.type === 'ADD_POINT' || action.type === 'SUBTRACT_POINT') {
      const pid = action.participantId;
      if (!pid || (pid !== state.p1Id && pid !== state.p2Id)) {
        return { isValid: false, errorCode: 'INVALID_PARTICIPANT', errorMessage: 'Invalid participant.' };
      }
    }
    return { isValid: true };
  },

  applyAction: (currentState, action) => {
    if (currentState.isComplete && action.type !== 'CORRECT_SCORE') return currentState;

    const state: TennisScoreState = JSON.parse(JSON.stringify(currentState));
    state.version += 1;

    const bestOfSets = state.bestOfSets || 3;
    const setsToWin = Math.ceil(bestOfSets / 2);
    const gamesPerSet = state.gamesPerSet || 6;
    const tiebreakAt = state.tiebreakAt || gamesPerSet;
    const tbTarget = state.tiebreakTarget || 7;
    const isP1 = action.participantId === state.p1Id;

    if (action.type === 'SUBTRACT_POINT') {
      if (state.isTiebreak) {
        if (isP1 && state.tiebreakPoints.p1 > 0) state.tiebreakPoints.p1 -= 1;
        if (!isP1 && state.tiebreakPoints.p2 > 0) state.tiebreakPoints.p2 -= 1;
      } else {
        const key = isP1 ? 'p1' : 'p2';
        const pt = state.currentPoints[key];
        if (pt === 'AD') state.currentPoints[key] = '40';
        else {
          const idx = POINT_SEQUENCE.indexOf(pt);
          if (idx > 0) state.currentPoints[key] = POINT_SEQUENCE[idx - 1];
        }
      }
      state.lastActionSummary = `Point reversed (${state.currentPoints.p1} - ${state.currentPoints.p2})`;
      return state;
    }

    if (action.type === 'CORRECT_SCORE') {
      const payload = (action.payload as {
        sets?: Array<{ p1: number; p2: number }>;
        currentGames?: { p1: number; p2: number };
        currentPoints?: { p1: TennisPoint; p2: TennisPoint };
      }) || {};
      if (Array.isArray(payload.sets) && payload.sets.length > 0) {
        state.sets = payload.sets;
        state.currentSetIndex = payload.sets.length - 1;
      }
      if (payload.currentGames) state.currentGames = payload.currentGames;
      if (payload.currentPoints) state.currentPoints = payload.currentPoints;
      state.lastActionSummary = 'Tennis score updated by official correction';
      return state;
    }

    if (action.type === 'ADD_POINT') {
      if (state.isTiebreak) {
        const isDecidingMatchTiebreak =
          Boolean(state.useMatchTiebreakDecider) &&
          bestOfSets === 3 &&
          state.currentSetIndex === 2;
        const activeTbTarget = isDecidingMatchTiebreak ? 10 : tbTarget;

        if (isP1) state.tiebreakPoints.p1 += 1;
        else state.tiebreakPoints.p2 += 1;

        const tb1 = state.tiebreakPoints.p1;
        const tb2 = state.tiebreakPoints.p2;

        state.lastActionSummary = `${isDecidingMatchTiebreak ? 'Match Tie-break' : 'Tie-break'}: ${tb1}-${tb2}`;

        if ((tb1 >= activeTbTarget || tb2 >= activeTbTarget) && Math.abs(tb1 - tb2) >= 2) {
          const wonByP1 = tb1 > tb2;
          if (isDecidingMatchTiebreak) {
            state.sets[state.currentSetIndex] = { p1: tb1, p2: tb2 };
          } else {
            if (wonByP1) state.currentGames.p1 += 1;
            else state.currentGames.p2 += 1;
            state.sets[state.currentSetIndex] = { ...state.currentGames };
          }

          state.isTiebreak = false;
          state.tiebreakPoints = { p1: 0, p2: 0 };
          state.currentPoints = { p1: '0', p2: '0' };
          state.currentGames = { p1: 0, p2: 0 };

          let p1SetsWon = 0;
          let p2SetsWon = 0;
          state.sets.forEach((s) => {
            if (s.p1 > s.p2) p1SetsWon += 1;
            else if (s.p2 > s.p1) p2SetsWon += 1;
          });

          if (p1SetsWon >= setsToWin) {
            state.isComplete = true;
            state.winnerParticipantId = state.p1Id;
            state.resultStatus = 'tiebreak';
            state.lastActionSummary = 'Match Won by Player 1 in Tie-break';
          } else if (p2SetsWon >= setsToWin) {
            state.isComplete = true;
            state.winnerParticipantId = state.p2Id;
            state.resultStatus = 'tiebreak';
            state.lastActionSummary = 'Match Won by Player 2 in Tie-break';
          } else {
            state.currentSetIndex += 1;
            state.sets.push({ p1: 0, p2: 0 });
            if (state.useMatchTiebreakDecider && bestOfSets === 3 && state.currentSetIndex === 2) {
              state.isTiebreak = true;
              state.lastActionSummary = '10-Point Match Tie-break Decider Activated';
            }
          }
        }
      } else {
        const pScorer = isP1 ? 'p1' : 'p2';
        const pOpponent = isP1 ? 'p2' : 'p1';
        const currentScorerPt = state.currentPoints[pScorer];
        const currentOpponentPt = state.currentPoints[pOpponent];

        let gameWon = false;

        if (currentScorerPt === '40') {
          if (currentOpponentPt === '40') {
            if (state.noAdScoring) {
              gameWon = true;
            } else {
              state.currentPoints[pScorer] = 'AD';
              state.lastActionSummary = `Advantage ${isP1 ? 'Player 1' : 'Player 2'}`;
            }
          } else if (currentOpponentPt === 'AD') {
            state.currentPoints[pOpponent] = '40';
            state.lastActionSummary = 'Deuce (40-40)';
          } else {
            gameWon = true;
          }
        } else if (currentScorerPt === 'AD') {
          gameWon = true;
        } else {
          const currIdx = POINT_SEQUENCE.indexOf(currentScorerPt);
          state.currentPoints[pScorer] = POINT_SEQUENCE[currIdx + 1];
          state.lastActionSummary = `Points: ${state.currentPoints.p1} - ${state.currentPoints.p2}`;
        }

        if (gameWon) {
          if (isP1) state.currentGames.p1 += 1;
          else state.currentGames.p2 += 1;

          state.currentPoints = { p1: '0', p2: '0' };
          state.servingParticipantId = state.servingParticipantId === state.p1Id ? state.p2Id : state.p1Id;
          const g1 = state.currentGames.p1;
          const g2 = state.currentGames.p2;

          state.lastActionSummary = `Game won by ${isP1 ? 'Player 1' : 'Player 2'} (${g1}-${g2})`;

          if (g1 === tiebreakAt && g2 === tiebreakAt) {
            state.isTiebreak = true;
            state.tiebreakPoints = { p1: 0, p2: 0 };
            state.lastActionSummary = `Tie-break activated (${tiebreakAt}-${tiebreakAt})`;
          } else if ((g1 >= gamesPerSet || g2 >= gamesPerSet) && Math.abs(g1 - g2) >= 2) {
            state.sets[state.currentSetIndex] = { p1: g1, p2: g2 };

            let p1SetsWon = 0;
            let p2SetsWon = 0;
            state.sets.forEach((s) => {
              if (s.p1 > s.p2) p1SetsWon += 1;
              else if (s.p2 > s.p1) p2SetsWon += 1;
            });

            if (p1SetsWon >= setsToWin) {
              state.isComplete = true;
              state.winnerParticipantId = state.p1Id;
              state.resultStatus = 'normal';
              state.lastActionSummary = 'Match Won by Player 1';
            } else if (p2SetsWon >= setsToWin) {
              state.isComplete = true;
              state.winnerParticipantId = state.p2Id;
              state.resultStatus = 'normal';
              state.lastActionSummary = 'Match Won by Player 2';
            } else {
              state.currentSetIndex += 1;
              state.currentGames = { p1: 0, p2: 0 };
              state.sets.push({ p1: 0, p2: 0 });
              if (state.useMatchTiebreakDecider && bestOfSets === 3 && state.currentSetIndex === 2) {
                state.isTiebreak = true;
                state.lastActionSummary = '10-Point Match Tie-break Decider Activated';
              }
            }
          }
        }
      }
    }

    return state;
  },

  checkCompletion: (state) => {
    const setsToWin = Math.ceil((state.bestOfSets || 3) / 2);
    const gamesReq = state.gamesPerSet || 6;
    let p1SetsWon = 0;
    let p2SetsWon = 0;
    state.sets.forEach((s, idx) => {
      const isDeciderTb = Boolean(state.useMatchTiebreakDecider) && idx === 2;
      if (isDeciderTb) {
        if (s.p1 > s.p2 && s.p1 >= 10) p1SetsWon += 1;
        else if (s.p2 > s.p1 && s.p2 >= 10) p2SetsWon += 1;
      } else {
        if (s.p1 > s.p2 && (s.p1 >= gamesReq || s.p1 === gamesReq + 1)) p1SetsWon += 1;
        else if (s.p2 > s.p1 && (s.p2 >= gamesReq || s.p2 === gamesReq + 1)) p2SetsWon += 1;
      }
    });

    if (p1SetsWon >= setsToWin) return { isComplete: true, winnerId: state.p1Id, finalSummary: 'Won by Player 1' };
    if (p2SetsWon >= setsToWin) return { isComplete: true, winnerId: state.p2Id, finalSummary: 'Won by Player 2' };
    return { isComplete: false, finalSummary: 'In progress' };
  },

  formatScoreDisplay: (state) => {
    const setsText = state.sets.map((s) => `${s.p1}-${s.p2}`).join(' ');
    if (state.isTiebreak) {
      return `${setsText} [TB ${state.tiebreakPoints.p1}-${state.tiebreakPoints.p2}]`;
    }
    return `${setsText} (${state.currentPoints.p1}-${state.currentPoints.p2})`;
  },
};
