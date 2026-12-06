// ============================================================================
// SPORTXTREME EVENTS — Universal Scoreboard Dispatcher
// ============================================================================

import React from 'react';
import { RacquetScoreboard } from './RacquetScoreboard';
import { TennisScoreboard } from './TennisScoreboard';
import { PickleballScoreboard } from './PickleballScoreboard';
import { CricketScoreboard } from './CricketScoreboard';
import { FootballScoreboard } from './FootballScoreboard';
import { SnookerScoreboard } from './SnookerScoreboard';
import { CrossFitLeaderboard } from './CrossFitLeaderboard';
import { TeamPointsScoreboard } from './TeamPointsScoreboard';
import { AthleticsLeaderboard } from './AthleticsLeaderboard';
import { SwimmingLeaderboard } from './SwimmingLeaderboard';
import { ChessScoreboard, CarromScoreboard } from './ChessScoreboard';

interface UniversalScoreboardProps {
  sportId: string;
  scoringType?: string;
  scoreState: any;
  p1Name?: string;
  p2Name?: string;
  eventName?: string;
  compact?: boolean;
}

export const UniversalScoreboard: React.FC<UniversalScoreboardProps> = ({
  sportId,
  scoringType,
  scoreState,
  p1Name = 'Participant 1',
  p2Name = 'Participant 2',
  eventName,
  compact = false,
}) => {
  const key = (scoringType || sportId).toLowerCase();

  if (key.includes('badminton') || key.includes('table-tennis') || key.includes('tt') || key.includes('squash')) {
    return (
      <RacquetScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('pickleball')) {
    return (
      <PickleballScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('snooker') || key.includes('billiards') || key.includes('cue')) {
    return (
      <SnookerScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('crossfit') || key.includes('wod')) {
    return (
      <CrossFitLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (key.includes('lawn-tennis') || key.includes('tennis') && !key.includes('table')) {
    return (
      <TennisScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('cricket')) {
    return (
      <CricketScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('football') || key.includes('soccer')) {
    return (
      <FootballScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('athletics') || key.includes('track')) {
    return (
      <AthleticsLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (key.includes('swimming') || key.includes('aquatics')) {
    return (
      <SwimmingLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (key.includes('chess')) {
    return (
      <ChessScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (key.includes('carrom')) {
    return (
      <CarromScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  // Fallback to Team Points (Basketball, Volleyball, Kabaddi, Kho Kho, Throwball)
  return (
    <TeamPointsScoreboard
      scoreState={scoreState}
      p1Name={p1Name}
      p2Name={p2Name}
      sportName={sportId}
      compact={compact}
    />
  );
};
