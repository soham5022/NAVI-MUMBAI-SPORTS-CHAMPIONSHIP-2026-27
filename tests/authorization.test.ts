// ============================================================================
// SPORTXTREME EVENTS — Authorization & Access Control Unit Tests
// ============================================================================

import { describe, it, expect, vi } from 'vitest';
vi.hoisted(() => {
  vi.stubEnv('VITE_APP_MODE', 'demo');
});
import {
  AuthService,
  OfficialUser,
  isDeveloperOwner,
  isChampionshipAdmin,
  isChiefReferee,
  canManageFixtures,
  getDefaultRouteForRole,
} from '../src/services/auth.service';

describe('Authorization & Role Access Control', () => {
  const refereeA: OfficialUser = {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Rajesh Shinde',
    email: 'referee.shinde@sportxtremeevents.com',
    role: 'referee',
    assignedMatchIds: ['match-badminton-01', 'match-tennis-01'],
  };

  const refereeB: OfficialUser = {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Amit Patil',
    email: 'referee.patil@sportxtremeevents.com',
    role: 'referee',
    assignedMatchIds: ['match-cricket-01', 'match-football-01'],
  };

  const superAdmin: OfficialUser = {
    id: '00000000-0000-0000-0000-000000000099',
    name: 'Super Administrator',
    email: 'superadmin@sportxtremeevents.com',
    role: 'super_admin',
    assignedMatchIds: [],
  };

  it('permits referee to modify only assigned matches', () => {
    // Referee A assigned to badminton match
    expect(AuthService.isAssignedToMatch(refereeA, 'match-badminton-01')).toBe(true);
    // Referee A NOT assigned to cricket match
    expect(AuthService.isAssignedToMatch(refereeA, 'match-cricket-01')).toBe(false);

    // Referee B assigned to cricket match
    expect(AuthService.isAssignedToMatch(refereeB, 'match-cricket-01')).toBe(true);
    // Referee B NOT assigned to badminton match
    expect(AuthService.isAssignedToMatch(refereeB, 'match-badminton-01')).toBe(false);
  });

  it('denies unauthenticated / null user', () => {
    expect(AuthService.isAssignedToMatch(null, 'match-badminton-01')).toBe(false);
    expect(AuthService.isAssignedToMatch(null, 'match-cricket-01')).toBe(false);
  });

  it('permits Super Admin to modify any match', () => {
    expect(AuthService.isAssignedToMatch(superAdmin, 'match-badminton-01')).toBe(true);
    expect(AuthService.isAssignedToMatch(superAdmin, 'match-cricket-01')).toBe(true);
    expect(AuthService.isAssignedToMatch(superAdmin, 'any-unassigned-match-id')).toBe(true);
  });

  it('enforces Phase 3 strict dual Sport + Match isolation via isAuthorizedForMatch', () => {
    const badmintonUmpire: OfficialUser = {
      id: 'off-bdm-1',
      name: 'Ramesh Kadam',
      email: 'referee.kadam@sportxtremeevents.com',
      role: 'umpire',
      assignedSportIds: ['badminton'],
      assignedCategoryIds: [],
      assignedMatchIds: ['mat-bdm-101'],
      isActive: true,
    };

    // Permitted: assigned sport + assigned match
    expect(
      AuthService.isAuthorizedForMatch(badmintonUmpire, {
        id: 'mat-bdm-101',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
      })
    ).toBe(true);

    // Rejected: same sport (badminton), DIFFERENT unassigned match
    expect(
      AuthService.isAuthorizedForMatch(badmintonUmpire, {
        id: 'mat-bdm-999',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
      })
    ).toBe(false);

    // Rejected: assigned match ID somehow without matching sport scope
    expect(
      AuthService.isAuthorizedForMatch(badmintonUmpire, {
        id: 'mat-bdm-101',
        sportId: 'lawn-tennis',
        categoryId: 'cat-ten-01',
      })
    ).toBe(false);

    // Rejected: deactivated account even with assigned sport & match
    const deactivatedUmpire: OfficialUser = { ...badmintonUmpire, isActive: false };
    expect(
      AuthService.isAuthorizedForMatch(deactivatedUmpire, {
        id: 'mat-bdm-101',
        sportId: 'badminton',
        categoryId: 'cat-badm-01',
      })
    ).toBe(false);

    // Rejected: category narrowing excludes other category
    const restrictedCategoryUmpire: OfficialUser = {
      ...badmintonUmpire,
      assignedCategoryIds: ['cat-badm-01'],
    };
    expect(
      AuthService.isAuthorizedForMatch(restrictedCategoryUmpire, {
        id: 'mat-bdm-101',
        sportId: 'badminton',
        categoryId: 'cat-badm-07',
      })
    ).toBe(false);
  });

  it('defaults to unauthenticated null session instead of auto-logging in demo officials', () => {
    expect(AuthService.getCurrentOfficial()).toBeNull();
  });

  it('rejects unrecognized email credentials on loginOfficial in demo mode', async () => {
    await expect(
      AuthService.loginOfficial('intruder@example.com', 'password123')
    ).rejects.toThrow(/INVALID_CREDENTIALS/);
  });

  it('enforces 5-role access hierarchy, dashboard routing, and Chief Referee scoring guard', () => {
    const owner: OfficialUser = { id: 'u1', name: 'Owner', email: 'o@x.com', role: 'super_admin', assignedMatchIds: [] };
    const admin: OfficialUser = { id: 'u2', name: 'Admin', email: 'a@x.com', role: 'admin', assignedMatchIds: [] };
    const chief: OfficialUser = {
      id: 'u3',
      name: 'Chief',
      email: 'c@x.com',
      role: 'chief_referee',
      assignedSportIds: [],
      assignedMatchIds: [],
    };
    const umpire: OfficialUser = {
      id: 'u4',
      name: 'Umpire',
      email: 'u@x.com',
      role: 'umpire',
      assignedSportIds: ['badminton'],
      assignedMatchIds: ['mat-1'],
    };

    expect(isDeveloperOwner(owner)).toBe(true);
    expect(isDeveloperOwner(admin)).toBe(false);

    expect(isChampionshipAdmin(owner)).toBe(true);
    expect(isChampionshipAdmin(admin)).toBe(true);
    expect(isChampionshipAdmin(chief)).toBe(false);
    expect(isChampionshipAdmin(umpire)).toBe(false);

    expect(isChiefReferee(chief)).toBe(true);
    expect(canManageFixtures(chief)).toBe(true);
    expect(canManageFixtures(umpire)).toBe(false);
    expect(canManageFixtures(null)).toBe(false);

    // Dashboard routing per role
    expect(getDefaultRouteForRole('super_admin')).toBe('/admin');
    expect(getDefaultRouteForRole('admin')).toBe('/admin');
    expect(getDefaultRouteForRole('chief_referee')).toBe('/chief-referee');
    expect(getDefaultRouteForRole('umpire')).toBe('/officials/dashboard');

    // Chief Referee cannot alter scores directly unless separately assigned sport + match
    expect(
      AuthService.isAuthorizedForMatch(chief, { id: 'mat-1', sportId: 'badminton', categoryId: 'cat-badm-01' })
    ).toBe(false);

    const assignedChief: OfficialUser = {
      ...chief,
      assignedSportIds: ['badminton'],
      assignedMatchIds: ['mat-1'],
    };
    expect(
      AuthService.isAuthorizedForMatch(assignedChief, { id: 'mat-1', sportId: 'badminton', categoryId: 'cat-badm-01' })
    ).toBe(true);
  });
});
