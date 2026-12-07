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
  const rawKey = (scoringType || sportId).toLowerCase();
  const sportLower = sportId.toLowerCase();
  const matchesKey = (...tokens: string[]) =>
    tokens.some((t) => rawKey.includes(t) || sportLower.includes(t));

  if (matchesKey('badminton', 'table-tennis', 'tt', 'squash', 'racquet')) {
    return (
      <RacquetScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('pickleball')) {
    return (
      <PickleballScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('snooker', 'billiards', 'cue')) {
    return (
      <SnookerScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('crossfit', 'wod', 'performance')) {
    return (
      <CrossFitLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (matchesKey('lawn-tennis') || (matchesKey('tennis') && !sportLower.includes('table'))) {
    return (
      <TennisScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('cricket')) {
    return (
      <CricketScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('football', 'soccer', 'goal')) {
    return (
      <FootballScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('athletics', 'track')) {
    return (
      <AthleticsLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (matchesKey('swimming', 'aquatics', 'timed')) {
    return (
      <SwimmingLeaderboard
        scoreState={scoreState}
        eventName={eventName}
        compact={compact}
      />
    );
  }

  if (matchesKey('chess')) {
    return (
      <ChessScoreboard
        scoreState={scoreState}
        p1Name={p1Name}
        p2Name={p2Name}
        compact={compact}
      />
    );
  }

  if (matchesKey('carrom')) {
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
