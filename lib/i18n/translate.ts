import { arDictionary } from "@/lib/i18n/ar";
import type { Locale } from "@/lib/i18n/config";

export type TranslationVars = Record<string, string | number | null | undefined>;
export type Translate = (text: string, vars?: TranslationVars) => string;

function interpolate(text: string, vars?: TranslationVars) {
  if (!vars) {
    return text;
  }

  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === null || value === undefined ? match : String(value);
  });
}

/**
 * English source strings are the keys. Arabic falls back to English when a string has
 * no entry yet, so consultant-entered content is always shown as written.
 */
export function translate(locale: Locale, text: string, vars?: TranslationVars) {
  if (locale === "ar") {
    const translated = arDictionary[text];
    return interpolate(translated ?? text, vars);
  }

  return interpolate(text, vars);
}

export function createTranslator(locale: Locale): Translate {
  return (text, vars) => translate(locale, text, vars);
}
