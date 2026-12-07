// ============================================================================
// SPORTXTREME EVENTS — Phase 2 Sport-Specific Scoring Controls (Reusable UI)
// Supports all 14 sports, custom point/time/board entry, tie-break & qualification rules
// ============================================================================

import React, { useState } from 'react';
import {
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Play,
  Pause,
  ShieldAlert,
  UserCheck,
  Minus,
} from 'lucide-react';

interface ScoringControlsProps {
  sportId: string;
  scoringType?: string;
  matchStatus: string;
  scoreState?: any;
  p1Name: string;
  p2Name: string;
  p1Id: string;
  p2Id: string;
  onAction: (actionType: string, participantId?: string, payload?: any) => void;
  onUndo: () => void;
  onOpenCorrectionModal: () => void;
  onOpenCompleteModal: () => void;
  onStartMatch: () => void;
  onPauseMatch: () => void;
  onResumeMatch: () => void;
  onResolveTieBreak?: (winnerId: string, method: string) => void;
  onConfirmQualification?: (qualifyTopN: number) => void;
  disabled?: boolean;
}

export const ScoringControls: React.FC<ScoringControlsProps> = ({
  sportId,
  scoringType,
  matchStatus,
  scoreState,
  p1Name,
  p2Name,
  p1Id,
  p2Id,
  onAction,
  onUndo,
  onOpenCorrectionModal,
  onOpenCompleteModal,
  onStartMatch,
  onPauseMatch,
  onResumeMatch,
  onResolveTieBreak,
  onConfirmQualification,
  disabled = false,
}) => {
  const key = (scoringType || sportId).toLowerCase();
  const isLive = matchStatus === 'live';
  const isPaused = matchStatus === 'paused';
  const isScheduled = matchStatus === 'upcoming' || matchStatus === 'scheduled' || matchStatus === 'ready';

  const [tieMethod, setTieMethod] = useState('Armageddon / Blitz Playoff (Organizer Approved)');
  const [swimTimeInput, setSwimTimeInput] = useState('27.85');
  const [wodScoreInput, setWodScoreInput] = useState('395');
  const [qualTopN, setQualTopN] = useState<number>(scoreState?.qualificationRule?.qualifyTopN ?? 4);
  const [superOverRuns, setSuperOverRuns] = useState({ p1: 12, p2: 10 });

  return (
    <div className="w-full bg-[#101010] border border-[#292929] p-4 sm:p-6 space-y-6">
      {/* 1. Lifecycle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#292929]">
        <div className="flex items-center gap-2">
          <span
            className={`w-3 h-3 rounded-full ${
              isLive ? 'bg-primary animate-ping' : isPaused ? 'bg-amber-400' : 'bg-slate-500'
            }`}
          />
          <span className="font-mono text-sm uppercase font-bold text-white tracking-wider">
            Status: {matchStatus}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isScheduled && (
            <button
              onClick={onStartMatch}
              disabled={disabled}
              className="px-4 py-2 bg-primary hover:bg-[#E00000] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" /> Start Match
            </button>
          )}

          {isLive && (
            <button
              onClick={onPauseMatch}
              disabled={disabled}
              className="px-3.5 py-2 bg-[#292929] hover:bg-[#333333] text-[#E2E2E2] font-mono text-xs uppercase flex items-center gap-1.5 transition-colors"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          )}

          {isPaused && (
            <button
              onClick={onResumeMatch}
              disabled={disabled}
              className="px-4 py-2 bg-primary hover:bg-[#E00000] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" /> Resume Match
            </button>
          )}

          <button
            onClick={onUndo}
            disabled={disabled || isScheduled}
            className="px-3.5 py-2 bg-[#1C1C1C] hover:bg-[#262626] text-[#A1A1AA] hover:text-white font-mono text-xs uppercase flex items-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>

          <button
            onClick={onOpenCorrectionModal}
            disabled={disabled}
            className="px-3.5 py-2 bg-[#1C1C1C] hover:bg-[#262626] text-amber-400 font-mono text-xs uppercase flex items-center gap-1.5 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Correct Score / Result
          </button>

          <button
            onClick={onOpenCompleteModal}
            disabled={disabled || isScheduled}
            className="px-4 py-2 bg-[#1A3A25] hover:bg-[#224E32] text-green-400 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-40"
          >
            <CheckCircle className="w-4 h-4" /> Complete &amp; Advance
          </button>
        </div>
      </div>

      {/* Organizer-Approved Tie-Break Panel (Chess Draws / Football Drawn Regulation) */}
      {(scoreState?.requiresTieBreakApproval || scoreState?.requiresTieBreak) && onResolveTieBreak && (
        <div className="p-4 bg-amber-950/30 border border-amber-500/60 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-mono font-bold uppercase">
            <ShieldAlert className="w-4 h-4" />
            <span>Knockout Draw Recorded — Organizer-Approved Tie-Break Winner Required to Advance</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <input
              type="text"
              value={tieMethod}
              onChange={(e) => setTieMethod(e.target.value)}
              placeholder="Tie-break method (e.g. Armageddon)"
              className="px-3 py-2 bg-[#080808] border border-[#292929] text-xs text-white"
            />
            <button
              type="button"
              onClick={() => onResolveTieBreak(p1Id, tieMethod)}
              className="px-3 py-2 bg-[#171717] hover:bg-emerald-950/60 border border-emerald-600/50 text-emerald-300 text-xs font-bold uppercase"
            >
              Advance {p1Name} (Organizer Approved)
            </button>
            <button
              type="button"
              onClick={() => onResolveTieBreak(p2Id, tieMethod)}
              className="px-3 py-2 bg-[#171717] hover:bg-emerald-950/60 border border-emerald-600/50 text-emerald-300 text-xs font-bold uppercase"
            >
              Advance {p2Name} (Organizer Approved)
            </button>
          </div>
        </div>
      )}

      {/* 2. Sport-Specific Touch Actions */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs uppercase font-mono tracking-widest text-[#71717A]">
            Sport-Specific Scoring Actions
          </h4>
          {scoreState?.targetPoints && (
            <span className="text-[11px] font-mono text-[#E2E2E2] bg-[#171717] px-2.5 py-0.5 border border-[#292929]">
              Target {scoreState.targetPoints} pts • Best of {scoreState.bestOfSets || 3} • {scoreState.winByTwo ? 'Win by 2' : 'First to target'}
            </span>
          )}
        </div>

        {/* BADMINTON, TABLE TENNIS, SQUASH, LAWN TENNIS & PICKLEBALL */}
        {(key.includes('badminton') || key.includes('table-tennis') || key.includes('squash') || key.includes('tennis') || key.includes('pickleball')) && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex gap-2">
                <button
                  onClick={() => onAction('ADD_POINT', p1Id)}
                  disabled={disabled || !isLive}
                  className="flex-1 h-24 bg-[#171717] hover:bg-[#202020] active:scale-[0.98] border-2 border-primary/50 hover:border-primary text-white p-4 flex flex-col justify-center items-center gap-1 transition-all disabled:opacity-40"
                >
                  <span className="text-2xl font-black text-primary font-mono">+1 POINT</span>
                  <span className="font-bold text-xs text-[#F5F5F5] truncate max-w-full">{p1Name}</span>
                </button>
                <button
                  onClick={() => onAction('SUBTRACT_POINT', p1Id)}
                  disabled={disabled || !isLive}
                  title="Subtract point"
                  className="w-14 h-24 bg-[#141414] hover:bg-[#202020] border border-[#292929] text-[#A1A1AA] hover:text-white flex items-center justify-center disabled:opacity-40"
                >
                  <Minus className="w-5 h-5" />
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => onAction('ADD_POINT', p2Id)}
                  disabled={disabled || !isLive}
                  className="flex-1 h-24 bg-[#171717] hover:bg-[#202020] active:scale-[0.98] border-2 border-primary/50 hover:border-primary text-white p-4 flex flex-col justify-center items-center gap-1 transition-all disabled:opacity-40"
                >
                  <span className="text-2xl font-black text-primary font-mono">+1 POINT</span>
                  <span className="font-bold text-xs text-[#F5F5F5] truncate max-w-full">{p2Name}</span>
                </button>
                <button
                  onClick={() => onAction('SUBTRACT_POINT', p2Id)}
                  disabled={disabled || !isLive}
                  title="Subtract point"
                  className="w-14 h-24 bg-[#141414] hover:bg-[#202020] border border-[#292929] text-[#A1A1AA] hover:text-white flex items-center justify-center disabled:opacity-40"
                >
                  <Minus className="w-5 h-5" />
                </button>
              </div>
            </div>

            {key.includes('pickleball') && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#E2E2E2]">
                  Format: <strong className="uppercase">{scoreState?.format || 'singles'}</strong> • Server #{scoreState?.serverNumber || 1} ({scoreState?.servingParticipantId === p1Id ? p1Name : p2Name})
                </span>
                <button
                  onClick={() => onAction('SIDE_OUT')}
                  disabled={disabled || !isLive}
                  className="px-4 py-2 bg-[#1C1C1C] hover:bg-[#262626] border border-[#292929] text-xs font-mono font-bold uppercase text-amber-400 disabled:opacity-40"
                >
                  Record Side Out / Advance Server
                </button>
              </div>
            )}
          </div>
        )}

        {/* CRICKET (Leather Cricket, Tennis Cricket & Ladies Turf Cricket) */}
        {key.includes('cricket') && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 font-mono">
              {[0, 1, 2, 3, 4, 6].map((runs) => (
                <button
                  key={runs}
                  onClick={() => onAction('BALL_DELIVERY', undefined, { runs, isWicket: false })}
                  disabled={disabled || !isLive}
                  className="h-16 bg-[#1A1A1A] hover:bg-[#262626] active:scale-95 border border-[#292929] text-white flex flex-col items-center justify-center font-bold text-xl hover:border-primary transition-all disabled:opacity-40"
                >
                  <span>{runs}</span>
                  <span className="text-[9px] text-[#71717A] uppercase font-sans">
                    {runs === 0 ? 'Dot' : runs === 4 ? 'Four' : runs === 6 ? 'Six' : 'Run'}
                  </span>
                </button>
              ))}

              <button
                onClick={() => onAction('BALL_DELIVERY', undefined, { runs: 0, isWicket: true })}
                disabled={disabled || !isLive}
                className="h-16 bg-red-950/40 hover:bg-red-900/60 active:scale-95 border border-red-600/50 text-red-400 flex flex-col items-center justify-center font-bold text-lg transition-all disabled:opacity-40"
              >
                <span>OUT</span>
                <span className="text-[9px] uppercase font-sans">Wicket</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
              <button
                onClick={() => onAction('BALL_DELIVERY', undefined, { runs: 0, extraType: 'wide' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-amber-400 font-bold disabled:opacity-40"
              >
                +1 Wide (Wd)
              </button>
              <button
                onClick={() => onAction('BALL_DELIVERY', undefined, { runs: 0, extraType: 'noBall' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-amber-400 font-bold disabled:opacity-40"
              >
                +1 No Ball (Nb)
              </button>
              <button
                onClick={() => onAction('BALL_DELIVERY', undefined, { runs: 1, extraType: 'bye' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-[#E2E2E2] disabled:opacity-40"
              >
                +1 Bye (B)
              </button>
              <button
                onClick={() => onAction('BALL_DELIVERY', undefined, { runs: 1, extraType: 'legBye' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] hover:bg-[#222] border border-[#292929] text-[#E2E2E2] disabled:opacity-40"
              >
                +1 Leg Bye (Lb)
              </button>
              <button
                onClick={() => onAction('END_INNINGS')}
                disabled={disabled || !isLive || scoreState?.currentInningsIndex !== 1}
                className="py-2.5 bg-[#1C1C1C] hover:bg-[#262626] border border-[#292929] text-white font-bold disabled:opacity-40"
              >
                Declare / End Inn 1
              </button>
            </div>

            {scoreState?.requiresSuperOver && (
              <div className="p-4 bg-amber-950/30 border border-amber-500/50 space-y-2">
                <div className="text-xs font-mono font-bold text-amber-300 uppercase">
                  Scores Level! Record Super Over Tie-Break Result:
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="text-[#A1A1AA]">
                    {p1Name}:
                    <input
                      type="number"
                      min={0}
                      value={superOverRuns.p1}
                      onChange={(e) => setSuperOverRuns((prev) => ({ ...prev, p1: Number(e.target.value) }))}
                      className="ml-2 w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white"
                    />
                  </label>
                  <label className="text-[#A1A1AA]">
                    {p2Name}:
                    <input
                      type="number"
                      min={0}
                      value={superOverRuns.p2}
                      onChange={(e) => setSuperOverRuns((prev) => ({ ...prev, p2: Number(e.target.value) }))}
                      className="ml-2 w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onAction('RECORD_SUPER_OVER', undefined, { p1Runs: superOverRuns.p1, p2Runs: superOverRuns.p2 })}
                    className="px-3 py-1.5 bg-[#FF0000] text-white font-bold uppercase"
                  >
                    Submit Super Over
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FOOTBALL */}
        {key.includes('football') && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex gap-2">
                <button
                  onClick={() => onAction('ADD_GOAL', p1Id)}
                  disabled={disabled || !isLive}
                  className="flex-1 h-20 bg-[#171717] hover:bg-[#222222] border-2 border-primary/50 text-white p-3 flex flex-col justify-center items-center disabled:opacity-40"
                >
                  <span className="text-xl font-black text-primary font-mono">
                    {scoreState?.currentPeriod === 'Penalties' ? '+1 PENALTY' : '+1 GOAL'}
                  </span>
                  <span className="text-xs text-[#E2E2E2] truncate max-w-full">{p1Name}</span>
                </button>
                <button
                  onClick={() => onAction('SUBTRACT_GOAL', p1Id)}
                  disabled={disabled || !isLive}
                  className="w-12 h-20 bg-[#141414] border border-[#292929] text-[#A1A1AA] hover:text-white flex items-center justify-center disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => onAction('ADD_GOAL', p2Id)}
                  disabled={disabled || !isLive}
                  className="flex-1 h-20 bg-[#171717] hover:bg-[#222222] border-2 border-primary/50 text-white p-3 flex flex-col justify-center items-center disabled:opacity-40"
                >
                  <span className="text-xl font-black text-primary font-mono">
                    {scoreState?.currentPeriod === 'Penalties' ? '+1 PENALTY' : '+1 GOAL'}
                  </span>
                  <span className="text-xs text-[#E2E2E2] truncate max-w-full">{p2Name}</span>
                </button>
                <button
                  onClick={() => onAction('SUBTRACT_GOAL', p2Id)}
                  disabled={disabled || !isLive}
                  className="w-12 h-20 bg-[#141414] border border-[#292929] text-[#A1A1AA] hover:text-white flex items-center justify-center disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs font-mono">
              <button
                onClick={() => onAction('TICK_CLOCK', undefined, { deltaSeconds: 60 })}
                disabled={disabled || !isLive}
                className="min-h-[44px] py-2 bg-[#171717] hover:bg-[#222] border border-[#292929] text-white disabled:opacity-40"
              >
                +1 Min Clock
              </button>
              {(['Half Time', '2nd Half', 'Extra Time', 'Penalties', 'Full Time'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => onAction('SET_PERIOD', undefined, { period })}
                  disabled={disabled || !isLive}
                  className="min-h-[44px] py-2 bg-[#1C1C1C] hover:bg-[#262626] border border-[#292929] text-[#E2E2E2] disabled:opacity-40"
                >
                  {period}
                </button>
              ))}
            </div>

            {scoreState?.currentPeriod === 'Penalties' && (
              <button
                onClick={() => onAction('CONCLUDE_SHOOTOUT')}
                disabled={disabled || !isLive}
                className="w-full py-2.5 bg-emerald-950/50 border border-emerald-600/50 text-emerald-300 text-xs font-mono font-bold uppercase"
              >
                Conclude Penalty Shootout &amp; Crown Match Winner
              </button>
            )}
          </div>
        )}

        {/* BILLIARDS & SNOOKER */}
        {(key.includes('snooker') || key.includes('billiard')) && (() => {
          const activeId = scoreState?.activeParticipantId || p1Id;
          const activeName = activeId === p1Id ? p1Name : p2Name;
          return (
            <div className="space-y-4">
              <div className="text-xs font-mono text-[#A1A1AA] flex items-center justify-between bg-[#171717] px-3 py-2 border border-[#292929]">
                <span>Active Player at Table: <strong className="text-white">{activeName}</strong></span>
                <span className="text-primary font-bold">Break: {scoreState?.currentBreak || 0}</span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 font-mono">
                {[
                  { label: 'Red', pts: 1, cls: 'bg-red-600/20 border-red-500 text-red-400' },
                  { label: 'Yellow', pts: 2, cls: 'bg-yellow-500/20 border-yellow-500 text-yellow-300' },
                  { label: 'Green', pts: 3, cls: 'bg-emerald-600/20 border-emerald-500 text-emerald-400' },
                  { label: 'Brown', pts: 4, cls: 'bg-amber-800/30 border-amber-600 text-amber-300' },
                  { label: 'Blue', pts: 5, cls: 'bg-blue-600/20 border-blue-500 text-blue-400' },
                  { label: 'Pink', pts: 6, cls: 'bg-pink-500/20 border-pink-400 text-pink-300' },
                  { label: 'Black', pts: 7, cls: 'bg-[#1F1F1F] border-white/40 text-white' },
                ].map((ball) => (
                  <button
                    key={ball.pts}
                    onClick={() => onAction('POT_BALL', activeId, { points: ball.pts })}
                    disabled={disabled || !isLive}
                    className={`h-14 border flex flex-col items-center justify-center font-bold text-sm hover:scale-[1.03] transition-transform disabled:opacity-40 ${ball.cls}`}
                  >
                    <span>+{ball.pts}</span>
                    <span className="text-[9px] uppercase font-sans">{ball.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
                <button
                  onClick={() => onAction('END_BREAK')}
                  disabled={disabled || !isLive}
                  className="py-3 bg-[#1C1C1C] hover:bg-[#262626] border border-[#292929] text-white font-bold disabled:opacity-40"
                >
                  End Break / Switch Player
                </button>
                <button
                  onClick={() => onAction('FOUL', activeId, { penalty: 4 })}
                  disabled={disabled || !isLive}
                  className="py-3 bg-red-950/40 hover:bg-red-900/60 border border-red-700/50 text-red-400 font-bold disabled:opacity-40"
                >
                  Foul (+4 Opponent)
                </button>
                <button
                  onClick={() => onAction('END_FRAME')}
                  disabled={disabled || !isLive}
                  className="py-3 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-700/50 text-emerald-400 font-bold disabled:opacity-40"
                >
                  Conclude Frame
                </button>
              </div>
            </div>
          );
        })()}

        {/* CHESS (Win, Loss, Draw requiring Organizer Tie-Break, Walkover) */}
        {key.includes('chess') && (
          <div className="space-y-3">
            <button
              onClick={() => onAction('RECORD_MOVE')}
              disabled={disabled || !isLive}
              className="w-full h-14 bg-[#171717] hover:bg-[#222222] border-2 border-primary/50 text-white font-mono font-bold text-sm uppercase tracking-wider disabled:opacity-40"
            >
              Record Next Move &amp; Toggle Clock
            </button>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
              <button
                onClick={() => onAction('RECORD_RESULT', p1Id, { result: '1-0', reason: 'White victory' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#1C1C1C] hover:bg-emerald-950/60 border border-[#292929] text-white font-bold disabled:opacity-40"
              >
                White Wins (1-0)
              </button>
              <button
                onClick={() => onAction('RECORD_RESULT', undefined, { result: '1/2-1/2', reason: 'Draw agreed' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#1C1C1C] hover:bg-amber-950/40 border border-amber-500/40 text-amber-400 font-bold disabled:opacity-40"
              >
                Draw (½ - ½)
              </button>
              <button
                onClick={() => onAction('RECORD_RESULT', p2Id, { result: '0-1', reason: 'Black victory' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#1C1C1C] hover:bg-emerald-950/60 border border-[#292929] text-white font-bold disabled:opacity-40"
              >
                Black Wins (0-1)
              </button>
              <button
                onClick={() => onAction('RECORD_RESULT', p1Id, { result: '1-0', walkover: true, reason: 'Walkover' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] border border-[#292929] text-[#E2E2E2] disabled:opacity-40"
              >
                1-0 Walkover
              </button>
              <button
                onClick={() => onAction('RECORD_RESULT', p2Id, { result: '0-1', walkover: true, reason: 'Walkover' })}
                disabled={disabled || !isLive}
                className="py-2.5 bg-[#171717] border border-[#292929] text-[#E2E2E2] disabled:opacity-40"
              >
                0-1 Walkover
              </button>
            </div>
          </div>
        )}

        {/* CARROM */}
        {key.includes('carrom') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-white block truncate">
                {p1Name} Wins Board {scoreState?.currentBoardNumber || 1}
              </span>
              <div className="grid grid-cols-4 gap-2 font-mono">
                {[3, 5, 8, 12].map((pts) => (
                  <button
                    key={pts}
                    onClick={() =>
                      onAction('RECORD_BOARD', p1Id, {
                        p1Points: pts,
                        p2Points: 0,
                        queenWonBy: pts >= 8 ? p1Id : undefined,
                      })
                    }
                    disabled={disabled || !isLive}
                    className="py-3 bg-[#1A1A1A] hover:bg-primary hover:text-white border border-[#292929] font-bold text-xs text-primary transition-colors disabled:opacity-40"
                  >
                    +{pts} {pts >= 8 ? '(Q)' : 'Pts'}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-xs font-bold text-white block truncate">
                {p2Name} Wins Board {scoreState?.currentBoardNumber || 1}
              </span>
              <div className="grid grid-cols-4 gap-2 font-mono">
                {[3, 5, 8, 12].map((pts) => (
                  <button
                    key={pts}
                    onClick={() =>
                      onAction('RECORD_BOARD', p2Id, {
                        p1Points: 0,
                        p2Points: pts,
                        queenWonBy: pts >= 8 ? p2Id : undefined,
                      })
                    }
                    disabled={disabled || !isLive}
                    className="py-3 bg-[#1A1A1A] hover:bg-primary hover:text-white border border-[#292929] font-bold text-xs text-primary transition-colors disabled:opacity-40"
                  >
                    +{pts} {pts >= 8 ? '(Q)' : 'Pts'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SWIMMING & CROSSFIT (Multi-Competitor Performance Entry + Guarded Qualification Rules) */}
        {(key.includes('swim') || key.includes('crossfit') || key.includes('wod')) && (() => {
          const results = scoreState?.results || [];
          const pendingAthletes = results.filter((r: any) => r.status === 'pending');
          const isSwim = key.includes('swim');
          const qualRule = scoreState?.qualificationRule;

          return (
            <div className="space-y-4">
              {/* Qualification Configuration Panel (Guarded per Phase 2 Section 5) */}
              <div className="p-4 bg-[#141414] border border-[#292929] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                    <UserCheck className="w-4 h-4 text-[#FF0000]" />
                    <span>Organizer Qualification Rule Configuration</span>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 bg-[#080808] border border-[#292929] text-[#E2E2E2]">
                    {qualRule?.qualificationConfigured
                      ? `CONFIRMED: Top ${qualRule.qualifyTopN} Qualify`
                      : 'NOT YET CONFIRMED — No auto-elimination'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="text-[#A1A1AA] flex items-center gap-2">
                    <span>Qualify Top N Competitors:</span>
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={qualTopN}
                      onChange={(e) => setQualTopN(Math.max(1, Number(e.target.value)))}
                      className="w-16 px-2 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (onConfirmQualification) onConfirmQualification(qualTopN);
                      else onAction('CONFIRM_QUALIFICATIONS', undefined, { qualifyTopN: qualTopN, qualificationConfigured: true });
                    }}
                    className="px-4 py-1.5 bg-[#FF0000] hover:bg-[#DC0000] text-white font-condensed font-bold uppercase tracking-wider"
                  >
                    Confirm Qualification Rules
                  </button>
                </div>
              </div>

              {/* Time / Score Entry Input */}
              {pendingAthletes.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs bg-[#171717] p-3 border border-[#292929]">
                    {isSwim ? (
                      <label className="text-[#A1A1AA] flex items-center gap-2">
                        <span>Finish Time (seconds, e.g. 27.85 or mm:ss.ms):</span>
                        <input
                          type="text"
                          value={swimTimeInput}
                          onChange={(e) => setSwimTimeInput(e.target.value)}
                          className="w-28 px-2.5 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                        />
                      </label>
                    ) : (
                      <label className="text-[#A1A1AA] flex items-center gap-2">
                        <span>WOD Score ({scoreState?.wodType === 'amrap' ? 'Reps' : scoreState?.wodType === 'max_effort' ? 'Weight Kg' : 'Seconds'}):</span>
                        <input
                          type="number"
                          value={wodScoreInput}
                          onChange={(e) => setWodScoreInput(e.target.value)}
                          className="w-28 px-2.5 py-1 bg-[#080808] border border-[#292929] text-white font-mono"
                        />
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pendingAthletes.map((ath: any) => (
                      <button
                        key={ath.participantId}
                        onClick={() => {
                          if (isSwim) {
                            const secs = parseFloat(swimTimeInput) || 28.45;
                            const ms = Math.round(secs * 1000);
                            const disp = secs >= 60
                              ? `${String(Math.floor(secs / 60)).padStart(2, '0')}:${(secs % 60).toFixed(2).padStart(5, '0')}`
                              : `${secs.toFixed(2)}s`;
                            onAction('RECORD_FINISH_TIME', ath.participantId, {
                              participantId: ath.participantId,
                              finishTimeMillis: ms,
                              finishTimeDisplay: disp,
                            });
                          } else {
                            const val = Number(wodScoreInput) || 400;
                            if (scoreState?.wodType === 'amrap') {
                              onAction('RECORD_SCORE', ath.participantId, { repsCompleted: val, status: 'finished' });
                            } else if (scoreState?.wodType === 'max_effort') {
                              onAction('RECORD_SCORE', ath.participantId, { weightKg: val, status: 'finished' });
                            } else {
                              const mins = Math.floor(val / 60);
                              const rem = val % 60;
                              onAction('RECORD_SCORE', ath.participantId, {
                                timeSeconds: val,
                                timeDisplay: `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`,
                                status: 'finished',
                              });
                            }
                          }
                        }}
                        disabled={disabled || !isLive}
                        className="py-3 px-4 bg-[#171717] hover:bg-[#222222] border border-primary/40 text-left flex items-center justify-between transition-colors disabled:opacity-40"
                      >
                        <div>
                          <span className="font-bold text-xs text-white block">{ath.participantName}</span>
                          <span className="text-[10px] font-mono text-[#A1A1AA] uppercase">
                            {ath.lane ? `Lane ${ath.lane}` : 'Floor Station'}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-primary">
                          Log Result →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => onAction(isSwim ? 'FINALIZE_EVENT' : 'FINALIZE_WOD')}
                  disabled={disabled || !isLive}
                  className="w-full py-3.5 bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-600/50 text-emerald-300 font-mono font-bold text-xs uppercase tracking-wider disabled:opacity-40"
                >
                  All Competitors Logged — Certify Final Rankings
                </button>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
