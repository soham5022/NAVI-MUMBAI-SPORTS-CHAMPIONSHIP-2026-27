// ============================================================================
// SPORTXTREME EVENTS — CrossFit Leaderboard Component
// ============================================================================

import React from 'react';
import { CrossFitScoreState } from '../../engine/scoring-types';
import { DEMO_CLUBS } from '../../../../data/clubs';

interface CrossFitLeaderboardProps {
  scoreState: CrossFitScoreState;
  eventName?: string;
  compact?: boolean;
}

export const CrossFitLeaderboard: React.FC<CrossFitLeaderboardProps> = ({
  scoreState,
  eventName = 'CrossFit Championship',
  compact = false,
}) => {
  if (!scoreState || !scoreState.results) return null;

  const results = [...scoreState.results].sort((a, b) => {
    if (a.rank && b.rank) return a.rank - b.rank;
    if (a.status === 'finished' && b.status !== 'finished') return -1;
    if (b.status === 'finished' && a.status !== 'finished') return 1;
    return 0;
  });

  const wodTypeLabel =
    scoreState.wodType === 'for_time'
      ? 'FOR TIME'
      : scoreState.wodType === 'amrap'
      ? 'AMRAP'
      : 'MAX LOAD';

  if (compact) {
    const leader = results[0];
    return (
      <div className="flex items-center justify-between p-3 bg-[#0A0A0A] border border-[#222222] rounded-lg">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-0.5 rounded bg-red-600/20 text-red-400 font-bold">WOD</span>
          <span className="text-sm font-semibold text-white truncate max-w-[180px]">
            {scoreState.wodName || eventName}
          </span>
        </div>
        <div className="text-xs font-mono text-white">
          {leader ? (
            <span>
              1st: <strong className="text-red-400">{leader.participantName}</strong> ({leader.timeDisplay || `${leader.repsCompleted || leader.weightKg} pts`})
            </span>
          ) : (
            <span className="text-[#A1A1AA]">{results.length} Athletes</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#0A0A0A] border border-[#222222] rounded-xl p-5 md:p-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#1E1E1E]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-500/30 rounded">
              CrossFit
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#1C1C1C] text-[#E2E2E2] font-semibold">
              {wodTypeLabel}
            </span>
              {scoreState.timeCapMinutes > 0 && (
              <span className="text-xs text-[#A1A1AA]">
                Cap: {scoreState.timeCapMinutes} mins
              </span>
            )}
            <span className="text-[11px] font-mono px-2 py-0.5 bg-[#171717] border border-[#292929] text-[#E2E2E2]">
              {scoreState.qualificationRule?.qualificationConfigured
                ? `QUALIFICATION: TOP ${scoreState.qualificationRule.qualifyTopN}`
                : 'QUALIFICATION PENDING CONFIG'}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-1">{scoreState.wodName || eventName}</h3>
        </div>
        <div className="text-xs font-mono text-[#A1A1AA] bg-[#141414] px-3 py-1.5 rounded border border-[#262626]">
          {scoreState.lastActionSummary || 'Athletes on floor'}
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#222222] text-[#71717A] text-xs uppercase tracking-wider">
              <th className="py-2.5 px-3">Rank</th>
              <th className="py-2.5 px-3">Athlete</th>
              <th className="py-2.5 px-3">Club Affiliation</th>
              <th className="py-2.5 px-3 text-right">Result</th>
              <th className="py-2.5 px-3 text-right">Points</th>
              <th className="py-2.5 px-3 text-right">Qualification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#171717]">
            {results.map((athlete, idx) => {
              const rank = athlete.rank || idx + 1;
              const isFirst = rank === 1 && athlete.status === 'finished';
              const club = DEMO_CLUBS.find((c) => c.id === athlete.clubId);

              return (
                <tr
                  key={athlete.participantId}
                  className={`transition-colors ${
                    isFirst ? 'bg-red-950/20 text-white font-medium' : 'text-[#D4D4D8] hover:bg-[#121212]'
                  }`}
                >
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold ${
                        rank === 1
                          ? 'bg-amber-500 text-black'
                          : rank === 2
                          ? 'bg-gray-300 text-black'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-[#1C1C1C] text-[#A1A1AA]'
                      }`}
                    >
                      {rank}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-white">{athlete.participantName}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-xs text-[#A1A1AA]">{club?.name || athlete.clubId}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-white">
                    {athlete.timeDisplay ||
                      (athlete.repsCompleted !== undefined ? `${athlete.repsCompleted} reps` : null) ||
                      (athlete.weightKg !== undefined ? `${athlete.weightKg} kg` : null) ||
                      (athlete.status === 'pending' ? <span className="text-xs text-[#71717A]">Pending</span> : 'DNF')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-red-400">
                    {athlete.pointsAwarded ? `${athlete.pointsAwarded} pts` : '-'}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {scoreState.qualificationRule?.qualificationConfigured ? (
                      athlete.qualificationStatus === 'qualified' ? (
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40">
                          QUALIFIED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-mono bg-[#171717] text-[#71717A] border border-[#292929]">
                          ELIMINATED
                        </span>
                      )
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30">
                        PENDING RULE
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
