// ============================================================================
// SPORTXTREME EVENTS — Event Category Details (/sports/:sportId/:categoryId)
// Separate fixtures, live scores, results, competitors, and knockout draw per category
// ============================================================================

import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_TEAMS } from '../../data/teams';
import { DEMO_CLUBS } from '../../data/clubs';
import { getCategoryRoster } from '../../data/brackets';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { isDemoMode } from '../../config/app-mode';
import { generateKnockoutBracket } from '../../features/knockout/knockout-engine';
import { KnockoutBracketViewer } from '../../features/knockout/components/KnockoutBracketViewer';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  GitBranch,
  Radio,
  Trophy,
  Users,
} from 'lucide-react';

export const SportCategoryDetails: React.FC = () => {
  const { sportId, categoryId } = useParams<{ sportId: string; categoryId: string }>();
  const navigate = useNavigate();
  const { matches, brackets } = useChampionshipStore();

  const sport = DEMO_SPORTS.find((s) => s.id === sportId);
  const category = DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);

  const siblingCategories = useMemo(() => {
    if (!sport) return [];
    return DEMO_EVENT_CATEGORIES.filter((c) => sport.eventCategoryIds.includes(c.id));
  }, [sport]);

  const categoryMatches = useMemo(() => {
    if (!sport || !category) return [];
    return matches.filter((m) => m.sportId === sport.id && m.categoryId === category.id);
  }, [matches, sport, category]);

  const liveMatches = categoryMatches.filter((m) => m.status === 'live');
  const upcomingMatches = categoryMatches.filter((m) => m.status === 'upcoming' || m.status === 'scheduled');
  const completedMatches = categoryMatches.filter(
    (m) => m.status === 'completed' || m.status === 'walkover' || m.status === 'withdrawal'
  );

  // Strictly category-isolated entrants (never mixed with unrelated categories)
  const players = useChampionshipStore((s) => s.players);
  const categoryRoster = useMemo(() => {
    if (!sport || !category) return [];
    if (!isDemoMode()) {
      return players
        .filter((p) => p.registeredCategoryIds.includes(category.id))
        .map((p, idx) => ({
          id: p.id,
          name: p.fullName,
          clubId: p.clubId,
          clubName: DEMO_CLUBS.find((c) => c.id === p.clubId)?.name || p.clubId,
          isTeam: category.type === 'team' || category.type === 'doubles',
          seed: idx + 1,
          participantType: (category.type === 'team' ? 'team' : category.type === 'doubles' ? 'doubles' : 'singles') as 'team' | 'doubles' | 'singles',
        }));
    }
    return getCategoryRoster(sport.id, category.id, 8);
  }, [sport, category, players]);

  const activeBracket = useMemo(() => {
    if (!sport || !category) return null;
    if (brackets[category.id]) return brackets[category.id];
    if (!isDemoMode()) return null;
    return generateKnockoutBracket({
      sportId: sport.id,
      categoryId: category.id,
      sportCode: sport.code,
      participants: categoryRoster,
      drawMode: 'seeded',
      isDemo: true,
    });
  }, [sport, category, brackets, categoryRoster]);

  const getClubName = (clubId: string) => DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;

  if (!sport || !category) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center space-y-5">
        <Trophy className="w-12 h-12 text-[#FF0000] mx-auto" />
        <h1 className="text-3xl font-condensed font-black uppercase text-white">
          Event Category Not Found
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          The requested championship category could not be located in the 14 sports directory.
        </p>
        <Link
          to="/sports"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF0000] text-white text-xs font-condensed font-black uppercase tracking-wider"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Sports Directory</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 space-y-10">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-condensed uppercase tracking-wider text-[#A1A1AA]">
          <Link to="/championship" className="hover:text-white">
            Championship Hub
          </Link>
          <span>/</span>
          <Link to="/sports" className="hover:text-white">
            Sports
          </Link>
          <span>/</span>
          <Link to={`/sports/${sport.id}`} className="hover:text-white text-[#E2E2E2]">
            {sport.name}
          </Link>
          <span>/</span>
          <span className="text-[#FF0000] font-bold">{category.name}</span>
        </nav>

        <span className="px-3 py-1 bg-[#171717] border border-[#292929] text-[11px] font-mono uppercase tracking-widest text-[#E2E2E2]">
          Managed by <strong className="text-[#FF0000]">SPORTXTREME EVENTS</strong>
        </span>
      </div>

      {/* Category Hero Header */}
      <div className="bg-[#0D0D0D] border border-[#292929] p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF0000]" />
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 bg-[#FF0000] text-white text-xs font-condensed font-black uppercase tracking-wider">
                {sport.name}
              </span>
              <span className="px-2.5 py-1 bg-[#171717] border border-[#292929] text-xs font-mono text-[#E2E2E2]">
                {category.gender} • {category.ageGroup}
              </span>
              <span className="px-2.5 py-1 bg-[#171717] border border-[#292929] text-xs font-mono text-[#A1A1AA]">
                Knockout Draw • Max {category.maxParticipants} Entries
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-condensed font-black uppercase tracking-tight text-white">
              {category.name}
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              value={category.id}
              onChange={(e) => navigate(`/sports/${sport.id}/${e.target.value}`)}
              className="px-3.5 py-2.5 bg-[#171717] border border-[#292929] text-xs text-white focus:outline-none focus:border-[#FF0000]"
              aria-label="Switch Event Category"
            >
              {siblingCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <Link
              to={`/brackets?sport=${sport.id}&category=${category.id}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider transition-colors"
            >
              <GitBranch className="w-4 h-4" />
              <span>Full Category Bracket</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Live & Upcoming Category Matches */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-[#292929] pb-3">
          <h2 className="text-2xl font-condensed font-black uppercase tracking-tight text-white flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-[#FF0000]" />
            <span>Live Scores &amp; Upcoming Fixtures ({liveMatches.length + upcomingMatches.length})</span>
          </h2>
          <Link
            to="/fixtures"
            className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] hover:text-white inline-flex items-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5 text-[#FF0000]" />
            <span>All Fixtures</span>
          </Link>
        </div>

        {liveMatches.length + upcomingMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...liveMatches, ...upcomingMatches].map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <div className="p-6 bg-[#141414] border border-[#292929] text-sm text-[#A1A1AA]">
            No live or scheduled court ties currently active in {category.name}. Inspect the Knockout Bracket below for the full draw order.
          </div>
        )}
      </section>

      {/* Completed Matches in Category */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-[#292929] pb-3">
          <h2 className="text-2xl font-condensed font-black uppercase tracking-tight text-white flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
            <span>Completed Category Results ({completedMatches.length})</span>
          </h2>
        </div>

        {completedMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedMatches.map((match) => {
              const p1Won = match.winnerId === match.participant1.id;
              const winner = p1Won ? match.participant1 : match.participant2;
              return (
                <Link
                  key={match.id}
                  to={`/matches/${match.id}`}
                  className="p-5 bg-[#141414] border border-[#292929] hover:border-[#22C55E]/50 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#E2E2E2]">{match.round}</span>
                    <span className="text-[#22C55E] font-bold">COMPLETED</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {match.participant1.name} <span className="text-[#A1A1AA] font-normal">({getClubName(match.participant1.clubId)})</span>
                      </div>
                      <div className="text-xs text-[#A1A1AA] my-0.5">vs</div>
                      <div className="text-sm font-bold text-white">
                        {match.participant2.name} <span className="text-[#A1A1AA] font-normal">({getClubName(match.participant2.clubId)})</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-[#22C55E]">
                        <Award className="w-4 h-4" />
                        <span>{winner.name}</span>
                      </div>
                      <div className="text-xs font-mono text-[#E2E2E2] mt-1">
                        {match.score?.summaryText || 'Official Score'}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="p-6 bg-[#141414] border border-[#292929] text-sm text-[#A1A1AA]">
            No completed match scorecards recorded yet in {category.name}.
          </div>
        )}
      </section>

      {/* Strictly Category-Isolated Entrants & Clubs (Text Affiliation Only) */}
      <section className="space-y-5">
        <div className="flex items-center justify-between border-b border-[#292929] pb-3">
          <h2 className="text-2xl font-condensed font-black uppercase tracking-tight text-white flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#E2E2E2]" />
            <span>Category Entrants ({categoryRoster.length})</span>
          </h2>
          <Link
            to="/players"
            className="text-xs font-condensed font-bold uppercase tracking-wider text-[#A1A1AA] hover:text-white inline-flex items-center gap-1"
          >
            <span>All Athletes Directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoryRoster.map((entrant) => (
            <div key={entrant.id} className="p-4 bg-[#141414] border border-[#292929] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold text-white truncate">{entrant.name}</div>
                {entrant.seed && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#080808] border border-[#292929] text-[#A1A1AA]">
                    Seed #{entrant.seed}
                  </span>
                )}
              </div>
              <div className="text-xs text-[#A1A1AA]">{entrant.clubName}</div>
              <div className="text-[11px] font-mono text-[#FF0000] pt-1 uppercase">
                {entrant.participantType || 'Registered Entry'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category Knockout Draw */}
      {activeBracket && sport.id !== 'swimming' && sport.id !== 'crossfit' && (
        <section className="bg-[#0D0D0D] border border-[#292929] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#292929] pb-4">
            <h2 className="text-2xl font-condensed font-black uppercase tracking-tight text-white flex items-center gap-2.5">
              <GitBranch className="w-5 h-5 text-[#FF0000]" />
              <span>Category Knockout Draw — {category.name}</span>
            </h2>
            <Link
              to={`/brackets?sport=${sport.id}&category=${category.id}`}
              className="text-xs font-condensed font-bold uppercase tracking-wider text-[#FF0000] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Interactive Bracket View</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <KnockoutBracketViewer bracket={activeBracket} />
        </section>
      )}
    </div>
  );
};
