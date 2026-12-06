// ============================================================================
// SPORTXTREME EVENTS — Authentication, RBAC & Official Session Service
// ============================================================================

import { getSupabaseClient } from '../lib/supabase';
import { isLiveMode } from '../config/app-mode';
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
    return this.directoryProvider ? this.directoryProvider() : DEMO_OFFICIALS;
  }

  /**
   * Returns current authenticated official or null (never defaults to an implicit session)
   */
  public static getCurrentOfficial(): OfficialUser | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      // Remove any legacy implicitly seeded storage key from earlier builds
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;

      const parsed = JSON.parse(stored) as OfficialUser;
      if (!parsed || !parsed.id || !parsed.role) return null;

      if (!isLiveMode()) {
        const latest = this.getDirectory().find((o) => o.id === parsed.id);
        if (latest) {
          if (latest.isActive === false) {
            return null;
          }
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
   * Persists active authenticated official session
   */
  public static setActiveOfficial(official: OfficialUser | null): void {
    if (typeof localStorage !== 'undefined') {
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
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    this.setActiveOfficial(null);
  }

  /**
   * Authenticates an official via Supabase Auth (Live mode) or validated Demo Official credentials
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
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error('CONFIGURATION_ERROR: Supabase client is not initialized for Live Mode.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'AUTHENTICATION_FAILED: Invalid email or password.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error('ACCESS_DENIED: Official profile is not provisioned in championship records.');
      }

      if (profile.is_active === false) {
        await supabase.auth.signOut();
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
          .select('event_id')
          .eq('official_user_id', profile.id)
          .eq('is_active', true),
        supabase
          .from('match_assignments')
          .select('match_id')
          .eq('official_user_id', profile.id)
          .eq('is_active', true),
      ]);

      const official: OfficialUser = {
        id: profile.id,
        name: profile.display_name,
        email: profile.email || normalizedEmail,
        role: profile.role,
        federation: profile.certified_federation,
        assignedSportIds: (sportRows || []).map((r: { sport_id: string }) => r.sport_id),
        assignedCategoryIds: (categoryRows || []).map((r: { event_id: string }) => r.event_id),
        assignedMatchIds: (matchRows || []).map((r: { match_id: string }) => r.match_id),
        isActive: profile.is_active !== false,
      };

      this.setActiveOfficial(official);
      return official;
    }

    // Demo Mode Lookup against provisioned officials directory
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

  /**
   * Checks whether an official is authorized at match ID granularity (backward-compatible helper)
   */
  public static isAssignedToMatch(official: OfficialUser | null, matchId: string): boolean {
    if (!official || official.isActive === false) return false;
    if (official.role === 'super_admin') return true;
    return official.assignedMatchIds.includes(matchId);
  }

  /**
   * Checks whether an official holds sport permission for a given sportId
   */
  public static isAuthorizedForSport(official: OfficialUser | null, sportId: string): boolean {
    if (!official || official.isActive === false) return false;
    if (official.role === 'super_admin') return true;
    return (official.assignedSportIds || []).includes(sportId);
  }

  /**
   * Strict Phase 3 Dual Guard: enforces active account + assigned sport + optional category scope + assigned match
   */
  public static isAuthorizedForMatch(
    official: OfficialUser | null,
    match: { id: string; sportId: string; categoryId?: string; assignedOfficialId?: string } | null | undefined
  ): boolean {
    if (!official || !match || official.isActive === false) return false;
    if (official.role === 'super_admin') return true;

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
