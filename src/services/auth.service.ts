// ============================================================================
// SPORTXTREME EVENTS — Authentication, RBAC & Official Session Service
// Supports Supabase Auth JWT Sessions in Live Mode & Controlled Demo Auth
// ============================================================================

import { getSupabaseClient, requireSupabaseClient } from '../lib/supabase';
import { isDemoToolsAllowed, isLiveMode } from '../config/app-mode';
import { OfficialRole } from '../types/database.types';
import { isOfficialEligibleForSportCategory } from '../utils/officialEligibility';

export interface OfficialUser {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  role: OfficialRole;
  federation?: string;
  assignedSportIds?: string[];
  assignedCategoryIds?: string[];
  assignedMatchIds: string[];
  reportingHeadUmpireBySport?: Record<string, string>;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export function isDeveloperOwner(official: OfficialUser | null | undefined): boolean {
  return Boolean(official && official.isActive !== false && official.role === 'super_admin');
}

export function isChampionshipAdmin(official: OfficialUser | null | undefined): boolean {
  return Boolean(
    official &&
      official.isActive !== false &&
      (official.role === 'super_admin' || official.role === 'admin')
  );
}

export function isChiefReferee(official: OfficialUser | null | undefined): boolean {
  return Boolean(official && official.isActive !== false && official.role === 'chief_referee');
}

export function canManageFixtures(official: OfficialUser | null | undefined): boolean {
  return isChampionshipAdmin(official) || isChiefReferee(official);
}

export function canChiefRefereeManageSport(
  official: OfficialUser | null | undefined,
  sportId: string
): boolean {
  if (isChampionshipAdmin(official)) return true;
  if (!isChiefReferee(official)) return false;
  return (official?.assignedSportIds || []).includes(sportId);
}

export function getDefaultRouteForRole(role: OfficialRole | string | undefined): string {
  if (role === 'super_admin' || role === 'admin') return '/admin';
  if (role === 'chief_referee') return '/chief-referee';
  return '/officials/dashboard';
}

export const DEMO_OFFICIALS: OfficialUser[] = [
  {
    id: 'off-1',
    name: 'Ramesh Kadam',
    email: 'referee.kadam@sportxtremeevents.com',
    role: 'referee',
    federation: 'BAI Grade-A Badminton & SRFI Squash',
    assignedSportIds: ['badminton', 'squash'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-bdm-101', 'mat-sqsh-103', 'mat-bdm-115', 'mat-bdm-final-demo'],
    isActive: true,
  },
  {
    id: 'off-2',
    name: 'Suresh Patil',
    email: 'umpire.patil@sportxtremeevents.com',
    role: 'umpire',
    federation: 'TTFI Table Tennis, AITA Tennis & AIPA Pickleball',
    assignedSportIds: ['table-tennis', 'pickleball', 'lawn-tennis'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-tt-102', 'mat-pb-106', 'mat-ten-107'],
    isActive: true,
  },
  {
    id: 'off-3',
    name: 'Anjali Deshmukh',
    email: 'scorer.deshmukh@sportxtremeevents.com',
    role: 'referee',
    federation: 'Mumbai Cricket Association (MCA Qualified)',
    assignedSportIds: ['leather-cricket', 'tennis-cricket', 'ladies-turf-cricket'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-ltcrk-109', 'mat-lcrk-110', 'mat-tcrk-114'],
    isActive: true,
  },
  {
    id: 'off-4',
    name: 'Vikram Shinde',
    email: 'referee.shinde@sportxtremeevents.com',
    role: 'referee',
    federation: 'AIFF Cat-2 Football & BSFI Cue Sports',
    assignedSportIds: ['football', 'billiards-snooker'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-ftb-108', 'mat-cue-104'],
    isActive: true,
  },
  {
    id: 'off-5',
    name: 'Mahesh Gokhale',
    email: 'arbiter.gokhale@sportxtremeevents.com',
    role: 'umpire',
    federation: 'FIDE Chess Arbiter & AICF Carrom',
    assignedSportIds: ['chess', 'carrom'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-chs-111', 'mat-crm-112'],
    isActive: true,
  },
  {
    id: 'off-6',
    name: 'Pooja Sawant',
    email: 'timekeeper.sawant@sportxtremeevents.com',
    role: 'timekeeper',
    federation: 'Swimming Federation of India & CrossFit L2',
    assignedSportIds: ['swimming', 'crossfit'],
    assignedCategoryIds: [],
    assignedMatchIds: ['mat-swm-113', 'mat-swm-116', 'mat-cfit-105'],
    isActive: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000099',
    name: 'Super Administrator',
    email: 'superadmin@sportxtremeevents.com',
    role: 'super_admin',
    federation: 'SPORTXTREME Technical Committee',
    assignedSportIds: [],
    assignedCategoryIds: [],
    assignedMatchIds: [],
    isActive: true,
  },
];

const STORAGE_KEY = 'sportxtreme_active_official_v2';
const LEGACY_STORAGE_KEY = 'sportxtreme_active_official_v1';

type DirectoryProvider = () => OfficialUser[];
type AuthListener = (official: OfficialUser | null) => void;
type HydrationHook = () => Promise<void>;

export class AuthService {
  private static directoryProvider: DirectoryProvider | null = null;
  private static authListeners: Set<AuthListener> = new Set();
  private static liveAuthSubscription: { unsubscribe: () => void } | null = null;
  private static liveSessionUser: OfficialUser | null = null;
  private static sessionHydrationHook: HydrationHook | null = null;
  private static refreshInFlight: Promise<OfficialUser | null> | null = null;
  private static lastSyncedUserId: string | null = null;

  public static registerDirectoryProvider(provider: DirectoryProvider): void {
    this.directoryProvider = provider;
  }

  public static registerSessionHydrationHook(hook: HydrationHook): void {
    this.sessionHydrationHook = hook;
  }

  public static subscribeAuth(listener: AuthListener): () => void {
    this.authListeners.add(listener);
    return () => {
      this.authListeners.delete(listener);
    };
  }

  private static notifyAuthChange(official: OfficialUser | null): void {
    this.authListeners.forEach((fn) => fn(official));
  }

  private static getDirectory(): OfficialUser[] {
    if (isLiveMode()) {
      return this.directoryProvider ? this.directoryProvider() : [];
    }
    return this.directoryProvider ? this.directoryProvider() : DEMO_OFFICIALS;
  }

  /**
   * Fetches full official profile + sport/category/match permissions from Supabase PostgreSQL
   */
  public static async loadLiveOfficialProfile(userId: string, fallbackEmail?: string): Promise<OfficialUser> {
    const supabase = requireSupabaseClient();

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw new Error('ACCESS_DENIED: Official profile is not provisioned in PostgreSQL championship records.');
    }

    if (profile.is_active === false) {
      throw new Error('ACCOUNT_DEACTIVATED: Your official account has been deactivated by Master Admin.');
    }

    const [{ data: sportRows }, { data: categoryRows }, { data: matchRows }, { data: headTeamRows }] =
      await Promise.all([
        supabase
          .from('umpire_sport_assignments')
          .select('sport_id')
          .eq('official_user_id', profile.id)
          .eq('is_active', true),
        supabase
          .from('umpire_category_assignments')
          .select('event_id, sport_events(code)')
          .eq('official_user_id', profile.id)
          .eq('is_active', true),
        supabase
          .from('match_assignments')
          .select('match_id')
          .eq('official_user_id', profile.id)
          .eq('is_active', true),
        supabase
          .from('head_umpire_team_assignments')
          .select('head_umpire_user_id, sport_id')
          .eq('umpire_user_id', profile.id)
          .eq('is_active', true),
      ]);

    const categoryRefs = (categoryRows || []).map((r: any) => {
      const code = Array.isArray(r.sport_events) ? r.sport_events[0]?.code : r.sport_events?.code;
      return code || r.event_id;
    });

    const reportingHeadUmpireBySport: Record<string, string> = {};
    (headTeamRows || []).forEach((r: { head_umpire_user_id: string; sport_id: string }) => {
      reportingHeadUmpireBySport[r.sport_id] = r.head_umpire_user_id;
    });

    return {
      id: profile.id,
      name: profile.display_name,
      email: profile.email || fallbackEmail || '',
      phoneNumber: profile.phone_number || undefined,
      role: profile.role,
      federation: profile.certified_federation,
      assignedSportIds: (sportRows || []).map((r: { sport_id: string }) => r.sport_id),
      assignedCategoryIds: categoryRefs,
      assignedMatchIds: (matchRows || []).map((r: { match_id: string }) => r.match_id),
      reportingHeadUmpireBySport,
      isActive: profile.is_active !== false,
      mustChangePassword: Boolean(profile.must_change_password),
    };
  }

  /**
   * Pushes an authoritative OfficialUser snapshot from Supabase bootstrap/refresh
   * without triggering redundant network queries.
   */
  public static syncLiveOfficialSnapshot(official: OfficialUser | null): void {
    if (!isLiveMode()) return;
    if (official) {
      this.lastSyncedUserId = official.id;
    }
    this.setActiveOfficial(official);
  }

  /**
   * Re-fetches the currently authenticated official's profile, sport/category permissions,
   * and active match_assignments directly from PostgreSQL without requiring re-login.
   */
  public static async refreshLiveOfficialProfile(): Promise<OfficialUser | null> {
    if (!isLiveMode()) {
      return this.getCurrentOfficial();
    }

    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return null;
    }

    this.refreshInFlight = (async () => {
      try {
        const { data: sessionData, error } = await supabase.auth.getSession();
        if (error || !sessionData.session?.user) {
          this.lastSyncedUserId = null;
          this.setActiveOfficial(null);
          return null;
        }

        const user = sessionData.session.user;
        this.lastSyncedUserId = user.id;
        const official = await this.loadLiveOfficialProfile(user.id, user.email || undefined);
        this.setActiveOfficial(official);
        return official;
      } catch (err: any) {
        const msg = String(err?.message || '');
        if (/ACCOUNT_DEACTIVATED|ACCESS_DENIED/.test(msg)) {
          await supabase.auth.signOut({ scope: 'local' });
          this.lastSyncedUserId = null;
          this.setActiveOfficial(null);
          return null;
        }
        return this.liveSessionUser;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }

  /**
   * Hydrates and listens to Supabase Auth session across page refreshes in Live Mode
   */
  public static async initLiveAuthSync(): Promise<OfficialUser | null> {
    if (!isLiveMode()) {
      return this.getCurrentOfficial();
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      this.lastSyncedUserId = null;
      this.setActiveOfficial(null);
      return null;
    }

    if (!this.liveAuthSubscription) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!session?.user) {
          const hadUser = this.lastSyncedUserId !== null || this.liveSessionUser !== null;
          this.lastSyncedUserId = null;
          this.setActiveOfficial(null);
          if (event === 'SIGNED_OUT' && hadUser && this.sessionHydrationHook) {
            void this.sessionHydrationHook().catch(() => {});
          }
        } else {
          const userChanged = this.lastSyncedUserId !== session.user.id;
          this.lastSyncedUserId = session.user.id;
          void this.loadLiveOfficialProfile(session.user.id, session.user.email || undefined)
            .then((official) => {
              this.setActiveOfficial(official);
              if (event === 'SIGNED_IN' && userChanged && this.sessionHydrationHook) {
                void this.sessionHydrationHook().catch(() => {});
              }
            })
            .catch(async (err: any) => {
              const msg = String(err?.message || '');
              if (/ACCOUNT_DEACTIVATED|ACCESS_DENIED/.test(msg)) {
                await supabase.auth.signOut({ scope: 'local' });
                this.lastSyncedUserId = null;
                this.setActiveOfficial(null);
              }
            });
        }
      });
      this.liveAuthSubscription = data.subscription;
    }

    const { data: sessionData, error } = await supabase.auth.getSession();
    if (error || !sessionData.session?.user) {
      this.lastSyncedUserId = null;
      this.setActiveOfficial(null);
      return null;
    }

    try {
      this.lastSyncedUserId = sessionData.session.user.id;
      const official = await this.loadLiveOfficialProfile(
        sessionData.session.user.id,
        sessionData.session.user.email || undefined
      );
      this.setActiveOfficial(official);
      return official;
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (/ACCOUNT_DEACTIVATED|ACCESS_DENIED/.test(msg)) {
        await supabase.auth.signOut({ scope: 'local' });
      }
      this.lastSyncedUserId = null;
      this.setActiveOfficial(null);
      return null;
    }
  }

  /**
   * Returns current authenticated official or null (never defaults to an implicit session)
   */
  public static getCurrentOfficial(): OfficialUser | null {
    if (isLiveMode()) {
      if (!this.liveSessionUser || this.liveSessionUser.isActive === false) return null;
      return this.liveSessionUser;
    }

    if (typeof localStorage === 'undefined') return null;
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;

      const parsed = JSON.parse(stored) as OfficialUser;
      if (!parsed || !parsed.id || !parsed.role) return null;

      // Disallow persisted unauthenticated demo sessions in locked public production builds
      if (!isDemoToolsAllowed()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      const latest = this.getDirectory().find((o) => o.id === parsed.id);
      if (latest) {
        if (latest.isActive === false) return null;
        return latest;
      }

      if (parsed.isActive === false) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  /**
   * Persists active authenticated official session in memory (+ storage in Demo browser mode)
   */
  public static setActiveOfficial(official: OfficialUser | null): void {
    const prevSerialized = this.liveSessionUser ? JSON.stringify(this.liveSessionUser) : null;
    const nextSerialized = official ? JSON.stringify(official) : null;

    if (isLiveMode()) {
      this.liveSessionUser = official;
    } else if (typeof localStorage !== 'undefined') {
      if (official) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(official));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    if (!isLiveMode() || prevSerialized !== nextSerialized) {
      this.notifyAuthChange(official);
    }
  }

  /**
   * Signs out active official session (both Supabase Live Auth & local store)
   */
  private static deviceSessionIdCache: string | null = null;

  /** Non-secret per-device/tab session identifier for multi-device scoring audit trails. */
  public static getDeviceSessionId(): string {
    if (this.deviceSessionIdCache) return this.deviceSessionIdCache;
    const storageKey = 'sportxtreme_device_session_id';
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const existing = window.localStorage.getItem(storageKey);
        if (existing && existing.trim()) {
          this.deviceSessionIdCache = existing.trim();
          return this.deviceSessionIdCache;
        }
        const generated =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? `dev-${crypto.randomUUID().slice(0, 8)}`
            : `dev-${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem(storageKey, generated);
        this.deviceSessionIdCache = generated;
        return generated;
      }
    } catch {
      // Ignore storage access restriction in test/private contexts
    }
    this.deviceSessionIdCache = `dev-${Math.random().toString(36).slice(2, 10)}`;
    return this.deviceSessionIdCache;
  }

  public static async logout(): Promise<void> {
    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      // Local scope keeps sibling Admin devices signed in when sharing one Admin login.
      await supabase.auth.signOut({ scope: 'local' });
      this.lastSyncedUserId = null;
      this.setActiveOfficial(null);
      if (this.sessionHydrationHook) {
        void this.sessionHydrationHook().catch(() => {});
      }
      return;
    }
    this.setActiveOfficial(null);
  }

  /**
   * Authenticates an official via Supabase Auth (Live mode) or controlled Demo auth (local dev/test only)
   */
  public static async loginOfficial(email: string, password?: string): Promise<OfficialUser> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error('VALIDATION_FAILED: Official email address is required.');
    }
    if (!password || password.trim().length < 4) {
      throw new Error('VALIDATION_FAILED: Password is required (minimum 4 characters).');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'AUTHENTICATION_FAILED: Invalid email or password.');
      }

      try {
        this.lastSyncedUserId = data.user.id;
        const official = await this.loadLiveOfficialProfile(data.user.id, normalizedEmail);
        this.setActiveOfficial(official);
        if (this.sessionHydrationHook) {
          await this.sessionHydrationHook();
        }
        return official;
      } catch (profileErr) {
        await supabase.auth.signOut({ scope: 'local' });
        this.lastSyncedUserId = null;
        this.setActiveOfficial(null);
        throw profileErr;
      }
    }

    if (!isDemoToolsAllowed()) {
      throw new Error(
        'CONFIGURATION_ERROR: Official login requires Supabase Authentication to be configured on public deployments.'
      );
    }

    // Demo Mode Lookup against provisioned officials directory (local dev & unit tests only)
    const directory = this.getDirectory();
    const found = directory.find(
      (o) => o.email.toLowerCase() === normalizedEmail || o.id.toLowerCase() === normalizedEmail
    );

    if (!found) {
      throw new Error(
        'INVALID_CREDENTIALS: Official email is not registered. Contact Master Admin or use a Demo Official account.'
      );
    }

    if (found.isActive === false) {
      throw new Error('ACCOUNT_DEACTIVATED: This official account has been deactivated by Master Admin.');
    }

    this.setActiveOfficial(found);
    return found;
  }

  public static isAssignedToMatch(official: OfficialUser | null, matchId: string): boolean {
    if (!official || official.isActive === false) return false;
    if (isChampionshipAdmin(official)) return true;
    return official.assignedMatchIds.includes(matchId);
  }

  public static isAuthorizedForSport(official: OfficialUser | null, sportId: string): boolean {
    if (!official || official.isActive === false) return false;
    if (isChampionshipAdmin(official)) return true;
    return (official.assignedSportIds || []).includes(sportId);
  }

  /**
   * Strict Dual Guard: enforces active account + assigned sport + optional category scope + assigned match.
   * Chief Referee cannot alter scores directly unless separately assigned both sport + match.
   */
  public static isAuthorizedForMatch(
    official: OfficialUser | null,
    match: { id: string; sportId: string; categoryId?: string; assignedOfficialId?: string } | null | undefined
  ): boolean {
    if (!official || !match || official.isActive === false) return false;
    if (isChampionshipAdmin(official)) return true;

    if (!isOfficialEligibleForSportCategory(official, match.sportId, match.categoryId)) {
      return false;
    }

    // If the match explicitly specifies an active assignedOfficialId, it must match this official.
    if (match.assignedOfficialId && match.assignedOfficialId !== official.id) {
      return false;
    }

    if (isLiveMode()) {
      return match.assignedOfficialId === official.id;
    }

    return official.assignedMatchIds.includes(match.id) || match.assignedOfficialId === official.id;
  }

  /**
   * Enforces mandatory password change on first login after temporary-password provisioning.
   */
  public static async completeFirstLoginPasswordChange(newPassword: string): Promise<OfficialUser | null> {
    const clean = newPassword.trim();
    if (clean.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      const { error: authErr } = await supabase.auth.updateUser({ password: clean });
      if (authErr) {
        throw new Error(authErr.message || 'Failed to update Supabase Auth password.');
      }
      const { error: rpcErr } = await supabase.rpc('rpc_clear_must_change_password');
      if (rpcErr) {
        throw new Error(rpcErr.message || 'Password updated, but failed to clear reset flag.');
      }
      return await this.refreshLiveOfficialProfile();
    }

    const current = this.getCurrentOfficial();
    if (!current) {
      throw new Error('UNAUTHENTICATED: No active official session.');
    }
    const updated: OfficialUser = { ...current, mustChangePassword: false };
    this.setActiveOfficial(updated);
    return updated;
  }
}
