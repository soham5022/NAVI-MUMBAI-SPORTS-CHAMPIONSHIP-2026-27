// ============================================================================
// SPORTXTREME EVENTS — Master Admin: Matches, Brackets, Featured & Umpires
// ============================================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, GitBranch, Calendar, XCircle, PlayCircle, PlusCircle, Link2 } from 'lucide-react';
import { useChampionshipStore } from '../../../store/useChampionshipStore';
import { FeaturedService } from '../../../services/featured.service';
import { SupabaseDataService } from '../../../services/supabaseData.service';
import { isLiveMode } from '../../../config/app-mode';
import { getCategoryRoster } from '../../../data/brackets';
import { generateKnockoutBracket } from '../../../features/knockout/knockout-engine';
import { DEMO_SPORTS } from '../../../data/sports';
import { DEMO_CLUBS } from '../../../data/clubs';
import { DEMO_EVENT_CATEGORIES } from '../../../data/events';
import { DEMO_VENUES } from '../../../data/venues';
import { DrawMode } from '../../../features/knockout/knockout-engine';
import { isMatchAwaitingNextRound } from '../../../utils/fixtureValidation';
import {
  combineIstDateAndTimeToUtcIso,
  formatChampionshipDate,
  formatChampionshipDateTime,
  formatTime24To12h,
  isoDateToDdMmYyyy,
  isoToIstTimeInput,
  parseChampionshipDateToIsoDate,
} from '../../../utils/championshipDateTime';
import { getEligibleOfficialsForMatch } from '../../../utils/officialEligibility';

interface AdminMatchesPanelProps {
  onOpenWizard: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  allowedSportIds?: string[];
}

export const AdminMatchesPanel: React.FC<AdminMatchesPanelProps> = ({
  onOpenWizard,
  onNotify,
  allowedSportIds,
}) => {
  const matches = useChampionshipStore((s) => s.matches);
  const officials = useChampionshipStore((s) => s.officials);
  const generateCategoryBracket = useChampionshipStore((s) => s.generateCategoryBracket);
  const assignOfficialToMatch = useChampionshipStore((s) => s.assignOfficialToMatch);
  const rescheduleMatch = useChampionshipStore((s) => s.rescheduleMatch);
  const cancelMatch = useChampionshipStore((s) => s.cancelMatch);
  const linkMatchToBracket = useChampionshipStore((s) => s.linkMatchToBracket);

  // Bracket Generator State
  const [brkSportId, setBrkSportId] = useState('badminton');
  const [brkCategoryId, setBrkCategoryId] = useState('cat-badm-01');
  const [brkDrawMode, setBrkDrawMode] = useState<DrawMode>('seeded');
  const [brkCount, setBrkCount] = useState(8);

  // Filter State
  const [sportFilter, setSportFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Reschedule Modal Row State (separate Date & Time in Asia/Kolkata; no hardcoded Dec 2026 default)
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDateDisplay, setNewDateDisplay] = useState('');
  const [newTimeInput, setNewTimeInput] = useState('');
  const [newVenue, setNewVenue] = useState(DEMO_VENUES[0]?.id || 'venue-asa-airoli');
  const [newCourt, setNewCourt] = useState('Court 1');

  // Link to Bracket Inline State
  const [linkMatchId, setLinkMatchId] = useState<string | null>(null);
  const [linkNodeId, setLinkNodeId] = useState('');
  const [linkNextMatchId, setLinkNextMatchId] = useState('');
  const [linkNextSlot, setLinkNextSlot] = useState<1 | 2>(1);

  const allowedSports = allowedSportIds
    ? DEMO_SPORTS.filter((s) => allowedSportIds.includes(s.id))
    : DEMO_SPORTS;
  const effectiveBrkSportId = allowedSports.some((s) => s.id === brkSportId)
    ? brkSportId
    : allowedSports[0]?.id || '';
  const effectiveBrkCategoryId =
    DEMO_EVENT_CATEGORIES.some(
      (c) => c.id === brkCategoryId && c.sportId === effectiveBrkSportId
    )
      ? brkCategoryId
      : DEMO_EVENT_CATEGORIES.find((c) => c.sportId === effectiveBrkSportId)?.id || '';

  const bracketCats = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === effectiveBrkSportId);
  const scopedMatches = allowedSportIds
    ? matches.filter((m) => allowedSportIds.includes(m.sportId))
    : matches;

  const filteredMatches = scopedMatches.filter((m) => {
    const sportOk = sportFilter === 'all' || m.sportId === sportFilter;
    const statusOk =
      statusFilter === 'all' ||
      (statusFilter === 'featured' ? Boolean(m.isFeatured) : m.status === statusFilter);
    return sportOk && statusOk;
  });

  const handleGenerateDraw = async () => {
    if (allowedSportIds && (!effectiveBrkSportId || !allowedSportIds.includes(effectiveBrkSportId))) {
      onNotify('Unauthorized: You can only generate brackets for your assigned sports.', 'error');
      return;
    }
    const catName =
      DEMO_EVENT_CATEGORIES.find((c) => c.id === effectiveBrkCategoryId)?.name || effectiveBrkCategoryId;

    if (isLiveMode()) {
      try {
        const players = useChampionshipStore
          .getState()
          .players.filter((p) => p.registeredCategoryIds.includes(effectiveBrkCategoryId));
        if (players.length < 2) {
          onNotify(
            `At least 2 registered players in ${catName} are required to generate a Live bracket. You can still create matches on-the-spot without a bracket.`
          );
          return;
        }
        const sport = DEMO_SPORTS.find((s) => s.id === effectiveBrkSportId);
        const roster = players.slice(0, brkCount).map((p, idx) => ({
          id: p.id,
          name: p.displayName || p.fullName,
          clubId: p.clubId,
          clubName: DEMO_CLUBS.find((c) => c.id === p.clubId)?.name || p.clubId.toUpperCase(),
          seed: idx + 1,
          isTeam: false,
        }));
        const newBracket = generateKnockoutBracket({
          sportId: effectiveBrkSportId,
          categoryId: effectiveBrkCategoryId,
          sportCode: sport?.code,
          participants: roster,
          drawMode: brkDrawMode,
          isDemo: false,
        });
        await SupabaseDataService.upsertKnockoutBracketLive({
          sportId: effectiveBrkSportId,
          categoryId: effectiveBrkCategoryId,
          drawMode: brkDrawMode,
          bracket: newBracket,
        });
        onNotify(`Persisted ${brkDrawMode.toUpperCase()} knockout bracket for ${catName} in PostgreSQL.`);
      } catch (err: any) {
        onNotify(err?.message || 'Failed to persist knockout bracket to PostgreSQL.');
      }
      return;
    }

    generateCategoryBracket({
      sportId: effectiveBrkSportId,
      categoryId: effectiveBrkCategoryId,
      participantCount: brkCount,
      drawMode: brkDrawMode,
    });
    onNotify(`Generated ${brkDrawMode.toUpperCase()} knockout bracket for ${catName}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-condensed font-black uppercase text-white">
            Match Operations, Knockout Brackets &amp; Featured Live Showcase
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Generate category knockout draws, assign umpires, highlight Featured Live Matches, reschedule times, or cancel fixtures.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenWizard}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
        >
          <PlusCircle className="w-4 h-4" />
          + QUICK CREATE MATCH
        </button>
      </div>

      {/* Category Knockout Generator */}
      <div className="bg-[#0F0F0F] border border-[#292929] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-black uppercase text-white">
          <GitBranch className="w-4 h-4 text-[#FF0000]" />
          <span>Generate Category Knockout Bracket</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <select
            value={effectiveBrkSportId}
            onChange={(e) => {
              setBrkSportId(e.target.value);
              const first = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === e.target.value);
              setBrkCategoryId(first?.id || '');
            }}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          >
            {allowedSports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={effectiveBrkCategoryId}
            onChange={(e) => setBrkCategoryId(e.target.value)}
            className="lg:col-span-2 bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          >
            {bracketCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={brkDrawMode}
            onChange={(e) => setBrkDrawMode(e.target.value as DrawMode)}
            className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
          >
            <option value="seeded">Seeded Draw</option>
            <option value="random">Random Draw</option>
            <option value="manual">Manual Slot Draw</option>
          </select>

          <div className="flex gap-2">
            <select
              value={brkCount}
              onChange={(e) => setBrkCount(Number(e.target.value))}
              className="bg-[#080808] border border-[#303030] px-2 py-2 text-white"
            >
              <option value={4}>4 Teams/Players</option>
              <option value={8}>8 Teams/Players</option>
              <option value={16}>16 Teams/Players</option>
            </select>
            <button
              type="button"
              onClick={handleGenerateDraw}
              className="flex-1 bg-[#FF0000] hover:bg-red-700 text-white font-black uppercase px-3 py-2"
            >
              Generate
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 text-xs">
        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          className="bg-[#0F0F0F] border border-[#2F2F2F] px-3 py-2 text-white"
        >
          <option value="all">All Authorized Sports ({scopedMatches.length})</option>
          {allowedSports.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#0F0F0F] border border-[#2F2F2F] px-3 py-2 text-white"
        >
          <option value="all">All Statuses</option>
          <option value="live">Live Only</option>
          <option value="featured">Featured Only</option>
          <option value="upcoming">Upcoming</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Reschedule Quick Box */}
      {rescheduleId && (
        <div className="bg-[#121212] border border-[#FF0000]/50 p-4 space-y-3 text-xs">
          <div className="font-black uppercase text-white">
            Reschedule Match {matches.find((m) => m.id === rescheduleId)?.matchNumber || rescheduleId}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-[#A1A1AA] block mb-1">
                Match Date (DD/MM/YYYY)
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="DD/MM/YYYY"
                  value={newDateDisplay}
                  onChange={(e) => setNewDateDisplay(e.target.value)}
                  className="w-full bg-[#080808] border border-[#303030] pl-3 pr-10 py-2 text-white font-mono"
                />
                <div className="absolute right-1 top-1 bottom-1 w-8 bg-[#1A1A1A] border border-[#303030] flex items-center justify-center cursor-pointer">
                  <Calendar className="w-3.5 h-3.5 text-[#FF0000] pointer-events-none" />
                  <input
                    type="date"
                    aria-label="Reschedule Date Picker"
                    value={parseChampionshipDateToIsoDate(newDateDisplay) || ''}
                    onChange={(e) => {
                      if (e.target.value) setNewDateDisplay(isoDateToDdMmYyyy(e.target.value));
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-[#A1A1AA] block mb-1">
                Match Time (IST • {newTimeInput ? formatTime24To12h(newTimeInput) : '12h AM/PM'})
              </label>
              <input
                type="time"
                aria-label="Reschedule Time Picker"
                value={newTimeInput}
                onChange={(e) => setNewTimeInput(e.target.value)}
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-[#A1A1AA] block mb-1">Venue</label>
              <select
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              >
                {DEMO_VENUES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-[#A1A1AA] block mb-1">
                Court / Pitch
              </label>
              <input
                type="text"
                value={newCourt}
                onChange={(e) => setNewCourt(e.target.value)}
                placeholder="Court / Pitch"
                className="w-full bg-[#080808] border border-[#303030] px-3 py-2 text-white"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                const combined = combineIstDateAndTimeToUtcIso(newDateDisplay, newTimeInput);
                if (!combined.ok) {
                  onNotify(combined.error, 'error');
                  return;
                }
                if (isLiveMode()) {
                  try {
                    await SupabaseDataService.rescheduleOrCancelMatchLive({
                      matchId: rescheduleId,
                      action: 'reschedule',
                      scheduledStart: combined.utcIso,
                      venueId: newVenue,
                      courtNumber: newCourt,
                    });
                    onNotify(
                      `Rescheduled match to ${combined.istDateDisplay} • ${combined.istTimeDisplay} in PostgreSQL.`,
                      'success'
                    );
                    setRescheduleId(null);
                  } catch (err: any) {
                    onNotify(err?.message || 'Failed to reschedule match.', 'error');
                  }
                  return;
                }
                rescheduleMatch(rescheduleId, combined.utcIso, newVenue, newCourt);
                onNotify(
                  `Rescheduled match to ${combined.istDateDisplay} • ${combined.istTimeDisplay}.`,
                  'success'
                );
                setRescheduleId(null);
              }}
              className="px-4 py-2 bg-[#FF0000] text-white font-bold uppercase"
            >
              Confirm Reschedule
            </button>
            <button
              type="button"
              onClick={() => setRescheduleId(null)}
              className="px-4 py-2 bg-[#1D1D1D] text-[#A1A1AA] font-bold uppercase"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Link Match to Bracket Inline Drawer */}
      {linkMatchId && (
        <div className="bg-[#121212] border border-[#FF0000] p-4 space-y-3 text-xs">
          <div className="font-bold text-white uppercase">
            Link Match to Approved Knockout Bracket
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={linkNodeId}
              onChange={(e) => setLinkNodeId(e.target.value)}
              placeholder="Bracket Node ID (optional, e.g. QF-1)"
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            />
            <select
              value={linkNextMatchId}
              onChange={(e) => setLinkNextMatchId(e.target.value)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              <option value="">No Next-Round Match Linked</option>
              {matches
                .filter((m) => m.id !== linkMatchId && m.status !== 'cancelled')
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.matchNumber} • {m.round} ({m.participant1.name} vs {m.participant2.name})
                  </option>
                ))}
            </select>
            <select
              value={linkNextSlot}
              onChange={(e) => setLinkNextSlot(Number(e.target.value) === 2 ? 2 : 1)}
              className="bg-[#080808] border border-[#303030] px-3 py-2 text-white"
            >
              <option value={1}>Advance Winner to Slot 1</option>
              <option value={2}>Advance Winner to Slot 2</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                if (isLiveMode()) {
                  try {
                    await SupabaseDataService.linkMatchToBracketLive({
                      matchId: linkMatchId,
                      bracketNodeId: linkNodeId || undefined,
                      nextMatchId: linkNextMatchId || undefined,
                      nextMatchSlot: linkNextMatchId ? linkNextSlot : undefined,
                    });
                    onNotify('Linked match to bracket in PostgreSQL.');
                    setLinkMatchId(null);
                  } catch (err: any) {
                    onNotify(err?.message || 'Failed to link match to bracket.');
                  }
                  return;
                }
                linkMatchToBracket(
                  linkMatchId,
                  linkNodeId || undefined,
                  linkNextMatchId || undefined,
                  linkNextMatchId ? (linkNextSlot === 2 ? 'p2' : 'p1') : undefined
                );
                onNotify('Linked match to bracket.');
                setLinkMatchId(null);
              }}
              className="px-4 py-2 bg-[#FF0000] text-white font-bold uppercase"
            >
              Save Bracket Link
            </button>
            <button
              type="button"
              onClick={() => setLinkMatchId(null)}
              className="px-4 py-2 bg-[#1D1D1D] text-[#A1A1AA] font-bold uppercase"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Matches Operations Table */}
      <div className="bg-[#0F0F0F] border border-[#292929] overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#242424] text-[#71717A] font-mono uppercase bg-[#0B0B0B]">
              <th className="py-3 px-4">Match</th>
              <th className="py-3 px-3">Competitors</th>
              <th className="py-3 px-3">Featured</th>
              <th className="py-3 px-3">Assigned Umpire</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C1C1C]">
            {filteredMatches.slice(0, 60).map((match) => {
              const catName =
                DEMO_EVENT_CATEGORIES.find((c) => c.id === match.categoryId)?.name ||
                match.categoryId;
              const eligibleMatchOfficials = getEligibleOfficialsForMatch(
                officials,
                match.sportId,
                match.categoryId
              );
              const assignedStillInList = eligibleMatchOfficials.some(
                (o) => o.id === match.assignedOfficialId
              );
              const assignedFallbackOfficial =
                match.assignedOfficialId && !assignedStillInList
                  ? officials.find((o) => o.id === match.assignedOfficialId)
                  : undefined;

              return (
                <tr key={match.id} className="hover:bg-[#141414]">
                  <td className="py-3 px-4">
                    <div className="font-mono font-bold text-white">{match.matchNumber}</div>
                    <div className="text-[11px] text-[#FF0000] uppercase">{match.sportId}</div>
                    <div className="text-[11px] text-[#71717A]">{catName}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-white">
                      {match.participant1.name} vs {match.participant2.name}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      {match.round} • {match.courtCourtNumber || match.venueId}
                    </div>
                    <div className="text-[10px] font-mono text-[#71717A]">
                      {formatChampionshipDateTime(match.scheduledTime)}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    {match.status === 'live' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            if (match.isFeatured || match.featuredRank != null) {
                              await FeaturedService.removeFeaturedMatch(match.id);
                              onNotify(`Removed ${match.matchNumber} from Featured.`);
                            } else {
                              const res = await FeaturedService.featureMatch(match.id);
                              onNotify(res.message);
                            }
                          } catch (err: any) {
                            onNotify(err?.message || 'Unable to update featured status.');
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[11px] font-mono font-bold uppercase ${
                          match.isFeatured
                            ? 'bg-amber-950/60 border-amber-500 text-amber-300'
                            : 'bg-[#191919] border-[#303030] text-[#71717A]'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        {match.isFeatured ? `Priority ${match.featuredRank ?? ''}` : 'Feature'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono text-[#52525B]">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <select
                      aria-label={`Assign umpire for ${match.matchNumber}`}
                      value={match.assignedOfficialId}
                      onChange={async (e) => {
                        const officialId = e.target.value;
                        if (!officialId) return;
                        if (isLiveMode()) {
                          try {
                            await SupabaseDataService.assignUmpireLive(match.id, officialId);
                            onNotify(`Assigned official for ${match.matchNumber} in PostgreSQL.`, 'success');
                          } catch (err: any) {
                            onNotify(err?.message || 'Failed to assign official.', 'error');
                          }
                          return;
                        }
                        assignOfficialToMatch(match.id, officialId);
                        onNotify(`Assigned official for ${match.matchNumber}.`, 'success');
                      }}
                      className="bg-[#080808] border border-[#303030] px-2 py-1 text-white max-w-[190px]"
                    >
                      {!match.assignedOfficialId && (
                        <option value="">
                          Admin Managed (Optional Umpire)
                        </option>
                      )}
                      {assignedFallbackOfficial && (
                        <option value={assignedFallbackOfficial.id} disabled>
                          {assignedFallbackOfficial.name} (Ineligible / Inactive)
                        </option>
                      )}
                      {eligibleMatchOfficials.map((off) => (
                        <option key={off.id} value={off.id}>
                          {off.name}
                        </option>
                      ))}
                    </select>
                    {!match.assignedOfficialId && (
                      <div className="mt-1 text-[10px] font-mono text-amber-300 font-bold uppercase">
                        Admin Managed
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono uppercase font-bold ${
                        match.status === 'live'
                          ? 'bg-[#FF0000] text-white'
                          : match.status === 'completed' || match.status === 'walkover'
                          ? 'bg-green-950 text-green-300 border border-green-800'
                          : match.status === 'cancelled'
                          ? 'bg-red-950 text-red-300 border border-red-800'
                          : 'bg-[#1F1F1F] text-[#E2E2E2]'
                      }`}
                    >
                      {match.status}
                    </span>
                    {isMatchAwaitingNextRound(match) && (
                      <div className="mt-1 text-[10px] font-mono text-amber-400">
                        Awaiting Next-Round Fixture
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <Link
                      to={`/officials/matches/${match.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-white"
                    >
                      <PlayCircle className="w-3 h-3 text-[#FF0000]" />
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleId(match.id);
                        setNewDateDisplay(
                          match.scheduledTime ? formatChampionshipDate(match.scheduledTime) : ''
                        );
                        setNewTimeInput(
                          match.scheduledTime ? isoToIstTimeInput(match.scheduledTime) : ''
                        );
                        setNewVenue(match.venueId || DEMO_VENUES[0]?.id || 'venue-asa-airoli');
                        setNewCourt(match.courtCourtNumber || 'Court 1');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-[#E2E2E2]"
                    >
                      <Calendar className="w-3 h-3" />
                      Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLinkMatchId(match.id);
                        setLinkNodeId(match.bracketNodeId || '');
                        setLinkNextMatchId(match.nextMatchId || '');
                        setLinkNextSlot(match.nextMatchSlot === 'p2' ? 2 : 1);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1B1B1B] hover:bg-[#262626] border border-[#333333] text-[#E2E2E2]"
                    >
                      <Link2 className="w-3 h-3" />
                      Bracket
                    </button>
                    {match.status !== 'completed' && match.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (isLiveMode()) {
                            try {
                              await SupabaseDataService.rescheduleOrCancelMatchLive({
                                matchId: match.id,
                                action: 'cancel',
                                reason: 'Cancelled by Master Admin',
                              });
                              onNotify(`Cancelled ${match.matchNumber} in PostgreSQL.`);
                            } catch (err: any) {
                              onNotify(err?.message || 'Failed to cancel match.');
                            }
                            return;
                          }
                          cancelMatch(match.id, 'Cancelled by Master Admin');
                          onNotify(`Match ${match.matchNumber} cancelled.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-200"
                      >
                        <XCircle className="w-3 h-3" />
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
