import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_SPORTS } from '../../data/sports';
import { Search, Trophy, Shield, Award, Users, ChevronRight, UserCheck } from 'lucide-react';

export const Players: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClub, setSelectedClub] = useState('all');
  const [selectedSport, setSelectedSport] = useState('all');

  const filteredPlayers = useMemo(() => {
    return DEMO_PLAYERS.filter((player) => {
      if (selectedClub !== 'all' && player.clubId !== selectedClub) return false;
      if (selectedSport !== 'all' && !player.registeredSportIds.includes(selectedSport)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          player.fullName.toLowerCase().includes(q) ||
          player.displayName.toLowerCase().includes(q) ||
          player.id.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [searchQuery, selectedClub, selectedSport]);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#292929] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <Users className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
              OFFICIAL ATHLETE REGISTRATION ROSTER
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
            Registered <span className="text-primary italic">Athletes</span>
          </h1>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1.5 max-w-2xl font-sans leading-relaxed">
            {DEMO_PLAYERS.length} accredited athletes representing affiliated Navi Mumbai sports clubs and institutions. Verified records and tournament statistics.
          </p>
        </div>

        <div className="text-xs text-[#A1A1AA] p-3 bg-[#0A0A0A] border border-[#292929] border-l-2 border-l-primary flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-primary flex-shrink-0" />
          <span className="font-sans text-[11px]">Accredited participants verified under ASA & SportXtreme competition guidelines.</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#141414] border border-[#292929] p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A1A1AA]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search athlete by name or ID (e.g. 'Aryan', 'ply-101')..."
              className="w-full bg-[#0A0A0A] border border-[#292929] px-4 py-2.5 pl-10 text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-primary transition-colors font-sans"
            />
          </div>

          <div>
            <select
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#292929] px-3 py-2.5 text-xs text-[#E2E2E2] focus:outline-none focus:border-primary transition-colors font-sans"
            >
              <option value="all">All Affiliated Clubs ({DEMO_CLUBS.length})</option>
              {DEMO_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              className="w-full bg-[#0A0A0A] border border-[#292929] px-3 py-2.5 text-xs text-[#E2E2E2] focus:outline-none focus:border-primary transition-colors font-sans"
            >
              <option value="all">All 14 Sports ({DEMO_SPORTS.length})</option>
              {DEMO_SPORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Players Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="p-12 text-center bg-[#141414] border border-[#292929] space-y-3">
          <Users className="w-10 h-10 text-[#71717A] mx-auto" />
          <h3 className="text-base font-condensed font-bold uppercase text-white tracking-wide">
            No athletes matched your query
          </h3>
          <p className="text-xs text-[#A1A1AA] font-sans">Try clearing search filters or modifying criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredPlayers.map((player) => {
            const club = DEMO_CLUBS.find((c) => c.id === player.clubId);

            return (
              <div
                key={player.id}
                className="group p-5 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all duration-300 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-[10px] font-mono font-bold text-[#A1A1AA] bg-[#0A0A0A] px-2 py-0.5 border border-[#292929]">
                      {player.id}
                    </span>
                    <span className="text-[10px] font-condensed font-bold text-primary uppercase tracking-wider">
                      {player.ageCategory}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 mb-3">
                    <div className="w-14 h-14 overflow-hidden border border-[#292929] group-hover:border-primary transition-colors flex-shrink-0">
                      <img
                        src={player.avatar}
                        alt={player.fullName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                    </div>

                    <div className="overflow-hidden">
                      <h3 className="text-sm sm:text-base font-semibold text-white group-hover:text-primary transition-colors truncate font-sans">
                        {player.fullName}
                      </h3>
                      <Link
                        to={`/clubs/${player.clubId}`}
                        className="text-xs text-[#A1A1AA] hover:text-white transition-colors block truncate font-sans"
                      >
                        {club?.shortName || player.clubId}
                      </Link>
                    </div>
                  </div>

                  {/* Sport Badges */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {player.registeredSportIds.map((sId) => (
                      <span
                        key={sId}
                        className="px-2 py-0.5 text-[10px] font-condensed font-bold uppercase tracking-wider bg-[#0A0A0A] text-[#E2E2E2] border border-[#292929] group-hover:border-primary/30"
                      >
                        {sId}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#222222] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-score font-bold text-base text-primary">
                      {player.stats.matchesWon}W
                    </span>{' '}
                    <span className="text-[#71717A]">/</span>{' '}
                    <span className="font-score font-bold text-base text-[#A1A1AA]">
                      {player.stats.matchesPlayed}M
                    </span>
                  </div>

                  <Link
                    to={`/players/${player.id}`}
                    className="inline-flex items-center gap-1 font-condensed font-bold uppercase tracking-wider text-xs text-[#E2E2E2] group-hover:text-primary transition-colors"
                  >
                    <span>Profile</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
