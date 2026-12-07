// ============================================================================
// SPORTXTREME EVENTS — Authentication, RBAC & Official Session Service
// Supports Supabase Auth JWT Sessions in Live Mode & Controlled Demo Auth
// ============================================================================

import { getSupabaseClient, requireSupabaseClient } from '../lib/supabase';
import { isDemoToolsAllowed, isLiveMode } from '../config/app-mode';
import { OfficialRole } from '../types/database.types';

export interface OfficialUser {
  id: string;
  name: string;
  email: string;
  role: OfficialRole;
  federation?: string;
  assignedSportIds?: string[];
  assignedCategoryIds?: string[];
  assignedMatchIds: string[];
  isActive?: boolean;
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

export class AuthService {
  private static directoryProvider: DirectoryProvider | null = null;
  private static authListeners: Set<AuthListener> = new Set();
  private static liveAuthSubscription: { unsubscribe: () => void } | null = null;
  private static liveSessionUser: OfficialUser | null = null;

  public static registerDirectoryProvider(provider: DirectoryProvider): void {
    this.directoryProvider = provider;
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

    const [{ data: sportRows }, { data: categoryRows }, { data: matchRows }] = await Promise.all([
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
    ]);

    const categoryRefs = (categoryRows || []).map((r: any) => {
      const code = Array.isArray(r.sport_events) ? r.sport_events[0]?.code : r.sport_events?.code;
      return code || r.event_id;
    });

    return {
      id: profile.id,
      name: profile.display_name,
      email: profile.email || fallbackEmail || '',
      role: profile.role,
      federation: profile.certified_federation,
      assignedSportIds: (sportRows || []).map((r: { sport_id: string }) => r.sport_id),
      assignedCategoryIds: categoryRefs,
      assignedMatchIds: (matchRows || []).map((r: { match_id: string }) => r.match_id),
      isActive: profile.is_active !== false,
    };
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
      this.liveSessionUser = null;
      this.notifyAuthChange(null);
      return null;
    }

    if (!this.liveAuthSubscription) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) {
          this.liveSessionUser = null;
          this.setActiveOfficial(null);
        } else {
          void this.loadLiveOfficialProfile(session.user.id, session.user.email || undefined)
            .then((official) => {
              this.liveSessionUser = official;
              this.setActiveOfficial(official);
            })
            .catch(async () => {
              await supabase.auth.signOut();
              this.liveSessionUser = null;
              this.setActiveOfficial(null);
            });
        }
      });
      this.liveAuthSubscription = data.subscription;
    }

    const { data: sessionData, error } = await supabase.auth.getSession();
    if (error || !sessionData.session?.user) {
      this.liveSessionUser = null;
      this.setActiveOfficial(null);
      return null;
    }

    try {
      const official = await this.loadLiveOfficialProfile(
        sessionData.session.user.id,
        sessionData.session.user.email || undefined
      );
      this.liveSessionUser = official;
      this.setActiveOfficial(official);
      return official;
    } catch {
      await supabase.auth.signOut();
      this.liveSessionUser = null;
      this.setActiveOfficial(null);
      return null;
    }
  }

  /**
   * Returns current authenticated official or null (never defaults to an implicit session)
   */
  public static getCurrentOfficial(): OfficialUser | null {
    if (isLiveMode() && this.liveSessionUser) {
      return this.liveSessionUser.isActive === false ? null : this.liveSessionUser;
    }

    if (typeof localStorage === 'undefined') return null;
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;

      const parsed = JSON.parse(stored) as OfficialUser;
      if (!parsed || !parsed.id || !parsed.role) return null;

      if (!isLiveMode()) {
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
      }

      if (parsed.isActive === false) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  /**
   * Persists active authenticated official session in memory (+ storage in browser)
   */
  public static setActiveOfficial(official: OfficialUser | null): void {
    this.liveSessionUser = isLiveMode() ? official : this.liveSessionUser;
    if (!isLiveMode() && typeof localStorage !== 'undefined') {
      if (official) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(official));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    this.notifyAuthChange(official);
  }

  /**
   * Signs out active official session (both Supabase Live Auth & local store)
   */
  public static async logout(): Promise<void> {
    if (isLiveMode()) {
      const supabase = requireSupabaseClient();
      await supabase.auth.signOut();
      this.liveSessionUser = null;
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
        const official = await this.loadLiveOfficialProfile(data.user.id, normalizedEmail);
        this.liveSessionUser = official;
        this.setActiveOfficial(official);
        return official;
      } catch (profileErr) {
        await supabase.auth.signOut();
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

    const assignedSports = official.assignedSportIds || [];
    if (!assignedSports.includes(match.sportId)) {
      return false;
    }

    const assignedCategories = official.assignedCategoryIds || [];
    if (assignedCategories.length > 0 && match.categoryId && !assignedCategories.includes(match.categoryId)) {
      return false;
    }

    return official.assignedMatchIds.includes(match.id) || match.assignedOfficialId === official.id;
  }
}
