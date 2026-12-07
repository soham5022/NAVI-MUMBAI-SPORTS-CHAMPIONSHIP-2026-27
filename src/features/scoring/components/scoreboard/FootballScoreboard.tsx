// ============================================================================
// SPORTXTREME EVENTS — Football Scoreboard (Rink / 7s / 11s)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { GoalScoreState } from '../../engine/scoring-types';

interface FootballScoreboardProps {
  scoreState?: Partial<GoalScoreState>;
  p1Name: string;
  p2Name: string;
  p1ClubLogo?: string;
  p2ClubLogo?: string;
  compact?: boolean;
}

export const FootballScoreboard: React.FC<FootballScoreboardProps> = ({
  scoreState,
  p1Name,
  p2Name,
  p1ClubLogo,
  p2ClubLogo,
  compact = false,
}) => {
  const p1Goals = scoreState?.p1Goals || 0;
  const p2Goals = scoreState?.p2Goals || 0;
  const period = scoreState?.currentPeriod || '1st Half';
  const initialSeconds = scoreState?.clockElapsedSeconds || 0;
  const isRunning = Boolean(scoreState?.clockIsRunning);

  // Local clock ticker based on authoritative server seconds
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-4 font-sans">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p1Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p1Goals}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white truncate max-w-[120px]">{p2Name}</span>
            <span className="font-mono font-bold text-sm text-white">{p2Goals}</span>
          </div>
        </div>
        <div className="text-right font-mono text-[10px]">
          <span className="text-primary font-bold block">{timeFormatted}</span>
          <span className="text-[#71717A] text-[9px] uppercase">{period}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      {/* Clock Strip */}
      <div className="flex items-center justify-between pb-3 border-b border-[#292929] text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
          <span className="font-bold text-white uppercase tracking-wider">{period}</span>
        </div>
        <div className="text-primary font-bold text-base">{timeFormatted}</div>
      </div>

      {/* Main Scoreboard Display */}
      <div className="grid grid-cols-11 items-center gap-2 py-2">
        {/* Team 1 */}
        <div className="col-span-4 min-w-0 flex items-center justify-end gap-2 sm:gap-3 text-right">
          <div className="min-w-0">
            <h4 className="font-bold text-white text-sm sm:text-base truncate">{p1Name}</h4>
            <span className="text-[11px] text-[#71717A]">Home</span>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#171717] border border-[#292929] shadow-md flex-shrink-0 flex items-center justify-center font-condensed font-black text-sm text-[#F5F5F5]">
            {p1Name.slice(0, 2).toUpperCase()}
          </div>
        </div>

        {/* Score Center */}
        <div className="col-span-3 text-center space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 sm:px-4 py-1.5 bg-[#171717] rounded-lg border border-[#292929] font-mono font-black text-xl sm:text-3xl text-white">
            <span>{p1Goals}</span>
            <span className="text-[#71717A] text-base sm:text-xl">:</span>
            <span>{p2Goals}</span>
          </div>
          {scoreState?.penaltiesScore && (
            <div className="text-[11px] font-mono text-amber-400 font-bold">
              Penalties: {scoreState.penaltiesScore.p1} - {scoreState.penaltiesScore.p2}
            </div>
          )}
        </div>

        {/* Team 2 */}
        <div className="col-span-4 min-w-0 flex items-center gap-2 sm:gap-3 text-left">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#171717] border border-[#292929] shadow-md flex-shrink-0 flex items-center justify-center font-condensed font-black text-sm text-[#F5F5F5]">
            {p2Name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-white text-sm sm:text-base truncate">{p2Name}</h4>
            <span className="text-[11px] text-[#71717A]">Away</span>
          </div>
        </div>
      </div>

      {/* Goal Events List */}
      {scoreState?.goals && scoreState.goals.length > 0 && (
        <div className="pt-3 border-t border-[#1F1F1F] space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] font-mono block">
            Goals Timeline:
          </span>
          <div className="flex flex-wrap gap-2 text-xs font-sans">
            {scoreState.goals.map((g, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-[#171717] border border-[#292929] rounded text-[#E2E2E2] flex items-center gap-1.5"
              >
                ⚽ <strong className="text-white font-medium">{g.scorerName}</strong> ({g.minute}')
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
