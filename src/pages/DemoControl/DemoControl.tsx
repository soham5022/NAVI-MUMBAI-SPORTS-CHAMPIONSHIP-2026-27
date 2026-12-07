// ============================================================================
// SPORTXTREME EVENTS — Phase 2 DEMO MODE Scoring & Knockout Controller (/demo-control)
// Supports Sport -> Category -> Match selection, Configurable Demo Rules,
// Point-by-Point Scoring, Undo, Score/Result Correction with Downstream Admin
// Guard, Walkovers, Tie-Breaks, Bracket Generation & Local Cross-Tab Sync
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isDemoToolsAllowed } from '../../config/app-mode';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { getCategoryRoster } from '../../data/brackets';
import { DrawMode, generateKnockoutBracket } from '../../features/knockout/knockout-engine';
import { KnockoutBracketViewer } from '../../features/knockout/components/KnockoutBracketViewer';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { UniversalScoreboard } from '../../features/scoring/components/scoreboard/UniversalScoreboard';
import { ScoringControls } from '../../features/scoring/components/controls/ScoringControls';
import { ScoreTimeline, PublicTimelineItem } from '../../features/scoring/components/timeline/ScoreTimeline';
import {
  Sliders,
  CheckCircle2,
  RotateCcw,
  PlusCircle,
  ExternalLink,
  AlertTriangle,
  Shuffle,
  ShieldAlert,
  Settings2,
  GitBranch,
  UserX,
  Trophy,
} from 'lucide-react';

export const DemoControl: React.FC = () => {
  if (!isDemoToolsAllowed()) {
    return (
      <div className="min-h-[75vh] bg-[#080808] text-[#F5F5F5] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#0F0F0F] border border-[#FF0000]/50 p-8 space-y-4">
          <div className="flex items-center gap-3 text-[#FF0000]">
            <ShieldAlert className="w-8 h-8 flex-shrink-0" />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest">
                RESTRICTED INTERNAL DEVELOPMENT ROUTE
              </div>
              <h1 className="text-2xl font-condensed font-black uppercase text-white">
                Demo Controller Not Publicly Accessible
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#A1A1AA]">
            Simulated score mutation controls are restricted to local development and isolated test runs. Spectators can follow published scores on the Live Scores hub, and authorized officials must sign in via Supabase Authentication.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/live-scores"
              className="px-5 py-2.5 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
            >
              View Live Scores
            </Link>
            <Link
              to="/officials"
              className="px-5 py-2.5 bg-[#1B1B1B] border border-[#333333] text-white text-xs font-bold uppercase tracking-wider"
            >
              Officials Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <DemoControlWorkspace />;
};

const DemoControlWorkspace: React.FC = () => {
  const {
    matches,
    brackets,
    getCategoryRuleConfig,
    updateCategoryRuleConfig,
    generateCategoryBracket,
    updateScore,
    completeMatch,
    recordDrawAwaitingTieBreak,
    awardWalkoverOrWithdrawal,
    resolveKnockoutTieBreak,
    correctMatchResult,
    confirmPerformanceQualification,
    undoScoreUpdate,
    updateMatchStatus,
    resetAllData,
    createSimultaneousLiveMatch,
  } = useChampionshipStore();

  const [selectedSportId, setSelectedSportId] = useState<string>(DEMO_SPORTS[0]?.id || 'badminton');

  const categoriesForSport = useMemo(
    () => DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === selectedSportId),
    [selectedSportId]
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    DEMO_SPORTS[0]?.eventCategoryIds[0] || 'cat-badm-01'
  );

  const activeCategory =
    categoriesForSport.find((c) => c.id === selectedCategoryId) || categoriesForSport[0];

  const categoryMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.sportId === selectedSportId && m.categoryId === activeCategory?.id && m.status !== 'bye'
      ),
    [matches, selectedSportId, activeCategory]
  );

  const [selectedMatchId, setSelectedMatchId] = useState<string>('mat-bdm-101');

  const selectedMatch =
    categoryMatches.find((m) => m.id === selectedMatchId) || categoryMatches[0] || null;

  const activeSport = DEMO_SPORTS.find((s) => s.id === selectedSportId) || DEMO_SPORTS[0];
  const ruleConfig = activeCategory
    ? getCategoryRuleConfig(selectedSportId, activeCategory.id)
    : getCategoryRuleConfig(selectedSportId, 'default');

  const [notification, setNotification] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);
  const [drawSize, setDrawSize] = useState<number>(8);
  const [drawMode, setDrawMode] = useState<DrawMode>('seeded');

  // Correction & Downstream Review State
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [corrWinnerId, setCorrWinnerId] = useState<string>('');
  const [corrSummary, setCorrSummary] = useState('');
  const [corrReason, setCorrReason] = useState('');
  const [pendingAdminReview, setPendingAdminReview] = useState<{
    matchId: string;
    newWinnerId: string;
    newSummary: string;
    reason: string;
    affectedIds: string[];
    message: string;
  } | null>(null);

  // Manual Complete Winner Modal State
  const [completeModalOpen, setCompleteModalOpen] = useState(false);

  // New Simultaneous Match Modal State
  const [showSimModal, setShowSimModal] = useState(false);
  const [newP1Name, setNewP1Name] = useState('Vikram Malhotra');
  const [newP1Club, setNewP1Club] = useState('asa');
  const [newP2Name, setNewP2Name] = useState('Sameer Deshmukh');
  const [newP2Club, setNewP2Club] = useState('nmsa');
  const [newVenueId, setNewVenueId] = useState('venue-asa-airoli');

  const toast = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setNotification({ text, tone });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSelectSport = (sportId: string) => {
    setSelectedSportId(sportId);
    const cats = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sportId);
    const nextCatId = cats[0]?.id || '';
    setSelectedCategoryId(nextCatId);
    const firstMatch = matches.find((m) => m.sportId === sportId && m.categoryId === nextCatId && m.status !== 'bye');
    if (firstMatch) setSelectedMatchId(firstMatch.id);
    setPendingAdminReview(null);
  };

  const handleSelectCategory = (catId: string) => {
    setSelectedCategoryId(catId);
    const firstMatch = matches.find((m) => m.sportId === selectedSportId && m.categoryId === catId && m.status !== 'bye');
    if (firstMatch) setSelectedMatchId(firstMatch.id);
    setPendingAdminReview(null);
  };

  const handleAction = (actionType: string, participantId?: string, payload?: any) => {
    if (!selectedMatch) return;
    const baseState =
      selectedMatch.scoreState && typeof selectedMatch.scoreState.version === 'number'
        ? selectedMatch.scoreState
        : ScoringEngine.getInitialState(selectedMatch.sportId, {
            ...ruleConfig,
            p1Id: selectedMatch.participant1.id,
            p2Id: selectedMatch.participant2.id,
            whiteParticipantId: selectedMatch.participant1.id,
            blackParticipantId: selectedMatch.participant2.id,
            sportVariant: selectedMatch.sportId,
            format: ruleConfig.pickleballFormat,
          });

    const { nextState, validation } = ScoringEngine.processAction(
      selectedMatch.sportId,
      baseState,
      { type: actionType, participantId, payload, actorId: 'DEMO Controller' },
      ruleConfig as unknown as Record<string, unknown>
    );

    if (!validation.isValid) {
      toast(validation.errorMessage || 'Action rejected by scoring rules', 'warn');
      return;
    }

    updateScore(
      selectedMatch.id,
      nextState,
      nextState.lastActionSummary || 'DEMO Score Updated',
      'DEMO Scoring Controller'
    );

    if (nextState.isComplete && nextState.winnerParticipantId) {
      completeMatch(
        selectedMatch.id,
        nextState.winnerParticipantId,
        nextState.lastActionSummary || 'Match Completed',
        (nextState.resultStatus as any) || 'normal'
      );
      toast('Match completed and winner advanced in knockout bracket!');
    } else if (nextState.isComplete && nextState.resultStatus === 'draw' && !nextState.winnerParticipantId) {
      recordDrawAwaitingTieBreak(
        selectedMatch.id,
        nextState.lastActionSummary || 'Draw recorded — Organizer Tie-Break Required'
      );
      toast('Knockout match drawn — Organizer tie-break selection required before advancing!', 'warn');
    } else {
      toast(nextState.lastActionSummary || 'Score updated');
    }
  };

  const handleGenerateDraw = () => {
    if (!activeCategory) return;
    const brk = generateCategoryBracket({
      sportId: selectedSportId,
      categoryId: activeCategory.id,
      participantCount: drawSize,
      drawMode,
    });
    const firstPlayable = brk.rounds[0]?.nodes.find((n) => n.status === 'scheduled' && n.matchId) ||
      brk.rounds[1]?.nodes.find((n) => n.matchId);
    if (firstPlayable?.matchId) setSelectedMatchId(firstPlayable.matchId);
    toast(
      `Generated ${brk.bracketSize}-slot ${drawMode} bracket (${brk.participantCount} entrants, ${brk.byeCount} BYE(s)) for ${activeCategory.name}`
    );
  };

  const handleOpenCorrection = () => {
    if (!selectedMatch) return;
    setCorrWinnerId(selectedMatch.winnerId || selectedMatch.participant1.id);
    setCorrSummary(selectedMatch.score?.summaryText || 'Official Score Correction');
    setCorrReason('');
    setCorrectionOpen(true);
  };

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch) return;
    if (corrReason.trim().length < 5) {
      toast('Correction reason must be at least 5 characters.', 'warn');
      return;
    }
    const outcome = correctMatchResult({
      matchId: selectedMatch.id,
      newWinnerId: corrWinnerId,
      newSummary: corrSummary.trim() || 'Corrected by DEMO Admin',
      reason: corrReason.trim(),
      adminApproved: false,
    });

    setCorrectionOpen(false);
    if (outcome.requiresAdminReview) {
      setPendingAdminReview({
        matchId: selectedMatch.id,
        newWinnerId: corrWinnerId,
        newSummary: corrSummary.trim() || 'Corrected by DEMO Admin',
        reason: corrReason.trim(),
        affectedIds: outcome.affectedMatchIds,
        message: outcome.message,
      });
      toast(outcome.message, 'warn');
    } else {
      toast(outcome.message);
    }
  };

  const handleApproveDownstreamReset = () => {
    if (!pendingAdminReview) return;
    const outcome = correctMatchResult({
      matchId: pendingAdminReview.matchId,
      newWinnerId: pendingAdminReview.newWinnerId,
      newSummary: pendingAdminReview.newSummary,
      reason: pendingAdminReview.reason,
      adminApproved: true,
    });
    setPendingAdminReview(null);
    toast(outcome.message);
  };

  const handleCreateSim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCategory) return;
    const newId = createSimultaneousLiveMatch({
      sportId: selectedSportId,
      categoryId: activeCategory.id,
      p1Name: newP1Name,
      p1ClubId: newP1Club,
      p2Name: newP2Name,
      p2ClubId: newP2Club,
      venueId: newVenueId,
    });
    setSelectedMatchId(newId);
    setShowSimModal(false);
    toast('New DEMO match initialized and set to LIVE!');
  };

  const activeBracket = useMemo(() => {
    if (!activeCategory) return null;
    if (brackets[activeCategory.id]) return brackets[activeCategory.id];
    const roster = getCategoryRoster(selectedSportId, activeCategory.id, 8);
    return generateKnockoutBracket({
      sportId: selectedSportId,
      categoryId: activeCategory.id,
      sportCode: activeSport.code,
      participants: roster,
      drawMode: 'seeded',
      isDemo: true,
    });
  }, [brackets, selectedSportId, activeSport.code, activeCategory]);

  const timelineItems: PublicTimelineItem[] = (selectedMatch?.scoreHistory || []).map((h, i) => ({
    id: h.id || `hist-${i}`,
    timestamp: h.timestamp,
    eventType: h.description.includes('Reverted')
      ? 'score_undo'
      : h.description.includes('Correction')
      ? 'score_corrected'
      : 'point_scored',
    description: h.description,
    isUndo: h.description.includes('Reverted'),
  }));

  const getClubName = (clubId: string) =>
    DEMO_CLUBS.find((c) => c.id === clubId)?.name || clubId;

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] py-8 px-4 sm:px-6 lg:px-8 xl:px-10">
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-5 py-3 shadow-2xl text-xs font-mono font-bold border ${
            notification.tone === 'warn'
              ? 'bg-amber-950 border-amber-500 text-amber-200'
              : 'bg-[#FF0000] border-white/20 text-white'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{notification.text}</span>
        </div>
      )}

      <div className="max-w-[1800px] mx-auto space-y-6">
        {/* Top DEMO MODE Banner */}
        <div className="bg-[#0D0D0D] border border-[#292929] border-l-4 border-l-[#FF0000] p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-2.5 py-1 bg-[#FF0000] text-white text-[11px] font-mono font-black uppercase tracking-widest">
                  DEMO MODE
                </span>
                <span className="text-xs font-mono uppercase tracking-widest text-[#E2E2E2]">
                  LOCAL STORAGE &amp; CROSS-TAB SYNC ONLY (NOT PRODUCTION AUTH OR INTERNET REALTIME)
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-condensed font-black uppercase tracking-tight text-white">
                Prototype Scoring &amp; Knockout Bracket Controller
              </h1>
              <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-3xl">
                Select a Sport → Event Category → Match to start, score, undo, correct scores, trigger walkovers/tie-breaks, and watch winners automatically advance through knockout rounds across open browser tabs. Managed by <strong className="text-white">SPORTXTREME EVENTS</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => window.open('/brackets', '_blank')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-white"
              >
                <GitBranch className="w-3.5 h-3.5 text-[#FF0000]" />
                <span>Open Brackets Tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => window.open('/live-scores', '_blank')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF0000] hover:bg-[#DC0000] text-white text-xs font-condensed font-black uppercase tracking-wider"
              >
                <span>Open Live Scoreboard Tab</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  toast('All DEMO MODE matches & brackets reset to seeded state');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#141414] hover:bg-[#222] border border-[#292929] text-xs font-mono text-[#A1A1AA] hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo</span>
              </button>
            </div>
          </div>
        </div>

        {/* Admin Downstream Correction Review Warning Banner */}
        {pendingAdminReview && (
          <div className="p-5 bg-red-950/30 border border-[#FF0000] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-[#FF0000] flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold uppercase text-[#FF0000]">
                  ADMIN-APPROVED RECALCULATION REQUIRED
                </div>
                <p className="text-sm text-white">{pendingAdminReview.message}</p>
                <p className="text-xs text-[#A1A1AA]">
                  Affected downstream bracket node(s): {pendingAdminReview.affectedIds.join(', ')}. Approving will swap the winner and safely reset affected downstream matches for re-scoring.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setPendingAdminReview(null)}
                className="px-3.5 py-2 bg-[#171717] border border-[#292929] text-xs text-[#A1A1AA]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApproveDownstreamReset}
                className="px-4 py-2 bg-[#FF0000] text-white text-xs font-bold uppercase"
              >
                Admin Approve &amp; Recalculate Bracket
              </button>
            </div>
          </div>
        )}

        {/* Step 1 -> 2 -> 3 Selection & Bracket Generator Bar */}
        <div className="bg-[#121212] border border-[#292929] p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1: Sport */}
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#FF0000] font-bold">
                1. Select Sport ({DEMO_SPORTS.length})
              </span>
              <select
                value={selectedSportId}
                onChange={(e) => handleSelectSport(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#080808] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000]"
              >
                {DEMO_SPORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.eventCategoryIds.length} Categories)
                  </option>
                ))}
              </select>
            </label>

            {/* Step 2: Category */}
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#FF0000] font-bold">
                2. Select Event Category ({categoriesForSport.length})
              </span>
              <select
                value={activeCategory?.id || ''}
                onChange={(e) => handleSelectCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#080808] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000]"
              >
                {categoriesForSport.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.gender} • {cat.ageGroup})
                  </option>
                ))}
              </select>
            </label>

            {/* Step 3: Match within selected Category */}
            <label className="space-y-1.5 block">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#FF0000] font-bold">
                3. Select Match ({categoryMatches.length} in Category)
              </span>
              <select
                value={selectedMatch?.id || ''}
                onChange={(e) => setSelectedMatchId(e.target.value)}
                disabled={categoryMatches.length === 0}
                className="w-full px-3.5 py-2.5 bg-[#080808] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#FF0000] disabled:opacity-50"
              >
                {categoryMatches.length === 0 ? (
                  <option value="">No active fixtures yet — Generate Draw below</option>
                ) : (
                  categoryMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.status.toUpperCase()}] {m.matchNumber} ({m.round}) — {m.participant1.shortName} vs {m.participant2.shortName}
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          {/* Generate Category Bracket OR Create Simultaneous Match */}
          <div className="pt-4 border-t border-[#222] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[#A1A1AA] uppercase mr-1">Category Knockout Draw:</span>
              <select
                value={drawSize}
                onChange={(e) => setDrawSize(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-[#080808] border border-[#292929] text-white"
              >
                <option value={4}>4 Entrants (SF → Final)</option>
                <option value={5}>5 Entrants (3 BYEs)</option>
                <option value={6}>6 Entrants (2 BYEs)</option>
                <option value={8}>8 Entrants (QF → Final)</option>
                <option value={12}>12 Entrants (R16 w/ 4 BYEs)</option>
                <option value={16}>16 Entrants (R16 → Final)</option>
              </select>
              <select
                value={drawMode}
                onChange={(e) => setDrawMode(e.target.value as DrawMode)}
                className="px-2.5 py-1.5 bg-[#080808] border border-[#292929] text-white"
              >
                <option value="seeded">Seeded Draw</option>
                <option value="random">Random Draw</option>
                <option value="manual">Manual Slot Order</option>
              </select>
              <button
                type="button"
                onClick={handleGenerateDraw}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#171717] hover:bg-[#FF0000] border border-[#FF0000]/60 text-white font-condensed font-bold uppercase tracking-wider transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Generate / Reset Category Draw</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSimModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-xs font-condensed font-bold uppercase tracking-wider text-white"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#FF0000]" />
              <span>Add Quick Live Fixture</span>
            </button>
          </div>
        </div>

        {/* Configurable Category Rule Strip (Section 6: Official rules pending — DEMO CONFIG) */}
        {activeCategory && (
          <div className="bg-[#101010] border border-[#292929] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                <Settings2 className="w-4 h-4 text-[#FF0000]" />
                <span>{ruleConfig.configLabel} (Configurable Demo Rules)</span>
              </div>
              <span className="text-[11px] text-[#A1A1AA]">{ruleConfig.notes}</span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              {typeof ruleConfig.targetPoints === 'number' && (
                <label className="text-[#A1A1AA] flex items-center gap-1.5">
                  <span>Target Points:</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={ruleConfig.targetPoints}
                    onChange={(e) =>
                      updateCategoryRuleConfig(selectedSportId, activeCategory.id, {
                        targetPoints: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                  />
                </label>
              )}

              {typeof ruleConfig.bestOfSets === 'number' && (
                <label className="text-[#A1A1AA] flex items-center gap-1.5">
                  <span>Best Of Sets:</span>
                  <select
                    value={ruleConfig.bestOfSets}
                    onChange={(e) =>
                      updateCategoryRuleConfig(selectedSportId, activeCategory.id, {
                        bestOfSets: Number(e.target.value),
                      })
                    }
                    className="px-2 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                  >
                    <option value={1}>Best of 1</option>
                    <option value={3}>Best of 3</option>
                    <option value={5}>Best of 5</option>
                  </select>
                </label>
              )}

              {typeof ruleConfig.winByTwo === 'boolean' && (
                <label className="text-[#A1A1AA] flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ruleConfig.winByTwo}
                    onChange={(e) =>
                      updateCategoryRuleConfig(selectedSportId, activeCategory.id, {
                        winByTwo: e.target.checked,
                      })
                    }
                  />
                  <span>Win by 2 Margin</span>
                </label>
              )}

              {typeof ruleConfig.maxOvers === 'number' && (
                <label className="text-[#A1A1AA] flex items-center gap-1.5">
                  <span>Max Overs:</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={ruleConfig.maxOvers}
                    onChange={(e) =>
                      updateCategoryRuleConfig(selectedSportId, activeCategory.id, {
                        maxOvers: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                  />
                </label>
              )}

              {typeof ruleConfig.halfDurationMinutes === 'number' && (
                <label className="text-[#A1A1AA] flex items-center gap-1.5">
                  <span>Half Duration (min):</span>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={ruleConfig.halfDurationMinutes}
                    onChange={(e) =>
                      updateCategoryRuleConfig(selectedSportId, activeCategory.id, {
                        halfDurationMinutes: Math.max(5, Number(e.target.value)),
                      })
                    }
                    className="w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {/* Active Match Scoring Cockpit */}
        {selectedMatch ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* Match Identity Header */}
              <div className="p-5 bg-[#121212] border border-[#292929] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#A1A1AA]">
                    <span className="px-2 py-0.5 bg-[#FF0000] text-white font-bold">
                      {selectedMatch.matchNumber}
                    </span>
                    <span className="text-white font-semibold">{activeSport.name}</span>
                    <span>•</span>
                    <span>{activeCategory?.name}</span>
                    <span>•</span>
                    <span className="text-[#E2E2E2]">{selectedMatch.round}</span>
                  </div>
                  <h2 className="text-xl font-condensed font-black uppercase text-white mt-2">
                    {selectedMatch.participant1.name}{' '}
                    <span className="text-xs font-sans font-normal text-[#A1A1AA]">
                      ({getClubName(selectedMatch.participant1.clubId)})
                    </span>{' '}
                    <span className="text-[#FF0000] mx-1">VS</span>{' '}
                    {selectedMatch.participant2.name}{' '}
                    <span className="text-xs font-sans font-normal text-[#A1A1AA]">
                      ({getClubName(selectedMatch.participant2.clubId)})
                    </span>
                  </h2>
                </div>

                <Link
                  to={`/matches/${selectedMatch.id}`}
                  className="text-xs font-condensed font-bold uppercase tracking-wider text-[#FF0000] hover:underline inline-flex items-center gap-1"
                >
                  <span>Open Public Match Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Authoritative Universal Scoreboard */}
              <UniversalScoreboard
                sportId={selectedMatch.sportId}
                scoringType={activeSport.scoringType}
                scoreState={selectedMatch.scoreState}
                p1Name={selectedMatch.participant1.name}
                p2Name={selectedMatch.participant2.name}
                eventName={activeCategory?.name}
                compact={false}
              />

              {/* Sport-Specific Scoring Controls */}
              <ScoringControls
                sportId={selectedMatch.sportId}
                scoringType={activeSport.scoringType}
                matchStatus={selectedMatch.status}
                scoreState={selectedMatch.scoreState}
                p1Name={selectedMatch.participant1.name}
                p2Name={selectedMatch.participant2.name}
                p1Id={selectedMatch.participant1.id}
                p2Id={selectedMatch.participant2.id}
                onAction={handleAction}
                onUndo={() => {
                  undoScoreUpdate(selectedMatch.id);
                  toast('Last score update undone');
                }}
                onOpenCorrectionModal={handleOpenCorrection}
                onOpenCompleteModal={() => setCompleteModalOpen(true)}
                onStartMatch={() => {
                  updateMatchStatus(selectedMatch.id, 'live');
                  toast('Match set to LIVE');
                }}
                onPauseMatch={() => {
                  updateMatchStatus(selectedMatch.id, 'paused');
                  toast('Match paused');
                }}
                onResumeMatch={() => {
                  updateMatchStatus(selectedMatch.id, 'live');
                  toast('Match resumed LIVE');
                }}
                onResolveTieBreak={(winnerId, method) => {
                  resolveKnockoutTieBreak(selectedMatch.id, winnerId, method);
                  toast(`Organizer-approved tie-break resolved via ${method} — Winner advanced!`);
                }}
                onConfirmQualification={(topN) => {
                  confirmPerformanceQualification(selectedMatch.id, topN);
                  toast(`Qualification rules confirmed: Top ${topN} advance!`);
                }}
              />

              {/* Walkover / Withdrawal Quick Award Strip */}
              <div className="p-4 bg-[#121212] border border-[#292929] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono text-[#A1A1AA]">
                  <UserX className="w-4 h-4 text-amber-400" />
                  <span>Walkover / Withdrawal Progression:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      awardWalkoverOrWithdrawal(selectedMatch.id, selectedMatch.participant1.id, 'walkover', 'Opponent did not report');
                      toast(`${selectedMatch.participant1.name} advanced via Walkover!`);
                    }}
                    className="px-3 py-1.5 bg-[#171717] hover:bg-amber-950/50 border border-[#292929] text-xs text-amber-300"
                  >
                    Walkover → {selectedMatch.participant1.shortName}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      awardWalkoverOrWithdrawal(selectedMatch.id, selectedMatch.participant2.id, 'walkover', 'Opponent did not report');
                      toast(`${selectedMatch.participant2.name} advanced via Walkover!`);
                    }}
                    className="px-3 py-1.5 bg-[#171717] hover:bg-amber-950/50 border border-[#292929] text-xs text-amber-300"
                  >
                    Walkover → {selectedMatch.participant2.shortName}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      awardWalkoverOrWithdrawal(selectedMatch.id, selectedMatch.participant1.id, 'withdrawal', 'Opponent withdrew');
                      toast(`${selectedMatch.participant1.name} advanced (Opponent Withdrawal)!`);
                    }}
                    className="px-3 py-1.5 bg-[#171717] hover:bg-amber-950/50 border border-[#292929] text-xs text-[#E2E2E2]"
                  >
                    Withdrawal → {selectedMatch.participant1.shortName}
                  </button>
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Timeline & Audit Feed */}
            <div className="lg:col-span-4 space-y-4">
              <ScoreTimeline items={timelineItems} />
            </div>
          </div>
        ) : (
          <div className="p-8 bg-[#121212] border border-[#292929] text-center space-y-3">
            <Trophy className="w-10 h-10 text-[#FF0000] mx-auto" />
            <h3 className="text-lg font-condensed font-black uppercase text-white">
              No Scheduled Matches In {activeCategory?.name} Yet
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Click &ldquo;Generate / Reset Category Draw&rdquo; above to create isolated knockout ties and score them live.
            </p>
          </div>
        )}

        {/* Live Category Knockout Bracket Progression Viewer */}
        {activeBracket && selectedSportId !== 'swimming' && selectedSportId !== 'crossfit' && (
          <div className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] pb-3">
              <h3 className="text-xl font-condensed font-black uppercase text-white flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-[#FF0000]" />
                <span>Live Knockout Progression — {activeCategory?.name}</span>
              </h3>
              <span className="text-xs font-mono text-[#A1A1AA]">
                Click any match card in the tree below to load it into the scorer above
              </span>
            </div>
            <KnockoutBracketViewer
              bracket={activeBracket}
              selectedMatchId={selectedMatch?.id}
              onSelectMatchId={(mId) => {
                setSelectedMatchId(mId);
                window.scrollTo({ top: 180, behavior: 'smooth' });
              }}
            />
          </div>
        )}
      </div>

      {/* Score / Result Correction Modal */}
      {correctionOpen && selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitCorrection}
            className="w-full max-w-md bg-[#121212] border border-[#292929] p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-amber-400 border-b border-[#292929] pb-3">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-bold text-white text-base">Correct Score / Result (DEMO)</h3>
            </div>
            <label className="space-y-1 block text-xs">
              <span className="text-[#A1A1AA] uppercase font-mono">Confirmed Winner</span>
              <select
                value={corrWinnerId}
                onChange={(e) => setCorrWinnerId(e.target.value)}
                className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-white"
              >
                <option value={selectedMatch.participant1.id}>{selectedMatch.participant1.name}</option>
                <option value={selectedMatch.participant2.id}>{selectedMatch.participant2.name}</option>
              </select>
            </label>
            <label className="space-y-1 block text-xs">
              <span className="text-[#A1A1AA] uppercase font-mono">Corrected Final Score Summary</span>
              <input
                type="text"
                value={corrSummary}
                onChange={(e) => setCorrSummary(e.target.value)}
                className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-white"
              />
            </label>
            <label className="space-y-1 block text-xs">
              <span className="text-[#A1A1AA] uppercase font-mono">Audit Reason (min 5 chars) *</span>
              <input
                type="text"
                required
                value={corrReason}
                onChange={(e) => setCorrReason(e.target.value)}
                placeholder="e.g. Chief referee overruled line point"
                className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-white"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectionOpen(false)}
                className="px-4 py-2 bg-[#1C1C1C] text-[#A1A1AA] text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-amber-500 text-black font-bold text-xs uppercase">
                Apply Correction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Complete Match Modal */}
      {completeModalOpen && selectedMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#121212] border border-[#292929] p-6 space-y-4">
            <h3 className="text-base font-bold text-white border-b border-[#292929] pb-2">
              Complete Match &amp; Advance Winner
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Select the confirmed match winner for <strong className="text-white">{selectedMatch.matchNumber}</strong> to save final results and progress them to the next knockout round.
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const formatted = selectedMatch.scoreState
                    ? ScoringEngine.formatScore(selectedMatch.sportId, selectedMatch.scoreState)
                    : selectedMatch.score?.summaryText || 'Official Victory';
                  completeMatch(
                    selectedMatch.id,
                    selectedMatch.participant1.id,
                    `${selectedMatch.participant1.name} won (${formatted})`,
                    'normal'
                  );
                  setCompleteModalOpen(false);
                  toast(`${selectedMatch.participant1.name} completed & advanced!`);
                }}
                className="w-full py-2.5 bg-[#171717] hover:bg-[#22C55E]/20 border border-[#22C55E]/50 text-white text-xs font-bold uppercase"
              >
                Crown Winner: {selectedMatch.participant1.name}
              </button>
              <button
                type="button"
                onClick={() => {
                  const formatted = selectedMatch.scoreState
                    ? ScoringEngine.formatScore(selectedMatch.sportId, selectedMatch.scoreState)
                    : selectedMatch.score?.summaryText || 'Official Victory';
                  completeMatch(
                    selectedMatch.id,
                    selectedMatch.participant2.id,
                    `${selectedMatch.participant2.name} won (${formatted})`,
                    'normal'
                  );
                  setCompleteModalOpen(false);
                  toast(`${selectedMatch.participant2.name} completed & advanced!`);
                }}
                className="w-full py-2.5 bg-[#171717] hover:bg-[#22C55E]/20 border border-[#22C55E]/50 text-white text-xs font-bold uppercase"
              >
                Crown Winner: {selectedMatch.participant2.name}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCompleteModalOpen(false)}
              className="w-full py-2 text-xs text-[#71717A] hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Simultaneous Fixture Modal */}
      {showSimModal && activeCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <form onSubmit={handleCreateSim} className="w-full max-w-md bg-[#121212] border border-[#292929] p-6 space-y-4">
            <h3 className="text-base font-bold text-white border-b border-[#292929] pb-2">
              Create Live Fixture in {activeCategory.name}
            </h3>
            <input
              type="text"
              required
              value={newP1Name}
              onChange={(e) => setNewP1Name(e.target.value)}
              placeholder="Participant 1 Name"
              className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white"
            />
            <select
              value={newP1Club}
              onChange={(e) => setNewP1Club(e.target.value)}
              className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white"
            >
              {DEMO_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newP2Name}
              onChange={(e) => setNewP2Name(e.target.value)}
              placeholder="Participant 2 Name"
              className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white"
            />
            <select
              value={newP2Club}
              onChange={(e) => setNewP2Club(e.target.value)}
              className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white"
            >
              {DEMO_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={newVenueId}
              onChange={(e) => setNewVenueId(e.target.value)}
              className="w-full px-3 py-2 bg-[#080808] border border-[#292929] text-sm text-white"
            >
              {DEMO_VENUES.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSimModal(false)}
                className="px-4 py-2 bg-[#1C1C1C] text-xs text-[#A1A1AA]"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#FF0000] text-white text-xs font-bold uppercase">
                Start Live Fixture
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
