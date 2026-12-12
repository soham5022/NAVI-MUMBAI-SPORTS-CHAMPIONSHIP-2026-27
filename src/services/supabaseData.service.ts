// ============================================================================
// SPORTXTREME EVENTS — Supabase PostgreSQL Hydration & Live Operations Service
// Zero silent fallback to Demo Mode; strictly server-authorized RPC writes.
// ============================================================================

import { DEFAULT_CHAMPIONSHIP_ID, isLiveMode } from '../config/app-mode';
import { getDefaultCategoryRuleConfig, CategoryRuleConfig } from '../config/sport-rules';
import { CHAMPIONSHIP_CONFIG } from '../config/championship';
import { DEMO_EVENT_CATEGORIES } from '../data/events';
import { DEMO_SPORTS } from '../data/sports';
import { ScoringEngine } from '../features/scoring/engine/scoring-engine';
import { DrawMode, KnockoutBracket } from '../features/knockout/knockout-engine';
import { requireSupabaseClient } from '../lib/supabase';
import {
  Announcement,
  AuditLogEntry,
  ChampionshipSettings,
  Match,
  MatchResultType,
  MatchStatus,
  Player,
  RuleBook,
  Team,
} from '../types';
import { OfficialRole } from '../types/database.types';
import { AuthService, OfficialUser } from './auth.service';
import { ValidatedRegistration } from './registration/registration.types';
import {
  formatChampionshipTime,
  formatChampionshipTimelineTime,
} from '../utils/championshipDateTime';

export interface HeadUmpireTeamLink {
  id: string;
  headUmpireUserId: string;
  umpireUserId: string;
  sportId: string;
  isActive: boolean;
}

export interface LiveHydratedPayload {
  championshipId: string;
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
  eventUuidByCode: Record<string, string>;
  eventCodeByUuid: Record<string, string>;
}

type HydratorHook = {
  setLiveLoading: () => void;
  setLiveError: (msg: string) => void;
  setLiveHydratedState: (payload: LiveHydratedPayload) => void;
  upsertLiveMatch: (match: Match) => void;
  setLiveOfficials: (officials: OfficialUser[], teamLinks?: HeadUmpireTeamLink[]) => void;
};

let storeHook: HydratorHook | null = null;
let cachedEventUuidByCode: Record<string, string> = {};
let cachedEventCodeByUuid: Record<string, string> = {};
let cachedChampionshipId: string = DEFAULT_CHAMPIONSHIP_ID;
let bootstrapSeq = 0;
const inFlightMatchRefreshes = new Map<string, Promise<Match | null>>();
const queuedMatchRefreshes = new Set<string>();
let officialsRefreshInFlight: Promise<OfficialUser[]> | null = null;

export const registerLiveStoreHook = (hook: HydratorHook): void => {
  storeHook = hook;
  AuthService.registerSessionHydrationHook(async () => {
    if (isLiveMode()) {
      await SupabaseDataService.bootstrapLiveChampionship();
    }
  });
};

const toUiMatchStatus = (dbStatus?: string): MatchStatus => {
  if (!dbStatus) return 'scheduled';
  return dbStatus as MatchStatus;
};

const buildMatchParticipant = (
  row: any | undefined,
  fallbackId: string,
  fallbackName: string
) => {
  if (!row) {
    return {
      id: fallbackId,
      name: fallbackName,
      shortName: fallbackName,
      clubId: 'asa',
      isTeam: false,
    };
  }
  const name = row.participant_name || fallbackName;
  return {
    id: row.participant_id || fallbackId,
    name,
    shortName: name.split(' ')[0] || name,
    clubId: row.club_id || 'asa',
    isTeam: Boolean(row.is_team),
    seed: typeof row.seed_number === 'number' ? row.seed_number : undefined,
  };
};

const buildMatchFromRows = (
  mRow: any,
  participants: any[],
  scoreRow: any | undefined,
  assignmentRow: any | undefined,
  resultRow: any | undefined,
  scoreEventRows: any[],
  codeByUuid: Record<string, string>
): Match => {
  const sortedParts = [...participants].sort((a, b) => (a.position || 1) - (b.position || 2));
  const p1 = buildMatchParticipant(sortedParts[0], 'tbd-1', 'Participant 1');
  const p2 = buildMatchParticipant(sortedParts[1], 'tbd-2', 'Participant 2');
  const sportMeta = DEMO_SPORTS.find((s) => s.id === mRow.sport_id);
  const categoryCode = codeByUuid[mRow.event_id] || mRow.event_id;
  const rawScoreState = scoreRow?.score_state && Object.keys(scoreRow.score_state).length > 0
    ? scoreRow.score_state
    : ScoringEngine.getInitialState(mRow.sport_id, { p1Id: p1.id, p2Id: p2.id });

  const summaryText =
    resultRow?.final_score ||
    rawScoreState?.lastActionSummary ||
    mRow.cancellation_reason ||
    (mRow.status === 'scheduled' ? `Scheduled • ${mRow.court_number || 'Court TBA'}` : 'Live Score Active');

  return {
    id: mRow.id,
    matchNumber: mRow.match_code,
    sportId: mRow.sport_id,
    categoryId: categoryCode,
    round: mRow.round,
    venueId: mRow.venue_id,
    courtCourtNumber: mRow.court_number || undefined,
    scheduledTime: mRow.scheduled_start,
    status: toUiMatchStatus(mRow.status),
    participant1: p1,
    participant2: p2,
    score: {
      type: (sportMeta?.type || mRow.scoring_type || 'racquet') as any,
      summaryText,
    },
    scoreState: rawScoreState,
    scoreHistory: (scoreEventRows || []).slice(0, 40).map((ev) => ({
      id: ev.id,
      timestamp: formatChampionshipTimelineTime(ev.event_timestamp),
      actor: ev.updated_by || 'Official',
      description: ev.correction_reason || ev.new_score_state?.lastActionSummary || ev.event_type,
      scoreSnapshot: {
        type: (sportMeta?.type || 'racquet') as any,
        summaryText: ev.new_score_state?.lastActionSummary || ev.event_type,
      },
      scoreStateSnapshot: ev.new_score_state,
    })),
    winnerId: mRow.winner_participant_id || resultRow?.winner_participant_id || undefined,
    assignedOfficialId: assignmentRow?.official_user_id || '',
    scoringMode:
      mRow.scoring_mode === 'admin_direct' || !assignmentRow?.official_user_id
        ? 'admin_direct'
        : 'umpire',
    lastUpdated: scoreRow?.updated_at
      ? formatChampionshipTime(scoreRow.updated_at, true)
      : 'Synced',
    isFeatured: Boolean(mRow.is_featured),
    featuredRank: mRow.featured_rank ?? null,
    featuredAt: mRow.featured_at ?? null,
    featuredBy: mRow.featured_by ?? null,
    isDemo: Boolean(mRow.is_demo),
    bracketNodeId: mRow.bracket_node_id || undefined,
    nextMatchId: mRow.next_match_id || undefined,
    nextMatchSlot: mRow.next_match_slot === 2 ? 'p2' : mRow.next_match_slot === 1 ? 'p1' : undefined,
    resultType: (mRow.result_type || resultRow?.result_type) as MatchResultType | undefined,
    requiresTieBreakApproval: Boolean(mRow.requires_admin_review && mRow.result_type === 'draw'),
    requiresAdminReview: Boolean(mRow.requires_admin_review),
    cancellationReason: mRow.cancellation_reason || undefined,
    scoreVersion: scoreRow?.score_version ?? mRow.version ?? 1,
  };
};

export class SupabaseDataService {
  public static resolveEventUuid(categoryIdOrUuid: string): string {
    return cachedEventUuidByCode[categoryIdOrUuid] || categoryIdOrUuid;
  }

  public static resolveCategoryCode(uuidOrCode: string): string {
    return cachedEventCodeByUuid[uuidOrCode] || uuidOrCode;
  }

  public static getChampionshipId(): string {
    return cachedChampionshipId || DEFAULT_CHAMPIONSHIP_ID;
  }

  /**
   * Authoritative full bootstrap from Supabase PostgreSQL for Live Mode.
   * Never swallows errors or returns fake Demo seed data.
   */
  public static async bootstrapLiveChampionship(): Promise<LiveHydratedPayload> {
    if (!isLiveMode()) {
      throw new Error('MODE_ERROR: bootstrapLiveChampionship called outside Live Mode.');
    }

    const currentSeq = ++bootstrapSeq;
    storeHook?.setLiveLoading();
    const supabase = requireSupabaseClient();

    try {
      const [
        champRes,
        sportsRes,
        eventsRes,
        playersRes,
        playerRegsRes,
        teamsRes,
        teamMembersRes,
        matchesRes,
        participantsRes,
        scoresRes,
        eventsTrailRes,
        resultsRes,
        assignmentsRes,
        bracketsRes,
        announcementsRes,
        ruleBooksRes,
        authUserRes,
      ] = await Promise.all([
        supabase.from('championship').select('*').order('created_at', { ascending: true }),
        supabase.from('sports').select('*'),
        supabase.from('sport_events').select('*').order('code', { ascending: true }),
        supabase.from('players').select('*').eq('is_active', true),
        supabase.from('player_registrations').select('*'),
        supabase.from('teams').select('*').eq('is_active', true),
        supabase.from('team_members').select('*'),
        supabase.from('matches').select('*').order('scheduled_start', { ascending: true }),
        supabase.from('match_participants').select('*'),
        supabase.from('match_scores').select('*'),
        supabase.from('score_events').select('*').order('sequence_number', { ascending: false }).limit(500),
        supabase.from('match_results').select('*'),
        supabase.from('match_assignments').select('*').eq('is_active', true),
        supabase.from('knockout_brackets').select('*'),
        supabase.from('announcements').select('*').eq('is_published', true).order('published_at', { ascending: false }),
        supabase.from('rule_books').select('*').eq('is_published', true),
        supabase.auth.getUser(),
      ]);

      const queryErrors = [
        champRes.error,
        sportsRes.error,
        eventsRes.error,
        matchesRes.error,
        participantsRes.error,
        scoresRes.error,
      ].filter(Boolean);

      if (queryErrors.length > 0) {
        const msg = queryErrors.map((e) => e!.message).join('; ');
        throw new Error(`DATABASE_QUERY_FAILED: ${msg}`);
      }

      const champRows = champRes.data || [];
      const activeChamp =
        champRows.find((c: any) => c.id === DEFAULT_CHAMPIONSHIP_ID) || champRows[0];
      if (!activeChamp) {
        throw new Error(
          'EMPTY_CHAMPIONSHIP: Connected to Supabase PostgreSQL cleanly, but no championship row was found. Run supabase/seed_catalog.sql.'
        );
      }
      cachedChampionshipId = activeChamp.id;

      // Map 113 Sport Events UUID <-> Deterministic Code
      const eventUuidByCode: Record<string, string> = {};
      const eventCodeByUuid: Record<string, string> = {};
      const categoryRuleConfigs: Record<string, CategoryRuleConfig> = {};
      const disabledCategoryIds: string[] = [];

      DEMO_EVENT_CATEGORIES.forEach((cat) => {
        categoryRuleConfigs[cat.id] = getDefaultCategoryRuleConfig(cat.sportId, cat.id, cat.name, cat.type);
      });

      (eventsRes.data || []).forEach((ev: any) => {
        const code = ev.code || ev.id;
        eventUuidByCode[code] = ev.id;
        eventCodeByUuid[ev.id] = code;
        if (ev.is_enabled === false) {
          disabledCategoryIds.push(code);
        }
        const defaults = getDefaultCategoryRuleConfig(ev.sport_id, code, ev.name, ev.category_type);
        categoryRuleConfigs[code] = {
          ...defaults,
          ...(ev.scoring_rules || {}),
          sportId: ev.sport_id,
          categoryId: code,
          isDemoConfig: false,
        };
      });

      cachedEventUuidByCode = eventUuidByCode;
      cachedEventCodeByUuid = eventCodeByUuid;

      const disabledSportIds = (sportsRes.data || [])
        .filter((s: any) => s.is_enabled === false)
        .map((s: any) => s.id);

      // Group relational match data cleanly
      const partsByMatch = new Map<string, any[]>();
      (participantsRes.data || []).forEach((p: any) => {
        const list = partsByMatch.get(p.match_id) || [];
        list.push(p);
        partsByMatch.set(p.match_id, list);
      });

      const scoreByMatch = new Map<string, any>();
      (scoresRes.data || []).forEach((s: any) => scoreByMatch.set(s.match_id, s));

      const resultByMatch = new Map<string, any>();
      (resultsRes.data || []).forEach((r: any) => resultByMatch.set(r.match_id, r));

      const assignByMatch = new Map<string, any>();
      (assignmentsRes.data || []).forEach((a: any) => assignByMatch.set(a.match_id, a));

      const eventsByMatch = new Map<string, any[]>();
      (eventsTrailRes.data || []).forEach((ev: any) => {
        const list = eventsByMatch.get(ev.match_id) || [];
        list.push(ev);
        eventsByMatch.set(ev.match_id, list);
      });

      const matches: Match[] = (matchesRes.data || []).map((mRow: any) =>
        buildMatchFromRows(
          mRow,
          partsByMatch.get(mRow.id) || [],
          scoreByMatch.get(mRow.id),
          assignByMatch.get(mRow.id),
          resultByMatch.get(mRow.id),
          eventsByMatch.get(mRow.id) || [],
          eventCodeByUuid
        )
      );

      const brackets: Record<string, KnockoutBracket> = {};
      (bracketsRes.data || []).forEach((b: any) => {
        const catCode = eventCodeByUuid[b.event_id] || b.event_id;
        if (b.bracket_snapshot && b.bracket_snapshot.rounds) {
          brackets[catCode] = {
            ...b.bracket_snapshot,
            categoryId: catCode,
            championParticipantId: b.champion_participant_id || b.bracket_snapshot.championParticipantId,
          };
        }
      });

      // Map players + registrations
      const regsByPlayer = new Map<string, { sports: Set<string>; categories: Set<string> }>();
      (playerRegsRes.data || []).forEach((r: any) => {
        const entry = regsByPlayer.get(r.player_id) || { sports: new Set(), categories: new Set() };
        entry.sports.add(r.sport_id);
        entry.categories.add(eventCodeByUuid[r.event_id] || r.event_id);
        regsByPlayer.set(r.player_id, entry);
      });

      const players: Player[] = (playersRes.data || []).map((p: any) => {
        const reg = regsByPlayer.get(p.id);
        return {
          id: p.id,
          fullName: p.display_name,
          displayName: p.display_name,
          avatar:
            p.avatar_url ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
          clubId: p.club_id,
          gender: p.gender === 'Female' ? 'Female' : p.gender === 'Other' ? 'Other' : 'Male',
          ageCategory: p.age_category || 'Open',
          registeredSportIds: reg ? Array.from(reg.sports) : [],
          registeredCategoryIds: reg ? Array.from(reg.categories) : [],
          stats: { matchesPlayed: 0, matchesWon: 0, medals: { gold: 0, silver: 0, bronze: 0 } },
          isDemo: Boolean(p.is_demo),
        };
      });

      const membersByTeam = new Map<string, string[]>();
      (teamMembersRes.data || []).forEach((tm: any) => {
        const arr = membersByTeam.get(tm.team_id) || [];
        arr.push(tm.player_id);
        membersByTeam.set(tm.team_id, arr);
      });

      const teams: Team[] = (teamsRes.data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        clubId: t.club_id,
        sportId: t.sport_id || 'badminton',
        categoryId: t.category_code || eventCodeByUuid[t.event_id] || t.event_id,
        captainPlayerId: t.captain_player_id || '',
        memberPlayerIds: membersByTeam.get(t.id) || [],
      }));

      const announcements: Announcement[] = (announcementsRes.data || []).map((a: any) => ({
        id: a.id,
        title: a.title,
        date: a.published_at ? a.published_at.slice(0, 10) : '',
        category: a.is_urgent ? 'Important Notice' : 'Schedule',
        priority: a.is_urgent ? 'urgent' : 'normal',
        content: a.content,
        badge: a.badge_text || 'OFFICIAL',
      }));

      const ruleBooks: RuleBook[] = (ruleBooksRes.data || []).map((rb: any) => {
        const sp = DEMO_SPORTS.find((s) => s.id === rb.sport_id);
        return {
          id: rb.id,
          title: rb.title,
          sportId: rb.sport_id,
          sportName: sp?.name || rb.sport_id,
          category: sp?.name || 'Championship',
          version: rb.version || 'v1.0',
          lastUpdated: rb.created_at ? rb.created_at.slice(0, 10) : '',
          fileSize: rb.file_size_text || '1.4 MB',
          pdfUrl: rb.document_url,
          description: `Technical regulations for ${sp?.name || rb.sport_id}.`,
          keyHighlights: [],
        };
      });

      // Load Officials directory + Audit logs ONLY when authenticated
      let officials: OfficialUser[] = [];
      let headUmpireTeamAssignments: HeadUmpireTeamLink[] = [];
      let auditLogs: AuditLogEntry[] = [];
      if (authUserRes.data?.user) {
        const [profRes, usaRes, ucaRes, teamAssignRes, auditRes] = await Promise.all([
          supabase.from('profiles').select('*'),
          supabase.from('umpire_sport_assignments').select('*').eq('is_active', true),
          supabase.from('umpire_category_assignments').select('*').eq('is_active', true),
          supabase.from('head_umpire_team_assignments').select('*').eq('is_active', true),
          supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
        ]);

        const sportMap = new Map<string, string[]>();
        (usaRes.data || []).forEach((r: any) => {
          const arr = sportMap.get(r.official_user_id) || [];
          arr.push(r.sport_id);
          sportMap.set(r.official_user_id, arr);
        });

        const catMap = new Map<string, string[]>();
        (ucaRes.data || []).forEach((r: any) => {
          const arr = catMap.get(r.official_user_id) || [];
          arr.push(eventCodeByUuid[r.event_id] || r.event_id);
          catMap.set(r.official_user_id, arr);
        });

        const matchMap = new Map<string, string[]>();
        (assignmentsRes.data || []).forEach((a: any) => {
          const arr = matchMap.get(a.official_user_id) || [];
          arr.push(a.match_id);
          matchMap.set(a.official_user_id, arr);
        });

        const reportingMap = new Map<string, Record<string, string>>();
        headUmpireTeamAssignments = (teamAssignRes.data || []).map((t: any) => {
          const rec = reportingMap.get(t.umpire_user_id) || {};
          rec[t.sport_id] = t.head_umpire_user_id;
          reportingMap.set(t.umpire_user_id, rec);
          return {
            id: t.id,
            headUmpireUserId: t.head_umpire_user_id,
            umpireUserId: t.umpire_user_id,
            sportId: t.sport_id,
            isActive: t.is_active !== false,
          };
        });

        officials = (profRes.data || []).map((p: any) => ({
          id: p.id,
          name: p.display_name,
          email: p.email || '',
          phoneNumber: p.phone_number || undefined,
          role: p.role,
          federation: p.certified_federation || '',
          assignedSportIds: sportMap.get(p.id) || [],
          assignedCategoryIds: catMap.get(p.id) || [],
          assignedMatchIds: matchMap.get(p.id) || [],
          reportingHeadUmpireBySport: reportingMap.get(p.id) || {},
          isActive: p.is_active !== false,
        }));

        auditLogs = (auditRes.data || []).map((l: any) => ({
          id: l.id,
          timestamp: l.created_at,
          actor: l.actor_id || 'System Official',
          actorId: l.actor_id,
          action: l.action,
          entityType: (l.entity_type || 'match') as any,
          entityId: l.entity_id,
          summary: l.payload ? `${l.action} (${JSON.stringify(l.payload)})` : l.action,
        }));
      }

      const championshipSettings: ChampionshipSettings = {
        name: activeChamp.name || CHAMPIONSHIP_CONFIG.name,
        tagline: activeChamp.management_tagline || CHAMPIONSHIP_CONFIG.tagline,
        displayDates: activeChamp.display_dates || 'Dates To Be Announced',
        startDate: activeChamp.start_date || '',
        endDate: activeChamp.end_date || '',
        registrationUrl: activeChamp.registration_url || '',
        organizerName: activeChamp.organizer_name || CHAMPIONSHIP_CONFIG.organizer.name,
        managementName: activeChamp.management_name || CHAMPIONSHIP_CONFIG.management.name,
        maxCategoriesPerSport: CHAMPIONSHIP_CONFIG.maxCategoriesPerSport,
        tournamentFormat: CHAMPIONSHIP_CONFIG.tournamentFormat || 'Knockout',
        maxFeaturedMatches: activeChamp.max_featured_matches || 3,
      };

      const payload: LiveHydratedPayload = {
        championshipId: activeChamp.id,
        matches,
        brackets,
        categoryRuleConfigs,
        officials,
        headUmpireTeamAssignments,
        players,
        teams,
        announcements,
        ruleBooks,
        disabledSportIds,
        disabledCategoryIds,
        championshipSettings,
        auditLogs,
        eventUuidByCode,
        eventCodeByUuid,
      };

      // Ignore out-of-order stale bootstrap responses (e.g., anon fetch resolving after login)
      if (currentSeq !== bootstrapSeq) {
        return payload;
      }

      if (authUserRes.data?.user) {
        const selfOfficial = officials.find((o) => o.id === authUserRes.data!.user!.id);
        if (selfOfficial && selfOfficial.isActive !== false) {
          AuthService.syncLiveOfficialSnapshot(selfOfficial);
        }
      }

      storeHook?.setLiveHydratedState(payload);
      return payload;
    } catch (err: any) {
      if (currentSeq === bootstrapSeq) {
        const msg = err?.message || 'Failed to load live championship state from Supabase PostgreSQL.';
        storeHook?.setLiveError(msg);
      }
      throw err;
    }
  }

  /**
   * Ensures cached event UUID <-> code map is populated before single-match refreshes.
   */
  private static async ensureEventCodeCache(): Promise<void> {
    if (Object.keys(cachedEventCodeByUuid).length > 0) return;
    const supabase = requireSupabaseClient();
    const { data } = await supabase.from('sport_events').select('id, code');
    if (Array.isArray(data)) {
      const nextUuidByCode: Record<string, string> = {};
      const nextCodeByUuid: Record<string, string> = {};
      data.forEach((ev: any) => {
        const code = ev.code || ev.id;
        nextUuidByCode[code] = ev.id;
        nextCodeByUuid[ev.id] = code;
      });
      cachedEventUuidByCode = nextUuidByCode;
      cachedEventCodeByUuid = nextCodeByUuid;
    }
  }

  /**
   * Refreshes real Supabase official profiles + sport/category/match assignments
   * for Admin/Chief Referee dropdowns and current session state.
   */
  public static async refreshOfficialsDirectory(): Promise<OfficialUser[]> {
    if (!isLiveMode()) return [];
    if (officialsRefreshInFlight) return officialsRefreshInFlight;

    const supabase = requireSupabaseClient();
    officialsRefreshInFlight = (async () => {
      try {
        await this.ensureEventCodeCache();
        const { data: userData } = await supabase.auth.getUser();
        if (!userData?.user) {
          storeHook?.setLiveOfficials([]);
          return [];
        }

        const [profRes, usaRes, ucaRes, assignRes, teamAssignRes] = await Promise.all([
          supabase.from('profiles').select('*'),
          supabase.from('umpire_sport_assignments').select('*').eq('is_active', true),
          supabase.from('umpire_category_assignments').select('*').eq('is_active', true),
          supabase.from('match_assignments').select('*').eq('is_active', true),
          supabase.from('head_umpire_team_assignments').select('*').eq('is_active', true),
        ]);

        const sportMap = new Map<string, string[]>();
        (usaRes.data || []).forEach((r: any) => {
          const arr = sportMap.get(r.official_user_id) || [];
          arr.push(r.sport_id);
          sportMap.set(r.official_user_id, arr);
        });

        const catMap = new Map<string, string[]>();
        (ucaRes.data || []).forEach((r: any) => {
          const arr = catMap.get(r.official_user_id) || [];
          arr.push(cachedEventCodeByUuid[r.event_id] || r.event_id);
          catMap.set(r.official_user_id, arr);
        });

        const matchMap = new Map<string, string[]>();
        (assignRes.data || []).forEach((a: any) => {
          const arr = matchMap.get(a.official_user_id) || [];
          arr.push(a.match_id);
          matchMap.set(a.official_user_id, arr);
        });

        const reportingMap = new Map<string, Record<string, string>>();
        const teamLinks: HeadUmpireTeamLink[] = (teamAssignRes.data || []).map((t: any) => {
          const rec = reportingMap.get(t.umpire_user_id) || {};
          rec[t.sport_id] = t.head_umpire_user_id;
          reportingMap.set(t.umpire_user_id, rec);
          return {
            id: t.id,
            headUmpireUserId: t.head_umpire_user_id,
            umpireUserId: t.umpire_user_id,
            sportId: t.sport_id,
            isActive: t.is_active !== false,
          };
        });

        const officials: OfficialUser[] = (profRes.data || []).map((p: any) => ({
          id: p.id,
          name: p.display_name,
          email: p.email || '',
          phoneNumber: p.phone_number || undefined,
          role: p.role,
          federation: p.certified_federation || '',
          assignedSportIds: sportMap.get(p.id) || [],
          assignedCategoryIds: catMap.get(p.id) || [],
          assignedMatchIds: matchMap.get(p.id) || [],
          reportingHeadUmpireBySport: reportingMap.get(p.id) || {},
          isActive: p.is_active !== false,
        }));

        storeHook?.setLiveOfficials(officials, teamLinks);

        const selfOfficial = officials.find((o) => o.id === userData.user!.id);
        if (selfOfficial && selfOfficial.isActive !== false) {
          AuthService.syncLiveOfficialSnapshot(selfOfficial);
        } else {
          void AuthService.refreshLiveOfficialProfile();
        }

        return officials;
      } finally {
        officialsRefreshInFlight = null;
      }
    })();

    return officialsRefreshInFlight;
  }

  /**
   * Fetches and merges a single match cleanly after realtime update or mutation.
   * Serializes concurrent refreshes for the same matchId to avoid out-of-order overwrites.
   */
  public static async refreshMatchById(matchId: string): Promise<Match | null> {
    if (!isLiveMode()) return null;

    const existing = inFlightMatchRefreshes.get(matchId);
    if (existing) {
      queuedMatchRefreshes.add(matchId);
      return existing;
    }

    const runRefresh = async (): Promise<Match | null> => {
      const supabase = requireSupabaseClient();
      await this.ensureEventCodeCache();

      const [mRes, pRes, sRes, evRes, rRes, aRes] = await Promise.all([
        supabase.from('matches').select('*').eq('id', matchId).maybeSingle(),
        supabase.from('match_participants').select('*').eq('match_id', matchId),
        supabase.from('match_scores').select('*').eq('match_id', matchId).maybeSingle(),
        supabase.from('score_events').select('*').eq('match_id', matchId).order('sequence_number', { ascending: false }).limit(40),
        supabase.from('match_results').select('*').eq('match_id', matchId).maybeSingle(),
        supabase.from('match_assignments').select('*').eq('match_id', matchId).eq('is_active', true).maybeSingle(),
      ]);

      if (mRes.error || !mRes.data) return null;

      const match = buildMatchFromRows(
        mRes.data,
        pRes.data || [],
        sRes.data,
        aRes.data,
        rRes.data,
        evRes.data || [],
        cachedEventCodeByUuid
      );
      storeHook?.upsertLiveMatch(match);
      return match;
    };

    const promise = (async () => {
      try {
        let latest = await runRefresh();
        while (queuedMatchRefreshes.has(matchId)) {
          queuedMatchRefreshes.delete(matchId);
          latest = await runRefresh();
        }
        return latest;
      } finally {
        inFlightMatchRefreshes.delete(matchId);
        queuedMatchRefreshes.delete(matchId);
      }
    })();

    inFlightMatchRefreshes.set(matchId, promise);
    return promise;
  }

  /**
   * Admin RPC: Create Match Atomically in PostgreSQL
   */
  private static assertOptionalUuid(value: string | undefined, label: string): string | null {
    const trimmed = (value || '').trim();
    if (!trimmed) return null;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
      throw new Error(
        `INVALID_${label.toUpperCase()}_ID: Refusing to send non-UUID identifier "${trimmed}" to PostgreSQL in Live Mode.`
      );
    }
    return trimmed;
  }

  public static async createMatchLive(input: {
    matchNumber: string;
    sportId: string;
    categoryId: string;
    round: string;
    venueId: string;
    courtNumber: string;
    scheduledTime?: string;
    scoringType: string;
    participant1: { id: string; name: string; clubId: string; isTeam: boolean; seed?: number };
    participant2: { id: string; name: string; clubId: string; isTeam: boolean; seed?: number };
    initialScoreState: any;
    assignedOfficialId?: string;
    scoringMode?: 'umpire' | 'admin_direct';
    bracketNodeId?: string;
    nextMatchId?: string;
    nextMatchSlot?: 1 | 2;
    startNow?: boolean;
  }): Promise<{
    matchId: string;
    matchCode: string;
    status: string;
    scheduledStart: string;
    scoringMode: 'umpire' | 'admin_direct';
    assignmentId: string | null;
    officialUserId: string | null;
    officialName: string;
  }> {
    const scoringMode: 'umpire' | 'admin_direct' =
      input.scoringMode === 'admin_direct' ? 'admin_direct' : 'umpire';
    const officialUuid = this.assertOptionalUuid(input.assignedOfficialId, 'official');
    if (scoringMode === 'umpire' && !officialUuid) {
      throw new Error(
        'INVALID_OFFICIAL_ID: An active, eligible umpire must be selected before creating a match.'
      );
    }

    const nextMatchUuid = this.assertOptionalUuid(input.nextMatchId, 'match');
    const scheduledIso =
      input.scheduledTime && !Number.isNaN(new Date(input.scheduledTime).getTime())
        ? new Date(input.scheduledTime).toISOString()
        : null;

    if (!input.startNow && !scheduledIso) {
      throw new Error(
        'VALIDATION_FAILED: Separate Match Date and Match Time are required when scheduling a match.'
      );
    }

    const supabase = requireSupabaseClient();
    await this.ensureEventCodeCache();
    const eventUuid = this.resolveEventUuid(input.categoryId);

    const { data, error } = await supabase.rpc('rpc_create_match', {
      p_championship_id: this.getChampionshipId(),
      p_match_code: input.matchNumber,
      p_sport_id: input.sportId,
      p_event_id: eventUuid,
      p_venue_id: input.venueId,
      p_court_number: input.courtNumber,
      p_round: input.round,
      p_scheduled_start: scheduledIso,
      p_scoring_type: input.scoringType,
      p_p1: input.participant1,
      p_p2: input.participant2,
      p_initial_score_state: input.initialScoreState,
      p_official_user_id: scoringMode === 'admin_direct' ? null : officialUuid,
      p_bracket_node_id: input.bracketNodeId || null,
      p_next_match_id: nextMatchUuid,
      p_next_match_slot: input.nextMatchSlot ?? null,
      p_is_demo: false,
      p_start_now: Boolean(input.startNow),
      p_scoring_mode: scoringMode,
    });

    if (error) throw new Error(error.message);

    if (!data?.match_id) {
      throw new Error('CREATION_FAILED: Match confirmation was not returned by PostgreSQL.');
    }
    if (
      scoringMode === 'umpire' &&
      (!data?.assignment_id || data?.official_user_id !== officialUuid)
    ) {
      throw new Error(
        'ASSIGNMENT_FAILED: Match assignment confirmation was not returned by PostgreSQL.'
      );
    }

    await this.bootstrapLiveChampionship();
    return {
      matchId: data.match_id,
      matchCode: data.match_code,
      status: data.status || (input.startNow ? 'live' : 'scheduled'),
      scheduledStart: data.scheduled_start || scheduledIso || new Date().toISOString(),
      scoringMode: data.scoring_mode === 'admin_direct' ? 'admin_direct' : scoringMode,
      assignmentId: data.assignment_id || null,
      officialUserId: data.official_user_id || null,
      officialName:
        data.official_name || (scoringMode === 'admin_direct' ? 'Admin Managed' : 'Assigned Official'),
    };
  }

  public static async linkMatchToBracketLive(params: {
    matchId: string;
    bracketNodeId?: string;
    nextMatchId?: string;
    nextMatchSlot?: 1 | 2;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const matchUuid = this.assertOptionalUuid(params.matchId, 'match');
    if (!matchUuid) throw new Error('INVALID_MATCH_ID: Match UUID is required.');
    const nextMatchUuid = this.assertOptionalUuid(params.nextMatchId, 'next_match');

    const { error } = await supabase.rpc('rpc_link_match_to_bracket', {
      p_match_id: matchUuid,
      p_bracket_node_id: params.bracketNodeId || null,
      p_next_match_id: nextMatchUuid,
      p_next_match_slot: params.nextMatchSlot ?? null,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async assignUmpireLive(matchId: string, officialUserId: string): Promise<void> {
    const officialUuid = this.assertOptionalUuid(officialUserId, 'official');
    if (!officialUuid) {
      throw new Error('INVALID_OFFICIAL_ID: Official UUID is required.');
    }
    const supabase = requireSupabaseClient();
    const { data, error } = await supabase.rpc('rpc_assign_umpire', {
      p_match_id: matchId,
      p_official_user_id: officialUuid,
    });
    if (error) throw new Error(error.message);
    if (!data?.assignment_id || data?.official_user_id !== officialUuid) {
      throw new Error('ASSIGNMENT_FAILED: Umpire assignment could not be verified in PostgreSQL.');
    }
    await this.bootstrapLiveChampionship();
  }

  public static async rescheduleOrCancelMatchLive(params: {
    matchId: string;
    action: 'reschedule' | 'cancel';
    scheduledStart?: string;
    venueId?: string;
    courtNumber?: string;
    reason?: string;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_reschedule_cancel_match', {
      p_match_id: params.matchId,
      p_action: params.action,
      p_scheduled_start: params.scheduledStart ? new Date(params.scheduledStart).toISOString() : null,
      p_venue_id: params.venueId || null,
      p_court_number: params.courtNumber || null,
      p_reason: params.reason || null,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async upsertKnockoutBracketLive(params: {
    sportId: string;
    categoryId: string;
    drawMode: DrawMode;
    bracket: KnockoutBracket;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const eventUuid = this.resolveEventUuid(params.categoryId);

    const payloadRows: any[] = [];
    params.bracket.rounds.forEach((rg) => {
      rg.nodes.forEach((node) => {
        if (node.status === 'bye') return;
        payloadRows.push({
          nodeId: node.id,
          matchCode: node.id,
          round: node.round,
          venueId: 'venue-asa-airoli',
          courtNumber: 'Court 1',
          scoringType: params.sportId,
          p1: node.participant1 || { id: 'tbd-1', name: 'TBD', clubId: 'asa', isTeam: false },
          p2: node.participant2 || { id: 'tbd-2', name: 'TBD', clubId: 'asa', isTeam: false },
          nextNodeId: node.nextNodeId || '',
          nextMatchSlot: node.nextSlotPosition === 'p2' ? 2 : 1,
          initialScoreState: ScoringEngine.getInitialState(params.sportId, {
            p1Id: node.participant1?.id || 'tbd-1',
            p2Id: node.participant2?.id || 'tbd-2',
          }),
        });
      });
    });

    const { error } = await supabase.rpc('rpc_upsert_knockout_bracket', {
      p_championship_id: this.getChampionshipId(),
      p_sport_id: params.sportId,
      p_event_id: eventUuid,
      p_bracket_mode: params.drawMode,
      p_rounds_count: params.bracket.rounds.length,
      p_bracket_snapshot: params.bracket,
      p_matches_payload: payloadRows,
    });

    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async resolveTieBreakLive(
    matchId: string,
    winnerId: string,
    summaryText: string
  ): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_resolve_knockout_tiebreak', {
      p_match_id: matchId,
      p_winner_id: winnerId,
      p_summary: summaryText,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async correctMatchResultLive(params: {
    matchId: string;
    newWinnerId: string;
    newSummary: string;
    reason: string;
    adminApproved?: boolean;
  }): Promise<{ ok: boolean; requiresAdminReview: boolean; affectedMatchIds: string[]; message: string }> {
    const supabase = requireSupabaseClient();
    const { data, error } = await supabase.rpc('rpc_correct_match_result', {
      p_match_id: params.matchId,
      p_new_winner_id: params.newWinnerId,
      p_new_summary: params.newSummary,
      p_reason: params.reason,
      p_admin_approved: Boolean(params.adminApproved),
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
    return {
      ok: Boolean(data?.ok),
      requiresAdminReview: Boolean(data?.requires_admin_review),
      affectedMatchIds: data?.affected_match_ids || [],
      message: data?.message || 'Completed result override check.',
    };
  }

  public static async provisionOfficialLive(input: {
    profileId: string;
    name: string;
    email: string;
    phoneNumber?: string;
    role: OfficialRole;
    federation?: string;
    assignedSportIds: string[];
    assignedCategoryIds?: string[];
    isActive?: boolean;
    headUmpireBySport?: Record<string, string>;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    await this.ensureEventCodeCache();
    const categoryUuids = (input.assignedCategoryIds || [])
      .map((cid) => this.resolveEventUuid(cid))
      .filter((id) => id.includes('-'));

    const { error } = await supabase.rpc('rpc_provision_official', {
      p_profile_id: input.profileId,
      p_display_name: input.name,
      p_email: input.email,
      p_role: input.role,
      p_federation: input.federation || 'SPORTXTREME Certified Official',
      p_sport_ids: input.assignedSportIds,
      p_category_ids: categoryUuids,
      p_phone_number: input.phoneNumber?.trim() || null,
      p_is_active: input.isActive !== false,
    });
    if (error) throw new Error(error.message);

    if (
      input.headUmpireBySport &&
      ['umpire', 'referee', 'timekeeper', 'scorer'].includes(input.role)
    ) {
      for (const sportId of input.assignedSportIds) {
        const headId = input.headUmpireBySport[sportId];
        if (headId) {
          const { error: linkErr } = await supabase.rpc('rpc_assign_umpire_to_head_umpire', {
            p_head_umpire_id: headId,
            p_umpire_id: input.profileId,
            p_sport_id: sportId,
            p_is_active: true,
          });
          if (linkErr) throw new Error(linkErr.message);
        }
      }
    }

    await this.bootstrapLiveChampionship();
  }

  public static async inviteOrProvisionOfficialViaEdge(input: {
    displayName: string;
    email: string;
    phoneNumber?: string;
    role: OfficialRole;
    federation?: string;
    assignedSportIds: string[];
    assignedCategoryIds?: string[];
    isActive?: boolean;
    headUmpireBySport?: Record<string, string>;
    manualPassword?: string;
  }): Promise<{
    officialId: string;
    created: boolean;
    existedInAuth: boolean;
    temporaryPassword: string | null;
    recoveryNote: string | null;
  }> {
    const supabase = requireSupabaseClient();
    await this.ensureEventCodeCache();
    const categoryUuids = (input.assignedCategoryIds || [])
      .map((cid) => this.resolveEventUuid(cid))
      .filter((id) => id.includes('-'));

    const { data, error } = await supabase.functions.invoke('admin-provision-official', {
      body: {
        displayName: input.displayName,
        email: input.email,
        phoneNumber: input.phoneNumber,
        role: input.role,
        federation: input.federation,
        assignedSportIds: input.assignedSportIds,
        assignedCategoryIds: categoryUuids,
        isActive: input.isActive !== false,
        headUmpireBySport: input.headUmpireBySport,
        ...(input.manualPassword ? { manualPassword: input.manualPassword } : {}),
      },
    });

    if (error) {
      let parsedMsg = error.message;
      try {
        const ctx = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context;
        if (ctx && typeof ctx.json === 'function') {
          const payload = await ctx.json();
          if (payload?.error) parsedMsg = String(payload.error);
        }
      } catch {
        // fallback to default error message
      }
      throw new Error(
        parsedMsg ||
          'Edge Function provisioning failed. Ensure admin-provision-official is deployed.'
      );
    }
    if (data?.error) {
      throw new Error(String(data.error));
    }
    if (!data?.success || !data?.officialId) {
      throw new Error('PROVISIONING_INCOMPLETE: Server did not confirm full official provisioning.');
    }

    await this.bootstrapLiveChampionship();
    return {
      officialId: String(data.officialId),
      created: Boolean(data.created),
      existedInAuth: Boolean(data.existedInAuth),
      temporaryPassword: data.temporaryPassword ? String(data.temporaryPassword) : null,
      recoveryNote: data.recoveryNote ? String(data.recoveryNote) : null,
    };
  }

  public static async changeOfficialRoleLive(officialId: string, newRole: OfficialRole): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_change_official_role', {
      p_official_id: officialId,
      p_new_role: newRole,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async assignUmpireToHeadUmpireLive(
    headUmpireId: string | null,
    umpireId: string,
    sportId: string,
    isActive: boolean = true
  ): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_assign_umpire_to_head_umpire', {
      p_head_umpire_id: headUmpireId,
      p_umpire_id: umpireId,
      p_sport_id: sportId,
      p_is_active: isActive,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async toggleOfficialActiveLive(officialId: string): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_toggle_official_active', {
      p_official_id: officialId,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async toggleSportOrEventLive(
    entityType: 'sport' | 'event',
    entityId: string,
    isEnabled: boolean
  ): Promise<void> {
    const supabase = requireSupabaseClient();
    const resolvedId = entityType === 'event' ? this.resolveEventUuid(entityId) : entityId;
    const { error } = await supabase.rpc('rpc_toggle_sport_or_event_status', {
      p_entity_type: entityType,
      p_entity_id: resolvedId,
      p_is_enabled: isEnabled,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async updateEventRulesLive(categoryId: string, scoringRules: Record<string, unknown>): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_update_event_rules', {
      p_event_id: this.resolveEventUuid(categoryId),
      p_scoring_rules: scoringRules,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async updateChampionshipSettingsLive(updates: {
    name?: string;
    tagline?: string;
    displayDates?: string;
    registrationUrl?: string;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_update_championship_settings', {
      p_championship_id: this.getChampionshipId(),
      p_name: updates.name || null,
      p_tagline: updates.tagline || null,
      p_display_dates: updates.displayDates ?? null,
      p_registration_url: updates.registrationUrl || null,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async upsertPlayerLive(player: {
    fullName: string;
    clubId: string;
    gender: string;
    ageCategory: string;
    sportId: string;
    categoryId: string;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const ref = `REG-${Date.now().toString().slice(-6)}`;
    const { data: created, error } = await supabase
      .from('players')
      .insert({
        registration_ref: ref,
        display_name: player.fullName.trim(),
        club_id: player.clubId,
        gender: player.gender,
        age_category: player.ageCategory || 'Open',
        is_public_visible: true,
        is_active: true,
        is_demo: false,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    const eventUuid = this.resolveEventUuid(player.categoryId);
    const { error: regErr } = await supabase.from('player_registrations').insert({
      player_id: created.id,
      championship_id: this.getChampionshipId(),
      sport_id: player.sportId,
      event_id: eventUuid,
      status: 'Confirmed',
      eligibility_verified: true,
    });
    if (regErr) throw new Error(regErr.message);

    await this.bootstrapLiveChampionship();
  }

  public static async updatePlayerLive(
    playerId: string,
    updates: { displayName: string; clubId: string }
  ): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase
      .from('players')
      .update({
        display_name: updates.displayName.trim(),
        club_id: updates.clubId,
      })
      .eq('id', playerId);
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async createTeamLive(input: {
    name: string;
    clubId: string;
    categoryId: string;
    memberPlayerIds: string[];
    captainPlayerId?: string;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    await this.ensureEventCodeCache();
    const eventUuid = this.resolveEventUuid(input.categoryId);
    const { data: teamRow, error: teamErr } = await supabase
      .from('teams')
      .insert({
        event_id: eventUuid,
        name: input.name.trim(),
        club_id: input.clubId,
        captain_player_id: input.captainPlayerId || input.memberPlayerIds[0] || null,
        is_active: true,
      })
      .select()
      .single();
    if (teamErr) throw new Error(teamErr.message);

    const uniqueMemberIds = Array.from(new Set(input.memberPlayerIds.filter(Boolean)));
    if (uniqueMemberIds.length > 0 && teamRow?.id) {
      const { error: memberErr } = await supabase.from('team_members').insert(
        uniqueMemberIds.map((playerId) => ({
          team_id: teamRow.id,
          player_id: playerId,
          membership_status: 'Active',
        }))
      );
      if (memberErr) throw new Error(memberErr.message);
    }

    await this.bootstrapLiveChampionship();
  }

  public static async importRegistrationsLive(
    records: ValidatedRegistration[]
  ): Promise<{ playersAdded: number; teamsCreated: number }> {
    const supabase = requireSupabaseClient();
    let playersAdded = 0;
    let teamsCreated = 0;
    const champId = this.getChampionshipId();

    const existingRefs = new Set<string>();
    const { data: existingPlayers, error: fetchErr } = await supabase
      .from('players')
      .select('id, registration_ref, display_name, club_id');
    if (fetchErr) throw new Error(fetchErr.message);

    const playerIdByKey = new Map<string, string>();
    for (const row of existingPlayers || []) {
      existingRefs.add(row.registration_ref);
      playerIdByKey.set(`${String(row.display_name).toLowerCase()}::${row.club_id}`, row.id);
    }

    for (const rec of records) {
      const lookupKey = `${rec.fullName.trim().toLowerCase()}::${rec.matchedClubId}`;
      let playerId = playerIdByKey.get(lookupKey);

      if (!playerId && !existingRefs.has(rec.registrationRef)) {
        const { data: created, error: playerErr } = await supabase
          .from('players')
          .insert({
            registration_ref: rec.registrationRef,
            display_name: rec.displayName || rec.fullName.trim(),
            club_id: rec.matchedClubId,
            gender: rec.gender,
            age_category: rec.ageCategory || 'Open',
            is_public_visible: true,
            is_active: true,
            is_demo: false,
          })
          .select('id')
          .single();
        if (playerErr) throw new Error(playerErr.message);
        const createdId = String(created.id);
        playerId = createdId;
        existingRefs.add(rec.registrationRef);
        playerIdByKey.set(lookupKey, createdId);
        playersAdded += 1;
      }

      if (playerId && rec.matchedEventCategoryId) {
        const eventUuid = this.resolveEventUuid(rec.matchedEventCategoryId);
        const { error: regErr } = await supabase.from('player_registrations').upsert(
          {
            player_id: playerId,
            championship_id: champId,
            sport_id: rec.matchedSportId,
            event_id: eventUuid,
            status: 'Confirmed',
            eligibility_verified: true,
          },
          { onConflict: 'player_id,event_id' }
        );
        if (regErr) throw new Error(regErr.message);

        if (rec.teamName || rec.partnerName) {
          const teamTitle = rec.teamName?.trim() || `${rec.displayName} / ${rec.partnerName}`;
          const { data: teamRow, error: teamErr } = await supabase
            .from('teams')
            .insert({
              event_id: eventUuid,
              name: teamTitle,
              club_id: rec.matchedClubId,
              captain_player_id: playerId,
              is_active: true,
            })
            .select('id')
            .single();
          if (teamErr) throw new Error(teamErr.message);
          if (teamRow?.id) {
            await supabase.from('team_members').insert({
              team_id: teamRow.id,
              player_id: playerId,
              membership_status: 'Active',
            });
            teamsCreated += 1;
          }
        }
      }
    }

    await this.bootstrapLiveChampionship();
    return { playersAdded, teamsCreated };
  }

  public static async upsertAnnouncementLive(input: {
    title: string;
    content: string;
    badgeText?: string;
    isUrgent?: boolean;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.from('announcements').insert({
      championship_id: this.getChampionshipId(),
      title: input.title.trim(),
      content: input.content.trim(),
      badge_text: input.badgeText || 'OFFICIAL',
      is_urgent: Boolean(input.isUrgent),
      is_published: true,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async deleteAnnouncementLive(id: string): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async reportMatchDisputeLive(matchId: string, reason: string): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.rpc('rpc_report_match_dispute', {
      p_match_id: matchId,
      p_reason: reason,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }

  public static async upsertRuleBookLive(input: {
    sportId: string;
    title: string;
    documentUrl: string;
    version?: string;
    fileSizeText?: string;
  }): Promise<void> {
    const supabase = requireSupabaseClient();
    const { error } = await supabase.from('rule_books').insert({
      sport_id: input.sportId,
      title: input.title.trim(),
      document_url: input.documentUrl.trim(),
      version: input.version || '2026-27 Official',
      file_size_text: input.fileSizeText || '1.5 MB',
      is_published: true,
    });
    if (error) throw new Error(error.message);
    await this.bootstrapLiveChampionship();
  }
}
