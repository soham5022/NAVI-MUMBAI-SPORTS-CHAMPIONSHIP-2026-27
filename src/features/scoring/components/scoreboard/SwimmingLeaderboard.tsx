// ============================================================================
// SPORTXTREME EVENTS — Swimming Leaderboard (Aquatics & Multi-Lane / Relays)
// Multi-competitor lanes, finish times, rankings & organizer-gated qualification
// ============================================================================

import React from 'react';
import { TimedEventScoreState } from '../../engine/scoring-types';
import { DEMO_CLUBS } from '../../../../data/clubs';

interface SwimmingLeaderboardProps {
  scoreState?: Partial<TimedEventScoreState>;
  eventName?: string;
  compact?: boolean;
}

const getClubFullName = (clubId: string) =>
  DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;

export const SwimmingLeaderboard: React.FC<SwimmingLeaderboardProps> = ({
  scoreState,
  eventName = '50M Freestyle Heat',
  compact = false,
}) => {
  const results = scoreState?.results || [];
  const qualRule = scoreState?.qualificationRule;
  const qualConfigured = Boolean(qualRule?.qualificationConfigured);

  if (compact) {
    const leader = results.find((r) => r.rank === 1) || results[0];
    return (
      <div className="space-y-1 font-sans">
        {leader ? (
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 truncate max-w-[165px]">
              <span className="w-4 h-4 rounded-full bg-[#FF0000] text-white font-black text-[9px] flex items-center justify-center font-mono flex-shrink-0">
                {leader.rank || '•'}
              </span>
              <span className="font-semibold text-white truncate">{leader.participantName}</span>
            </div>
            <span className="font-mono font-bold text-xs text-[#E2E2E2]">
              {leader.finishTimeDisplay || leader.status.toUpperCase()}
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#71717A]">Competitors in Pool</span>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-[#101010] border border-[#292929] rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#292929]">
        <div>
          <h4 className="font-bold text-white text-base">{eventName}</h4>
          <span className="text-xs text-[#A1A1AA] font-mono">
            Heat {scoreState?.heatNumber || 1} • Multi-Lane Electronic Touchpad Timing ({results.length} Lanes)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 text-[11px] font-mono font-bold text-[#F5F5F5] bg-[#171717] border border-[#292929]">
            {qualConfigured
              ? `QUALIFICATION CONFIRMED: TOP ${qualRule?.qualifyTopN || 4}`
              : 'QUALIFICATION RULES PENDING CONFIRMATION'}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px] space-y-1.5">
          <div className="grid grid-cols-12 text-[11px] font-mono uppercase text-[#71717A] pb-1 px-3">
            <div className="col-span-2">Rank / Lane</div>
            <div className="col-span-4">Swimmer / Relay Squad</div>
            <div className="col-span-3">Club Affiliation</div>
            <div className="col-span-1 text-right">Time</div>
            <div className="col-span-2 text-right">Qualification</div>
          </div>

          {results.map((r, i) => {
            const qStat = qualConfigured ? (r.qualificationStatus || 'pending') : 'pending';
            return (
              <div
                key={r.participantId || i}
                className={`grid grid-cols-12 items-center text-sm p-3 border ${
                  r.rank === 1
                    ? 'bg-[#FF0000]/10 border-[#FF0000]/40'
                    : 'bg-[#141414] border-[#292929]'
                }`}
              >
                <div className="col-span-2 flex items-center gap-2 font-mono font-bold">
                  {r.rank ? (
                    <span className="w-6 h-6 rounded-full bg-[#FF0000]/20 text-[#FF0000] border border-[#FF0000]/40 flex items-center justify-center text-xs">
                      {r.rank}
                    </span>
                  ) : (
                    <span className="text-[#71717A] text-xs">—</span>
                  )}
                  <span className="text-[#A1A1AA] text-xs">Lane {r.lane}</span>
                </div>

                <div className="col-span-4 font-semibold text-white truncate pr-2">
                  {r.participantName}
                </div>

                <div className="col-span-3 text-xs text-[#A1A1AA] truncate pr-2">
                  {getClubFullName(r.clubId)}
                </div>

                <div className="col-span-1 text-right font-mono font-bold text-xs text-white">
                  {r.finishTimeDisplay || (
                    <span className="text-[#71717A] uppercase">{r.status}</span>
                  )}
                </div>

                <div className="col-span-2 text-right">
                  {qStat === 'qualified' ? (
                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40">
                      QUALIFIED
                    </span>
                  ) : qStat === 'eliminated' ? (
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-[#1C1C1C] text-[#71717A] border border-[#292929]">
                      ELIMINATED
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30">
                      PENDING
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
