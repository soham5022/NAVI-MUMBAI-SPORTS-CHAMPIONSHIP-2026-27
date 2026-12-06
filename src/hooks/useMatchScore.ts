// ============================================================================
// SPORTXTREME EVENTS — useMatchScore Hook
// ============================================================================

import { useMemo } from 'react';
import { useChampionshipStore } from '../store/useChampionshipStore';
import { ScoringService } from '../services/scoring.service';
import { PublicTimelineItem } from '../features/scoring/components/timeline/ScoreTimeline';

export const useMatchScore = (matchId: string) => {
  const match = useChampionshipStore((state) => state.matches.find((m) => m.id === matchId));

  const timelineItems: PublicTimelineItem[] = useMemo(() => {
    if (!match?.scoreHistory) return [];
    return match.scoreHistory.map((item, idx) => ({
      id: item.id || `hist_${idx}`,
      timestamp: item.timestamp,
      eventType: item.description.includes('Undone')
        ? 'score_undo'
        : item.description.includes('Correction')
        ? 'score_corrected'
        : 'score_update',
      description: item.description,
      isUndo: item.description.includes('Undone'),
    }));
  }, [match?.scoreHistory]);

  const applyAction = async (actionType: string, participantId?: string, payload?: any) => {
    return ScoringService.applyScoringAction(matchId, actionType, participantId, payload);
  };

  const undoAction = async (reason?: string) => {
    return ScoringService.undoLastAction(matchId, reason);
  };

  const correctScore = async (newScoreState: any, reason: string) => {
    return ScoringService.correctScore(matchId, newScoreState, reason);
  };

  const startMatch = async () => {
    return ScoringService.startMatch(matchId);
  };

  const pauseMatch = async (reason?: string) => {
    return ScoringService.pauseMatch(matchId, reason);
  };

  const resumeMatch = async () => {
    return ScoringService.resumeMatch(matchId);
  };

  const completeMatch = async (winnerId: string, resultSummary: string) => {
    return ScoringService.completeMatch(matchId, winnerId, resultSummary);
  };

  return {
    match,
    scoreState: match?.scoreState,
    timelineItems,
    applyAction,
    undoAction,
    correctScore,
    startMatch,
    pauseMatch,
    resumeMatch,
    completeMatch,
  };
};
