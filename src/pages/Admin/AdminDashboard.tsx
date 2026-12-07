// ============================================================================
// SPORTXTREME EVENTS — Master Admin Operations Suite (/admin)
// Complete 14-Sport, 113-Category Tournament Control Center
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Trophy,
  Settings,
  PlusCircle,
  CheckCircle,
  UserCheck,
  ExternalLink,
  Lock,
  ShieldAlert,
  LogOut,
  PlayCircle,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { AuthService, DEMO_OFFICIALS, OfficialUser, isChampionshipAdmin } from '../../services/auth.service';
import { FeaturedService } from '../../services/featured.service';
import { BRANDING } from '../../config/branding';
import { isDemoToolsAllowed, isLiveMode } from '../../config/app-mode';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { AdminFeaturedPanel } from './components/AdminFeaturedPanel';
import { AdminMatchesPanel } from './components/AdminMatchesPanel';
import { AdminSportsPanel } from './components/AdminSportsPanel';
import { AdminPlayersPanel } from './components/AdminPlayersPanel';
import { AdminUmpiresPanel } from './components/AdminUmpiresPanel';
import { AdminResultsPanel } from './components/AdminResultsPanel';
import { AdminSettingsPanel } from './components/AdminSettingsPanel';

type AdminTab =
  | 'overview'
  | 'featured'
  | 'matches'
  | 'sports'
  | 'participants'
  | 'officials'
  | 'results'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const players = useChampionshipStore((s) => s.players);
  const officials = useChampionshipStore((s) => s.officials);
  const auditLogs = useChampionshipStore((s) => s.auditLogs);
  const settings = useChampionshipStore((s) => s.championshipSettings);
  const addMatch = useChampionshipStore((s) => s.addMatch);
  const assignOfficialToMatch = useChampionshipStore((s) => s.assignOfficialToMatch);

  const [currentUser, setCurrentUser] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [adminToast, setAdminToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Match Creation Wizard State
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
  const [wizFeatured, setWizFeatured] = useState(false);
  const [wizardSuccess, setWizardSuccess] = useState(false);
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [wizardSubmitting, setWizardSubmitting] = useState(false);

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setCurrentUser(next));
    return unsub;
  }, []);

  const notify = (msg: string, explicitType?: 'success' | 'error') => {
    const inferredError =
      explicitType === 'error' ||
      /fail|error|invalid|unauthorized|denied|unable|cannot|missing|exception|violat/i.test(msg);
    setAdminToast({ message: msg, type: inferredError ? 'error' : 'success' });
    setTimeout(() => setAdminToast(null), 5000);
  };

  // Master Admin / SPORTXTREME Admin Authorization Check
  const isSuperAdmin = isChampionshipAdmin(currentUser);
  const liveMode = isLiveMode();

  if (!isSuperAdmin) {
    const superAdminDemoAccount =
      officials.find((o) => o.role === 'super_admin') ||
      DEMO_OFFICIALS.find((o) => o.role === 'super_admin')!;

    return (
      <div className="min-h-[80vh] bg-[#080808] text-[#F5F5F5] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#0F0F0F] border border-[#292929] p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#FF0000]">
            {currentUser ? <ShieldAlert className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest">
                RESTRICTED TOURNAMENT OPERATIONS
              </div>
              <h1 className="text-2xl font-condensed font-black uppercase text-white">
                Master Admin Authentication Required
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#A1A1AA]">
            {currentUser
              ? `Signed in as ${currentUser.name} (${currentUser.role}). Only designated Master Admin accounts can access /admin governance tools.`
              : !liveMode && !isDemoToolsAllowed()
              ? 'Public Pre-Supabase Deployment: Master Admin governance requires authenticated Supabase configuration. Public demo shortcuts are disabled on public deployments.'
              : 'Sign in with Master Admin credentials to configure categories, officials, brackets, players, and audited overrides.'}
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/officials"
              className="px-5 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
            >
              Sign In on Officials Portal
            </Link>
            {!liveMode && isDemoToolsAllowed() && (
              <button
                type="button"
                onClick={() => {
                  AuthService.setActiveOfficial(superAdminDemoAccount);
                  setCurrentUser(superAdminDemoAccount);
                }}
                className="px-5 py-3 bg-[#1B1B1B] hover:bg-[#262626] border border-[#383838] text-white text-xs font-bold uppercase tracking-wider"
              >
                Demo: Enter as Master Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const liveMatches = matches.filter((m) => m.status === 'live');
  const upcomingMatches = matches.filter((m) =>
    ['upcoming', 'scheduled', 'ready', 'paused'].includes(m.status)
  );
  const completedMatches = matches.filter((m) =>
    ['completed', 'walkover', 'withdrawal'].includes(m.status)
  );
  const activeOfficialsList = officials.filter(
    (o) => o.isActive !== false && o.role !== 'super_admin' && o.role !== 'admin'
  );
  const eligibleOfficialsForWiz = activeOfficialsList.filter(
    (o) => !isLiveMode() || !o.assignedSportIds?.length || o.assignedSportIds.includes(wizSportId)
  );
  const dropdownOfficials = eligibleOfficialsForWiz.length > 0 ? eligibleOfficialsForWiz : activeOfficialsList;
  const resolvedWizOfficialId = dropdownOfficials.some((o) => o.id === wizOfficialId)
    ? wizOfficialId
    : dropdownOfficials[0]?.id || '';
  const availableCategoriesForWiz = DEMO_EVENT_CATEGORIES.filter(
    (c) => c.sportId === wizSportId
  );

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError(null);
    const cat =
      DEMO_EVENT_CATEGORIES.find((c) => c.id === wizCategoryId) ||
      availableCategoriesForWiz[0];
    const sport = DEMO_SPORTS.find((s) => s.id === wizSportId);

    const newMatchId = `mat-${wizSportId}-${Date.now().toString().slice(-4)}`;
    const matchNumber = `M-${sport?.code || 'SPT'}-${Math.floor(10 + Math.random() * 90)}`;
    const p1Id = `ply-${Date.now()}-1`;
    const p2Id = `ply-${Date.now()}-2`;
    const isTeamSport =
      wizSportId === 'football' || wizSportId.includes('cricket') || cat?.type === 'team';

    const initialScoreState = ScoringEngine.getInitialState(wizSportId, { p1Id, p2Id });

    if (isLiveMode()) {
      setWizardSubmitting(true);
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
        if (wizFeatured) {
          await FeaturedService.featureMatch(created.matchId);
        }
        setWizardSuccess(true);
        setTimeout(() => {
          setWizardSuccess(false);
          setWizardOpen(false);
          setWizP1Name('');
          setWizP2Name('');
          setWizardError(null);
          notify(`Created ${created.matchCode} in PostgreSQL and assigned official.`, 'success');
        }, 800);
      } catch (err: any) {
        const message = err?.message || 'Failed to persist new match to Supabase PostgreSQL.';
        setWizardError(message);
        notify(message, 'error');
      } finally {
        setWizardSubmitting(false);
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
      score: {
        type: sport?.type || 'racquet',
        summaryText: `Scheduled • ${wizCourt}`,
      },
      scoreState: initialScoreState,
      scoreHistory: [],
      lastUpdated: 'Just created',
    });

    if (resolvedWizOfficialId) {
      assignOfficialToMatch(newMatchId, resolvedWizOfficialId, currentUser?.name || 'Admin');
    }

    setWizardSuccess(true);
    setTimeout(() => {
      setWizardSuccess(false);
      setWizardOpen(false);
      setWizP1Name('');
      setWizP2Name('');
      notify(`Created ${matchNumber} and assigned official.`);
    }, 1000);
  };

  const handleSignOut = async () => {
    await AuthService.logout();
    navigate('/officials');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#FAFAFA] pb-20">
      {/* Top Header */}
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
                  <span className="px-2 py-0.5 bg-[#FF0000]/20 text-[#FF0000] text-[11px] font-bold font-mono tracking-wider border border-[#FF0000]/40">
                    {currentUser?.role === 'super_admin' ? 'DEVELOPER / OWNER' : 'SPORTXTREME ADMIN'}
                  </span>
                  <span className="text-xs text-[#71717A] font-mono">
                    Managed by SPORTXTREME EVENTS • {liveMode ? 'LIVE SUPABASE' : 'DEMO OPERATIONS'}
                  </span>
                </div>
                <h1 className="text-xl md:text-2xl font-black font-condensed tracking-tight text-white uppercase mt-0.5">
                  {settings.name}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase text-xs tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Match</span>
              </button>
              <Link
                to="/officials/dashboard"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] hover:bg-[#252525] text-[#E2E2E2] border border-[#2D2D2D] text-xs font-bold uppercase"
              >
                <UserCheck className="w-4 h-4 text-[#FF0000]" />
                <span>Umpire View</span>
              </Link>
              <Link
                to="/live-scores"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1C1C] hover:bg-[#252525] text-[#A1A1AA] hover:text-white border border-[#2D2D2D] text-xs font-bold uppercase"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Public Site</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#161616] hover:bg-[#222222] border border-[#2D2D2D] text-xs font-bold uppercase text-[#A1A1AA]"
              >
                <LogOut className="w-3.5 h-3.5 text-[#FF0000]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* 6 KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6">
            <div className="p-3.5 bg-[#141414] border border-[#222222]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
                Total Matches
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {matches.length}
              </span>
              <span className="text-[10px] text-[#A1A1AA]">{upcomingMatches.length} upcoming</span>
            </div>
            <div className="p-3.5 bg-red-950/15 border border-[#FF0000]/40">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 block">
                Live Now
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {liveMatches.length}
              </span>
              <span className="text-[10px] text-red-400">Real-time broadcast</span>
            </div>
            <div className="p-3.5 bg-[#141414] border border-[#222222]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
                Completed
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {completedMatches.length}
              </span>
              <span className="text-[10px] text-green-400">Verified results</span>
            </div>
            <div className="p-3.5 bg-[#141414] border border-[#222222]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
                Sports &amp; Events
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {DEMO_SPORTS.length} / {DEMO_EVENT_CATEGORIES.length}
              </span>
              <span className="text-[10px] text-[#A1A1AA]">Knockout format</span>
            </div>
            <div className="p-3.5 bg-[#141414] border border-[#222222]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
                Participants
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {players.length}
              </span>
              <span className="text-[10px] text-[#A1A1AA]">Across 4 clubs</span>
            </div>
            <div className="p-3.5 bg-[#141414] border border-[#222222]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
                Active Officials
              </span>
              <span className="text-2xl font-black font-mono text-white mt-0.5 block">
                {activeOfficialsList.length}
              </span>
              <span className="text-[10px] text-[#A1A1AA]">Sport-scoped umpires</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation + Panel Body */}
      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-6">
        {adminToast && (
          <div
            className={`mb-5 p-3.5 border text-xs font-bold flex items-center gap-2 ${
              adminToast.type === 'error'
                ? 'bg-red-950/80 border-red-600 text-red-200'
                : 'bg-green-950/70 border-green-600 text-green-200'
            }`}
          >
            {adminToast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#FF0000] flex-shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
            )}
            <span>{adminToast.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-3 space-y-3">
            <nav className="bg-[#0E0E0E] border border-[#242424] p-2 space-y-1">
              {[
                { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
                { id: 'featured', label: 'Featured Live Matches', icon: Star },
                { id: 'matches', label: 'Matches & Brackets', icon: Calendar },
                { id: 'sports', label: `Sports & ${DEMO_EVENT_CATEGORIES.length} Categories`, icon: Trophy },
                { id: 'participants', label: 'Players, Teams & CSV', icon: Users },
                { id: 'officials', label: 'Umpire Management', icon: UserCheck },
                { id: 'results', label: 'Results & Audit Logs', icon: CheckCircle },
                { id: 'settings', label: 'Settings & Announcements', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as AdminTab)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left text-xs sm:text-sm font-bold uppercase tracking-wide transition-colors ${
                      active
                        ? 'bg-[#FF0000] text-white'
                        : 'text-[#A1A1AA] hover:bg-[#171717] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="bg-[#0E0E0E] border border-[#242424] p-4 space-y-2 text-xs">
              <div className="font-mono uppercase text-[11px] text-[#FF0000] font-bold">
                SPORTXTREME EVENTS
              </div>
              <p className="text-[#A1A1AA]">
                {settings.tagline} • Organized by {settings.organizerName}.
              </p>
              <a
                href={settings.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-white font-bold hover:underline"
              >
                Registration Portal <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Active Workspace Content */}
          <div className="lg:col-span-9">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h2 className="text-xl font-condensed font-black uppercase text-white">
                      Live Match Operations &amp; Quick Controls
                    </h2>
                    <p className="text-xs text-[#A1A1AA]">
                      Monitor real-time matches, toggle Featured Live Showcase slots, and inspect recent administrative changes.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('featured')}
                      className="px-3.5 py-2 bg-[#FF0000] hover:bg-red-700 text-xs font-bold uppercase text-white"
                    >
                      Featured Match Management &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('matches')}
                      className="px-3.5 py-2 bg-[#1A1A1A] border border-[#303030] text-xs font-bold uppercase text-white"
                    >
                      Manage All Matches &rarr;
                    </button>
                  </div>
                </div>

                {/* Live Matches Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {liveMatches.slice(0, 6).map((m) => {
                    const sportName = DEMO_SPORTS.find((s) => s.id === m.sportId)?.name || m.sportId;
                    const catName =
                      DEMO_EVENT_CATEGORIES.find((c) => c.id === m.categoryId)?.name ||
                      m.categoryId;
                    return (
                      <div
                        key={m.id}
                        className="bg-[#0F0F0F] border border-[#FF0000]/40 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[#FF0000]">
                            {m.matchNumber} • {sportName}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (m.isFeatured || m.featuredRank != null) {
                                  await FeaturedService.removeFeaturedMatch(m.id);
                                  notify(`Removed ${m.matchNumber} from Featured.`);
                                } else {
                                  const res = await FeaturedService.featureMatch(m.id);
                                  notify(res.message);
                                }
                              } catch (err: any) {
                                notify(err?.message || 'Unable to update featured status.');
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono uppercase border ${
                              m.isFeatured
                                ? 'bg-amber-950/60 border-amber-500 text-amber-300'
                                : 'bg-[#191919] border-[#303030] text-[#71717A]'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            {m.isFeatured ? `Priority ${m.featuredRank ?? ''}` : 'Feature'}
                          </button>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#A1A1AA]">{catName}</div>
                          <div className="text-base font-black text-white">
                            {m.participant1.name} vs {m.participant2.name}
                          </div>
                          <div className="text-xs font-mono text-[#E2E2E2] mt-1">
                            {m.score.summaryText}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#222222] text-xs">
                          <span className="text-[#71717A]">{m.courtCourtNumber || m.venueId}</span>
                          <Link
                            to={`/officials/matches/${m.id}`}
                            className="inline-flex items-center gap-1 text-[#FF0000] font-bold hover:underline"
                          >
                            <PlayCircle className="w-3.5 h-3.5" /> Open Scorer
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Recent Audit Log Strip */}
                <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black uppercase text-white">
                      Latest Governance &amp; Audit Activity
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('results')}
                      className="text-xs text-[#FF0000] hover:underline"
                    >
                      View Full Audit Trail
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 bg-[#080808] border border-[#1E1E1E] flex justify-between gap-3"
                      >
                        <span className="text-[#E2E2E2]">
                          <strong className="text-[#FF0000]">[{log.action}]</strong> {log.summary}
                        </span>
                        <span className="text-[#71717A] whitespace-nowrap">{log.actor}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'featured' && <AdminFeaturedPanel onNotify={notify} />}
            {activeTab === 'sports' && <AdminSportsPanel onNotify={notify} />}
            {activeTab === 'participants' && <AdminPlayersPanel onNotify={notify} />}
            {activeTab === 'matches' && (
              <AdminMatchesPanel onOpenWizard={() => setWizardOpen(true)} onNotify={notify} />
            )}
            {activeTab === 'officials' && <AdminUmpiresPanel onNotify={notify} />}
            {activeTab === 'results' && <AdminResultsPanel onNotify={notify} />}
            {activeTab === 'settings' && <AdminSettingsPanel onNotify={notify} />}
          </div>
        </div>
      </div>

      {/* Match Creation Wizard Modal */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-[#0F0F0F] border border-[#292929] p-6 md:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[#222222] pb-4">
              <div>
                <h3 className="text-lg font-condensed font-black uppercase text-white">
                  Create Championship Match
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Schedule fixture, affiliate clubs, and assign certified match umpire
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="text-[#71717A] hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {wizardSuccess ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle className="w-10 h-10 text-green-400 mx-auto" />
                <h4 className="text-lg font-bold text-white">Match Scheduled!</h4>
              </div>
            ) : (
              <form onSubmit={handleCreateMatch} className="space-y-4 text-xs">
                {wizardError && (
                  <div className="p-3 bg-red-950/80 border border-red-600 text-red-200 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FF0000] flex-shrink-0" />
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
                        const firstCat = DEMO_EVENT_CATEGORIES.find(
                          (c) => c.sportId === e.target.value
                        );
                        setWizCategoryId(firstCat?.id || '');
                      }}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                      required
                    >
                      {DEMO_SPORTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Category
                    </label>
                    <select
                      value={wizCategoryId || availableCategoriesForWiz[0]?.id}
                      onChange={(e) => setWizCategoryId(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                      required
                    >
                      {availableCategoriesForWiz.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Participant 1
                    </label>
                    <input
                      type="text"
                      placeholder="Participant / Team 1 Name"
                      value={wizP1Name}
                      onChange={(e) => setWizP1Name(e.target.value)}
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
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Participant 2
                    </label>
                    <input
                      type="text"
                      placeholder="Participant / Team 2 Name"
                      value={wizP2Name}
                      onChange={(e) => setWizP2Name(e.target.value)}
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
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Court / Pitch
                    </label>
                    <input
                      type="text"
                      value={wizCourt}
                      onChange={(e) => setWizCourt(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Scheduled Time
                    </label>
                    <input
                      type="datetime-local"
                      value={wizDate}
                      onChange={(e) => setWizDate(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                      Assign Umpire
                    </label>
                    <select
                      value={resolvedWizOfficialId}
                      onChange={(e) => setWizOfficialId(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                    >
                      {dropdownOfficials.length === 0 && (
                        <option value="">No Active Umpires Provisioned (Create Unassigned)</option>
                      )}
                      {dropdownOfficials.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Round</label>
                    <select
                      value={wizRound}
                      onChange={(e) => setWizRound(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                    >
                      <option>Round of 32</option>
                      <option>Round of 16</option>
                      <option>Quarter-Final</option>
                      <option>Semi-Final</option>
                      <option>Championship Final</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wizFeatured}
                        onChange={(e) => setWizFeatured(e.target.checked)}
                      />
                      <span>Feature match in LIVE NOW spotlight</span>
                    </label>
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
                    disabled={wizardSubmitting}
                    className="px-5 py-2 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase disabled:opacity-50"
                  >
                    {wizardSubmitting ? 'Creating...' : 'Create & Assign Match'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
