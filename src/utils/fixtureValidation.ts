// ============================================================================
// SPORTXTREME EVENTS — On-The-Spot Match Validation & Bracket Helpers
// ============================================================================

import { Match } from '../types';

const ACTIVE_FIXTURE_STATUSES = new Set(['scheduled', 'upcoming', 'ready', 'live', 'paused']);

/**
 * Checks if an active match already exists between the same two participants
 * (in either order) within the same event category.
 */
export function findDuplicateActiveFixture(
  matches: Match[],
  categoryId: string,
  p1Name: string,
  p2Name: string
): Match | null {
  const n1 = p1Name.trim().toLowerCase();
  const n2 = p2Name.trim().toLowerCase();
  if (!n1 || !n2) return null;

  return (
    matches.find((m) => {
      if (m.categoryId !== categoryId) return false;
      if (!ACTIVE_FIXTURE_STATUSES.has(m.status)) return false;
      const m1 = (m.participant1?.name || '').trim().toLowerCase();
      const m2 = (m.participant2?.name || '').trim().toLowerCase();
      return (m1 === n1 && m2 === n2) || (m1 === n2 && m2 === n1);
    }) || null
  );
}

/**
 * Returns true if a completed match has a winner, is not a Championship Final,
 * and is not yet linked to a next-round match in an approved bracket.
 */
export function isMatchAwaitingNextRound(match: Match): boolean {
  if (!match.winnerId) return false;
  if (match.status !== 'completed' && match.status !== 'walkover') return false;
  if (match.nextMatchId) return false;
  const r = (match.round || '').toLowerCase();
  if (r.includes('final') && !r.includes('semi') && !r.includes('quarter')) {
    return false;
  }
  return true;
}
