import { displayReference } from './references.ts';
import translations from './ar.json' with { type: 'json' };

let activeLocale = 'ar';
const dictionary: Record<string, string> = translations;
const fragments = Object.keys(dictionary).filter((key) => key.length > 1)
  .sort((a, b) => b.length - a.length);
const pattern = new RegExp(fragments.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

export function setTranslationLocale(locale: string) {
  activeLocale = locale;
}

// Translate presentation values while keeping API enums, stored data and CSV fields stable.
export function translateForLocale<T>(value: T, locale: string): T {
  if (locale !== 'ar' || typeof value !== 'string') return value;
  const normalized = value.replace(/\s+/g, ' ').trim();
  const result = dictionary[normalized] ?? value.replace(pattern, (match, offset, text) => {
    const before = text[offset - 1] ?? '';
    const after = text[offset + match.length] ?? '';
    return /[A-Za-z0-9_]/.test(before) || /[A-Za-z0-9_]/.test(after) ? match : dictionary[match];
  });
  return result as T;
}

export function translate<T>(value: T): T {
  const result = translateForLocale(displayReference(value), activeLocale);
  return (typeof result === 'string' ? result.replace(/^AUD-0[1-5]\s*[:·]\s*/, '') : result) as T;
}
