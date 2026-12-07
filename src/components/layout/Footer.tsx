import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CHAMPIONSHIP_CONFIG, OFFICIAL_PARTNERS } from '../../config/championship';
import { BRANDING } from '../../config/branding';
import { DEMO_SPORTS } from '../../data/sports';
import {
  Trophy,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  ChevronRight,
  Shield,
} from 'lucide-react';

export const Footer: React.FC = () => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="relative bg-[#080808] border-t border-[#292929] text-[#A1A1AA] text-xs mt-20">
      {/* Civic Sanction & Patrons Banner (Only rendered when confirmed partners exist) */}
      {OFFICIAL_PARTNERS.length > 0 && (
        <div className="border-b border-[#1F1F1F] bg-[#101010] py-4 px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-[1800px] w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                Confirmed Partners:
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#A1A1AA]">
              {OFFICIAL_PARTNERS.map((p, idx) => (
                <span key={idx} className="flex items-center gap-2 hover:text-white transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                  <span className="font-medium text-[#E2E2E2]">{p.name}</span>
                  <span className="text-[11px] text-[#71717A]">({p.type})</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Footer Content */}
      <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Col 1 & 2: Official Brand Profile */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/championship" className="inline-block">
              <img
                src={BRANDING.assets.logo}
                alt="SPORTXTREME EVENTS — THE PLAN BEHIND THE PLAY"
                className="h-12 w-auto object-contain"
              />
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 bg-[#141414] border border-[#292929] text-[11px] font-condensed font-bold uppercase tracking-widest text-white">
                Managed by SPORTXTREME EVENTS
              </span>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF0000]">
                THE PLAN BEHIND THE PLAY
              </span>
            </div>

            <p className="text-[#A1A1AA] text-xs md:text-sm leading-relaxed max-w-md font-sans">
              From championship scheduling to live scoring and broadcast production, <strong className="text-white font-medium">SPORTXTREME EVENTS</strong> delivers end-to-end sports management infrastructure for tournaments of distinction.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-4 text-xs font-sans">
              <div className="p-3.5 bg-[#141414] border border-[#292929] space-y-1 flex-1">
                <span className="text-[10px] font-bold uppercase text-[#71717A] tracking-wider block">
                  Sanctioning & Governance
                </span>
                <strong className="text-white block font-medium">
                  {CHAMPIONSHIP_CONFIG.organizer.name}
                </strong>
                <span className="text-[#71717A] text-[11px] block">
                  Host institution & technical jury
                </span>
              </div>

              <div className="p-3.5 bg-[#141414] border border-[#292929] space-y-1 flex-1">
                <span className="text-[10px] font-bold uppercase text-primary tracking-wider block">
                  Event Management & Tech
                </span>
                <strong className="text-white block font-medium">
                  {CHAMPIONSHIP_CONFIG.management.name}
                </strong>
                <span className="text-[#71717A] text-[11px] block font-mono">
                  {BRANDING.tagline}
                </span>
              </div>
            </div>
          </div>

          {/* Col 3: 14 Sports Quick Links */}
          <div className="space-y-3 font-sans">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-primary" />
              14 Championship Sports
            </h4>
            <ul className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[#A1A1AA] text-xs">
              {DEMO_SPORTS.map((sport) => (
                <li key={sport.id}>
                  <Link
                    to={`/sports/${sport.id}`}
                    className="hover:text-white transition-colors flex items-center gap-1"
                  >
                    <ChevronRight className="w-3 h-3 text-[#71717A]" />
                    <span className="truncate">{sport.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Platform Navigation */}
          <div className="space-y-3 font-sans">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Platform Navigation
            </h4>
            <ul className="space-y-2 text-[#A1A1AA] text-xs">
              <li>
                <Link to="/championship" className="hover:text-white transition-colors font-medium text-[#E2E2E2]">
                  Championship Hub
                </Link>
              </li>
              <li>
                <Link to="/live-scores" className="hover:text-white transition-colors">
                  Live Match Centre
                </Link>
              </li>
              <li>
                <Link to="/brackets" className="hover:text-white transition-colors">
                  Knockout Brackets
                </Link>
              </li>
              <li>
                <Link to="/fixtures" className="hover:text-white transition-colors">
                  Fixtures & Schedules
                </Link>
              </li>
              <li>
                <Link to="/results" className="hover:text-white transition-colors">
                  Certified Results
                </Link>
              </li>
              <li>
                <Link to="/standings" className="hover:text-white transition-colors">
                  Medal Tally & Standings
                </Link>
              </li>
              <li>
                <Link to="/players" className="hover:text-white transition-colors">
                  Athletes Directory
                </Link>
              </li>
              <li>
                <Link to="/clubs" className="hover:text-white transition-colors">
                  Participating Clubs (4)
                </Link>
              </li>
              <li>
                <Link to="/rule-books" className="hover:text-white transition-colors">
                  Technical Rule Books
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors">
                  Media Photography Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 5: Contact & Operations */}
          <div className="space-y-3 font-sans">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Championship Desk
            </h4>
            <div className="space-y-2.5 text-xs text-[#A1A1AA]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-[11px] leading-relaxed">{BRANDING.contact.desk}</span>
              </div>
              {BRANDING.contact.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                  <a href={`tel:${BRANDING.contact.phone}`} className="hover:text-white font-mono text-[11px]">
                    {BRANDING.contact.phone}
                  </a>
                </div>
              )}
              {BRANDING.contact.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary flex-shrink-0" />
                  <a href={`mailto:${BRANDING.contact.email}`} className="hover:text-white truncate text-[11px]">
                    {BRANDING.contact.email}
                  </a>
                </div>
              )}
            </div>

            <div className="pt-2">
              {CHAMPIONSHIP_CONFIG.registrationUrl ? (
                <a
                  href={CHAMPIONSHIP_CONFIG.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#171717] hover:bg-[#202020] text-[#E2E2E2] hover:text-white border border-[#292929] text-xs font-semibold transition-colors"
                >
                  <span>External Registration Site</span>
                  <ExternalLink className="w-3.5 h-3.5 text-primary" />
                </a>
              ) : (
                <Link
                  to="/contact"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#171717] hover:bg-[#202020] text-[#E2E2E2] hover:text-white border border-[#292929] text-xs font-semibold transition-colors"
                >
                  <span>Registration Dates &amp; Desk TBA</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="border-t border-[#1F1F1F] mt-12 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#71717A] font-sans">
          <div>
            © 2026–27 {CHAMPIONSHIP_CONFIG.name}. Managed by{' '}
            <strong className="text-white font-medium">SPORTXTREME EVENTS</strong> — <span className="text-[#FF0000]">THE PLAN BEHIND THE PLAY</span>.
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setLegalModal('privacy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <button
              onClick={() => setLegalModal('terms')}
              className="hover:text-white transition-colors"
            >
              Tournament Terms
            </button>
          </div>
        </div>
      </div>

      {/* Legal Dialog */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-[#141414] border border-[#292929] p-6 shadow-2xl space-y-4 font-sans">
            <h3 className="text-base font-bold text-white">
              {legalModal === 'privacy'
                ? 'Championship Privacy & Athlete Data Protection'
                : 'Tournament Terms & Fair Play Regulations'}
            </h3>
            <div className="text-xs text-[#A1A1AA] space-y-2 max-h-60 overflow-y-auto pr-2 leading-relaxed">
              <p>
                In compliance with sports federation privacy standards, private contact numbers, residential addresses, official birth certificates, and financial records of participants are protected and never displayed publicly.
              </p>
              <p>
                Public platform data is limited strictly to match fixtures, court assignments, verified point scores, medal tallies, and photographic media captured in accredited championship venues.
              </p>
              <p>
                Demonstration match feeds, score events, and statistics displayed in DEMO mode represent simulated preview data prior to live tournament operations.
              </p>
            </div>
            <div className="pt-2 text-right">
              <button
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 bg-primary text-white font-semibold text-xs hover:bg-primary-hover transition-colors"
              >
                Acknowledge & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
