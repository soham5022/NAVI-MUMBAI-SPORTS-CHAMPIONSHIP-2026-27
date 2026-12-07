// ============================================================================
// SPORTXTREME EVENTS — Team Points Scoreboard (Basketball, Volleyball, Kabaddi)
// ============================================================================

import React from 'react';
import { TeamPointsScoreState } from '../../engine/scoring-types';

interface TeamPointsScoreboardProps {
  scoreState?: Partial<TeamPointsScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  sportName?: string;
  compact?: boolean;
}

export const TeamPointsScoreboard: React.FC<TeamPointsScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  sportName = 'Team Match',
  compact = false,
}) => {
  const p1Points = scoreState?.p1Points || 0;
  const p2Points = scoreState?.p2Points || 0;
  const period = scoreState?.currentPeriod || 'Active';
  const sets = scoreState?.sets;
  const kabaddi = scoreState?.kabaddiStats;

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p1Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p1Points}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p2Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p2Points}</span>
          </div>
        </div>
        <div className="text-right font-mono text-[10px]">
          <span className="text-primary font-bold block">{period}</span>
          {sets && sets.length > 0 && (
            <span className="text-[#71717A] text-[9px]">
              Set {sets.length} ({sets[sets.length - 1].p1}-{sets[sets.length - 1].p2})
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      {/* Header Strip */}
      <div className="flex items-center justify-between pb-3 border-b border-[#292929] text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
          <span className="font-bold text-white uppercase tracking-wider">{period}</span>
        </div>
        <span className="text-[#A1A1AA] uppercase tracking-wider">{sportName}</span>
      </div>

      {/* Main Score Display */}
      <div className="grid grid-cols-11 items-center gap-2 py-2">
        {/* Team 1 */}
        <div className="col-span-4 min-w-0 flex items-center justify-end gap-2 sm:gap-3 text-right">
          <div className="min-w-0">
            <h4 className="font-bold text-white text-sm sm:text-base truncate">{p1Name}</h4>
            {kabaddi && (
              <span className="text-[10px] text-[#A1A1AA] font-mono block">
                Bonus: {kabaddi.p1Bonus} • All-Out: {kabaddi.p1AllOut}
              </span>
            )}
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#171717] border border-[#292929] shadow-md flex-shrink-0 flex items-center justify-center font-condensed font-black text-sm text-[#E2E2E2]">
            A
          </div>
        </div>

        {/* Score Center */}
        <div className="col-span-3 text-center">
          <div className="inline-flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 bg-[#171717] rounded-lg border border-[#292929] font-mono font-black text-xl sm:text-3xl text-white">
            <span>{p1Points}</span>
            <span className="text-[#71717A] text-base sm:text-xl">:</span>
            <span>{p2Points}</span>
          </div>
        </div>

        {/* Team 2 */}
        <div className="col-span-4 min-w-0 flex items-center gap-2 sm:gap-3 text-left">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#171717] border border-[#292929] shadow-md flex-shrink-0 flex items-center justify-center font-condensed font-black text-sm text-[#E2E2E2]">
            B
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-white text-sm sm:text-base truncate">{p2Name}</h4>
            {kabaddi && (
              <span className="text-[10px] text-[#A1A1AA] font-mono block">
                Bonus: {kabaddi.p2Bonus} • All-Out: {kabaddi.p2AllOut}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Sets Breakdown (Volleyball / Throwball) */}
      {sets && sets.length > 0 && (
        <div className="pt-3 border-t border-[#1F1F1F] flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
          <span>Sets Breakdown:</span>
          <div className="flex gap-2">
            {sets.map((s, idx) => (
              <span key={idx} className="px-2 py-0.5 bg-[#171717] border border-[#292929] rounded text-white font-bold">
                S{idx + 1}: {s.p1}-{s.p2}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
