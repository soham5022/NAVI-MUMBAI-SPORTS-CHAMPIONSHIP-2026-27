// ============================================================================
// SPORTXTREME EVENTS — Shared On-The-Spot & Scheduled Match Creation Modal
// Used by Master Admin, SPORTXTREME Admin, and Head Umpire / Chief Referee
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  PlayCircle,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useChampionshipStore } from '../../store/useChampionshipStore';
import { ScoringEngine } from '../../features/scoring/engine/scoring-engine';
import { SupabaseDataService } from '../../services/supabaseData.service';
import { AuthService, OfficialUser, isChampionshipAdmin } from '../../services/auth.service';
import { FeaturedService } from '../../services/featured.service';
import { isLiveMode } from '../../config/app-mode';
import { DEMO_SPORTS } from '../../data/sports';
import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { DEMO_VENUES } from '../../data/venues';
import { DEMO_CLUBS } from '../../data/clubs';
import { findDuplicateActiveFixture } from '../../utils/fixtureValidation';
import {
  combineIstDateAndTimeToUtcIso,
  formatChampionshipDate,
  formatChampionshipTime,
  formatTime24To12h,
  getCurrentIstDisplayDate,
  getCurrentIstTimeInput,
  isoDateToDdMmYyyy,
  parseChampionshipDateToIsoDate,
} from '../../utils/championshipDateTime';
import { getEligibleOfficialsForMatch } from '../../utils/officialEligibility';

interface QuickMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  canFeature?: boolean;
  allowedSportIds?: string[];
}

interface CreatedMatchSummary {
  matchId: string;
  matchCode: string;
  sportId: string;
  sportName: string;
  categoryId: string;
  categoryName: string;
  participantsLabel: string;
  assignedOfficialId: string;
  assignedUmpireName: string;
  scoringMode: 'umpire' | 'admin_direct';
  matchDateDisplay: string;
  matchTimeDisplay: string;
  statusLabel: string;
  isLive: boolean;
  assignmentId?: string;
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
  allowedSportIds,
}) => {
  const allowedSports = useMemo(
    () =>
      allowedSportIds
        ? DEMO_SPORTS.filter((s) => allowedSportIds.includes(s.id))
        : DEMO_SPORTS,
    [allowedSportIds]
  );
  const navigate = useNavigate();
  const matches = useChampionshipStore((s) => s.matches);
  const players = useChampionshipStore((s) => s.players);
  const teams = useChampionshipStore((s) => s.teams);
  const officials = useChampionshipStore((s) => s.officials);
  const addMatch = useChampionshipStore((s) => s.addMatch);

  const [currentUser, setCurrentUser] = useState<OfficialUser | null>(() =>
    AuthService.getCurrentOfficial()
  );
  const canAdminDirect = isChampionshipAdmin(currentUser);
  const [scoringMode, setScoringMode] = useState<'umpire' | 'admin_direct'>(() =>
    isChampionshipAdmin(AuthService.getCurrentOfficial()) ? 'admin_direct' : 'umpire'
  );
  const [sportId, setSportId] = useState(DEMO_SPORTS[0]?.id || 'badminton');
  const [categoryId, setCategoryId] = useState('');
  const [round, setRound] = useState('On-The-Spot Match');
  const [venueId, setVenueId] = useState(DEMO_VENUES[0]?.id || 'venue-asa-airoli');
  const [court, setCourt] = useState('Court 1');
  const [startNow, setStartNow] = useState(true);
  const [matchDateDisplay, setMatchDateDisplay] = useState('');
  const [matchTime, setMatchTime] = useState('');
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
  const [loadingOfficials, setLoadingOfficials] = useState(false);
  const [createdResult, setCreatedResult] = useState<CreatedMatchSummary | null>(null);

  useEffect(() => {
    return AuthService.subscribeAuth((next) => setCurrentUser(next));
  }, []);

  useEffect(() => {
    if (!canAdminDirect) {
      setScoringMode('umpire');
    }
  }, [canAdminDirect]);

  useEffect(() => {
    if (isOpen) {
      setScoringMode(isChampionshipAdmin(AuthService.getCurrentOfficial()) ? 'admin_direct' : 'umpire');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (allowedSports.length > 0 && !allowedSports.some((s) => s.id === sportId)) {
      const nextSport = allowedSports[0].id;
      const firstCat = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === nextSport);
      setSportId(nextSport);
      setCategoryId(firstCat?.id || '');
      setOfficialId('');
    }
  }, [isOpen, allowedSports, sportId]);

  useEffect(() => {
    if (!isOpen || !isLiveMode()) return;
    let active = true;
    setLoadingOfficials(true);
    const hasEventMap = Object.keys(useChampionshipStore.getState().eventUuidByCode).length > 0;
    const loader = hasEventMap
      ? SupabaseDataService.refreshOfficialsDirectory()
      : SupabaseDataService.bootstrapLiveChampionship();

    void Promise.resolve(loader)
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingOfficials(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  const availableCategories = useMemo(
    () => DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sportId),
    [sportId]
  );

  const activeCategory = useMemo(
    () =>
      DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId) || availableCategories[0],
    [categoryId, availableCategories]
  );

  const eligibleOfficials = useMemo(
    () => getEligibleOfficialsForMatch(officials, sportId, activeCategory?.id),
    [officials, sportId, activeCategory?.id]
  );

  const selectedOfficialId = useMemo(
    () => (officialId && eligibleOfficials.some((o) => o.id === officialId) ? officialId : ''),
    [officialId, eligibleOfficials]
  );

  const matchDateIsoForPicker = useMemo(
    () => parseChampionshipDateToIsoDate(matchDateDisplay) || '',
    [matchDateDisplay]
  );

  const matchTime12hPreview = useMemo(
    () => (matchTime ? formatTime24To12h(matchTime) : ''),
    [matchTime]
  );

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

  const resetFormFields = () => {
    setCreatedResult(null);
    setErrorMsg(null);
    setP1SelectedId('');
    setP1Name('');
    setP2SelectedId('');
    setP2Name('');
    setOfficialId('');
    setMatchDateDisplay('');
    setMatchTime('');
    setFeatured(false);
  };

  const resetAndClose = () => {
    resetFormFields();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (allowedSportIds && (!sportId || !allowedSportIds.includes(sportId))) {
      setErrorMsg('Unauthorized: You can only create fixtures within your authorized Head Umpire sports.');
      return;
    }

    const cat = activeCategory;
    const sport = DEMO_SPORTS.find((s) => s.id === sportId);
    const sportName = sport?.name || sportId;
    const categoryName = cat?.name || cat?.id || sportName;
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

    const effectiveScoringMode: 'umpire' | 'admin_direct' = canAdminDirect ? scoringMode : 'umpire';

    let chosenOfficial: OfficialUser | undefined;
    if (effectiveScoringMode === 'umpire') {
      if (eligibleOfficials.length === 0) {
        setErrorMsg(
          `No active eligible umpire is assigned to ${sportName} (${categoryName}). Assign an umpire in Officials Management first.`
        );
        return;
      }

      chosenOfficial = eligibleOfficials.find((o) => o.id === selectedOfficialId);
      if (!chosenOfficial) {
        setErrorMsg('Please select an active, eligible umpire before creating the match.');
        return;
      }
    }

    let scheduledUtcIso: string;
    let displayDate: string;
    let displayTime: string;

    if (startNow) {
      const now = new Date();
      scheduledUtcIso = now.toISOString();
      displayDate = formatChampionshipDate(now);
      displayTime = formatChampionshipTime(now, true);
    } else {
      const combined = combineIstDateAndTimeToUtcIso(matchDateDisplay, matchTime);
      if (!combined.ok) {
        setErrorMsg(combined.error);
        return;
      }
      scheduledUtcIso = combined.utcIso;
      displayDate = combined.istDateDisplay;
      displayTime = combined.istTimeDisplay;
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
    const matchNumber = `M-${sport?.code || 'SPT'}-${Math.floor(100 + Math.random() * 900)}`;
    const initialScoreState = ScoringEngine.getInitialState(sportId, { p1Id, p2Id });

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
          scheduledTime: scheduledUtcIso,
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
          assignedOfficialId: effectiveScoringMode === 'admin_direct' ? undefined : chosenOfficial?.id,
          scoringMode: effectiveScoringMode,
          startNow,
        });

        if (canFeature && featured && startNow) {
          await FeaturedService.featureMatch(created.matchId);
        }

        const effectiveDate = formatChampionshipDate(created.scheduledStart || scheduledUtcIso);
        const effectiveTime = formatChampionshipTime(created.scheduledStart || scheduledUtcIso, true);
        const statusLabel = created.status === 'live' ? 'Live' : 'Upcoming';
        const displayUmpireName =
          effectiveScoringMode === 'admin_direct'
            ? 'Admin Managed'
            : created.officialName || chosenOfficial?.name || 'Assigned Official';

        setCreatedResult({
          matchId: created.matchId,
          matchCode: created.matchCode,
          sportId,
          sportName,
          categoryId: cat?.id || 'cat-badm-01',
          categoryName,
          participantsLabel: `${resolvedP1Name} vs ${resolvedP2Name}`,
          assignedOfficialId: effectiveScoringMode === 'admin_direct' ? '' : chosenOfficial?.id || '',
          assignedUmpireName: displayUmpireName,
          scoringMode: effectiveScoringMode,
          matchDateDisplay: effectiveDate,
          matchTimeDisplay: effectiveTime,
          statusLabel,
          isLive: created.status === 'live',
          assignmentId: created.assignmentId || undefined,
        });
        onNotify(
          effectiveScoringMode === 'admin_direct'
            ? created.status === 'live'
              ? `Created & started LIVE Admin Managed match ${created.matchCode} in PostgreSQL.`
              : `Scheduled Admin Managed match ${created.matchCode} in PostgreSQL.`
            : created.status === 'live'
            ? `Created & started LIVE match ${created.matchCode} assigned to ${displayUmpireName} in PostgreSQL.`
            : `Scheduled match ${created.matchCode} assigned to ${displayUmpireName} in PostgreSQL.`,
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
      scheduledTime: scheduledUtcIso,
      status: startNow ? 'live' : 'upcoming',
      isFeatured: canFeature && startNow ? featured : false,
      featuredRank: canFeature && startNow && featured ? 1 : null,
      assignedOfficialId: effectiveScoringMode === 'admin_direct' ? '' : chosenOfficial?.id || '',
      scoringMode: effectiveScoringMode,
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

    setCreatedResult({
      matchId: newMatchId,
      matchCode: matchNumber,
      sportId,
      sportName,
      categoryId: cat?.id || 'cat-gen',
      categoryName,
      participantsLabel: `${resolvedP1Name} vs ${resolvedP2Name}`,
      assignedOfficialId: effectiveScoringMode === 'admin_direct' ? '' : chosenOfficial?.id || '',
      assignedUmpireName:
        effectiveScoringMode === 'admin_direct'
          ? 'Admin Managed'
          : chosenOfficial?.name || 'Assigned Official',
      scoringMode: effectiveScoringMode,
      matchDateDisplay: displayDate,
      matchTimeDisplay: displayTime,
      statusLabel: startNow ? 'Live' : 'Upcoming',
      isLive: startNow,
    });
    onNotify(
      effectiveScoringMode === 'admin_direct'
        ? startNow
          ? `Started LIVE Admin Managed match ${matchNumber}.`
          : `Created scheduled Admin Managed match ${matchNumber}.`
        : startNow
        ? `Started LIVE match ${matchNumber} assigned to ${chosenOfficial?.name}.`
        : `Created scheduled match ${matchNumber} assigned to ${chosenOfficial?.name}.`,
      'success'
    );
  };

  const canOpenScoringDirectly = createdResult
    ? AuthService.isAuthorizedForMatch(currentUser, {
        id: createdResult.matchId,
        sportId: createdResult.sportId,
        categoryId: createdResult.categoryId,
        assignedOfficialId: createdResult.assignedOfficialId,
      })
    : false;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#111111] border border-[#2D2D2D] max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between border-b border-[#242424] pb-3 gap-3">
          <div>
            <h3 className="text-xl font-condensed font-black uppercase text-white">
              + QUICK CREATE MATCH
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Assign an active eligible umpire and start live immediately or schedule in Asia/Kolkata (IST).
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
          <div className="py-4 space-y-5">
            <div className="text-center space-y-2">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto" />
              <h4 className="text-xl font-condensed font-black uppercase tracking-wide text-white">
                MATCH CREATED SUCCESSFULLY
              </h4>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-950/60 border border-green-700/60 text-green-300 text-[11px] font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {createdResult.scoringMode === 'admin_direct'
                    ? 'Admin Managed match saved — direct multi-device scoring active'
                    : createdResult.assignmentId
                    ? 'Umpire assignment saved atomically in PostgreSQL'
                    : 'Umpire assignment saved cleanly'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0A0A0A] border border-[#292929] p-4 text-xs">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Match ID</div>
                <div className="font-mono font-bold text-white mt-0.5">{createdResult.matchCode}</div>
                <div className="text-[10px] font-mono text-[#71717A] truncate">{createdResult.matchId}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Match Status</div>
                <div className="mt-0.5">
                  <span
                    className={`inline-block px-2 py-0.5 text-[11px] font-mono font-bold uppercase ${
                      createdResult.isLive
                        ? 'bg-[#FF0000] text-white'
                        : 'bg-[#1D1D1D] text-[#E2E2E2] border border-[#333333]'
                    }`}
                  >
                    {createdResult.statusLabel}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Sport</div>
                <div className="font-bold text-white mt-0.5">{createdResult.sportName}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Category</div>
                <div className="font-bold text-white mt-0.5">{createdResult.categoryName}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Participants</div>
                <div className="font-bold text-white mt-0.5">{createdResult.participantsLabel}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Assigned Umpire</div>
                <div className="font-bold text-white mt-0.5">{createdResult.assignedUmpireName}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Match Date</div>
                <div className="font-mono text-white mt-0.5">{createdResult.matchDateDisplay}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-[#71717A]">Match Time</div>
                <div className="font-mono text-white mt-0.5">{createdResult.matchTimeDisplay}</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              {canOpenScoringDirectly && (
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
              )}
              <button
                type="button"
                onClick={resetFormFields}
                className="px-5 py-3 min-h-[44px] bg-[#1A1A1A] hover:bg-[#242424] border border-[#333333] text-white text-xs font-bold uppercase"
              >
                Create Another Match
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
                onClick={() => {
                  setStartNow(true);
                  setErrorMsg(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] font-black uppercase tracking-wider transition-colors ${
                  startNow
                    ? 'bg-[#FF0000] text-white'
                    : 'bg-transparent text-[#A1A1AA] hover:text-white'
                }`}
              >
                <PlayCircle className="w-4 h-4" />
                <span>START NOW</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartNow(false);
                  setFeatured(false);
                  setErrorMsg(null);
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] font-black uppercase tracking-wider transition-colors ${
                  !startNow
                    ? 'bg-[#262626] text-white border border-[#444]'
                    : 'bg-transparent text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>SCHEDULE LATER</span>
              </button>
            </div>

            {startNow && (
              <div className="px-3 py-2 bg-[#0B0B0B] border border-[#242424] text-[11px] font-mono text-[#A1A1AA] flex items-center justify-between gap-2">
                <span>On-the-spot match-day timestamp (Asia/Kolkata):</span>
                <strong className="text-white">
                  {getCurrentIstDisplayDate()} • {formatTime24To12h(getCurrentIstTimeInput())} IST
                </strong>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">Sport</label>
                <select
                  value={sportId}
                  onChange={(e) => {
                    const nextSport = e.target.value;
                    const firstCat = DEMO_EVENT_CATEGORIES.find((c) => c.sportId === nextSport);
                    setSportId(nextSport);
                    setCategoryId(firstCat?.id || '');
                    setOfficialId('');
                  }}
                  className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                  required
                >
                  {allowedSports.length === 0 ? (
                    <option value="">No authorized sports assigned</option>
                  ) : (
                    allowedSports.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  Category {activeCategory?.type ? `(${activeCategory.type})` : ''}
                </label>
                <select
                  value={activeCategory?.id || ''}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setOfficialId('');
                  }}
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

              {canAdminDirect && (
                <div className="sm:col-span-2 bg-[#0A0A0A] border border-[#262626] p-2.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase text-[#A1A1AA]">
                    Officiating &amp; Scoring Mode
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScoringMode('admin_direct');
                        setErrorMsg(null);
                      }}
                      className={`py-2.5 px-3 min-h-[44px] text-left border transition-colors ${
                        scoringMode === 'admin_direct'
                          ? 'bg-[#FF0000]/15 border-[#FF0000] text-white'
                          : 'bg-[#151515] border-[#2C2C2C] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <div className="font-black uppercase text-xs">Admin Direct Scoring</div>
                      <div className="text-[10px] font-mono text-[#A1A1AA]">
                        No umpire required • Admin Managed
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScoringMode('umpire');
                        setErrorMsg(null);
                      }}
                      className={`py-2.5 px-3 min-h-[44px] text-left border transition-colors ${
                        scoringMode === 'umpire'
                          ? 'bg-[#FF0000]/15 border-[#FF0000] text-white'
                          : 'bg-[#151515] border-[#2C2C2C] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <div className="font-black uppercase text-xs">Assign Umpire</div>
                      <div className="text-[10px] font-mono text-[#A1A1AA]">
                        Select eligible sport/category umpire
                      </div>
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-[#A1A1AA] uppercase block mb-1">
                  {canAdminDirect && scoringMode === 'admin_direct' ? (
                    'Assigned Official'
                  ) : (
                    <>
                      Assign Eligible Umpire <span className="text-[#FF0000]">*</span>
                    </>
                  )}
                </label>
                {canAdminDirect && scoringMode === 'admin_direct' ? (
                  <div className="w-full bg-[#141414] border border-amber-700/50 px-3 py-2.5 min-h-[44px] flex items-center justify-between">
                    <span className="font-bold text-amber-300 uppercase">Admin Managed</span>
                    <span className="text-[10px] font-mono text-[#A1A1AA]">
                      Direct Admin Multi-Device
                    </span>
                  </div>
                ) : (
                  <>
                    <select
                      aria-label="Assign Eligible Umpire"
                      value={selectedOfficialId}
                      onChange={(e) => setOfficialId(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white min-h-[44px]"
                      required
                    >
                      <option value="">
                        {loadingOfficials
                          ? 'Loading active eligible umpires...'
                          : eligibleOfficials.length === 0
                          ? 'No eligible active umpire for this sport/category'
                          : '-- Select Active Eligible Umpire --'}
                      </option>
                      {eligibleOfficials.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.role.replace('_', ' ').toUpperCase()})
                        </option>
                      ))}
                    </select>
                    {!loadingOfficials && eligibleOfficials.length === 0 && (
                      <p className="mt-1.5 text-[11px] font-mono text-amber-300 bg-amber-950/40 border border-amber-700/50 px-2.5 py-1.5">
                        No active eligible umpire found for this sport/category. Provision or assign an umpire in Umpire Management first.
                      </p>
                    )}
                  </>
                )}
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
                <>
                  <div>
                    <label
                      htmlFor="quick-match-date"
                      className="font-bold text-[#A1A1AA] uppercase block mb-1"
                    >
                      Match Date (DD/MM/YYYY) <span className="text-[#FF0000]">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="quick-match-date"
                        type="text"
                        inputMode="numeric"
                        placeholder="DD/MM/YYYY"
                        value={matchDateDisplay}
                        onChange={(e) => setMatchDateDisplay(e.target.value)}
                        className="w-full bg-[#171717] border border-[#292929] pl-3 pr-11 py-2.5 text-white font-mono min-h-[44px]"
                        required
                      />
                      <div
                        className="absolute right-1 top-1 bottom-1 w-9 bg-[#222222] hover:bg-[#2E2E2E] border border-[#333333] flex items-center justify-center cursor-pointer"
                        title="Open Calendar Date Picker"
                      >
                        <Calendar className="w-4 h-4 text-[#FF0000] pointer-events-none" />
                        <input
                          type="date"
                          aria-label="Match Date Calendar Picker"
                          value={matchDateIsoForPicker}
                          onChange={(e) => {
                            if (e.target.value) {
                              setMatchDateDisplay(isoDateToDdMmYyyy(e.target.value));
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>
                    <span className="mt-1 block text-[10px] font-mono text-[#71717A]">
                      Timezone: Asia/Kolkata (IST) • Format: DD/MM/YYYY
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="quick-match-time"
                      className="font-bold text-[#A1A1AA] uppercase block mb-1"
                    >
                      Match Time (12-Hr AM/PM IST) <span className="text-[#FF0000]">*</span>
                    </label>
                    <input
                      id="quick-match-time"
                      type="time"
                      value={matchTime}
                      onChange={(e) => setMatchTime(e.target.value)}
                      className="w-full bg-[#171717] border border-[#292929] px-3 py-2.5 text-white font-mono min-h-[44px]"
                      required
                    />
                    <span className="mt-1 block text-[10px] font-mono text-[#71717A]">
                      {matchTime12hPreview
                        ? `IST Display: ${matchTime12hPreview} IST`
                        : 'Select time (Asia/Kolkata • 12-hour AM/PM)'}
                    </span>
                  </div>
                </>
              )}

              {canFeature && startNow && (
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
                disabled={
                  submitting ||
                  ((canAdminDirect ? scoringMode : 'umpire') === 'umpire' &&
                    !loadingOfficials &&
                    eligibleOfficials.length === 0)
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#FF0000] hover:bg-red-700 disabled:opacity-50 text-white font-black uppercase tracking-wider"
              >
                <PlusCircle className="w-4 h-4" />
                {submitting
                  ? 'Saving to PostgreSQL...'
                  : startNow
                  ? 'Create & Start Live Match'
                  : 'Create & Schedule Match'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
