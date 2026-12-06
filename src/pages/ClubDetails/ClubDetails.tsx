import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_SPORTS } from '../../data/sports';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import {
  Shield,
  MapPin,
  Calendar,
  Users,
  Trophy,
  Award,
  ArrowLeft,
  ChevronRight,
  Info,
} from 'lucide-react';

export const ClubDetails: React.FC = () => {
  const { clubId } = useParams<{ clubId: string }>();
  const { matches, getClubMedalSummary } = useChampionshipStore();

  const club = DEMO_CLUBS.find((c) => c.id === clubId) || DEMO_CLUBS[0];
  const medalTally = getClubMedalSummary().find((t) => t.clubId === club.id);

  const affiliatedAthletes = DEMO_PLAYERS.filter((p) => p.clubId === club.id);
  const affiliatedMatches = matches.filter(
    (m) => m.participant1.clubId === club.id || m.participant2.clubId === club.id
  );

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#A1A1AA] font-sans">
        <Link to="/clubs" className="hover:text-white flex items-center gap-1 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5 text-primary" /> All Participating Clubs
        </Link>
        <span>/</span>
        <span className="text-primary font-bold">{club.name}</span>
      </div>

      {/* Club Banner Header */}
      <div className="bg-[#141414] border border-[#292929] p-6 md:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            {/* Typographic Club Identifier Badge */}
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl bg-[#080808] border border-[#292929] shadow-xl flex-shrink-0 flex flex-col items-center justify-center">
              <span className="font-condensed font-black text-3xl tracking-widest text-[#FF0000]">
                {club.code}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#A1A1AA] mt-1">
                AFFILIATED CLUB
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-xs font-mono font-bold text-[#A1A1AA] bg-[#0A0A0A] px-2 py-0.5 border border-[#292929]">
                  CODE: {club.code}
                </span>
                <span className="text-xs uppercase tracking-wider text-[#A1A1AA] font-sans">
                  Founded {club.foundedYear}
                </span>
                {medalTally && (
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-0.5 border border-primary/30 uppercase tracking-wider">
                    CHAMPIONSHIP RANK #{medalTally.rank}
                  </span>
                )}
              </div>

              <h1 className="text-2xl md:text-4xl font-bold text-white font-sans">
                {club.name}
              </h1>

              <p className="text-xs md:text-sm text-[#A1A1AA] flex items-center justify-center sm:justify-start gap-1 font-sans">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{club.homeLocality}</span>
              </p>

              <p className="text-xs md:text-sm text-[#A1A1AA] max-w-2xl leading-relaxed font-sans pt-1">
                {club.description}
              </p>
            </div>
          </div>

          {/* Medals Summary Box */}
          <div className="p-5 bg-[#0A0A0A] border border-[#292929] text-center space-y-3 flex-shrink-0 min-w-[240px]">
            <span className="text-[11px] uppercase font-bold text-primary block tracking-wider font-sans">
              Affiliated Medals Tally
            </span>
            <div className="flex items-center justify-center gap-4 text-xs font-sans">
              <div>
                <span className="text-amber-400 font-score block text-2xl font-bold">{medalTally?.gold || 0}</span>
                <span className="text-[#A1A1AA] text-[10px] uppercase font-bold">Gold 🥇</span>
              </div>
              <div className="h-8 w-px bg-[#292929]" />
              <div>
                <span className="text-[#E2E2E2] font-score block text-2xl font-bold">{medalTally?.silver || 0}</span>
                <span className="text-[#A1A1AA] text-[10px] uppercase font-bold">Silver 🥈</span>
              </div>
              <div className="h-8 w-px bg-[#292929]" />
              <div>
                <span className="text-amber-600 font-score block text-2xl font-bold">{medalTally?.bronze || 0}</span>
                <span className="text-[#A1A1AA] text-[10px] uppercase font-bold">Bronze 🥉</span>
              </div>
            </div>
            <div className="pt-2 border-t border-[#292929] text-xs font-score font-bold text-primary text-base">
              {medalTally?.totalPoints || 0} Championship Points
            </div>
          </div>
        </div>

        {/* Participating Sports Strip */}
        <div className="mt-8 pt-4 border-t border-[#222222] flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA] mr-2 font-sans">Represented Sports:</span>
          {club.sportsRepresented.map((sId) => {
            const sp = DEMO_SPORTS.find((s) => s.id === sId);
            return (
              <Link
                key={sId}
                to={`/sports/${sId}`}
                className="px-3 py-1 bg-[#0A0A0A] text-[#E2E2E2] hover:text-white border border-[#292929] hover:border-primary text-xs font-medium uppercase tracking-wider transition-colors font-sans"
              >
                {sp?.name || sId}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Affiliated Athletes Roster */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-white font-sans flex items-center gap-2 border-b border-[#292929] pb-3">
          <Users className="w-5 h-5 text-primary" />
          Affiliated Registered Athletes ({affiliatedAthletes.length})
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {affiliatedAthletes.map((ath) => (
            <Link
              key={ath.id}
              to={`/players/${ath.id}`}
              className="p-3.5 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all flex items-center gap-3 group"
            >
              <div className="w-10 h-10 overflow-hidden border border-[#292929] group-hover:border-primary flex-shrink-0 transition-colors">
                <img src={ath.avatar} alt={ath.fullName} className="w-full h-full object-cover" />
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs sm:text-sm font-semibold text-white group-hover:text-primary transition-colors truncate font-sans">
                  {ath.fullName}
                </h4>
                <span className="text-[10px] text-primary block uppercase font-mono">
                  {ath.registeredSportIds.join(' • ')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Affiliated Matches */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-white font-sans flex items-center gap-2 border-b border-[#292929] pb-3">
          <Trophy className="w-5 h-5 text-primary" />
          Matches Featuring {club.name} Athletes ({affiliatedMatches.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {affiliatedMatches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      </div>
    </div>
  );
};
