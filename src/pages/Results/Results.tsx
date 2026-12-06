import React, { useState, useMemo } from 'react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_CLUBS } from '../../data/clubs';
import { Link } from 'react-router-dom';
import {
  Award,
  Search,
  CheckCircle2,
  Trophy,
  ArrowRight,
} from 'lucide-react';

export const Results: React.FC = () => {
  const { matches } = useChampionshipStore();

  const [selectedSport, setSelectedSport] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const completedMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status !== 'completed' && m.status !== 'walkover' && m.status !== 'withdrawal') return false;
      if (selectedSport !== 'all' && m.sportId !== selectedSport) return false;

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
  }, [matches, selectedSport, searchQuery]);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#292929] pb-6">
        <div>
          <span className="text-xs font-condensed font-black uppercase tracking-widest text-success flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            VERIFIED OFFICIAL RESULTS • MANAGED BY SPORTXTREME EVENTS
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-white font-condensed uppercase italic mt-1">
            Championship Results
          </h1>
          <p className="text-xs md:text-sm text-text-secondary mt-1">
            Concluded matches, podium finishes, and certified scorecards signed off by chief referees.
          </p>
        </div>

        <Link
          to="/standings"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary hover:bg-primary-hover text-white text-xs font-condensed font-black uppercase tracking-widest shadow-red-subtle transition-all clip-angular"
        >
          <Trophy className="w-4 h-4" />
          <span>View Medal Tally</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-[#141414] border border-[#292929] p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search winning athlete, club, or match ID..."
              className="w-full bg-black border border-[#292929] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary font-condensed uppercase"
            />
          </div>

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
        </div>
      </div>

      {/* Results Cards List */}
      {completedMatches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#141414] border border-[#292929] space-y-3">
          <Award className="w-10 h-10 text-text-muted mx-auto" />
          <h3 className="text-base font-condensed font-black uppercase text-white">No completed results found</h3>
          <p className="text-xs text-text-secondary">
            Completed matches will automatically populate here once concluded by court officials.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {completedMatches.map((match) => {
            const winner =
              match.winnerId === match.participant1.id
                ? match.participant1
                : match.participant2;
            const runnerUp =
              match.winnerId === match.participant1.id
                ? match.participant2
                : match.participant1;

            const winnerClub = DEMO_CLUBS.find((c) => c.id === winner.clubId);
            const runnerUpClub = DEMO_CLUBS.find((c) => c.id === runnerUp.clubId);

            return (
              <div
                key={match.id}
                className="group p-6 rounded-2xl bg-[#141414] border border-[#292929] hover:border-[#3A3A3A] shadow-card-elevated transition-all flex flex-col justify-between space-y-4"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-condensed font-black uppercase tracking-wider text-primary bg-black px-2 py-0.5 rounded border border-[#292929]">
                      {match.sportId}
                    </span>
                    <span className="text-xs text-text-secondary font-condensed uppercase">
                      {match.round}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[10px] font-condensed font-bold text-success bg-success/10 px-2.5 py-0.5 rounded border border-success/30 uppercase tracking-wider">
                    <CheckCircle2 className="w-3 h-3" /> OFFICIAL RESULT
                  </span>
                </div>

                {/* Match Winner & Runner-up layout */}
                <div className="space-y-3">
                  {/* Winner Row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-black border border-success/40">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border border-success bg-[#080808] flex items-center justify-center flex-shrink-0 font-condensed font-black text-[10px] text-success">
                        {winnerClub?.code || winner.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <strong className="text-base font-condensed font-black uppercase tracking-tight text-white">
                            {winner.name}
                          </strong>
                          <Award className="w-4 h-4 text-success" />
                        </div>
                        <span className="text-[10px] text-text-secondary font-condensed uppercase tracking-wider">
                          {winnerClub?.name || winner.clubId}
                        </span>
                      </div>
                    </div>

                    <span className="text-xs font-condensed font-black uppercase tracking-widest text-success bg-success/15 px-2.5 py-1 rounded">
                      WINNER
                    </span>
                  </div>

                  {/* Runner-up Row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#0A0A0A] border border-[#292929]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border border-[#292929] bg-[#080808] flex items-center justify-center flex-shrink-0 font-condensed font-black text-[10px] text-[#A1A1AA]">
                        {runnerUpClub?.code || 'RU'}
                      </div>
                      <div>
                        <span className="text-sm font-condensed font-bold uppercase text-text-secondary block">
                          {runnerUp.name}
                        </span>
                        <span className="text-[10px] text-text-muted font-condensed uppercase">
                          {runnerUpClub?.shortName || runnerUp.clubId}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-condensed font-bold text-text-muted uppercase tracking-wider">
                      Runner-up
                    </span>
                  </div>
                </div>

                {/* Score Summary & Detail Button */}
                <div className="pt-2 border-t border-[#292929] flex items-center justify-between text-xs">
                  <div className="font-mono text-xs font-bold text-secondary">
                    {match.score.summaryText || 'Match Score Verified'}
                  </div>

                  <Link
                    to={`/matches/${match.id}`}
                    className="inline-flex items-center gap-1 font-condensed font-bold uppercase tracking-wider text-secondary hover:text-primary transition-colors"
                  >
                    <span>Full Scorecard</span>
                    <ArrowRight className="w-3.5 h-3.5 text-primary" />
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
