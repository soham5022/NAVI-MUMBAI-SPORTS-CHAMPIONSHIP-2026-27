import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_PLAYERS } from '../../data/players';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import { Search, Trophy, ArrowRight } from 'lucide-react';

export const Sports: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const { matches } = useChampionshipStore();

  const filteredSports = DEMO_SPORTS.filter((sport) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      sport.name.toLowerCase().includes(q) ||
      sport.code.toLowerCase().includes(q) ||
      sport.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292929] pb-6">
        <div>
          <span className="text-xs font-condensed font-black uppercase tracking-widest text-primary">
            CHAMPIONSHIP DISCIPLINES DIRECTORY
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed uppercase italic mt-1">
            All 14 Championship Sports
          </h1>
          <p className="text-xs md:text-sm text-text-secondary mt-1 max-w-2xl">
            Explore rules, registered athletes, live scoreboards, and tournament draws across all Olympic and traditional sports.
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full md:w-72 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sport (e.g. Badminton, TT, Cricket)..."
            className="w-full bg-[#141414] border border-[#292929] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary font-condensed uppercase"
          />
        </div>
      </div>

      {/* Grid of 14 Sports */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {filteredSports.map((sport) => {
          const liveCount = matches.filter(
            (m) => m.sportId === sport.id && m.status === 'live'
          ).length;
          const categories = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sport.id);
          const players = DEMO_PLAYERS.filter((p) => p.registeredSportIds.includes(sport.id));

          return (
            <div
              key={sport.id}
              className="group rounded-2xl bg-[#141414] border border-[#292929] hover:border-primary/60 overflow-hidden shadow-card-elevated transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              {/* Image banner */}
              <div className="relative h-44 overflow-hidden bg-black">
                <img
                  src={sport.heroImage}
                  alt={sport.name}
                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 filter brightness-90 group-hover:brightness-100"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/40 to-transparent" />

                <div className="absolute top-3 left-3">
                  <span className="bg-black/85 backdrop-blur-sm text-white text-xs font-condensed font-black px-2 py-0.5 rounded border border-[#292929] font-mono">
                    {sport.code}
                  </span>
                </div>

                {liveCount > 0 && (
                  <div className="absolute top-3 right-3">
                    <LiveBadge size="sm" label={`${liveCount} LIVE`} />
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-xl font-condensed font-black uppercase text-white group-hover:text-primary transition-colors">
                    {sport.name}
                  </h3>
                  <p className="text-xs text-text-secondary mt-1.5 line-clamp-2 leading-relaxed">
                    {sport.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#292929]">
                  <div className="flex items-center justify-between text-xs text-text-secondary font-condensed uppercase tracking-wider">
                    <span>{categories.length} Event Categories</span>
                    <span className="text-white font-bold">{players.length * 3 || 12}+ Athletes</span>
                  </div>

                  <Link
                    to={`/sports/${sport.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded bg-[#0A0A0A] group-hover:bg-primary text-secondary group-hover:text-white text-xs font-condensed font-black uppercase tracking-wider transition-all shadow-sm border border-[#292929] group-hover:border-primary"
                  >
                    <span>View Sport Centre</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
