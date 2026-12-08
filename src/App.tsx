import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { WifiOff, RefreshCw, AlertTriangle, Database, KeyRound } from 'lucide-react';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ScrollToTop } from './components/common/ScrollToTop';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { RealtimeService } from './services/realtime.service';
import { AuthService, OfficialUser } from './services/auth.service';
import { SupabaseDataService } from './services/supabaseData.service';
import { useChampionshipStore } from './store/useChampionshipStore';
import { getLiveModeConfigError, isDemoMode, isLiveMode } from './config/app-mode';
import { useConnectionStatus } from './hooks/useConnectionStatus';

// Lazy-loaded pages for optimal bundle splitting
const Landing = lazy(() => import('./pages/Landing/Landing').then(m => ({ default: m.Landing })));
const ChampionshipHub = lazy(() => import('./pages/ChampionshipHub/ChampionshipHub').then(m => ({ default: m.ChampionshipHub })));
const Home = lazy(() => import('./pages/Home/Home').then(m => ({ default: m.Home })));
const LiveScores = lazy(() => import('./pages/LiveScores/LiveScores').then(m => ({ default: m.LiveScores })));
const MatchDetails = lazy(() => import('./pages/MatchDetails/MatchDetails').then(m => ({ default: m.MatchDetails })));
const Sports = lazy(() => import('./pages/Sports/Sports').then(m => ({ default: m.Sports })));
const SportDetails = lazy(() => import('./pages/SportDetails/SportDetails').then(m => ({ default: m.SportDetails })));
const SportCategoryDetails = lazy(() => import('./pages/SportCategoryDetails/SportCategoryDetails').then(m => ({ default: m.SportCategoryDetails })));
const Fixtures = lazy(() => import('./pages/Fixtures/Fixtures').then(m => ({ default: m.Fixtures })));
const Results = lazy(() => import('./pages/Results/Results').then(m => ({ default: m.Results })));
const Brackets = lazy(() => import('./pages/Brackets/Brackets').then(m => ({ default: m.Brackets })));
const Players = lazy(() => import('./pages/Players/Players').then(m => ({ default: m.Players })));
const PlayerDetails = lazy(() => import('./pages/PlayerDetails/PlayerDetails').then(m => ({ default: m.PlayerDetails })));
const Clubs = lazy(() => import('./pages/Clubs/Clubs').then(m => ({ default: m.Clubs })));
const ClubDetails = lazy(() => import('./pages/ClubDetails/ClubDetails').then(m => ({ default: m.ClubDetails })));
const Standings = lazy(() => import('./pages/Standings/Standings').then(m => ({ default: m.Standings })));
const RuleBooks = lazy(() => import('./pages/RuleBooks/RuleBooks').then(m => ({ default: m.RuleBooks })));
const Gallery = lazy(() => import('./pages/Gallery/Gallery').then(m => ({ default: m.Gallery })));
const About = lazy(() => import('./pages/About/About').then(m => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact/Contact').then(m => ({ default: m.Contact })));
const DemoControl = lazy(() => import('./pages/DemoControl/DemoControl').then(m => ({ default: m.DemoControl })));
const OfficialsScoring = lazy(() => import('./pages/OfficialsScoring/OfficialsScoring').then(m => ({ default: m.OfficialsScoring })));
const OfficialsPortal = lazy(() => import('./pages/Officials/OfficialsPortal').then(m => ({ default: m.OfficialsPortal })));
const UmpireDashboard = lazy(() => import('./pages/Officials/UmpireDashboard').then(m => ({ default: m.UmpireDashboard })));
const UmpireMatchScoring = lazy(() => import('./pages/Officials/UmpireMatchScoring').then(m => ({ default: m.UmpireMatchScoring })));
const ChiefRefereeDashboard = lazy(() => import('./pages/Officials/ChiefRefereeDashboard').then(m => ({ default: m.ChiefRefereeDashboard })));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const NotFound = lazy(() => import('./pages/NotFound/NotFound').then(m => ({ default: m.NotFound })));

const PageLoader = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-4">
    <div className="relative flex items-center justify-center">
      <div className="w-12 h-12 rounded-full border-2 border-[#292929] border-t-[#FF0000] animate-spin" />
      <span className="absolute w-2 h-2 rounded-full bg-[#FF0000] animate-ping" />
    </div>
    <span className="text-xs uppercase font-bold tracking-widest text-[#A1A1AA]">
      Loading Championship Feed...
    </span>
  </div>
);

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isLanding = pathname === '/';
  const { status: connStatus } = useConnectionStatus();
  const liveStatus = useChampionshipStore((s) => s.liveStatus);
  const liveError = useChampionshipStore((s) => s.liveError);

  const liveModeActive = isLiveMode();
  const demoModeActive = isDemoMode();
  const liveConfigError = getLiveModeConfigError();

  const [currentOfficial, setCurrentOfficial] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    return AuthService.subscribeAuth((next) => setCurrentOfficial(next));
  }, []);

  const handleFirstLoginPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.trim().length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await AuthService.completeFirstLoginPasswordChange(newPassword);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwError(err?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  useEffect(() => {
    if (liveModeActive && !liveConfigError) {
      void AuthService.initLiveAuthSync();
      void SupabaseDataService.bootstrapLiveChampionship().catch(() => {
        // Explicit liveError state is set inside store; never silently fall back to Demo Mode
      });
    }
    const cleanup = RealtimeService.init();
    return cleanup;
  }, [liveModeActive, liveConfigError]);

  const effectiveLiveError = liveConfigError || (liveStatus === 'error' ? liveError : null);

  return (
    <div className="flex flex-col min-h-screen bg-[#080808] text-[#F5F5F5] selection:bg-[#FF0000] selection:text-white">
      {!isLanding && <AnnouncementBar />}
      <Navbar />
      {!isLanding && demoModeActive && (
        <div className="bg-[#1A0505] border-b border-[#FF0000]/40 text-[#F5F5F5] px-4 py-1.5 text-[11px] font-mono flex items-center justify-center gap-2 text-center">
          <span className="px-1.5 py-0.5 bg-[#FF0000] text-white font-black uppercase tracking-wider text-[10px]">
            DEMO DATA
          </span>
          <span className="text-[#E2E2E2]">
            DEMO PREVIEW MODE — Match scores, fixtures, participants &amp; brackets shown here are sample records prior to live Supabase connection.
          </span>
        </div>
      )}
      {!isLanding && (connStatus === 'offline' || connStatus === 'reconnecting' || connStatus === 'error') && (
        <div className="bg-amber-950/90 border-b border-amber-600/60 text-amber-200 px-4 py-2 text-xs font-mono flex items-center justify-center gap-2">
          {connStatus === 'reconnecting' ? (
            <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span>
            {connStatus === 'offline'
              ? 'Network offline — showing last confirmed tournament scores.'
              : connStatus === 'reconnecting'
              ? 'Reconnecting to live scoring stream & verifying latest scores...'
              : 'Live connection interrupted — verify Supabase Realtime & database connectivity.'}
          </span>
        </div>
      )}

      <main className="flex-1">
        {!isLanding && liveModeActive && effectiveLiveError ? (
          <div className="min-h-[65vh] flex items-center justify-center p-6">
            <div className="max-w-xl w-full bg-[#120909] border border-[#FF0000]/60 p-8 space-y-5">
              <div className="flex items-center gap-3 text-[#FF0000]">
                <AlertTriangle className="w-8 h-8 flex-shrink-0" />
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-widest">
                    LIVE SUPABASE MODE — NO SILENT DEMO FALLBACK
                  </div>
                  <h1 className="text-2xl font-condensed font-black uppercase text-white">
                    Live Database Connection Error
                  </h1>
                </div>
              </div>
              <div className="p-3.5 bg-[#080808] border border-[#292929] font-mono text-xs text-red-200 break-words">
                {effectiveLiveError}
              </div>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Application is configured for <strong>LIVE MODE</strong> (<code>VITE_APP_MODE=live</code>). Verify{' '}
                <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, database migrations{' '}
                (<code>001</code>–<code>008</code>), and <code>supabase/seed_catalog.sql</code>.
              </p>
              <button
                type="button"
                onClick={() => void SupabaseDataService.bootstrapLiveChampionship().catch(() => {})}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
              >
                <Database className="w-4 h-4" />
                <span>Retry PostgreSQL Connection</span>
              </button>
            </div>
          </div>
        ) : !isLanding && liveModeActive && (liveStatus === 'idle' || liveStatus === 'loading') ? (
          <PageLoader />
        ) : (
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/championship" element={<ChampionshipHub />} />
            <Route path="/home" element={<Home />} />
            <Route path="/live-scores" element={<LiveScores />} />
            <Route path="/matches/:matchId" element={<MatchDetails />} />
            <Route path="/sports" element={<Sports />} />
            <Route path="/sports/:sportId" element={<SportDetails />} />
            <Route path="/sports/:sportId/:categoryId" element={<SportCategoryDetails />} />
            <Route path="/fixtures" element={<Fixtures />} />
            <Route path="/results" element={<Results />} />
            <Route path="/brackets" element={<Brackets />} />
            <Route path="/players" element={<Players />} />
            <Route path="/players/:playerId" element={<PlayerDetails />} />
            <Route path="/clubs" element={<Clubs />} />
            <Route path="/clubs/:clubId" element={<ClubDetails />} />
            <Route path="/standings" element={<Standings />} />
            <Route path="/rule-books" element={<RuleBooks />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/demo-control" element={<DemoControl />} />
            <Route path="/officials" element={<OfficialsPortal />} />
            <Route path="/officials/dashboard" element={<UmpireDashboard />} />
            <Route path="/officials/matches/:matchId" element={<UmpireMatchScoring />} />
            <Route path="/chief-referee" element={<ChiefRefereeDashboard />} />
            <Route path="/officials/scoring" element={<OfficialsScoring />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        )}
      </main>

      {!isLanding && <Footer />}

      {currentOfficial?.mustChangePassword && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F0F0F] border border-[#FF0000]/70 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#FF0000]">
              <KeyRound className="w-6 h-6" />
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest">
                  FIRST LOGIN SECURITY REQUIREMENT
                </div>
                <h2 className="text-xl font-condensed font-black uppercase text-white">
                  Set Your Personal Password
                </h2>
              </div>
            </div>
            <p className="text-xs text-zinc-300">
              Signed in as <strong>{currentOfficial.email}</strong> with a temporary password. Choose a new password (min 8 characters) to continue.
            </p>
            {pwError && (
              <div className="p-2.5 bg-red-950/60 border border-red-700 text-red-200 text-xs">
                {pwError}
              </div>
            )}
            <form onSubmit={handleFirstLoginPasswordUpdate} className="space-y-3">
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
              />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white focus:border-[#FF0000] outline-none"
              />
              <div className="flex justify-between items-center pt-1">
                <button
                  type="button"
                  onClick={() => void AuthService.logout()}
                  className="text-xs uppercase font-bold text-zinc-400 hover:text-white"
                >
                  Sign Out
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-5 py-2 bg-[#FF0000] hover:bg-red-700 disabled:bg-zinc-800 text-white text-xs font-black uppercase tracking-wider"
                >
                  {pwSaving ? 'Updating...' : 'Save Password & Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ErrorBoundary>
        <AppShell />
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
