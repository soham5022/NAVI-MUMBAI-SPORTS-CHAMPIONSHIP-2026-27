import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_SPORTS } from '../../data/sports';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import {
  Trophy,
  Award,
  Shield,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  UserCheck,
} from 'lucide-react';

export const PlayerDetails: React.FC = () => {
  const { playerId } = useParams<{ playerId: string }>();
  const { matches } = useChampionshipStore();

  const player = DEMO_PLAYERS.find((p) => p.id === playerId) || DEMO_PLAYERS[0];
  const club = DEMO_CLUBS.find((c) => c.id === player.clubId);

  // Player's matches
  const playerMatches = matches.filter(
    (m) => m.participant1.id === player.id || m.participant2.id === player.id
  );

  const winPercentage =
    player.stats.matchesPlayed > 0
      ? Math.round((player.stats.matchesWon / player.stats.matchesPlayed) * 100)
      : 0;

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-condensed uppercase tracking-wider text-[#A1A1AA]">
        <Link to="/players" className="hover:text-white flex items-center gap-1 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5 text-primary" /> Athletes Directory
        </Link>
        <span>/</span>
        <span className="text-primary font-bold">{player.fullName}</span>
      </div>

      {/* Athlete Profile Card */}
      <div className="bg-[#141414] border border-[#292929] p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            <div className="relative">
              <div className="w-24 h-24 md:w-28 md:h-28 overflow-hidden border-2 border-[#292929] bg-[#0A0A0A]">
                <img
                  src={player.avatar}
                  alt={player.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -bottom-2 -right-2 px-2 py-0.5 bg-primary text-white font-condensed font-black text-xs uppercase tracking-wider">
                {player.ageCategory}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="text-xs font-mono font-bold text-[#A1A1AA] bg-[#0A0A0A] px-2 py-0.5 border border-[#292929]">
                  ID: {player.id}
                </span>
                <span className="text-xs font-condensed font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/30 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> Accredited Participant
                </span>
              </div>

              <h1 className="text-2xl md:text-4xl font-black text-white font-condensed uppercase tracking-tight">
                {player.fullName}
              </h1>

              {club && (
                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-sans">
                  <span className="text-[#A1A1AA]">Affiliated Club:</span>
                  <Link
                    to={`/clubs/${club.id}`}
                    className="font-condensed font-bold text-sm text-primary hover:underline uppercase tracking-wide flex items-center gap-1"
                  >
                    <span>{club.name}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {player.bio && (
                <p className="text-xs md:text-sm text-[#A1A1AA] max-w-xl leading-relaxed font-sans pt-1">
                  {player.bio}
                </p>
              )}
            </div>
          </div>

          {/* Quick Win/Loss Box */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-[#0A0A0A] border border-[#292929] text-center min-w-[280px]">
            <div className="px-2">
              <span className="text-[10px] uppercase font-condensed font-bold text-[#A1A1AA] block tracking-wider">Matches</span>
              <span className="font-score text-2xl font-bold text-white">
                {player.stats.matchesPlayed}
              </span>
            </div>
            <div className="px-2 border-x border-[#292929]">
              <span className="text-[10px] uppercase font-condensed font-bold text-emerald-400 block tracking-wider">Won</span>
              <span className="font-score text-2xl font-bold text-emerald-400">
                {player.stats.matchesWon}
              </span>
            </div>
            <div className="px-2">
              <span className="text-[10px] uppercase font-condensed font-bold text-primary block tracking-wider">Win Rate</span>
              <span className="font-score text-2xl font-bold text-primary">
                {winPercentage}%
              </span>
            </div>
          </div>
        </div>

        {/* Registered Disciplines Strip */}
        <div className="mt-6 pt-4 border-t border-[#222222] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-condensed font-bold uppercase tracking-wider text-[#A1A1AA]">Registered Sports:</span>
            <div className="flex flex-wrap gap-1.5">
              {player.registeredSportIds.map((sId) => (
                <Link
                  key={sId}
                  to={`/sports/${sId}`}
                  className="px-2.5 py-0.5 bg-[#0A0A0A] text-[#E2E2E2] hover:text-white uppercase font-condensed font-bold text-xs border border-[#292929] hover:border-primary transition-colors"
                >
                  {sId}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 font-score text-sm">
            <span className="text-[#A1A1AA] font-sans text-xs">Medals:</span>
            <span className="text-amber-400 font-bold">{player.stats.medals.gold} Gold 🥇</span>
            <span className="text-[#E2E2E2] font-bold">{player.stats.medals.silver} Silver 🥈</span>
            <span className="text-amber-600 font-bold">{player.stats.medals.bronze} Bronze 🥉</span>
          </div>
        </div>
      </div>

      {/* Matches Section */}
      <div className="space-y-6">
        <h3 className="text-xl font-black text-white font-condensed uppercase tracking-wider flex items-center gap-2 border-b border-[#292929] pb-3">
          <Trophy className="w-5 h-5 text-primary" />
          Championship Draws & Matches for {player.fullName}
        </h3>

        {playerMatches.length === 0 ? (
          <div className="p-8 text-center bg-[#141414] border border-[#292929] text-[#A1A1AA] text-xs font-sans">
            No active draws logged yet for this participant.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {playerMatches.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
