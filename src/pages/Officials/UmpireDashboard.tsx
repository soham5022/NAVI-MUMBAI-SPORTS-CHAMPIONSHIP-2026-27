// ============================================================================
// SPORTXTREME EVENTS — Umpire Dashboard (/officials/dashboard)
// Displays ONLY Assigned Sports & Matches in Upcoming / Live / Completed Tabs
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  LogOut,
  PlayCircle,
  Radio,
  CheckCircle2,
  Clock,
  Shield,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { AuthService, OfficialUser } from '../../services/auth.service';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { isLiveMode } from '../../config/app-mode';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { BRANDING } from '../../config/branding';
import { formatChampionshipDateTime } from '../../utils/championshipDateTime';
import { classifyMatchBucket } from '../../utils/officialEligibility';

type DashboardTab = 'upcoming' | 'live' | 'completed';

export const UmpireDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [official, setOfficial] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [activeTab, setActiveTab] = useState<DashboardTab>('live');
  const [hasManuallySelectedTab, setHasManuallySelectedTab] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const allMatches = useChampionshipStore((state) => state.matches);
  const directoryOfficials = useChampionshipStore((state) => state.officials);

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setOfficial(next));
    if (isLiveMode()) {
      void AuthService.refreshLiveOfficialProfile();
    }
    return unsub;
  }, []);

  const effectiveOfficial =
    official && directoryOfficials.length > 0
      ? directoryOfficials.find((o) => o.id === official.id) || official
      : official;

  const assignedMatches = effectiveOfficial
    ? allMatches.filter((m) => AuthService.isAuthorizedForMatch(effectiveOfficial, m))
    : [];

  const upcomingMatches = assignedMatches.filter(
    (m) => classifyMatchBucket(m.status) === 'upcoming'
  );
  const liveMatches = assignedMatches.filter(
    (m) => classifyMatchBucket(m.status) === 'live'
  );
  const completedMatches = assignedMatches.filter(
    (m) => classifyMatchBucket(m.status) === 'completed'
  );

  useEffect(() => {
    if (!hasManuallySelectedTab && liveMatches.length === 0 && upcomingMatches.length > 0) {
      setActiveTab('upcoming');
    }
  }, [hasManuallySelectedTab, liveMatches.length, upcomingMatches.length]);

  if (!effectiveOfficial) {
    return <Navigate to="/officials" replace />;
  }

  const handleSelectTab = (tab: DashboardTab) => {
    setHasManuallySelectedTab(true);
    setActiveTab(tab);
  };

  const handleManualRefresh = async () => {
    if (!isLiveMode()) return;
    setSyncing(true);
    try {
      await Promise.all([
        SupabaseDataService.bootstrapLiveChampionship(),
        AuthService.refreshLiveOfficialProfile(),
      ]);
    } finally {
      setSyncing(false);
    }
  };

  const displayedMatches =
    activeTab === 'live'
      ? liveMatches
      : activeTab === 'upcoming'
      ? upcomingMatches
      : completedMatches;

  const handleSignOut = async () => {
    await AuthService.logout();
    navigate('/officials');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] pb-20">
      {/* Header Bar */}
      <div className="bg-[#0F0F0F] border-b border-[#292929]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#FF0000]">
                <ClipboardList className="w-4 h-4" />
                <span>SPORTXTREME MATCH OFFICIATING PORTAL</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-condensed font-black uppercase text-white">
                MY ASSIGNED MATCHES
              </h1>
              <p className="text-xs text-[#A1A1AA]">
                Signed in as <strong className="text-white">{effectiveOfficial.name}</strong> ({effectiveOfficial.role.replace('_', ' ').toUpperCase()}) • Managed by <strong className="text-[#FF0000]">SPORTXTREME EVENTS</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isLiveMode() && (
                <button
                  type="button"
                  onClick={() => void handleManualRefresh()}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#FF0000] ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Syncing...' : 'Refresh'}
                </button>
              )}
              {(effectiveOfficial.role === 'super_admin' || effectiveOfficial.role === 'admin') && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase tracking-wider text-white"
                >
                  <Shield className="w-3.5 h-3.5 text-[#FF0000]" />
                  Master Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase tracking-wider text-[#E2E2E2]"
              >
                <LogOut className="w-3.5 h-3.5 text-[#FF0000]" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Assigned Sports Badges */}
          <div className="mt-4 pt-4 border-t border-[#222222] flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] mr-1">
              Authorized Sports:
            </span>
            {effectiveOfficial.role === 'super_admin' || effectiveOfficial.role === 'admin' ? (
              <span className="px-2.5 py-0.5 bg-[#FF0000]/15 border border-[#FF0000]/40 text-[#FF0000] text-xs font-mono font-bold">
                All 14 Sports (Admin)
              </span>
            ) : (effectiveOfficial.assignedSportIds || []).length > 0 ? (
              (effectiveOfficial.assignedSportIds || []).map((sid) => {
                const sName = DEMO_SPORTS.find((s) => s.id === sid)?.name || sid;
                return (
                  <span
                    key={sid}
                    className="px-2.5 py-0.5 bg-[#171717] border border-[#2D2D2D] text-[#E2E2E2] text-xs font-mono"
                  >
                    {sName}
                  </span>
                );
              })
            ) : (
              <span className="text-xs text-amber-400 font-mono">No sport permissions granted</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 3 Clean Status Tabs */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-[#111111] p-1.5 border border-[#292929]">
          <button
            type="button"
            onClick={() => handleSelectTab('live')}
            className={`py-3 px-3 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'live'
                ? 'bg-[#FF0000] text-white'
                : 'text-[#A1A1AA] hover:text-white hover:bg-[#191919]'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Live ({liveMatches.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('upcoming')}
            className={`py-3 px-3 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'upcoming'
                ? 'bg-[#F5F5F5] text-[#080808]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-[#191919]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Upcoming ({upcomingMatches.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('completed')}
            className={`py-3 px-3 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'completed'
                ? 'bg-[#F5F5F5] text-[#080808]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-[#191919]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed ({completedMatches.length})</span>
          </button>
        </div>

        {/* Assigned Match Cards */}
        {displayedMatches.length === 0 ? (
          <div className="bg-[#0F0F0F] border border-[#292929] p-10 text-center space-y-2">
            <p className="text-base font-bold text-white uppercase">
              No {activeTab} matches assigned to your account right now
            </p>
            <p className="text-xs text-[#71717A]">
              Matches appear here automatically when Master Admin assigns your account to a sport and fixture.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedMatches.map((match) => {
              const sportName = DEMO_SPORTS.find((s) => s.id === match.sportId)?.name || match.sportId;
              const categoryName =
                DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId)?.name || match.categoryId;
              const p1Club =
                DEMO_CLUBS.find((c) => c.id === match.participant1.clubId)?.name ||
                match.participant1.clubId;
              const p2Club =
                DEMO_CLUBS.find((c) => c.id === match.participant2.clubId)?.name ||
                match.participant2.clubId;
              const venueName =
                DEMO_VENUES.find((v) => v.id === match.venueId)?.name || match.venueId;
              const timeStr = formatChampionshipDateTime(match.scheduledTime);

              return (
                <div
                  key={match.id}
                  className="bg-[#0F0F0F] border border-[#292929] p-5 flex flex-col justify-between gap-4 hover:border-[#FF0000]/50 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#1B1B1B] border border-[#303030] font-mono text-[11px] text-[#E2E2E2]">
                          {match.matchNumber}
                        </span>
                        <span className="font-bold text-[#FF0000] uppercase">{sportName}</span>
                        <span className="text-[#71717A]">•</span>
                        <span className="text-[#A1A1AA]">{categoryName}</span>
                      </div>

                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${
                          match.status === 'live'
                            ? 'bg-[#FF0000] text-white'
                            : match.status === 'paused'
                            ? 'bg-amber-950 text-amber-300 border border-amber-700'
                            : match.status === 'completed' || match.status === 'walkover'
                            ? 'bg-green-950 text-green-300 border border-green-800'
                            : match.status === 'cancelled'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : 'bg-[#1D1D1D] text-[#E2E2E2] border border-[#333333]'
                        }`}
                      >
                        {match.status === 'scheduled' ? 'upcoming' : match.status}
                      </span>
                    </div>

                    <div className="text-xs font-mono uppercase text-[#A1A1AA]">{match.round}</div>

                    {/* Competitors & Club Names (Zero Club Logos) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#080808] p-3.5 border border-[#222222]">
                      <div>
                        <div className="text-sm font-black text-white">{match.participant1.name}</div>
                        <div className="text-[11px] text-[#A1A1AA]">{p1Club}</div>
                      </div>
                      <div>
                        <div className="text-sm font-black text-white">{match.participant2.name}</div>
                        <div className="text-[11px] text-[#A1A1AA]">{p2Club}</div>
                      </div>
                    </div>

                    {match.score?.summaryText && (
                      <div className="text-xs font-mono text-[#E2E2E2] bg-[#151515] px-3 py-2 border-l-2 border-[#FF0000]">
                        {match.score.summaryText}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#222222]">
                    <div className="space-y-0.5 text-xs text-[#A1A1AA]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FF0000]" />
                        <span>
                          {venueName} {match.courtCourtNumber ? `• ${match.courtCourtNumber}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#71717A]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{timeStr}</span>
                      </div>
                    </div>

                    <Link
                      to={`/officials/matches/${match.id}`}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider transition-colors"
                    >
                      <PlayCircle className="w-4 h-4" />
                      {match.status === 'completed' || match.status === 'walkover'
                        ? 'View Match Sheet'
                        : 'Start / Open Match'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="pt-4 text-center text-[11px] font-mono uppercase tracking-widest text-[#52525B]">
          Managed by SPORTXTREME EVENTS • {BRANDING.tagline}
        </div>
      </div>
    </div>
  );
};
