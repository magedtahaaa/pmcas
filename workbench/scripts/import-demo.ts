import pg from 'pg';
import { createSeedData } from '../src/server/seedData.ts';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query('BEGIN');
  const { rows } = await db.query('SELECT state FROM "WorkbenchState" WHERE id = $1 FOR UPDATE', ['local-v1']);
  if (!rows[0]) throw new Error('Owner workspace must exist first.');
  const state = rows[0].state;
  const data = state.data;
  const workspace = data.workspaces[0];
  const seed = createSeedData();
  // --replace removes the previously imported synthetic samples (ids starting with "sample-", and
  // anything recorded against a sample client) before adding the current ones. Owner data stays.
  if (process.argv.includes('--replace')) {
    let removed = 0;
    for (const [key, values] of Object.entries(data)) {
      if (!Array.isArray(values) || key === 'workspaces') continue;
      const kept = values.filter((row: { id?: string; clientId?: string | null; userId?: string }) =>
        !(row.id?.startsWith('sample-') || row.clientId?.startsWith('sample-client-') || row.userId?.startsWith('sample-user-')));
      removed += values.length - kept.length;
      data[key] = kept;
    }
    console.log('Previous synthetic sample rows removed:', removed);
  }
  const ids = new Map<string, string>([[seed.workspaces[0].id, workspace.id], ['user-nadia', 'user-nadia']]);
  for (const values of Object.values(seed)) {
    if (Array.isArray(values)) for (const row of values) {
      if (row.id && !ids.has(row.id)) ids.set(row.id, 'sample-' + row.id);
    }
  }
  function remap(value: unknown): any {
    if (typeof value === 'string') {
      if (ids.has(value)) return ids.get(value);
      return value.replace(/(?:client|act|def|rev|run|rep|fnd|user)-[a-zA-Z0-9-]+/g, (id) => ids.get(id) ?? id);
    }
    if (Array.isArray(value)) return value.map(remap);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, remap(entry)]));
    return value;
  }
  let added = 0;
  for (const [key, values] of Object.entries(seed)) {
    if (!Array.isArray(values) || key === 'workspaces') continue;
    const target = data[key];
    for (const source of values) {
      if (key === 'users' && source.id === 'user-nadia') continue;
      if (key === 'memberships' && source.userId === 'user-nadia' && source.clientId === null &&
          target.some((row: { userId: string; workspaceId: string; clientId: string | null }) =>
            row.userId === 'user-nadia' && row.workspaceId === workspace.id && row.clientId === null)) continue;
      const row = remap(source);
      if (target.some((existing: { id: string }) => existing.id === row.id)) continue;
      if (key === 'clients') { row.name += ' · تجريبي'; added++; }
      target.push(row);
    }
  }
  await db.query('UPDATE "WorkbenchState" SET state = $2, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $1', ['local-v1', state]);
  await db.query('COMMIT');
  console.log('Synthetic demo clients added:', added);
  console.log('Owner credentials preserved. Re-running this import skips existing samples.');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  await db.end();
}
