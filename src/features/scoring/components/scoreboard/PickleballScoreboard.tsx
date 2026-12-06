// ============================================================================
// SPORTXTREME EVENTS — Pickleball Scoreboard Component
// ============================================================================

import React from 'react';
import { PickleballScoreState } from '../../engine/scoring-types';

interface PickleballScoreboardProps {
  scoreState: PickleballScoreState;
  p1Name?: string;
  p2Name?: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const PickleballScoreboard: React.FC<PickleballScoreboardProps> = ({
  scoreState,
  p1Name = 'Player / Team 1',
  p2Name = 'Player / Team 2',
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  if (!scoreState) return null;

  const currentSet = scoreState.sets?.[scoreState.currentSetIndex] || { p1: 0, p2: 0 };
  const p1Serving = scoreState.servingParticipantId === scoreState.p1Id;

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 bg-[#0A0A0A] border border-[#222222] rounded-lg">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">{p1Name}</span>
          <span className="text-xs text-red-500 font-mono">({scoreState.gamesWon?.p1 || 0})</span>
        </div>
        <div className="text-sm font-black font-mono text-[#FAFAFA] bg-[#141414] px-3 py-1 rounded border border-[#262626]">
          {currentSet.p1} - {currentSet.p2}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-red-500 font-mono">({scoreState.gamesWon?.p2 || 0})</span>
          <span className="text-sm font-semibold text-white">{p2Name}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#0A0A0A] border border-[#222222] rounded-xl p-5 md:p-6 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#1E1E1E]">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-500/30 rounded">
            Pickleball
          </span>
          <span className="text-xs text-[#A1A1AA]">
            Game {scoreState.currentSetIndex + 1} of {scoreState.bestOfSets} (First to {scoreState.targetPoints}, Win by 2)
          </span>
        </div>
        <div className="text-xs font-mono text-[#A1A1AA]">
          {scoreState.lastActionSummary || 'Match in progress'}
        </div>
      </div>

      {/* Main Score Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Team 1 */}
        <div className={`p-4 rounded-xl border transition-all ${
          p1Serving ? 'bg-[#141414] border-red-500/40 shadow-[0_0_15px_rgba(251,1,2,0.15)]' : 'bg-[#0E0E0E] border-[#222222]'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div>
                <h4 className="text-base font-bold text-white tracking-wide">{p1Name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#222222] text-[#A1A1AA]">
                    Games: {scoreState.gamesWon?.p1 || 0}
                  </span>
                  {p1Serving && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-800/50 animate-pulse">
                      ● SERVING (Server {scoreState.serverNumber || 1})
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-4xl md:text-5xl font-black font-mono text-white tracking-tight">
              {currentSet.p1}
            </div>
          </div>
        </div>

        {/* Team 2 */}
        <div className={`p-4 rounded-xl border transition-all ${
          !p1Serving ? 'bg-[#141414] border-red-500/40 shadow-[0_0_15px_rgba(251,1,2,0.15)]' : 'bg-[#0E0E0E] border-[#222222]'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div>
                <h4 className="text-base font-bold text-white tracking-wide">{p2Name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#222222] text-[#A1A1AA]">
                    Games: {scoreState.gamesWon?.p2 || 0}
                  </span>
                  {!p1Serving && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-800/50 animate-pulse">
                      ● SERVING (Server {scoreState.serverNumber || 1})
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-4xl md:text-5xl font-black font-mono text-white tracking-tight">
              {currentSet.p2}
            </div>
          </div>
        </div>
      </div>

      {/* Games Breakdown History */}
      {scoreState.sets && scoreState.sets.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#1C1C1C] flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider text-[#71717A] font-semibold">Game History:</span>
          <div className="flex items-center gap-2">
            {scoreState.sets.map((s, idx) => (
              <span
                key={idx}
                className={`text-xs px-2.5 py-1 rounded font-mono ${
                  idx === scoreState.currentSetIndex
                    ? 'bg-red-600/20 text-red-300 border border-red-500/30 font-bold'
                    : 'bg-[#181818] text-[#A1A1AA] border border-[#272727]'
                }`}
              >
                G{idx + 1}: {s.p1}-{s.p2}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
