// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Results, Tie-Breaks, Corrections & Audit
// ============================================================================

import React, { useState } from 'react';
import { Award, ShieldAlert, CheckCircle2, FileText, Download } from 'lucide-react';
import { buildCompletedResultsCsv, downloadCsvFile } from '../../../utils/exportResultsCsv';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { isLiveMode } from '../../../config/app-mode';
import { SupabaseDataService } from '../../../services/supabaseData.service';
import { ScoringService } from '../../../services/scoring.service';

interface AdminResultsPanelProps {
  onNotify: (msg: string) => void;
}

export const AdminResultsPanel: React.FC<AdminResultsPanelProps> = ({ onNotify }) => {
  const matches = useChampionshipStore((s) => s.matches);
  const auditLogs = useChampionshipStore((s) => s.auditLogs);
  const resolveKnockoutTieBreak = useChampionshipStore((s) => s.resolveKnockoutTieBreak);
  const correctMatchResult = useChampionshipStore((s) => s.correctMatchResult);
  const awardWalkoverOrWithdrawal = useChampionshipStore(
    (s) => s.awardWalkoverOrWithdrawal
  );

  // Override Result Drawer State
  const [overrideMatchId, setOverrideMatchId] = useState<string | null>(null);
  const [overrideWinnerId, setOverrideWinnerId] = useState<string>('');
  const [overrideSummary, setOverrideSummary] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [confirmCascade, setConfirmCascade] = useState(false);
  const [overrideWarning, setOverrideWarning] = useState<string | null>(null);

  const tieBreakPending = matches.filter((m) => m.requiresTieBreakApproval);
  const completedMatches = matches.filter((m) =>
    ['completed', 'walkover', 'withdrawal'].includes(m.status)
  );
  const activeMatches = matches.filter((m) =>
    ['live', 'upcoming', 'scheduled', 'paused'].includes(m.status)
  );

  const overrideTarget = overrideMatchId
    ? matches.find((m) => m.id === overrideMatchId)
    : null;

  const handleOpenOverride = (matchId: string) => {
    const m = matches.find((x) => x.id === matchId);
    if (!m) return;
    setOverrideMatchId(matchId);
    setOverrideWinnerId(m.winnerId || m.participant1.id);
    setOverrideSummary(m.score.summaryText || 'Official Admin Override Result');
    setOverrideReason('');
    setConfirmCascade(false);
    setOverrideWarning(null);
  };

  const handleSubmitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || overrideReason.trim().length < 5) return;

    if (isLiveMode()) {
      try {
        const outcome = await SupabaseDataService.correctMatchResultLive({
          matchId: overrideTarget.id,
          newWinnerId: overrideWinnerId,
          newSummary: overrideSummary,
          reason: overrideReason,
          adminApproved: confirmCascade,
        });
        if (!outcome.ok && outcome.requiresAdminReview) {
          setOverrideWarning(
            `${outcome.message} Check 'Approve Downstream Bracket Reset' below and submit again to proceed.`
          );
          return;
        }
        onNotify(`Audited result override saved in PostgreSQL for ${overrideTarget.matchNumber}.`);
        setOverrideMatchId(null);
      } catch (err: any) {
        onNotify(err?.message || 'Failed to save audited result override.');
      }
      return;
    }

    const outcome = correctMatchResult({
      matchId: overrideTarget.id,
      newWinnerId: overrideWinnerId,
      newSummary: overrideSummary,
      reason: overrideReason,
      adminApproved: confirmCascade,
    });

    if (!outcome.ok && outcome.requiresAdminReview) {
      setOverrideWarning(
        `${outcome.message} Check 'Approve Downstream Bracket Reset' below and submit again to proceed.`
      );
      return;
    }

    onNotify(`Audited result override saved for ${overrideTarget.matchNumber}.`);
    setOverrideMatchId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-condensed font-black uppercase text-white">
          Results Verification, Walkovers &amp; Audited Overrides
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Verify finalized winners, resolve knockout tie-breaks, issue walkovers, and review full championship audit logs.
        </p>
      </div>

      {/* Pending Organizer Tie-Breaks */}
      {tieBreakPending.length > 0 && (
        <div className="bg-amber-950/30 border border-amber-600/60 p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-black uppercase">
            <ShieldAlert className="w-4 h-4" />
            <span>Tie-Break Approval Required ({tieBreakPending.length})</span>
          </div>
          {tieBreakPending.map((m) => (
            <div
              key={m.id}
              className="bg-[#080808] border border-[#292929] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-bold text-white">
                  {m.matchNumber}: {m.participant1.name} vs {m.participant2.name}
                </div>
                <div className="text-[#A1A1AA]">{m.score.summaryText}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (isLiveMode()) {
                      try {
                        await SupabaseDataService.resolveTieBreakLive(
                          m.id,
                          m.participant1.id,
                          'Tie-Break / Penalties'
                        );
                        onNotify(`Approved ${m.participant1.name} in PostgreSQL.`);
                      } catch (err: any) {
                        onNotify(err?.message || 'Failed to resolve tie-break.');
                      }
                      return;
                    }
                    resolveKnockoutTieBreak(m.id, m.participant1.id, 'Tie-Break / Penalties');
                    onNotify(`Approved ${m.participant1.name} to advance.`);
                  }}
                  className="px-3 py-1.5 bg-[#FF0000] text-white font-bold uppercase"
                >
                  Advance {m.participant1.shortName}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (isLiveMode()) {
                      try {
                        await SupabaseDataService.resolveTieBreakLive(
                          m.id,
                          m.participant2.id,
                          'Tie-Break / Penalties'
                        );
                        onNotify(`Approved ${m.participant2.name} in PostgreSQL.`);
                      } catch (err: any) {
                        onNotify(err?.message || 'Failed to resolve tie-break.');
                      }
                      return;
                    }
                    resolveKnockoutTieBreak(m.id, m.participant2.id, 'Tie-Break / Penalties');
                    onNotify(`Approved ${m.participant2.name} to advance.`);
                  }}
                  className="px-3 py-1.5 bg-[#1D1D1D] border border-[#383838] text-white font-bold uppercase"
                >
                  Advance {m.participant2.shortName}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Override Form */}
      {overrideTarget && (
        <form onSubmit={handleSubmitOverride} className="bg-[#121212] border border-[#FF0000]/60 p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black uppercase text-white">
              Audited Result Correction — {overrideTarget.matchNumber}
            </h3>
            <button
              type="button"
              onClick={() => setOverrideMatchId(null)}
              className="text-[#A1A1AA] hover:text-white"
            >
              Close
            </button>
          </div>

          {overrideWarning && (
            <div className="p-3 bg-amber-950/60 border border-amber-600 text-amber-200">
              {overrideWarning}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[#A1A1AA] mb-1">Declared Winner</label>
              <select
                value={overrideWinnerId}
                onChange={(e) => setOverrideWinnerId(e.target.value)}
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              >
                <option value={overrideTarget.participant1.id}>
                  {overrideTarget.participant1.name}
                </option>
                <option value={overrideTarget.participant2.id}>
                  {overrideTarget.participant2.name}
                </option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[#A1A1AA] mb-1">Updated Final Score Text</label>
              <input
                type="text"
                required
                value={overrideSummary}
                onChange={(e) => setOverrideSummary(e.target.value)}
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[#A1A1AA] mb-1">
                Mandatory Audit Reason (min 5 chars)
              </label>
              <input
                type="text"
                required
                minLength={5}
                placeholder="e.g. Official scoring sheet recount verified by Chief Referee"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[#E2E2E2] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmCascade}
              onChange={(e) => setConfirmCascade(e.target.checked)}
            />
            <span>Approve downstream bracket reset if later knockout rounds are impacted</span>
          </label>

          <button
            type="submit"
            className="px-5 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase"
          >
            Save Audited Correction
          </button>
        </form>
      )}

      {/* Completed Results Verification Table */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <Award className="w-4 h-4 text-[#FF0000]" />
            <span>Verified Results ({completedMatches.length})</span>
          </div>
          <button
            type="button"
            disabled={completedMatches.length === 0}
            onClick={() => {
              const csv = buildCompletedResultsCsv(completedMatches);
              downloadCsvFile('sportxtreme-verified-results.csv', csv);
              onNotify(`Exported ${completedMatches.length} verified match results to CSV.`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-xs font-bold uppercase text-[#E2E2E2] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-[#FF0000]" />
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase">
                <th className="py-2 pr-3">Match</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Winner &amp; Result</th>
                <th className="py-2 text-right">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D1D1D]">
              {completedMatches.map((m) => {
                const catName =
                  DEMO_EVENT_CATEGORIES.find((c) => c.id === m.categoryId)?.name || m.categoryId;
                const winner =
                  m.winnerId === m.participant2.id ? m.participant2 : m.participant1;

                return (
                  <tr key={m.id} className="hover:bg-[#151515]">
                    <td className="py-2 pr-3 font-mono font-bold text-white">{m.matchNumber}</td>
                    <td className="py-2 pr-3 text-[#A1A1AA]">{catName}</td>
                    <td className="py-2 pr-3">
                      <span className="text-green-400 font-bold">{winner.name}</span>
                      <span className="block text-[11px] text-[#71717A]">{m.score.summaryText}</span>
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenOverride(m.id)}
                        className="px-2.5 py-1 bg-[#1B1B1B] border border-[#303030] text-[11px] text-[#E2E2E2]"
                      >
                        Correct Result
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Walkover Actions for Active Matches */}
      {activeMatches.length > 0 && (
        <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
            <CheckCircle2 className="w-4 h-4 text-[#FF0000]" />
            <span>Quick Administrative Walkover ({activeMatches.slice(0, 6).length} shown)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {activeMatches.slice(0, 6).map((m) => (
              <div
                key={m.id}
                className="bg-[#080808] border border-[#222222] p-3 flex flex-col justify-between gap-2"
              >
                <div className="font-bold text-white">
                  {m.matchNumber}: {m.participant1.name} vs {m.participant2.name}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (isLiveMode()) {
                        try {
                          await ScoringService.completeMatch(
                            m.id,
                            m.participant1.id,
                            `Walkover awarded to ${m.participant1.name}`,
                            'walkover'
                          );
                          onNotify(`Walkover awarded to ${m.participant1.name} in PostgreSQL.`);
                        } catch (err: any) {
                          onNotify(err?.message || 'Failed to record walkover.');
                        }
                        return;
                      }
                      awardWalkoverOrWithdrawal(m.id, m.participant1.id, 'walkover');
                      onNotify(`Walkover awarded to ${m.participant1.name}.`);
                    }}
                    className="px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-[11px]"
                  >
                    Walkover P1
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isLiveMode()) {
                        try {
                          await ScoringService.completeMatch(
                            m.id,
                            m.participant2.id,
                            `Walkover awarded to ${m.participant2.name}`,
                            'walkover'
                          );
                          onNotify(`Walkover awarded to ${m.participant2.name} in PostgreSQL.`);
                        } catch (err: any) {
                          onNotify(err?.message || 'Failed to record walkover.');
                        }
                        return;
                      }
                      awardWalkoverOrWithdrawal(m.id, m.participant2.id, 'walkover');
                      onNotify(`Walkover awarded to ${m.participant2.name}.`);
                    }}
                    className="px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-[11px]"
                  >
                    Walkover P2
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Audit Log Feed */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
          <FileText className="w-4 h-4 text-[#FF0000]" />
          <span>Audit Trail ({auditLogs.length} Events)</span>
        </div>
        <div className="space-y-1.5 max-h-[240px] overflow-y-auto text-xs font-mono">
          {auditLogs.slice(0, 25).map((log) => (
            <div
              key={log.id}
              className="p-2.5 bg-[#080808] border border-[#1E1E1E] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
            >
              <div>
                <span className="text-[#FF0000] font-bold mr-2">[{log.action}]</span>
                <span className="text-[#E2E2E2]">{log.summary}</span>
              </div>
              <span className="text-[10px] text-[#71717A] whitespace-nowrap">
                {log.actor} • {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
