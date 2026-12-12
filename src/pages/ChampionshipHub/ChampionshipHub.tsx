// ============================================================================
// SPORTXTREME EVENTS — Main Championship Hub (/championship)
// Strict Section Architecture (B through G; Section A = Navbar, H = Footer):
// B: Championship Overview
// C: Featured Live Matches (LIVE NOW)
// D: Other Live Matches (MORE LIVE MATCHES)
// E: Completed Matches Table (RECENTLY COMPLETED)
// F: Upcoming Matches
// G: Knockout Brackets Preview
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { getCategoryRoster } from '../../data/brackets';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { isDemoMode } from '../../config/app-mode';
import { generateKnockoutBracket } from '../../features/knockout/knockout-engine';
import { KnockoutBracketViewer } from '../../features/knockout/components/KnockoutBracketViewer';
import { Match } from '../../types';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import { SportScoreDisplay } from '../../components/scoreboard/SportScoreDisplay';
import { formatChampionshipDateTime } from '../../utils/championshipDateTime';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  GitBranch,
  Layers,
  MapPin,
  Radio,
  Trophy,
  Clock,
  Info,
} from 'lucide-react';

function getCompactFinalScore(match: Match): string {
  if (match.score?.summaryText) {
    return match.score.summaryText;
  }
  const s = match.scoreState;
  if (!s) return 'Completed';

  if (Array.isArray(s.sets) && s.sets.length > 0) {
    return s.sets
      .filter((st: { p1?: number; p2?: number }) => (st.p1 ?? 0) > 0 || (st.p2 ?? 0) > 0)
      .map((st: { p1?: number; p2?: number }) => `${st.p1 ?? 0}-${st.p2 ?? 0}`)
      .join(', ');
  }
  if (s.teamA && s.teamB) {
    return `${s.teamA.goals ?? s.teamA.runs ?? 0} - ${s.teamB.goals ?? s.teamB.runs ?? 0}`;
  }
  if (Array.isArray(s.results) && s.results.length > 0) {
    const top = [...s.results].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))[0];
    return `${top.timeStr || top.scoreDisplay || '1st Place'}`;
  }
  return 'Official Result Recorded';
}

export const ChampionshipHub: React.FC = () => {
  const {
    matches,
    brackets,
    disabledSportIds,
    disabledCategoryIds,
    championshipSettings,
  } = useChampionshipStore();

  const visibleMatches = useMemo(
    () =>
      matches.filter(
        (m) =>
          !disabledSportIds.includes(m.sportId) &&
          !disabledCategoryIds.includes(m.categoryId)
      ),
    [matches, disabledSportIds, disabledCategoryIds]
  );

  const liveMatches = useMemo(
    () => visibleMatches.filter((m) => m.status === 'live'),
    [visibleMatches]
  );
  const completedMatches = useMemo(
    () =>
      visibleMatches.filter(
        (m) => m.status === 'completed' || m.status === 'walkover' || m.status === 'withdrawal'
      ),
    [visibleMatches]
  );
  const upcomingMatches = useMemo(
    () =>
      visibleMatches.filter((m) => m.status === 'upcoming' || m.status === 'scheduled'),
    [visibleMatches]
  );

  // Section C: Strict Admin-Controlled Featured Live Matches (Priority 1..N, zero auto-invention)
  const maxFeatured = championshipSettings.maxFeaturedMatches || 3;
  const featuredLiveMatches = useMemo(() => {
    return liveMatches
      .filter((m) => m.featuredRank != null || m.isFeatured)
      .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
      .slice(0, maxFeatured);
  }, [liveMatches, maxFeatured]);

  // Section D: Other simultaneous live matches (excludes active Featured showcase matches)
  const [otherSportFilter, setOtherSportFilter] = useState<string>('all');
  const otherLiveMatchesAll = useMemo(() => {
    const featuredIds = new Set(featuredLiveMatches.map((m) => m.id));
    return liveMatches.filter((m) => !featuredIds.has(m.id));
  }, [liveMatches, featuredLiveMatches]);

  const otherLiveSportOptions = useMemo(() => {
    const ids = new Set(otherLiveMatchesAll.map((m) => m.sportId));
    return DEMO_SPORTS.filter((s) => ids.has(s.id));
  }, [otherLiveMatchesAll]);

  const filteredOtherLiveMatches = useMemo(() => {
    if (otherSportFilter === 'all') return otherLiveMatchesAll;
    return otherLiveMatchesAll.filter((m) => m.sportId === otherSportFilter);
  }, [otherLiveMatchesAll, otherSportFilter]);

  // Section G: Knockout Bracket Interactive Selector
  const [selectedSportId, setSelectedSportId] = useState<string>(DEMO_SPORTS[0]?.id || 'badminton');
  const categoriesForSelectedSport = useMemo(() => {
    const sport = DEMO_SPORTS.find((s) => s.id === selectedSportId);
    if (!sport) return DEMO_EVENT_CATEGORIES;
    return DEMO_EVENT_CATEGORIES.filter((c) => sport.eventCategoryIds.includes(c.id));
  }, [selectedSportId]);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    DEMO_SPORTS[0]?.eventCategoryIds[0] || 'cat-badm-01'
  );

  const handleSportChange = (newSportId: string) => {
    setSelectedSportId(newSportId);
    const sport = DEMO_SPORTS.find((s) => s.id === newSportId);
    if (sport && sport.eventCategoryIds.length > 0) {
      setSelectedCategoryId(sport.eventCategoryIds[0]);
    }
  };

  const activeCategoryId = categoriesForSelectedSport.some((c) => c.id === selectedCategoryId)
    ? selectedCategoryId
    : categoriesForSelectedSport[0]?.id || '';

  const previewBracket = useMemo(() => {
    if (brackets[activeCategoryId]) return brackets[activeCategoryId];
    if (!isDemoMode()) return null;
    const sport = DEMO_SPORTS.find((s) => s.id === selectedSportId);
    const roster = getCategoryRoster(selectedSportId, activeCategoryId, 8);
    return generateKnockoutBracket({
      sportId: selectedSportId,
      categoryId: activeCategoryId,
      sportCode: sport?.code,
      participants: roster,
      drawMode: 'seeded',
      isDemo: true,
    });
  }, [brackets, selectedSportId, activeCategoryId]);

  const getSport = (sportId: string) => DEMO_SPORTS.find((s) => s.id === sportId);
  const getCategory = (categoryId: string) => DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);
  const getClubName = (clubId: string) => DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;
  const getVenue = (venueId: string) => DEMO_VENUES.find((v) => v.id === venueId);

  return (
    <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 space-y-14">
      {/* ================================================================ */}
      {/* SECTION B — CHAMPIONSHIP OVERVIEW                                */}
      {/* ================================================================ */}
      <section aria-labelledby="championship-overview-heading" className="relative bg-[#0D0D0D] border border-[#292929] p-6 sm:p-8 lg:p-10 overflow-hidden">
        {/* Subtle Red X Corner Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 opacity-20"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <line x1="10" y1="10" x2="90" y2="90" stroke="#FF0000" strokeWidth="1.5" />
            <line x1="90" y1="10" x2="10" y2="90" stroke="#FF0000" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF0000]" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-4xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#171717] border border-[#FF0000]/40 text-xs font-condensed font-bold uppercase tracking-widest text-[#F5F5F5]">
                Managed by <strong className="text-[#FF0000]">SPORTXTREME EVENTS</strong>
              </span>
              <span className="px-3 py-1 bg-[#171717] border border-[#292929] text-xs font-mono uppercase tracking-wider text-[#E2E2E2]">
                {CHAMPIONSHIP_CONFIG.tournamentFormat || 'Knockout'} Format
              </span>
              <span className="text-xs font-mono uppercase tracking-widest text-[#A1A1AA]">
                {championshipSettings.tagline}
              </span>
            </div>

            <h1
              id="championship-overview-heading"
              className="text-3xl sm:text-5xl lg:text-6xl font-condensed font-black uppercase tracking-tight text-[#F5F5F5]"
            >
              {championshipSettings.name}
            </h1>

            <p className="text-sm sm:text-base text-[#A1A1AA] max-w-3xl">
              Managed by <strong className="text-[#E2E2E2] font-medium">{championshipSettings.managementName || 'SPORTXTREME EVENTS'}</strong>. Real-time match scoring, knockout brackets, and certified competition results across {DEMO_SPORTS.length} official sports and {DEMO_EVENT_CATEGORIES.length} event categories.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#171717] border border-[#292929] text-xs text-[#A1A1AA]">
              <Info className="w-4 h-4 text-[#FF0000] flex-shrink-0" />
              <span>
                {isDemoMode()
                  ? 'DEMO DATA • Fictional Showcase Records'
                  : 'LIVE DATABASE • PostgreSQL Verified Feed'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Championship KPI Strip */}
        <div className="relative z-10 mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <Link
            to="/sports"
            className="p-4 bg-[#171717] border border-[#292929] hover:border-[#FF0000]/50 transition-colors"
          >
            <div className="text-2xl sm:text-3xl font-condensed font-black text-white">
              {DEMO_SPORTS.length}
            </div>
            <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] mt-1">
              Sports
            </div>
          </Link>

          <Link
            to="/sports"
            className="p-4 bg-[#171717] border border-[#292929] hover:border-[#FF0000]/50 transition-colors"
          >
            <div className="text-2xl sm:text-3xl font-condensed font-black text-white">
              {DEMO_EVENT_CATEGORIES.length}
            </div>
            <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] mt-1">
              Categories
            </div>
          </Link>

          <Link
            to="/live-scores"
            className="p-4 bg-[#171717] border border-[#FF0000]/40 hover:border-[#FF0000] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl sm:text-3xl font-condensed font-black text-white">
                {liveMatches.length}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF0000] animate-ping" />
            </div>
            <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#FF0000] mt-1">
              Currently Live
            </div>
          </Link>

          <Link
            to="/results"
            className="p-4 bg-[#171717] border border-[#292929] hover:border-[#22C55E]/50 transition-colors"
          >
            <div className="text-2xl sm:text-3xl font-condensed font-black text-[#22C55E]">
              {completedMatches.length}
            </div>
            <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] mt-1">
              Completed Matches
            </div>
          </Link>

          <Link
            to="/fixtures"
            className="col-span-2 sm:col-span-1 p-4 bg-[#171717] border border-[#292929] hover:border-[#E2E2E2]/40 transition-colors"
          >
            <div className="text-2xl sm:text-3xl font-condensed font-black text-[#E2E2E2]">
              {upcomingMatches.length}
            </div>
            <div className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] mt-1">
              Upcoming Matches
            </div>
          </Link>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION C — FEATURED LIVE MATCHES (Primary Priority 1 + Sec 2-3) */}
      {/* Only shown when Master Admin has active live featured matches    */}
      {/* ================================================================ */}
      {featuredLiveMatches.length > 0 && (
        <section aria-labelledby="featured-live-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#292929] pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF0000] animate-ping" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF0000]">
                  ADMIN FEATURED BROADCAST • Managed by SPORTXTREME EVENTS
                </span>
              </div>
              <h2
                id="featured-live-heading"
                className="text-3xl sm:text-4xl font-condensed font-black uppercase tracking-tight text-white mt-1"
              >
                FEATURED LIVE MATCHES
              </h2>
            </div>

            <Link
              to="/live-scores"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] hover:bg-[#222222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-[#F5F5F5] transition-colors"
            >
              <Radio className="w-3.5 h-3.5 text-[#FF0000]" />
              <span>Open Live Match Centre</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Priority 1: Primary Featured Match Full Focal Card */}
          {(() => {
            const primary = featuredLiveMatches[0];
            const sport = getSport(primary.sportId);
            const category = getCategory(primary.categoryId);
            const venue = getVenue(primary.venueId);

            return (
              <div className="relative bg-[#141414] border-2 border-[#FF0000]/65 shadow-[0_0_36px_-8px_rgba(255,0,0,0.35)] overflow-hidden">
                <div className="h-[4px] w-full bg-[#FF0000]" />

                <div className="px-6 py-4 bg-[#0D0D0D] border-b border-[#242424] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2.5 py-1 bg-[#FF0000] text-white text-xs font-condensed font-black uppercase tracking-wider">
                      PRIMARY FEATURED • {sport?.name || primary.sportId}
                    </span>
                    <span className="px-2.5 py-1 bg-[#171717] border border-[#292929] text-xs font-mono text-[#E2E2E2]">
                      {category?.name || primary.categoryId}
                    </span>
                    <span className="px-2.5 py-1 bg-[#171717] border border-[#292929] text-xs font-mono uppercase text-[#FF0000] font-bold">
                      {primary.round}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden sm:inline text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                      Managed by SPORTXTREME EVENTS
                    </span>
                    <LiveBadge size="sm" />
                  </div>
                </div>

                <div className="p-6 sm:p-8 lg:p-10 space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-11 items-center gap-6">
                    {/* Side 1 (No club logos — club name smaller underneath) */}
                    <div className="lg:col-span-4 text-center lg:text-left space-y-1.5">
                      <div className="text-2xl sm:text-3xl lg:text-4xl font-condensed font-black uppercase tracking-tight text-white leading-tight">
                        {primary.participant1.name}
                      </div>
                      <div className="text-sm text-[#A1A1AA] font-sans">
                        {getClubName(primary.participant1.clubId)}
                      </div>
                    </div>

                    {/* Sport-Specific Detailed Live Score */}
                    <div className="lg:col-span-3 p-5 bg-[#080808] border border-[#292929] flex flex-col items-center justify-center">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF0000] mb-2">
                        LIVE SCORE
                      </span>
                      <SportScoreDisplay match={primary} variant="detailed" />
                    </div>

                    {/* Side 2 */}
                    <div className="lg:col-span-4 text-center lg:text-right space-y-1.5">
                      <div className="text-2xl sm:text-3xl lg:text-4xl font-condensed font-black uppercase tracking-tight text-white leading-tight">
                        {primary.participant2.name}
                      </div>
                      <div className="text-sm text-[#A1A1AA] font-sans">
                        {getClubName(primary.participant2.clubId)}
                      </div>
                    </div>
                  </div>

                  {primary.score?.summaryText && (
                    <div className="p-3 bg-[#080808] border border-[#242424] text-center text-xs sm:text-sm font-mono text-[#E2E2E2]">
                      {primary.score.summaryText}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#222222] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#FF0000]" />
                        {venue?.name || primary.venueId}
                        {primary.courtCourtNumber ? ` • ${primary.courtCourtNumber}` : ''}
                      </span>
                      <span className="sm:hidden text-[11px] font-mono text-[#A1A1AA]">
                        Managed by SPORTXTREME EVENTS
                      </span>
                    </div>

                    <Link
                      to={`/matches/${primary.id}`}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider transition-colors"
                    >
                      <span>View Full Scoreboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Priority 2 & Priority 3 (or up to limit): Secondary Featured Scoreboards (no empty placeholders) */}
          {featuredLiveMatches.length > 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {featuredLiveMatches.slice(1).map((match, idx) => {
                const sport = getSport(match.sportId);
                const category = getCategory(match.categoryId);
                const venue = getVenue(match.venueId);

                return (
                  <div
                    key={match.id}
                    className="relative flex flex-col justify-between bg-[#141414] border border-[#FF0000]/45 shadow-[0_0_24px_-6px_rgba(255,0,0,0.22)] overflow-hidden"
                  >
                    <div className="h-[3px] w-full bg-[#FF0000]" />

                    <div className="px-5 py-3.5 bg-[#0D0D0D] border-b border-[#242424] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 bg-[#FF0000] text-white text-[11px] font-condensed font-black uppercase tracking-wider">
                            PRIORITY {match.featuredRank ?? idx + 2} • {sport?.name || match.sportId}
                          </span>
                          <span className="px-2 py-0.5 bg-[#171717] border border-[#292929] text-[11px] font-mono text-[#E2E2E2]">
                            {match.round}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#F5F5F5] truncate mt-1.5">
                          {category?.name || match.categoryId}
                        </div>
                      </div>
                      <LiveBadge size="sm" />
                    </div>

                    <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                      <div className="grid grid-cols-11 items-center gap-2">
                        <div className="col-span-5 text-left space-y-1">
                          <div className="text-lg sm:text-xl font-condensed font-black uppercase tracking-tight text-white leading-tight break-words">
                            {match.participant1.name}
                          </div>
                          <div className="text-xs text-[#A1A1AA] font-sans leading-snug">
                            {getClubName(match.participant1.clubId)}
                          </div>
                        </div>

                        <div className="col-span-1 flex justify-center">
                          <span className="text-xs font-condensed font-black text-[#FF0000] tracking-widest">
                            VS
                          </span>
                        </div>

                        <div className="col-span-5 text-right space-y-1">
                          <div className="text-lg sm:text-xl font-condensed font-black uppercase tracking-tight text-white leading-tight break-words">
                            {match.participant2.name}
                          </div>
                          <div className="text-xs text-[#A1A1AA] font-sans leading-snug">
                            {getClubName(match.participant2.clubId)}
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-[#080808] border border-[#292929]">
                        <SportScoreDisplay match={match} variant="detailed" />
                        {match.score?.summaryText && (
                          <div className="mt-3 pt-2.5 border-t border-[#1F1F1F] text-center text-xs font-mono text-[#E2E2E2]">
                            {match.score.summaryText}
                          </div>
                        )}
                      </div>

                      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-[#A1A1AA] space-y-0.5">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#FF0000] flex-shrink-0 mt-0.5" />
                            <span>
                              {venue?.name || match.venueId}
                              {match.courtCourtNumber ? ` • ${match.courtCourtNumber}` : ''}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono uppercase text-[#71717A]">
                            Managed by SPORTXTREME EVENTS
                          </div>
                        </div>

                        <Link
                          to={`/matches/${match.id}`}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider transition-colors flex-shrink-0"
                        >
                          <span>View Full Scoreboard</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================================================================ */}
      {/* SECTION D — OTHER LIVE MATCHES                                   */}
      {/* ================================================================ */}
      <section aria-labelledby="more-live-heading" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#292929] pb-4">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#E2E2E2]">
              SIMULTANEOUS MULTI-SPORT COURT FEEDS ({otherLiveMatchesAll.length})
            </span>
            <h2
              id="more-live-heading"
              className="text-2xl sm:text-3xl font-condensed font-black uppercase tracking-tight text-white mt-1"
            >
              {featuredLiveMatches.length > 0 ? 'OTHER LIVE MATCHES' : 'LIVE MATCHES'}
            </h2>
          </div>

          {/* Sport Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setOtherSportFilter('all')}
              className={`px-3 py-1.5 text-xs font-condensed font-bold uppercase tracking-wider border transition-colors ${
                otherSportFilter === 'all'
                  ? 'bg-[#FF0000] border-[#FF0000] text-white'
                  : 'bg-[#171717] border-[#292929] text-[#A1A1AA] hover:text-white'
              }`}
            >
              All Sports ({otherLiveMatchesAll.length})
            </button>
            {otherLiveSportOptions.map((s) => (
              <button
                key={s.id}
                onClick={() => setOtherSportFilter(s.id)}
                className={`px-3 py-1.5 text-xs font-condensed font-bold uppercase tracking-wider border transition-colors ${
                  otherSportFilter === s.id
                    ? 'bg-[#FF0000] border-[#FF0000] text-white'
                    : 'bg-[#171717] border-[#292929] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {filteredOtherLiveMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredOtherLiveMatches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <div className="p-8 bg-[#141414] border border-[#292929] text-center text-sm text-[#A1A1AA]">
            No additional live matches in this filter right now. Check the Featured Live Scoreboards above or view all matches in Live Scores.
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* SECTION E — COMPLETED MATCHES (RECENTLY COMPLETED)               */}
      {/* ================================================================ */}
      <section aria-labelledby="completed-matches-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#292929] pb-4">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#22C55E]">
              CERTIFIED TOURNAMENT OUTCOMES • Managed by SPORTXTREME EVENTS
            </span>
            <h2
              id="completed-matches-heading"
              className="text-2xl sm:text-3xl font-condensed font-black uppercase tracking-tight text-white mt-1"
            >
              RECENTLY COMPLETED
            </h2>
          </div>

          <Link
            to="/results"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] hover:bg-[#222222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-white transition-colors"
          >
            <span>View All Results</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FF0000]" />
          </Link>
        </div>

        <div className="bg-[#141414] border border-[#292929] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#0D0D0D] border-b border-[#292929] text-[11px] font-condensed font-bold uppercase tracking-widest text-[#A1A1AA]">
                <th className="py-3.5 px-4">Sport</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Round</th>
                <th className="py-3.5 px-4">Participants</th>
                <th className="py-3.5 px-4">Final Score</th>
                <th className="py-3.5 px-4">Winner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222] text-sm">
              {completedMatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-xs text-[#A1A1AA]">
                    No completed matches recorded yet.
                  </td>
                </tr>
              ) : (
                completedMatches.map((match) => {
                const sport = getSport(match.sportId);
                const category = getCategory(match.categoryId);
                const p1IsWinner = match.winnerId === match.participant1.id;
                const p2IsWinner = match.winnerId === match.participant2.id;
                const winner = p1IsWinner ? match.participant1 : p2IsWinner ? match.participant2 : null;

                return (
                  <tr key={match.id} className="hover:bg-[#1A1A1A] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                      {sport?.name || match.sportId}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#E2E2E2] max-w-[200px]">
                      {category?.name || match.categoryId}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 bg-[#080808] border border-[#292929] text-xs font-mono text-[#E2E2E2]">
                        {match.round}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                        <div>
                          <span className={`font-semibold ${p1IsWinner ? 'text-[#22C55E]' : 'text-white'}`}>
                            {match.participant1.name}
                          </span>
                          <span className="block text-[11px] text-[#A1A1AA]">
                            {getClubName(match.participant1.clubId)}
                          </span>
                        </div>
                        <span className="text-[10px] font-condensed font-black text-[#FF0000]">vs</span>
                        <div>
                          <span className={`font-semibold ${p2IsWinner ? 'text-[#22C55E]' : 'text-white'}`}>
                            {match.participant2.name}
                          </span>
                          <span className="block text-[11px] text-[#A1A1AA]">
                            {getClubName(match.participant2.clubId)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#E2E2E2]">
                      {getCompactFinalScore(match)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-between gap-3">
                        {winner ? (
                          <div className="inline-flex items-start gap-1.5 text-[#22C55E]">
                            <Award className="w-4 h-4 flex-shrink-0 mt-0.5" />
                            <div>
                              <div className="font-bold text-xs uppercase">{winner.name}</div>
                              <div className="text-[10px] text-[#A1A1AA]">
                                {getClubName(winner.clubId)}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-[#71717A]">Recorded</span>
                        )}

                        <Link
                          to={`/matches/${match.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#171717] hover:bg-[#222222] border border-[#292929] text-[11px] font-condensed font-bold uppercase text-white whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3 h-3 text-[#22C55E]" />
                          <span>Result</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION F — UPCOMING MATCHES                                     */}
      {/* ================================================================ */}
      <section aria-labelledby="upcoming-matches-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#292929] pb-4">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#A1A1AA]">
              NEXT SCHEDULED KNOCKOUT TIES
            </span>
            <h2
              id="upcoming-matches-heading"
              className="text-2xl sm:text-3xl font-condensed font-black uppercase tracking-tight text-white mt-1"
            >
              UPCOMING MATCHES
            </h2>
          </div>

          <Link
            to="/fixtures"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] hover:bg-[#222222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-white transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-[#FF0000]" />
            <span>View Full Schedule</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {upcomingMatches.length === 0 ? (
          <div className="p-6 bg-[#141414] border border-[#292929] text-center text-xs text-[#A1A1AA]">
            No upcoming matches scheduled yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {upcomingMatches.map((match) => {
            const sport = getSport(match.sportId);
            const category = getCategory(match.categoryId);
            const venue = getVenue(match.venueId);

            return (
              <Link
                key={match.id}
                to={`/matches/${match.id}`}
                className="group p-5 bg-[#141414] border border-[#292929] hover:border-[#FF0000]/50 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#242424] pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 bg-[#1C1C1C] border border-[#292929] text-xs font-semibold text-white">
                      {sport?.name || match.sportId}
                    </span>
                    <span className="text-xs text-[#A1A1AA] truncate">
                      {category?.name || match.categoryId}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-[#080808] border border-[#292929] text-[10px] font-mono uppercase text-[#E2E2E2] flex-shrink-0">
                    {match.round}
                  </span>
                </div>

                <div className="grid grid-cols-11 items-center gap-2">
                  <div className="col-span-5">
                    <div className="font-bold text-white text-sm leading-snug group-hover:text-[#FF0000] transition-colors">
                      {match.participant1.name}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                      {getClubName(match.participant1.clubId)}
                    </div>
                  </div>
                  <div className="col-span-1 text-center text-[11px] font-condensed font-black text-[#FF0000]">
                    VS
                  </div>
                  <div className="col-span-5 text-right">
                    <div className="font-bold text-white text-sm leading-snug group-hover:text-[#FF0000] transition-colors">
                      {match.participant2.name}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                      {getClubName(match.participant2.clubId)}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#242424] flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#E2E2E2]">
                    <Clock className="w-3.5 h-3.5 text-[#FF0000]" />
                    {formatChampionshipDateTime(match.scheduledTime)}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate max-w-[210px]">
                    <MapPin className="w-3.5 h-3.5 text-[#71717A] flex-shrink-0" />
                    <span className="truncate">{venue?.name || match.venueId}</span>
                  </span>
                </div>
              </Link>
            );
            })}
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* SECTION G — KNOCKOUT BRACKETS PREVIEW                            */}
      {/* ================================================================ */}
      <section aria-labelledby="brackets-preview-heading" className="bg-[#0D0D0D] border border-[#292929] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#292929] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#FF0000]">
              <GitBranch className="w-3.5 h-3.5" />
              <span>ROAD TO CHAMPIONSHIP GOLD • Managed by SPORTXTREME EVENTS</span>
            </div>
            <h2
              id="brackets-preview-heading"
              className="text-2xl sm:text-3xl font-condensed font-black uppercase tracking-tight text-white mt-1"
            >
              KNOCKOUT BRACKETS PREVIEW
            </h2>
          </div>

          <Link
            to={`/brackets?sport=${encodeURIComponent(selectedSportId)}&category=${encodeURIComponent(activeCategoryId)}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider transition-colors"
          >
            <span>View Full Bracket</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Sport + Category Interactive Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#FF0000]" />
              Select Sport (14 Disciplines)
            </span>
            <select
              value={selectedSportId}
              onChange={(e) => handleSportChange(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#171717] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000]"
            >
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.eventCategoryIds.length} Categories)
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#E2E2E2]" />
              Select Event Category
            </span>
            <select
              value={activeCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#171717] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000]"
            >
              {categoriesForSelectedSport.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Dynamic Knockout Progression Preview */}
        {previewBracket ? (
          <KnockoutBracketViewer bracket={previewBracket} compactPreview />
        ) : (
          <div className="p-8 bg-[#141414] border border-[#292929] text-center text-sm text-[#A1A1AA] font-mono">
            Official knockout draw for this category has not been published yet.
          </div>
        )}
      </section>
    </div>
  );
};
