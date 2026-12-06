// ============================================================================
// SPORTXTREME EVENTS — Registration Mapper (Club, Sport & 113 Category Engine)
// ============================================================================

import { DEMO_EVENT_CATEGORIES } from '../../data/events';
import { EventCategory } from '../../types';
import { RawRegistrationRow, ValidatedRegistration } from './registration.types';

const CLUB_MAPPINGS: Record<string, string> = {
  asa: 'asa',
  airoli: 'asa',
  'airoli sports': 'asa',
  'airoli sports association': 'asa',
  nmsa: 'nmsa',
  'navi mumbai sports': 'nmsa',
  'navi mumbai sports association': 'nmsa',
  vashi: 'nmsa',
  ng: 'nerul-gymkhana',
  'nerul gymkhana': 'nerul-gymkhana',
  nerul: 'nerul-gymkhana',
  nmmg: 'nmmg',
  'merchants gymkhana': 'nmmg',
  'merchant gymkhana': 'nmmg',
  'navi mumbai merchants gymkhana': 'nmmg',
  "navi mumbai merchant's gymkhana": 'nmmg',
  sanpada: 'nmmg',
};

const SPORT_MAPPINGS: Record<string, string> = {
  badminton: 'badminton',
  'table tennis': 'table-tennis',
  tt: 'table-tennis',
  'table-tennis': 'table-tennis',
  'lawn tennis': 'lawn-tennis',
  tennis: 'lawn-tennis',
  'lawn-tennis': 'lawn-tennis',
  squash: 'squash',
  pickleball: 'pickleball',
  crossfit: 'crossfit',
  billiards: 'billiards-snooker',
  snooker: 'billiards-snooker',
  'billiards / snooker': 'billiards-snooker',
  'billiards & snooker': 'billiards-snooker',
  'billiards-snooker': 'billiards-snooker',
  cricket: 'cricket',
  'leather cricket': 'leather-cricket',
  'leather ball cricket': 'leather-cricket',
  'leather-cricket': 'leather-cricket',
  'tennis cricket': 'tennis-cricket',
  'tennis ball cricket': 'tennis-cricket',
  'tennis ball cricket (men)': 'tennis-cricket',
  'tennis-cricket': 'tennis-cricket',
  'ladies turf cricket': 'ladies-turf-cricket',
  'ladies-turf-cricket': 'ladies-turf-cricket',
  football: 'football',
  'football (7-a-side)': 'football',
  soccer: 'football',
  chess: 'chess',
  carrom: 'carrom',
  swimming: 'swimming',
  basketball: 'basketball',
  volleyball: 'volleyball',
  kabaddi: 'kabaddi',
  'kho kho': 'kho-kho',
  'kho-kho': 'kho-kho',
  throwball: 'throwball',
  athletics: 'athletics',
};

function normalizeCategoryText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim();
}

export interface MapRegistrationOptions {
  strictCategoryMatch?: boolean;
}

export class RegistrationMapper {
  public static mapClub(rawInput: string): string | null {
    const key = rawInput.toLowerCase().trim();
    return CLUB_MAPPINGS[key] || null;
  }

  public static mapSport(rawInput: string): string | null {
    const key = rawInput.toLowerCase().trim();
    return SPORT_MAPPINGS[key] || null;
  }

  /**
   * Matches a raw event category string against the 113 official EventCategory entries
   * scoped to the resolved sportId. Supports exact ID match, exact name match, and
   * normalized punctuation-insensitive match (plus open-prefix fallback when not strict).
   */
  public static matchEventCategory(
    sportId: string,
    rawCategory: string,
    strict = true
  ): EventCategory | null {
    const trimmed = rawCategory.trim();
    if (!trimmed) return null;

    const byId = DEMO_EVENT_CATEGORIES.find(
      (cat) => cat.id.toLowerCase() === trimmed.toLowerCase() && cat.sportId === sportId
    );
    if (byId) return byId;

    const normalizedInput = normalizeCategoryText(trimmed);
    const candidates = DEMO_EVENT_CATEGORIES.filter((cat) => cat.sportId === sportId);

    const exactName = candidates.find(
      (cat) => normalizeCategoryText(cat.name) === normalizedInput
    );
    if (exactName) return exactName;

    if (!strict) {
      // Allow shorthand e.g. "Men's Singles" -> "Men's Singles Open" in legacy batch mode
      const openAlias = candidates.find(
        (cat) =>
          normalizeCategoryText(cat.name) === `${normalizedInput} open` ||
          normalizeCategoryText(cat.name).startsWith(normalizedInput)
      );
      if (openAlias) return openAlias;
    }

    return null;
  }

  public static sanitizePublicDisplayName(fullName: string, customDisplay?: string): string {
    if (customDisplay && customDisplay.trim().length > 0) {
      return customDisplay.trim();
    }
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }

  public static mapToValidated(
    raw: RawRegistrationRow,
    options: MapRegistrationOptions = {}
  ): ValidatedRegistration | null {
    const strictCategoryMatch = options.strictCategoryMatch ?? false;
    const clubId = this.mapClub(raw.clubNameOrCode);
    const sportId = this.mapSport(raw.sportNameOrCode);

    if (!clubId || !sportId) return null;

    const matchedCategory = this.matchEventCategory(sportId, raw.eventCategory, strictCategoryMatch);

    if (strictCategoryMatch && !matchedCategory) {
      return null;
    }

    const displayName = this.sanitizePublicDisplayName(raw.fullName, raw.displayName);
    const gender = raw.gender.toLowerCase().startsWith('f')
      ? 'Female'
      : raw.gender.toLowerCase().startsWith('m')
      ? 'Male'
      : 'Other';

    const warnings: string[] = [];
    if (!matchedCategory && !strictCategoryMatch) {
      warnings.push(`Unmatched 113-category label '${raw.eventCategory.trim()}' retained as raw category.`);
    }

    if (matchedCategory?.type === 'doubles' && !raw.partnerName?.trim()) {
      warnings.push(`Doubles event '${matchedCategory.name}' imported without a named partner yet.`);
    }

    return {
      registrationRef: raw.registrationRef.trim(),
      fullName: raw.fullName.trim(),
      displayName,
      matchedClubId: clubId,
      matchedSportId: sportId,
      matchedEventCategoryId: matchedCategory ? matchedCategory.id : raw.eventCategory.trim(),
      matchedCategoryName: matchedCategory?.name,
      categoryType: matchedCategory?.type,
      gender,
      ageCategory: matchedCategory?.ageGroup || 'Open',
      partnerName: raw.partnerName?.trim() || undefined,
      teamName: raw.teamName?.trim() || undefined,
      isEligible: true,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }
}
