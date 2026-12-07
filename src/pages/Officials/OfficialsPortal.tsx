// ============================================================================
// SPORTXTREME EVENTS — Umpire / Referee Login Portal (/officials)
// Protected Entry Point — Public Official Self-Registration Disabled
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  ShieldCheck,
  LogIn,
  LogOut,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Shield,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import {
  AuthService,
  DEMO_OFFICIALS,
  OfficialUser,
  getDefaultRouteForRole,
  isChampionshipAdmin,
  isChiefReferee,
} from '../../services/auth.service';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { isDemoToolsAllowed, isLiveMode } from '../../config/app-mode';
import { BRANDING } from '../../config/branding';
import { DEMO_SPORTS } from '../../data/sports';

export const OfficialsPortal: React.FC = () => {
  const navigate = useNavigate();
  const officialsDirectory = useChampionshipStore((state) => state.officials);
  const settings = useChampionshipStore((state) => state.championshipSettings);
  const liveMode = isLiveMode();
  const demoToolsAllowed = isDemoToolsAllowed();

  const [currentOfficial, setCurrentOfficial] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setCurrentOfficial(next));
    return unsub;
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const signedIn = await AuthService.loginOfficial(email, password);
      setCurrentOfficial(signedIn);
      navigate(getDefaultRouteForRole(signedIn.role));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign in failed. Verify your credentials and account status.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await AuthService.logout();
    setCurrentOfficial(null);
    setEmail('');
    setPassword('');
    setErrorMsg(null);
  };

  const prefillDemoCredentials = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo-official-pass');
    setErrorMsg(null);
  };

  const demoList = officialsDirectory.length > 0 ? officialsDirectory : DEMO_OFFICIALS;

  return (
    <div className="min-h-[82vh] bg-[#080808] text-[#F5F5F5] py-10 px-4 sm:px-6 lg:px-8 xl:px-12">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Official Brand Header */}
        <div className="bg-[#0D0D0D] border border-[#292929] p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#FF0000]" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FF0000]/15 border border-[#FF0000]/40 text-xs font-mono font-bold uppercase tracking-widest text-[#FF0000]">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  AUTHORIZED ACCESS ONLY • {liveMode ? 'LIVE SUPABASE AUTH' : demoToolsAllowed ? 'DEMO OPERATIONS (DEV)' : 'SUPABASE AUTH REQUIRED'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-condensed font-black uppercase tracking-tight text-white">
                UMPIRE / REFEREE LOGIN
              </h1>
              <p className="text-sm text-[#A1A1AA] max-w-2xl">
                Official match scoring access for {settings.name}. Public spectators do not need to log in to view live scores, brackets, or fixtures.
              </p>
              <p className="text-xs font-mono uppercase tracking-widest text-[#E2E2E2]">
                Managed by <strong className="text-[#FF0000]">SPORTXTREME EVENTS</strong> • {BRANDING.tagline}
              </p>
            </div>

            <div className="flex-shrink-0 p-4 bg-[#141414] border border-[#292929]">
              <img
                src={BRANDING.assets.logo}
                alt="SPORTXTREME EVENTS"
                className="h-12 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Already Authenticated Session View */}
        {currentOfficial ? (
          <div className="bg-[#111111] border border-[#292929] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#242424]">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-green-500/15 border border-green-500/40 text-green-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-green-400">
                    Active Official Session
                  </span>
                  <h2 className="text-2xl font-condensed font-black uppercase text-white">
                    {currentOfficial.name}
                  </h2>
                  <p className="text-xs text-[#A1A1AA] font-mono">
                    {currentOfficial.email} • Role: {currentOfficial.role.replace('_', ' ').toUpperCase()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1C1C1C] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase tracking-wider text-white transition-colors"
              >
                <LogOut className="w-4 h-4 text-[#FF0000]" />
                Sign Out
              </button>
            </div>

            {!isChampionshipAdmin(currentOfficial) && !isChiefReferee(currentOfficial) && (
              <div className="space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
                  Assigned Sports Scope
                </span>
                <div className="flex flex-wrap gap-2">
                  {(currentOfficial.assignedSportIds || []).length > 0 ? (
                    (currentOfficial.assignedSportIds || []).map((sid) => {
                      const sportName = DEMO_SPORTS.find((s) => s.id === sid)?.name || sid;
                      return (
                        <span
                          key={sid}
                          className="px-3 py-1 bg-[#171717] border border-[#292929] text-xs font-bold text-[#E2E2E2]"
                        >
                          {sportName}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-amber-400 font-mono">
                      No sports assigned yet — contact Master Admin.
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {isChampionshipAdmin(currentOfficial) && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-sm font-black uppercase tracking-wider transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  Open Admin Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {isChiefReferee(currentOfficial) && (
                <Link
                  to="/chief-referee"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-sm font-black uppercase tracking-wider transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  Open Head Umpire Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                to="/officials/dashboard"
                className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-black uppercase tracking-wider transition-colors ${
                  isChampionshipAdmin(currentOfficial) || isChiefReferee(currentOfficial)
                    ? 'bg-[#1C1C1C] hover:bg-[#2A2A2A] border border-[#3A3A3A] text-white'
                    : 'bg-[#FF0000] hover:bg-red-700 text-white'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Open My Assigned Matches
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* Sign-In Form + Provisioning Notice */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-[#0F0F0F] border border-[#292929] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-2xl font-condensed font-black uppercase text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#FF0000]" />
                  Official Sign In
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Enter your championship official email and password issued by Master Admin.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 bg-red-950/50 border border-red-700/60 text-red-200 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#FF0000] flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label
                    htmlFor="official-email"
                    className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="official-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="referee.name@sportxtremeevents.com"
                    className="w-full px-3.5 py-3 bg-[#080808] border border-[#2F2F2F] focus:border-[#FF0000] focus:outline-none text-sm text-white placeholder-[#52525B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="official-password"
                    className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="official-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-3 bg-[#080808] border border-[#2F2F2F] focus:border-[#FF0000] focus:outline-none text-sm text-white placeholder-[#52525B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-5 bg-[#FF0000] hover:bg-red-700 disabled:opacity-50 text-white font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {loading ? 'Verifying Official Session...' : 'Sign In'}
                </button>
              </form>

              <div className="pt-4 border-t border-[#222222] flex items-start gap-2.5 text-xs text-[#A1A1AA]">
                <ShieldCheck className="w-4 h-4 text-[#FF0000] flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">No Public Self-Registration:</strong> Umpire, referee, and admin accounts are provisioned directly by Master Admin via Championship Operations / Supabase Auth.
                </span>
              </div>
            </div>

            {/* Right Panel: Security Policy or Demo Test Accounts Helper */}
            <div className="lg:col-span-6 space-y-4">
              {!liveMode && demoToolsAllowed ? (
                <div className="bg-[#111111] border border-[#292929] p-6 space-y-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF0000] font-bold">
                      LOCAL DEVELOPMENT DIRECTORY
                    </span>
                    <h3 className="text-lg font-condensed font-black uppercase text-white mt-0.5">
                      Pre-Configured Official Accounts (Click to Fill Form)
                    </h3>
                    <p className="text-xs text-[#A1A1AA] mt-1">
                      Select an authorized Demo Official below to test sport-isolated scoring permissions or Master Admin governance locally.
                    </p>
                  </div>

                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {demoList.map((off) => {
                      const sportsLabel =
                        off.role === 'super_admin'
                          ? 'All 14 Sports (Master Admin)'
                          : (off.assignedSportIds || [])
                              .map((id) => DEMO_SPORTS.find((s) => s.id === id)?.name || id)
                              .join(', ') || 'Unassigned';

                      return (
                        <button
                          key={off.id}
                          type="button"
                          onClick={() => prefillDemoCredentials(off.email)}
                          disabled={off.isActive === false}
                          className="w-full text-left p-3 bg-[#080808] hover:bg-[#171717] border border-[#252525] hover:border-[#FF0000]/60 transition-colors disabled:opacity-40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white">{off.name}</span>
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-[#1F1F1F] text-[#E2E2E2] border border-[#333333]">
                              {off.role.replace('_', ' ')}
                              {off.isActive === false ? ' • INACTIVE' : ''}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#A1A1AA] mt-1">{off.email}</div>
                          <div className="text-[11px] text-[#71717A] mt-0.5">Scope: {sportsLabel}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-[#111111] border border-[#292929] p-6 space-y-3">
                  <h3 className="text-lg font-condensed font-black uppercase text-white">
                    {liveMode ? 'Live Operations Security Protocol' : 'Officials Login Locked Until Supabase Setup'}
                  </h3>
                  <ul className="space-y-2 text-xs text-[#A1A1AA] list-disc pl-4">
                    <li>Sessions are authenticated via Supabase Auth JWT tokens (public demo shortcuts disabled).</li>
                    <li>Umpires can only open and score sports and matches explicitly assigned to them.</li>
                    <li>Deactivated accounts are immediately blocked from all server-side scoring RPCs.</li>
                    <li>Spectators can follow all live scores and brackets freely without signing in.</li>
                  </ul>
                </div>
              )}

              <div className="bg-[#0D0D0D] border border-[#242424] p-4 flex items-center justify-between gap-3">
                <div className="text-xs text-[#A1A1AA]">
                  Here as a spectator, player, or coach?
                </div>
                <Link
                  to="/live-scores"
                  className="text-xs font-bold uppercase tracking-wider text-[#FF0000] hover:underline flex items-center gap-1"
                >
                  Watch Live Scores Free <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
