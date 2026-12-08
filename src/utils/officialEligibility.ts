// ============================================================================
// SPORTXTREME EVENTS — Official Eligibility & Match Status Classification
// Single shared source of truth for Admin, Chief Referee, and Umpire Dashboards
// ============================================================================

import { DEMO_EVENT_CATEGORIES } from '../data/events';
import { MatchStatus } from '../types';
import { OfficialRole } from '../types/database.types';
import type { OfficialUser } from '../services/auth.service';

export const ELIGIBLE_MATCH_OFFICIAL_ROLES: ReadonlySet<OfficialRole> = new Set<OfficialRole>([
  'umpire',
  'referee',
  'timekeeper',
  'scorer',
  'chief_referee',
]);

export type MatchDashboardBucket = 'upcoming' | 'live' | 'completed';

/**
 * Classifies a match lifecycle status cleanly into Upcoming, Live, or Completed.
 * - Scheduled / unstarted states -> 'upcoming'
 * - Started in-progress states ('live', 'paused') -> 'live'
 * - Finalized / cancelled states -> 'completed'
 */
export function classifyMatchBucket(status: MatchStatus): MatchDashboardBucket {
  if (status === 'live' || status === 'paused') {
    return 'live';
  }
  if (
    status === 'completed' ||
    status === 'walkover' ||
    status === 'withdrawal' ||
    status === 'cancelled' ||
    (status as string) === 'abandoned'
  ) {
    return 'completed';
  }
  return 'upcoming';
}

/**
 * Checks if an official profile is active, holds an officiating role,
 * and is authorized for the target sport (and optional category restriction).
 */
export function isOfficialEligibleForSportCategory(
  official: OfficialUser | null | undefined,
  sportId: string,
  categoryId?: string
): boolean {
  if (!official || official.isActive === false) return false;
  if (!ELIGIBLE_MATCH_OFFICIAL_ROLES.has(official.role)) return false;

  const assignedSports = official.assignedSportIds || [];
  if (!assignedSports.includes(sportId)) return false;

  const assignedCategories = official.assignedCategoryIds || [];
  if (assignedCategories.length > 0 && categoryId) {
    const sportScopedCategories = assignedCategories.filter((cid) => {
      const cat = DEMO_EVENT_CATEGORIES.find((c) => c.id === cid);
      return !cat || cat.sportId === sportId;
    });
    if (sportScopedCategories.length > 0 && !sportScopedCategories.includes(categoryId)) {
      return false;
    }
  }

  return true;
}

/**
 * Returns active, sport/category-eligible officials sorted alphabetically by name.
 */
export function getEligibleOfficialsForMatch(
  officials: OfficialUser[],
  sportId: string,
  categoryId?: string
): OfficialUser[] {
  return officials
    .filter((o) => isOfficialEligibleForSportCategory(o, sportId, categoryId))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Validates strong password rules for manual temporary password creation:
 * minimum 12 characters with uppercase, lowercase, and at least one number or symbol.
 */
export function validateStrongOfficialPassword(
  password: string,
  confirmPassword?: string
): string | null {
  if (!password || password.length < 12) {
    return 'Password must be at least 12 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Strong password required: include uppercase, lowercase, and at least one number or symbol.';
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return 'Password and Confirm Password do not match.';
  }
  return null;
}
