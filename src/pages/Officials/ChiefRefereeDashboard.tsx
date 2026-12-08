// ============================================================================
// SPORTXTREME EVENTS — Head Umpire / Chief Referee Dashboard (/chief-referee)
// Fixture creation, scheduling, umpire assignments, availability & dispute review.
// Explicitly excludes Admin-only settings, ownership, and un-assigned scoring.
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Calendar,
  Users,
  Radio,
  Flag,
  PlusCircle,
  LogOut,
  Lock,
  CheckCircle,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import {
  AuthService,
  OfficialUser,
  canChiefRefereeManageSport,
  canManageFixtures,
  isChampionshipAdmin,
  isChiefReferee,
} from '../../services/auth.service';
import { DEMO_SPORTS } from '../../data/sports';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { isLiveMode } from '../../config/app-mode';
import { BRANDING } from '../../config/branding';
import { AdminMatchesPanel } from '../Admin/components/AdminMatchesPanel';
import { AdminUmpiresPanel } from '../Admin/components/AdminUmpiresPanel';
import { QuickMatchModal } from '../../components/match/QuickMatchModal';
import { classifyMatchBucket, ELIGIBLE_MATCH_OFFICIAL_ROLES } from '../../utils/officialEligibility';

type ChiefTab = 'fixtures' | 'umpires' | 'live' | 'disputes';

export const ChiefRefereeDashboard: React.FC = () => {
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const officials = useChampionshipStore((s) => s.officials);
  const headUmpireTeamAssignments = useChampionshipStore((s) => s.headUmpireTeamAssignments);
  const settings = useChampionshipStore((s) => s.championshipSettings);

  const [currentUser, setCurrentUser] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [activeTab, setActiveTab] = useState<ChiefTab>('fixtures');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Dispute state
  const [disputeMatchId, setDisputeMatchId] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setCurrentUser(next));
    if (isLiveMode() && officials.length === 0) {
      void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
    }
    return unsub;
  }, [officials.length]);

  const notify = (msg: string, explicitType?: 'success' | 'error') => {
    const isErr =
      explicitType === 'error' ||
      /fail|error|invalid|unauthorized|denied|unable|cannot|missing/i.test(msg);
    setToast({ message: msg, type: isErr ? 'error' : 'success' });
    setTimeout(() => setToast(null), 5000);
  };

  if (!canManageFixtures(currentUser)) {
    return (
      <div className="min-h-[80vh] bg-[#080808] text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#111111] border border-[#FF0000]/50 p-8 space-y-5 text-center">
          <div className="w-14 h-14 bg-[#FF0000]/15 border border-[#FF0000]/40 mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7 text-[#FF0000]" />
          </div>
          <h1 className="text-3xl font-condensed font-black uppercase">
            HEAD UMPIRE ACCESS RESTRICTED
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            {currentUser
              ? `Signed in as ${currentUser.name} (${currentUser.role}). Head Umpire / Chief Referee or Admin credentials are required.`
              : 'Sign in with Head Umpire / Chief Referee credentials to manage fixtures and umpire assignments.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/officials"
              className="px-5 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
            >
              Sign In via Officials Portal
            </Link>
            <Link
              to="/championship"
              className="px-5 py-3 bg-[#1A1A1A] border border-[#333333] text-[#E2E2E2] text-xs font-bold uppercase"
            >
              Public Championship
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isScopedChief =
    Boolean(currentUser) && !isChampionshipAdmin(currentUser) && isChiefReferee(currentUser);
  const allowedSportIds = isScopedChief ? currentUser?.assignedSportIds || [] : undefined;

  const scopedMatches = isScopedChief
    ? matches.filter((m) => canChiefRefereeManageSport(currentUser, m.sportId))
    : matches;

  const activeUmpires = officials.filter((o) => {
    if (o.isActive === false || !ELIGIBLE_MATCH_OFFICIAL_ROLES.has(o.role)) return false;
    if (!isScopedChief) return true;
    return (o.assignedSportIds || []).some((sid) => (allowedSportIds || []).includes(sid));
  });

  const liveMatches = scopedMatches.filter((m) => classifyMatchBucket(m.status) === 'live');
  const completedMatches = scopedMatches.filter((m) => classifyMatchBucket(m.status) === 'completed');

  const getSupervisedSportsForUmpire = (umpire: OfficialUser): string[] => {
    if (!currentUser) return [];
    const fromLinks = headUmpireTeamAssignments
      .filter(
        (l) =>
          l.isActive &&
          l.headUmpireUserId === currentUser.id &&
          l.umpireUserId === umpire.id &&
          (!allowedSportIds || allowedSportIds.includes(l.sportId))
      )
      .map((l) => l.sportId);
    const fromProfile = Object.entries(umpire.reportingHeadUmpireBySport || {})
      .filter(
        ([sid, headId]) =>
          headId === currentUser.id && (!allowedSportIds || allowedSportIds.includes(sid))
      )
      .map(([sid]) => sid);
    return Array.from(new Set([...fromLinks, ...fromProfile]));
  };

  const handleManualSync = async () => {
    if (!isLiveMode()) return;
    setSyncing(true);
    try {
      await SupabaseDataService.bootstrapLiveChampionship();
      notify('Synced latest live championship data from PostgreSQL.');
    } catch (err: any) {
      notify(err?.message || 'Failed to sync with PostgreSQL.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleReportDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeMatchId || !disputeReason.trim()) return;
    if (isLiveMode()) {
      try {
        await SupabaseDataService.reportMatchDisputeLive(disputeMatchId, disputeReason.trim());
        notify('Dispute flagged for Championship Admin review in PostgreSQL.');
        setDisputeReason('');
        setDisputeMatchId('');
      } catch (err: any) {
        notify(err?.message || 'Failed to report dispute.', 'error');
      }
      return;
    }
    notify(`Dispute recorded locally for match ${disputeMatchId}: ${disputeReason.trim()}`);
    setDisputeReason('');
  };

  const handleSignOut = async () => {
    await AuthService.logout();
    navigate('/officials');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] pb-20">
      <div className="bg-[#0F0F0F] border-b border-[#222222]">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={BRANDING.assets.logo}
                alt="SPORTXTREME EVENTS"
                className="h-10 md:h-12 object-contain"
              />
              <div className="border-l border-[#262626] pl-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#FF0000]/20 text-[#FF0000] text-[11px] font-bold font-mono tracking-wider border border-[#FF0000]/40 uppercase">
                    HEAD UMPIRE / CHIEF REFEREE
                  </span>
                  <span className="text-xs text-[#71717A] font-mono">
                    {currentUser?.name} • {isLiveMode() ? 'LIVE SUPABASE' : 'DEMO WORKSPACE'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-condensed font-black uppercase tracking-tight text-white mt-0.5">
                  {settings.name}
                </h1>
                {isScopedChief && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">
                      Authorized Sports:
                    </span>
                    {(allowedSportIds || []).length === 0 ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-950/70 border border-amber-700 text-amber-300">
                        None assigned — contact Admin
                      </span>
                    ) : (
                      (allowedSportIds || []).map((sid) => {
                        const sName = DEMO_SPORTS.find((s) => s.id === sid)?.name || sid;
                        return (
                          <span
                            key={sid}
                            className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#FF0000]/15 border border-[#FF0000]/50 text-white"
                          >
                            {sName}
                          </span>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                + QUICK CREATE MATCH
              </button>
              {isLiveMode() && (
                <button
                  type="button"
                  onClick={() => void handleManualSync()}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-xs font-bold uppercase text-[#E2E2E2] disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#FF0000] ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
                </button>
              )}
              {isChampionshipAdmin(currentUser) && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-xs font-bold uppercase text-[#E2E2E2]"
                >
                  Admin Console
                </Link>
              )}
              <Link
                to="/championship"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-xs font-bold uppercase text-[#E2E2E2]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Public View
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#303030] text-xs font-bold uppercase text-[#A1A1AA] hover:text-white"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-6 space-y-6">
        {toast && (
          <div
            className={`p-3.5 border text-xs font-bold flex items-center gap-2 ${
              toast.type === 'error'
                ? 'bg-red-950/80 border-red-600 text-red-200'
                : 'bg-green-950/70 border-green-600 text-green-200'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#FF0000]" />
            ) : (
              <CheckCircle className="w-4 h-4 text-green-400" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-[#222222] pb-3">
          {[
            { id: 'fixtures', label: 'Fixtures, Brackets & Assignments', icon: Calendar },
            { id: 'umpires', label: `Umpire Availability (${activeUmpires.length})`, icon: Users },
            { id: 'live', label: `Live Matches Monitor (${liveMatches.length})`, icon: Radio },
            { id: 'disputes', label: 'Review Results & Report Disputes', icon: Flag },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ChiefTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase border ${
                  active
                    ? 'bg-[#FF0000] border-[#FF0000] text-white'
                    : 'bg-[#121212] border-[#292929] text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'fixtures' && (
          <AdminMatchesPanel
            onOpenWizard={() => setWizardOpen(true)}
            onNotify={notify}
            allowedSportIds={allowedSportIds}
          />
        )}

        {activeTab === 'umpires' && (
          <div className="space-y-4">
            <AdminUmpiresPanel
              onNotify={notify}
              headUmpireMode
              scopedSportIds={allowedSportIds}
            />
            <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
              <Shield className="w-4 h-4 text-[#FF0000]" />
              <span>Certified Umpire Roster &amp; Court Availability</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase">
                    <th className="py-2 pr-3">Official</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Sport Scope</th>
                    <th className="py-2 pr-3">Reporting Team</th>
                    <th className="py-2 pr-3">Active Matches</th>
                    <th className="py-2">Availability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D1D]">
                  {activeUmpires.map((off) => {
                    const activeAssigned = scopedMatches.filter(
                      (m) =>
                        m.assignedOfficialId === off.id &&
                        ['live', 'upcoming', 'scheduled', 'ready', 'paused'].includes(m.status)
                    );
                    const onCourtNow = activeAssigned.some((m) => m.status === 'live');
                    const supervisedSports = getSupervisedSportsForUmpire(off);
                    return (
                      <tr key={off.id}>
                        <td className="py-2.5 pr-3 font-bold text-white">{off.name}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E2E2E2] uppercase">{off.role}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#A1A1AA]">
                          {(off.assignedSportIds || []).join(', ') || 'Unscoped'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {supervisedSports.length > 0 ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#FF0000]/15 border border-[#FF0000]/50 text-white">
                              Direct Report ({supervisedSports.join(', ')})
                            </span>
                          ) : (
                            <span className="text-zinc-500">Sport Pool</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-white">{activeAssigned.length}</td>
                        <td className="py-2.5 font-mono">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                              onCourtNow
                                ? 'bg-amber-950/70 text-amber-300 border border-amber-600/50'
                                : 'bg-green-950/70 text-green-300 border border-green-600/50'
                            }`}
                          >
                            {onCourtNow ? 'On Court (Live)' : 'Available'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </div>
          </div>
        )}

        {activeTab === 'live' && (
          <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
            <h3 className="text-sm font-black uppercase text-white">
              Live Matches Monitor ({liveMatches.length})
            </h3>
            {liveMatches.length === 0 ? (
              <p className="text-xs text-[#71717A] font-mono">No matches currently live.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {liveMatches.map((m) => (
                  <div key={m.id} className="p-4 bg-[#080808] border border-[#292929] space-y-1">
                    <div className="flex justify-between font-mono text-[#FF0000] font-bold">
                      <span>{m.matchNumber}</span>
                      <span>{m.round}</span>
                    </div>
                    <div className="font-bold text-white">
                      {m.participant1.name} vs {m.participant2.name}
                    </div>
                    <div className="text-[#A1A1AA] font-mono">
                      Score: {m.score?.summaryText || 'Live'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'disputes' && (
          <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-4 text-xs">
            <h3 className="text-sm font-black uppercase text-white">
              Review Completed Results &amp; Flag Disputes for Admin
            </h3>
            <form onSubmit={handleReportDispute} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={disputeMatchId}
                onChange={(e) => setDisputeMatchId(e.target.value)}
                className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                required
              >
                <option value="">Select match to review/flag...</option>
                {scopedMatches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.matchNumber} — {m.participant1.name} vs {m.participant2.name} ({m.status})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Dispute / scoring discrepancy reason..."
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase"
              >
                Flag Dispute for Admin
              </button>
            </form>

            <div className="space-y-1.5 pt-2">
              {completedMatches.map((m) => (
                <div
                  key={m.id}
                  className="p-3 bg-[#080808] border border-[#242424] flex flex-wrap justify-between gap-2"
                >
                  <div>
                    <span className="font-mono text-[#FF0000] font-bold mr-2">{m.matchNumber}</span>
                    <span className="text-white font-bold">
                      {m.participant1.name} vs {m.participant2.name}
                    </span>
                    <span className="text-[#A1A1AA] ml-2 font-mono">
                      ({m.score?.summaryText || m.resultType})
                    </span>
                  </div>
                  {m.requiresAdminReview && (
                    <span className="px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-600/50 font-mono text-[10px] uppercase">
                      Dispute Flagged: {m.adminReviewReason}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <QuickMatchModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onNotify={notify}
        canFeature={isChampionshipAdmin(currentUser)}
        allowedSportIds={allowedSportIds}
      />
    </div>
  );
};
