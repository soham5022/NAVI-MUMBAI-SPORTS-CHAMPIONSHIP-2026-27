// ============================================================================
// SPORTXTREME EVENTS — External Registration Integration Types
// ============================================================================

export interface RawRegistrationRow {
  registrationRef: string;
  fullName: string;
  displayName?: string;
  clubNameOrCode: string;
  sportNameOrCode: string;
  eventCategory: string;
  gender: string;
  dateOfBirth?: string;
  contactPhone?: string;
  contactEmail?: string;
  paymentStatus?: string;
  timestamp?: string;
  partnerName?: string;
  teamName?: string;
}

export interface ValidatedRegistration {
  registrationRef: string;
  fullName: string;
  displayName: string;
  matchedClubId: string;
  matchedSportId: string;
  matchedEventCategoryId: string;
  matchedCategoryName?: string;
  categoryType?: 'individual' | 'doubles' | 'team' | 'relay' | 'multi_participant';
  gender: 'Male' | 'Female' | 'Other';
  ageCategory: string;
  partnerName?: string;
  teamName?: string;
  isEligible: boolean;
  warnings?: string[];
}

export interface RegistrationImportResult {
  totalRows: number;
  successfulRecords: ValidatedRegistration[];
  duplicates: RawRegistrationRow[];
  validationErrors: Array<{ row: number; reason: string; raw: RawRegistrationRow }>;
}
