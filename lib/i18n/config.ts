export type Locale = "ar" | "en";

export const LOCALE_COOKIE = "pmcas-locale";
export const DEFAULT_LOCALE: Locale = "ar";

export function normalizeLocale(value: string | null | undefined): Locale {
  return value === "en" ? "en" : value === "ar" ? "ar" : DEFAULT_LOCALE;
}

export function localeDirection(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Intl locale: Arabic labels with Gregorian dates and Latin digits, as used in Saudi business reporting. */
export function intlLocale(locale: Locale) {
  return locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-US";
}
