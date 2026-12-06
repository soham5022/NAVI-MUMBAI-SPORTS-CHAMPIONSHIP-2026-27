import React, { useState } from 'react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_PLAYERS } from '../../data/players';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Award,
  Medal,
  Shield,
  ArrowRight,
  TrendingUp,
  Info,
  ChevronRight,
  Flame,
} from 'lucide-react';

export const Standings: React.FC = () => {
  const { getClubMedalSummary, matches } = useChampionshipStore();
  const [activeTab, setActiveTab] = useState<'clubs' | 'athletes'>('clubs');

  const medalTally = getClubMedalSummary();

  // Top athletes sorted by medals and wins
  const topAthletes = [...DEMO_PLAYERS].sort((a, b) => {
    const aTotalMedals = a.stats.medals.gold * 3 + a.stats.medals.silver * 2 + a.stats.medals.bronze;
    const bTotalMedals = b.stats.medals.gold * 3 + b.stats.medals.silver * 2 + b.stats.medals.bronze;
    if (bTotalMedals !== aTotalMedals) return bTotalMedals - aTotalMedals;
    return b.stats.matchesWon - a.stats.matchesWon;
  });

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#292929] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-3">
            <span className="w-1.5 h-1.5 bg-primary" />
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
              CHAMPIONSHIP MEDAL BOARD & PODIUM
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
            Standings & <span className="text-primary italic">Medal Tally</span>
          </h1>
          <p className="text-xs md:text-sm text-[#A1A1AA] mt-1.5 max-w-2xl font-sans leading-relaxed">
            Live aggregated achievements, gold/silver/bronze podium tallies, and championship points computed dynamically from verified match results.
          </p>
        </div>

        {/* Info Note on Affiliation */}
        <div className="p-3.5 bg-[#0A0A0A] border border-[#292929] border-l-2 border-l-primary text-xs text-[#A1A1AA] max-w-md flex items-start gap-3">
          <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
            <strong className="text-white uppercase font-condensed tracking-wide">Governance Rule:</strong> Matches are contested between individual athletes and registered squads. Club standings represent the aggregated points of affiliated athletes, not club-versus-club match entities.
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-4 border-b border-[#292929] pb-2">
        <button
          onClick={() => setActiveTab('clubs')}
          className={`pb-3 text-sm font-condensed font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'clubs'
              ? 'border-primary text-white'
              : 'border-transparent text-[#A1A1AA] hover:text-white'
          }`}
        >
          <Trophy className={`w-4 h-4 ${activeTab === 'clubs' ? 'text-primary' : 'text-[#A1A1AA]'}`} />
          <span>Club Medal Tally (Affiliated Summary)</span>
        </button>

        <button
          onClick={() => setActiveTab('athletes')}
          className={`pb-3 text-sm font-condensed font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'athletes'
              ? 'border-primary text-white'
              : 'border-transparent text-[#A1A1AA] hover:text-white'
          }`}
        >
          <Award className={`w-4 h-4 ${activeTab === 'athletes' ? 'text-primary' : 'text-[#A1A1AA]'}`} />
          <span>Athlete Honor Roll (Top Performers)</span>
        </button>
      </div>

      {/* Tab 1: Club Medal Tally Table */}
      {activeTab === 'clubs' && (
        <div className="space-y-6">
          <div className="bg-[#141414] border border-[#292929] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A0A0A] text-[#A1A1AA] uppercase tracking-wider font-condensed font-bold text-[13px] border-b border-[#292929]">
                  <tr>
                    <th className="py-4 px-4 text-center w-16">Rank</th>
                    <th className="py-4 px-4">Affiliated Sports Club / Institution</th>
                    <th className="py-4 px-4 text-center text-amber-400 font-extrabold">Gold 🥇</th>
                    <th className="py-4 px-4 text-center text-[#E2E2E2] font-extrabold">Silver 🥈</th>
                    <th className="py-4 px-4 text-center text-amber-600 font-extrabold">Bronze 🥉</th>
                    <th className="py-4 px-4 text-center font-bold text-white">Total Medals</th>
                    <th className="py-4 px-4 text-center text-primary font-black">Championship Pts</th>
                    <th className="py-4 px-4 text-right">Roster</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222] font-medium">
                  {medalTally.map((row) => {
                    const club = DEMO_CLUBS.find((c) => c.id === row.clubId);

                    return (
                      <tr
                        key={row.clubId}
                        className={`hover:bg-[#1C1C1C] transition-colors ${
                          row.rank === 1 ? 'bg-primary/5' : ''
                        }`}
                      >
                        {/* Rank */}
                        <td className="py-4 px-4 text-center font-score font-bold text-base">
                          {row.rank === 1 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 bg-amber-400 text-black font-black font-score">
                              1
                            </span>
                          ) : row.rank === 2 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 bg-[#E2E2E2] text-black font-black font-score">
                              2
                            </span>
                          ) : row.rank === 3 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 bg-amber-700 text-white font-black font-score">
                              3
                            </span>
                          ) : (
                            <span className="text-[#A1A1AA]">{row.rank}</span>
                          )}
                        </td>

                        {/* Club Identity */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 bg-[#080808] border border-[#292929] flex-shrink-0 flex items-center justify-center shadow-sm font-condensed font-black text-xs text-[#FF0000]">
                              {club?.code || 'CLB'}
                            </div>
                            <div>
                              <Link
                                to={`/clubs/${row.clubId}`}
                                className="font-sans font-semibold text-sm sm:text-base text-white hover:text-primary transition-colors block"
                              >
                                {club?.name || row.clubId}
                              </Link>
                              <span className="text-[11px] text-[#A1A1AA] block font-sans">
                                {club?.homeLocality} • Code: {club?.code}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Gold */}
                        <td className="py-4 px-4 text-center font-score font-bold text-base text-amber-400">
                          {row.gold}
                        </td>

                        {/* Silver */}
                        <td className="py-4 px-4 text-center font-score font-bold text-base text-[#E2E2E2]">
                          {row.silver}
                        </td>

                        {/* Bronze */}
                        <td className="py-4 px-4 text-center font-score font-bold text-base text-amber-600">
                          {row.bronze}
                        </td>

                        {/* Total Medals */}
                        <td className="py-4 px-4 text-center font-score font-bold text-base text-white">
                          {row.totalMedals}
                        </td>

                        {/* Total Points */}
                        <td className="py-4 px-4 text-center font-score font-bold text-lg text-primary">
                          {row.totalPoints}
                        </td>

                        {/* Club Page Link */}
                        <td className="py-4 px-4 text-right">
                          <Link
                            to={`/clubs/${row.clubId}`}
                            className="inline-flex items-center gap-1 text-xs font-condensed uppercase tracking-wider text-[#A1A1AA] hover:text-primary font-bold transition-colors"
                          >
                            <span>Profile</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Athlete Honor Roll */}
      {activeTab === 'athletes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {topAthletes.slice(0, 9).map((athlete, idx) => {
              const club = DEMO_CLUBS.find((c) => c.id === athlete.clubId);

              return (
                <div
                  key={athlete.id}
                  className="p-5 bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative">
                      <div className="w-14 h-14 overflow-hidden border border-[#292929] group-hover:border-primary transition-colors">
                        <img
                          src={athlete.avatar}
                          alt={athlete.fullName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute -top-1.5 -left-1.5 w-6 h-6 bg-primary text-white font-score font-bold text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="overflow-hidden">
                      <Link
                        to={`/players/${athlete.id}`}
                        className="font-condensed font-bold text-base text-white hover:text-primary transition-colors block truncate uppercase tracking-wide"
                      >
                        {athlete.fullName}
                      </Link>
                      <span className="text-xs text-[#A1A1AA] block truncate font-sans">
                        {club?.shortName || athlete.clubId}
                      </span>
                      <span className="text-[10px] text-primary uppercase font-condensed font-bold tracking-wider">
                        {athlete.registeredSportIds.join(' • ')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t border-[#222222]">
                    <div className="p-2 bg-[#0A0A0A] border border-[#292929]">
                      <span className="text-[10px] uppercase font-condensed font-bold text-amber-400 block">Gold</span>
                      <span className="font-score text-lg font-bold text-white">
                        {athlete.stats.medals.gold}
                      </span>
                    </div>
                    <div className="p-2 bg-[#0A0A0A] border border-[#292929]">
                      <span className="text-[10px] uppercase font-condensed font-bold text-[#E2E2E2] block">Silver</span>
                      <span className="font-score text-lg font-bold text-white">
                        {athlete.stats.medals.silver}
                      </span>
                    </div>
                    <div className="p-2 bg-[#0A0A0A] border border-[#292929]">
                      <span className="text-[10px] uppercase font-condensed font-bold text-amber-600 block">Bronze</span>
                      <span className="font-score text-lg font-bold text-white">
                        {athlete.stats.medals.bronze}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#A1A1AA] pt-1">
                    <span>
                      Win Rate: <strong className="text-emerald-400 font-score">{Math.round((athlete.stats.matchesWon / athlete.stats.matchesPlayed) * 100)}%</strong>
                    </span>
                    <Link
                      to={`/players/${athlete.id}`}
                      className="text-xs font-condensed font-bold text-primary hover:text-white uppercase tracking-wider flex items-center gap-1"
                    >
                      <span>View Profile</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
