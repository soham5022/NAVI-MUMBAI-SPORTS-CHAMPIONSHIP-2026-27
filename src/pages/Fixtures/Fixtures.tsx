import React, { useState, useMemo } from 'react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_VENUES } from '../../data/venues';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Search,
  MapPin,
  Clock,
  ArrowRight,
} from 'lucide-react';

export const Fixtures: React.FC = () => {
  const { matches } = useChampionshipStore();

  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [selectedVenue, setSelectedVenue] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    matches.forEach((m) => {
      const d = m.scheduledTime.split('T')[0];
      dates.add(d);
    });
    return Array.from(dates).sort();
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status === 'bye') return false;
      if (selectedSport !== 'all' && m.sportId !== selectedSport) return false;
      if (selectedVenue !== 'all' && m.venueId !== selectedVenue) return false;
      if (selectedDate !== 'all' && !m.scheduledTime.startsWith(selectedDate)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const p1 = m.participant1.name.toLowerCase();
        const p2 = m.participant2.name.toLowerCase();
        const mNum = m.matchNumber.toLowerCase();
        const sport = m.sportId.toLowerCase();
        return p1.includes(q) || p2.includes(q) || mNum.includes(q) || sport.includes(q);
      }

      return true;
    });
  }, [matches, selectedSport, selectedVenue, selectedDate, searchQuery]);

  const groupedByDate = useMemo(() => {
    const map: Record<string, typeof matches> = {};
    filteredMatches.forEach((m) => {
      const dateKey = new Date(m.scheduledTime).toLocaleDateString([], {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(m);
    });
    return map;
  }, [filteredMatches]);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292929] pb-6">
        <div>
          <span className="text-xs font-condensed font-black uppercase tracking-widest text-primary">
            CHAMPIONSHIP SCHEDULE & TIMETABLE
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed uppercase italic mt-1">
            Fixtures & Schedules
          </h1>
          <p className="text-xs md:text-sm text-text-secondary mt-1">
            Complete schedule of round-robin stages, knockouts, and medal rounds across all venues.
          </p>
        </div>

        <Link
          to="/live-scores"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary hover:bg-primary-hover text-white text-xs font-condensed font-black uppercase tracking-widest shadow-red-subtle transition-all clip-angular"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>View Live Matches</span>
        </Link>
      </div>

      {/* Date Quick Selector Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        <button
          onClick={() => setSelectedDate('all')}
          className={`flex-shrink-0 px-4 py-2 rounded text-xs font-condensed font-black uppercase tracking-wider transition-all ${selectedDate === 'all'
              ? 'bg-[#FB0102] text-white shadow-red-subtle'
              : 'bg-[#141414] text-text-secondary hover:text-white border border-[#292929]'
            }`}
        >
          All Championship Dates
        </button>

        {availableDates.map((dateStr) => {
          const dateObj = new Date(dateStr);
          const label = dateObj.toLocaleDateString([], {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });
          return (
            <button
              key={dateStr}
              onClick={() => setSelectedDate(dateStr)}
              className={`flex-shrink-0 px-3.5 py-2 rounded text-xs font-condensed font-bold uppercase tracking-wider transition-all ${selectedDate === dateStr
                  ? 'bg-[#FB0102] text-white shadow-red-subtle'
                  : 'bg-[#141414] text-text-secondary hover:text-white border border-[#292929]'
                }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-[#141414] border border-[#292929] p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          {/* Search by Participant */}
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search athlete, club or match ID..."
              className="w-full bg-black border border-[#292929] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary font-condensed uppercase"
            />
          </div>

          {/* Sport Filter */}
          <div>
            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              className="w-full bg-black border border-[#292929] rounded-xl px-3 py-2 text-xs text-text-secondary focus:outline-none font-condensed uppercase tracking-wider"
            >
              <option value="all">All 14 Sports</option>
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Venue Filter */}
          <div>
            <select
              value={selectedVenue}
              onChange={(e) => setSelectedVenue(e.target.value)}
              className="w-full bg-black border border-[#292929] rounded-xl px-3 py-2 text-xs text-text-secondary focus:outline-none font-condensed uppercase tracking-wider"
            >
              <option value="all">All Venues</option>
              {DEMO_VENUES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Matches List / Grouped Schedules */}
      {filteredMatches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#141414] border border-[#292929] space-y-3">
          <Calendar className="w-10 h-10 text-text-muted mx-auto" />
          <h3 className="text-base font-condensed font-black uppercase text-white">No fixtures match your criteria</h3>
          <p className="text-xs text-text-secondary">
            Try resetting your search query or selecting another competition date.
          </p>
          <button
            onClick={() => {
              setSelectedDate('all');
              setSelectedSport('all');
              setSelectedVenue('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded bg-primary text-white text-xs font-condensed font-black uppercase tracking-wider"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(groupedByDate).map(([dateLabel, dayMatches]) => (
            <div key={dateLabel} className="space-y-4">
              {/* Day Header */}
              <div className="flex items-center gap-3 border-b border-[#292929] pb-2">
                <div className="p-2 rounded bg-[#FB0102]/15 text-primary border border-[#FB0102]/30">
                  <Calendar className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-condensed font-black uppercase tracking-wider text-white">{dateLabel}</h2>
                <span className="text-xs text-text-secondary font-mono">
                  ({dayMatches.length} Matches)
                </span>
              </div>

              {/* Day Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {dayMatches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
