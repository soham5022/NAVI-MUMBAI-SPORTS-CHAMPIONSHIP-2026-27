// ============================================================================
// SPORTXTREME EVENTS — Registration Service Unit Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { RegistrationService } from '../src/services/registration/registration.service';
import { RawRegistrationRow } from '../src/services/registration/registration.types';

describe('Registration Batch Ingestion & Mapping', () => {
  it('correctly maps raw registration rows and detects clubs and sports', () => {
    const rows: RawRegistrationRow[] = [
      {
        registrationRef: 'REG-2026-001',
        fullName: 'Aryan Tendulkar',
        clubNameOrCode: 'Airoli Sports Association',
        sportNameOrCode: 'Badminton',
        eventCategory: "Men's Singles",
        gender: 'Male',
      },
      {
        registrationRef: 'REG-2026-002',
        fullName: 'Zain Merchant',
        clubNameOrCode: 'NMSA',
        sportNameOrCode: 'Cricket',
        eventCategory: 'Open T10',
        gender: 'Male',
      },
    ];

    const result = RegistrationService.processRegistrationBatch(rows);

    expect(result.totalRows).toBe(2);
    expect(result.successfulRecords.length).toBe(2);
    expect(result.successfulRecords[0].matchedClubId).toBe('asa');
    expect(result.successfulRecords[0].matchedSportId).toBe('badminton');
    expect(result.successfulRecords[1].matchedClubId).toBe('nmsa');
    expect(result.successfulRecords[1].matchedSportId).toBe('cricket');
  });

  it('detects duplicate registration references', () => {
    const rows: RawRegistrationRow[] = [
      {
        registrationRef: 'REG-DUP-001',
        fullName: 'Player One',
        clubNameOrCode: 'Nerul Gymkhana',
        sportNameOrCode: 'Table Tennis',
        eventCategory: 'Open',
        gender: 'Female',
      },
      {
        registrationRef: 'REG-DUP-001', // duplicate!
        fullName: 'Player Two',
        clubNameOrCode: 'NMMG',
        sportNameOrCode: 'Carrom',
        eventCategory: 'Singles',
        gender: 'Male',
      },
    ];

    const result = RegistrationService.processRegistrationBatch(rows);
    expect(result.successfulRecords.length).toBe(1);
    expect(result.duplicates.length).toBe(1);
    expect(result.duplicates[0].fullName).toBe('Player Two');
  });

  it('rejects invalid or unrecognized clubs and reports validation error', () => {
    const rows: RawRegistrationRow[] = [
      {
        registrationRef: 'REG-INV-001',
        fullName: 'Player Three',
        clubNameOrCode: 'Fictional Unknown Club 123',
        sportNameOrCode: 'Badminton',
        eventCategory: 'Open',
        gender: 'Male',
      },
    ];

    const result = RegistrationService.processRegistrationBatch(rows);
    expect(result.successfulRecords.length).toBe(0);
    expect(result.validationErrors.length).toBe(1);
  });

  it('parses CSV input and strictly validates rows against the 113 official categories', () => {
    const csv = `registrationRef,fullName,clubNameOrCode,sportNameOrCode,eventCategory,gender,partnerName
REG-CSV-1,Siddharth Kulkarni,ASA,Badminton,Men's Singles Open,Male,
REG-CSV-2,Kabir Desai,NMSA,Badminton,Men's Doubles Open,Male,Pranav Shinde
REG-CSV-3,Fake Player,Nerul Gymkhana,Badminton,Non Existent Made Up Category,Male,`;

    const parsed = RegistrationService.parseCsv(csv);
    expect(parsed.headerErrors).toEqual([]);
    expect(parsed.rows.length).toBe(3);

    const batch = RegistrationService.processRegistrationBatch(parsed.rows, {
      strictCategoryMatch: true,
    });

    expect(batch.successfulRecords.length).toBe(2);
    expect(batch.successfulRecords[0].matchedEventCategoryId).toBe('cat-badm-01');
    expect(batch.successfulRecords[1].matchedEventCategoryId).toBe('cat-badm-02');
    expect(batch.successfulRecords[1].partnerName).toBe('Pranav Shinde');
    expect(batch.validationErrors.length).toBe(1);
    expect(batch.validationErrors[0].reason).toMatch(/does not match any of the official categories/i);
  });
});
