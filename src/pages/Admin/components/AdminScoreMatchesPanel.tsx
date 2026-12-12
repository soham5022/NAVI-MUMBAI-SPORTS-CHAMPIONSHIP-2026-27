// ============================================================================
// SPORTXTREME EVENTS — Multi-Device Admin Direct Score Matches Interface
// Simplified mobile-friendly hub for simultaneous Admin scoring across devices
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Laptop,
  Play,
  PlusCircle,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { AuthService } from '../../../services/auth.service';
import { ScoringService } from '../../../services/scoring.service';
import { SupabaseDataService } from '../../../services/supabaseData.service';
import { isLiveMode } from '../../../config/app-mode';
import { DEMO_SPORTS } from '../../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { DEMO_VENUES } from '../../../data/venues';
import { formatChampionshipDateTime } from '../../../utils/championshipDateTime';
import { classifyMatchBucket } from '../../../utils/officialEligibility';
import { Match } from '../../../types';

interface AdminScoreMatchesPanelProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenWizard: () => void;
}

export const AdminScoreMatchesPanel: React.FC<AdminScoreMatchesPanelProps> = ({
  onNotify,
  onOpenWizard,
}) => {
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const officials = useChampionshipStore((s) => s.officials);

  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('all');
  const [bucketFilter, setBucketFilter] = useState<'all' | 'live' | 'upcoming' | 'admin_managed'>('all');
  const [busyMatchId, setBusyMatchId] = useState<string | null>(null);
  const [completingMatchId, setCompletingMatchId] = useState<string | null>(null);
  const [winnerSelection, setWinnerSelection] = useState<string>('');
  const [syncing, setSyncing] = useState(false);

  const deviceSessionId = AuthService.getDeviceSessionId();
  const currentUser = AuthService.getCurrentOfficial();

  const activeMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return matches
      .filter((m) => {
        const bucket = classifyMatchBucket(m.status);
        if (bucket !== 'live' && bucket !== 'upcoming') return false;
        if (bucketFilter === 'live' && bucket !== 'live') return false;
        if (bucketFilter === 'upcoming' && bucket !== 'upcoming') return false;
        if (
          bucketFilter === 'admin_managed' &&
          Boolean(m.assignedOfficialId) &&
          m.scoringMode !== 'admin_direct'
        ) {
          return false;
        }
        if (sportFilter !== 'all' && m.sportId !== sportFilter) return false;
        if (!query) return true;
        const sportName = DEMO_SPORTS.find((s) => s.id === m.sportId)?.name || m.sportId;
        const catName = DEMO_EVENT_CATEGORIES.find((c) => c.id === m.categoryId)?.name || '';
        const venueName = DEMO_VENUES.find((v) => v.id === m.venueId)?.name || m.venueId;
        return [
          m.matchNumber,
          sportName,
          catName,
          venueName,
          m.courtCourtNumber || '',
          m.participant1.name,
          m.participant2.name,
        ].some((val) => val.toLowerCase().includes(query));
      })
      .sort((a, b) => {
        const aLive = classifyMatchBucket(a.status) === 'live' ? 0 : 1;
        const bLive = classifyMatchBucket(b.status) === 'live' ? 0 : 1;
        if (aLive !== bLive) return aLive - bLive;
        return new Date(a.scheduledTime || 0).getTime() - new Date(b.scheduledTime || 0).getTime();
      });
  }, [matches, searchQuery, sportFilter, bucketFilter]);

  const liveCount = useMemo(
    () => matches.filter((m) => classifyMatchBucket(m.status) === 'live').length,
    [matches]
  );
  const upcomingCount = useMemo(
    () => matches.filter((m) => classifyMatchBucket(m.status) === 'upcoming').length,
    [matches]
  );

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      if (isLiveMode()) {
        await SupabaseDataService.bootstrapLiveChampionship();
      }
      onNotify('Live & Upcoming match queues synced.', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Failed to refresh matches.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleStartMatch = async (match: Match, openScorer: boolean = false) => {
    setBusyMatchId(match.id);
    try {
      await ScoringService.startMatch(match.id);
      onNotify(`Started ${match.matchNumber} — ready for live scoring on ${deviceSessionId}.`, 'success');
      if (openScorer) {
        navigate(`/officials/matches/${match.id}`);
      }
    } catch (err: any) {
      onNotify(err?.message || `Unable to start ${match.matchNumber}.`, 'error');
    } finally {
      setBusyMatchId(null);
    }
  };

  const handleOpenCompletePrompt = (match: Match) => {
    setCompletingMatchId(match.id);
    setWinnerSelection(match.participant1.id);
  };

  const handleConfirmComplete = async (match: Match) => {
    if (!winnerSelection) return;
    setBusyMatchId(match.id);
    try {
      const winnerName =
        winnerSelection === match.participant2.id ? match.participant2.name : match.participant1.name;
      const summary = `${winnerName} wins (${match.score?.summaryText || 'Match Completed'})`;
      await ScoringService.completeMatch(match.id, winnerSelection, summary, 'normal');
      setCompletingMatchId(null);
      onNotify(`Completed ${match.matchNumber}: ${winnerName} declared winner.`, 'success');
    } catch (err: any) {
      onNotify(err?.message || `Unable to complete ${match.matchNumber}.`, 'error');
    } finally {
      setBusyMatchId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="px-2 py-0.5 bg-[#FF0000] text-white font-bold uppercase flex items-center gap-1">
              <Radio className="w-3 h-3" /> Multi-Device Admin Scoring
            </span>
            <span className="px-2 py-0.5 bg-[#191919] border border-[#303030] text-[#E2E2E2] inline-flex items-center gap-1">
              <Laptop className="w-3 h-3 text-[#FF0000]" /> Session: {deviceSessionId}
            </span>
            {currentUser && (
              <span className="text-[#A1A1AA]">Acting: {currentUser.name}</span>
            )}
          </div>
          <h2 className="text-xl font-condensed font-black uppercase text-white">
            SCORE MATCHES — ALL 14 SPORTS
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Score different Live or Upcoming matches concurrently across devices using Realtime version checks ({liveCount} Live • {upcomingCount} Upcoming).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] bg-[#181818] hover:bg-[#222222] border border-[#303030] text-xs font-bold uppercase text-white disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#FF0000] ${syncing ? 'animate-spin' : ''}`} />
            Sync
          </button>
          <button
            type="button"
            onClick={onOpenWizard}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-xs font-black uppercase text-white tracking-wider"
          >
            <PlusCircle className="w-4 h-4" />
            New Direct Match
          </button>
        </div>
      </div>

      {/* Mobile-Friendly Search & Filters */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search match ID, player/team, sport, venue or court..."
              aria-label="Search matches to score"
              className="w-full bg-[#171717] border border-[#2D2D2D] pl-9 pr-3 py-2.5 text-sm text-white min-h-[44px]"
            />
          </div>
          <div className="md:col-span-5">
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter score matches by sport"
              className="w-full bg-[#171717] border border-[#2D2D2D] px-3 py-2.5 text-sm text-white min-h-[44px]"
            >
              <option value="all">All 14 Sports ({liveCount + upcomingCount})</option>
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `All Active (${liveCount + upcomingCount})` },
              { id: 'live', label: `Live Now (${liveCount})` },
              { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
              { id: 'admin_managed', label: 'Admin Managed Only' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setBucketFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-bold uppercase border transition-colors ${
                bucketFilter === f.id
                  ? 'bg-[#FF0000] border-[#FF0000] text-white'
                  : 'bg-[#171717] border-[#2C2C2C] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Match Cards Grid */}
      {activeMatches.length === 0 ? (
        <div className="bg-[#0F0F0F] border border-[#292929] p-8 text-center space-y-3">
          <Trophy className="w-8 h-8 text-[#71717A] mx-auto" />
          <div className="text-base font-bold text-white uppercase">
            No Live or Upcoming Matches Match Current Filters
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Use <strong>New Direct Match</strong> above to create an Admin Managed match and start scoring immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeMatches.map((match) => {
            const sportName = DEMO_SPORTS.find((s) => s.id === match.sportId)?.name || match.sportId;
            const catName =
              DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId)?.name || match.categoryId;
            const venueName =
              DEMO_VENUES.find((v) => v.id === match.venueId)?.name || match.venueId;
            const bucket = classifyMatchBucket(match.status);
            const isLive = bucket === 'live';
            const isAdminManaged = !match.assignedOfficialId || match.scoringMode === 'admin_direct';
            const assignedOfficial = !isAdminManaged
              ? officials.find((o) => o.id === match.assignedOfficialId)
              : undefined;
            const busy = busyMatchId === match.id;
            const confirmingComplete = completingMatchId === match.id;

            return (
              <div
                key={match.id}
                className={`bg-[#0F0F0F] border p-4 sm:p-5 space-y-3.5 ${
                  isLive ? 'border-[#FF0000]/70' : 'border-[#292929]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="text-[#FF0000] font-bold">{match.matchNumber}</span>
                    <span className="text-white font-bold uppercase">{sportName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isAdminManaged ? (
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-amber-950/70 border border-amber-700/70 text-amber-300 font-bold inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Admin Managed
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[#1B1B1B] border border-[#303030] text-[#A1A1AA]">
                        {assignedOfficial?.name || 'Assigned Umpire'}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono uppercase font-bold ${
                        isLive
                          ? 'bg-[#FF0000] text-white'
                          : 'bg-[#1D1D1D] text-[#E2E2E2] border border-[#333333]'
                      }`}
                    >
                      {match.status}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#A1A1AA]">{catName} • {match.round}</div>
                  <div className="text-base sm:text-lg font-black text-white mt-0.5">
                    {match.participant1.name} <span className="text-[#71717A] font-normal">vs</span>{' '}
                    {match.participant2.name}
                  </div>
                  <div className="text-xs font-mono text-[#E2E2E2] mt-1">
                    {match.score?.summaryText || 'Ready for Scoring'}
                  </div>
                  <div className="text-[11px] font-mono text-[#71717A] mt-1">
                    {venueName} {match.courtCourtNumber ? `• ${match.courtCourtNumber}` : ''} •{' '}
                    {formatChampionshipDateTime(match.scheduledTime)}
                  </div>
                </div>

                {confirmingComplete ? (
                  <div className="p-3 bg-[#161616] border border-[#333333] space-y-2.5 text-xs">
                    <div className="font-bold uppercase text-white">
                      Confirm Final Winner ({match.matchNumber})
                    </div>
                    <select
                      aria-label={`Select winner for ${match.matchNumber}`}
                      value={winnerSelection}
                      onChange={(e) => setWinnerSelection(e.target.value)}
                      className="w-full bg-[#0A0A0A] border border-[#303030] px-3 py-2 text-white min-h-[40px]"
                    >
                      <option value={match.participant1.id}>{match.participant1.name}</option>
                      <option value={match.participant2.id}>{match.participant2.name}</option>
                    </select>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConfirmComplete(match)}
                        className="px-3.5 py-2 min-h-[40px] bg-green-700 hover:bg-green-600 text-white font-black uppercase"
                      >
                        {busy ? 'Completing...' : 'Confirm & Lock Result'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompletingMatchId(null)}
                        className="px-3 py-2 min-h-[40px] bg-[#222222] text-[#A1A1AA] font-bold uppercase"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#222222] text-xs font-bold uppercase">
                    {!isLive ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStartMatch(match, true)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 disabled:opacity-50 text-white font-black"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {busy ? 'Starting...' : 'Start Match'}
                      </button>
                    ) : (
                      <Link
                        to={`/officials/matches/${match.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-white font-black"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        Update Score
                      </Link>
                    )}

                    <Link
                      to={`/officials/matches/${match.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#1B1B1B] hover:bg-[#252525] border border-[#333333] text-white"
                    >
                      {!isLive ? 'Update Score' : 'Scoring Console'}
                    </Link>

                    <Link
                      to={`/matches/${match.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#161616] hover:bg-[#202020] border border-[#2D2D2D] text-[#E2E2E2]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Scoreboard
                    </Link>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleOpenCompletePrompt(match)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-green-950/60 hover:bg-green-900/70 border border-green-700/70 text-green-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Complete Match
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
