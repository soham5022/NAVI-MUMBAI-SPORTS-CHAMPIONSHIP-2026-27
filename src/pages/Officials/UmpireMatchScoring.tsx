// ============================================================================
// SPORTXTREME EVENTS — Mobile-First Pitch-Side Scoring Screen
// Route: /officials/matches/:matchId (Strict Sport + Match Auth + Final Lock)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldAlert,
  Lock,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Award,
} from 'lucide-react';
import { AuthService, OfficialUser, isChampionshipAdmin } from '../../services/auth.service';
import { isLiveMode } from '../../config/app-mode';
import { ScoringService } from '../../services/scoring.service';
import { formatChampionshipDateTime } from '../../utils/championshipDateTime';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { useConnectionStatus } from '../../hooks/useConnectionStatus';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { UniversalScoreboard } from '../../features/scoring/components/scoreboard/UniversalScoreboard';
import { ScoringControls } from '../../features/scoring/components/controls/ScoringControls';
import { ScoreTimeline, PublicTimelineItem } from '../../features/scoring/components/timeline/ScoreTimeline';
import { ScoreCorrectionModal } from '../../features/scoring/components/controls/ScoreCorrectionModal';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_CLUBS } from '../../data/clubs';
import { DEMO_VENUES } from '../../data/venues';
import { MatchResultType } from '../../types';

interface UmpireMatchScoringProps {
  explicitMatchId?: string;
}

export const UmpireMatchScoring: React.FC<UmpireMatchScoringProps> = ({ explicitMatchId }) => {
  const params = useParams<{ matchId: string }>();
  const targetMatchId = explicitMatchId || params.matchId || '';

  const [official, setOfficial] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const { status: connStatus, mode } = useConnectionStatus();
  const activeMatch = useChampionshipStore((state) =>
    state.matches.find((m) => m.id === targetMatchId)
  );
  const directoryOfficials = useChampionshipStore((state) => state.officials);

  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>('');
  const [selectedResultType, setSelectedResultType] = useState<MatchResultType>('normal');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsub = AuthService.subscribeAuth((next) => setOfficial(next));
    if (isLiveMode()) {
      void AuthService.refreshLiveOfficialProfile();
    }
    return unsub;
  }, []);

  const effectiveOfficial =
    official && directoryOfficials.length > 0
      ? directoryOfficials.find((o) => o.id === official.id) || official
      : official;

  if (!effectiveOfficial) {
    return <Navigate to="/officials" replace />;
  }

  if (!activeMatch) {
    return (
      <div className="min-h-[75vh] bg-[#080808] text-[#F5F5F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#0F0F0F] border border-[#292929] p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="text-2xl font-condensed font-black uppercase text-white">Match Not Found</h1>
          <p className="text-xs text-[#A1A1AA]">
            Match ID <span className="font-mono text-white">{targetMatchId}</span> could not be located in current tournament records.
          </p>
          <Link
            to="/officials/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF0000] text-white text-xs font-black uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Assigned Matches
          </Link>
        </div>
      </div>
    );
  }

  const isAuthorized = AuthService.isAuthorizedForMatch(effectiveOfficial, activeMatch);

  if (!isAuthorized) {
    return (
      <div className="min-h-[75vh] bg-[#080808] text-[#F5F5F5] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#0F0F0F] border border-[#FF0000]/50 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3 text-[#FF0000]">
            <ShieldAlert className="w-8 h-8 flex-shrink-0" />
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest">RBAC GUARD BLOCKED</div>
              <h1 className="text-2xl font-condensed font-black uppercase text-white">
                Not Authorized For This Match
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#A1A1AA]">
            Account <strong className="text-white">{effectiveOfficial.name}</strong> does not hold permission for{' '}
            <strong className="text-white">{activeMatch.matchNumber}</strong> ({activeMatch.sportId}). Officials may only score matches in their explicitly assigned sports and fixtures.
          </p>
          <Link
            to="/officials/dashboard"
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to My Assigned Matches
          </Link>
        </div>
      </div>
    );
  }

  const sportName = DEMO_SPORTS.find((s) => s.id === activeMatch.sportId)?.name || activeMatch.sportId;
  const categoryName =
    DEMO_EVENT_CATEGORIES.find((c) => c.id === activeMatch.categoryId)?.name || activeMatch.categoryId;
  const p1Club =
    DEMO_CLUBS.find((c) => c.id === activeMatch.participant1.clubId)?.name ||
    activeMatch.participant1.clubId;
  const p2Club =
    DEMO_CLUBS.find((c) => c.id === activeMatch.participant2.clubId)?.name ||
    activeMatch.participant2.clubId;
  const venueName =
    DEMO_VENUES.find((v) => v.id === activeMatch.venueId)?.name || activeMatch.venueId;

  const isFinalized =
    ['completed', 'walkover', 'withdrawal', 'cancelled'].includes(activeMatch.status) &&
    !activeMatch.requiresTieBreakApproval;

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleScoringAction = async (actionType: string, participantId?: string, payload?: any) => {
    setIsSubmitting(true);
    try {
      await ScoringService.applyScoringAction(
        activeMatch.id,
        actionType,
        participantId,
        payload,
        activeMatch.scoreVersion || 1
      );
      notify('Score saved & synced in real-time');
    } catch (err: any) {
      notify(err?.message || 'Scoring action failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUndo = async () => {
    setIsSubmitting(true);
    try {
      await ScoringService.undoLastAction(activeMatch.id);
      notify('Last scoring event reverted');
    } catch (err: any) {
      notify(err?.message || 'Undo unavailable', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStart = async () => {
    try {
      await ScoringService.startMatch(activeMatch.id);
      notify('Match started — live scoreboard active');
    } catch (err: any) {
      notify(err?.message || 'Unable to start match', 'error');
    }
  };

  const handlePause = async () => {
    try {
      await ScoringService.pauseMatch(activeMatch.id);
      notify('Match paused');
    } catch (err: any) {
      notify(err?.message || 'Pause failed', 'error');
    }
  };

  const handleResume = async () => {
    try {
      await ScoringService.resumeMatch(activeMatch.id);
      notify('Match resumed');
    } catch (err: any) {
      notify(err?.message || 'Resume failed', 'error');
    }
  };

  const handleScoreCorrection = async (reason: string) => {
    try {
      await ScoringService.correctScore(activeMatch.id, activeMatch.scoreState, reason);
      notify(`Audited correction logged: ${reason}`);
    } catch (err: any) {
      notify(err?.message || 'Correction failed', 'error');
    }
  };

  const openConfirmFinalModal = () => {
    const st = activeMatch.scoreState;
    const evalResult = st ? ScoringEngine.evaluateCompletion(activeMatch.sportId, st) : null;
    const inferredWinner =
      evalResult?.winnerId ||
      st?.winnerParticipantId ||
      ((st?.gamesWon?.p2 ?? st?.p2Goals ?? st?.p2TotalPoints ?? 0) >
      (st?.gamesWon?.p1 ?? st?.p1Goals ?? st?.p1TotalPoints ?? 0)
        ? activeMatch.participant2.id
        : activeMatch.participant1.id);

    setSelectedWinnerId(inferredWinner);
    setSelectedResultType('normal');
    setIsFinalizeModalOpen(true);
  };

  const computeFinalSummary = (winnerId: string, resultType: MatchResultType): string => {
    const winner =
      winnerId === activeMatch.participant2.id ? activeMatch.participant2 : activeMatch.participant1;
    if (resultType === 'walkover') {
      return `Walkover — ${winner.name} advances`;
    }
    if (resultType === 'withdrawal') {
      return `Opponent Withdrawal — ${winner.name} advances`;
    }
    const st = activeMatch.scoreState;
    const formatted = st
      ? ScoringEngine.formatScore(activeMatch.sportId, st)
      : activeMatch.score.summaryText || 'Match Completed';
    return `${winner.name} wins (${formatted})`;
  };

  const handleConfirmFinalResult = async () => {
    if (!selectedWinnerId) return;
    setIsSubmitting(true);
    try {
      const summary = computeFinalSummary(selectedWinnerId, selectedResultType);
      await ScoringService.completeMatch(
        activeMatch.id,
        selectedWinnerId,
        summary,
        selectedResultType
      );
      setIsFinalizeModalOpen(false);
      notify('Final result confirmed, locked, and knockout progression updated');
    } catch (err: any) {
      notify(err?.message || 'Failed to confirm final result', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const timelineItems: PublicTimelineItem[] = (activeMatch.scoreHistory || []).map((h, i) => ({
    id: h.id || `h_${i}`,
    timestamp: h.timestamp,
    eventType: h.description.includes('Undone')
      ? 'score_undo'
      : h.description.includes('Correction')
      ? 'score_corrected'
      : 'point_scored',
    description: h.description,
    isUndo: h.description.includes('Undone'),
  }));

  const winnerParticipant =
    (selectedWinnerId || activeMatch.winnerId) === activeMatch.participant2.id
      ? activeMatch.participant2
      : activeMatch.participant1;
  const winnerClubName =
    DEMO_CLUBS.find((c) => c.id === winnerParticipant.clubId)?.name || winnerParticipant.clubId;

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] pb-20">
      {/* Top Compact Pitch-Side Bar */}
      <div className="bg-[#0F0F0F] border-b border-[#292929] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={isChampionshipAdmin(effectiveOfficial) ? '/admin?tab=score' : '/officials/dashboard'}
              className="px-3 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#303030] text-xs font-mono text-[#E2E2E2] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isChampionshipAdmin(effectiveOfficial) ? 'Score Matches' : 'My Matches'}
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-[#FF0000] font-bold">{activeMatch.matchNumber}</span>
                <span className="text-[#71717A]">•</span>
                <span className="text-white font-bold uppercase">{sportName}</span>
                {(!activeMatch.assignedOfficialId || activeMatch.scoringMode === 'admin_direct') && (
                  <span className="px-2 py-0.5 text-[10px] bg-amber-950/70 border border-amber-700/70 text-amber-300 font-bold uppercase">
                    Admin Managed
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#A1A1AA]">{categoryName}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#161616] border border-[#2C2C2C]">
              <span
                className={`w-2 h-2 rounded-full ${
                  connStatus === 'connected'
                    ? 'bg-green-500'
                    : connStatus === 'reconnecting'
                    ? 'bg-amber-400'
                    : 'bg-red-500'
                }`}
              />
              <span className="capitalize text-white">{connStatus}</span>
              <span className="text-[#71717A]">({mode.toUpperCase()})</span>
            </div>
            {isChampionshipAdmin(effectiveOfficial) && (
              <span className="hidden md:inline px-2 py-1 bg-[#161616] border border-[#2C2C2C] text-[10px] text-[#A1A1AA]">
                {AuthService.getDeviceSessionId()}
              </span>
            )}
            <span className="hidden sm:inline text-[#A1A1AA]">{effectiveOfficial.name}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* Offline Warning Banner */}
        {(connStatus === 'offline' || connStatus === 'error') && (
          <div className="p-3.5 bg-amber-950/60 border border-amber-600/60 text-amber-200 text-xs flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              Network connection interrupted. Last confirmed score state is preserved locally — automatic re-sync runs when connectivity returns.
            </span>
          </div>
        )}

        {/* Action Toast */}
        {feedback && (
          <div
            className={`p-3.5 border text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'error'
                ? 'bg-red-950/70 border-red-600 text-red-200'
                : 'bg-green-950/70 border-green-600 text-green-200'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#FF0000]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-green-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Matchup Header Card (Club Names Only — Zero Club Logos) */}
        <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#A1A1AA]">
            <span>
              {activeMatch.round} • {venueName} {activeMatch.courtCourtNumber ? `(${activeMatch.courtCourtNumber})` : ''} • {formatChampionshipDateTime(activeMatch.scheduledTime)}
            </span>
            <span
              className={`px-2.5 py-0.5 font-bold uppercase ${
                activeMatch.status === 'live'
                  ? 'bg-[#FF0000] text-white'
                  : isFinalized
                  ? 'bg-green-950 text-green-300 border border-green-700'
                  : 'bg-[#1F1F1F] text-[#E2E2E2] border border-[#333333]'
              }`}
            >
              {activeMatch.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="bg-[#080808] border border-[#242424] p-3.5">
              <div className="text-[11px] font-mono uppercase text-[#71717A]">Side / Player 1</div>
              <div className="text-lg font-black text-white">{activeMatch.participant1.name}</div>
              <div className="text-xs text-[#A1A1AA]">{p1Club}</div>
            </div>
            <div className="bg-[#080808] border border-[#242424] p-3.5">
              <div className="text-[11px] font-mono uppercase text-[#71717A]">Side / Player 2</div>
              <div className="text-lg font-black text-white">{activeMatch.participant2.name}</div>
              <div className="text-xs text-[#A1A1AA]">{p2Club}</div>
            </div>
          </div>
        </div>

        {/* Finalized Result Lock Banner */}
        {isFinalized && (
          <div className="bg-green-950/30 border border-green-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-black uppercase text-white">
                  FINAL RESULT CONFIRMED &amp; LOCKED
                </h2>
                <p className="text-xs text-green-200 mt-0.5">
                  {activeMatch.score.summaryText || `Winner: ${winnerParticipant.name}`} — Normal point scoring is locked to prevent accidental edits.
                </p>
              </div>
            </div>
            {(effectiveOfficial.role === 'super_admin' || effectiveOfficial.role === 'admin') && (
              <button
                type="button"
                onClick={() => setIsCorrectionModalOpen(true)}
                className="px-4 py-2 bg-[#1A1A1A] hover:bg-[#262626] border border-[#3A3A3A] text-xs font-bold uppercase text-white"
              >
                Master Admin Correction
              </button>
            )}
          </div>
        )}

        {/* Main Mobile-Friendly Scoring Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <UniversalScoreboard
              sportId={activeMatch.sportId}
              scoreState={activeMatch.scoreState}
              p1Name={activeMatch.participant1.name}
              p2Name={activeMatch.participant2.name}
              eventName={categoryName}
              compact={false}
            />

            {!isFinalized && (
              <ScoringControls
                sportId={activeMatch.sportId}
                matchStatus={activeMatch.status}
                scoreState={activeMatch.scoreState}
                p1Name={activeMatch.participant1.name}
                p2Name={activeMatch.participant2.name}
                p1Id={activeMatch.participant1.id}
                p2Id={activeMatch.participant2.id}
                onAction={handleScoringAction}
                onUndo={handleUndo}
                onOpenCorrectionModal={() => setIsCorrectionModalOpen(true)}
                onOpenCompleteModal={openConfirmFinalModal}
                onStartMatch={handleStart}
                onPauseMatch={handlePause}
                onResumeMatch={handleResume}
                onResolveTieBreak={(winnerId, method) => {
                  useChampionshipStore.getState().resolveKnockoutTieBreak(activeMatch.id, winnerId, method);
                  notify(`Tie-break approved (${method}) — winner advanced`);
                }}
                onConfirmQualification={(topN) => {
                  useChampionshipStore.getState().confirmPerformanceQualification(activeMatch.id, topN);
                  notify(`Top ${topN} qualification confirmed`);
                }}
                disabled={isSubmitting}
              />
            )}
          </div>

          <div className="lg:col-span-4">
            <ScoreTimeline items={timelineItems} />
          </div>
        </div>
      </div>

      {/* Audited Score Correction Modal */}
      <ScoreCorrectionModal
        isOpen={isCorrectionModalOpen}
        onClose={() => setIsCorrectionModalOpen(false)}
        onSubmit={handleScoreCorrection}
        currentSummary={activeMatch.score.summaryText || 'Active match score'}
      />

      {/* Mandatory CONFIRM FINAL RESULT Modal */}
      {isFinalizeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#111111] border border-[#FF0000]/50 p-6 space-y-5">
            <div className="flex items-center gap-2.5 text-[#FF0000]">
              <Award className="w-6 h-6" />
              <h2 className="text-2xl font-condensed font-black uppercase text-white">
                CONFIRM FINAL RESULT
              </h2>
            </div>

            <div className="bg-[#080808] border border-[#292929] p-4 space-y-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#71717A]">Result Type</div>
                <select
                  value={selectedResultType}
                  onChange={(e) => setSelectedResultType(e.target.value as MatchResultType)}
                  className="mt-1 w-full bg-[#141414] border border-[#303030] px-3 py-2 text-sm text-white"
                >
                  <option value="normal">Standard Match Result</option>
                  <option value="walkover">Walkover Victory</option>
                  <option value="withdrawal">Opponent Withdrawal</option>
                </select>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase text-[#71717A]">Declared Winner</div>
                <select
                  value={selectedWinnerId}
                  onChange={(e) => setSelectedWinnerId(e.target.value)}
                  className="mt-1 w-full bg-[#141414] border border-[#303030] px-3 py-2 text-sm font-bold text-white"
                >
                  <option value={activeMatch.participant1.id}>
                    {activeMatch.participant1.name} ({p1Club})
                  </option>
                  <option value={activeMatch.participant2.id}>
                    {activeMatch.participant2.name} ({p2Club})
                  </option>
                </select>
              </div>

              <div className="pt-2 border-t border-[#222222]">
                <div className="text-[11px] font-mono uppercase text-[#71717A]">Summary Preview</div>
                <div className="text-base font-black text-white mt-0.5">
                  {winnerParticipant.name}
                </div>
                <div className="text-xs text-[#A1A1AA]">{winnerClubName}</div>
                <div className="text-xs font-mono text-[#FF0000] mt-1">
                  {computeFinalSummary(selectedWinnerId, selectedResultType)}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#A1A1AA]">
              Once confirmed, normal scoring controls are immediately locked and the knockout winner advances automatically.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsFinalizeModalOpen(false)}
                className="px-4 py-2.5 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-xs font-bold uppercase text-[#E2E2E2]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmFinalResult}
                className="px-5 py-2.5 bg-[#FF0000] hover:bg-red-700 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider"
              >
                {isSubmitting ? 'Finalizing...' : 'CONFIRM FINAL RESULT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
