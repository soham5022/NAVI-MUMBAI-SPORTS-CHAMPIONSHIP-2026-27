import React, { useState, useMemo } from 'react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_VENUES } from '../../data/venues';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import { SportScoreDisplay } from '../../components/scoreboard/SportScoreDisplay';
import { Link } from 'react-router-dom';
import {
  Radio,
  Search,
  Filter,
  Grid,
  List,
  ChevronRight,
  Trophy,
} from 'lucide-react';

export const LiveScores: React.FC = () => {
  const { matches, disabledSportIds, disabledCategoryIds } = useChampionshipStore();

  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'live' | 'upcoming' | 'completed'>('live');
  const [selectedVenue, setSelectedVenue] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const visibleMatches = useMemo(
    () =>
      matches.filter(
        (m) =>
          !disabledSportIds.includes(m.sportId) &&
          !disabledCategoryIds.includes(m.categoryId)
      ),
    [matches, disabledSportIds, disabledCategoryIds]
  );

  const liveMatches = visibleMatches.filter((m) => m.status === 'live');
  const orderedFeatured = useMemo(
    () =>
      liveMatches
        .filter((m) => m.featuredRank != null || m.isFeatured)
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99)),
    [liveMatches]
  );
  const featuredMatch = orderedFeatured[0];

  // Filtered Matches
  const filteredMatches = useMemo(() => {
    return visibleMatches.filter((m) => {
      if (selectedStatus !== 'all') {
        if (selectedStatus === 'upcoming') {
          if (m.status !== 'upcoming' && m.status !== 'scheduled') return false;
        } else if (m.status !== selectedStatus) {
          return false;
        }
      }
      if (selectedSport !== 'all' && m.sportId !== selectedSport) return false;
      if (selectedVenue !== 'all' && m.venueId !== selectedVenue) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const p1Name = m.participant1.name.toLowerCase();
        const p2Name = m.participant2.name.toLowerCase();
        const matchNum = m.matchNumber.toLowerCase();
        const sportName = m.sportId.toLowerCase();
        return (
          p1Name.includes(query) ||
          p2Name.includes(query) ||
          matchNum.includes(query) ||
          sportName.includes(query)
        );
      }

      return true;
    });
  }, [visibleMatches, selectedStatus, selectedSport, selectedVenue, searchQuery]);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Top Broadcasting Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292929] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#FB0102] animate-ping" />
            <span className="text-xs font-condensed font-black uppercase tracking-widest text-primary">
              BROADCAST CONTROL CENTRE • MANAGED BY SPORTXTREME EVENTS
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed uppercase italic">
            Live Match Centre
          </h1>
          <p className="text-xs md:text-sm text-text-secondary mt-1">
            Real-time multi-sport computerized court feeds. Synchronized with live match umpire consoles.
          </p>
        </div>

        {/* Live Status Counter & Branding */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-[#141414] border border-[#292929] flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
            <div className="text-xs font-condensed uppercase tracking-wider">
              <span className="font-score font-bold text-base text-white">{liveMatches.length}</span>{' '}
              <span className="text-text-secondary">Simultaneous Live Feeds</span>
            </div>
          </div>

          <Link
            to="/championship"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#171717] hover:bg-[#222222] text-white border border-[#292929] text-xs font-condensed font-bold uppercase tracking-widest transition-colors"
          >
            <span>Championship Hub</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#FF0000]" />
          </Link>
        </div>
      </div>

      {/* Featured Live Match Banner */}
      {featuredMatch && selectedStatus !== 'completed' && (
        <div className="relative rounded-2xl bg-[#141414] border border-[#FB0102]/60 p-6 md:p-8 shadow-card-elevated overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#FB0102]/5 blur-[100px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FB0102] to-transparent" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2">
                <LiveBadge size="sm" />
                <span className="text-xs font-condensed font-black uppercase tracking-wider text-primary">
                  FEATURED CENTRE COURT SHOWCASE
                </span>
                <span className="text-xs text-text-muted font-mono">
                  • {featuredMatch.matchNumber}
                </span>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-left flex-1">
                  <h3 className="text-xl md:text-3xl font-condensed font-black uppercase text-white truncate">
                    {featuredMatch.participant1.name}
                  </h3>
                  <span className="text-xs text-text-secondary font-condensed uppercase tracking-wider">
                    {featuredMatch.participant1.clubId}
                  </span>
                </div>

                <div className="px-3 flex-shrink-0">
                  <SportScoreDisplay match={featuredMatch} />
                </div>

                <div className="text-right flex-1">
                  <h3 className="text-xl md:text-3xl font-condensed font-black uppercase text-white truncate">
                    {featuredMatch.participant2.name}
                  </h3>
                  <span className="text-xs text-text-secondary font-condensed uppercase tracking-wider">
                    {featuredMatch.participant2.clubId}
                  </span>
                </div>
              </div>

              {featuredMatch.score.summaryText && (
                <p className="text-xs text-text-secondary font-semibold bg-black py-1.5 px-3 rounded border border-[#292929] inline-block font-mono">
                  {featuredMatch.score.summaryText}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Link
                to={`/matches/${featuredMatch.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-white hover:bg-secondary text-black text-xs font-condensed font-black uppercase tracking-widest shadow transition-all clip-angular"
              >
                <span>Full Match Centre</span>
                <ChevronRight className="w-4 h-4 text-primary" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sport Category Tabs Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
          <button
            onClick={() => setSelectedSport('all')}
            className={`flex-shrink-0 px-4 py-2 rounded text-xs font-condensed font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              selectedSport === 'all'
                ? 'bg-[#FB0102] text-white shadow-red-subtle'
                : 'bg-[#141414] text-text-secondary hover:text-white border border-[#292929]'
            }`}
          >
            <span>All Sports (14)</span>
          </button>

          {DEMO_SPORTS.map((sport) => {
            const count = matches.filter(
              (m) => m.sportId === sport.id && (selectedStatus === 'all' || m.status === selectedStatus)
            ).length;
            const liveCount = matches.filter(
              (m) => m.sportId === sport.id && m.status === 'live'
            ).length;

            return (
              <button
                key={sport.id}
                onClick={() => setSelectedSport(sport.id)}
                className={`flex-shrink-0 px-3.5 py-2 rounded text-xs font-condensed font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                  selectedSport === sport.id
                    ? 'bg-[#FB0102] text-white shadow-red-subtle'
                    : 'bg-[#141414] text-text-secondary hover:text-white border border-[#292929]'
                }`}
              >
                <span>{sport.name}</span>
                {liveCount > 0 ? (
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                ) : (
                  <span className="text-[10px] text-text-muted font-mono">({count})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-[#141414] border border-[#292929] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Segment Control */}
          <div className="flex items-center rounded-xl bg-black p-1 border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider">
            <button
              onClick={() => setSelectedStatus('live')}
              className={`px-3.5 py-1.5 rounded transition-all flex items-center gap-1.5 ${
                selectedStatus === 'live'
                  ? 'bg-primary text-white shadow'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Live ({liveMatches.length})</span>
            </button>
            <button
              onClick={() => setSelectedStatus('all')}
              className={`px-3.5 py-1.5 rounded transition-all ${
                selectedStatus === 'all'
                  ? 'bg-[#1C1C1C] text-white shadow'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              All Matches ({matches.length})
            </button>
            <button
              onClick={() => setSelectedStatus('upcoming')}
              className={`px-3.5 py-1.5 rounded transition-all ${
                selectedStatus === 'upcoming'
                  ? 'bg-[#1C1C1C] text-white shadow'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setSelectedStatus('completed')}
              className={`px-3.5 py-1.5 rounded transition-all ${
                selectedStatus === 'completed'
                  ? 'bg-[#1C1C1C] text-white shadow'
                  : 'text-text-secondary hover:text-white'
              }`}
            >
              Completed
            </button>
          </div>

          {/* Search Input */}
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search player, club, match ID (e.g. 'M-BDM-08', 'Aryan')..."
              className="w-full bg-black border border-[#292929] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary"
            />
          </div>

          {/* Venue Filter & View Mode */}
          <div className="flex items-center gap-3">
            <select
              value={selectedVenue}
              onChange={(e) => setSelectedVenue(e.target.value)}
              className="bg-black border border-[#292929] rounded-xl px-3 py-2 text-xs text-text-secondary focus:outline-none font-condensed uppercase tracking-wider"
            >
              <option value="all">All Venues</option>
              {DEMO_VENUES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>

            <div className="hidden sm:flex items-center bg-black rounded-xl p-1 border border-[#292929]">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-[#1C1C1C] text-white' : 'text-text-muted'}`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-[#1C1C1C] text-white' : 'text-text-muted'}`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Matches Grid / List */}
      {filteredMatches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#141414] border border-[#292929] space-y-3">
          <Trophy className="w-10 h-10 text-text-muted mx-auto" />
          <h3 className="text-base font-condensed font-black uppercase text-white">No matches found for current filter</h3>
          <p className="text-xs text-text-secondary max-w-sm mx-auto">
            Try switching the status toggle to 'All Matches' or select a different sport above.
          </p>
          <button
            onClick={() => {
              setSelectedSport('all');
              setSelectedStatus('all');
              setSelectedVenue('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded bg-primary text-white text-xs font-condensed font-black uppercase tracking-wider"
          >
            Clear All Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMatches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      ) : (
        /* List View */
        <div className="space-y-3">
          {filteredMatches.map((match) => (
            <div
              key={match.id}
              className="p-4 rounded-xl bg-[#141414] border border-[#292929] hover:border-[#3A3A3A] flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-condensed font-black uppercase tracking-wider px-2 py-0.5 rounded bg-black text-primary border border-[#292929]">
                  {match.sportId}
                </span>
                <span className="text-xs text-text-secondary font-mono">{match.matchNumber}</span>
                {match.status === 'live' ? (
                  <LiveBadge size="sm" />
                ) : (
                  <span className="text-xs font-condensed font-bold uppercase text-text-muted">{match.status}</span>
                )}
              </div>

              <div className="flex items-center justify-between md:justify-center gap-6 flex-1">
                <span className="font-condensed font-bold text-sm uppercase text-white truncate max-w-[150px]">
                  {match.participant1.name}
                </span>
                <SportScoreDisplay match={match} />
                <span className="font-condensed font-bold text-sm uppercase text-white truncate max-w-[150px]">
                  {match.participant2.name}
                </span>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3 text-xs text-text-secondary">
                <span className="truncate max-w-[120px] font-condensed text-[11px]">{match.venueId}</span>
                <Link
                  to={`/matches/${match.id}`}
                  className="px-3 py-1.5 rounded bg-black hover:bg-[#1C1C1C] text-secondary hover:text-white font-condensed font-bold uppercase tracking-wider border border-[#292929]"
                >
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
