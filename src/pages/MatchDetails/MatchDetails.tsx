import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { DEMO_OFFICIALS } from '../../data/officials';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { LiveBadge } from '../../components/scoreboard/LiveBadge';
import { AuthService } from '../../services/auth.service';
import { isDemoMode } from '../../config/app-mode';
import { SportScoreDisplay } from '../../components/scoreboard/SportScoreDisplay';
import { UniversalScoreboard } from '../../features/scoring/components/scoreboard/UniversalScoreboard';
import { MatchCard } from '../../components/scoreboard/MatchCard';
import { formatChampionshipDateTime } from '../../utils/championshipDateTime';
import {
  Trophy,
  MapPin,
  Clock,
  UserCheck,
  Shield,
  Activity,
  ArrowLeft,
  Award,
  ChevronRight,
  Sliders,
  Share2,
  Maximize2,
  Minimize2,
  Check,
} from 'lucide-react';

export const MatchDetails: React.FC = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const { matches, officials } = useChampionshipStore();
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const match = matches.find((m) => m.id === matchId) || matches[0];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  if (!match) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-condensed font-black uppercase text-white">Match not found</h2>
        <Link to="/live-scores" className="mt-4 inline-block text-primary font-bold">
          ← Back to Live Scores
        </Link>
      </div>
    );
  }

  const demoMode = isDemoMode();
  const sport = DEMO_SPORTS.find((s) => s.id === match.sportId);
  const venue = DEMO_VENUES.find((v) => v.id === match.venueId);
  const category = DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId);
  const liveOfficial = officials.find((o) => o.id === match.assignedOfficialId);
  const demoOfficial = demoMode
    ? DEMO_OFFICIALS.find((o) => o.id === match.assignedOfficialId) || DEMO_OFFICIALS[0]
    : undefined;
  const officialDisplay = {
    name: liveOfficial?.name || demoOfficial?.name || 'Assigned Match Official',
    certifiedFederation:
      liveOfficial?.federation || demoOfficial?.certifiedFederation || 'SPORTXTREME Certified Panel',
  };

  const club1 = DEMO_CLUBS.find((c) => c.id === match.participant1.clubId);
  const club2 = DEMO_CLUBS.find((c) => c.id === match.participant2.clubId);

  const isLive = match.status === 'live';
  const isCompleted = match.status === 'completed';

  const p1Winner = isCompleted && match.winnerId === match.participant1.id;
  const p2Winner = isCompleted && match.winnerId === match.participant2.id;
  const currentOfficial = AuthService.getCurrentOfficial();
  const canOpenScoringConsole = AuthService.isAuthorizedForMatch(currentOfficial, match);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${match.participant1.name} vs ${match.participant2.name} — ${sport?.name}`,
          text: `Live Score: ${match.participant1.name} vs ${match.participant2.name} (${sport?.name}) on SPORTXTREME EVENTS`,
          url,
        });
        return;
      } catch (err) {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Related matches in same sport
  const relatedMatches = matches
    .filter((m) => m.sportId === match.sportId && m.id !== match.id)
    .slice(0, 3);

  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-8 animate-fadeIn">
      {/* Top Breadcrumbs & Actions Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-text-secondary font-condensed uppercase tracking-wider">
          <Link to="/live-scores" className="hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Live Scores
          </Link>
          <span>/</span>
          <span className="text-white font-bold">{sport?.name}</span>
          <span>/</span>
          <span className="text-primary font-mono font-bold">{match.matchNumber}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Share Button */}
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] hover:bg-[#1C1C1C] text-[#FAFAFA] border border-[#292929] hover:border-[#3D3D3D] text-xs font-condensed font-bold uppercase tracking-wider transition-all"
            title="Share match link"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-text-secondary" />
                <span>Share Match</span>
              </>
            )}
          </button>

          {/* Full-Screen Scoreboard Toggle */}
          <button
            onClick={() => setIsFullscreen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141414] hover:bg-[#1C1C1C] text-[#FAFAFA] border border-[#292929] hover:border-[#3D3D3D] text-xs font-condensed font-bold uppercase tracking-wider transition-all"
            title="Open stadium/jumbotron scoreboard display mode"
          >
            <Maximize2 className="w-3.5 h-3.5 text-red-500" />
            <span>Venue Presentation Mode</span>
          </button>

          {/* Authorized Official Only Scoring Link */}
          {canOpenScoringConsole && (
            <Link
              to={`/officials/scoring?matchId=${match.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#141414] text-primary border border-primary/40 hover:bg-primary hover:text-white text-xs font-condensed font-black uppercase tracking-wider transition-all"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Official Scoring Console</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Broadcast Scoreboard Header Card */}
      <div className="relative rounded-3xl bg-[#141414] border border-[#292929] shadow-card-elevated overflow-hidden p-6 md:p-10">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FB0102] to-transparent" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#292929] pb-5 mb-8">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded bg-black text-primary font-bold text-xs uppercase tracking-wider border border-[#292929] font-mono">
              {match.matchNumber}
            </span>
            <span className="text-sm font-condensed font-bold uppercase tracking-wide text-white">
              {category?.name || match.round}
            </span>
            <span className="text-xs text-text-muted font-condensed uppercase">({match.round})</span>
            <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded bg-[#080808] border border-[#292929] text-[10px] font-condensed font-bold uppercase tracking-widest text-[#E2E2E2]">
              Managed by SPORTXTREME EVENTS
            </span>
            {demoMode && (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-primary/15 border border-primary/40 text-[10px] font-mono font-bold uppercase tracking-wider text-primary">
                DEMO SCORE DATA
              </span>
            )}
          </div>

          <div>
            {isLive ? (
              <LiveBadge size="md" />
            ) : isCompleted ? (
              <span className="inline-flex items-center gap-1 text-xs font-condensed font-bold text-success bg-success/10 px-3 py-1 rounded border border-success/30 uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" /> FINAL RESULT CONFIRMED
              </span>
            ) : (
              <span className="text-xs font-mono font-semibold text-text-secondary flex items-center gap-1">
                <Clock className="w-4 h-4 text-primary" />
                {formatChampionshipDateTime(match.scheduledTime)}
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Arena */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Participant 1 */}
          <div className="md:col-span-4 flex flex-col items-center text-center">
            <div className="relative mb-3">
              <div
                className={`w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-4 p-0.5 ${
                  p1Winner
                    ? 'border-success shadow-[0_0_20px_rgba(34,197,94,0.4)]'
                    : 'border-[#292929] bg-black'
                }`}
              >
                {match.participant1.avatar ? (
                  <img
                    src={match.participant1.avatar}
                    alt={match.participant1.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-white text-xl">
                    {match.participant1.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h3
                  className={`text-lg md:text-xl font-condensed font-black uppercase tracking-tight ${
                    p1Winner ? 'text-success' : 'text-white'
                  }`}
                >
                  {match.participant1.name}
                </h3>
                {p1Winner && <Award className="w-5 h-5 text-success" />}
              </div>

              {club1 && (
                <Link
                  to={`/clubs/${club1.id}`}
                  className="text-xs font-condensed font-bold uppercase tracking-wider text-text-secondary hover:text-primary transition-colors block"
                >
                  {club1.name}
                </Link>
              )}
            </div>
          </div>

          {/* Central Live Score Display */}
          <div className="md:col-span-4 flex flex-col items-center justify-center py-4 px-2">
            <SportScoreDisplay match={match} variant="detailed" />

            {match.score.summaryText && (
              <div className="mt-4 text-center text-xs text-text-secondary font-mono bg-black px-4 py-2 rounded-xl border border-[#292929] shadow">
                {match.score.summaryText}
              </div>
            )}
          </div>

          {/* Participant 2 */}
          <div className="md:col-span-4 flex flex-col items-center text-center">
            <div className="relative mb-3">
              <div
                className={`w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-4 p-0.5 ${
                  p2Winner
                    ? 'border-success shadow-[0_0_20px_rgba(34,197,94,0.4)]'
                    : 'border-[#292929] bg-black'
                }`}
              >
                {match.participant2.avatar ? (
                  <img
                    src={match.participant2.avatar}
                    alt={match.participant2.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-white text-xl">
                    {match.participant2.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h3
                  className={`text-lg md:text-xl font-condensed font-black uppercase tracking-tight ${
                    p2Winner ? 'text-success' : 'text-white'
                  }`}
                >
                  {match.participant2.name}
                </h3>
                {p2Winner && <Award className="w-5 h-5 text-success" />}
              </div>

              {club2 && (
                <Link
                  to={`/clubs/${club2.id}`}
                  className="text-xs font-condensed font-bold uppercase tracking-wider text-text-secondary hover:text-primary transition-colors block"
                >
                  {club2.name}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Footer Info Strip */}
        <div className="border-t border-[#292929] mt-8 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-text-secondary font-condensed uppercase tracking-wider">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span>
              {venue?.name} {match.courtCourtNumber ? `• ${match.courtCourtNumber}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-secondary" />
              <span>
                Assigned Official: <strong className="text-white">{officialDisplay.name}</strong> ({officialDisplay.certifiedFederation})
              </span>
            </div>
            <span className="hidden sm:inline text-[#292929]">|</span>
            <span className="text-[11px] font-bold tracking-widest text-[#A1A1AA]">
              Managed by <span className="text-white">SPORTXTREME EVENTS</span>
            </span>
          </div>
        </div>
      </div>

      {/* Detailed Multi-Sport Scoreboard & Leaderboard */}
      {match.scoreState && (
        <div className="animate-fadeIn">
          <UniversalScoreboard
            sportId={match.sportId}
            scoringType={sport?.scoringType}
            scoreState={match.scoreState}
            p1Name={match.participant1.name}
            p2Name={match.participant2.name}
            eventName={category?.name}
            compact={false}
          />
        </div>
      )}

      {/* Match Timeline / Score Commentary & Related Matches Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Match Commentary & Event Feed */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between border-b border-[#292929] pb-3">
            <h3 className="text-base font-condensed font-black uppercase tracking-wider text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Live Match Timeline & Play-by-Play Commentary
            </h3>
            <span className="text-xs text-text-muted font-mono">
              Last updated: {match.lastUpdated}
            </span>
          </div>

          <div className="rounded-2xl bg-[#141414] border border-[#292929] p-6 space-y-4">
            {match.scoreHistory.length === 0 ? (
              <div className="py-8 text-center text-text-muted text-xs italic">
                No score events logged yet. Match updates will stream here during play.
              </div>
            ) : (
              <div className="relative border-l-2 border-[#292929] ml-3 pl-5 space-y-6">
                {match.scoreHistory.map((item) => (
                  <div key={item.id} className="relative group">
                    <span className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-primary border-2 border-black" />
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-text-secondary mb-0.5">
                        <span className="font-mono text-white font-bold">{item.timestamp}</span>
                        <span className="text-[10px] text-text-muted">Official Desk: {item.actor}</span>
                      </div>
                      <p className="text-xs font-semibold text-text-secondary">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related Matches & Venue Card */}
        <div className="lg:col-span-4 space-y-6">
          {/* Venue Card */}
          {venue && (
            <div className="rounded-2xl bg-[#141414] border border-[#292929] p-5 space-y-3">
              <h4 className="text-xs font-condensed font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                Venue Information
              </h4>
              <div>
                <strong className="text-sm font-condensed font-black uppercase text-white block">{venue.name}</strong>
                <p className="text-xs text-text-secondary mt-1">{venue.address}</p>
              </div>
              <div className="pt-2 border-t border-[#292929]">
                <span className="text-[11px] font-condensed uppercase tracking-wider text-text-muted block mb-1">
                  Court Facilities:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {venue.facilities.map((fac, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-black text-text-secondary text-[10px] border border-[#292929]"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Related Matches */}
          <div className="space-y-3">
            <h4 className="text-xs font-condensed font-black uppercase tracking-wider text-text-secondary">
              Related {sport?.name} Matches
            </h4>
            <div className="space-y-3">
              {relatedMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* FULL-SCREEN VENUE PRESENTATION / JUMBOTRON DISPLAY MODE   */}
      {/* ======================================================== */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col justify-between p-6 md:p-12 animate-fadeIn overflow-y-auto">
          {/* Top Broadcast Branding Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#222222]">
            <div className="flex items-center gap-4">
              <img
                src={CHAMPIONSHIP_CONFIG.management.logo}
                alt={CHAMPIONSHIP_CONFIG.management.name}
                className="h-9 md:h-12 object-contain"
              />
              <div className="hidden sm:block border-l border-[#333333] pl-4">
                <span className="text-xs md:text-sm font-condensed font-bold tracking-widest text-[#E2E2E2] uppercase block">
                  {CHAMPIONSHIP_CONFIG.name}
                </span>
                <span className="text-[11px] font-mono text-red-500 font-bold uppercase tracking-wider">
                  Managed by {CHAMPIONSHIP_CONFIG.management.name} • {CHAMPIONSHIP_CONFIG.tagline}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {isLive ? (
                <div className="flex items-center gap-2 bg-red-950/80 border border-red-600/60 px-4 py-1.5 rounded-full shadow-[0_0_20px_rgba(251,1,2,0.4)]">
                  <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
                  <span className="text-xs md:text-sm font-black font-condensed tracking-widest text-white uppercase">
                    VENUE LIVE FEED
                  </span>
                </div>
              ) : isCompleted ? (
                <span className="px-4 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  FINAL RESULT
                </span>
              ) : (
                <span className="px-4 py-1.5 rounded-full bg-[#1C1C1C] text-[#A1A1AA] text-xs font-bold uppercase">
                  SCHEDULED
                </span>
              )}

              <button
                onClick={() => setIsFullscreen(false)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C1C1C] hover:bg-[#2A2A2A] text-white border border-[#333333] transition-all text-xs font-bold uppercase tracking-wider"
              >
                <Minimize2 className="w-4 h-4 text-red-500" />
                <span>Exit Display Mode (Esc)</span>
              </button>
            </div>
          </div>

          {/* Subheader: Match Context */}
          <div className="text-center my-4">
            <div className="inline-flex items-center gap-3 bg-[#111111] px-5 py-2 rounded-full border border-[#262626]">
              <span className="font-mono text-red-400 font-bold text-sm tracking-wider">{match.matchNumber}</span>
              <span className="text-[#555]">•</span>
              <span className="text-white font-bold text-sm uppercase tracking-wide">{sport?.name}</span>
              <span className="text-[#555]">•</span>
              <span className="text-[#A1A1AA] text-sm uppercase">{category?.name || match.round}</span>
              <span className="text-[#555]">•</span>
              <span className="text-[#D4D4D8] text-sm">{venue?.name}</span>
            </div>
          </div>

          {/* Center Arena Head-to-Head */}
          <div className="my-auto py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-7xl mx-auto">
              {/* Participant 1 */}
              <div className="lg:col-span-4 flex flex-col items-center text-center space-y-4">
                <div className="relative">
                  <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl bg-[#171717] border-2 border-[#292929] shadow-2xl flex items-center justify-center relative overflow-hidden">
                    {match.participant1.avatar ? (
                      <img
                        src={match.participant1.avatar}
                        alt={match.participant1.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl md:text-4xl font-condensed font-black text-[#F5F5F5] tracking-wider">
                        {match.participant1.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#FF0000]" />
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl md:text-4xl font-condensed font-black tracking-tight text-white uppercase">
                    {match.participant1.name}
                  </h2>
                  <span className="text-sm md:text-base font-bold text-red-400 uppercase tracking-widest block mt-1">
                    {club1?.name || match.participant1.clubId}
                  </span>
                </div>
              </div>

              {/* Central Giant Scorecard */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center">
                <div className="scale-125 md:scale-150 transform transition-transform">
                  <SportScoreDisplay match={match} variant="detailed" />
                </div>
                {match.score.summaryText && (
                  <div className="mt-8 text-center text-sm md:text-base text-[#E2E2E2] font-mono bg-[#111111] px-6 py-2.5 rounded-xl border border-[#292929] shadow-lg">
                    {match.score.summaryText}
                  </div>
                )}
              </div>

              {/* Participant 2 */}
              <div className="lg:col-span-4 flex flex-col items-center text-center space-y-4">
                <div className="relative">
                  <div className="w-28 h-28 md:w-36 md:h-36 rounded-2xl bg-[#171717] border-2 border-[#292929] shadow-2xl flex items-center justify-center relative overflow-hidden">
                    {match.participant2.avatar ? (
                      <img
                        src={match.participant2.avatar}
                        alt={match.participant2.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl md:text-4xl font-condensed font-black text-[#F5F5F5] tracking-wider">
                        {match.participant2.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#FF0000]" />
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl md:text-4xl font-condensed font-black tracking-tight text-white uppercase">
                    {match.participant2.name}
                  </h2>
                  <span className="text-sm md:text-base font-bold text-red-400 uppercase tracking-widest block mt-1">
                    {club2?.name || match.participant2.clubId}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Broadcast Bar */}
          <div className="pt-6 border-t border-[#222222] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#71717A]">
            <div className="flex items-center gap-3">
              <span className="text-white font-bold">{officialDisplay.name}</span>
              <span>•</span>
              <span>{officialDisplay.certifiedFederation}</span>
              <span>•</span>
              <span>Court: {match.courtCourtNumber || 'Main Arena'}</span>
            </div>
            <div className="text-center font-condensed font-bold tracking-widest text-[#A1A1AA] uppercase">
              Managed by <span className="text-white">SPORTXTREME EVENTS</span> — {CHAMPIONSHIP_CONFIG.tagline}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

