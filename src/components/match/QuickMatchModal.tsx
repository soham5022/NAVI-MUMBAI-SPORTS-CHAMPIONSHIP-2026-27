// ============================================================================
// SPORTXTREME EVENTS — Shared On-The-Spot Quick Match Creation Modal
// Used by Master Admin, SPORTXTREME Admin, and Head Umpire / Chief Referee
// ============================================================================

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle, PlayCircle, PlusCircle, Clock } from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { FeaturedService } from '../../services/featured.service';
import { isLiveMode } from '../../config/app-mode';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_VENUES } from '../../data/venues';
import { DEMO_CLUBS } from '../../data/clubs';
import { findDuplicateActiveFixture } from '../../utils/fixtureValidation';

interface QuickMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  canFeature?: boolean;
}

const ROUND_OPTIONS = [
  'On-The-Spot Match',
  'Group Stage',
  'Round of 32',
  'Round of 16',
  'Quarter-Final',
  'Semi-Final',
  'Bronze Medal Match',
  'Championship Final',
];

export const QuickMatchModal: React.FC<QuickMatchModalProps> = ({
  isOpen,
  onClose,
  onNotify,
  canFeature = false,
}) => {
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const players = useChampionshipStore((s) => s.players);
  const teams = useChampionshipStore((s) => s.teams);
  const officials = useChampionshipStore((s) => s.officials);
  const addMatch = useChampionshipStore((s) => s.addMatch);

  const [sportId, setSportId] = useState(DEMO_SPORTS[0]?.id || 'badminton');
  const [categoryId, setCategoryId] = useState('');
  const [round, setRound] = useState('On-The-Spot Match');
  const [venueId, setVenueId] = useState(DEMO_VENUES[0]?.id || 'venue-asa-airoli');
  const [court, setCourt] = useState('Court 1');
  const [startNow, setStartNow] = useState(true);
  const [scheduledDate, setScheduledDate] = useState('');
  const [p1SelectedId, setP1SelectedId] = useState('');
  const [p1Name, setP1Name] = useState('');
  const [p1Club, setP1Club] = useState('asa');
  const [p2SelectedId, setP2SelectedId] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [p2Club, setP2Club] = useState('nmsa');
  const [officialId, setOfficialId] = useState('');
  const [featured, setFeatured] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    matchId: string;
    matchCode: string;
    isLive: boolean;
  } | null>(null);

  const availableCategories = useMemo(
    () => DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sportId),
    [sportId]
  );

  const activeCategory = useMemo(
    () =>
      DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId) || availableCategories[0],
    [categoryId, availableCategories]
  );

  const dropdownOfficials = useMemo(
    () => officials.filter((o) => o.isActive !== false && o.role !== 'super_admin'),
    [officials]
  );

  const resolvedOfficialId = useMemo(() => {
    if (officialId && dropdownOfficials.some((o) => o.id === officialId)) {
      return officialId;
    }
    return dropdownOfficials[0]?.id || '';
  }, [officialId, dropdownOfficials]);

  // Registered roster options for the active sport/category (players + teams)
  const registeredEntries = useMemo(() => {
    const catId = activeCategory?.id;
    const catTeams = teams.filter(
      (t) => t.sportId === sportId && (!catId || t.categoryId === catId)
    );
    const catPlayers = players.filter(
      (p) =>
        (!p.registeredSportIds.length || p.registeredSportIds.includes(sportId)) &&
        (!catId ||
          !p.registeredCategoryIds.length ||
          p.registeredCategoryIds.includes(catId))
    );

    const list: Array<{ id: string; label: string; name: string; clubId: string; isTeam: boolean }> =
      [];
    for (const t of catTeams) {
      list.push({
        id: t.id,
        label: `[Team] ${t.name} (${t.clubId.toUpperCase()})`,
        name: t.name,
        clubId: t.clubId,
        isTeam: true,
      });
    }
    for (const p of catPlayers) {
      list.push({
        id: p.id,
        label: `${p.fullName} (${p.clubId.toUpperCase()})`,
        name: p.fullName,
        clubId: p.clubId,
        isTeam: false,
      });
    }
    return list;
  }, [players, teams, sportId, activeCategory]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setCreatedResult(null);
    setErrorMsg(null);
    setP1SelectedId('');
    setP1Name('');
    setP2SelectedId('');
    setP2Name('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cat = activeCategory;
    const sport = DEMO_SPORTS.find((s) => s.id === sportId);
    const resolvedP1Name = p1Name.trim();
    const resolvedP2Name = p2Name.trim();

    if (!resolvedP1Name || !resolvedP2Name) {
      setErrorMsg('Both Participant 1 and Participant 2 are required.');
      return;
    }
    if (resolvedP1Name.toLowerCase() === resolvedP2Name.toLowerCase()) {
      setErrorMsg('Participant 1 and Participant 2 must be different.');
      return;
    }

    const dup = findDuplicateActiveFixture(
      matches,
      cat?.id || 'cat-badm-01',
      resolvedP1Name,
      resolvedP2Name
    );
    if (dup) {
      setErrorMsg(
        `Duplicate active fixture blocked: ${dup.matchNumber} (${dup.status}) already pairs these participants in this category.`
      );
      return;
    }

    const p1Id = p1SelectedId || `ply-${Date.now()}-1`;
    const p2Id = p2SelectedId || `ply-${Date.now()}-2`;
    const isTeamOrDoubles =
      sportId === 'football' ||
      sportId.includes('cricket') ||
      cat?.type === 'team' ||
      cat?.type === 'doubles';
    const matchNumber = `M-${sport?.code || 'SPT'}-${Math.floor(10 + Math.random() * 90)}`;
    const initialScoreState = ScoringEngine.getInitialState(sportId, { p1Id, p2Id });
    const resolvedScheduledIso =
      !startNow && scheduledDate
        ? new Date(scheduledDate).toISOString()
        : new Date().toISOString();

    if (isLiveMode()) {
      setSubmitting(true);
      try {
        const created = await SupabaseDataService.createMatchLive({
          matchNumber,
          sportId,
          categoryId: cat?.id || 'cat-badm-01',
          round,
          venueId,
          courtNumber: court.trim() || 'Court 1',
          scheduledTime: !startNow && scheduledDate ? scheduledDate : undefined,
          scoringType: sport?.scoringType || sportId,
          participant1: {
            id: p1Id,
            name: resolvedP1Name,
            clubId: p1Club,
            isTeam: isTeamOrDoubles,
          },
          participant2: {
            id: p2Id,
            name: resolvedP2Name,
            clubId: p2Club,
            isTeam: isTeamOrDoubles,
          },
          initialScoreState,
          assignedOfficialId: resolvedOfficialId || undefined,
          startNow,
        });

        if (canFeature && featured) {
          await FeaturedService.featureMatch(created.matchId);
        }

        setCreatedResult({
          matchId: created.matchId,
          matchCode: created.matchCode,
          isLive: startNow,
        });
        onNotify(
          startNow
            ? `Created & started LIVE match ${created.matchCode} in PostgreSQL.`
            : `Scheduled match ${created.matchCode} in PostgreSQL.`,
          'success'
        );
      } catch (err: any) {
        const msg = err?.message || 'Failed to create match in Supabase PostgreSQL.';
        setErrorMsg(msg);
        onNotify(msg, 'error');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Demo Mode
    const newMatchId = `mat-${sportId}-${Date.now().toString().slice(-4)}`;
    addMatch({
      id: newMatchId,
      matchNumber,
      sportId,
      categoryId: cat?.id || 'cat-gen',
      round,
      venueId,
      courtCourtNumber: court.trim() || 'Court 1',
      scheduledTime: resolvedScheduledIso,
      status: startNow ? 'live' : 'upcoming',
      isFeatured: canFeature ? featured : false,
      featuredRank: canFeature && featured ? 1 : null,
      assignedOfficialId: resolvedOfficialId,
      participant1: {
        id: p1Id,
        name: resolvedP1Name,
        shortName: resolvedP1Name.split(' ')[0] || 'P1',
        clubId: p1Club,
        isTeam: isTeamOrDoubles,
      },
      participant2: {
        id: p2Id,
        name: resolvedP2Name,
        shortName: resolvedP2Name.split(' ')[0] || 'P2',
        clubId: p2Club,
        isTeam: isTeamOrDoubles,
      },
      score: {
        type: sport?.type || 'racquet',
        summaryText: startNow ? `Live • ${court || 'Court 1'}` : `Scheduled • ${court || 'Court 1'}`,
      },
      scoreState: initialScoreState,
      scoreHistory: [],
      lastUpdated: startNow ? 'Started just now' : 'Created just now',
    });

    setCreatedResult({ matchId: newMatchId, matchCode: matchNumber, isLive: startNow });
    onNotify(
      startNow ? `Started LIVE match ${matchNumber}.` : `Created scheduled match ${matchNumber}.`,
      'success'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#111111] border border-[#2D2D2D] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between border-b border-[#242424] pb-3 gap-3">
          <div>
            <h3 className="text-xl font-condensed font-black uppercase text-white">
              + QUICK CREATE MATCH
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              On-the-spot match creation — start live scoring immediately or optionally schedule for later.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="text-[#A1A1AA] hover:text-white text-lg px-2 py-1"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {createdResult ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle className="w-10 h-10 text-green-400 mx-auto" />
            <div>
              <h4 className="text-lg font-black uppercase text-white">
                {createdResult.isLive ? 'Match Live & Ready for Scoring!' : 'Match Created!'}
              </h4>
              <p className="text-xs font-mono text-[#A1A1AA] mt-1">
                Match Code: <strong className="text-white">{createdResult.matchCode}</strong>
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = `/officials/matches/${createdResult.matchId}`;
                  resetAndClose();
                  navigate(target);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-[#FF0000] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider"
              >
                <PlayCircle className="w-4 h-4" />
                Open Live Scoring Console
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="px-5 py-3 min-h-[44px] bg-[#1D1D1D] border border-[#333333] text-[#E2E2E2] text-xs font-bold uppercase"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-red-950/80 border border-red-600 text-red-200 font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#FF0000] flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Start Now vs Schedule Later Toggle */}
            <div className="grid grid-cols-2 gap-2 bg-[#0A0A0A] p-1.5 border border-[#262626]">
              <button
                type="button"
                onClick={() => setStartNow(true)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] font-black uppercase tracking-wider transition-colors ${
                  startNow
                    ? 'bg-[#FF0000] text-white'
                    : 'bg-transparent text-[#A1A1AA] hover:text-white'
                }`}
              >
                <PlayCircle className="w-4 h-4" />
                <span>Start Now (Live)</span>
              </button>
              <button
                type="button"
                onClick={() => setStartNow(false)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] font-black uppercase tracking-wider transition-colors ${
                  !startNow
                    ? 'bg-[#262626] text-white border border-[#444]'
                    : 'bg-transparent text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Schedule Later</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Sport</label>
                <select
                  value={sportId}
                  onChange={(e) => {
                    const nextSport = e.target.value;
                    setSportId(nextSport);
                    const firstCat = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === nextSport);
                    setCategoryId(firstCat?.id || '');
                  }}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                  required
                >
                  {DEMO_SPORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  Category {activeCategory?.type ? `(${activeCategory.type})` : ''}
                </label>
                <select
                  value={activeCategory?.id || ''}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                  required
                >
                  {availableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Participant 1 */}
              <div className="space-y-2 p-3 bg-[#0D0D0D] border border-[#222222]">
                <label className="font-bold text-[#A1A1AA] uppercase block">
                  Participant / Pair / Team 1
                </label>
                {registeredEntries.length > 0 && (
                  <select
                    value={p1SelectedId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setP1SelectedId(val);
                      const found = registeredEntries.find((r) => r.id === val);
                      if (found) {
                        setP1Name(found.name);
                        setP1Club(found.clubId);
                      }
                    }}
                    className="w-full bg-[#171717] border border-[#292929] px-2.5 py-2 text-white"
                  >
                    <option value="">-- Select Registered or Type Below --</option>
                    {registeredEntries.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  placeholder={
                    activeCategory?.type === 'doubles'
                      ? 'Doubles Pair 1 (e.g. Player A / Player B)'
                      : activeCategory?.type === 'team'
                      ? 'Team 1 Name'
                      : 'Participant 1 Name'
                  }
                  value={p1Name}
                  onChange={(e) => {
                    setP1Name(e.target.value);
                    if (p1SelectedId) setP1SelectedId('');
                  }}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  required
                />
                <select
                  value={p1Club}
                  onChange={(e) => setP1Club(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-1.5 text-white"
                >
                  {DEMO_CLUBS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Participant 2 */}
              <div className="space-y-2 p-3 bg-[#0D0D0D] border border-[#222222]">
                <label className="font-bold text-[#A1A1AA] uppercase block">
                  Participant / Pair / Team 2
                </label>
                {registeredEntries.length > 0 && (
                  <select
                    value={p2SelectedId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setP2SelectedId(val);
                      const found = registeredEntries.find((r) => r.id === val);
                      if (found) {
                        setP2Name(found.name);
                        setP2Club(found.clubId);
                      }
                    }}
                    className="w-full bg-[#171717] border border-[#292929] px-2.5 py-2 text-white"
                  >
                    <option value="">-- Select Registered or Type Below --</option>
                    {registeredEntries.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  placeholder={
                    activeCategory?.type === 'doubles'
                      ? 'Doubles Pair 2 (e.g. Player C / Player D)'
                      : activeCategory?.type === 'team'
                      ? 'Team 2 Name'
                      : 'Participant 2 Name'
                  }
                  value={p2Name}
                  onChange={(e) => {
                    setP2Name(e.target.value);
                    if (p2SelectedId) setP2SelectedId('');
                  }}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2 text-white"
                  required
                />
                <select
                  value={p2Club}
                  onChange={(e) => setP2Club(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-1.5 text-white"
                >
                  {DEMO_CLUBS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Venue</label>
                <select
                  value={venueId}
                  onChange={(e) => setVenueId(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                >
                  {DEMO_VENUES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  Court / Ground / Table
                </label>
                <input
                  type="text"
                  value={court}
                  onChange={(e) => setCourt(e.target.value)}
                  placeholder="Court 1 / Ground A"
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  Assign Umpire
                </label>
                <select
                  value={resolvedOfficialId}
                  onChange={(e) => setOfficialId(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                >
                  {dropdownOfficials.length === 0 && (
                    <option value="">No Active Umpires Provisioned (Create Unassigned)</option>
                  )}
                  {dropdownOfficials.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} ({o.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  Tournament Round
                </label>
                <select
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                >
                  {ROUND_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {!startNow && (
                <div className="sm:col-span-2">
                  <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                    Scheduled Date &amp; Time (Optional — defaults to now if blank)
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                  />
                </div>
              )}

              {canFeature && (
                <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                  <input
                    id="quick-featured"
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#FF0000]"
                  />
                  <label htmlFor="quick-featured" className="text-[#E2E2E2] font-bold">
                    Feature match in LIVE NOW spotlight
                  </label>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-[#242424]">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2.5 min-h-[44px] bg-[#1F1F1F] text-[#A1A1AA] font-bold uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 disabled:opacity-60 text-white font-black uppercase tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                {submitting
                  ? 'Saving to PostgreSQL...'
                  : startNow
                  ? 'Create & Start Live Match'
                  : 'Create & Assign Match'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
