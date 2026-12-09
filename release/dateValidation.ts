// Pure DD/MM/YYYY date helpers for onboarding.
//
// These functions are intentionally free of React Native / component state so
// they can be unit-tested in plain Node (see tests/date-validation.test.mjs).
// Behaviour is identical to the inline helpers previously in
// components/Onboarding.tsx: digits are auto-formatted with slashes, only
// real calendar dates are accepted, and dates in the future are rejected.

export type DateValidationReason = "required" | "invalid" | "future";

export interface DateValidationResult {
  ok: boolean;
  /** YYYY-MM-DD when ok is true, otherwise null. */
  iso: string | null;
  /** Why validation failed when ok is false, otherwise null. */
  reason: DateValidationReason | null;
}

// Format entered digits as DD/MM/YYYY, inserting slashes automatically.
// Non-digits are dropped and input is capped at 8 digits (DDMMYYYY).
export function formatDateInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function formatISODateInput(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

// Convert DD/MM/YYYY to YYYY-MM-DD after validating the real calendar date.
// Returns null for malformed input, impossible dates (e.g. 31/02/2026,
// 29/02/2025), years outside 1900-2100, and dates in the future.
export function parseDateInput(value: string): string | null {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const selectedDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selectedDate > today) return null;

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Validate a DD/MM/YYYY string and say why it failed, so the UI can show the
// right localized error. `today` is injectable for tests; it defaults to the
// current day (time stripped, local time).
export function validateDateInput(
  value: string,
  today: Date = new Date()
): DateValidationResult {
  if (value.length === 0) {
    return { ok: false, iso: null, reason: "required" };
  }

  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return { ok: false, iso: null, reason: "invalid" };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) {
    return { ok: false, iso: null, reason: "invalid" };
  }

  // Round-trip through UTC: impossible dates (31 Feb, 29 Feb in a
  // non-leap year, 31 Apr, ...) roll over to a different date.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return { ok: false, iso: null, reason: "invalid" };
  }

  const startOfToday = new Date(today);
  startOfToday.setHours(0, 0, 0, 0);
  const selectedDate = new Date(year, month - 1, day);
  if (selectedDate > startOfToday) {
    return { ok: false, iso: null, reason: "future" };
  }

  return {
    ok: true,
    iso: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    reason: null,
  };
}
