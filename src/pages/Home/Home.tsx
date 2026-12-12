import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { BRANDING } from '../../config/branding';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_PLAYERS } from '../../data/players';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_RULEBOOKS } from '../../data/rulebooks';
import { DEMO_ANNOUNCEMENTS } from '../../data/announcements';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import { RegistrationModal } from '../../components/common/RegistrationModal';
import { formatChampionshipDate } from '../../utils/championshipDateTime';
import {
  Trophy,
  Radio,
  Calendar,
  Users,
  Shield,
  ArrowRight,
  Download,
  FileText,
  MapPin,
  ChevronRight,
  CheckCircle2,
  Eye,
  Activity,
  Award,
  Bell,
  Clock,
} from 'lucide-react';

export const Home: React.FC = () => {
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const { matches } = useChampionshipStore();

  const liveMatches = matches.filter((m) => m.status === 'live');
  const upcomingMatches = matches
    .filter((m) => m.status === 'upcoming' || m.status === 'scheduled')
    .slice(0, 4);
  const completedMatches = matches.filter((m) => m.status === 'completed').slice(0, 4);

  // Dynamic Statistics
  const totalSports = DEMO_SPORTS.length;
  const totalClubs = DEMO_CLUBS.length;
  const totalPlayers = DEMO_PLAYERS.length;
  const totalEvents = DEMO_EVENT_CATEGORIES.length;
  const matchesCompleted = matches.filter((m) => m.status === 'completed').length;
  const matchesLive = liveMatches.length;

  return (
    <div className="bg-[#080808] text-[#F5F5F5] min-h-screen">
      {/* ========================================================
          1. FULL-WIDTH SPLIT HERO SECTION (65-75% Viewport Height)
      ======================================================== */}
      <section className="relative w-full border-b border-[#292929] bg-[#080808] overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-white/[0.03] blur-[150px] rounded-full pointer-events-none" />

        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center min-h-[55vh] lg:min-h-[65vh]">
            {/* Left Content Area (~50% width) */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              {/* Small Category Label */}
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#A1A1AA]">
                  NAVI MUMBAI INTER CLUB SPORTS
                </span>
              </div>

              {/* Main Heading */}
              <div>
                <h1 className="text-4xl sm:text-5xl xl:text-6xl 2xl:text-7xl font-black tracking-tight text-white font-condensed uppercase leading-none">
                  CHAMPIONSHIP <span className="text-primary">2026–27</span>
                </h1>
                <p className="text-xl sm:text-2xl font-bold text-[#E2E2E2] mt-3 font-condensed tracking-wide uppercase">
                  14 Sports. One Championship.
                </p>
              </div>

              {/* Description */}
              <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-xl font-sans">
                Explore the championship, follow live matches, discover participating clubs and stay updated with every verified result across Navi Mumbai.
              </p>

              {/* Primary Actions (Only Two Prominent Buttons) */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/live-scores"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  <Radio className="w-4 h-4 animate-pulse" />
                  <span>View Live Scores</span>
                  {matchesLive > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 bg-black/40 rounded-full text-xs font-mono font-bold">
                      {matchesLive}
                    </span>
                  )}
                </Link>

                <button
                  onClick={() => setRegistrationModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#171717] hover:bg-[#222222] text-white border border-[#292929] hover:border-white/40 text-sm font-semibold transition-colors"
                >
                  <span>Register Now</span>
                </button>

                <Link
                  to="/sports"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-white px-3 py-2 transition-colors ml-1"
                >
                  <span>Explore Sports</span>
                  <ArrowRight className="w-4 h-4 text-primary" />
                </Link>
              </div>

              {/* Management attribution */}
              <div className="pt-4 border-t border-[#1F1F1F] flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#71717A] font-sans">
                <div className="flex items-center gap-2">
                  <span>Managed by:</span>
                  <strong className="text-white font-medium">SPORTXTREME EVENTS</strong>
                </div>
                <span className="hidden sm:inline text-[#292929]">|</span>
                <span className="text-[#A1A1AA]">THE PLAN BEHIND THE PLAY</span>
              </div>
            </div>

            {/* Right Visual Area (~50% width) - Multi-Sport Composition */}
            <div className="lg:col-span-6 relative">
              <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[480px] overflow-hidden bg-[#101010] border border-[#242424] shadow-2xl">
                {/* Background Multi-Sport Grid Collage */}
                <div className="grid grid-cols-12 grid-rows-12 h-full w-full gap-1.5 p-1.5 bg-[#080808]">
                  {/* Primary Feature Image: Badminton / Court Action */}
                  <div className="col-span-7 row-span-8 relative overflow-hidden group">
                    <img
                      src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?q=80&w=900&auto=format&fit=crop"
                      alt="Badminton Championship"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-black/80 backdrop-blur-sm text-[11px] font-semibold text-white uppercase tracking-wider border border-white/20">
                      Badminton
                    </span>
                  </div>

                  {/* Secondary Image: Squash Arena */}
                  <div className="col-span-5 row-span-6 relative overflow-hidden group">
                    <img
                      src="https://images.unsplash.com/photo-1558365849-6ebd8b0454b2?q=80&w=700&auto=format&fit=crop"
                      alt="Glass-Court Squash"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-black/80 backdrop-blur-sm text-[11px] font-semibold text-white uppercase tracking-wider border border-white/20">
                      Squash
                    </span>
                  </div>

                  {/* Secondary Image: Tennis / Table Tennis */}
                  <div className="col-span-5 row-span-6 relative overflow-hidden group">
                    <img
                      src="https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?q=80&w=700&auto=format&fit=crop"
                      alt="Tennis Arena"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-black/80 backdrop-blur-sm text-[11px] font-semibold text-white uppercase tracking-wider border border-white/20">
                      Lawn Tennis
                    </span>
                  </div>

                  {/* Tertiary Image: Swimming Aquatic */}
                  <div className="col-span-4 row-span-4 relative overflow-hidden group">
                    <img
                      src="https://images.unsplash.com/photo-1530549387789-4c1017266635?q=80&w=600&auto=format&fit=crop"
                      alt="Swimming Aquatics"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-black/80 text-[10px] font-semibold text-white uppercase tracking-wider">
                      Swimming
                    </span>
                  </div>

                  {/* Tertiary Image: Football / Team Field */}
                  <div className="col-span-3 row-span-4 relative overflow-hidden group">
                    <img
                      src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=600&auto=format&fit=crop"
                      alt="Football Turf"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-black/80 text-[10px] font-semibold text-white uppercase tracking-wider">
                      Football
                    </span>
                  </div>
                </div>

                {/* Restrained X-Inspired Red Branding Accent Line */}
                <div className="absolute top-0 right-0 w-24 h-1 bg-primary pointer-events-none" />

                {/* Floating Telemetry Tag */}
                <div className="absolute top-4 left-4 bg-black/85 backdrop-blur-md border border-[#292929] px-3 py-1.5 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
                  <span className="text-xs font-mono font-bold text-white tracking-wider">
                    BROADCAST LIVE SCORING
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. FOUR PARTICIPATING CLUBS SECTION (Directly Below Hero)
      ======================================================== */}
      <section className="w-full bg-[#101010] border-b border-[#292929] py-8 lg:py-10">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                AFFILIATED SPORTING INSTITUTIONS
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white font-condensed uppercase tracking-wide mt-0.5">
                Participating Championship Clubs
              </h2>
            </div>
            <Link
              to="/clubs"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
            >
              <span>View All Club Profiles</span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </Link>
          </div>

          {/* Equal visual importance, horizontal layout on desktop, 2x2 grid on mobile */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {DEMO_CLUBS.map((club) => (
              <Link
                key={club.id}
                to={`/clubs/${club.id}`}
                className="group flex flex-col sm:flex-row items-center gap-4 p-4 sm:p-5 bg-[#171717] border border-[#292929] hover:border-primary/50 transition-all text-center sm:text-left"
              >
                {/* Typographic Club Identifier */}
                <div className="w-16 h-16 sm:w-18 sm:h-18 bg-[#080808] border border-[#292929] flex-shrink-0 flex items-center justify-center shadow-md font-condensed font-black text-base text-[#FF0000]">
                  {club.code}
                </div>

                <div className="overflow-hidden">
                  <span className="text-[10px] font-mono font-bold text-primary block uppercase">
                    {club.code}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-primary transition-colors leading-snug truncate">
                    {club.name}
                  </h3>
                  <span className="text-xs text-[#A1A1AA] truncate block mt-0.5">
                    {club.homeLocality.split(',')[0]}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          3. CHAMPIONSHIP STATISTICS (Single Clean Horizontal Strip)
      ======================================================== */}
      <section className="w-full bg-[#080808] border-b border-[#292929] py-8">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 text-center">
            {/* 14 Sports */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-white font-score block">
                {totalSports}
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Championship Sports
              </span>
            </div>

            {/* 4 Participating Clubs */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-white font-score block">
                {totalClubs}
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Participating Clubs
              </span>
            </div>

            {/* Registered Players */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-white font-score block">
                {totalPlayers}+
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Accredited Athletes
              </span>
            </div>

            {/* Total Events */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-white font-score block">
                {totalEvents}
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Tournament Categories
              </span>
            </div>

            {/* Live Matches */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-primary font-score block flex items-center justify-center gap-1.5">
                {matchesLive}
                {matchesLive > 0 && <span className="w-2 h-2 rounded-full bg-primary animate-ping" />}
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Matches In Play
              </span>
            </div>

            {/* Completed Matches */}
            <div className="p-3">
              <span className="text-3xl sm:text-4xl font-black text-white font-score block">
                {matchesCompleted}
              </span>
              <span className="text-xs uppercase font-medium text-[#A1A1AA] mt-1 block">
                Completed Results
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. LIVE MATCH CENTRE (Prominent 4-Column Responsive Grid)
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#0D0D0D] border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  COURT-SIDE DIGITAL SCORING FEED
                </span>
              </div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl sm:text-3xl font-black text-white font-condensed uppercase tracking-tight">
                  Live Match Centre
                </h2>
                {matchesLive > 0 && (
                  <span className="bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-full font-sans">
                    {matchesLive} In Play
                  </span>
                )}
              </div>
            </div>

            <Link
              to="/live-scores"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-primary transition-colors"
            >
              <span>View All Live Matches</span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </Link>
          </div>

          {/* Responsive 4-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {matches.slice(0, 8).map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          5. EXPLORE ALL 14 SPORTS (Clean 5-Column Desktop Grid)
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#080808] border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                OLYMPIC & TRADITIONAL ATHLETIC CODES
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white font-condensed uppercase tracking-tight mt-0.5">
                Explore All 14 Sports
              </h2>
            </div>
            <Link
              to="/sports"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A1A1AA] hover:text-white transition-colors"
            >
              <span>Full Sports Directory</span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </Link>
          </div>

          {/* 4 to 5 Columns on Desktop */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {DEMO_SPORTS.map((sport) => {
              const sportLiveCount = matches.filter(
                (m) => m.sportId === sport.id && m.status === 'live'
              ).length;

              return (
                <Link
                  key={sport.id}
                  to={`/sports/${sport.id}`}
                  className="group relative bg-[#141414] border border-[#292929] hover:border-primary/50 transition-all overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative h-36 sm:h-44 overflow-hidden bg-[#101010]">
                    <img
                      src={sport.heroImage}
                      alt={sport.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                    {sportLiveCount > 0 && (
                      <span className="absolute top-2.5 right-2.5 bg-primary text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider">
                        {sportLiveCount} Live
                      </span>
                    )}

                    <div className="absolute bottom-2.5 left-2.5 right-2.5">
                      <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-primary transition-colors font-condensed uppercase tracking-wide leading-tight">
                        {sport.name}
                      </h3>
                      <span className="text-xs text-[#A1A1AA] font-sans block mt-0.5">
                        {sport.eventCategoryIds.length} Categories
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-[#0D0D0D] border-t border-[#242424] flex items-center justify-between text-xs text-[#A1A1AA] group-hover:text-white transition-colors">
                    <span className="font-mono text-[11px] text-[#71717A]">{sport.code}</span>
                    <span className="font-semibold flex items-center gap-1">
                      View Draws <ChevronRight className="w-3.5 h-3.5 text-primary" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          6. UPCOMING FIXTURES AND LATEST RESULTS (Side by Side)
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#0D0D0D] border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Left Section: Upcoming Fixtures */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  <h3 className="text-xl sm:text-2xl font-black text-white font-condensed uppercase tracking-wide">
                    Upcoming Fixtures
                  </h3>
                </div>
                <Link
                  to="/fixtures"
                  className="text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>Full Schedule</span>
                  <ChevronRight className="w-3.5 h-3.5 text-primary" />
                </Link>
              </div>

              {/* Clean Rows */}
              <div className="divide-y divide-[#222222] bg-[#141414] border border-[#292929]">
                {upcomingMatches.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#A1A1AA]">
                    No upcoming fixtures scheduled yet.
                  </div>
                ) : (
                  upcomingMatches.map((match) => {
                  const sport = DEMO_SPORTS.find((s) => s.id === match.sportId);
                  const club1 = DEMO_CLUBS.find((c) => c.id === match.participant1.clubId);
                  const club2 = DEMO_CLUBS.find((c) => c.id === match.participant2.clubId);

                  return (
                    <div
                      key={match.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#1A1A1A] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-16 text-center py-1 bg-[#0A0A0A] text-xs font-semibold text-[#E2E2E2] border border-[#292929]">
                          {sport?.code || match.sportId}
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-white block">
                            {match.participant1.shortName || match.participant1.name}{' '}
                            <span className="text-[#71717A] font-normal">vs</span>{' '}
                            {match.participant2.shortName || match.participant2.name}
                          </span>
                          <span className="text-xs text-[#A1A1AA] font-sans">
                            {club1?.shortName || match.participant1.clubId} vs{' '}
                            {club2?.shortName || match.participant2.clubId}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-[#A1A1AA]">
                        <span className="font-mono text-[#E2E2E2] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#71717A]" />
                          {formatChampionshipDate(match.scheduledTime)}
                        </span>
                        <Link
                          to={`/matches/${match.id}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Details →
                        </Link>
                      </div>
                    </div>
                  );
                  })
                )}
              </div>
            </div>

            {/* Right Section: Latest Results */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" />
                  <h3 className="text-xl sm:text-2xl font-black text-white font-condensed uppercase tracking-wide">
                    Latest Results
                  </h3>
                </div>
                <Link
                  to="/results"
                  className="text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>All Results</span>
                  <ChevronRight className="w-3.5 h-3.5 text-primary" />
                </Link>
              </div>

              {/* Clean Rows */}
              <div className="divide-y divide-[#222222] bg-[#141414] border border-[#292929]">
                {completedMatches.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#A1A1AA]">
                    No completed results recorded yet.
                  </div>
                ) : (
                  completedMatches.map((match) => {
                  const sport = DEMO_SPORTS.find((s) => s.id === match.sportId);
                  const p2Won = match.winnerId === match.participant2.id;
                  const winner = p2Won ? match.participant2 : match.participant1;
                  const runnerUp = p2Won ? match.participant1 : match.participant2;

                  return (
                    <div
                      key={match.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#1A1A1A] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-16 text-center py-1 bg-[#0A0A0A] text-xs font-semibold text-[#E2E2E2] border border-[#292929]">
                          {sport?.code || match.sportId}
                        </span>
                        <div>
                          <span className="text-sm font-semibold block">
                            <span className="text-white font-bold">
                              {winner.shortName || winner.name}
                            </span>
                            <span className="text-[#71717A] mx-1.5 font-normal">def.</span>
                            <span className="text-[#A1A1AA]">
                              {runnerUp.shortName || runnerUp.name}
                            </span>
                          </span>
                          <span className="text-xs text-[#71717A] font-sans">
                            {match.round}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
                        <span className="font-mono font-bold text-white bg-[#0A0A0A] px-2.5 py-1 border border-[#292929]">
                          {match.score.summaryText || 'Match Concluded'}
                        </span>
                        <Link
                          to={`/matches/${match.id}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Scorecard →
                        </Link>
                      </div>
                    </div>
                  );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          7. RULE BOOKS & ANNOUNCEMENTS
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#080808] border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Rule Books */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  <h3 className="text-xl sm:text-2xl font-black text-white font-condensed uppercase tracking-wide">
                    Official Technical Rule Books
                  </h3>
                </div>
                <Link
                  to="/rule-books"
                  className="text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>Library</span>
                  <ChevronRight className="w-3.5 h-3.5 text-primary" />
                </Link>
              </div>

              <div className="space-y-3">
                {DEMO_RULEBOOKS.slice(0, 3).map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 bg-[#141414] border border-[#292929] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 border border-primary/20">
                          {doc.sportName}
                        </span>
                        <span className="text-[11px] font-mono text-[#71717A]">{doc.fileSize}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-white">{doc.title}</h4>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <a
                        href={doc.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-[#1C1C1C] hover:bg-[#252525] text-xs font-semibold text-[#E2E2E2] border border-[#292929] flex items-center gap-1 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span>View</span>
                      </a>
                      <a
                        href={doc.pdfUrl}
                        download
                        className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Announcements */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  <h3 className="text-xl sm:text-2xl font-black text-white font-condensed uppercase tracking-wide">
                    Championship Bulletins
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#71717A]">OFFICIAL DESK</span>
              </div>

              <div className="space-y-3">
                {DEMO_ANNOUNCEMENTS.slice(0, 3).map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 bg-[#141414] border border-[#292929] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 border border-primary/20">
                        {ann.badge || 'BULLETIN'}
                      </span>
                      <span className="text-[11px] font-mono text-[#71717A]">{ann.date}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white">{ann.title}</h4>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed font-sans">{ann.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. REGISTRATION CTA SECTION
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#101010] border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="p-8 sm:p-12 bg-[#171717] border border-[#292929] flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-2 max-w-2xl text-center md:text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                ATHLETE & SQUAD ACCREDITATION
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white font-condensed uppercase tracking-tight">
                Ready to Compete in Navi Mumbai 2026–27?
              </h2>
              <p className="text-sm text-[#A1A1AA] font-sans">
                Participate representing your affiliated sports club across 14 sanctioned Olympic and traditional sporting disciplines.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 flex-shrink-0">
              <button
                onClick={() => setRegistrationModalOpen(true)}
                className="w-full sm:w-auto px-8 py-3.5 bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors shadow-sm"
              >
                Register as Athlete
              </button>
              <Link
                to="/contact"
                className="w-full sm:w-auto px-6 py-3.5 bg-[#141414] hover:bg-[#202020] text-white border border-[#292929] text-sm font-semibold transition-colors text-center"
              >
                Contact Desk
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          9. SPORTXTREME EVENTS BRANDING (Section 15 Specification)
      ======================================================== */}
      <section className="w-full py-12 lg:py-16 bg-[#080808]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 text-center space-y-6">
          <div className="inline-block">
            <img
              src={BRANDING.assets.logo}
              alt="SPORTXTREME EVENTS"
              className="h-16 md:h-20 w-auto object-contain mx-auto"
            />
          </div>

          <div className="space-y-1">
            <p className="text-base sm:text-lg font-bold text-white tracking-widest uppercase font-mono">
              THE PLAN BEHIND THE PLAY
            </p>
            <p className="text-xs sm:text-sm text-[#71717A] font-sans">
              Tournament Engineering • Real-Time Scoring Systems • Live Broadcast Production
            </p>
          </div>

          <div className="pt-2 text-xs text-[#A1A1AA] font-sans max-w-xl mx-auto leading-relaxed">
            SPORTXTREME EVENTS operates as the independent turnkey sports management and digital broadcasting organization responsible for championship operations.
          </div>
        </div>
      </section>

      {/* Registration Modal */}
      <RegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => setRegistrationModalOpen(false)}
      />
    </div>
  );
};
