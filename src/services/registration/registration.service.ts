// ============================================================================
// SPORTXTREME EVENTS — Registration Sync, CSV Parser & Ingestion Service
// ============================================================================

import {
  RawRegistrationRow,
  RegistrationImportResult,
} from './registration.types';
import { RawRegistrationRowSchema } from './registration.validator';
import {
  MapRegistrationOptions,
  RegistrationMapper,
} from './registration.mapper';

export interface CsvParseResult {
  rows: RawRegistrationRow[];
  headerErrors: string[];
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

const HEADER_ALIAS_MAP: Record<string, keyof RawRegistrationRow> = {
  registrationref: 'registrationRef',
  regref: 'registrationRef',
  ref: 'registrationRef',
  reference: 'registrationRef',
  registrationid: 'registrationRef',
  fullname: 'fullName',
  playername: 'fullName',
  name: 'fullName',
  participant: 'fullName',
  displayname: 'displayName',
  club: 'clubNameOrCode',
  clubname: 'clubNameOrCode',
  clubnameorcode: 'clubNameOrCode',
  clubcode: 'clubNameOrCode',
  sport: 'sportNameOrCode',
  sportname: 'sportNameOrCode',
  sportnameorcode: 'sportNameOrCode',
  category: 'eventCategory',
  eventcategory: 'eventCategory',
  event: 'eventCategory',
  categoryname: 'eventCategory',
  gender: 'gender',
  sex: 'gender',
  partner: 'partnerName',
  partnername: 'partnerName',
  doublespartner: 'partnerName',
  team: 'teamName',
  teamname: 'teamName',
  squad: 'teamName',
  dob: 'dateOfBirth',
  dateofbirth: 'dateOfBirth',
  phone: 'contactPhone',
  contactphone: 'contactPhone',
  email: 'contactEmail',
  contactemail: 'contactEmail',
  paymentstatus: 'paymentStatus',
};

export class RegistrationService {
  /**
   * Parses CSV text (supports quoted fields, CRLF/LF, UTF-8 BOM, flexible column headers)
   * into normalized RawRegistrationRow entries.
   */
  public static parseCsv(csvText: string): CsvParseResult {
    const cleaned = csvText.replace(/^\uFEFF/, '').trim();
    if (!cleaned) {
      return { rows: [], headerErrors: ['CSV content is empty.'] };
    }

    const lines = cleaned
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      return {
        rows: [],
        headerErrors: ['CSV must include a header row and at least one registration row.'],
      };
    }

    const rawHeaders = splitCsvLine(lines[0]);
    const mappedHeaders = rawHeaders.map((header) => {
      const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      return HEADER_ALIAS_MAP[normalized] || null;
    });

    const requiredFields: Array<keyof RawRegistrationRow> = [
      'registrationRef',
      'fullName',
      'clubNameOrCode',
      'sportNameOrCode',
      'eventCategory',
      'gender',
    ];

    const missing = requiredFields.filter((f) => !mappedHeaders.includes(f));
    const headerErrors =
      missing.length > 0
        ? [`Missing required CSV column(s): ${missing.join(', ')}`]
        : [];

    const rows: RawRegistrationRow[] = [];
    for (let i = 1; i < lines.length; i += 1) {
      const cells = splitCsvLine(lines[i]);
      if (cells.every((c) => c === '')) continue;

      const record: Partial<RawRegistrationRow> = {};
      mappedHeaders.forEach((fieldKey, colIndex) => {
        if (!fieldKey) return;
        record[fieldKey] = cells[colIndex] ?? '';
      });

      rows.push({
        registrationRef: record.registrationRef || `CSV-ROW-${i}`,
        fullName: record.fullName || '',
        displayName: record.displayName,
        clubNameOrCode: record.clubNameOrCode || '',
        sportNameOrCode: record.sportNameOrCode || '',
        eventCategory: record.eventCategory || '',
        gender: record.gender || '',
        dateOfBirth: record.dateOfBirth,
        contactPhone: record.contactPhone,
        contactEmail: record.contactEmail,
        paymentStatus: record.paymentStatus,
        partnerName: record.partnerName,
        teamName: record.teamName,
      });
    }

    return { rows, headerErrors };
  }

  /**
   * Validates and processes a batch of registration records from CSV or Google Sheets
   */
  public static processRegistrationBatch(
    rows: RawRegistrationRow[],
    options: MapRegistrationOptions = {}
  ): RegistrationImportResult {
    const result: RegistrationImportResult = {
      totalRows: rows.length,
      successfulRecords: [],
      duplicates: [],
      validationErrors: [],
    };

    const seenRefs = new Set<string>();

    rows.forEach((row, index) => {
      // 1. Zod schema validation
      const parse = RawRegistrationRowSchema.safeParse(row);
      if (!parse.success) {
        result.validationErrors.push({
          row: index + 1,
          reason: parse.error.issues.map((i) => i.message).join(', '),
          raw: row,
        });
        return;
      }

      // 2. Duplicate reference check
      const refKey = row.registrationRef.trim().toLowerCase();
      if (seenRefs.has(refKey)) {
        result.duplicates.push(row);
        return;
      }
      seenRefs.add(refKey);

      // 3. Normalization & 113-category matching
      const validated = RegistrationMapper.mapToValidated(row, options);
      if (!validated) {
        const clubMatched = RegistrationMapper.mapClub(row.clubNameOrCode);
        const sportMatched = RegistrationMapper.mapSport(row.sportNameOrCode);
        const reason = !clubMatched
          ? `Unrecognized club '${row.clubNameOrCode}'`
          : !sportMatched
          ? `Unrecognized sport '${row.sportNameOrCode}'`
          : `Category '${row.eventCategory}' does not match any of the official categories for ${row.sportNameOrCode}`;

        result.validationErrors.push({
          row: index + 1,
          reason,
          raw: row,
        });
        return;
      }

      result.successfulRecords.push(validated);
    });

    return result;
  }
}
