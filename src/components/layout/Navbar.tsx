import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { AuthService, OfficialUser } from '../../services/auth.service';
import { BRANDING } from '../../config/branding';
import { RegistrationModal } from '../common/RegistrationModal';
import {
  Menu,
  X,
  Radio,
  FileText,
  Image,
  Info,
  Phone,
  ChevronDown,
  UserCheck,
  Trophy,
  Users,
  Shield,
  Sliders,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [activeOfficial, setActiveOfficial] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );

  const { matches, championshipSettings } = useChampionshipStore();
  const liveCount = matches.filter((m) => m.status === 'live').length;

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setActiveOfficial(next));
    return unsub;
  }, []);

  const closeMobile = () => {
    setMobileMenuOpen(false);
    setMoreDropdownOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 flex items-center gap-1.5 ${
      isActive
        ? 'text-white font-semibold after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-0.5 after:bg-primary'
        : 'text-[#A1A1AA] hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#080808]/95 backdrop-blur-md border-b border-[#292929]">
        <div className="max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="flex items-center justify-between gap-3 h-[64px] md:h-[74px]">
            {/* Left: Original SPORTXTREME EVENTS Logo + Championship Identity */}
            <Link to="/championship" className="flex items-center gap-3 flex-shrink-0 group">
              <img
                src={BRANDING.assets.logo}
                alt="SPORTXTREME EVENTS — THE PLAN BEHIND THE PLAY"
                className="h-8 md:h-10 w-auto object-contain transition-opacity group-hover:opacity-90"
              />
              <div className="hidden sm:flex flex-col border-l border-[#292929] pl-3">
                <span className="text-xs xl:text-sm font-condensed font-black uppercase tracking-wider text-[#F5F5F5] leading-tight truncate max-w-[185px] 2xl:max-w-none">
                  {championshipSettings.name}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#A1A1AA] leading-tight">
                  Managed by <strong className="text-[#FF0000] font-semibold">SPORTXTREME EVENTS</strong>
                </span>
              </div>
            </Link>

            {/* Centre Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
              <NavLink to="/live-scores" className={navLinkClass}>
                <span className="flex items-center gap-1.5">
                  <Radio className={`w-3.5 h-3.5 ${liveCount > 0 ? 'text-primary animate-pulse' : 'text-[#A1A1AA]'}`} />
                  Live Scores
                  {liveCount > 0 && (
                    <span className="bg-primary text-white text-[11px] font-bold px-1.5 py-0.2 rounded-full font-sans">
                      {liveCount}
                    </span>
                  )}
                </span>
              </NavLink>

              <NavLink to="/sports" className={navLinkClass}>
                Sports
              </NavLink>

              <NavLink to="/fixtures" className={navLinkClass}>
                Fixtures
              </NavLink>

              <NavLink to="/results" className={navLinkClass}>
                Results
              </NavLink>

              <NavLink to="/brackets" className={navLinkClass}>
                Knockout Brackets
              </NavLink>

              {/* More Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                  onBlur={() => setTimeout(() => setMoreDropdownOpen(false), 200)}
                  className="px-3 py-2 text-sm font-medium text-[#A1A1AA] hover:text-white flex items-center gap-1 transition-colors"
                >
                  <span>More</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
                </button>

                {moreDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#141414] border border-[#292929] shadow-2xl py-2 z-50 animate-fadeIn text-sm">
                    <Link
                      to="/championship"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#F5F5F5] hover:text-white hover:bg-[#1C1C1C] transition-colors font-medium"
                    >
                      <Trophy className="w-4 h-4 text-primary" />
                      <span>Championship Hub</span>
                    </Link>
                    <Link
                      to="/standings"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Trophy className="w-4 h-4 text-amber-400" />
                      <span>Medal Standings</span>
                    </Link>
                    <Link
                      to="/players"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Users className="w-4 h-4 text-[#E2E2E2]" />
                      <span>Athletes Directory</span>
                    </Link>
                    <Link
                      to="/clubs"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Shield className="w-4 h-4 text-primary" />
                      <span>Participating Clubs</span>
                    </Link>
                    <Link
                      to="/rule-books"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <FileText className="w-4 h-4 text-[#E2E2E2]" />
                      <span>Official Rule Books</span>
                    </Link>
                    <Link
                      to="/gallery"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Image className="w-4 h-4 text-primary" />
                      <span>Media Gallery</span>
                    </Link>
                    <div className="border-t border-[#292929] my-1"></div>
                    <Link
                      to="/about"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Info className="w-4 h-4 text-[#E2E2E2]" />
                      <span>About Championship</span>
                    </Link>
                    <Link
                      to="/contact"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-primary" />
                      <span>Contact & Venues</span>
                    </Link>
                    <div className="border-t border-[#292929] my-1"></div>
                    <Link
                      to="/demo-control"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <Sliders className="w-4 h-4 text-primary" />
                      <span>Demo Control Center</span>
                    </Link>
                    <Link
                      to="/officials"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors"
                    >
                      <UserCheck className="w-4 h-4 text-red-500" />
                      <span>Officials Portal</span>
                    </Link>
                    <Link
                      to="/admin"
                      onClick={() => setMoreDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-red-400 hover:text-white hover:bg-[#1C1C1C] transition-colors font-bold"
                    >
                      <Shield className="w-4 h-4 text-red-500" />
                      <span>Championship Admin</span>
                    </Link>
                  </div>
                )}
              </div>
            </nav>

            {/* Right Action Buttons */}
            <div className="hidden sm:flex items-center gap-3">
              <Link
                to={
                  activeOfficial
                    ? activeOfficial.role === 'super_admin'
                      ? '/admin'
                      : '/officials/dashboard'
                    : '/officials'
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#171717] hover:bg-[#202020] text-[#E2E2E2] hover:text-white border border-[#292929] text-sm font-medium whitespace-nowrap transition-colors"
              >
                <UserCheck className="w-4 h-4 text-primary" />
                <span>
                  {activeOfficial
                    ? activeOfficial.role === 'super_admin'
                      ? 'Master Admin'
                      : 'My Matches'
                    : 'Officials Login'}
                </span>
              </Link>

              <button
                onClick={() => setRegistrationModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold whitespace-nowrap transition-colors shadow-sm"
              >
                <span>Register</span>
              </button>
            </div>

            {/* Mobile Menu Toggle Button */}
            <div className="flex items-center gap-2 lg:hidden">
              <Link
                to="/live-scores"
                className="flex items-center gap-1.5 bg-primary text-white px-2.5 py-1 text-xs font-bold"
              >
                <Radio className="w-3 h-3 animate-pulse" />
                <span>LIVE</span>
              </Link>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 bg-[#171717] border border-[#292929] text-[#A1A1AA] hover:text-white"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#080808] border-b border-[#292929] px-4 pt-3 pb-6 max-h-[85vh] overflow-y-auto space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link
                to="/championship"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Championship Hub
              </Link>
              <Link
                to="/live-scores"
                onClick={closeMobile}
                className="p-3 bg-primary/20 border border-primary/40 text-white font-bold hover:bg-primary/30 flex items-center gap-2"
              >
                <Radio className="w-4 h-4 text-primary animate-pulse" />
                Live Scores ({liveCount})
              </Link>
              <Link
                to="/sports"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Sports
              </Link>
              <Link
                to="/fixtures"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Fixtures
              </Link>
              <Link
                to="/results"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Results
              </Link>
              <Link
                to="/brackets"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Knockout Brackets
              </Link>
              <Link
                to="/standings"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Standings
              </Link>
              <Link
                to="/players"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Athletes
              </Link>
              <Link
                to="/clubs"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Clubs
              </Link>
              <Link
                to="/rule-books"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Rule Books
              </Link>
              <Link
                to="/gallery"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Gallery
              </Link>
              <Link
                to="/about"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                About
              </Link>
              <Link
                to="/contact"
                onClick={closeMobile}
                className="p-3 bg-[#171717] border border-[#292929] text-white hover:bg-[#202020] flex items-center gap-2"
              >
                Contact
              </Link>
            </div>

            <div className="pt-2 border-t border-[#292929] space-y-2">
              <div className="grid grid-cols-2 gap-2 font-medium text-sm">
                <Link
                  to="/officials"
                  onClick={closeMobile}
                  className="p-2.5 bg-[#171717] border border-[#292929] text-[#E2E2E2] text-center"
                >
                  Officials Login
                </Link>
                <button
                  onClick={() => {
                    closeMobile();
                    setRegistrationModalOpen(true);
                  }}
                  className="p-2.5 bg-primary text-white font-bold"
                >
                  Register Now
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Modals */}
      <RegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => setRegistrationModalOpen(false)}
      />
    </>
  );
};
