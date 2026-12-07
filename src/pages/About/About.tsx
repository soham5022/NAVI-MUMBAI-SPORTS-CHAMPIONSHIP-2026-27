import React from 'react';
import { CHAMPIONSHIP_CONFIG, OFFICIAL_PARTNERS } from '../../config/championship';
import { BRANDING } from '../../config/branding';
import { Trophy, Shield, Target, Award, Users, CheckCircle2, ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export const About: React.FC = () => {
  return (
    <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="border-b border-[#292929] pb-8 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#141414] border border-[#292929] mb-4">
          <span className="w-1.5 h-1.5 bg-primary" />
          <Trophy className="w-3.5 h-3.5 text-primary" />
          <span className="text-[11px] font-condensed font-black tracking-widest text-[#E2E2E2] uppercase">
            CHAMPIONSHIP VISION & FOUNDATION
          </span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-white font-condensed tracking-tight uppercase">
          About The <span className="text-primary italic">Championship</span>
        </h1>
        <p className="text-xs md:text-sm text-[#A1A1AA] mt-3 leading-relaxed font-sans">
          The Navi Mumbai Inter Club Sports Championship is the premier multi-sport platform founded to establish benchmark athletic competition and state-of-the-art live tournament broadcast operations across the region.
        </p>
      </div>

      {/* 3 Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-[#141414] border border-[#292929] space-y-3 relative overflow-hidden group hover:border-primary/50 transition-all">
          <div className="w-12 h-12 bg-primary/10 text-primary border border-primary/30 flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">14 Disciplines, One Stage</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed font-sans">
            Uniting 14 major Olympic and traditional Indian sports under unified digital scheduling, live tournament scoring, and centralized medal tables.
          </p>
        </div>

        <div className="p-6 bg-[#141414] border border-[#292929] space-y-3 relative overflow-hidden group hover:border-primary/50 transition-all">
          <div className="w-12 h-12 bg-primary/10 text-primary border border-primary/30 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">Sanctioned Governance</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed font-sans">
            Organized under the auspices of the Airoli Sports Association (ASA), ensuring strict adherence to national federation codes and certified referee appointments.
          </p>
        </div>

        <div className="p-6 bg-[#141414] border border-[#292929] space-y-3 relative overflow-hidden group hover:border-primary/50 transition-all">
          <div className="w-12 h-12 bg-primary/10 text-primary border border-primary/30 flex items-center justify-center">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">Broadcast Scoring Network</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed font-sans">
            Managed end-to-end by SPORTXTREME EVENTS, delivering court-side digital referee consoles, real-time public feeds, and photo-finish broadcast accuracy.
          </p>
        </div>
      </div>

      {/* Leadership & Organizers Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Airoli Sports Association */}
        <div className="p-8 bg-[#141414] border border-[#292929] space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-[#080808] border border-[#292929] flex items-center justify-center font-condensed font-black text-xl tracking-widest text-[#F5F5F5]">
              ASA
            </div>
            <div>
              <span className="text-xs font-condensed font-black uppercase tracking-wider text-primary block">
                Sanctioning & Governance
              </span>
              <h2 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">
                Airoli Sports Association (ASA)
              </h2>
            </div>
          </div>

          <p className="text-xs md:text-sm text-[#A1A1AA] leading-relaxed font-sans">
            Airoli Sports Association is a non-profit registered sports development institution dedicated to promoting athletic excellence, managing international-standard indoor wooden court facilities, and governing fair sporting leagues across Navi Mumbai.
          </p>

          <ul className="space-y-2 text-xs text-[#A1A1AA] pt-3 border-t border-[#222222] font-sans">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Certified BAI and TTFI standard indoor court complexes</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Independent technical jury and referee appointment panels</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Affiliated member club accreditation and ethics council</span>
            </li>
          </ul>
        </div>

        {/* SPORTXTREME EVENTS */}
        <div className="p-8 bg-[#141414] border border-[#292929] space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 px-3 bg-[#0A0A0A] border border-[#292929] flex items-center justify-center">
              <img
                src={BRANDING.assets.logo}
                alt="SPORTXTREME EVENTS Logo"
                className="h-12 w-auto object-contain"
              />
            </div>
            <div>
              <span className="text-xs font-condensed font-black uppercase tracking-wider text-primary block">
                Turnkey Management & Technology
              </span>
              <h2 className="text-xl font-condensed font-bold text-white uppercase tracking-wide">
                SPORTXTREME EVENTS
              </h2>
            </div>
          </div>

          <p className="text-xs md:text-sm text-[#A1A1AA] leading-relaxed font-sans">
            SPORTXTREME EVENTS is an internationally inspired sports tournament management, live broadcasting, and athletic event engineering company. We transform traditional tournaments into high-octane broadcast experiences. <span className="text-white font-condensed font-bold italic">THE PLAN BEHIND THE PLAY.</span>
          </p>

          <ul className="space-y-2 text-xs text-[#A1A1AA] pt-3 border-t border-[#222222] font-sans">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Court-side computerized referee consoles and real-time scoreboard feeds</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Real-time spectator audience tracking and live scoring sync</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span>Live streaming overlays, high-speed photography, and brand partner integrations</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Confirmed Partners List */}
      {OFFICIAL_PARTNERS.length > 0 && (
        <div className="bg-[#141414] border border-[#292929] p-6 space-y-4 text-center">
          <h3 className="text-xs font-condensed font-black uppercase tracking-widest text-[#A1A1AA]">
            Confirmed Partners &amp; Support
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            {OFFICIAL_PARTNERS.map((p, i) => (
              <span key={i} className="flex items-center gap-2 bg-[#0A0A0A] px-3.5 py-1.5 border border-[#292929]">
                <span className="w-1.5 h-1.5 bg-primary" />
                <strong className="text-white font-condensed uppercase tracking-wider">{p.name}</strong>
                <span className="text-[#71717A] font-sans">({p.type})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
