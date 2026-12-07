import type { PmcasStoreData } from './seedData.ts';

const prefixes: Record<string, string> = {
  workspaces: 'WS', clients: 'CL', users: 'US', memberships: 'MB',
  sourceAccounts: 'SA', campaigns: 'CM', conversionDefinitions: 'CD',
  revisions: 'DS', ruleConfigs: 'RC', auditRuns: 'AU', findings: 'FN',
  reports: 'RP', jobs: 'JB', activityLog: 'EV', portalProfiles: 'AC',
};

export function ensureReferences(data: PmcasStoreData) {
  const book = data.publicReferences ??= {};
  const used = new Set(Object.values(book));
  const counters = new Map<string, number>();
  for (const code of used) {
    const match = code.match(/^([A-Z]+-\d{4})-(\d+)$/);
    if (match) counters.set(match[1], Math.max(counters.get(match[1]) ?? 0, Number(match[2])));
  }
  for (const [collection, prefix] of Object.entries(prefixes)) {
    const rows = data[collection as keyof PmcasStoreData];
    if (!Array.isArray(rows)) continue;
    for (const raw of rows) {
      const row = raw as { id?: string; createdAt?: string };
      if (!row.id || Object.hasOwn(book, row.id)) continue;
      const year = /^\d{4}/.exec(row.createdAt ?? '')?.[0] ?? '2026';
      const group = prefix + '-' + year;
      const number = (counters.get(group) ?? 0) + 1;
      counters.set(group, number);
      book[row.id] = group + '-' + String(number).padStart(4, '0');
    }
  }
  return book;
}

export function decorateReferences(value: unknown, book: Record<string, string>) {
  const references: Record<string, string> = {};
  function visit(entry: unknown, key = ''): unknown {
    if (Array.isArray(entry)) return entry.map((item) => visit(item, key));
    if (entry && typeof entry === 'object') {
      const source = entry as Record<string, unknown>;
      const output = Object.fromEntries(Object.entries(source).map(([name, item]) => [name, visit(item, name)]));
      if (typeof source.id === 'string' && Object.hasOwn(book, source.id)) {
        output.reference = book[source.id];
        references[source.id] = book[source.id];
      }
      return output;
    }
    if (typeof entry === 'string') {
      for (const identifier of entry.match(/[A-Za-z0-9_-]+/g) ?? []) {
        if (Object.hasOwn(book, identifier)) references[identifier] = book[identifier];
      }
    }
    return entry;
  }
  const output = visit(value);
  return output && typeof output === 'object' && !Array.isArray(output)
    ? { ...output, _references: references } : output;
}
