// ============================================================================
// SPORTXTREME EVENTS — Official Championship Data & Catalog Integrity Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { DEMO_SPORTS } from '../src/data/sports';
import { DEMO_EVENT_CATEGORIES } from '../src/data/events';
import { DEMO_CLUBS } from '../src/data/clubs';
import { DEMO_VENUES } from '../src/data/venues';
import { DEMO_OFFICIALS } from '../src/data/officials';
import { DEMO_MATCHES } from '../src/data/matches';
import { DEMO_PLAYERS } from '../src/data/players';
import { DEMO_TEAMS } from '../src/data/teams';
import { buildCategoryBracket } from '../src/data/brackets';
import { getScoringAdapter } from '../src/features/scoring/engine/scoring-registry';
import { ScoringEngine } from '../src/features/scoring/engine/scoring-engine';

describe('Official Championship Data Integrity', () => {
  it('defines strictly 14 sports and 113 event categories matching exact per-sport category counts', () => {
    expect(DEMO_SPORTS.length).toBe(14);
    expect(DEMO_EVENT_CATEGORIES.length).toBe(120);

    const assignedCategorySum = DEMO_SPORTS.reduce(
      (sum, sport) => sum + sport.eventCategoryIds.length,
      0
    );
    expect(assignedCategorySum).toBe(120);

    const expectedCounts: Record<string, number> = {
      badminton: 22,
      chess: 4,
      'table-tennis': 18,
      carrom: 5,
      swimming: 24,
      'leather-cricket': 1,
      'tennis-cricket': 1,
      football: 1,
      squash: 12,
      crossfit: 12,
      'billiards-snooker': 2,
      'lawn-tennis': 13,
      pickleball: 4,
      'ladies-turf-cricket': 1,
    };

    for (const [sportId, count] of Object.entries(expectedCounts)) {
      const catCount = DEMO_EVENT_CATEGORIES.filter((c) => c.sportId === sportId).length;
      expect(catCount).toBe(count);
    }

    // Verify every match belongs to a configured category
    const validCatMap = new Map(DEMO_EVENT_CATEGORIES.map((c) => [c.id, c.sportId]));
    for (const match of DEMO_MATCHES) {
      expect(validCatMap.get(match.categoryId)).toBe(match.sportId);
    }
  });

  it('defines strictly the 4 sanctioned clubs', () => {
    expect(DEMO_CLUBS.length).toBe(4);
    const ids = DEMO_CLUBS.map((c) => c.id);
    expect(ids).toEqual(['asa', 'nmsa', 'nerul-gymkhana', 'nmmg']);
  });

  it('maps every sport to a valid scoring adapter and at least 60 demo athletes', () => {
    const validSportIds = new Set(DEMO_SPORTS.map((s) => s.id));
    const validCategoryIds = new Set(DEMO_EVENT_CATEGORIES.map((c) => c.id));

    expect(DEMO_PLAYERS.length).toBeGreaterThanOrEqual(60);

    for (const sport of DEMO_SPORTS) {
      const adapter = getScoringAdapter(sport.id);
      expect(adapter).toBeDefined();

      const hasAthletes = DEMO_PLAYERS.some((p) => p.registeredSportIds.includes(sport.id));
      expect(hasAthletes).toBe(true);
    }

    for (const player of DEMO_PLAYERS) {
      for (const sId of player.registeredSportIds) {
        expect(validSportIds.has(sId)).toBe(true);
      }
      for (const cId of player.registeredCategoryIds) {
        expect(validCategoryIds.has(cId)).toBe(true);
      }
    }

    for (const team of DEMO_TEAMS) {
      expect(validSportIds.has(team.sportId)).toBe(true);
      expect(validCategoryIds.has(team.categoryId)).toBe(true);
    }
  });

  it('validates all matches reference valid sports, categories, venues, clubs, officials, and scoreState', () => {
    const sportIds = new Set(DEMO_SPORTS.map((s) => s.id));
    const categoryIds = new Set(DEMO_EVENT_CATEGORIES.map((c) => c.id));
    const venueIds = new Set(DEMO_VENUES.map((v) => v.id));
    const clubIds = new Set(DEMO_CLUBS.map((c) => c.id));
    const officialIds = new Set(DEMO_OFFICIALS.map((o) => o.id));

    expect(DEMO_MATCHES.filter((m) => m.status === 'live').length).toBeGreaterThanOrEqual(10);
    expect(DEMO_MATCHES.filter((m) => m.status === 'live' && m.isFeatured).length).toBeGreaterThanOrEqual(2);
    expect(DEMO_MATCHES.filter((m) => m.status === 'completed').length).toBeGreaterThanOrEqual(5);
    expect(DEMO_MATCHES.filter((m) => m.status === 'upcoming').length).toBeGreaterThanOrEqual(5);

    for (const match of DEMO_MATCHES) {
      expect(sportIds.has(match.sportId)).toBe(true);
      expect(categoryIds.has(match.categoryId)).toBe(true);
      expect(venueIds.has(match.venueId)).toBe(true);
      expect(clubIds.has(match.participant1.clubId)).toBe(true);
      expect(clubIds.has(match.participant2.clubId)).toBe(true);
      expect(officialIds.has(match.assignedOfficialId)).toBe(true);
      expect(match.scoreState).toBeDefined();
      expect(() => ScoringEngine.formatScore(match.sportId, match.scoreState)).not.toThrow();
    }
  });

  it('constructs complete knockout brackets across all sampled sports and categories', () => {
    const samples = [
      { sportId: 'badminton', categoryId: 'cat-badm-01' },
      { sportId: 'football', categoryId: 'cat-ftb-01' },
      { sportId: 'swimming', categoryId: 'cat-swm-01' },
      { sportId: 'lawn-tennis', categoryId: 'cat-ten-01' },
    ];

    for (const sample of samples) {
      const bracket = buildCategoryBracket(sample.sportId, sample.categoryId, DEMO_MATCHES);
      expect(bracket.quarterfinals.length).toBe(4);
      expect(bracket.semifinals.length).toBe(2);
      expect(bracket.finalMatch).toBeDefined();
    }
  });
});
