// ============================================================================
// SPORTXTREME EVENTS — Master Admin Operations Suite (/admin)
// Complete 14-Sport, 113-Category Tournament Control Center
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  Radio,
  Star,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { AuthService, DEMO_OFFICIALS, OfficialUser, isChampionshipAdmin } from '../../services/auth.service';
import { FeaturedService } from '../../services/featured.service';
import { BRANDING } from '../../config/branding';
import { isDemoToolsAllowed, isLiveMode } from '../../config/app-mode';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { QuickMatchModal } from '../../components/match/QuickMatchModal';
import { AdminFeaturedPanel } from './components/AdminFeaturedPanel';
import { AdminMatchesPanel } from './components/AdminMatchesPanel';
import { AdminScoreMatchesPanel } from './components/AdminScoreMatchesPanel';
import { AdminSportsPanel } from './components/AdminSportsPanel';
import { AdminPlayersPanel } from './components/AdminPlayersPanel';
import { AdminUmpiresPanel } from './components/AdminUmpiresPanel';
import { AdminResultsPanel } from './components/AdminResultsPanel';
import { AdminSettingsPanel } from './components/AdminSettingsPanel';
import { classifyMatchBucket, ELIGIBLE_MATCH_OFFICIAL_ROLES } from '../../utils/officialEligibility';

type AdminTab =
  | 'overview'
  | 'score'
  | 'featured'
  | 'matches'
  | 'sports'
  | 'participants'
  | 'officials'
  | 'results'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const matches = useChampionshipStore((s) => s.matches);
  const players = useChampionshipStore((s) => s.players);
  const officials = useChampionshipStore((s) => s.officials);
  const auditLogs = useChampionshipStore((s) => s.auditLogs);
  const settings = useChampionshipStore((s) => s.championshipSettings);

  const [currentUser, setCurrentUser] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const initialTabParam = searchParams.get('tab') as AdminTab | null;
  const [activeTab, setActiveTab] = useState<AdminTab>(() =>
    initialTabParam && ['overview', 'score', 'featured', 'matches', 'sports', 'participants', 'officials', 'results', 'settings'].includes(initialTabParam)
      ? initialTabParam
      : 'overview'
  );
  const [adminToast, setAdminToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setCurrentUser(next));
    if (isLiveMode() && officials.length === 0) {
      void SupabaseDataService.refreshOfficialsDirectory().catch(() => {});
    }
    return unsub;
  }, [officials.length]);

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

  const liveMatches = matches.filter((m) => classifyMatchBucket(m.status) === 'live');
  const upcomingMatches = matches.filter((m) => classifyMatchBucket(m.status) === 'upcoming');
  const completedMatches = matches.filter((m) => classifyMatchBucket(m.status) === 'completed');
  const activeOfficialsList = officials.filter(
    (o) => o.isActive !== false && ELIGIBLE_MATCH_OFFICIAL_ROLES.has(o.role)
  );

  const handleManualSync = async () => {
    if (!isLiveMode()) return;
    setSyncing(true);
    try {
      await SupabaseDataService.bootstrapLiveChampionship();
      notify('Synced latest live championship data from PostgreSQL.', 'success');
    } catch (err: any) {
      notify(err?.message || 'Failed to sync with PostgreSQL. Check your network connection.', 'error');
    } finally {
      setSyncing(false);
    }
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
                onClick={() => {
                  setActiveTab('score');
                  setSearchParams({ tab: 'score' });
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#191919] hover:bg-[#FF0000] border border-[#FF0000] text-white font-black uppercase text-xs tracking-wider transition-colors"
              >
                <Radio className="w-4 h-4" />
                <span>SCORE MATCHES</span>
              </button>
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase text-xs tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ QUICK CREATE MATCH</span>
              </button>
              {isLiveMode() && (
                <button
                  type="button"
                  onClick={() => void handleManualSync()}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] bg-[#1C1C1C] hover:bg-[#252525] border border-[#2D2D2D] text-xs font-bold uppercase text-[#E2E2E2] disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#FF0000] ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
                </button>
              )}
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
                { id: 'score', label: 'Score Matches', icon: Radio },
                { id: 'featured', label: 'Featured Live Matches', icon: Star },
                { id: 'matches', label: 'Matches & Brackets', icon: Calendar },
                { id: 'sports', label: `Sports & ${DEMO_EVENT_CATEGORIES.length} Categories`, icon: Trophy },
                { id: 'participants', label: 'Players, Teams & CSV', icon: Users },
                { id: 'officials', label: 'Officials Management', icon: UserCheck },
                { id: 'results', label: 'Results & Audit Logs', icon: CheckCircle },
                { id: 'settings', label: 'Settings & Announcements', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id as AdminTab);
                      setSearchParams(item.id === 'overview' ? {} : { tab: item.id });
                    }}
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

            {activeTab === 'score' && (
              <AdminScoreMatchesPanel
                onNotify={notify}
                onOpenWizard={() => setWizardOpen(true)}
              />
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

      <QuickMatchModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onNotify={notify}
        canFeature
      />
    </div>
  );
};
