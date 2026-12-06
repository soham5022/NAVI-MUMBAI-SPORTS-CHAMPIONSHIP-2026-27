// ============================================================================
// SPORTXTREME EVENTS — Athletics Leaderboard (Track & Multi-Lane)
// ============================================================================

import React from 'react';
import { TimedEventScoreState } from '../../engine/scoring-types';

interface AthleticsLeaderboardProps {
  scoreState?: Partial<TimedEventScoreState>;
  eventName?: string;
  compact?: boolean;
}

export const AthleticsLeaderboard: React.FC<AthleticsLeaderboardProps> = ({
  scoreState,
  eventName = 'Track Event',
  compact = false,
}) => {
  const results = scoreState?.results || [];

  if (compact) {
    const leader = results.find((r) => r.rank === 1) || results[0];
    const second = results.find((r) => r.rank === 2) || results[1];

    return (
      <div className="space-y-1 font-sans">
        {leader && (
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 truncate max-w-[150px]">
              <span className="w-4 h-4 rounded-full bg-amber-400 text-black font-black text-[9px] flex items-center justify-center font-mono">
                1
              </span>
              <span className="font-semibold text-white truncate">{leader.participantName}</span>
            </div>
            <span className="font-mono font-bold text-xs text-primary">
              {leader.finishTimeDisplay || leader.status.toUpperCase()}
            </span>
          </div>
        )}
        {second && (
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 truncate max-w-[150px]">
              <span className="w-4 h-4 rounded-full bg-slate-300 text-black font-black text-[9px] flex items-center justify-center font-mono">
                2
              </span>
              <span className="font-semibold text-[#A1A1AA] truncate">{second.participantName}</span>
            </div>
            <span className="font-mono text-xs text-[#A1A1AA]">
              {second.finishTimeDisplay || second.status.toUpperCase()}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
        <div>
          <h4 className="font-bold text-white text-base">{eventName}</h4>
          <span className="text-xs text-[#71717A] font-mono">
            Heat {scoreState?.heatNumber || 1} • {results.length} Lanes
          </span>
        </div>
        <span className="px-2.5 py-1 text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/20 rounded">
          ELECTRONIC TIMING
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="grid grid-cols-12 text-[11px] font-mono uppercase text-[#71717A] pb-1 px-3">
          <div className="col-span-2">Pos / Lane</div>
          <div className="col-span-6">Participant</div>
          <div className="col-span-2 text-center">Affiliation</div>
          <div className="col-span-2 text-right">Official Time</div>
        </div>

        {results.map((r, i) => {
          const isGold = r.rank === 1;
          const isSilver = r.rank === 2;
          const isBronze = r.rank === 3;

          return (
            <div
              key={i}
              className={`grid grid-cols-12 items-center text-sm p-3 rounded-lg border ${
                isGold
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-[#141414] border-[#292929]'
              }`}
            >
              <div className="col-span-2 flex items-center gap-2 font-mono font-bold">
                {r.rank ? (
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                      isGold
                        ? 'bg-amber-400 text-black font-black'
                        : isSilver
                        ? 'bg-slate-300 text-black font-black'
                        : isBronze
                        ? 'bg-amber-700 text-white font-black'
                        : 'bg-[#292929] text-[#A1A1AA]'
                    }`}
                  >
                    {r.rank}
                  </span>
                ) : (
                  <span className="text-[#71717A] text-xs">—</span>
                )}
                <span className="text-[#71717A] text-xs">L{r.lane}</span>
              </div>

              <div className="col-span-6 font-semibold text-white truncate">
                {r.participantName}
              </div>

              <div className="col-span-2 text-center text-xs font-mono text-[#A1A1AA] uppercase">
                {r.clubId}
              </div>

              <div className="col-span-2 text-right font-mono font-bold text-sm text-primary">
                {r.finishTimeDisplay || (
                  <span className="text-[#71717A] text-xs uppercase">{r.status}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
