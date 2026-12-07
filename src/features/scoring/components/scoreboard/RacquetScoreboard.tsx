// ============================================================================
// SPORTXTREME EVENTS — Racquet Scoreboard (Badminton & Table Tennis)
// ============================================================================

import React from 'react';
import { RacquetScoreState } from '../../engine/scoring-types';

interface RacquetScoreboardProps {
  scoreState?: Partial<RacquetScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const RacquetScoreboard: React.FC<RacquetScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  const sets = scoreState?.sets || [{ p1: 0, p2: 0 }];
  const currentSetIdx = scoreState?.currentSetIndex || 0;
  const gamesWon = scoreState?.gamesWon || { p1: 0, p2: 0 };
  const isDeuce = scoreState?.isDeuce;

  if (compact) {
    const currentSet = sets[currentSetIdx] || { p1: 0, p2: 0 };
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p1Name}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#A1A1AA] font-mono">({gamesWon.p1})</span>
              <span className="font-mono font-bold text-sm text-white">{currentSet.p1}</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p2Name}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#A1A1AA] font-mono">({gamesWon.p2})</span>
              <span className="font-mono font-bold text-sm text-white">{currentSet.p2}</span>
            </div>
          </div>
        </div>
        {isDeuce && (
          <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded">
            Deuce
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
        <div className="col-span-2 text-center">Games</div>
        {sets.map((_, i) => (
          <div
            key={i}
            className={`col-span-1 text-center font-bold ${
              i === currentSetIdx ? 'text-primary' : 'text-[#71717A]'
            }`}
          >
            G{i + 1}
          </div>
        ))}
      </div>

      {/* Row P1 */}
      <div className="grid grid-cols-12 items-center text-sm py-1.5 border-b border-[#1F1F1F]">
        <div className="col-span-6 min-w-0 flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#171717] border border-[#292929] flex-shrink-0 shadow-sm flex items-center justify-center text-[10px] font-condensed font-black text-[#E2E2E2]">
            {p1Name.slice(0, 2).toUpperCase()}
          </div>
          <span className="font-bold text-white truncate">{p1Name}</span>
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-white">
          {gamesWon.p1}
        </div>
        {sets.map((s, i) => (
          <div
            key={i}
            className={`col-span-1 text-center font-mono text-base font-bold ${
              i === currentSetIdx ? 'text-primary' : 'text-[#A1A1AA]'
            }`}
          >
            {s.p1}
          </div>
        ))}
      </div>

      {/* Row P2 */}
      <div className="grid grid-cols-12 items-center text-sm py-1.5">
        <div className="col-span-6 min-w-0 flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[#171717] border border-[#292929] flex-shrink-0 shadow-sm flex items-center justify-center text-[10px] font-condensed font-black text-[#E2E2E2]">
            {p2Name.slice(0, 2).toUpperCase()}
          </div>
          <span className="font-bold text-white truncate">{p2Name}</span>
        </div>
        <div className="col-span-2 text-center font-mono font-bold text-base text-white">
          {gamesWon.p2}
        </div>
        {sets.map((s, i) => (
          <div
            key={i}
            className={`col-span-1 text-center font-mono text-base font-bold ${
              i === currentSetIdx ? 'text-primary' : 'text-[#A1A1AA]'
            }`}
          >
            {s.p2}
          </div>
        ))}
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between pt-2 border-t border-[#1F1F1F] text-xs font-mono text-[#A1A1AA]">
        <span>Current Game: {currentSetIdx + 1}</span>
        {isDeuce && (
          <span className="px-2 py-0.5 font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded">
            DEUCE — Win by 2
          </span>
        )}
      </div>
    </div>
  );
};
