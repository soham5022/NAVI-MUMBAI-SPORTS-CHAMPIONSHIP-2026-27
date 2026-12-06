import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_VENUES } from '../../data/venues';
import { DEMO_RULEBOOKS } from '../../data/rulebooks';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import {
  Trophy,
  Calendar,
  Users,
  MapPin,
  FileText,
  Award,
  ArrowLeft,
  ArrowRight,
  Download,
  Eye,
  CheckCircle2,
} from 'lucide-react';

export const SportDetails: React.FC = () => {
  const { sportId } = useParams<{ sportId: string }>();
  const { matches } = useChampionshipStore();

  const [activeTab, setActiveTab] = useState<'matches' | 'categories' | 'athletes' | 'rules'>(
    'matches'
  );

  const sport = DEMO_SPORTS.find((s) => s.id === sportId) || DEMO_SPORTS[0];

  const categories = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sport.id);
  const players = DEMO_PLAYERS.filter((p) => p.registeredSportIds.includes(sport.id));
  const sportVenues = DEMO_VENUES.filter((v) => sport.venueIds.includes(v.id));
  const ruleBook = DEMO_RULEBOOKS.find((r) => r.sportId === sport.id) || DEMO_RULEBOOKS[0];

  const sportMatches = matches.filter((m) => m.sportId === sport.id);
  const liveSportMatches = sportMatches.filter((m) => m.status === 'live');
  const upcomingSportMatches = sportMatches.filter((m) => m.status === 'upcoming' || m.status === 'scheduled');
  const completedSportMatches = sportMatches.filter((m) => m.status === 'completed');

  return (
    <div className="space-y-12 animate-fadeIn bg-black">
      {/* Sport Hero Section */}
      <div className="relative min-h-[40vh] md:min-h-[48vh] flex items-center bg-black overflow-hidden border-b border-[#292929]">
        <div className="absolute inset-0 z-0">
          <img
            src={sport.heroImage}
            alt={sport.name}
            className="w-full h-full object-cover object-center opacity-25 filter grayscale contrast-125 brightness-75 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/50" />
        </div>

        <div className="relative z-10 max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12">
          <div className="flex items-center gap-2 text-xs text-text-secondary mb-4 font-condensed uppercase tracking-wider">
            <Link to="/sports" className="hover:text-white flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> All Sports
            </Link>
            <span>/</span>
            <span className="text-primary font-bold">{sport.name}</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-3">
                <span className="bg-[#141414] text-primary border border-[#292929] px-2.5 py-1 rounded text-xs font-mono font-bold">
                  {sport.code}
                </span>
                {liveSportMatches.length > 0 && (
                  <LiveBadge size="sm" label={`${liveSportMatches.length} LIVE NOW`} />
                )}
              </div>

              <h1 className="text-4xl sm:text-6xl font-black text-white font-condensed uppercase italic">
                {sport.name}
              </h1>

              <p className="text-sm md:text-base text-text-secondary leading-relaxed">
                {sport.description}
              </p>
            </div>

            {/* Quick Stats Box */}
            <div className="flex items-center gap-4 bg-[#141414] p-4 rounded-2xl border border-[#292929]">
              <div className="text-center px-3">
                <span className="text-[10px] uppercase font-condensed font-black text-text-muted block tracking-wider">Categories</span>
                <span className="font-score text-3xl font-bold text-white">{categories.length}</span>
              </div>
              <div className="h-8 w-px bg-[#292929]" />
              <div className="text-center px-3">
                <span className="text-[10px] uppercase font-condensed font-black text-text-muted block tracking-wider">Athletes</span>
                <span className="font-score text-3xl font-bold text-secondary">{players.length}</span>
              </div>
              <div className="h-8 w-px bg-[#292929]" />
              <div className="text-center px-3">
                <span className="text-[10px] uppercase font-condensed font-black text-primary block tracking-wider">Matches</span>
                <span className="font-score text-3xl font-bold text-primary">{sportMatches.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex items-center gap-3 border-b border-[#292929] pb-1 overflow-x-auto scrollbar-thin">
          <button
            onClick={() => setActiveTab('matches')}
            className={`pb-3 text-xs font-condensed font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'matches'
                ? 'border-primary text-white font-black'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4 text-primary" />
            <span>Matches & Draws ({sportMatches.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`pb-3 text-xs font-condensed font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'categories'
                ? 'border-primary text-white font-black'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            <span>Event Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('athletes')}
            className={`pb-3 text-xs font-condensed font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'athletes'
                ? 'border-primary text-white font-black'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-secondary" />
            <span>Registered Athletes ({players.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('rules')}
            className={`pb-3 text-xs font-condensed font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeTab === 'rules'
                ? 'border-primary text-white font-black'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4 text-primary" />
            <span>Rules & Venue</span>
          </button>
        </div>
      </div>

      {/* Tab Content Areas */}
      <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pb-16">
        {/* Tab 1: Matches */}
        {activeTab === 'matches' && (
          <div className="space-y-8">
            {liveSportMatches.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <LiveBadge size="sm" />
                  <h3 className="text-base font-condensed font-black text-white uppercase tracking-wider">
                    Live Ongoing Matches ({liveSportMatches.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {liveSportMatches.map((m) => (
                    <MatchCard key={m.id} match={m} />
                  ))}
                </div>
              </div>
            )}

            {upcomingSportMatches.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-base font-condensed font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-secondary" />
                  Scheduled Fixtures ({upcomingSportMatches.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingSportMatches.map((m) => (
                    <MatchCard key={m.id} match={m} />
                  ))}
                </div>
              </div>
            )}

            {completedSportMatches.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-base font-condensed font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-success" />
                  Completed Match Results ({completedSportMatches.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {completedSportMatches.map((m) => (
                    <MatchCard key={m.id} match={m} />
                  ))}
                </div>
              </div>
            )}

            {sportMatches.length === 0 && (
              <div className="p-12 text-center rounded-2xl bg-[#141414] border border-[#292929] text-text-secondary text-xs font-condensed uppercase tracking-wider">
                No active matches scheduled yet for {sport.name}. Check back as tournament draws progress!
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Categories */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/sports/${sport.id}/${cat.id}`}
                className="group p-5 rounded-2xl bg-[#141414] border border-[#292929] hover:border-[#FF0000]/60 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-condensed font-black text-primary uppercase tracking-wider bg-[#FB0102]/15 px-2 py-0.5 rounded border border-[#FB0102]/30">
                      {cat.gender} • {cat.ageGroup}
                    </span>
                    <span className="text-[10px] text-text-muted font-mono">
                      Max: {cat.maxParticipants} entries
                    </span>
                  </div>
                  <h4 className="text-lg font-condensed font-bold uppercase text-white group-hover:text-[#FF0000] transition-colors">
                    {cat.name}
                  </h4>
                  <p className="text-xs text-text-secondary">
                    Knockout Elimination Format • Separate fixtures, live scores, results &amp; draw.
                  </p>
                </div>
                <div className="pt-2 border-t border-[#222222] text-xs font-condensed font-bold uppercase tracking-wider text-[#FF0000]">
                  Open Category Hub &amp; Bracket →
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Tab 3: Registered Athletes */}
        {activeTab === 'athletes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {players.map((p) => (
              <Link
                key={p.id}
                to={`/players/${p.id}`}
                className="group p-4 rounded-xl bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all flex items-center gap-3.5 hover:-translate-y-0.5"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden border border-[#292929] flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img src={p.avatar} alt={p.fullName} className="w-full h-full object-cover" />
                </div>
                <div className="overflow-hidden">
                  <h4 className="text-sm font-condensed font-black uppercase text-white group-hover:text-primary transition-colors truncate">
                    {p.fullName}
                  </h4>
                  <span className="text-[10px] text-text-muted block truncate font-condensed uppercase tracking-wider">
                    Club: {p.clubId}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-secondary block mt-0.5">
                    {p.stats.matchesWon}W - {p.stats.matchesPlayed - p.stats.matchesWon}L
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Tab 4: Rules & Venue */}
        {activeTab === 'rules' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Rule Book Box */}
            <div className="p-6 rounded-2xl bg-[#141414] border border-[#292929] space-y-4">
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <h3 className="text-base font-condensed font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Official Technical Regulations
                </h3>
                <span className="text-xs text-text-muted font-mono">{ruleBook.version}</span>
              </div>

              <p className="text-xs text-text-secondary leading-relaxed">
                {ruleBook.description}
              </p>

              <div className="space-y-2 pt-2">
                <span className="text-xs font-condensed font-black text-white block uppercase tracking-wider">
                  Key Technical Highlights:
                </span>
                <ul className="space-y-1.5 text-xs text-text-secondary">
                  {ruleBook.keyHighlights.map((hl, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#292929] flex items-center justify-between">
                <span className="text-xs text-text-muted font-mono">
                  Sample Technical PDF ({ruleBook.fileSize})
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={ruleBook.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded bg-black hover:bg-[#1C1C1C] text-xs text-secondary hover:text-white inline-flex items-center gap-1.5 font-condensed font-bold uppercase tracking-wider border border-[#292929]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View PDF</span>
                  </a>
                  <a
                    href={ruleBook.pdfUrl}
                    download
                    className="px-3 py-1.5 rounded bg-primary hover:bg-primary-hover text-white text-xs font-condensed font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Venues Box */}
            <div className="space-y-4">
              <h3 className="text-base font-condensed font-black uppercase tracking-wider text-white flex items-center gap-2 border-b border-[#292929] pb-3">
                <MapPin className="w-4 h-4 text-primary" />
                Competition Venues for {sport.name}
              </h3>

              {sportVenues.map((v) => (
                <div key={v.id} className="p-5 rounded-2xl bg-[#141414] border border-[#292929] space-y-2">
                  <h4 className="text-sm font-condensed font-bold uppercase text-white">{v.name}</h4>
                  <p className="text-xs text-text-secondary">{v.address}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {v.facilities.map((fac, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-black text-text-secondary text-[10px] border border-[#292929]"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
