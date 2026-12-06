// ============================================================================
// SPORTXTREME EVENTS — Cinematic Landing Page (/)
// Full-screen black multi-sport entry experience with zero header clutter
// ============================================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { CHAMPIONSHIP_CONFIG } from '../../config/championship';
import { BRANDING } from '../../config/branding';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { ArrowRight, Radio, ShieldCheck, Trophy, Layers } from 'lucide-react';

export const Landing: React.FC = () => {
  const { matches } = useChampionshipStore();
  const liveCount = matches.filter((m) => m.status === 'live').length;

  // Multi-sport backdrop visuals drawn from official championship disciplines
  const backdropSports = DEMO_SPORTS.slice(0, 8);

  return (
    <div className="relative min-h-screen w-full bg-[#080808] text-[#F5F5F5] overflow-hidden flex flex-col justify-between">
      {/* Multi-Sport Dark Montage Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-20">
        <div className="grid grid-cols-2 md:grid-cols-4 h-full w-full gap-0.5">
          {backdropSports.map((sport) => (
            <div key={sport.id} className="relative overflow-hidden bg-[#121212]">
              <img
                src={sport.heroImage}
                alt={sport.name}
                className="w-full h-full object-cover grayscale contrast-125 scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/60 to-[#080808]/80" />
            </div>
          ))}
        </div>
      </div>

      {/* Deep Cinematic Radial Vignette */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255,0,0,0.08) 0%, rgba(8,8,8,0.86) 45%, rgba(8,8,8,0.98) 100%)',
        }}
      />

      {/* Subtle Racing-Red Architectural X Hairlines Inspired by Logo */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-25"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        <line x1="120" y1="0" x2="1320" y2="900" stroke="#FF0000" strokeWidth="1" strokeOpacity="0.22" />
        <line x1="1320" y1="0" x2="120" y2="900" stroke="#FF0000" strokeWidth="1" strokeOpacity="0.22" />
        <line x1="680" y1="0" x2="760" y2="900" stroke="#292929" strokeWidth="1" strokeOpacity="0.5" />
      </svg>

      {/* Top Minimal Accreditation Strip */}
      <div className="relative z-10 w-full max-w-[1600px] mx-auto px-6 sm:px-10 pt-6 pb-2 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#171717]/90 border border-[#292929] text-[11px] font-mono uppercase tracking-widest text-[#E2E2E2]">
          <span className="w-2 h-2 rounded-full bg-[#FF0000]" />
          <span>Official Championship Live Platform</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-widest text-[#A1A1AA]">
          <span>Organized by {CHAMPIONSHIP_CONFIG.organizer.name}</span>
          <span className="text-[#FF0000]">•</span>
          <span className="text-[#E2E2E2] font-semibold">
            {CHAMPIONSHIP_CONFIG.tournamentFormat || 'Knockout'} Format
          </span>
        </div>
      </div>

      {/* Center Hero Experience */}
      <main className="relative z-10 w-full max-w-[1400px] mx-auto px-6 sm:px-10 py-10 md:py-16 flex flex-col items-center text-center">
        {/* Official SPORTXTREME EVENTS Brand Asset */}
        <div className="mb-8 p-3 sm:p-4 bg-[#000000]/90 border border-[#292929] shadow-[0_0_50px_rgba(255,0,0,0.12)]">
          <img
            src={BRANDING.assets.logo}
            alt="SPORTXTREME EVENTS — THE PLAN BEHIND THE PLAY"
            className="h-14 sm:h-20 md:h-24 w-auto object-contain"
          />
        </div>

        {/* Brand Ownership Label */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 mb-5 bg-[#171717] border border-[#FF0000]/40 text-xs sm:text-sm font-condensed font-bold uppercase tracking-[0.22em] text-[#F5F5F5]">
          <span className="text-[#FF0000]">Managed by</span>
          <span>SPORTXTREME EVENTS</span>
        </div>

        {/* Main Championship Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-condensed font-black uppercase tracking-tight text-[#F5F5F5] leading-[0.95] max-w-5xl">
          {CHAMPIONSHIP_CONFIG.name}
        </h1>

        {/* Supporting Headline */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-lg sm:text-2xl lg:text-3xl font-condensed font-extrabold uppercase tracking-widest text-[#E2E2E2]">
          <span>{DEMO_SPORTS.length} SPORTS.</span>
          <span className="text-[#FF0000] font-black">/</span>
          <span>{DEMO_EVENT_CATEGORIES.length} CATEGORIES.</span>
          <span className="text-[#FF0000] font-black">/</span>
          <span className="text-[#F5F5F5]">ONE CHAMPIONSHIP.</span>
        </div>

        {/* Official Brand Tagline */}
        <p className="mt-4 text-xs sm:text-sm font-mono uppercase tracking-[0.35em] text-[#A1A1AA]">
          {CHAMPIONSHIP_CONFIG.tagline}
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          <Link
            to="/championship"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#FF0000] hover:bg-[#DC0000] text-[#F5F5F5] font-condensed font-black uppercase tracking-widest text-base sm:text-lg transition-all shadow-[0_0_30px_rgba(255,0,0,0.35)]"
          >
            <span>ENTER CHAMPIONSHIP</span>
            <ArrowRight className="w-5 h-5" />
          </Link>

          <Link
            to="/live-scores"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#171717] hover:bg-[#222222] text-[#F5F5F5] border border-[#292929] hover:border-[#FF0000]/60 font-condensed font-black uppercase tracking-widest text-base sm:text-lg transition-all"
          >
            <Radio className={`w-5 h-5 ${liveCount > 0 ? 'text-[#FF0000] animate-pulse' : 'text-[#E2E2E2]'}`} />
            <span>WATCH LIVE SCORES</span>
            {liveCount > 0 && (
              <span className="px-2 py-0.5 text-xs bg-[#FF0000] text-white font-mono">
                {liveCount}
              </span>
            )}
          </Link>
        </div>

        {/* Spectator Open Access Notice */}
        <p className="mt-6 text-xs text-[#A1A1AA] font-sans">
          Open spectator portal — view live multi-court scores, fixtures, and knockout brackets without login.
        </p>
      </main>

      {/* Bottom Summary Architecture Bar */}
      <footer className="relative z-10 w-full border-t border-[#292929] bg-[#0A0A0A]/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-6 sm:px-10 py-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            <div className="flex items-center gap-3 p-3 bg-[#171717]/80 border border-[#292929]">
              <Trophy className="w-5 h-5 text-[#FF0000] flex-shrink-0" />
              <div>
                <div className="text-lg font-condensed font-black text-white leading-none">
                  {DEMO_SPORTS.length} SPORTS
                </div>
                <div className="text-[11px] text-[#A1A1AA] mt-0.5">All Official Disciplines</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-[#171717]/80 border border-[#292929]">
              <Layers className="w-5 h-5 text-[#E2E2E2] flex-shrink-0" />
              <div>
                <div className="text-lg font-condensed font-black text-white leading-none">
                  {DEMO_EVENT_CATEGORIES.length} CATEGORIES
                </div>
                <div className="text-[11px] text-[#A1A1AA] mt-0.5">Individual, Pairs & Team Events</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-[#171717]/80 border border-[#292929]">
              <Radio className="w-5 h-5 text-[#FF0000] flex-shrink-0" />
              <div>
                <div className="text-lg font-condensed font-black text-white leading-none">
                  {liveCount} LIVE MATCHES
                </div>
                <div className="text-[11px] text-[#A1A1AA] mt-0.5">Simultaneous Multi-Court Feeds</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-[#171717]/80 border border-[#292929]">
              <ShieldCheck className="w-5 h-5 text-[#E2E2E2] flex-shrink-0" />
              <div>
                <div className="text-lg font-condensed font-black text-white leading-none">
                  KNOCKOUT FORMAT
                </div>
                <div className="text-[11px] text-[#A1A1AA] mt-0.5">Managed by SPORTXTREME EVENTS</div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#1F1F1F] flex flex-wrap items-center justify-between gap-3 text-xs text-[#A1A1AA]">
            <span>
              Matches contested between registered players &amp; teams • Clubs serve strictly as institutional affiliations
            </span>
            <div className="flex items-center gap-5 font-medium">
              <Link to="/sports" className="hover:text-white transition-colors">
                14 Sports Directory
              </Link>
              <Link to="/brackets" className="hover:text-white transition-colors">
                Knockout Brackets
              </Link>
              <Link to="/officials" className="hover:text-white transition-colors">
                Officials Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
