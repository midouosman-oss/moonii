// ─── Count-aware day labels (RU/UK/EN pluralisation) ─────────────────────────
//
// Russian and Ukrainian have three plural forms for "day" (1 день, 2–4 дня,
// 5+ дней; 1 день, 2–4 дні, 5+ днів), so a single dictionary string always
// reads wrong for some counts ("1 записанных дней"). These helpers pick the
// right form for ru/uk/en and fall back to the existing dictionary string
// for the other 14 languages, whose day unit does not inflect by count in
// the same way (or is already correct as-is).
//
// Pure functions, unit-tested in tests/plural.test.mjs.

export type PluralForm = "one" | "few" | "many";

/** Slavic (ru/uk) plural category for a count: 1, 21, 31… → one;
 *  2–4, 22–24… → few; everything else (incl. 0, 11–14) → many. */
export function slavicPluralForm(count: number): PluralForm {
  const n = Math.abs(Math.trunc(count));
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "one";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
  return "many";
}

const DAYS_UNIT: Record<string, Record<PluralForm, string>> = {
  ru: { one: "день", few: "дня", many: "дней" },
  uk: { one: "день", few: "дні", many: "днів" },
};

const LOGGED_DAYS: Record<string, Record<PluralForm, string>> = {
  ru: { one: "записанный день", few: "записанных дня", many: "записанных дней" },
  uk: { one: "записаний день", few: "записані дні", many: "записаних днів" },
};

/**
 * The "days" unit after a count, e.g. `28 дней`, `21 день`, `1 day`.
 * `fallback` is the existing dictionary value (days_unit / period_unit)
 * used for languages without special handling here.
 */
export function daysUnit(
  language: string | undefined,
  count: number,
  fallback: string,
): string {
  if (language === "ru" || language === "uk") {
    return DAYS_UNIT[language][slavicPluralForm(count)];
  }
  if (language === "en") return count === 1 ? "day" : "days";
  return fallback;
}

/**
 * The "logged days" label after a count, e.g. `1 записанный день`,
 * `3 записанных дня`, `0 записанных дней`, `1 logged day`.
 * `fallback` is the existing dictionary value (logged_days).
 */
export function loggedDaysLabel(
  language: string | undefined,
  count: number,
  fallback: string,
): string {
  if (language === "ru" || language === "uk") {
    return LOGGED_DAYS[language][slavicPluralForm(count)];
  }
  if (language === "en") return count === 1 ? "logged day" : "logged days";
  return fallback;
}
