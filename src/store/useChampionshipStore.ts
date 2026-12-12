// ============================================================================
// SPORTXTREME EVENTS — Phase 2 Stateful Championship Store
// Manages category-isolated Matches, Knockout Brackets, Configurable Rules,
// Automatic Advancement, Walkovers, Score Corrections & Local Cross-Tab Sync
// ============================================================================

import { create } from 'zustand';
import {
  Match,
  MatchResultType,
  MatchStatus,
  ScoreState,
  ScoreUpdate,
  ClubMedalSummary,
  Player,
  Team,
  Announcement,
  RuleBook,
  AuditLogEntry,
  ChampionshipSettings,
} from '../types';
import { DEMO_MATCHES } from '../data/matches';
import { DEMO_SPORTS } from '../data/sports';
import { DEMO_CLUBS } from '../data/clubs';
import { DEMO_EVENT_CATEGORIES } from '../data/events';
import { DEMO_PLAYERS } from '../data/players';
import { DEMO_TEAMS } from '../data/teams';
import { DEMO_ANNOUNCEMENTS } from '../data/announcements';
import { DEMO_RULEBOOKS } from '../data/rulebooks';
import { CHAMPIONSHIP_CONFIG } from '../config/championship';
import { isLiveMode } from '../config/app-mode';
import { AuthService, DEMO_OFFICIALS, OfficialUser } from '../services/auth.service';
import { registerLiveStoreHook, LiveHydratedPayload, HeadUmpireTeamLink } from '../services/supabaseData.service';
import { OfficialRole } from '../types/database.types';
import { ValidatedRegistration } from '../services/registration/registration.types';
import { ScoringEngine } from '../features/scoring/engine/scoring-engine';
import {
  CategoryRuleConfig,
  getDefaultCategoryRuleConfig,
} from '../config/sport-rules';
import {
  BracketParticipant,
  DrawMode,
  KnockoutBracket,
  advanceBracketMatch,
  correctBracketMatchResult,
  findBracketNode,
  generateKnockoutBracket,
} from '../features/knockout/knockout-engine';
import {
  buildInitialDemoBrackets,
  getCategoryRoster,
  getCompactScorePair,
  materializeBracketMatches,
} from '../data/brackets';

const STORAGE_KEY = 'sports_xtreme_phase2_state_v2';
const BROADCAST_CHANNEL_NAME = 'sports_xtreme_realtime_sync';

interface PersistedPhase2State {
  matches: Match[];
  brackets: Record<string, KnockoutBracket>;
  categoryRuleConfigs: Record<string, CategoryRuleConfig>;
  officials: OfficialUser[];
  headUmpireTeamAssignments?: HeadUmpireTeamLink[];
  players: Player[];
  teams: Team[];
  announcements: Announcement[];
  ruleBooks: RuleBook[];
  disabledSportIds: string[];
  disabledCategoryIds: string[];
  championshipSettings: ChampionshipSettings;
  auditLogs: AuditLogEntry[];
}

export interface CorrectionOutcome {
  ok: boolean;
  requiresAdminReview: boolean;
  affectedMatchIds: string[];
  message: string;
}

interface ChampionshipStoreState {
  matches: Match[];
  brackets: Record<string, KnockoutBracket>;
  categoryRuleConfigs: Record<string, CategoryRuleConfig>;
  officials: OfficialUser[];
  headUmpireTeamAssignments: HeadUmpireTeamLink[];
  players: Player[];
  teams: Team[];
  announcements: Announcement[];
  ruleBooks: RuleBook[];
  disabledSportIds: string[];
  disabledCategoryIds: string[];
  championshipSettings: ChampionshipSettings;
  auditLogs: AuditLogEntry[];
  processedActionKeys: string[];
  liveStatus: 'idle' | 'loading' | 'ready' | 'error';
  liveError: string | null;
  eventUuidByCode: Record<string, string>;
  eventCodeByUuid: Record<string, string>;
  searchQuery: string;
  selectedSportId: string | null;
  selectedVenueId: string | null;
  selectedStatus: MatchStatus | 'all';
  activeTab: 'all' | 'live' | 'upcoming' | 'completed';

  // UI Filter Actions
  setSearchQuery: (query: string) => void;
  setSelectedSportId: (sportId: string | null) => void;
  setSelectedVenueId: (venueId: string | null) => void;
  setSelectedStatus: (status: MatchStatus | 'all') => void;
  setActiveTab: (tab: 'all' | 'live' | 'upcoming' | 'completed') => void;
  addMatch: (match: Match) => void;

  // Rule Configuration (DEMO CONFIG)
  getCategoryRuleConfig: (sportId: string, categoryId: string) => CategoryRuleConfig;
  updateCategoryRuleConfig: (
    sportId: string,
    categoryId: string,
    updates: Partial<CategoryRuleConfig>
  ) => void;

  // Knockout Bracket Management
  generateCategoryBracket: (params: {
    sportId: string;
    categoryId: string;
    participants?: BracketParticipant[];
    participantCount?: number;
    drawMode?: DrawMode;
  }) => KnockoutBracket;
  getCategoryBracket: (categoryId: string) => KnockoutBracket | undefined;

  // Live Scoring & Automatic Bracket Progression
  updateScore: (
    matchId: string,
    newScoreState: any,
    description: string,
    actor?: string
  ) => void;
  completeMatch: (
    matchId: string,
    winnerId: string,
    finalSummary: string,
    resultType?: MatchResultType
  ) => void;
  recordDrawAwaitingTieBreak: (matchId: string, summary: string) => void;
  awardWalkoverOrWithdrawal: (
    matchId: string,
    winnerId: string,
    type: 'walkover' | 'withdrawal',
    reason?: string
  ) => void;
  resolveKnockoutTieBreak: (
    matchId: string,
    winnerId: string,
    method: string,
    summary?: string
  ) => void;
  correctMatchResult: (params: {
    matchId: string;
    newWinnerId: string;
    newScoreState?: any;
    newSummary: string;
    reason: string;
    adminApproved?: boolean;
  }) => CorrectionOutcome;
  confirmPerformanceQualification: (
    matchId: string,
    qualifyTopN: number,
    qualifyingTimeMillis?: number
  ) => void;
  updateMatchScore: (
    matchId: string,
    newScore: ScoreState,
    description: string,
    actor?: string
  ) => void;
  undoScoreUpdate: (matchId: string) => void;
  updateMatchStatus: (matchId: string, status: MatchStatus, winnerId?: string) => void;
  resetAllData: () => void;
  createSimultaneousLiveMatch: (params: {
    sportId: string;
    categoryId: string;
    p1Name: string;
    p1ClubId: string;
    p2Name: string;
    p2ClubId: string;
    venueId: string;
  }) => string;

  // Selectors
  getMatch: (matchId: string) => Match | undefined;
  getClubMedalSummary: () => ClubMedalSummary[];
  getOrderedFeaturedMatches: () => Match[];

  // Phase 3 Tournament Operations, Admin Featured Priority & Selective Realtime Sync
  toggleMatchFeatured: (matchId: string, actor?: string) => void;
  featureMatch: (matchId: string, actor?: string) => { ok: boolean; message: string };
  removeFeaturedMatch: (matchId: string, actor?: string) => void;
  setPrimaryFeaturedMatch: (matchId: string, actor?: string) => { ok: boolean; message: string };
  moveFeaturedMatch: (matchId: string, direction: 'up' | 'down', actor?: string) => void;
  setMaxFeaturedMatches: (limit: number, actor?: string) => void;
  rescheduleMatch: (
    matchId: string,
    scheduledTime: string,
    venueId: string,
    courtNumber?: string,
    actor?: string
  ) => void;
  linkMatchToBracket: (
    matchId: string,
    bracketNodeId?: string,
    nextMatchId?: string,
    nextMatchSlot?: 'p1' | 'p2',
    actor?: string
  ) => void;
  cancelMatch: (matchId: string, reason: string, actor?: string) => void;
  assignOfficialToMatch: (matchId: string, officialId: string, actor?: string) => void;
  createOfficial: (
    input: {
      name: string;
      email: string;
      phoneNumber?: string;
      role: OfficialRole;
      federation?: string;
      assignedSportIds: string[];
      assignedCategoryIds?: string[];
      isActive?: boolean;
      headUmpireBySport?: Record<string, string>;
    },
    actor?: string
  ) => OfficialUser;
  updateOfficialDetails: (
    officialId: string,
    updates: Partial<
      Pick<
        OfficialUser,
        'name' | 'email' | 'phoneNumber' | 'federation' | 'assignedSportIds' | 'assignedCategoryIds' | 'isActive'
      >
    >,
    actor?: string
  ) => void;
  updateOfficialAssignments: (
    officialId: string,
    updates: Partial<
      Pick<
        OfficialUser,
        'assignedSportIds' | 'assignedCategoryIds' | 'assignedMatchIds' | 'isActive' | 'role' | 'federation' | 'phoneNumber'
      >
    >,
    actor?: string
  ) => void;
  changeOfficialRole: (
    officialId: string,
    newRole: OfficialRole,
    actor?: string,
    actorRole?: OfficialRole
  ) => void;
  assignUmpireToHeadUmpire: (
    umpireId: string,
    sportId: string,
    headUmpireId: string | null,
    actor?: string
  ) => void;
  toggleOfficialActive: (officialId: string, actor?: string) => void;
  addPlayer: (
    player: Omit<Player, 'id' | 'avatar' | 'stats'> & { id?: string; avatar?: string },
    actor?: string
  ) => Player;
  updatePlayer: (playerId: string, updates: Partial<Player>, actor?: string) => void;
  importValidatedRegistrations: (
    records: ValidatedRegistration[],
    actor?: string
  ) => { playersAdded: number; teamsCreated: number };
  createTeamOrPair: (
    input: {
      name: string;
      clubId: string;
      sportId: string;
      categoryId: string;
      memberPlayerIds: string[];
      captainPlayerId?: string;
    },
    actor?: string
  ) => Team;
  toggleSportEnabled: (sportId: string, actor?: string) => void;
  toggleCategoryEnabled: (categoryId: string, actor?: string) => void;
  updateChampionshipSettings: (updates: Partial<ChampionshipSettings>, actor?: string) => void;
  addAnnouncement: (announcement: Omit<Announcement, 'id'>, actor?: string) => void;
  deleteAnnouncement: (id: string, actor?: string) => void;
  addRuleBook: (ruleBook: Omit<RuleBook, 'id'>, actor?: string) => void;
  appendAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  applyRealtimeMatchScore: (
    matchId: string,
    scoreState: any,
    scoreVersion?: number,
    actor?: string
  ) => void;
  applyRealtimeMatchRow: (matchPatch: Partial<Match> & { id: string }) => void;
  applyRealtimeBracketSnapshot: (categoryId: string, bracket: KnockoutBracket) => void;
  hasProcessedActionKey: (idempotencyKey: string) => boolean;
  markActionKeyProcessed: (idempotencyKey: string) => void;
  setLiveLoading: () => void;
  setLiveError: (msg: string) => void;
  setLiveHydratedState: (payload: LiveHydratedPayload) => void;
  upsertLiveMatch: (match: Match) => void;
  setLiveOfficials: (officials: OfficialUser[], teamLinks?: HeadUmpireTeamLink[]) => void;
}

function prependAuditEntry(
  existing: AuditLogEntry[],
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry[] {
  const logRow: AuditLogEntry = {
    ...entry,
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
  };
  return [logRow, ...existing].slice(0, 150);
}

function buildDefaultSettings(): ChampionshipSettings {
  return {
    name: CHAMPIONSHIP_CONFIG.name,
    tagline: CHAMPIONSHIP_CONFIG.tagline,
    displayDates: CHAMPIONSHIP_CONFIG.dates.displayString,
    startDate: CHAMPIONSHIP_CONFIG.dates.startDate,
    endDate: CHAMPIONSHIP_CONFIG.dates.endDate,
    registrationUrl: CHAMPIONSHIP_CONFIG.registrationUrl,
    organizerName: CHAMPIONSHIP_CONFIG.organizer.name,
    managementName: CHAMPIONSHIP_CONFIG.management.name,
    maxCategoriesPerSport: CHAMPIONSHIP_CONFIG.maxCategoriesPerSport,
    tournamentFormat: CHAMPIONSHIP_CONFIG.tournamentFormat || 'Knockout',
    maxFeaturedMatches: 3,
  };
}

/**
 * Keeps featured_rank strictly dense (1..maxLimit) among active live featured matches,
 * strips featured status from non-live/completed matches, and never auto-invents replacements.
 */
function normalizeFeaturedMatches(matches: Match[], maxLimit: number): Match[] {
  const safeLimit = Math.max(1, Math.min(10, maxLimit || 3));
  const eligible = matches
    .filter((m) => m.status === 'live' && (m.featuredRank != null || m.isFeatured))
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
    .slice(0, safeLimit);

  const rankById = new Map<string, number>();
  eligible.forEach((m, index) => {
    rankById.set(m.id, index + 1);
  });

  return matches.map((m) => {
    const rank = rankById.get(m.id);
    if (rank != null) {
      return {
        ...m,
        isFeatured: true,
        featuredRank: rank,
      };
    }
    if (m.isFeatured || m.featuredRank != null) {
      return {
        ...m,
        isFeatured: false,
        featuredRank: null,
      };
    }
    return m;
  });
}

function buildSeedState(): PersistedPhase2State {
  const { brackets, mergedMatches } = buildInitialDemoBrackets(DEMO_MATCHES);
  const categoryRuleConfigs: Record<string, CategoryRuleConfig> = {};
  DEMO_EVENT_CATEGORIES.forEach((cat) => {
    categoryRuleConfigs[cat.id] = getDefaultCategoryRuleConfig(cat.sportId, cat.id, cat.name, cat.type);
  });
  return {
    matches: mergedMatches,
    brackets,
    categoryRuleConfigs,
    officials: DEMO_OFFICIALS.map((o) => ({
      ...o,
      assignedSportIds: [...(o.assignedSportIds || [])],
      assignedCategoryIds: [...(o.assignedCategoryIds || [])],
      assignedMatchIds: [...o.assignedMatchIds],
    })),
    headUmpireTeamAssignments: [],
    players: DEMO_PLAYERS,
    teams: DEMO_TEAMS,
    announcements: DEMO_ANNOUNCEMENTS,
    ruleBooks: DEMO_RULEBOOKS,
    disabledSportIds: [],
    disabledCategoryIds: [],
    championshipSettings: buildDefaultSettings(),
    auditLogs: [
      {
        id: 'audit-seed-1',
        timestamp: new Date().toISOString(),
        actor: 'SPORTXTREME System',
        action: 'championship_initialized',
        entityType: 'settings',
        entityId: 'nmsc-2026-27',
        summary: 'Initialized 14 sports, 113 categories, and tournament operations store.',
      },
    ],
  };
}

function buildEmptyLiveState(): PersistedPhase2State {
  const categoryRuleConfigs: Record<string, CategoryRuleConfig> = {};
  DEMO_EVENT_CATEGORIES.forEach((cat) => {
    categoryRuleConfigs[cat.id] = getDefaultCategoryRuleConfig(cat.sportId, cat.id, cat.name, cat.type);
  });
  return {
    matches: [],
    brackets: {},
    categoryRuleConfigs,
    officials: [],
    headUmpireTeamAssignments: [],
    players: [],
    teams: [],
    announcements: [],
    ruleBooks: [],
    disabledSportIds: [],
    disabledCategoryIds: [],
    championshipSettings: buildDefaultSettings(),
    auditLogs: [],
  };
}

function loadInitialState(): PersistedPhase2State {
  if (isLiveMode()) {
    return buildEmptyLiveState();
  }
  const fallback = buildSeedState();
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.matches) && parsed.brackets) {
        return {
          matches: parsed.matches,
          brackets: parsed.brackets,
          categoryRuleConfigs: parsed.categoryRuleConfigs || fallback.categoryRuleConfigs,
          officials: Array.isArray(parsed.officials) && parsed.officials.length > 0 ? parsed.officials : fallback.officials,
          headUmpireTeamAssignments: Array.isArray(parsed.headUmpireTeamAssignments) ? parsed.headUmpireTeamAssignments : [],
          players: Array.isArray(parsed.players) ? parsed.players : fallback.players,
          teams: Array.isArray(parsed.teams) ? parsed.teams : fallback.teams,
          announcements: Array.isArray(parsed.announcements) ? parsed.announcements : fallback.announcements,
          ruleBooks: Array.isArray(parsed.ruleBooks) ? parsed.ruleBooks : fallback.ruleBooks,
          disabledSportIds: Array.isArray(parsed.disabledSportIds) ? parsed.disabledSportIds : [],
          disabledCategoryIds: Array.isArray(parsed.disabledCategoryIds) ? parsed.disabledCategoryIds : [],
          championshipSettings: parsed.championshipSettings || fallback.championshipSettings,
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : fallback.auditLogs,
        };
      }
    }
  } catch (e) {
    console.warn('Failed to load Phase 2 state from localStorage:', e);
  }
  return fallback;
}

function saveState(data: PersistedPhase2State) {
  if (isLiveMode()) return;
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save Phase 2 state to localStorage:', e);
  }
}

let channel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch (e) {
    console.warn('BroadcastChannel not supported:', e);
  }
}

/**
 * Syncs updated Bracket nodes (participant slots, scores, resets) into `matches` list cleanly
 */
function syncBracketToMatches(matches: Match[], bracket: KnockoutBracket, ruleConfig?: CategoryRuleConfig): Match[] {
  const byId = new Map(matches.map((m) => [m.id, { ...m }]));

  for (const roundGroup of bracket.rounds) {
    for (const node of roundGroup.nodes) {
      if (node.status === 'bye') continue;
      if (!node.matchId) continue;

      const existing = byId.get(node.matchId);
      if (existing) {
        const nextUpdated: Match = {
          ...existing,
          bracketNodeId: node.id,
          bracketSlotNumber: node.slotNumber,
          requiresTieBreakApproval: node.requiresTieBreakApproval,
          requiresAdminReview: node.requiresAdminReview,
          adminReviewReason: node.adminReviewReason,
        };

        // Update P1/P2 if feeder winner arrived
        if (node.participant1 && !node.participant1.isBye) {
          const p1Changed = existing.participant1.id !== node.participant1.id;
          nextUpdated.participant1 = {
            ...existing.participant1,
            id: node.participant1.id,
            name: node.participant1.name,
            shortName: node.participant1.shortName || node.participant1.name.split(' ')[0],
            clubId: node.participant1.clubId,
            seed: node.participant1.seed,
            isTeam: node.participant1.isTeam,
          };
          if (p1Changed && nextUpdated.scoreState) {
            nextUpdated.scoreState = {
              ...nextUpdated.scoreState,
              p1Id: node.participant1.id,
              whiteParticipantId: node.participant1.id,
            };
          }
        }
        if (node.participant2 && !node.participant2.isBye) {
          const p2Changed = existing.participant2.id !== node.participant2.id;
          nextUpdated.participant2 = {
            ...existing.participant2,
            id: node.participant2.id,
            name: node.participant2.name,
            shortName: node.participant2.shortName || node.participant2.name.split(' ')[0],
            clubId: node.participant2.clubId,
            seed: node.participant2.seed,
            isTeam: node.participant2.isTeam,
          };
          if (p2Changed && nextUpdated.scoreState) {
            nextUpdated.scoreState = {
              ...nextUpdated.scoreState,
              p2Id: node.participant2.id,
              blackParticipantId: node.participant2.id,
            };
          }
        }

        // If node was reset by upstream admin correction
        if (
          (node.status === 'scheduled' || node.status === 'waiting') &&
          (existing.status === 'completed' || existing.status === 'live' || existing.status === 'walkover' || existing.status === 'withdrawal')
        ) {
          nextUpdated.status = 'upcoming';
          nextUpdated.winnerId = undefined;
          nextUpdated.resultType = undefined;
          nextUpdated.scoreState = ScoringEngine.getInitialState(existing.sportId, {
            ...ruleConfig,
            p1Id: nextUpdated.participant1.id,
            p2Id: nextUpdated.participant2.id,
            whiteParticipantId: nextUpdated.participant1.id,
            blackParticipantId: nextUpdated.participant2.id,
          });
          nextUpdated.score = {
            type: existing.score.type,
            summaryText: node.scoreSummary || 'Reset pending upstream correction',
          };
        }

        byId.set(existing.id, nextUpdated);
      }
    }
  }

  return Array.from(byId.values());
}

export const useChampionshipStore = create<ChampionshipStoreState>((set, get) => {
  if (typeof window !== 'undefined') {
    if (channel) {
      channel.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'SYNC_STATE' && payload?.matches) {
          set({
            matches: payload.matches,
            brackets: payload.brackets || get().brackets,
            categoryRuleConfigs: payload.categoryRuleConfigs || get().categoryRuleConfigs,
            officials: payload.officials || get().officials,
            headUmpireTeamAssignments: payload.headUmpireTeamAssignments || get().headUmpireTeamAssignments,
            players: payload.players || get().players,
            teams: payload.teams || get().teams,
            announcements: payload.announcements || get().announcements,
            ruleBooks: payload.ruleBooks || get().ruleBooks,
            disabledSportIds: payload.disabledSportIds || get().disabledSportIds,
            disabledCategoryIds: payload.disabledCategoryIds || get().disabledCategoryIds,
            championshipSettings: payload.championshipSettings || get().championshipSettings,
            auditLogs: payload.auditLogs || get().auditLogs,
          });
        } else if (type === 'RESET_STATE') {
          const fresh = buildSeedState();
          set({ ...fresh, headUmpireTeamAssignments: fresh.headUmpireTeamAssignments ?? [] });
        }
      };
    }

    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const fresh = JSON.parse(e.newValue);
          if (fresh && Array.isArray(fresh.matches)) {
            set({
              matches: fresh.matches,
              brackets: fresh.brackets || get().brackets,
              categoryRuleConfigs: fresh.categoryRuleConfigs || get().categoryRuleConfigs,
              officials: fresh.officials || get().officials,
              headUmpireTeamAssignments: fresh.headUmpireTeamAssignments || get().headUmpireTeamAssignments,
              players: fresh.players || get().players,
              teams: fresh.teams || get().teams,
              announcements: fresh.announcements || get().announcements,
              ruleBooks: fresh.ruleBooks || get().ruleBooks,
              disabledSportIds: fresh.disabledSportIds || get().disabledSportIds,
              disabledCategoryIds: fresh.disabledCategoryIds || get().disabledCategoryIds,
              championshipSettings: fresh.championshipSettings || get().championshipSettings,
              auditLogs: fresh.auditLogs || get().auditLogs,
            });
          }
        } catch (err) {
          // ignore invalid storage payload
        }
      }
    });
  }

  const broadcastAll = (partial: Partial<PersistedPhase2State>) => {
    if (isLiveMode()) return;
    const current = get();
    const merged: PersistedPhase2State = {
      matches: partial.matches ?? current.matches,
      brackets: partial.brackets ?? current.brackets,
      categoryRuleConfigs: partial.categoryRuleConfigs ?? current.categoryRuleConfigs,
      officials: partial.officials ?? current.officials,
      headUmpireTeamAssignments: partial.headUmpireTeamAssignments ?? current.headUmpireTeamAssignments,
      players: partial.players ?? current.players,
      teams: partial.teams ?? current.teams,
      announcements: partial.announcements ?? current.announcements,
      ruleBooks: partial.ruleBooks ?? current.ruleBooks,
      disabledSportIds: partial.disabledSportIds ?? current.disabledSportIds,
      disabledCategoryIds: partial.disabledCategoryIds ?? current.disabledCategoryIds,
      championshipSettings: partial.championshipSettings ?? current.championshipSettings,
      auditLogs: partial.auditLogs ?? current.auditLogs,
    };
    saveState(merged);
    if (channel) {
      channel.postMessage({ type: 'SYNC_STATE', payload: merged });
    }
  };

  AuthService.registerDirectoryProvider(() => get().officials);

  registerLiveStoreHook({
    setLiveLoading: () => set({ liveStatus: 'loading', liveError: null }),
    setLiveError: (msg) => set({ liveStatus: 'error', liveError: msg }),
    setLiveHydratedState: (payload) =>
      set({
        matches: normalizeFeaturedMatches(payload.matches, payload.championshipSettings.maxFeaturedMatches || 3),
        brackets: payload.brackets,
        categoryRuleConfigs: payload.categoryRuleConfigs,
        officials: payload.officials,
        headUmpireTeamAssignments: payload.headUmpireTeamAssignments || [],
        players: payload.players,
        teams: payload.teams,
        announcements: payload.announcements,
        ruleBooks: payload.ruleBooks,
        disabledSportIds: payload.disabledSportIds,
        disabledCategoryIds: payload.disabledCategoryIds,
        championshipSettings: payload.championshipSettings,
        auditLogs: payload.auditLogs,
        eventUuidByCode: payload.eventUuidByCode,
        eventCodeByUuid: payload.eventCodeByUuid,
        liveStatus: 'ready',
        liveError: null,
      }),
    upsertLiveMatch: (match) =>
      set((state) => {
        const exists = state.matches.some((m) => m.id === match.id);
        const rawNext = exists
          ? state.matches.map((m) => (m.id === match.id ? match : m))
          : [match, ...state.matches];
        const nextOfficials =
          state.officials.length > 0
            ? state.officials.map((off) => {
                const withoutMatch = off.assignedMatchIds.filter((id) => id !== match.id);
                if (match.assignedOfficialId && off.id === match.assignedOfficialId) {
                  return { ...off, assignedMatchIds: [...withoutMatch, match.id] };
                }
                return withoutMatch.length !== off.assignedMatchIds.length
                  ? { ...off, assignedMatchIds: withoutMatch }
                  : off;
              })
            : state.officials;
        return {
          matches: normalizeFeaturedMatches(rawNext, state.championshipSettings.maxFeaturedMatches || 3),
          officials: nextOfficials,
        };
      }),
    setLiveOfficials: (officials, teamLinks) =>
      set((state) => ({
        officials,
        headUmpireTeamAssignments: teamLinks ?? state.headUmpireTeamAssignments,
      })),
  });

  const initialSeed = loadInitialState();

  return {
    matches: initialSeed.matches,
    brackets: initialSeed.brackets,
    categoryRuleConfigs: initialSeed.categoryRuleConfigs,
    officials: initialSeed.officials,
    headUmpireTeamAssignments: initialSeed.headUmpireTeamAssignments || [],
    players: initialSeed.players,
    teams: initialSeed.teams,
    announcements: initialSeed.announcements,
    ruleBooks: initialSeed.ruleBooks,
    disabledSportIds: initialSeed.disabledSportIds,
    disabledCategoryIds: initialSeed.disabledCategoryIds,
    championshipSettings: initialSeed.championshipSettings,
    auditLogs: initialSeed.auditLogs,
    processedActionKeys: [],
    liveStatus: isLiveMode() ? 'idle' : 'ready',
    liveError: null,
    eventUuidByCode: {},
    eventCodeByUuid: {},
    searchQuery: '',
    selectedSportId: null,
    selectedVenueId: null,
    selectedStatus: 'all',
    activeTab: 'all',

    setSearchQuery: (query) => set({ searchQuery: query }),
    setSelectedSportId: (sportId) => set({ selectedSportId: sportId }),
    setSelectedVenueId: (venueId) => set({ selectedVenueId: venueId }),
    setSelectedStatus: (status) => set({ selectedStatus: status }),
    setActiveTab: (tab) => set({ activeTab: tab }),

    addMatch: (match: Match) => {
      set((state) => {
        const updated = [match, ...state.matches];
        const updatedOfficials = match.assignedOfficialId
          ? state.officials.map((off) => {
              if (off.id !== match.assignedOfficialId) return off;
              const nextMatchIds = off.assignedMatchIds.includes(match.id)
                ? off.assignedMatchIds
                : [...off.assignedMatchIds, match.id];
              return { ...off, assignedMatchIds: nextMatchIds };
            })
          : state.officials;
        broadcastAll({
          matches: updated,
          brackets: state.brackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
          officials: updatedOfficials,
        });
        return { matches: updated, officials: updatedOfficials };
      });
    },

    getCategoryRuleConfig: (sportId: string, categoryId: string) => {
      const existing = get().categoryRuleConfigs[categoryId];
      if (existing) return existing;
      const cat = DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);
      return getDefaultCategoryRuleConfig(sportId, categoryId, cat?.name, cat?.type);
    },

    updateCategoryRuleConfig: (sportId, categoryId, updates) => {
      set((state) => {
        const cat = DEMO_EVENT_CATEGORIES.find((c) => c.id === categoryId);
        const current =
          state.categoryRuleConfigs[categoryId] ||
          getDefaultCategoryRuleConfig(sportId, categoryId, cat?.name, cat?.type);
        const nextCfg: CategoryRuleConfig = {
          ...current,
          ...updates,
          sportId,
          categoryId,
          isDemoConfig: true,
        };
        const nextConfigs = {
          ...state.categoryRuleConfigs,
          [categoryId]: nextCfg,
        };

        // Also update non-completed matches in this category so Demo Config changes take effect cleanly
        const nextMatches = state.matches.map((m) => {
          if (m.categoryId !== categoryId || m.status === 'completed') return m;
          const st = m.scoreState ? { ...m.scoreState } : undefined;
          if (st) {
            if (typeof nextCfg.targetPoints === 'number') st.targetPoints = nextCfg.targetPoints;
            if (typeof nextCfg.maxPoints === 'number') st.maxPoints = nextCfg.maxPoints;
            if (typeof nextCfg.winByTwo === 'boolean') st.winByTwo = nextCfg.winByTwo;
            if (typeof nextCfg.bestOfSets === 'number') st.bestOfSets = nextCfg.bestOfSets;
            if (typeof nextCfg.maxOvers === 'number') st.maxOvers = nextCfg.maxOvers;
            if (typeof nextCfg.maxBoards === 'number') st.maxBoards = nextCfg.maxBoards;
            if (typeof nextCfg.bestOfFrames === 'number') st.bestOfFrames = nextCfg.bestOfFrames;
            if (typeof nextCfg.halfDurationMinutes === 'number') st.halfDurationMinutes = nextCfg.halfDurationMinutes;
            if (nextCfg.footballTieBreakProcedure) st.tieBreakProcedure = nextCfg.footballTieBreakProcedure;
            if (typeof nextCfg.qualifyTopN === 'number' || typeof nextCfg.qualificationConfigured === 'boolean') {
              st.qualificationRule = {
                qualifyTopN: nextCfg.qualifyTopN ?? st.qualificationRule?.qualifyTopN ?? 4,
                qualifyingTimeMillis: nextCfg.qualifyingTimeMillis ?? st.qualificationRule?.qualifyingTimeMillis,
                qualificationConfigured: nextCfg.qualificationConfigured ?? st.qualificationRule?.qualificationConfigured ?? false,
              };
            }
          }
          return { ...m, scoreState: st };
        });

        broadcastAll({
          matches: nextMatches,
          brackets: state.brackets,
          categoryRuleConfigs: nextConfigs,
        });
        return { categoryRuleConfigs: nextConfigs, matches: nextMatches };
      });
    },

    generateCategoryBracket: ({ sportId, categoryId, participants, participantCount = 8, drawMode = 'seeded' }) => {
      const sport = DEMO_SPORTS.find((s) => s.id === sportId);
      const roster =
        participants && participants.length >= 2
          ? participants
          : getCategoryRoster(sportId, categoryId, participantCount);

      const newBracket = generateKnockoutBracket({
        sportId,
        categoryId,
        sportCode: sport?.code,
        participants: roster,
        drawMode,
        isDemo: true,
      });

      set((state) => {
        const cfg = state.categoryRuleConfigs[categoryId];
        // Isolate category: replace old generated matches of THIS category only
        const keptMatches = state.matches.filter((m) => m.categoryId !== categoryId);
        const generatedMatches = materializeBracketMatches(newBracket, cfg);
        const updatedMatches = [...generatedMatches, ...keptMatches];
        const updatedBrackets = {
          ...state.brackets,
          [categoryId]: newBracket,
        };
        broadcastAll({
          matches: updatedMatches,
          brackets: updatedBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return {
          matches: updatedMatches,
          brackets: updatedBrackets,
        };
      });

      return newBracket;
    },

    getCategoryBracket: (categoryId) => {
      return get().brackets[categoryId];
    },

    updateScore: (matchId, newScoreState, description, actor = 'Official Scorer') => {
      set((state) => {
        let targetMatch: Match | undefined;
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;

          const updateRecord: ScoreUpdate = {
            id: `upd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            actor,
            description,
            scoreSnapshot: JSON.parse(JSON.stringify(m.score)),
            scoreStateSnapshot: m.scoreState ? JSON.parse(JSON.stringify(m.scoreState)) : undefined,
          };

          targetMatch = {
            ...m,
            status: m.status === 'upcoming' || m.status === 'scheduled' ? 'live' : m.status,
            scoreState: newScoreState,
            scoreVersion: (m.scoreVersion || 1) + 1,
            score: {
              ...m.score,
              summaryText: description,
            },
            scoreHistory: [updateRecord, ...m.scoreHistory].slice(0, 50),
            lastUpdated: 'Just now',
          };
          return targetMatch;
        });

        let updatedBrackets = state.brackets;
        if (targetMatch && state.brackets[targetMatch.categoryId]) {
          const brkCopy: KnockoutBracket = JSON.parse(JSON.stringify(state.brackets[targetMatch.categoryId]));
          const node = findBracketNode(brkCopy, targetMatch.bracketNodeId || targetMatch.id);
          if (node) {
            const pair = getCompactScorePair(targetMatch);
            node.p1Score = pair.s1;
            node.p2Score = pair.s2;
            node.scoreSummary = description;
            if (targetMatch.status === 'live') node.status = 'live';
            updatedBrackets = { ...state.brackets, [targetMatch.categoryId]: brkCopy };
          }
        }

        broadcastAll({
          matches: updatedMatches,
          brackets: updatedBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches, brackets: updatedBrackets };
      });
    },

    completeMatch: (matchId, winnerId, finalSummary, resultType = 'normal') => {
      set((state) => {
        const target = state.matches.find((m) => m.id === matchId);
        if (!target) return {};

        const resolvedStatus: MatchStatus =
          resultType === 'walkover'
            ? 'walkover'
            : resultType === 'withdrawal'
            ? 'withdrawal'
            : 'completed';

        const updateRecord: ScoreUpdate = {
          id: `upd-complete-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actor: 'Chief Referee',
          description: `Match Finalized: ${finalSummary}`,
          scoreSnapshot: JSON.parse(JSON.stringify(target.score)),
          scoreStateSnapshot: target.scoreState ? JSON.parse(JSON.stringify(target.scoreState)) : undefined,
        };

        let updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          return {
            ...m,
            status: resolvedStatus,
            resultType,
            winnerId,
            requiresTieBreakApproval: false,
            scoreState: m.scoreState
              ? { ...m.scoreState, isComplete: true, winnerParticipantId: winnerId, resultStatus: resultType }
              : m.scoreState,
            score: {
              ...m.score,
              summaryText: finalSummary,
            },
            isFeatured: false,
            featuredRank: null,
            scoreHistory: [updateRecord, ...m.scoreHistory],
            lastUpdated: 'Completed just now',
          };
        });

        updatedMatches = normalizeFeaturedMatches(
          updatedMatches,
          state.championshipSettings.maxFeaturedMatches || 3
        );

        let updatedBrackets = state.brackets;
        const catBracket = state.brackets[target.categoryId];
        if (catBracket) {
          const updatedTarget = updatedMatches.find((m) => m.id === matchId)!;
          const pair = getCompactScorePair(updatedTarget);
          const prog = advanceBracketMatch(catBracket, {
            nodeIdOrMatchId: target.bracketNodeId || target.id,
            winnerId,
            resultType,
            p1Score: pair.s1,
            p2Score: pair.s2,
            scoreSummary: finalSummary,
          });
          updatedBrackets = {
            ...state.brackets,
            [target.categoryId]: prog.bracket,
          };
          updatedMatches = syncBracketToMatches(
            updatedMatches,
            prog.bracket,
            state.categoryRuleConfigs[target.categoryId]
          );
        }

        broadcastAll({
          matches: updatedMatches,
          brackets: updatedBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches, brackets: updatedBrackets };
      });
    },

    recordDrawAwaitingTieBreak: (matchId, summary) => {
      set((state) => {
        const target = state.matches.find((m) => m.id === matchId);
        if (!target) return {};

        const updateRecord: ScoreUpdate = {
          id: `upd-draw-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actor: 'Technical Arbiter',
          description: summary,
          scoreSnapshot: JSON.parse(JSON.stringify(target.score)),
          scoreStateSnapshot: target.scoreState ? JSON.parse(JSON.stringify(target.scoreState)) : undefined,
        };

        const updatedMatches = state.matches.map((m) =>
          m.id !== matchId
            ? m
            : {
                ...m,
                status: 'completed' as MatchStatus,
                resultType: 'draw' as MatchResultType,
                winnerId: undefined,
                requiresTieBreakApproval: true,
                isFeatured: false,
                featuredRank: null,
                score: { ...m.score, summaryText: summary },
                scoreHistory: [updateRecord, ...m.scoreHistory],
                lastUpdated: 'Tie-break approval pending',
              }
        );

        let updatedBrackets = state.brackets;
        const catBracket = state.brackets[target.categoryId];
        if (catBracket) {
          const prog = advanceBracketMatch(catBracket, {
            nodeIdOrMatchId: target.bracketNodeId || target.id,
            resultType: 'draw',
            scoreSummary: summary,
          });
          updatedBrackets = { ...state.brackets, [target.categoryId]: prog.bracket };
        }

        broadcastAll({
          matches: updatedMatches,
          brackets: updatedBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches, brackets: updatedBrackets };
      });
    },

    awardWalkoverOrWithdrawal: (matchId, winnerId, type, reason) => {
      const target = get().matches.find((m) => m.id === matchId);
      if (!target) return;
      const winnerName =
        winnerId === target.participant1.id ? target.participant1.name : target.participant2.name;
      const defaultSummary =
        type === 'walkover'
          ? `Walkover — ${winnerName} advances${reason ? ` (${reason})` : ''}`
          : `Withdrawal — ${winnerName} advances${reason ? ` (${reason})` : ''}`;

      get().completeMatch(matchId, winnerId, defaultSummary, type);
    },

    resolveKnockoutTieBreak: (matchId, winnerId, method, summary) => {
      const target = get().matches.find((m) => m.id === matchId);
      if (!target) return;
      const winnerName =
        winnerId === target.participant1.id ? target.participant1.name : target.participant2.name;
      const text = summary || `${winnerName} wins via ${method} (Organizer Approved)`;

      if (target.scoreState) {
        const nextState = {
          ...target.scoreState,
          isComplete: true,
          winnerParticipantId: winnerId,
          resultStatus: 'tiebreak',
          requiresTieBreakApproval: false,
          tieBreakApprovedByOrganizer: true,
          tieBreakMethod: method,
          requiresTieBreak: false,
          lastActionSummary: text,
        };
        get().updateScore(matchId, nextState, text, 'Organizer Tie-Break Panel');
      }
      get().completeMatch(matchId, winnerId, text, 'tiebreak');
    },

    correctMatchResult: ({ matchId, newWinnerId, newScoreState, newSummary, reason, adminApproved = false }) => {
      const state = get();
      const target = state.matches.find((m) => m.id === matchId);
      if (!target) {
        return {
          ok: false,
          requiresAdminReview: false,
          affectedMatchIds: [],
          message: 'Match not found.',
        };
      }

      const catBracket = state.brackets[target.categoryId];
      if (catBracket) {
        const result = correctBracketMatchResult(catBracket, {
          nodeIdOrMatchId: target.bracketNodeId || target.id,
          newWinnerId,
          newScoreSummary: newSummary,
          reason,
          adminApproved,
        });

        if (result.requiresAdminReview) {
          const flaggedMatches = state.matches.map((m) =>
            m.id === matchId
              ? { ...m, requiresAdminReview: true, adminReviewReason: reason }
              : m
          );
          const nextBrackets = { ...state.brackets, [target.categoryId]: result.bracket };
          broadcastAll({
            matches: flaggedMatches,
            brackets: nextBrackets,
            categoryRuleConfigs: state.categoryRuleConfigs,
          });
          set({ matches: flaggedMatches, brackets: nextBrackets });

          return {
            ok: false,
            requiresAdminReview: true,
            affectedMatchIds: result.affectedDownstreamIds,
            message: result.message,
          };
        }

        const updateRecord: ScoreUpdate = {
          id: `upd-corr-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actor: adminApproved ? 'Championship Admin (Approved)' : 'Official Scorer (Corrected)',
          description: `Correction: ${reason} — ${newSummary}`,
          scoreSnapshot: JSON.parse(JSON.stringify(target.score)),
          scoreStateSnapshot: target.scoreState ? JSON.parse(JSON.stringify(target.scoreState)) : undefined,
        };

        let updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          return {
            ...m,
            status: 'completed' as MatchStatus,
            winnerId: newWinnerId,
            resultType: (adminApproved ? 'admin_override' : 'normal') as MatchResultType,
            requiresAdminReview: false,
            adminReviewReason: undefined,
            scoreState: newScoreState ?? m.scoreState,
            score: { ...m.score, summaryText: newSummary },
            scoreHistory: [updateRecord, ...m.scoreHistory],
            lastUpdated: 'Corrected just now',
          };
        });

        updatedMatches = syncBracketToMatches(
          updatedMatches,
          result.bracket,
          state.categoryRuleConfigs[target.categoryId]
        );
        const nextBrackets = { ...state.brackets, [target.categoryId]: result.bracket };

        broadcastAll({
          matches: updatedMatches,
          brackets: nextBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        set({ matches: updatedMatches, brackets: nextBrackets });

        return {
          ok: true,
          requiresAdminReview: false,
          affectedMatchIds: result.affectedDownstreamIds,
          message: result.message,
        };
      }

      // Non-bracket match score correction
      const updateRecord: ScoreUpdate = {
        id: `upd-corr-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actor: 'Official Scorer (Corrected)',
        description: `Correction: ${reason}`,
        scoreSnapshot: JSON.parse(JSON.stringify(target.score)),
        scoreStateSnapshot: target.scoreState ? JSON.parse(JSON.stringify(target.scoreState)) : undefined,
      };
      const updatedMatches = state.matches.map((m) =>
        m.id !== matchId
          ? m
          : {
              ...m,
              winnerId: newWinnerId,
              scoreState: newScoreState ?? m.scoreState,
              score: { ...m.score, summaryText: newSummary },
              scoreHistory: [updateRecord, ...m.scoreHistory],
              lastUpdated: 'Corrected just now',
            }
      );
      broadcastAll({
        matches: updatedMatches,
        brackets: state.brackets,
        categoryRuleConfigs: state.categoryRuleConfigs,
      });
      set({ matches: updatedMatches });
      return {
        ok: true,
        requiresAdminReview: false,
        affectedMatchIds: [],
        message: 'Match score updated cleanly.',
      };
    },

    confirmPerformanceQualification: (matchId, qualifyTopN, qualifyingTimeMillis) => {
      const match = get().matches.find((m) => m.id === matchId);
      if (!match || !match.scoreState) return;
      const { nextState, validation } = ScoringEngine.processAction(
        match.sportId,
        match.scoreState,
        {
          type: 'CONFIRM_QUALIFICATIONS',
          payload: {
            qualifyTopN,
            qualifyingTimeMillis,
            qualificationConfigured: true,
          },
        }
      );
      if (!validation.isValid) return;

      get().updateScore(
        matchId,
        nextState,
        nextState.lastActionSummary || `Qualification confirmed (Top ${qualifyTopN})`,
        'Qualification Jury'
      );
      get().updateCategoryRuleConfig(match.sportId, match.categoryId, {
        qualifyTopN,
        qualifyingTimeMillis,
        qualificationConfigured: true,
      });
    },

    updateMatchScore: (matchId, newScore, description, actor = 'Demo Controller') => {
      set((state) => {
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;

          const updateRecord: ScoreUpdate = {
            id: `upd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            actor,
            description,
            scoreSnapshot: JSON.parse(JSON.stringify(m.score)),
            scoreStateSnapshot: m.scoreState ? JSON.parse(JSON.stringify(m.scoreState)) : undefined,
          };

          let syncedScoreState = m.scoreState ? JSON.parse(JSON.stringify(m.scoreState)) : undefined;
          if (syncedScoreState) {
            if ((newScore.type === 'racquet' || newScore.type === 'pickleball') && newScore.currentGame && Array.isArray(syncedScoreState.sets)) {
              const idx = Math.max(0, (newScore.currentSet || 1) - 1);
              syncedScoreState.currentSetIndex = idx;
              while (syncedScoreState.sets.length <= idx) {
                syncedScoreState.sets.push({ p1: 0, p2: 0 });
              }
              syncedScoreState.sets[idx] = { p1: newScore.currentGame.p1, p2: newScore.currentGame.p2 };
            } else if (newScore.type === 'goal') {
              syncedScoreState.p1Goals = newScore.p1Goals ?? newScore.p1Score ?? syncedScoreState.p1Goals ?? 0;
              syncedScoreState.p2Goals = newScore.p2Goals ?? newScore.p2Score ?? syncedScoreState.p2Goals ?? 0;
            } else if (newScore.type === 'cricket' && newScore.cricket && syncedScoreState.innings1) {
              const activeInn =
                newScore.cricket.innings === 2 && syncedScoreState.innings2
                  ? syncedScoreState.innings2
                  : syncedScoreState.innings1;
              const srcInn = newScore.cricket.p2 || newScore.cricket.p1;
              activeInn.runs = srcInn.runs;
              activeInn.wickets = srcInn.wickets;
              if (newScore.cricket.currentOver) {
                activeInn.currentOverBalls = [...newScore.cricket.currentOver];
              }
            }
            syncedScoreState.lastActionSummary = description;
          }

          return {
            ...m,
            score: newScore,
            scoreState: syncedScoreState,
            scoreHistory: [updateRecord, ...m.scoreHistory].slice(0, 50),
            lastUpdated: 'Just now',
          };
        });

        broadcastAll({
          matches: updatedMatches,
          brackets: state.brackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches };
      });
    },

    undoScoreUpdate: (matchId) => {
      set((state) => {
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          if (m.scoreHistory.length === 0) return m;

          const [lastUpdate, ...remainingHistory] = m.scoreHistory;
          return {
            ...m,
            score: lastUpdate.scoreSnapshot,
            scoreState:
              lastUpdate.scoreStateSnapshot !== undefined
                ? lastUpdate.scoreStateSnapshot
                : m.scoreState,
            scoreHistory: remainingHistory,
            lastUpdated: 'Reverted just now',
          };
        });

        broadcastAll({
          matches: updatedMatches,
          brackets: state.brackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches };
      });
    },

    updateMatchStatus: (matchId, status, winnerId) => {
      if (status === 'completed' && winnerId) {
        const target = get().matches.find((m) => m.id === matchId);
        if (target) {
          const winnerName =
            winnerId === target.participant1.id ? target.participant1.name : target.participant2.name;
          get().completeMatch(matchId, winnerId, `Match Concluded • Winner: ${winnerName}`, 'normal');
          return;
        }
      }

      set((state) => {
        const target = state.matches.find((m) => m.id === matchId);
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          const statusText =
            status === 'live'
              ? 'Match LIVE'
              : status === 'paused'
              ? 'Match Paused by Official'
              : 'Match Scheduled';

          const updateRecord: ScoreUpdate = {
            id: `upd-status-${Date.now()}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            actor: 'Chief Scorer / Demo Controller',
            description: `Status changed to ${status.toUpperCase()}`,
            scoreSnapshot: JSON.parse(JSON.stringify(m.score)),
            scoreStateSnapshot: m.scoreState ? JSON.parse(JSON.stringify(m.scoreState)) : undefined,
          };

          return {
            ...m,
            status,
            lastUpdated: 'Just now',
            score: {
              ...m.score,
              summaryText: statusText,
            },
            scoreHistory: [updateRecord, ...m.scoreHistory],
          };
        });

        let updatedBrackets = state.brackets;
        if (target && state.brackets[target.categoryId]) {
          const brkCopy: KnockoutBracket = JSON.parse(JSON.stringify(state.brackets[target.categoryId]));
          const node = findBracketNode(brkCopy, target.bracketNodeId || target.id);
          if (node) {
            node.status = status === 'live' ? 'live' : status === 'paused' ? 'paused' : 'scheduled';
            updatedBrackets = { ...state.brackets, [target.categoryId]: brkCopy };
          }
        }

        broadcastAll({
          matches: updatedMatches,
          brackets: updatedBrackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches, brackets: updatedBrackets };
      });
    },

    resetAllData: () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
      if (channel) {
        channel.postMessage({ type: 'RESET_STATE' });
      }
      const fresh = buildSeedState();
      set({ ...fresh, headUmpireTeamAssignments: fresh.headUmpireTeamAssignments ?? [] });
    },

    createSimultaneousLiveMatch: (params) => {
      const newMatchId = `mat-sim-${Date.now().toString().slice(-6)}`;
      const sport = DEMO_SPORTS.find((s) => s.id === params.sportId) || DEMO_SPORTS[0];
      const categoryId =
        params.categoryId ||
        DEMO_EVENT_CATEGORIES.find((c) => c.sportId === params.sportId)?.id ||
        'cat-badm-01';
      const cfg = get().getCategoryRuleConfig(params.sportId, categoryId);
      const p1Id = `sim-p1-${Date.now()}`;
      const p2Id = `sim-p2-${Date.now()}`;
      const isTeam = sport.type === 'goal' || sport.type === 'cricket';
      const initialScoreState = ScoringEngine.getInitialState(params.sportId, {
        ...cfg,
        p1Id,
        p2Id,
        whiteParticipantId: p1Id,
        blackParticipantId: p2Id,
        sportVariant: params.sportId,
        format: cfg.pickleballFormat,
      });

      const initialScore: ScoreState = {
        type: sport.type,
        summaryText: 'Match Just Started • LIVE in Demo Mode',
      };

      const newMatch: Match = {
        id: newMatchId,
        matchNumber: `M-${sport.code}-SIM-${Math.floor(Math.random() * 89 + 10)}`,
        sportId: params.sportId,
        categoryId,
        round: 'Knockout Fixture',
        venueId: params.venueId,
        courtCourtNumber: 'Simultaneous Demo Court',
        scheduledTime: new Date().toISOString(),
        status: 'live',
        isFeatured: false,
        isDemo: true,
        assignedOfficialId: 'off-1',
        participant1: {
          id: p1Id,
          name: params.p1Name,
          shortName: params.p1Name.split(' ')[0],
          clubId: params.p1ClubId,
          isTeam,
        },
        participant2: {
          id: p2Id,
          name: params.p2Name,
          shortName: params.p2Name.split(' ')[0],
          clubId: params.p2ClubId,
          isTeam,
        },
        score: initialScore,
        scoreState: initialScoreState,
        scoreHistory: [
          {
            id: `upd-init-${Date.now()}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            actor: 'Demo Controller',
            description: 'Simultaneous match initialized in DEMO MODE',
            scoreSnapshot: initialScore,
          },
        ],
        lastUpdated: 'Just now',
      };

      set((state) => {
        const updatedMatches = [newMatch, ...state.matches];
        broadcastAll({
          matches: updatedMatches,
          brackets: state.brackets,
          categoryRuleConfigs: state.categoryRuleConfigs,
        });
        return { matches: updatedMatches };
      });

      return newMatchId;
    },

    getMatch: (matchId: string) => {
      return get().matches.find((m) => m.id === matchId);
    },

    getClubMedalSummary: () => {
      const { matches } = get();
      const clubMap: Record<string, { gold: number; silver: number; bronze: number; points: number }> = {};

      DEMO_CLUBS.forEach((c) => {
        clubMap[c.id] = { gold: 0, silver: 0, bronze: 0, points: 0 };
      });

      matches
        .filter((m) => m.status === 'completed' || m.status === 'walkover' || m.status === 'withdrawal')
        .forEach((m) => {
          const winner = m.winnerId === m.participant1.id ? m.participant1 : m.participant2;
          const runnerUp = m.winnerId === m.participant1.id ? m.participant2 : m.participant1;

          if (m.round === 'Championship Final' || m.round === 'Final') {
            if (winner && clubMap[winner.clubId]) {
              clubMap[winner.clubId].gold += 1;
              clubMap[winner.clubId].points += 5;
            }
            if (runnerUp && clubMap[runnerUp.clubId]) {
              clubMap[runnerUp.clubId].silver += 1;
              clubMap[runnerUp.clubId].points += 3;
            }
          } else if (m.round === 'Bronze Medal Match') {
            if (winner && clubMap[winner.clubId]) {
              clubMap[winner.clubId].bronze += 1;
              clubMap[winner.clubId].points += 1;
            }
          } else if (winner && clubMap[winner.clubId]) {
            clubMap[winner.clubId].points += 2;
          }
        });

      const basePoints: Record<string, { gold: number; silver: number; bronze: number; points: number }> = {
        asa: { gold: 5, silver: 5, bronze: 3, points: 43 },
        nmsa: { gold: 5, silver: 6, bronze: 4, points: 47 },
        'nerul-gymkhana': { gold: 5, silver: 4, bronze: 4, points: 41 },
        nmmg: { gold: 3, silver: 3, bronze: 5, points: 31 },
      };

      const summaries: ClubMedalSummary[] = DEMO_CLUBS.map((c) => {
        const live = clubMap[c.id] || { gold: 0, silver: 0, bronze: 0, points: 0 };
        const base = basePoints[c.id] || { gold: 0, silver: 0, bronze: 0, points: 0 };
        const gold = base.gold + live.gold;
        const silver = base.silver + live.silver;
        const bronze = base.bronze + live.bronze;
        return {
          clubId: c.id,
          gold,
          silver,
          bronze,
          totalMedals: gold + silver + bronze,
          totalPoints: base.points + live.points,
          rank: 0,
        };
      });

      summaries.sort((a, b) => {
        if (b.gold !== a.gold) return b.gold - a.gold;
        if (b.silver !== a.silver) return b.silver - a.silver;
        if (b.bronze !== a.bronze) return b.bronze - a.bronze;
        return b.totalPoints - a.totalPoints;
      });

      summaries.forEach((s, idx) => {
        s.rank = idx + 1;
      });

      return summaries;
    },

    getOrderedFeaturedMatches: () => {
      const state = get();
      const limit = state.championshipSettings.maxFeaturedMatches || 3;
      return state.matches
        .filter((m) => m.status === 'live' && (m.featuredRank != null || m.isFeatured))
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
        .slice(0, limit);
    },

    // ------------------------------------------------------------------------
    // Phase 3 Tournament Operations & Master Admin Featured Controls
    // ------------------------------------------------------------------------

    appendAuditLog: (entry) => {
      set((state) => {
        const nextLogs = prependAuditEntry(state.auditLogs, entry);
        broadcastAll({ auditLogs: nextLogs });
        return { auditLogs: nextLogs };
      });
    },

    toggleMatchFeatured: (matchId, actor = 'Master Admin') => {
      const target = get().matches.find((m) => m.id === matchId);
      if (!target) return;
      if (target.isFeatured || target.featuredRank != null) {
        get().removeFeaturedMatch(matchId, actor);
      } else {
        get().featureMatch(matchId, actor);
      }
    },

    featureMatch: (matchId, actor = 'Master Admin') => {
      const state = get();
      const target = state.matches.find((m) => m.id === matchId);
      if (!target) return { ok: false, message: 'Match not found.' };
      if (target.status !== 'live') {
        return { ok: false, message: 'Only ongoing live matches can be featured.' };
      }

      const maxLimit = state.championshipSettings.maxFeaturedMatches || 3;
      const currentFeatured = state.matches
        .filter((m) => m.status === 'live' && (m.featuredRank != null || m.isFeatured))
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));

      if (currentFeatured.some((m) => m.id === matchId)) {
        return { ok: true, message: 'Match is already featured.' };
      }

      if (currentFeatured.length >= maxLimit) {
        return {
          ok: false,
          message: `Maximum ${maxLimit} featured matches active. Remove one or use Set as Primary to replace.`,
        };
      }

      const nextRank = currentFeatured.length + 1;
      const nowIso = new Date().toISOString();
      const updatedMatches = normalizeFeaturedMatches(
        state.matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                isFeatured: true,
                featuredRank: nextRank,
                featuredAt: nowIso,
                featuredBy: actor,
                lastUpdated: 'Featured just now',
              }
            : m
        ),
        maxLimit
      );

      const nextLogs = prependAuditEntry(state.auditLogs, {
        actor,
        action: 'feature_match',
        entityType: 'match',
        entityId: matchId,
        summary: `Featured ${target.matchNumber} at Priority ${nextRank}.`,
      });

      broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
      set({ matches: updatedMatches, auditLogs: nextLogs });
      return { ok: true, message: `${target.matchNumber} featured at Priority ${nextRank}.` };
    },

    removeFeaturedMatch: (matchId, actor = 'Master Admin') => {
      set((state) => {
        const target = state.matches.find((m) => m.id === matchId);
        const maxLimit = state.championshipSettings.maxFeaturedMatches || 3;
        const updatedMatches = normalizeFeaturedMatches(
          state.matches.map((m) =>
            m.id === matchId
              ? {
                  ...m,
                  isFeatured: false,
                  featuredRank: null,
                  lastUpdated: 'Moved to live feed',
                }
              : m
          ),
          maxLimit
        );

        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'remove_featured_match',
          entityType: 'match',
          entityId: matchId,
          summary: `Removed ${target?.matchNumber || matchId} from Featured Live Matches.`,
        });

        broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
        return { matches: updatedMatches, auditLogs: nextLogs };
      });
    },

    setPrimaryFeaturedMatch: (matchId, actor = 'Master Admin') => {
      const state = get();
      const target = state.matches.find((m) => m.id === matchId);
      if (!target) return { ok: false, message: 'Match not found.' };
      if (target.status !== 'live') {
        return { ok: false, message: 'Only active live matches can be promoted to Priority 1.' };
      }

      const maxLimit = state.championshipSettings.maxFeaturedMatches || 3;
      const nowIso = new Date().toISOString();
      const others = state.matches
        .filter(
          (m) =>
            m.id !== matchId &&
            m.status === 'live' &&
            (m.featuredRank != null || m.isFeatured)
        )
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));

      const orderedIds = [matchId, ...others.map((m) => m.id)].slice(0, maxLimit);
      const rankMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

      const updatedMatches = state.matches.map((m) => {
        const rank = rankMap.get(m.id);
        if (rank != null) {
          return {
            ...m,
            isFeatured: true,
            featuredRank: rank,
            featuredAt: m.id === matchId ? nowIso : m.featuredAt,
            featuredBy: m.id === matchId ? actor : m.featuredBy,
            lastUpdated: m.id === matchId ? 'Set as Primary Featured' : m.lastUpdated,
          };
        }
        return m.isFeatured || m.featuredRank != null
          ? { ...m, isFeatured: false, featuredRank: null }
          : m;
      });

      const nextLogs = prependAuditEntry(state.auditLogs, {
        actor,
        action: 'set_primary_featured_match',
        entityType: 'match',
        entityId: matchId,
        summary: `Promoted ${target.matchNumber} to Primary Featured Match (Priority 1).`,
      });

      broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
      set({ matches: updatedMatches, auditLogs: nextLogs });
      return { ok: true, message: `${target.matchNumber} is now Primary Featured Match (Priority 1).` };
    },

    moveFeaturedMatch: (matchId, direction, actor = 'Master Admin') => {
      set((state) => {
        const maxLimit = state.championshipSettings.maxFeaturedMatches || 3;
        const featured = state.matches
          .filter((m) => m.status === 'live' && (m.featuredRank != null || m.isFeatured))
          .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
          .slice(0, maxLimit);

        const idx = featured.findIndex((m) => m.id === matchId);
        if (idx === -1) return {};
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= featured.length) return {};

        const reordered = [...featured];
        const tmp = reordered[idx];
        reordered[idx] = reordered[swapIdx];
        reordered[swapIdx] = tmp;

        const rankMap = new Map(reordered.map((m, i) => [m.id, i + 1]));
        const updatedMatches = state.matches.map((m) => {
          const rank = rankMap.get(m.id);
          return rank != null ? { ...m, isFeatured: true, featuredRank: rank } : m;
        });

        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'reorder_featured_matches',
          entityType: 'match',
          entityId: matchId,
          summary: `Moved ${featured[idx].matchNumber} ${direction} to Priority ${swapIdx + 1}.`,
        });

        broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
        return { matches: updatedMatches, auditLogs: nextLogs };
      });
    },

    setMaxFeaturedMatches: (limit, actor = 'Master Admin') => {
      set((state) => {
        const safeLimit = Math.max(1, Math.min(10, Math.round(limit)));
        const nextSettings = {
          ...state.championshipSettings,
          maxFeaturedMatches: safeLimit,
        };
        const updatedMatches = normalizeFeaturedMatches(state.matches, safeLimit);
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'update_featured_limit',
          entityType: 'settings',
          entityId: 'maxFeaturedMatches',
          summary: `Updated max featured live matches limit to ${safeLimit}.`,
        });

        broadcastAll({
          matches: updatedMatches,
          championshipSettings: nextSettings,
          auditLogs: nextLogs,
        });
        return {
          matches: updatedMatches,
          championshipSettings: nextSettings,
          auditLogs: nextLogs,
        };
      });
    },

    rescheduleMatch: (matchId, scheduledTime, venueId, courtNumber, actor = 'Master Admin') => {
      set((state) => {
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          const nextStatus: MatchStatus =
            m.status === 'cancelled' || m.status === 'postponed' ? 'scheduled' : m.status;
          return {
            ...m,
            scheduledTime,
            venueId: venueId || m.venueId,
            courtCourtNumber: courtNumber ?? m.courtCourtNumber,
            status: nextStatus,
            lastUpdated: 'Rescheduled just now',
          };
        });
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'reschedule_match',
          entityType: 'match',
          entityId: matchId,
          summary: `Rescheduled match ${matchId} to ${scheduledTime} (${courtNumber || venueId}).`,
        });

        broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
        return { matches: updatedMatches, auditLogs: nextLogs };
      });
    },

    linkMatchToBracket: (
      matchId,
      bracketNodeId,
      nextMatchId,
      nextMatchSlot,
      actor = 'Master Admin'
    ) => {
      set((state) => {
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          return {
            ...m,
            bracketNodeId: bracketNodeId || undefined,
            nextMatchId: nextMatchId || undefined,
            nextMatchSlot: nextMatchSlot || undefined,
            lastUpdated: 'Bracket linked just now',
          };
        });
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'link_match_to_bracket',
          entityType: 'match',
          entityId: matchId,
          summary: `Linked match ${matchId} to bracket node ${bracketNodeId || 'N/A'}.`,
        });
        broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
        return { matches: updatedMatches, auditLogs: nextLogs };
      });
    },

    cancelMatch: (matchId, reason, actor = 'Master Admin') => {
      set((state) => {
        const updatedMatches = normalizeFeaturedMatches(
          state.matches.map((m) => {
            if (m.id !== matchId) return m;
            return {
              ...m,
              status: 'cancelled' as MatchStatus,
              isFeatured: false,
              featuredRank: null,
              cancellationReason: reason || 'Cancelled by Master Admin',
              score: {
                ...m.score,
                summaryText: `CANCELLED: ${reason || 'Cancelled by Master Admin'}`,
              },
              lastUpdated: 'Cancelled just now',
            };
          }),
          state.championshipSettings.maxFeaturedMatches || 3
        );
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'cancel_match',
          entityType: 'match',
          entityId: matchId,
          summary: `Cancelled match ${matchId}: ${reason || 'Administrative decision'}.`,
        });

        broadcastAll({ matches: updatedMatches, auditLogs: nextLogs });
        return { matches: updatedMatches, auditLogs: nextLogs };
      });
    },

    assignOfficialToMatch: (matchId, officialId, actor = 'Master Admin') => {
      set((state) => {
        const targetMatch = state.matches.find((m) => m.id === matchId);
        if (!targetMatch) return {};

        const updatedMatches = state.matches.map((m) =>
          m.id === matchId
            ? { ...m, assignedOfficialId: officialId, lastUpdated: 'Official updated' }
            : m
        );

        const updatedOfficials = state.officials.map((off) => {
          const filteredMatches = off.assignedMatchIds.filter((id) => id !== matchId);
          if (off.id !== officialId) {
            return { ...off, assignedMatchIds: filteredMatches };
          }
          const nextSports = Array.from(
            new Set([...(off.assignedSportIds || []), targetMatch.sportId])
          );
          return {
            ...off,
            assignedSportIds: nextSports,
            assignedMatchIds: [...filteredMatches, matchId],
          };
        });

        const officialName = updatedOfficials.find((o) => o.id === officialId)?.name || officialId;
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'assign_umpire',
          entityType: 'match',
          entityId: matchId,
          summary: `Assigned ${officialName} to match ${targetMatch.matchNumber} (${targetMatch.sportId}).`,
        });

        broadcastAll({
          matches: updatedMatches,
          officials: updatedOfficials,
          auditLogs: nextLogs,
        });
        return { matches: updatedMatches, officials: updatedOfficials, auditLogs: nextLogs };
      });
    },

    createOfficial: (input, actor = 'Master Admin') => {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = get().officials.find((o) => o.email.toLowerCase() === normalizedEmail);
      if (existing) {
        throw new Error(`Duplicate account blocked: ${normalizedEmail} is already registered.`);
      }
      const reportingMap =
        input.role !== 'chief_referee' && input.headUmpireBySport
          ? Object.fromEntries(
              Object.entries(input.headUmpireBySport).filter(([sportId, huId]) => Boolean(sportId && huId))
            )
          : undefined;
      const uniqueSuffix = `${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 6)}`;
      const newOfficial: OfficialUser = {
        id: `off-${uniqueSuffix}`,
        name: input.name.trim(),
        email: normalizedEmail,
        phoneNumber: input.phoneNumber?.trim() || undefined,
        role: input.role,
        federation: input.federation?.trim() || 'SPORTXTREME Certified Official',
        assignedSportIds: Array.from(new Set(input.assignedSportIds)),
        assignedCategoryIds: input.assignedCategoryIds || [],
        assignedMatchIds: [],
        isActive: input.isActive !== undefined ? input.isActive : true,
        ...(reportingMap && Object.keys(reportingMap).length > 0
          ? { reportingHeadUmpireBySport: reportingMap }
          : {}),
      };
      set((state) => {
        const updatedOfficials = [...state.officials, newOfficial];
        const newLinks: HeadUmpireTeamLink[] = reportingMap
          ? Object.entries(reportingMap).map(([sportId, headUmpireUserId]) => ({
              id: `team-${newOfficial.id}-${sportId}`,
              headUmpireUserId,
              umpireUserId: newOfficial.id,
              sportId,
              isActive: true,
            }))
          : [];
        const updatedLinks = [...state.headUmpireTeamAssignments, ...newLinks];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'create_official',
          entityType: 'official',
          entityId: newOfficial.id,
          summary: `Provisioned official ${newOfficial.name} (${newOfficial.role}) for ${(newOfficial.assignedSportIds || []).join(', ') || 'unassigned'}.`,
        });

        broadcastAll({
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        });
        return {
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        };
      });
      return newOfficial;
    },

    updateOfficialDetails: (officialId, updates, actor = 'Master Admin') => {
      if (updates.email) {
        const normalizedEmail = updates.email.trim().toLowerCase();
        const clash = get().officials.find(
          (o) => o.id !== officialId && o.email.toLowerCase() === normalizedEmail
        );
        if (clash) {
          throw new Error(`Duplicate account blocked: ${normalizedEmail} belongs to another official.`);
        }
      }
      set((state) => {
        const target = state.officials.find((o) => o.id === officialId);
        if (!target) return state;
        const nextSports = updates.assignedSportIds
          ? Array.from(new Set(updates.assignedSportIds))
          : target.assignedSportIds;
        const cleanedReporting = target.reportingHeadUmpireBySport
          ? Object.fromEntries(
              Object.entries(target.reportingHeadUmpireBySport).filter(([sportId]) =>
                (nextSports || []).includes(sportId)
              )
            )
          : undefined;
        const updatedOfficials = state.officials.map((o) => {
          if (o.id !== officialId) return o;
          return {
            ...o,
            ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
            ...(updates.email !== undefined ? { email: updates.email.trim().toLowerCase() } : {}),
            ...(updates.phoneNumber !== undefined
              ? { phoneNumber: updates.phoneNumber.trim() || undefined }
              : {}),
            ...(updates.federation !== undefined ? { federation: updates.federation.trim() } : {}),
            ...(updates.assignedSportIds !== undefined ? { assignedSportIds: nextSports } : {}),
            ...(updates.assignedCategoryIds !== undefined
              ? { assignedCategoryIds: updates.assignedCategoryIds }
              : {}),
            ...(updates.isActive !== undefined && o.role !== 'super_admin'
              ? { isActive: updates.isActive }
              : {}),
            ...(updates.assignedSportIds !== undefined
              ? { reportingHeadUmpireBySport: cleanedReporting }
              : {}),
          };
        });
        const updatedLinks = updates.assignedSportIds
          ? state.headUmpireTeamAssignments.filter(
              (link) => link.umpireUserId !== officialId || (nextSports || []).includes(link.sportId)
            )
          : state.headUmpireTeamAssignments;
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'update_official_details',
          entityType: 'official',
          entityId: officialId,
          summary: `Updated details and sport/category eligibility for ${updates.name || target.name}.`,
        });

        broadcastAll({
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        });
        return {
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        };
      });
    },

    updateOfficialAssignments: (officialId, updates, actor = 'Master Admin') => {
      set((state) => {
        const updatedOfficials = state.officials.map((o) =>
          o.id === officialId ? { ...o, ...updates } : o
        );
        const targetName = updatedOfficials.find((o) => o.id === officialId)?.name || officialId;
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'update_official_permissions',
          entityType: 'official',
          entityId: officialId,
          summary: `Updated sport/match permissions for ${targetName}.`,
        });

        broadcastAll({ officials: updatedOfficials, auditLogs: nextLogs });
        return { officials: updatedOfficials, auditLogs: nextLogs };
      });
    },

    changeOfficialRole: (officialId, newRole, actor = 'Master Admin', actorRole = 'super_admin') => {
      if (actorRole !== 'super_admin' && actorRole !== 'admin') {
        throw new Error('Unauthorized: only Master Admin or SPORTXTREME Admin can change roles.');
      }
      if (newRole === 'super_admin' && actorRole !== 'super_admin') {
        throw new Error('Forbidden: SPORTXTREME Admin cannot promote an account to super_admin.');
      }
      const target = get().officials.find((o) => o.id === officialId);
      if (!target) {
        throw new Error('Target official not found.');
      }
      if (target.role === 'super_admin') {
        throw new Error('Protected account: super_admin role cannot be modified here.');
      }
      if (newRole === 'super_admin') {
        throw new Error('Promotion to super_admin is restricted.');
      }
      set((state) => {
        const updatedOfficials = state.officials.map((o) =>
          o.id === officialId ? { ...o, role: newRole } : o
        );
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'change_official_role',
          entityType: 'official',
          entityId: officialId,
          summary: `Changed operational role of ${target.name} from ${target.role} to ${newRole}.`,
        });
        broadcastAll({ officials: updatedOfficials, auditLogs: nextLogs });
        return { officials: updatedOfficials, auditLogs: nextLogs };
      });
    },

    assignUmpireToHeadUmpire: (umpireId, sportId, headUmpireId, actor = 'Master Admin') => {
      const stateSnapshot = get();
      const umpire = stateSnapshot.officials.find((o) => o.id === umpireId);
      if (!umpire) {
        throw new Error('Target umpire not found.');
      }
      if (headUmpireId) {
        const headUmpire = stateSnapshot.officials.find((o) => o.id === headUmpireId);
        if (!headUmpire || headUmpire.isActive === false) {
          throw new Error('Selected Head Umpire is inactive or not found.');
        }
        if (
          headUmpire.role !== 'chief_referee' &&
          headUmpire.role !== 'admin' &&
          headUmpire.role !== 'super_admin'
        ) {
          throw new Error('Selected supervisor must have Head Umpire role.');
        }
        if (
          headUmpire.role === 'chief_referee' &&
          !(headUmpire.assignedSportIds || []).includes(sportId)
        ) {
          throw new Error(`Head Umpire ${headUmpire.name} is not assigned to supervise ${sportId}.`);
        }
      }
      set((state) => {
        const filteredLinks = state.headUmpireTeamAssignments.filter(
          (l) => !(l.umpireUserId === umpireId && l.sportId === sportId)
        );
        const updatedLinks = headUmpireId
          ? [
              ...filteredLinks,
              {
                id: `team-${umpireId}-${sportId}`,
                headUmpireUserId: headUmpireId,
                umpireUserId: umpireId,
                sportId,
                isActive: true,
              },
            ]
          : filteredLinks;
        const updatedOfficials = state.officials.map((o) => {
          if (o.id !== umpireId) return o;
          const nextMap = { ...(o.reportingHeadUmpireBySport || {}) };
          if (headUmpireId) {
            nextMap[sportId] = headUmpireId;
          } else {
            delete nextMap[sportId];
          }
          return { ...o, reportingHeadUmpireBySport: nextMap };
        });
        const headName = headUmpireId
          ? state.officials.find((o) => o.id === headUmpireId)?.name || headUmpireId
          : 'Unassigned';
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'assign_umpire_to_head_umpire',
          entityType: 'official',
          entityId: umpireId,
          summary: `Assigned umpire ${umpire.name} (${sportId}) to report to Head Umpire ${headName}.`,
        });
        broadcastAll({
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        });
        return {
          officials: updatedOfficials,
          headUmpireTeamAssignments: updatedLinks,
          auditLogs: nextLogs,
        };
      });
    },

    toggleOfficialActive: (officialId, actor = 'Master Admin') => {
      set((state) => {
        let nextActive = true;
        let targetName = officialId;
        const updatedOfficials = state.officials.map((o) => {
          if (o.id !== officialId || o.role === 'super_admin') return o;
          nextActive = o.isActive === false;
          targetName = o.name;
          return { ...o, isActive: nextActive };
        });

        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'toggle_official_active',
          entityType: 'official',
          entityId: officialId,
          summary: `${nextActive ? 'Activated' : 'Deactivated'} official account ${targetName}.`,
        });

        broadcastAll({ officials: updatedOfficials, auditLogs: nextLogs });
        return { officials: updatedOfficials, auditLogs: nextLogs };
      });
    },

    addPlayer: (playerInput, actor = 'Master Admin') => {
      const created: Player = {
        id: playerInput.id || `ply-${Date.now().toString().slice(-6)}`,
        fullName: playerInput.fullName.trim(),
        displayName: playerInput.displayName.trim() || playerInput.fullName.trim(),
        avatar:
          playerInput.avatar ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
        clubId: playerInput.clubId,
        gender: playerInput.gender,
        ageCategory: playerInput.ageCategory || 'Open',
        registeredSportIds: Array.from(new Set(playerInput.registeredSportIds)),
        registeredCategoryIds: Array.from(new Set(playerInput.registeredCategoryIds)),
        stats: { matchesPlayed: 0, matchesWon: 0, medals: { gold: 0, silver: 0, bronze: 0 } },
        bio: playerInput.bio,
        isDemo: playerInput.isDemo,
      };
      set((state) => {
        const updatedPlayers = [created, ...state.players];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'add_player',
          entityType: 'player',
          entityId: created.id,
          summary: `Registered athlete ${created.fullName} (${created.clubId.toUpperCase()}).`,
        });

        broadcastAll({ players: updatedPlayers, auditLogs: nextLogs });
        return { players: updatedPlayers, auditLogs: nextLogs };
      });
      return created;
    },

    updatePlayer: (playerId, updates, actor = 'Master Admin') => {
      set((state) => {
        const updatedPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, ...updates } : p
        );
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'update_player',
          entityType: 'player',
          entityId: playerId,
          summary: `Updated athlete profile ${playerId}.`,
        });

        broadcastAll({ players: updatedPlayers, auditLogs: nextLogs });
        return { players: updatedPlayers, auditLogs: nextLogs };
      });
    },

    importValidatedRegistrations: (records, actor = 'Master Admin') => {
      let playersAdded = 0;
      let teamsCreated = 0;

      set((state) => {
        const nextPlayers = [...state.players];
        const nextTeams = [...state.teams];

        records.forEach((rec, idx) => {
          const existingIdx = nextPlayers.findIndex(
            (p) =>
              p.fullName.toLowerCase() === rec.fullName.toLowerCase() &&
              p.clubId === rec.matchedClubId
          );

          let primaryPlayerId: string;
          if (existingIdx >= 0) {
            const existing = nextPlayers[existingIdx];
            primaryPlayerId = existing.id;
            nextPlayers[existingIdx] = {
              ...existing,
              registeredSportIds: Array.from(
                new Set([...existing.registeredSportIds, rec.matchedSportId])
              ),
              registeredCategoryIds: Array.from(
                new Set([...existing.registeredCategoryIds, rec.matchedEventCategoryId])
              ),
            };
          } else {
            primaryPlayerId = `ply-csv-${Date.now().toString().slice(-5)}-${idx}`;
            nextPlayers.unshift({
              id: primaryPlayerId,
              fullName: rec.fullName,
              displayName: rec.displayName,
              avatar:
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop',
              clubId: rec.matchedClubId,
              gender: rec.gender,
              ageCategory: rec.ageCategory,
              registeredSportIds: [rec.matchedSportId],
              registeredCategoryIds: [rec.matchedEventCategoryId],
              stats: {
                matchesPlayed: 0,
                matchesWon: 0,
                medals: { gold: 0, silver: 0, bronze: 0 },
              },
              bio: `Imported via CSV (${rec.registrationRef})`,
            });
            playersAdded += 1;
          }

          if (rec.partnerName) {
            const partnerId = `ply-csv-p-${Date.now().toString().slice(-4)}-${idx}`;
            const pairName = `${rec.displayName} / ${rec.partnerName}`;
            const alreadyPair = nextTeams.some(
              (t) =>
                t.categoryId === rec.matchedEventCategoryId &&
                t.name.toLowerCase() === pairName.toLowerCase()
            );
            if (!alreadyPair) {
              nextTeams.unshift({
                id: `team-pair-${Date.now().toString().slice(-5)}-${idx}`,
                name: pairName,
                clubId: rec.matchedClubId,
                sportId: rec.matchedSportId,
                categoryId: rec.matchedEventCategoryId,
                captainPlayerId: primaryPlayerId,
                memberPlayerIds: [primaryPlayerId, partnerId],
              });
              teamsCreated += 1;
            }
          } else if (rec.teamName) {
            const existingTeamIdx = nextTeams.findIndex(
              (t) =>
                t.categoryId === rec.matchedEventCategoryId &&
                t.name.toLowerCase() === rec.teamName!.toLowerCase()
            );
            if (existingTeamIdx >= 0) {
              const t = nextTeams[existingTeamIdx];
              if (!t.memberPlayerIds.includes(primaryPlayerId)) {
                nextTeams[existingTeamIdx] = {
                  ...t,
                  memberPlayerIds: [...t.memberPlayerIds, primaryPlayerId],
                };
              }
            } else {
              nextTeams.unshift({
                id: `team-csv-${Date.now().toString().slice(-5)}-${idx}`,
                name: rec.teamName,
                clubId: rec.matchedClubId,
                sportId: rec.matchedSportId,
                categoryId: rec.matchedEventCategoryId,
                captainPlayerId: primaryPlayerId,
                memberPlayerIds: [primaryPlayerId],
              });
              teamsCreated += 1;
            }
          }
        });

        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'csv_registration_import',
          entityType: 'player',
          entityId: 'batch-import',
          summary: `Imported ${records.length} verified entries (${playersAdded} new athletes, ${teamsCreated} pairs/squads).`,
        });

        broadcastAll({
          players: nextPlayers,
          teams: nextTeams,
          auditLogs: nextLogs,
        });
        return { players: nextPlayers, teams: nextTeams, auditLogs: nextLogs };
      });

      return { playersAdded, teamsCreated };
    },

    createTeamOrPair: (input, actor = 'Master Admin') => {
      const created: Team = {
        id: `team-${Date.now().toString().slice(-6)}`,
        name: input.name.trim(),
        clubId: input.clubId,
        sportId: input.sportId,
        categoryId: input.categoryId,
        captainPlayerId: input.captainPlayerId || input.memberPlayerIds[0] || '',
        memberPlayerIds: input.memberPlayerIds,
      };
      set((state) => {
        const updatedTeams = [created, ...state.teams];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'create_team_pair',
          entityType: 'team',
          entityId: created.id,
          summary: `Created pair/team ${created.name} for category ${created.categoryId}.`,
        });

        broadcastAll({ teams: updatedTeams, auditLogs: nextLogs });
        return { teams: updatedTeams, auditLogs: nextLogs };
      });
      return created;
    },

    toggleSportEnabled: (sportId, actor = 'Master Admin') => {
      set((state) => {
        const exists = state.disabledSportIds.includes(sportId);
        const nextDisabled = exists
          ? state.disabledSportIds.filter((id) => id !== sportId)
          : [...state.disabledSportIds, sportId];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'toggle_sport_enabled',
          entityType: 'sport',
          entityId: sportId,
          summary: `${exists ? 'Enabled' : 'Disabled'} sport ${sportId} on public portal.`,
        });

        broadcastAll({ disabledSportIds: nextDisabled, auditLogs: nextLogs });
        return { disabledSportIds: nextDisabled, auditLogs: nextLogs };
      });
    },

    toggleCategoryEnabled: (categoryId, actor = 'Master Admin') => {
      set((state) => {
        const exists = state.disabledCategoryIds.includes(categoryId);
        const nextDisabled = exists
          ? state.disabledCategoryIds.filter((id) => id !== categoryId)
          : [...state.disabledCategoryIds, categoryId];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'toggle_category_enabled',
          entityType: 'category',
          entityId: categoryId,
          summary: `${exists ? 'Enabled' : 'Disabled'} category ${categoryId}.`,
        });

        broadcastAll({ disabledCategoryIds: nextDisabled, auditLogs: nextLogs });
        return { disabledCategoryIds: nextDisabled, auditLogs: nextLogs };
      });
    },

    updateChampionshipSettings: (updates, actor = 'Master Admin') => {
      set((state) => {
        const nextSettings = { ...state.championshipSettings, ...updates };
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'update_championship_settings',
          entityType: 'settings',
          entityId: 'nmsc-2026-27',
          summary: `Updated championship configuration (${Object.keys(updates).join(', ')}).`,
        });

        broadcastAll({ championshipSettings: nextSettings, auditLogs: nextLogs });
        return { championshipSettings: nextSettings, auditLogs: nextLogs };
      });
    },

    addAnnouncement: (announcement, actor = 'Master Admin') => {
      const created: Announcement = {
        ...announcement,
        id: `ann-${Date.now().toString().slice(-6)}`,
      };
      set((state) => {
        const nextAnnouncements = [created, ...state.announcements];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'publish_announcement',
          entityType: 'settings',
          entityId: created.id,
          summary: `Published announcement: ${created.title}.`,
        });

        broadcastAll({ announcements: nextAnnouncements, auditLogs: nextLogs });
        return { announcements: nextAnnouncements, auditLogs: nextLogs };
      });
    },

    deleteAnnouncement: (id, actor = 'Master Admin') => {
      set((state) => {
        const nextAnnouncements = state.announcements.filter((a) => a.id !== id);
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'delete_announcement',
          entityType: 'settings',
          entityId: id,
          summary: `Removed announcement ${id}.`,
        });

        broadcastAll({ announcements: nextAnnouncements, auditLogs: nextLogs });
        return { announcements: nextAnnouncements, auditLogs: nextLogs };
      });
    },

    addRuleBook: (ruleBook, actor = 'Master Admin') => {
      const created: RuleBook = {
        ...ruleBook,
        id: `rb-${Date.now().toString().slice(-6)}`,
      };
      set((state) => {
        const nextRuleBooks = [created, ...state.ruleBooks];
        const nextLogs = prependAuditEntry(state.auditLogs, {
          actor,
          action: 'add_rulebook',
          entityType: 'settings',
          entityId: created.id,
          summary: `Published official rule book: ${created.title}.`,
        });

        broadcastAll({ ruleBooks: nextRuleBooks, auditLogs: nextLogs });
        return { ruleBooks: nextRuleBooks, auditLogs: nextLogs };
      });
    },

    applyRealtimeMatchScore: (matchId, scoreState, scoreVersion, actor = 'Supabase Realtime') => {
      set((state) => {
        let updatedTarget: Match | undefined;
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchId) return m;
          if (
            typeof scoreVersion === 'number' &&
            typeof m.scoreVersion === 'number' &&
            scoreVersion <= m.scoreVersion
          ) {
            return m;
          }
          const summary =
            (scoreState && typeof scoreState.lastActionSummary === 'string'
              ? scoreState.lastActionSummary
              : m.score.summaryText) || 'Score synced';
          updatedTarget = {
            ...m,
            scoreState,
            scoreVersion: scoreVersion ?? (m.scoreVersion || 1) + 1,
            score: { ...m.score, summaryText: summary },
            status: m.status === 'upcoming' || m.status === 'scheduled' ? 'live' : m.status,
            lastUpdated: 'Just now',
            scoreHistory: [
              {
                id: `upd-rt-${Date.now()}`,
                timestamp: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }),
                actor,
                description: summary,
                scoreSnapshot: m.score,
              },
              ...m.scoreHistory,
            ].slice(0, 50),
          };
          return updatedTarget;
        });

        if (!updatedTarget) return {};

        let updatedBrackets = state.brackets;
        const catBracket = state.brackets[updatedTarget.categoryId];
        if (catBracket) {
          const brkCopy: KnockoutBracket = JSON.parse(JSON.stringify(catBracket));
          const node = findBracketNode(
            brkCopy,
            updatedTarget.bracketNodeId || updatedTarget.id
          );
          if (node) {
            const pair = getCompactScorePair(updatedTarget);
            node.p1Score = pair.s1;
            node.p2Score = pair.s2;
            node.scoreSummary = updatedTarget.score.summaryText;
            updatedBrackets = { ...state.brackets, [updatedTarget.categoryId]: brkCopy };
          }
        }

        return { matches: updatedMatches, brackets: updatedBrackets };
      });
    },

    applyRealtimeMatchRow: (matchPatch) => {
      set((state) => {
        let changed = false;
        const updatedMatches = state.matches.map((m) => {
          if (m.id !== matchPatch.id) return m;
          changed = true;
          return {
            ...m,
            ...matchPatch,
            lastUpdated: 'Synced just now',
          };
        });
        return changed ? { matches: updatedMatches } : {};
      });
    },

    applyRealtimeBracketSnapshot: (categoryId, bracket) => {
      set((state) => {
        const nextBrackets = { ...state.brackets, [categoryId]: bracket };
        const syncedMatches = syncBracketToMatches(
          state.matches,
          bracket,
          state.categoryRuleConfigs[categoryId]
        );
        return { brackets: nextBrackets, matches: syncedMatches };
      });
    },

    hasProcessedActionKey: (idempotencyKey) => {
      return get().processedActionKeys.includes(idempotencyKey);
    },

    markActionKeyProcessed: (idempotencyKey) => {
      set((state) => ({
        processedActionKeys: [idempotencyKey, ...state.processedActionKeys].slice(0, 200),
      }));
    },

    setLiveLoading: () => set({ liveStatus: 'loading', liveError: null }),
    setLiveError: (msg) => set({ liveStatus: 'error', liveError: msg }),
    setLiveHydratedState: (payload) =>
      set({
        matches: normalizeFeaturedMatches(payload.matches, payload.championshipSettings.maxFeaturedMatches || 3),
        brackets: payload.brackets,
        categoryRuleConfigs: payload.categoryRuleConfigs,
        officials: payload.officials,
        headUmpireTeamAssignments: payload.headUmpireTeamAssignments || [],
        players: payload.players,
        teams: payload.teams,
        announcements: payload.announcements,
        ruleBooks: payload.ruleBooks,
        disabledSportIds: payload.disabledSportIds,
        disabledCategoryIds: payload.disabledCategoryIds,
        championshipSettings: payload.championshipSettings,
        auditLogs: payload.auditLogs,
        eventUuidByCode: payload.eventUuidByCode,
        eventCodeByUuid: payload.eventCodeByUuid,
        liveStatus: 'ready',
        liveError: null,
      }),
    upsertLiveMatch: (match) =>
      set((state) => {
        const exists = state.matches.some((m) => m.id === match.id);
        const rawNext = exists
          ? state.matches.map((m) => (m.id === match.id ? match : m))
          : [match, ...state.matches];
        const nextOfficials =
          state.officials.length > 0
            ? state.officials.map((off) => {
                const withoutMatch = off.assignedMatchIds.filter((id) => id !== match.id);
                if (match.assignedOfficialId && off.id === match.assignedOfficialId) {
                  return { ...off, assignedMatchIds: [...withoutMatch, match.id] };
                }
                return withoutMatch.length !== off.assignedMatchIds.length
                  ? { ...off, assignedMatchIds: withoutMatch }
                  : off;
              })
            : state.officials;
        return {
          matches: normalizeFeaturedMatches(rawNext, state.championshipSettings.maxFeaturedMatches || 3),
          officials: nextOfficials,
        };
      }),
    setLiveOfficials: (officials, teamLinks) =>
      set((state) => ({
        officials,
        headUmpireTeamAssignments: teamLinks ?? state.headUmpireTeamAssignments,
      })),
  };
});
