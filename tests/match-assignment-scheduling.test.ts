// ============================================================================
// SPORTXTREME EVENTS — Match Assignment, Reassignment & IST Scheduling Tests
// ============================================================================

import fs from 'fs';
import path from 'path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  vi.stubEnv('VITE_APP_MODE', 'demo');
});
import {
  combineIstDateAndTimeToUtcIso,
  formatChampionshipDate,
  formatChampionshipDateTime,
  formatChampionshipTime,
  formatTime24To12h,
  getChampionshipDateKey,
  parseChampionshipDateToIsoDate,
} from '../src/utils/championshipDateTime';
import {
  classifyMatchBucket,
  getEligibleOfficialsForMatch,
  isOfficialEligibleForSportCategory,
} from '../src/utils/officialEligibility';
import { AuthService, OfficialUser } from '../src/services/auth.service';
import { useChampionshipStore } from '../src/store/useChampionshipStore';

beforeAll(() => {
  if (typeof globalThis.localStorage === 'undefined') {
    const mem = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
        setItem: (k: string, v: string) => mem.set(k, v),
        removeItem: (k: string) => mem.delete(k),
        clear: () => mem.clear(),
      },
      configurable: true,
    });
  }
});

describe('Asia/Kolkata Match Date & Time Scheduling Utilities', () => {
  it('parses and validates DD/MM/YYYY dates and rejects impossible calendar dates', () => {
    expect(parseChampionshipDateToIsoDate('08/12/2026')).toBe('2026-12-08');
    expect(parseChampionshipDateToIsoDate('29/02/2024')).toBe('2024-02-29');
    expect(parseChampionshipDateToIsoDate('29/02/2026')).toBeNull();
    expect(parseChampionshipDateToIsoDate('31/04/2026')).toBeNull();
    expect(parseChampionshipDateToIsoDate('')).toBeNull();
  });

  it('combines DD/MM/YYYY and 24h time in Asia/Kolkata (+05:30) to exact UTC TIMESTAMPTZ', () => {
    const res = combineIstDateAndTimeToUtcIso('10/12/2026', '14:30');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.utcIso).toBe('2026-12-10T09:00:00.000Z');
      expect(res.istDateDisplay).toBe('10/12/2026');
      expect(res.istTimeDisplay).toBe('02:30 PM IST');
      expect(formatChampionshipDate(res.utcIso)).toBe('10/12/2026');
      expect(formatChampionshipTime(res.utcIso)).toBe('02:30 PM IST');
      expect(formatChampionshipDateTime(res.utcIso)).toBe('10/12/2026 • 02:30 PM IST');
    }
  });

  it('groups early-morning IST fixtures under their IST calendar day rather than UTC day', () => {
    // 2026-12-10 01:00 AM IST === 2026-12-09 19:30 UTC
    const earlyMorning = combineIstDateAndTimeToUtcIso('10/12/2026', '01:00');
    expect(earlyMorning.ok).toBe(true);
    if (earlyMorning.ok) {
      expect(earlyMorning.utcIso).toBe('2026-12-09T19:30:00.000Z');
      expect(getChampionshipDateKey(earlyMorning.utcIso)).toBe('2026-12-10');
      expect(formatChampionshipTime(earlyMorning.utcIso)).toBe('01:00 AM IST');
    }
    expect(formatTime24To12h('00:05')).toBe('12:05 AM');
    expect(formatTime24To12h('12:00')).toBe('12:00 PM');
  });

  it('rejects missing or invalid scheduling inputs', () => {
    expect(combineIstDateAndTimeToUtcIso('', '10:00').ok).toBe(false);
    expect(combineIstDateAndTimeToUtcIso('10/12/2026', '').ok).toBe(false);
    expect(combineIstDateAndTimeToUtcIso('31/02/2026', '10:00').ok).toBe(false);
  });
});

describe('Eligible Umpire Filtering, Status Classification & Reassignment Sync', () => {
  const officials: OfficialUser[] = [
    {
      id: 'uuid-admin',
      name: 'SportXtreme Admin',
      email: 'admin@sportxtremeevents.com',
      role: 'admin',
      assignedSportIds: ['badminton'],
      assignedCategoryIds: [],
      assignedMatchIds: [],
      isActive: true,
    },
    {
      id: 'uuid-inactive',
      name: 'Inactive Umpire',
      email: 'inactive@sportxtremeevents.com',
      role: 'umpire',
      assignedSportIds: ['badminton'],
      assignedCategoryIds: [],
      assignedMatchIds: [],
      isActive: false,
    },
    {
      id: 'uuid-cricket',
      name: 'Cricket Only Umpire',
      email: 'cricket@sportxtremeevents.com',
      role: 'umpire',
      assignedSportIds: ['leather-cricket'],
      assignedCategoryIds: [],
      assignedMatchIds: [],
      isActive: true,
    },
    {
      id: 'uuid-temp-badm',
      name: 'Temporary Umpire',
      email: 'temp.umpire@sportxtremeevents.com',
      role: 'umpire',
      assignedSportIds: ['badminton', 'squash'],
      assignedCategoryIds: ['cat-sqh-01'],
      assignedMatchIds: [],
      isActive: true,
    },
    {
      id: 'uuid-restricted-badm',
      name: 'Womens Only Badminton Umpire',
      email: 'women.badm@sportxtremeevents.com',
      role: 'referee',
      assignedSportIds: ['badminton'],
      assignedCategoryIds: ['cat-badm-07'],
      assignedMatchIds: [],
      isActive: true,
    },
  ];

  it('filters active eligible umpires by sport & sport-scoped category and excludes admins/inactive', () => {
    const mensSinglesEligible = getEligibleOfficialsForMatch(
      officials,
      'badminton',
      'cat-badm-01'
    );
    expect(mensSinglesEligible.map((o) => o.id)).toEqual(['uuid-temp-badm']);

    const womensSinglesEligible = getEligibleOfficialsForMatch(
      officials,
      'badminton',
      'cat-badm-07'
    );
    expect(womensSinglesEligible.map((o) => o.id)).toEqual([
      'uuid-temp-badm',
      'uuid-restricted-badm',
    ]);

    expect(isOfficialEligibleForSportCategory(officials[0], 'badminton')).toBe(false);
    expect(isOfficialEligibleForSportCategory(officials[1], 'badminton')).toBe(false);
    expect(isOfficialEligibleForSportCategory(officials[2], 'badminton')).toBe(false);
  });

  it('classifies match statuses consistently into Upcoming, Live, and Completed buckets', () => {
    expect(classifyMatchBucket('scheduled')).toBe('upcoming');
    expect(classifyMatchBucket('upcoming')).toBe('upcoming');
    expect(classifyMatchBucket('ready')).toBe('upcoming');
    expect(classifyMatchBucket('delayed')).toBe('upcoming');
    expect(classifyMatchBucket('postponed')).toBe('upcoming');

    expect(classifyMatchBucket('live')).toBe('live');
    expect(classifyMatchBucket('paused')).toBe('live');

    expect(classifyMatchBucket('completed')).toBe('completed');
    expect(classifyMatchBucket('walkover')).toBe('completed');
    expect(classifyMatchBucket('withdrawal')).toBe('completed');
    expect(classifyMatchBucket('cancelled')).toBe('completed');
  });

  beforeEach(() => {
    localStorage.clear();
    useChampionshipStore.getState().resetAllData();
  });

  it('updates official assignedMatchIds on match creation & removes visibility on reassignment even with stale session snapshot', () => {
    const store = useChampionshipStore.getState();
    const off1 = store.officials.find((o) => o.id === 'off-1')!;
    const off2 = store.officials.find((o) => o.id === 'off-2')!;
    const matchId = `mat-reassign-${Date.now()}`;

    store.addMatch({
      id: matchId,
      matchNumber: 'M-BDM-888',
      sportId: 'badminton',
      categoryId: 'cat-badm-01',
      round: 'Quarter-Final',
      venueId: 'venue-asa-airoli',
      scheduledTime: '2026-12-15T10:00:00.000Z',
      status: 'scheduled',
      participant1: { id: 'p1', name: 'Player 1', shortName: 'P1', clubId: 'asa', isTeam: false },
      participant2: { id: 'p2', name: 'Player 2', shortName: 'P2', clubId: 'nmsa', isTeam: false },
      score: { type: 'racquet', summaryText: 'Scheduled' },
      scoreHistory: [],
      assignedOfficialId: off1.id,
      lastUpdated: 'now',
    });

    const staleOff1Snapshot = {
      ...off1,
      assignedMatchIds: [...off1.assignedMatchIds, matchId],
    };
    const matchAfterCreate = useChampionshipStore.getState().getMatch(matchId)!;
    expect(AuthService.isAuthorizedForMatch(staleOff1Snapshot, matchAfterCreate)).toBe(true);

    // Reassign to off-2 (who also gets badminton sport permission in store)
    store.assignOfficialToMatch(matchId, off2.id, 'Super Administrator');
    const reassignedMatch = useChampionshipStore.getState().getMatch(matchId)!;
    const updatedOff1 = useChampionshipStore.getState().officials.find((o) => o.id === 'off-1')!;
    const updatedOff2 = useChampionshipStore.getState().officials.find((o) => o.id === 'off-2')!;

    expect(reassignedMatch.assignedOfficialId).toBe(off2.id);
    expect(updatedOff1.assignedMatchIds).not.toContain(matchId);
    expect(updatedOff2.assignedMatchIds).toContain(matchId);

    // Even if off-1 still held a stale login snapshot, mismatch on assignedOfficialId blocks immediately
    expect(AuthService.isAuthorizedForMatch(staleOff1Snapshot, reassignedMatch)).toBe(false);
    expect(AuthService.isAuthorizedForMatch(updatedOff2, reassignedMatch)).toBe(true);
  });

  it('removes datetime-local and hardcoded December 2026 defaults from match creation and reschedule UI', () => {
    const modalSrc = fs.readFileSync(
      path.resolve('src/components/match/QuickMatchModal.tsx'),
      'utf8'
    );
    const panelSrc = fs.readFileSync(
      path.resolve('src/pages/Admin/components/AdminMatchesPanel.tsx'),
      'utf8'
    );

    expect(modalSrc).not.toContain('datetime-local');
    expect(modalSrc).not.toContain('2026-12');
    expect(panelSrc).not.toContain('datetime-local');
    expect(panelSrc).not.toContain('2026-12');
  });
});
