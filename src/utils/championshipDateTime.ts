// ============================================================================
// SPORTXTREME EVENTS — Championship Timezone (Asia/Kolkata) & Date/Time Utils
// Ensures consistent DD/MM/YYYY dates and 12-hour AM/PM IST display across
// every device regardless of local browser/OS timezone settings.
// ============================================================================

export const CHAMPIONSHIP_TIMEZONE = 'Asia/Kolkata';

interface IstDateParts {
  year: number;
  month: number;
  day: number;
  hour24: number;
  minute: number;
  second: number;
}

const istPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: CHAMPIONSHIP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const istLongDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: CHAMPIONSHIP_TIMEZONE,
  weekday: 'long',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const istShortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: CHAMPIONSHIP_TIMEZONE,
  weekday: 'short',
  day: '2-digit',
  month: 'short',
});

const pad2 = (n: number): string => String(n).padStart(2, '0');

function getIstParts(dateInput?: string | Date | null): IstDateParts | null {
  if (!dateInput) return null;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;

  const parts = istPartsFormatter.formatToParts(d);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }

  return {
    year: Number(lookup.year),
    month: Number(lookup.month),
    day: Number(lookup.day),
    hour24: Number(lookup.hour) % 24,
    minute: Number(lookup.minute),
    second: Number(lookup.second),
  };
}

/** Formats an ISO timestamp or Date as DD/MM/YYYY in Asia/Kolkata. */
export function formatChampionshipDate(dateInput?: string | Date | null): string {
  const p = getIstParts(dateInput);
  if (!p) return 'Date TBA';
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
}

/** Formats a 24h HH:MM string (e.g. "14:30") into 12-hour AM/PM ("02:30 PM"). */
export function formatTime24To12h(time24h: string): string {
  const m = time24h.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!m) return '';
  const hour24 = Number(m[1]);
  const minute = Number(m[2]);
  if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) return '';
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${pad2(hour12)}:${pad2(minute)} ${period}`;
}

/** Formats an ISO timestamp or Date as 12-hour AM/PM time in Asia/Kolkata. */
export function formatChampionshipTime(
  dateInput?: string | Date | null,
  includeZone = true
): string {
  const p = getIstParts(dateInput);
  if (!p) return 'Time TBA';
  const period = p.hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = p.hour24 % 12 || 12;
  const base = `${pad2(hour12)}:${pad2(p.minute)} ${period}`;
  return includeZone ? `${base} IST` : base;
}

/** Formats an ISO timestamp or Date with seconds in Asia/Kolkata for event timelines. */
export function formatChampionshipTimelineTime(dateInput?: string | Date | null): string {
  const p = getIstParts(dateInput);
  if (!p) return '';
  const period = p.hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = p.hour24 % 12 || 12;
  return `${pad2(hour12)}:${pad2(p.minute)}:${pad2(p.second)} ${period}`;
}

/** Formats an ISO timestamp or Date as "DD/MM/YYYY • hh:mm AM/PM IST". */
export function formatChampionshipDateTime(dateInput?: string | Date | null): string {
  const p = getIstParts(dateInput);
  if (!p) return 'Schedule TBA';
  return `${formatChampionshipDate(dateInput)} • ${formatChampionshipTime(dateInput, true)}`;
}

/** Returns YYYY-MM-DD key in Asia/Kolkata for grouping and filtering fixtures by championship day. */
export function getChampionshipDateKey(dateInput?: string | Date | null): string {
  const p = getIstParts(dateInput);
  if (!p) return '';
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

/** Formats a championship date header (e.g. "Tuesday, 08 Dec 2026") in Asia/Kolkata. */
export function formatChampionshipDateLong(dateInput?: string | Date | null): string {
  if (!dateInput) return 'Date TBA';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'Date TBA';
  return istLongDateFormatter.format(d);
}

/** Formats a short pill date (e.g. "Tue, 08 Dec") in Asia/Kolkata. */
export function formatChampionshipDateShort(dateInput?: string | Date | null): string {
  if (!dateInput) return 'TBA';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return istShortDateFormatter.format(d);
}

/** Returns current YYYY-MM-DD in Asia/Kolkata (for HTML <input type="date">). */
export function getCurrentIstDateInput(): string {
  return getChampionshipDateKey(new Date());
}

/** Returns current DD/MM/YYYY in Asia/Kolkata. */
export function getCurrentIstDisplayDate(): string {
  return formatChampionshipDate(new Date());
}

/** Returns current HH:MM in Asia/Kolkata (for HTML <input type="time">). */
export function getCurrentIstTimeInput(): string {
  const p = getIstParts(new Date());
  if (!p) return '09:00';
  return `${pad2(p.hour24)}:${pad2(p.minute)}`;
}

/** Converts an ISO timestamp to YYYY-MM-DD in Asia/Kolkata. */
export function isoToIstDateInput(iso?: string | null): string {
  return getChampionshipDateKey(iso);
}

/** Converts an ISO timestamp to HH:MM (24h) in Asia/Kolkata. */
export function isoToIstTimeInput(iso?: string | null): string {
  const p = getIstParts(iso);
  if (!p) return '';
  return `${pad2(p.hour24)}:${pad2(p.minute)}`;
}

/** Converts YYYY-MM-DD to DD/MM/YYYY cleanly. */
export function isoDateToDdMmYyyy(isoDate: string): string {
  const m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Parses and validates DD/MM/YYYY (or YYYY-MM-DD) into canonical YYYY-MM-DD.
 * Rejects impossible calendar dates such as 31/02/2026 or 31/04/2026.
 */
export function parseChampionshipDateToIsoDate(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let day: number;
  let month: number;
  let year: number;

  const dmy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else if (ymd) {
    year = Number(ymd[1]);
    month = Number(ymd[2]);
    day = Number(ymd[3]);
  } else {
    return null;
  }

  if (year < 2020 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Combines separate Match Date (DD/MM/YYYY or YYYY-MM-DD) and Match Time (HH:MM)
 * anchored strictly to Asia/Kolkata (+05:30) and returns the UTC ISO TIMESTAMPTZ string.
 */
export function combineIstDateAndTimeToUtcIso(
  dateInput: string,
  time24hInput: string
):
  | { ok: true; utcIso: string; istDateDisplay: string; istTimeDisplay: string; isoDate: string }
  | { ok: false; error: string } {
  const isoDate = parseChampionshipDateToIsoDate(dateInput);
  if (!isoDate) {
    return {
      ok: false,
      error: 'Please enter or select a valid Match Date in DD/MM/YYYY format.',
    };
  }

  const timeMatch = time24hInput.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!timeMatch) {
    return {
      ok: false,
      error: 'Please select a valid Match Time.',
    };
  }

  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return {
      ok: false,
      error: 'Match Time must be a valid time between 12:00 AM and 11:59 PM.',
    };
  }

  const istString = `${isoDate}T${pad2(hour)}:${pad2(minute)}:00+05:30`;
  const parsed = new Date(istString);
  if (Number.isNaN(parsed.getTime())) {
    return {
      ok: false,
      error: 'Unable to parse Match Date and Match Time in Asia/Kolkata timezone.',
    };
  }

  return {
    ok: true,
    utcIso: parsed.toISOString(),
    istDateDisplay: isoDateToDdMmYyyy(isoDate),
    istTimeDisplay: formatChampionshipTime(parsed, true),
    isoDate,
  };
}
