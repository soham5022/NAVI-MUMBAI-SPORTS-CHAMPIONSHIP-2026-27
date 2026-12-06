// ============================================================================
// SPORTXTREME EVENTS — Tennis Scoreboard (Lawn Tennis)
// ============================================================================

import React from 'react';
import { TennisScoreState } from '../../engine/scoring-types';

interface TennisScoreboardProps {
  scoreState?: Partial<TennisScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const TennisScoreboard: React.FC<TennisScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  const currentPts = scoreState?.currentPoints || { p1: '0', p2: '0' };
  const currentGames = scoreState?.currentGames || { p1: 0, p2: 0 };
  const sets = scoreState?.sets || [{ p1: 0, p2: 0 }];
  const isTiebreak = scoreState?.isTiebreak;
  const tbPts = scoreState?.tiebreakPoints || { p1: 0, p2: 0 };

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p1Name}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#A1A1AA] font-mono">({currentGames.p1})</span>
              <span className="font-mono font-bold text-sm text-primary">
                {isTiebreak ? tbPts.p1 : currentPts.p1}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p2Name}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#A1A1AA] font-mono">({currentGames.p2})</span>
              <span className="font-mono font-bold text-sm text-primary">
                {isTiebreak ? tbPts.p2 : currentPts.p2}
              </span>
            </div>
          </div>
        </div>
        {isTiebreak && (
          <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-primary/20 text-primary border border-primary/30 rounded">
            TB
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-4 space-y-4">
      {/* Table Header */}
      <div className="grid grid-cols-12 text-[11px] font-mono uppercase tracking-wider text-[#71717A] border-b border-[#292929] pb-2">
        <div className="col-span-6">Participant</div>
        <div className="col-span-2 text-center">Sets</div>
        <div className="col-span-2 text-center">Games</div>
        <div className="col-span-2 text-center text-primary font-bold">Points</div>
      </div>

      {/* Row P1 */}
      <div className="grid grid-cols-12 items-center text-sm py-1.5 border-b border-[#1F1F1F]">
        <div className="col-span-6 flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#171717] border border-[#292929] flex-shrink-0 shadow-sm flex items-center justify-center text-[10px] font-condensed font-black text-[#E2E2E2]">
            {p1Name.slice(0, 2).toUpperCase()}
          </div>
          <span className="font-bold text-white truncate">{p1Name}</span>
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-white">
          {sets.filter((s) => s.p1 > s.p2 && (s.p1 >= 6 || s.p1 === 7)).length}
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-[#A1A1AA]">
          {currentGames.p1}
        </div>
        <div className="col-span-2 text-center font-mono text-lg font-bold text-primary">
          {isTiebreak ? tbPts.p1 : currentPts.p1}
        </div>
      </div>

      {/* Row P2 */}
      <div className="grid grid-cols-12 items-center text-sm py-1.5">
        <div className="col-span-6 flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#171717] border border-[#292929] flex-shrink-0 shadow-sm flex items-center justify-center text-[10px] font-condensed font-black text-[#E2E2E2]">
            {p2Name.slice(0, 2).toUpperCase()}
          </div>
          <span className="font-bold text-white truncate">{p2Name}</span>
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-white">
          {sets.filter((s) => s.p2 > s.p1 && (s.p2 >= 6 || s.p2 === 7)).length}
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-[#A1A1AA]">
          {currentGames.p2}
        </div>
        <div className="col-span-2 text-center font-mono text-lg font-bold text-primary">
          {isTiebreak ? tbPts.p2 : currentPts.p2}
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between pt-2 border-t border-[#1F1F1F] text-xs font-mono text-[#A1A1AA]">
        <span>Completed Sets: {sets.map((s) => `${s.p1}-${s.p2}`).join(', ') || 'None'}</span>
        {isTiebreak && (
          <span className="px-2 py-0.5 font-bold uppercase tracking-wider bg-primary/20 text-primary border border-primary/30 rounded">
            Tie-break (First to 7, lead by 2)
          </span>
        )}
      </div>
    </div>
  );
};
