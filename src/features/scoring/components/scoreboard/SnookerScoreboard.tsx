// ============================================================================
// SPORTXTREME EVENTS — Billiards & Snooker Scoreboard Component
// ============================================================================

import React from 'react';
import { CueSportsScoreState } from '../../engine/scoring-types';

interface SnookerScoreboardProps {
  scoreState: CueSportsScoreState;
  p1Name?: string;
  p2Name?: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const SnookerScoreboard: React.FC<SnookerScoreboardProps> = ({
  scoreState,
  p1Name = 'Player 1',
  p2Name = 'Player 2',
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  if (!scoreState) return null;

  const isP1Turn = scoreState.activeParticipantId === scoreState.p1Id;

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 bg-[#0A0A0A] border border-[#222222] rounded-lg">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">{p1Name}</span>
          <span className="text-xs text-red-500 font-mono">({scoreState.framesWon?.p1 || 0})</span>
        </div>
        <div className="text-sm font-black font-mono text-[#FAFAFA] bg-[#141414] px-3 py-1 rounded border border-[#262626]">
          {scoreState.currentFrameScore?.p1 || 0} - {scoreState.currentFrameScore?.p2 || 0}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-red-500 font-mono">({scoreState.framesWon?.p2 || 0})</span>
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
            Billiards & Snooker
          </span>
          <span className="text-xs text-[#A1A1AA]">
            Frame {(scoreState.currentFrameIndex || 0) + 1} of {scoreState.bestOfFrames || 3} (Best of {scoreState.bestOfFrames || 3})
          </span>
        </div>
        {scoreState.highestBreak && scoreState.highestBreak.points > 0 && (
          <div className="text-xs font-mono text-[#A1A1AA] bg-[#171717] px-2.5 py-1 rounded border border-[#292929]">
            Highest Break: <span className="text-red-400 font-bold">{scoreState.highestBreak.points}</span>
          </div>
        )}
      </div>

      {/* Main Score Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Player 1 */}
        <div className={`p-4 rounded-xl border transition-all ${
          isP1Turn ? 'bg-[#141414] border-red-500/40 shadow-[0_0_15px_rgba(251,1,2,0.15)]' : 'bg-[#0E0E0E] border-[#222222]'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div>
                <h4 className="text-base font-bold text-white tracking-wide">{p1Name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#222222] text-[#A1A1AA]">
                    Frames: {scoreState.framesWon?.p1 || 0}
                  </span>
                  {isP1Turn && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
                      AT TABLE
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-4xl md:text-5xl font-black font-mono text-white tracking-tight">
              {scoreState.currentFrameScore?.p1 || 0}
            </div>
          </div>
          {isP1Turn && (scoreState.currentBreak || 0) > 0 && (
            <div className="mt-2 text-xs font-mono text-red-400 bg-red-950/40 px-2.5 py-1 rounded border border-red-900/40 flex items-center justify-between">
              <span>Current Visit Break:</span>
              <span className="font-bold text-sm">+{scoreState.currentBreak}</span>
            </div>
          )}
        </div>

        {/* Player 2 */}
        <div className={`p-4 rounded-xl border transition-all ${
          !isP1Turn ? 'bg-[#141414] border-red-500/40 shadow-[0_0_15px_rgba(251,1,2,0.15)]' : 'bg-[#0E0E0E] border-[#222222]'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div>
                <h4 className="text-base font-bold text-white tracking-wide">{p2Name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#222222] text-[#A1A1AA]">
                    Frames: {scoreState.framesWon?.p2 || 0}
                  </span>
                  {!isP1Turn && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
                      AT TABLE
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-4xl md:text-5xl font-black font-mono text-white tracking-tight">
              {scoreState.currentFrameScore?.p2 || 0}
            </div>
          </div>
          {!isP1Turn && (scoreState.currentBreak || 0) > 0 && (
            <div className="mt-2 text-xs font-mono text-red-400 bg-red-950/40 px-2.5 py-1 rounded border border-red-900/40 flex items-center justify-between">
              <span>Current Visit Break:</span>
              <span className="font-bold text-sm">+{scoreState.currentBreak}</span>
            </div>
          )}
        </div>
      </div>

      {/* Frame History */}
      {scoreState.frameHistory && scoreState.frameHistory.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#1C1C1C] flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider text-[#71717A] font-semibold">Previous Frames:</span>
          <div className="flex items-center gap-2">
            {scoreState.frameHistory.map((f, idx) => (
              <span
                key={idx}
                className="text-xs px-2.5 py-1 rounded font-mono bg-[#181818] text-[#A1A1AA] border border-[#272727]"
              >
                F{idx + 1}: {f.p1}-{f.p2}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
