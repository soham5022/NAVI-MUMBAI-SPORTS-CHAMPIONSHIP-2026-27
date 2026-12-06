// ============================================================================
// SPORTXTREME EVENTS — Official Championship Landing Page (/)
// Matched closely to reference cinematic dark-red X championship showcase
// ============================================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { ArrowRight, Radio } from 'lucide-react';

export const Landing: React.FC = () => {
  const matches = useChampionshipStore((s) => s.matches);
  const settings = useChampionshipStore((s) => s.championshipSettings);
  const liveCount = matches.filter((m) => m.status === 'live').length;

  // Atmospheric single stadium pitch & ball photography matching reference aesthetic
  const heroPhoto =
    DEMO_SPORTS.find((s) => s.id === 'football')?.heroImage ||
    'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1600&q=85';

  const isCustomTitle =
    settings.name.trim().toUpperCase() !== 'NAVI MUMBAI SPORTS CHAMPIONSHIP 2026–27' &&
    settings.name.trim().toUpperCase() !== 'NAVI MUMBAI INTER CLUB SPORTS CHAMPIONSHIP 2026–27';

  return (
    <div className="relative min-h-[calc(100vh-66px)] w-full bg-[#080808] text-[#F5F5F5] overflow-hidden flex items-center justify-center">
      {/* Low-Key Atmospheric Sports Photography Layer */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={heroPhoto}
          alt="Championship Arena Action"
          className="w-full h-full object-cover object-center opacity-35 grayscale contrast-125"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,8,8,0.72) 0%, rgba(8,8,8,0.45) 45%, rgba(8,8,8,0.88) 100%)',
          }}
        />
      </div>

      {/* Massive Signature Dark-Red X Architectural Silhouette Behind Central Content */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <line
          x1="230"
          y1="-60"
          x2="1210"
          y2="960"
          stroke="#9E0000"
          strokeWidth="175"
          strokeOpacity="0.34"
        />
        <line
          x1="1210"
          y1="-60"
          x2="230"
          y2="960"
          stroke="#9E0000"
          strokeWidth="175"
          strokeOpacity="0.34"
        />
      </svg>

      {/* Balanced Radial Edge Vignette keeping central imagery visible and text razor sharp */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(8,8,8,0.12) 0%, rgba(8,8,8,0.62) 55%, rgba(8,8,8,0.96) 95%)',
        }}
      />

      {/* Centered Hero Content Stack */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 py-12 flex flex-col items-center text-center">
        {/* Status Pills Row */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-7">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#0D0D0D]/90 border border-[#292929] text-[11px] font-mono uppercase tracking-[0.18em] text-[#E2E2E2]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF0000]" />
            <span>OFFICIAL CHAMPIONSHIP PORTAL</span>
          </div>

          {liveCount > 0 && (
            <Link
              to="/live-scores"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FF0000] hover:bg-[#DC0000] text-[11px] font-mono font-bold uppercase tracking-wider text-white transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span>{liveCount} MATCHES LIVE NOW</span>
            </Link>
          )}
        </div>

        {/* Subtitle */}
        <p className="text-xs sm:text-sm md:text-base font-condensed font-bold uppercase tracking-[0.34em] text-[#E2E2E2] mb-2">
          NAVI MUMBAI INTER CLUB SPORTS
        </p>

        {/* Main Bold Italicized Condensed Title */}
        <h1 className="text-5xl sm:text-7xl lg:text-[5.5rem] xl:text-[6.25rem] font-condensed font-black italic uppercase tracking-tight leading-[0.94]">
          <span className="text-[#FFFFFF] drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
            CHAMPIONSHIP{' '}
          </span>
          <span className="text-[#FF0000] drop-shadow-[0_0_26px_rgba(255,0,0,0.45)]">
            2026–27
          </span>
        </h1>

        {isCustomTitle && (
          <p className="mt-2.5 text-xs sm:text-sm font-mono uppercase tracking-widest text-[#E2E2E2]">
            {settings.name}
          </p>
        )}

        {/* Sports & Categories Line */}
        <p className="mt-5 text-lg sm:text-2xl lg:text-[1.75rem] font-condensed font-black italic uppercase tracking-wide text-[#F5F5F5]">
          {DEMO_SPORTS.length} SPORTS. {DEMO_EVENT_CATEGORIES.length} CATEGORIES. ONE CHAMPIONSHIP.
        </p>

        {/* Description Line */}
        <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] max-w-2xl font-sans leading-relaxed">
          Follow live scores, knockout matches, tournament fixtures and championship results.
        </p>

        {/* Management Line + Thin Horizontal Divider */}
        <div className="mt-6 w-full max-w-xl">
          <div className="flex items-center justify-center pb-4 border-b border-[#292929] text-[11px] font-mono uppercase tracking-widest">
            <span>
              <span className="text-[#71717A] mr-1.5">MANAGED BY:</span>
              <strong className="text-[#FF0000] font-bold">SPORTXTREME EVENTS</strong>
            </span>
          </div>
        </div>

        {/* Centered Sharp Broadcast CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          <Link
            to="/championship"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-3.5 bg-[#FF0000] hover:bg-[#DC0000] text-white font-condensed font-black uppercase tracking-widest text-sm sm:text-base transition-colors shadow-[0_0_25px_rgba(255,0,0,0.35)] clip-angular"
          >
            <span>ENTER CHAMPIONSHIP</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/live-scores"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-3.5 bg-[#121212]/90 hover:bg-[#1C1C1C] text-[#F5F5F5] border border-[#2F2F2F] hover:border-[#FF0000]/60 font-condensed font-black uppercase tracking-widest text-sm sm:text-base transition-colors"
          >
            <Radio
              className={`w-4 h-4 ${liveCount > 0 ? 'text-[#FF0000] animate-pulse' : 'text-[#E2E2E2]'}`}
            />
            <span>WATCH LIVE SCORES</span>
          </Link>
        </div>
      </main>
    </div>
  );
};
