import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { WifiOff, RefreshCw } from 'lucide-react';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ScrollToTop } from './components/common/ScrollToTop';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { RealtimeService } from './services/realtime.service';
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

  useEffect(() => {
    const cleanup = RealtimeService.init();
    return cleanup;
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-[#080808] text-[#F5F5F5] selection:bg-[#FF0000] selection:text-white">
      {!isLanding && <AnnouncementBar />}
      {!isLanding && <Navbar />}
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
              : 'Live connection interrupted — displaying last confirmed match data.'}
          </span>
        </div>
      )}

      <main className="flex-1">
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
            <Route path="/officials/scoring" element={<OfficialsScoring />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!isLanding && <Footer />}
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
