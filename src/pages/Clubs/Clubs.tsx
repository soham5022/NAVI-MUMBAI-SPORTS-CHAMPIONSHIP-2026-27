import React from 'react';
import { Link } from 'react-router-dom';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_PLAYERS } from '../../data/players';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { Shield, Users, Trophy, ChevronRight, MapPin, ArrowRight } from 'lucide-react';

export const Clubs: React.FC = () => {
  const { getClubMedalSummary } = useChampionshipStore();
  const medalTally = getClubMedalSummary();

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#292929] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-bold tracking-wider text-[#E2E2E2] uppercase">
              AFFILIATED SPORTING HOUSES
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
            Participating <span className="text-primary italic">Clubs & Gymkhanas</span>
          </h1>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1.5 max-w-2xl font-sans leading-relaxed">
            All {DEMO_CLUBS.length} official accredited member sports institutions across Navi Mumbai fielding affiliated athletes and competitive squads across 14 championship disciplines.
          </p>
        </div>

        <Link
          to="/standings"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] hover:bg-[#1C1C1C] text-white border border-[#292929] hover:border-primary text-xs font-semibold uppercase tracking-wider transition-all"
        >
          <Trophy className="w-4 h-4 text-primary" />
          <span>View Club Medal Standings</span>
        </Link>
      </div>

      {/* Clubs Showcase Grid - All 4 Clubs Receive Equal Importance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {DEMO_CLUBS.map((club) => {
          const tally = medalTally.find((t) => t.clubId === club.id);
          const clubAthletes = DEMO_PLAYERS.filter((p) => p.clubId === club.id);

          return (
            <div
              key={club.id}
              className="group p-6 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all duration-300 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-mono font-bold text-[#A1A1AA] bg-[#0A0A0A] px-2 py-0.5 border border-[#292929]">
                    {club.code}
                  </span>
                  {tally && (
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2.5 py-0.5 border border-primary/30 uppercase tracking-wider">
                      RANK #{tally.rank}
                    </span>
                  )}
                </div>

                <div className="flex flex-col items-center text-center space-y-3 mb-4">
                  {/* Typographic Club Identifier Badge */}
                  <div className="w-20 h-20 rounded-xl bg-[#080808] border border-[#292929] shadow-md group-hover:border-[#FF0000]/50 transition-colors flex flex-col items-center justify-center">
                    <span className="font-condensed font-black text-xl tracking-widest text-[#FF0000]">
                      {club.code}
                    </span>
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#A1A1AA] mt-0.5">
                      CLUB
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-primary transition-colors font-sans">
                      {club.name}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] flex items-center justify-center gap-1 mt-1 font-sans">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <span>{club.homeLocality}</span>
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#A1A1AA] line-clamp-3 leading-relaxed font-sans">
                  {club.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#222222]">
                <div className="flex items-center justify-between text-xs text-[#E2E2E2] font-semibold">
                  <span>{clubAthletes.length * 3 || club.registeredParticipantCount} Athletes</span>
                  <span className="text-primary font-score text-sm">{tally?.totalMedals || 0} Medals</span>
                </div>

                <Link
                  to={`/clubs/${club.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#0A0A0A] group-hover:bg-primary text-[#E2E2E2] group-hover:text-white text-xs font-semibold uppercase tracking-wider border border-[#292929] group-hover:border-primary transition-all font-sans"
                >
                  <span>Explore Club Roster</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
