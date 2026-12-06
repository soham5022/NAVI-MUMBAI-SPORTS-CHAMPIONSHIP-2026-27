// ============================================================================
// SPORTXTREME EVENTS — Cricket Scoreboard (T10 / Club Cricket)
// ============================================================================

import React from 'react';
import { CricketScoreState } from '../../engine/scoring-types';
import { formatOvers } from '../../adapters/cricket-scoring';

interface CricketScoreboardProps {
  scoreState?: Partial<CricketScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const CricketScoreboard: React.FC<CricketScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  const currentInningsIdx = scoreState?.currentInningsIndex || 1;
  const inn1 = scoreState?.innings1 || {
    runs: 0,
    wickets: 0,
    legalDeliveries: 0,
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
    currentOverBalls: [],
  };
  const inn2 = scoreState?.innings2;
  const target = scoreState?.targetRuns;

  const battingTeamName = currentInningsIdx === 1 ? p1Name : p2Name;
  const bowlingTeamName = currentInningsIdx === 1 ? p2Name : p1Name;
  const battingClubLogo = currentInningsIdx === 1 ? p1ClubLogo : p2ClubLogo;
  const currentInnings = currentInningsIdx === 1 ? inn1 : (inn2 || inn1);

  const formattedOver = formatOvers(currentInnings.legalDeliveries);

  if (compact) {
    return (
      <div className="space-y-1 font-sans">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 truncate max-w-[140px]">
            <span className="w-4 h-4 rounded bg-[#171717] border border-[#292929] flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-[#FF0000]">
              {battingTeamName.charAt(0).toUpperCase()}
            </span>
            <span className="font-semibold text-xs text-white truncate">{battingTeamName}</span>
          </div>
          <div className="flex items-baseline gap-1.5 font-mono">
            <span className="text-base font-bold text-white">
              {currentInnings.runs}/{currentInnings.wickets}
            </span>
            <span className="text-xs text-[#A1A1AA]">({formattedOver} ov)</span>
          </div>
        </div>
        {target && (
          <div className="flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
            <span>Target: {target}</span>
            <span>Needs {Math.max(0, target - currentInnings.runs)} runs</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      {/* Current Batting Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#292929]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#171717] border border-[#292929] shadow-md flex-shrink-0 flex items-center justify-center font-condensed font-black text-sm text-[#FF0000]">
            {battingTeamName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-lg text-white">{battingTeamName}</h3>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-primary/20 text-primary border border-primary/30 rounded">
                Batting (Inn {currentInningsIdx})
              </span>
            </div>
            <p className="text-xs text-[#71717A] font-sans">vs {bowlingTeamName}</p>
          </div>
        </div>

        {/* Big Score Display */}
        <div className="flex items-baseline gap-3 font-mono">
          <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {currentInnings.runs}
            <span className="text-2xl text-[#71717A]">/{currentInnings.wickets}</span>
          </div>
          <div className="text-sm sm:text-base font-bold text-primary">
            Overs: {formattedOver} <span className="text-[#71717A] text-xs">/ {scoreState?.maxOvers || 10}</span>
          </div>
        </div>
      </div>

      {/* Target & Recent Deliveries */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* Innings 1 vs 2 status */}
        <div className="p-3 bg-[#171717] rounded border border-[#292929] space-y-1 text-xs font-mono">
          <div className="flex justify-between text-[#A1A1AA]">
            <span>1st Innings ({p1Name}):</span>
            <span className="text-white font-bold">
              {inn1.runs}/{inn1.wickets} ({formatOvers(inn1.legalDeliveries)} ov)
            </span>
          </div>
          {target && (
            <div className="flex justify-between text-primary font-bold pt-1 border-t border-[#292929]">
              <span>Required to Win:</span>
              <span>{Math.max(0, target - currentInnings.runs)} runs off {Math.max(0, (scoreState?.maxOvers || 10) * 6 - currentInnings.legalDeliveries)} balls</span>
            </div>
          )}
        </div>

        {/* This Over Deliveries */}
        <div className="p-3 bg-[#171717] rounded border border-[#292929] space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] font-mono block">
            Current Over Balls:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {currentInnings.currentOverBalls && currentInnings.currentOverBalls.length > 0 ? (
              currentInnings.currentOverBalls.map((b, idx) => (
                <span
                  key={idx}
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-xs ${
                    b.includes('W')
                      ? 'bg-red-600 text-white'
                      : b === '4' || b === '6'
                      ? 'bg-primary/20 text-primary border border-primary/40'
                      : 'bg-[#292929] text-[#E2E2E2]'
                  }`}
                >
                  {b}
                </span>
              ))
            ) : (
              <span className="text-xs text-[#71717A] font-mono">New over starting</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
