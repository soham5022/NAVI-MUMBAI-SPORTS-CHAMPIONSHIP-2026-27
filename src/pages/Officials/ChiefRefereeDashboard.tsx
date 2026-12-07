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
} from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import {
  AuthService,
  OfficialUser,
  canManageFixtures,
  isChampionshipAdmin,
} from '../../services/auth.service';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { isLiveMode } from '../../config/app-mode';
import { BRANDING } from '../../config/branding';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { AdminMatchesPanel } from '../Admin/components/AdminMatchesPanel';

type ChiefTab = 'fixtures' | 'umpires' | 'live' | 'disputes';

export const ChiefRefereeDashboard: React.FC = () => {
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const officials = useChampionshipStore((s) => s.officials);
  const settings = useChampionshipStore((s) => s.championshipSettings);
  const addMatch = useChampionshipStore((s) => s.addMatch);
  const assignOfficialToMatch = useChampionshipStore((s) => s.assignOfficialToMatch);

  const [currentUser, setCurrentUser] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [activeTab, setActiveTab] = useState<ChiefTab>('fixtures');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Create Match Modal
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizSportId, setWizSportId] = useState(DEMO_SPORTS[0]?.id || 'badminton');
  const [wizCategoryId, setWizCategoryId] = useState('');
  const [wizRound, setWizRound] = useState('Round of 16');
  const [wizVenueId, setWizVenueId] = useState(DEMO_VENUES[0]?.id || 'venue-asa-airoli');
  const [wizCourt, setWizCourt] = useState('Court 1');
  const [wizDate, setWizDate] = useState('2026-12-11T10:00');
  const [wizP1Name, setWizP1Name] = useState('');
  const [wizP1Club, setWizP1Club] = useState('asa');
  const [wizP2Name, setWizP2Name] = useState('');
  const [wizP2Club, setWizP2Club] = useState('nmsa');
  const [wizOfficialId, setWizOfficialId] = useState('');
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Dispute state
  const [disputeMatchId, setDisputeMatchId] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setCurrentUser(next));
    return unsub;
  }, []);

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

  const activeUmpires = officials.filter(
    (o) =>
      o.isActive !== false &&
      o.role !== 'super_admin' &&
      o.role !== 'admin'
  );
  const eligibleUmpires = activeUmpires.filter(
    (o) => !isLiveMode() || !o.assignedSportIds?.length || o.assignedSportIds.includes(wizSportId)
  );
  const dropdownUmpires = eligibleUmpires.length > 0 ? eligibleUmpires : activeUmpires;
  const resolvedWizOfficialId = dropdownUmpires.some((o) => o.id === wizOfficialId)
    ? wizOfficialId
    : dropdownUmpires[0]?.id || '';
  const availableCategories = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === wizSportId);

  const liveMatches = matches.filter((m) => m.status === 'live');
  const completedMatches = matches.filter((m) =>
    ['completed', 'walkover', 'withdrawal'].includes(m.status)
  );

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError(null);
    const cat =
      DEMO_EVENT_CATEGORIES.find((c) => c.id === wizCategoryId) || availableCategories[0];
    const sport = DEMO_SPORTS.find((s) => s.id === wizSportId);
    const newMatchId = `mat-${wizSportId}-${Date.now().toString().slice(-4)}`;
    const matchNumber = `M-${sport?.code || 'SPT'}-${Math.floor(10 + Math.random() * 90)}`;
    const p1Id = `ply-${Date.now()}-1`;
    const p2Id = `ply-${Date.now()}-2`;
    const isTeamSport =
      wizSportId === 'football' || wizSportId.includes('cricket') || cat?.type === 'team';
    const initialScoreState = ScoringEngine.getInitialState(wizSportId, { p1Id, p2Id });

    if (isLiveMode()) {
      setSubmitting(true);
      try {
        const created = await SupabaseDataService.createMatchLive({
          matchNumber,
          sportId: wizSportId,
          categoryId: cat?.id || 'cat-badm-01',
          round: wizRound,
          venueId: wizVenueId,
          courtNumber: wizCourt,
          scheduledTime: wizDate,
          scoringType: sport?.scoringType || wizSportId,
          participant1: {
            id: p1Id,
            name: wizP1Name || 'Participant 1',
            clubId: wizP1Club,
            isTeam: isTeamSport,
          },
          participant2: {
            id: p2Id,
            name: wizP2Name || 'Participant 2',
            clubId: wizP2Club,
            isTeam: isTeamSport,
          },
          initialScoreState,
          assignedOfficialId: resolvedWizOfficialId || undefined,
        });
        setWizardOpen(false);
        setWizP1Name('');
        setWizP2Name('');
        notify(`Created ${created.matchCode} and assigned official in PostgreSQL.`);
      } catch (err: any) {
        const msg = err?.message || 'Failed to create match in PostgreSQL.';
        setWizardError(msg);
        notify(msg, 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    addMatch({
      id: newMatchId,
      matchNumber,
      sportId: wizSportId,
      categoryId: cat?.id || 'cat-gen',
      round: wizRound,
      venueId: wizVenueId,
      courtCourtNumber: wizCourt,
      scheduledTime: wizDate,
      status: 'upcoming',
      isFeatured: false,
      featuredRank: null,
      assignedOfficialId: resolvedWizOfficialId,
      participant1: {
        id: p1Id,
        name: wizP1Name || 'Participant 1',
        shortName: wizP1Name ? wizP1Name.split(' ')[0] : 'P1',
        clubId: wizP1Club,
        isTeam: isTeamSport,
      },
      participant2: {
        id: p2Id,
        name: wizP2Name || 'Participant 2',
        shortName: wizP2Name ? wizP2Name.split(' ')[0] : 'P2',
        clubId: wizP2Club,
        isTeam: isTeamSport,
      },
      score: { type: sport?.type || 'racquet', summaryText: `Scheduled • ${wizCourt}` },
      scoreState: initialScoreState,
      scoreHistory: [],
      lastUpdated: 'Just created',
    });
    if (resolvedWizOfficialId) {
      assignOfficialToMatch(newMatchId, resolvedWizOfficialId, currentUser!.name);
    }
    setWizardOpen(false);
    setWizP1Name('');
    setWizP2Name('');
    notify(`Created ${matchNumber}.`);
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
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setWizardError(null);
                  setWizardOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                Create Match
              </button>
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
          <AdminMatchesPanel onOpenWizard={() => setWizardOpen(true)} onNotify={notify} />
        )}

        {activeTab === 'umpires' && (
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
                    <th className="py-2 pr-3">Active Matches</th>
                    <th className="py-2">Availability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D1D]">
                  {activeUmpires.map((off) => {
                    const activeAssigned = matches.filter(
                      (m) =>
                        m.assignedOfficialId === off.id &&
                        ['live', 'upcoming', 'scheduled', 'ready', 'paused'].includes(m.status)
                    );
                    const onCourtNow = activeAssigned.some((m) => m.status === 'live');
                    return (
                      <tr key={off.id}>
                        <td className="py-2.5 pr-3 font-bold text-white">{off.name}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#E2E2E2] uppercase">{off.role}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#A1A1AA]">
                          {(off.assignedSportIds || []).join(', ') || 'Unscoped'}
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
                {matches.map((m) => (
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

      {wizardOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111111] border border-[#292929] max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#222222] pb-3">
              <h3 className="text-xl font-condensed font-black uppercase text-white">
                Create &amp; Schedule Match (Head Umpire)
              </h3>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="text-[#71717A] hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateMatch} className="space-y-4 text-xs">
              {wizardError && (
                <div className="p-3 bg-red-950/80 border border-red-600 text-red-200 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#FF0000]" />
                  <span>{wizardError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Sport</label>
                  <select
                    value={wizSportId}
                    onChange={(e) => {
                      setWizSportId(e.target.value);
                      const first = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === e.target.value);
                      setWizCategoryId(first?.id || '');
                    }}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  >
                    {DEMO_SPORTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Category</label>
                  <select
                    value={wizCategoryId || availableCategories[0]?.id}
                    onChange={(e) => setWizCategoryId(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  >
                    {availableCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Participant 1</label>
                  <input
                    type="text"
                    value={wizP1Name}
                    onChange={(e) => setWizP1Name(e.target.value)}
                    placeholder="Participant 1"
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white mb-2"
                    required
                  />
                  <select
                    value={wizP1Club}
                    onChange={(e) => setWizP1Club(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-1.5 text-white"
                  >
                    {DEMO_CLUBS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Participant 2</label>
                  <input
                    type="text"
                    value={wizP2Name}
                    onChange={(e) => setWizP2Name(e.target.value)}
                    placeholder="Participant 2"
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white mb-2"
                    required
                  />
                  <select
                    value={wizP2Club}
                    onChange={(e) => setWizP2Club(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-1.5 text-white"
                  >
                    {DEMO_CLUBS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Venue</label>
                  <select
                    value={wizVenueId}
                    onChange={(e) => setWizVenueId(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  >
                    {DEMO_VENUES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Court / Pitch</label>
                  <input
                    type="text"
                    value={wizCourt}
                    onChange={(e) => setWizCourt(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Scheduled Time</label>
                  <input
                    type="datetime-local"
                    value={wizDate}
                    onChange={(e) => setWizDate(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Assign Umpire</label>
                  <select
                    value={resolvedWizOfficialId}
                    onChange={(e) => setWizOfficialId(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  >
                    {dropdownUmpires.length === 0 && <option value="">Unassigned</option>}
                    {dropdownUmpires.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#222222]">
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  className="px-4 py-2 bg-[#1C1C1C] text-[#A1A1AA] font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create & Assign Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
