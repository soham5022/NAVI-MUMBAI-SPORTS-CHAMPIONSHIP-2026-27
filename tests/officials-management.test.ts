import fs from 'fs';
import path from 'path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  vi.stubEnv('VITE_APP_MODE', 'demo');
});
import {
  AuthService,
  OfficialUser,
  canChiefRefereeManageSport,
  canManageFixtures,
  isChampionshipAdmin,
} from '../src/services/auth.service';
import * as supabaseLib from '../src/lib/supabase';
import { SupabaseDataService } from '../src/services/supabaseData.service';
import { useChampionshipStore } from '../src/store/useChampionshipStore';
import { Match } from '../src/types';
import {
  classifyMatchBucket,
  getEligibleOfficialsForMatch,
  validateStrongOfficialPassword,
} from '../src/utils/officialEligibility';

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

describe('SPORTXTREME — Complete Officials Management System', () => {
  beforeEach(() => {
    localStorage.clear();
    useChampionshipStore.getState().resetAllData();
  });

  it('provisions Head Umpires and Umpires with multi-sport & category scopes and blocks duplicate emails', () => {
    const store = useChampionshipStore.getState();

    const head = store.createOfficial(
      {
        name: 'Vikram Deshmukh',
        email: 'vikram.head@sportxtreme.in',
        phoneNumber: '+91 9820011223',
        role: 'chief_referee',
        assignedSportIds: ['badminton', 'table-tennis'],
      },
      'Master Admin'
    );

    expect(head.role).toBe('chief_referee');
    expect(head.assignedSportIds).toEqual(['badminton', 'table-tennis']);
    expect(head.phoneNumber).toBe('+91 9820011223');
    expect(head.isActive).toBe(true);

    expect(() =>
      useChampionshipStore.getState().createOfficial({
        name: 'Duplicate Account',
        email: 'VIKRAM.HEAD@sportxtreme.in',
        role: 'umpire',
        assignedSportIds: ['badminton'],
      })
    ).toThrow(/Duplicate account blocked/i);

    const umpire = useChampionshipStore.getState().createOfficial({
      name: 'Neha Kulkarni',
      email: 'neha.umpire@sportxtreme.in',
      role: 'umpire',
      assignedSportIds: ['badminton', 'squash'],
      assignedCategoryIds: ['cat-badm-01'],
      headUmpireBySport: { badminton: head.id },
    });

    expect(umpire.reportingHeadUmpireBySport).toEqual({ badminton: head.id });
    const links = useChampionshipStore.getState().headUmpireTeamAssignments;
    expect(
      links.some(
        (l) =>
          l.headUmpireUserId === head.id &&
          l.umpireUserId === umpire.id &&
          l.sportId === 'badminton' &&
          l.isActive
      )
    ).toBe(true);
  });

  it('links subordinate umpires per sport and rejects Head Umpires not authorized for that sport', () => {
    const store = useChampionshipStore.getState();
    const badmintonHead = store.createOfficial({
      name: 'Head Badminton',
      email: 'head.badm@sportxtreme.in',
      role: 'chief_referee',
      assignedSportIds: ['badminton'],
    });
    const squashHead = store.createOfficial({
      name: 'Head Squash',
      email: 'head.squash@sportxtreme.in',
      role: 'chief_referee',
      assignedSportIds: ['squash'],
    });
    const subUmpire = store.createOfficial({
      name: 'Sub Umpire',
      email: 'sub.umpire@sportxtreme.in',
      role: 'umpire',
      assignedSportIds: ['badminton', 'squash'],
    });

    // Cannot assign Squash Head Umpire to supervise Badminton
    expect(() =>
      useChampionshipStore
        .getState()
        .assignUmpireToHeadUmpire(subUmpire.id, 'badminton', squashHead.id)
    ).toThrow(/not assigned to supervise badminton/i);

    // Valid sport-matched supervision assignment succeeds & logs audit entry
    useChampionshipStore
      .getState()
      .assignUmpireToHeadUmpire(subUmpire.id, 'badminton', badmintonHead.id, 'Master Admin');

    const updated = useChampionshipStore
      .getState()
      .officials.find((o) => o.id === subUmpire.id);
    expect(updated?.reportingHeadUmpireBySport?.badminton).toBe(badmintonHead.id);
    expect(
      useChampionshipStore
        .getState()
        .auditLogs.some((a) => a.action === 'assign_umpire_to_head_umpire' && a.entityId === subUmpire.id)
    ).toBe(true);
  });

  it('enforces role change authorization and blocks SPORTXTREME Admin from promoting to super_admin', () => {
    const store = useChampionshipStore.getState();
    const umpire = store.createOfficial({
      name: 'Rohan Joshi',
      email: 'rohan.joshi@sportxtreme.in',
      role: 'umpire',
      assignedSportIds: ['chess'],
    });

    // Head Umpire cannot change roles
    expect(() =>
      useChampionshipStore
        .getState()
        .changeOfficialRole(umpire.id, 'chief_referee', 'Head Ref', 'chief_referee')
    ).toThrow(/Unauthorized/i);

    // SPORTXTREME Admin cannot promote to super_admin
    expect(() =>
      useChampionshipStore
        .getState()
        .changeOfficialRole(umpire.id, 'super_admin', 'SPORTXTREME Admin', 'admin')
    ).toThrow(/cannot promote an account to super_admin/i);

    // Even super_admin cannot promote arbitrary accounts to super_admin via operational tool
    expect(() =>
      useChampionshipStore
        .getState()
        .changeOfficialRole(umpire.id, 'super_admin', 'Master Admin', 'super_admin')
    ).toThrow(/restricted/i);

    // SPORTXTREME Admin CAN change umpire -> chief_referee (audited)
    useChampionshipStore
      .getState()
      .changeOfficialRole(umpire.id, 'chief_referee', 'SPORTXTREME Admin', 'admin');

    const refreshed = useChampionshipStore.getState().officials.find((o) => o.id === umpire.id);
    expect(refreshed?.role).toBe('chief_referee');
    expect(
      useChampionshipStore
        .getState()
        .auditLogs.some((a) => a.action === 'change_official_role' && a.entityId === umpire.id)
    ).toBe(true);
  });

  it('scopes Head Umpires strictly to authorized sports and revokes operational access on deactivation', () => {
    const store = useChampionshipStore.getState();

    const scopedHead = store.createOfficial({
      name: 'Ananya Rao',
      email: 'ananya.head@sportxtreme.in',
      role: 'chief_referee',
      assignedSportIds: ['badminton'],
    });

    expect(canManageFixtures(scopedHead)).toBe(true);
    expect(isChampionshipAdmin(scopedHead)).toBe(false);
    expect(canChiefRefereeManageSport(scopedHead, 'badminton')).toBe(true);
    expect(canChiefRefereeManageSport(scopedHead, 'football')).toBe(false);

    const activeUmpire = store.createOfficial({
      name: 'Karan Mehta',
      email: 'karan.umpire@sportxtreme.in',
      role: 'umpire',
      assignedSportIds: ['badminton'],
    });

    const match: Match = {
      id: 'match-test-scope-1',
      matchNumber: 'BDM-SCOPE-1',
      sportId: 'badminton',
      categoryId: 'cat-badm-01',
      round: 'Group Stage',
      venueId: 'venue-asa-airoli',
      scheduledTime: new Date().toISOString(),
      status: 'scheduled',
      participant1: { id: 'p1', name: 'Player A', shortName: 'PA', clubId: 'asa', isTeam: false },
      participant2: { id: 'p2', name: 'Player B', shortName: 'PB', clubId: 'nmsa', isTeam: false },
      score: { type: 'racquet', sets: [], currentGame: { p1: 0, p2: 0 } },
      scoreHistory: [],
      assignedOfficialId: activeUmpire.id,
      lastUpdated: 'Now',
    };

    const otherSportMatch: Match = {
      ...match,
      id: 'match-test-scope-2',
      matchNumber: 'FTB-SCOPE-2',
      sportId: 'football',
      categoryId: 'cat-foot-01',
      assignedOfficialId: 'someone-else',
    };

    expect(AuthService.isAuthorizedForMatch(null, match)).toBe(false);
    expect(canManageFixtures(null)).toBe(false);
    expect(canChiefRefereeManageSport(null, 'badminton')).toBe(false);

    expect(AuthService.isAuthorizedForMatch(activeUmpire, match)).toBe(true);
    expect(AuthService.isAuthorizedForMatch(activeUmpire, otherSportMatch)).toBe(false);
    expect(classifyMatchBucket(match.status)).toBe('upcoming');

    // Eligible dropdown lists active umpire for badminton
    const eligibleBefore = getEligibleOfficialsForMatch(
      useChampionshipStore.getState().officials,
      'badminton',
      'cat-badm-01'
    );
    expect(eligibleBefore.some((o) => o.id === activeUmpire.id)).toBe(true);

    // Deactivate umpire and Head Umpire -> lose operational access immediately
    useChampionshipStore.getState().toggleOfficialActive(activeUmpire.id, 'Master Admin');
    useChampionshipStore.getState().toggleOfficialActive(scopedHead.id, 'Master Admin');

    const deactivatedUmpire = useChampionshipStore
      .getState()
      .officials.find((o) => o.id === activeUmpire.id) as OfficialUser;
    const deactivatedHead = useChampionshipStore
      .getState()
      .officials.find((o) => o.id === scopedHead.id) as OfficialUser;

    expect(deactivatedUmpire.isActive).toBe(false);
    expect(AuthService.isAuthorizedForMatch(deactivatedUmpire, match)).toBe(false);
    expect(canManageFixtures(deactivatedHead)).toBe(false);
    expect(canChiefRefereeManageSport(deactivatedHead, 'badminton')).toBe(false);

    const eligibleAfter = getEligibleOfficialsForMatch(
      useChampionshipStore.getState().officials,
      'badminton',
      'cat-badm-01'
    );
    expect(eligibleAfter.some((o) => o.id === activeUmpire.id)).toBe(false);
  });

  it('verifies required Officials Management UI views, filters, and status badges exist cleanly', () => {
    const adminDash = fs.readFileSync(path.resolve('src/pages/Admin/AdminDashboard.tsx'), 'utf8');
    expect(adminDash).toContain('Officials Management');

    const panel = fs.readFileSync(
      path.resolve('src/pages/Admin/components/AdminUmpiresPanel.tsx'),
      'utf8'
    );
    expect(panel).toContain('HEAD UMPIRES');
    expect(panel).toContain('UMPIRES / REFEREES');
    expect(panel).toContain('SPORTS → OFFICIATING TEAMS');
    expect(panel).toContain('+ ADD OFFICIAL');
    expect(panel).toContain('HEAD UMPIRE');
    expect(panel).toContain('UMPIRE');
    expect(panel).toContain('ACTIVE');
    expect(panel).toContain('INACTIVE');
    expect(panel).toContain('UNASSIGNED MATCHES');
    expect(panel).toContain('LIVE MATCHES');
    expect(panel).toContain('CREATE LOGIN');
    expect(panel).toContain('Auto-Generate Password');
    expect(panel).toContain('Set Password Manually');
    expect(panel).toContain('Confirm Password');
    expect(panel).toContain('Retry Provisioning');
    expect(panel).toContain('Generated Temporary Password (Shown Once');
    // Ensure manual Supabase Auth UUID input and Dashboard-first instruction are removed from UI
    expect(panel).not.toContain('Supabase Auth User UUID');
    expect(panel).not.toContain('Link Existing Auth UUID');
    expect(panel).not.toContain('Supabase Dashboard');
    expect(panel).not.toContain('Users first');
    expect(panel).not.toContain('formAuthUuid');
    expect(panel).not.toContain('Auth UUID');

    const edgeFn = fs.readFileSync(
      path.resolve('supabase/functions/admin-provision-official/index.ts'),
      'utf8'
    );
    expect(edgeFn).toContain('findAuthUserByEmail');
    expect(edgeFn).toContain('auth.admin.createUser');
    expect(edgeFn).toContain('generateSecureTemporaryPassword');
    expect(edgeFn).toContain('isStrongManualPassword');
    expect(edgeFn).toContain('SCHEMA_NOT_READY');
    expect(edgeFn).toContain('can_head_umpire_provision_umpire');
    expect(edgeFn).toContain('if (sportUpsertErr) throw sportUpsertErr');
    expect(edgeFn).toContain('DUPLICATE_ACCOUNT');
    expect(edgeFn).toContain('!callerProfile.is_active');
    expect(edgeFn).toContain("callerProfile.role === 'chief_referee'");
    expect(edgeFn).toContain("role === 'super_admin'");
    expect(edgeFn).not.toContain('existingAuthUuid');
  });

  it('validates strong manual passwords (>=12 chars) and forwards manualPassword securely to Edge Function', async () => {
    expect(validateStrongOfficialPassword('Short1!')).toMatch(/12 characters/i);
    expect(validateStrongOfficialPassword('alllowercasepassword')).toMatch(/Strong password required/i);
    expect(validateStrongOfficialPassword('SportXtreme@2026', 'Mismatch@2026')).toMatch(/do not match/i);
    expect(validateStrongOfficialPassword('SportXtreme@2026', 'SportXtreme@2026')).toBeNull();

    const invokeMock = vi.fn().mockResolvedValueOnce({
      data: {
        success: true,
        officialId: 'auth-uuid-manual-1',
        created: true,
        existedInAuth: false,
        temporaryPassword: 'SportXtreme@2026',
        recoveryNote: null,
      },
      error: null,
    });
    const bootstrapSpy = vi
      .spyOn(SupabaseDataService, 'bootstrapLiveChampionship')
      .mockResolvedValue(undefined as never);
    const cacheSpy = vi
      .spyOn(SupabaseDataService as unknown as { ensureEventCodeCache: () => Promise<void> }, 'ensureEventCodeCache')
      .mockResolvedValue(undefined);
    const clientSpy = vi
      .spyOn(supabaseLib, 'requireSupabaseClient')
      .mockReturnValue({
        functions: { invoke: invokeMock },
      } as unknown as ReturnType<typeof supabaseLib.requireSupabaseClient>);

    try {
      const res = await SupabaseDataService.inviteOrProvisionOfficialViaEdge({
        displayName: 'Manual Pass Umpire',
        email: 'manual.umpire@sportxtreme.in',
        role: 'umpire',
        assignedSportIds: ['badminton'],
        isActive: true,
        manualPassword: 'SportXtreme@2026',
      });
      expect(res.created).toBe(true);
      expect(res.temporaryPassword).toBe('SportXtreme@2026');
      expect(invokeMock).toHaveBeenCalledWith(
        'admin-provision-official',
        expect.objectContaining({
          body: expect.objectContaining({
            manualPassword: 'SportXtreme@2026',
          }),
        })
      );
    } finally {
      clientSpy.mockRestore();
      bootstrapSpy.mockRestore();
      cacheSpy.mockRestore();
    }
  });

  it('invokes automatic provisioning Edge Function for temp-password creation, existing user linking, duplicate emails, and unauthorized errors cleanly', async () => {
    const invokeMock = vi.fn();
    const bootstrapSpy = vi
      .spyOn(SupabaseDataService, 'bootstrapLiveChampionship')
      .mockResolvedValue(undefined as never);
    const cacheSpy = vi
      .spyOn(SupabaseDataService as unknown as { ensureEventCodeCache: () => Promise<void> }, 'ensureEventCodeCache')
      .mockResolvedValue(undefined);
    const clientSpy = vi
      .spyOn(supabaseLib, 'requireSupabaseClient')
      .mockReturnValue({
        functions: { invoke: invokeMock },
      } as unknown as ReturnType<typeof supabaseLib.requireSupabaseClient>);

    try {
      // 1. New user login creation returns one-time temporaryPassword
      invokeMock.mockResolvedValueOnce({
        data: {
          success: true,
          officialId: 'auth-uuid-new-1',
          created: true,
          existedInAuth: false,
          temporaryPassword: 'Temp#Sx92User!Q',
          recoveryNote: null,
        },
        error: null,
      });
      const resNew = await SupabaseDataService.inviteOrProvisionOfficialViaEdge({
        displayName: 'New Head Umpire',
        email: 'new.head@sportxtreme.in',
        role: 'chief_referee',
        assignedSportIds: ['badminton', 'tennis-cricket'],
        isActive: true,
      });
      expect(resNew).toEqual({
        officialId: 'auth-uuid-new-1',
        created: true,
        existedInAuth: false,
        temporaryPassword: 'Temp#Sx92User!Q',
        recoveryNote: null,
      });
      expect(bootstrapSpy).toHaveBeenCalled();

      // 2. Existing user reused by email without duplicate creation or password overwrite
      invokeMock.mockResolvedValueOnce({
        data: {
          success: true,
          officialId: 'auth-uuid-existing-2',
          created: false,
          existedInAuth: true,
          temporaryPassword: null,
          recoveryNote: 'Existing Auth account linked without modifying its password.',
        },
        error: null,
      });
      const resExisting = await SupabaseDataService.inviteOrProvisionOfficialViaEdge({
        displayName: 'Existing Umpire',
        email: 'existing.umpire@sportxtreme.in',
        role: 'umpire',
        assignedSportIds: ['badminton'],
        isActive: true,
      });
      expect(resExisting).toEqual({
        officialId: 'auth-uuid-existing-2',
        created: false,
        existedInAuth: true,
        temporaryPassword: null,
        recoveryNote: 'Existing Auth account linked without modifying its password.',
      });

      // 3. Duplicate email error parsed cleanly from Edge HTTP error context
      invokeMock.mockResolvedValueOnce({
        data: null,
        error: {
          message: 'Edge Function returned a non-2xx status code',
          context: {
            json: async () => ({
              error: 'DUPLICATE_ACCOUNT: Email dup@sportxtreme.in already belongs to another profile.',
            }),
          },
        },
      });
      await expect(
        SupabaseDataService.inviteOrProvisionOfficialViaEdge({
          displayName: 'Duplicate Official',
          email: 'dup@sportxtreme.in',
          role: 'umpire',
          assignedSportIds: ['squash'],
        })
      ).rejects.toThrow(/DUPLICATE_ACCOUNT/);

      // 4. Unauthorized caller error parsed cleanly
      invokeMock.mockResolvedValueOnce({
        data: null,
        error: {
          message: 'Edge Function returned a non-2xx status code',
          context: {
            json: async () => ({
              error: 'UNAUTHORIZED: Master Admin or SPORTXTREME Admin access required.',
            }),
          },
        },
      });
      await expect(
        SupabaseDataService.inviteOrProvisionOfficialViaEdge({
          displayName: 'Blocked Call',
          email: 'blocked@sportxtreme.in',
          role: 'umpire',
          assignedSportIds: ['chess'],
        })
      ).rejects.toThrow(/UNAUTHORIZED/);
    } finally {
      clientSpy.mockRestore();
      bootstrapSpy.mockRestore();
      cacheSpy.mockRestore();
    }
  });
});
