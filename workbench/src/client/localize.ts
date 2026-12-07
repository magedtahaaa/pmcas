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

// User-entered values (client, campaign and account names, people, files, notes) are shown as
// typed. They are protected from fragment translation wherever they appear, including inside
// generated sentences such as rule evidence.
const USER_TEXT_KEYS = new Set([
  'name', 'label', 'campaignName', 'sourceLabel', 'fileName', 'email', 'note', 'resolutionNote',
  'assigneeName', 'actorName', 'companyName',
]);
const protectedTexts = new Set<string>();
let protectedPattern: RegExp | null = null;

/** Collects user-entered values (by field name) from an API payload or stored record. */
export function collectUserText(value: unknown, found: string[] = [], depth = 0): string[] {
  if (depth > 12 || value === null || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    for (const entry of value) collectUserText(entry, found, depth + 1);
    return found;
  }
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === 'string' && USER_TEXT_KEYS.has(key)) {
      const text = entry.replace(/\s+/g, ' ').trim();
      if (text.length > 2) found.push(text);
    } else if (entry && typeof entry === 'object') {
      collectUserText(entry, found, depth + 1);
    }
  }
  return found;
}

export function protectUserText(value: unknown) {
  for (const text of collectUserText(value)) {
    if (!protectedTexts.has(text)) {
      protectedTexts.add(text);
      protectedPattern = null;
    }
  }
}

export function clearProtectedUserText() {
  protectedTexts.clear();
  protectedPattern = null;
}

function buildPattern(values: Iterable<string>) {
  return new RegExp([...values].sort((a, b) => b.length - a.length)
    .map((entry) => entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
}

function maskProtected(text: string, keep?: Set<string>): { masked: string; restore: (value: string) => string } {
  const values = keep ?? protectedTexts;
  if (values.size === 0) return { masked: text, restore: (value) => value };
  const pattern = keep ? buildPattern(keep) : (protectedPattern ??= buildPattern(protectedTexts));
  const kept: string[] = [];
  // Private-use placeholders contain no letters or digits, so no dictionary fragment can match them.
  const masked = text.replace(pattern, (match) => String.fromCharCode(0xe100 + kept.push(match) - 1));
  return { masked, restore: (value) => value.replace(/[\ue100-\uf8ff]/g, (char) => kept[char.charCodeAt(0) - 0xe100] ?? char) };
}

// Translate presentation values while keeping API enums, stored data and CSV fields stable.
/** `keep` lists user-entered values that must stay as typed (server-side exports). */
export function translateForLocale<T>(value: T, locale: string, keep?: string[]): T {
  if (locale !== 'ar' || typeof value !== 'string') return value;
  const normalized = value.replace(/\s+/g, ' ').trim();
  const keepSet = keep ? new Set([...protectedTexts, ...keep.map((entry) => entry.replace(/\s+/g, ' ').trim()).filter((entry) => entry.length > 2)]) : undefined;
  if ((keepSet ?? protectedTexts).has(normalized)) return value;
  if (dictionary[normalized] !== undefined) return dictionary[normalized] as T;
  const { masked, restore } = maskProtected(value, keepSet);
  const result = masked.replace(pattern, (match, offset, text) => {
    const before = text[offset - 1] ?? '';
    const after = text[offset + match.length] ?? '';
    return /[A-Za-z0-9_]/.test(before) || /[A-Za-z0-9_]/.test(after) ? match : dictionary[match];
  });
  return restore(result) as T;
}

export function translate<T>(value: T): T {
  const result = translateForLocale(displayReference(value), activeLocale);
  return (typeof result === 'string' ? result.replace(/^AUD-0[1-5]\s*[:·]\s*/, '') : result) as T;
}
