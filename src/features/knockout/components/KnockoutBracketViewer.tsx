// ============================================================================
// SPORTXTREME EVENTS — Responsive Horizontal & Round-by-Round Bracket Viewer
// Renders R64 -> R32 -> R16 -> QF -> SF -> Final -> Champion
// Displays Match #, Round, Participant A/B + Club Text (No Logos),
// Scores, Winners, BYEs, Walkovers & Admin Review Alerts
// ============================================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BracketNode,
  KnockoutBracket,
} from '../knockout-engine';
import {
  Award,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  Trophy,
} from 'lucide-react';

interface KnockoutBracketViewerProps {
  bracket: KnockoutBracket;
  compactPreview?: boolean;
  onSelectMatchId?: (matchId: string) => void;
  selectedMatchId?: string;
}

const getStatusBadge = (node: BracketNode) => {
  switch (node.status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#FF0000] text-white text-[10px] font-mono font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
          LIVE
        </span>
      );
    case 'completed':
      return (
        <span className="px-1.5 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-[10px] font-mono font-bold">
          {node.requiresTieBreakApproval ? 'TIE-BREAK REQ.' : 'COMPLETED'}
        </span>
      );
    case 'bye':
      return (
        <span className="px-1.5 py-0.5 bg-[#1C1C1C] border border-[#292929] text-[#A1A1AA] text-[10px] font-mono font-bold">
          BYE
        </span>
      );
    case 'walkover':
      return (
        <span className="px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/40 text-amber-400 text-[10px] font-mono font-bold">
          WALKOVER
        </span>
      );
    case 'withdrawal':
      return (
        <span className="px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/40 text-amber-400 text-[10px] font-mono font-bold">
          WITHDRAWAL
        </span>
      );
    case 'paused':
      return (
        <span className="px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold">
          PAUSED
        </span>
      );
    case 'scheduled':
      return (
        <span className="px-1.5 py-0.5 bg-[#1C1C1C] border border-[#292929] text-[#E2E2E2] text-[10px] font-mono font-bold">
          SCHEDULED
        </span>
      );
    default:
      return (
        <span className="px-1.5 py-0.5 bg-[#141414] border border-[#242424] text-[#71717A] text-[10px] font-mono">
          WAITING
        </span>
      );
  }
};

const BracketNodeCard: React.FC<{
  node: BracketNode;
  isSelected?: boolean;
  onSelectMatchId?: (matchId: string) => void;
}> = ({ node, isSelected, onSelectMatchId }) => {
  const p1 = node.participant1;
  const p2 = node.participant2;
  const p1Won = Boolean(node.winnerId && p1?.id === node.winnerId);
  const p2Won = Boolean(node.winnerId && p2?.id === node.winnerId);

  const inner = (
    <div
      className={`w-full bg-[#141414] border transition-all p-3 space-y-2 ${
        isSelected
          ? 'border-[#FF0000] ring-1 ring-[#FF0000]'
          : node.status === 'live'
          ? 'border-[#FF0000]/80 shadow-[0_0_20px_rgba(255,0,0,0.18)]'
          : node.requiresAdminReview || node.requiresTieBreakApproval
          ? 'border-amber-500/70'
          : node.status === 'bye'
          ? 'border-[#222222] opacity-80'
          : 'border-[#292929] hover:border-[#444]'
      }`}
    >
      {/* Match # + Round + Status */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#222222]">
        <div className="min-w-0">
          <span className="text-[10px] font-mono font-bold text-[#E2E2E2] block truncate">
            {node.matchNumber}
          </span>
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#71717A] block">
            {node.round}
          </span>
        </div>
        {getStatusBadge(node)}
      </div>

      {/* Competitor A */}
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-2 border ${
          p1Won
            ? 'bg-[#22C55E]/10 border-[#22C55E]/50'
            : p1?.isBye
            ? 'bg-[#080808] border-[#1D1D1D] opacity-60'
            : 'bg-[#0A0A0A] border-[#222222]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {p1?.seed && !p1.isBye && (
              <span className="text-[9px] font-mono px-1 bg-[#1C1C1C] text-[#A1A1AA]">
                #{p1.seed}
              </span>
            )}
            <span
              className={`text-xs font-bold truncate ${
                p1Won ? 'text-[#22C55E]' : p1 ? 'text-[#F5F5F5]' : 'text-[#71717A]'
              }`}
            >
              {p1 ? p1.name : 'TBD'}
            </span>
            {p1Won && <Award className="w-3.5 h-3.5 text-[#22C55E] flex-shrink-0" />}
          </div>
          <div className="text-[10px] text-[#A1A1AA] truncate mt-0.5">
            {p1 ? p1.clubName : 'Pending Feeder Match'}
          </div>
        </div>

        {node.p1Score && (
          <span className="text-xs font-mono font-black text-white flex-shrink-0 pl-1">
            {node.p1Score}
          </span>
        )}
      </div>

      {/* Competitor B */}
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-2 border ${
          p2Won
            ? 'bg-[#22C55E]/10 border-[#22C55E]/50'
            : p2?.isBye
            ? 'bg-[#080808] border-[#1D1D1D] opacity-60'
            : 'bg-[#0A0A0A] border-[#222222]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {p2?.seed && !p2.isBye && (
              <span className="text-[9px] font-mono px-1 bg-[#1C1C1C] text-[#A1A1AA]">
                #{p2.seed}
              </span>
            )}
            <span
              className={`text-xs font-bold truncate ${
                p2Won ? 'text-[#22C55E]' : p2 ? 'text-[#F5F5F5]' : 'text-[#71717A]'
              }`}
            >
              {p2 ? p2.name : 'TBD'}
            </span>
            {p2Won && <Award className="w-3.5 h-3.5 text-[#22C55E] flex-shrink-0" />}
          </div>
          <div className="text-[10px] text-[#A1A1AA] truncate mt-0.5">
            {p2 ? p2.clubName : 'Pending Feeder Match'}
          </div>
        </div>

        {node.p2Score && (
          <span className="text-xs font-mono font-black text-white flex-shrink-0 pl-1">
            {node.p2Score}
          </span>
        )}
      </div>

      {/* Summary & Warnings */}
      {(node.scoreSummary || node.requiresTieBreakApproval || node.requiresAdminReview) && (
        <div className="pt-1 space-y-1">
          {node.requiresTieBreakApproval && (
            <div className="flex items-center gap-1 text-[10px] font-mono text-amber-400">
              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
              <span>Tie-break approval needed to advance</span>
            </div>
          )}
          {node.requiresAdminReview && (
            <div className="flex items-center gap-1 text-[10px] font-mono text-red-400">
              <ShieldAlert className="w-3 h-3 flex-shrink-0" />
              <span>Admin review pending for downstream correction</span>
            </div>
          )}
          {node.scoreSummary && (
            <div className="text-[10px] font-mono text-[#A1A1AA] line-clamp-1">
              {node.scoreSummary}
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      {node.matchId && node.status !== 'bye' && (
        <div className="flex items-center justify-between pt-1 text-[10px] font-condensed font-bold uppercase tracking-wider text-[#FF0000]">
          <span>{onSelectMatchId ? 'Select to Score / Inspect' : 'View Full Match'}</span>
          <ExternalLink className="w-3 h-3" />
        </div>
      )}
    </div>
  );

  if (onSelectMatchId && node.matchId && node.status !== 'bye') {
    return (
      <button
        type="button"
        onClick={() => onSelectMatchId(node.matchId!)}
        className="w-full text-left block"
      >
        {inner}
      </button>
    );
  }

  if (node.matchId && node.status !== 'bye') {
    return (
      <Link to={`/matches/${node.matchId}`} className="block">
        {inner}
      </Link>
    );
  }

  return inner;
};

export const KnockoutBracketViewer: React.FC<KnockoutBracketViewerProps> = ({
  bracket,
  compactPreview = false,
  onSelectMatchId,
  selectedMatchId,
}) => {
  const [mobileRoundIdx, setMobileRoundIdx] = useState(0);
  const safeMobileIdx = Math.min(mobileRoundIdx, Math.max(0, bracket.rounds.length - 1));

  // Column count = all rounds + Champion block
  const totalCols = bracket.rounds.length + 1;

  return (
    <div className="space-y-4">
      {/* Meta & Draw Information Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#121212] border border-[#292929] text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <span className="text-white font-bold">
            {bracket.bracketSize}-Slot Knockout Draw
          </span>
          <span className="text-[#292929]">•</span>
          <span className="text-[#E2E2E2] uppercase">
            Draw: {bracket.drawMode}
          </span>
          <span className="text-[#292929]">•</span>
          <span className="text-[#A1A1AA]">
            {bracket.participantCount} Entrants{bracket.byeCount > 0 ? ` • ${bracket.byeCount} BYE(s)` : ''}
          </span>
        </div>

        <span className="text-[11px] font-mono uppercase tracking-widest text-[#E2E2E2]">
          Managed by <strong className="text-[#FF0000]">SPORTXTREME EVENTS</strong>
        </span>
      </div>

      {/* MOBILE: Interactive Round-by-Round Switcher */}
      <div className="md:hidden space-y-4">
        <div className="flex overflow-x-auto gap-1.5 pb-1">
          {bracket.rounds.map((r, idx) => (
            <button
              key={r.roundName}
              type="button"
              onClick={() => setMobileRoundIdx(idx)}
              className={`px-3 py-2 text-xs font-condensed font-black uppercase tracking-wider whitespace-nowrap border ${
                safeMobileIdx === idx
                  ? 'bg-[#FF0000] border-[#FF0000] text-white'
                  : 'bg-[#171717] border-[#292929] text-[#A1A1AA]'
              }`}
            >
              {r.roundName} ({r.nodes.length})
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {bracket.rounds[safeMobileIdx]?.nodes.map((node) => (
            <BracketNodeCard
              key={node.id}
              node={node}
              isSelected={node.matchId === selectedMatchId}
              onSelectMatchId={onSelectMatchId}
            />
          ))}
        </div>

        {/* Champion Highlight Card on Mobile */}
        <div className="p-5 bg-[#141414] border border-[#22C55E]/50 text-center space-y-2">
          <Trophy className="w-8 h-8 text-[#22C55E] mx-auto" />
          <div className="text-[10px] font-mono uppercase tracking-widest text-[#A1A1AA]">
            Category Champion
          </div>
          {bracket.champion ? (
            <>
              <div className="text-lg font-condensed font-black uppercase text-white">
                {bracket.champion.name}
              </div>
              <div className="text-xs text-[#A1A1AA]">{bracket.champion.clubName}</div>
            </>
          ) : (
            <div className="text-sm text-[#A1A1AA]">Tournament In Progress — Champion Pending</div>
          )}
        </div>
      </div>

      {/* DESKTOP: Horizontally Arranged Progressive Knockout Tree */}
      <div className="hidden md:block bg-[#0D0D0D] border border-[#292929] p-5 overflow-x-auto">
        <div
          className="grid gap-5 items-stretch"
          style={{
            minWidth: `${Math.max(880, totalCols * 265)}px`,
            gridTemplateColumns: `repeat(${totalCols}, minmax(240px, 1fr))`,
          }}
        >
          {bracket.rounds.map((roundGroup) => {
            const nodesToShow = compactPreview && roundGroup.nodes.length > 4
              ? roundGroup.nodes.slice(0, 4)
              : roundGroup.nodes;

            return (
              <div key={roundGroup.roundName} className="flex flex-col">
                <div className="px-3 py-2 mb-4 bg-[#171717] border-l-2 border-[#FF0000] flex items-center justify-between">
                  <span className="text-xs font-condensed font-black uppercase tracking-wider text-white">
                    {roundGroup.roundName}
                  </span>
                  <span className="text-[10px] font-mono text-[#A1A1AA]">
                    {roundGroup.nodes.length} {roundGroup.nodes.length === 1 ? 'TIE' : 'TIES'}
                  </span>
                </div>

                {/* Vertically distribute matches across the round column so feeders align */}
                <div className="flex-1 flex flex-col justify-around gap-4">
                  {nodesToShow.map((node) => (
                    <BracketNodeCard
                      key={node.id}
                      node={node}
                      isSelected={node.matchId === selectedMatchId}
                      onSelectMatchId={onSelectMatchId}
                    />
                  ))}
                  {compactPreview && roundGroup.nodes.length > 4 && (
                    <div className="text-[11px] font-mono text-[#A1A1AA] text-center py-2 bg-[#141414] border border-[#242424]">
                      +{roundGroup.nodes.length - 4} more ties in Full Bracket
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Final Champion Showcase Column */}
          <div className="flex flex-col">
            <div className="px-3 py-2 mb-4 bg-[#171717] border-l-2 border-[#22C55E]">
              <span className="text-xs font-condensed font-black uppercase tracking-wider text-white">
                Champion
              </span>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              <div className="p-6 bg-[#171717] border border-[#22C55E]/50 text-center space-y-3 shadow-[0_0_28px_rgba(34,197,94,0.12)]">
                <Trophy className="w-10 h-10 text-[#22C55E] mx-auto" />
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#A1A1AA]">
                  Tournament Winner
                </div>
                {bracket.champion ? (
                  <>
                    <div className="text-xl font-condensed font-black uppercase text-white leading-tight">
                      {bracket.champion.name}
                    </div>
                    <div className="text-xs text-[#A1A1AA]">{bracket.champion.clubName}</div>
                    <span className="inline-block px-2.5 py-1 bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-[10px] font-mono font-bold uppercase">
                      Confirmed Champion
                    </span>
                  </>
                ) : (
                  <>
                    <div className="text-base font-condensed font-bold uppercase text-[#E2E2E2]">
                      To Be Crowned
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      Awaiting Championship Final Result
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
