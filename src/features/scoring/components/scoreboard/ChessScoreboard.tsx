// ============================================================================
// SPORTXTREME EVENTS — Chess & Carrom Scoreboards
// ============================================================================

import React from 'react';
import { ChessScoreState, CarromScoreState } from '../../engine/scoring-types';

interface ChessScoreboardProps {
  scoreState?: Partial<ChessScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const ChessScoreboard: React.FC<ChessScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  const moveCount = scoreState?.moveCount || 0;
  const turn = scoreState?.currentTurn || 'white';
  const result = scoreState?.result || '*';

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">♔ {p1Name}</span>
            <span className="font-mono text-xs text-[#A1A1AA]">White</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">♚ {p2Name}</span>
            <span className="font-mono text-xs text-[#A1A1AA]">Black</span>
          </div>
        </div>
        <div className="text-right font-mono text-[10px]">
          <span className="text-primary font-bold block">{result !== '*' ? result : `Move ${moveCount}`}</span>
          <span className="text-[#71717A] text-[9px] uppercase">{turn} to move</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#292929] text-xs font-mono">
        <span className="text-white font-bold uppercase tracking-wider">FIDE Rapid Chess</span>
        <span className="text-primary font-bold">Move {moveCount}</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* White */}
        <div className={`p-4 rounded-lg border ${turn === 'white' ? 'bg-[#1C1C1C] border-primary' : 'bg-[#141414] border-[#292929]'}`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-[#F5F5F5] text-[#080808] flex items-center justify-center font-condensed font-black text-xs flex-shrink-0">
              W
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-mono text-[#71717A] block">White Pieces</span>
              <h4 className="font-bold text-white text-sm truncate">{p1Name}</h4>
            </div>
          </div>
        </div>

        {/* Black */}
        <div className={`p-4 rounded-lg border ${turn === 'black' ? 'bg-[#1C1C1C] border-primary' : 'bg-[#141414] border-[#292929]'}`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-[#171717] border border-[#3A3A3A] text-[#F5F5F5] flex items-center justify-center font-condensed font-black text-xs flex-shrink-0">
              B
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-mono text-[#71717A] block">Black Pieces</span>
              <h4 className="font-bold text-white text-sm truncate">{p2Name}</h4>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center font-mono text-sm text-[#A1A1AA] pt-1">
        Status: <strong className="text-white font-bold">{result !== '*' ? `Finished: ${result}` : `${turn.toUpperCase()} to move`}</strong>
      </div>
    </div>
  );
};

interface CarromScoreboardProps {
  scoreState?: Partial<CarromScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const CarromScoreboard: React.FC<CarromScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  compact = false,
}) => {
  const p1Total = scoreState?.p1TotalPoints || 0;
  const p2Total = scoreState?.p2TotalPoints || 0;
  const boardNum = scoreState?.currentBoardNumber || 1;

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p1Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p1Total}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p2Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p2Total}</span>
          </div>
        </div>
        <span className="text-[10px] font-mono text-[#71717A]">Board {boardNum}</span>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#292929] text-xs font-mono">
        <span className="text-white font-bold uppercase tracking-wider">Inter-Club Carrom</span>
        <span className="text-primary font-bold">Board {boardNum} of 8</span>
      </div>

      <div className="grid grid-cols-11 items-center gap-2 py-2">
        <div className="col-span-4 text-right">
          <h4 className="font-bold text-white text-base truncate">{p1Name}</h4>
        </div>
        <div className="col-span-3 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#171717] rounded-lg border border-[#292929] font-mono font-black text-2xl text-white">
            <span>{p1Total}</span>
            <span className="text-[#71717A] text-lg">:</span>
            <span>{p2Total}</span>
          </div>
        </div>
        <div className="col-span-4 text-left">
          <h4 className="font-bold text-white text-base truncate">{p2Name}</h4>
        </div>
      </div>
    </div>
  );
};
