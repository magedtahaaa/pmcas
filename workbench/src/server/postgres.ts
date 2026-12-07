import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import pg from 'pg';
import { createPmcasApp } from './app.ts';
import { createSeedData, type PmcasStoreData } from './seedData.ts';
import { PmcasStore } from './store.ts';

type PersistedState = { data: PmcasStoreData; signingKey: string };

function blankWorkspace(): PmcasStoreData {
  const seed = createSeedData();
  const workspace = { ...seed.workspaces[0], name: 'PMCAS', defaultTimezone: 'Asia/Riyadh' };
  const owner = { ...seed.users[0], name: 'Workspace owner', email: 'owner@pmcas.local', passwordHash: null };
  return {
    workspaces: [workspace],
    clients: [],
    users: [owner],
    memberships: seed.memberships.filter((row) => row.userId === owner.id && row.clientId === null),
    sourceAccounts: [], campaigns: [], conversionDefinitions: [], revisions: [],
    campaignFacts: [], conversionFacts: [], ruleConfigs: [], auditRuns: [],
    findings: [], reports: [], jobs: [], activityLog: [], adminClaimed: false,
  };
}

export async function openWorkbenchDatabase(connectionString: string, demoMode: boolean, namespace?: string) {
  const pool = new pg.Pool({ connectionString, max: 6, connectionTimeoutMillis: 4000 });
  pool.on('error', () => console.error('An idle PMCAS database connection was interrupted.'));
  const id = namespace ?? (demoMode ? 'demo-v1' : 'local-v1');
  // Apply the project migration explicitly before opening the Workbench.
  const existing = await pool.query('SELECT 1 FROM "WorkbenchState" WHERE id = $1', [id]);
  if (existing.rowCount === 0) {
    const initial: PersistedState = {
      data: demoMode ? createSeedData() : blankWorkspace(),
      signingKey: randomBytes(32).toString('base64url'),
    };
    await pool.query('INSERT INTO "WorkbenchState" (id, state) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, initial]);
  }

  function makeStore(state: PersistedState) {
    return new PmcasStore(state.data, {
      durable: true, demoMode, secret: Buffer.from(state.signingKey, 'base64url'),
    });
  }

  async function update<T>(operation: (store: PmcasStore) => T | Promise<T>, shouldCommit = () => true) {
    const connection = await pool.connect();
    try {
      await connection.query('BEGIN');
      const result = await connection.query<{ state: PersistedState }>(
        'SELECT state FROM "WorkbenchState" WHERE id = $1 FOR UPDATE', [id],
      );
      const state = result.rows[0]?.state;
      if (!state) throw new Error('Workbench workspace is unavailable.');
      const before = JSON.stringify(state.data);
      const output = await operation(makeStore(state));
      if (!shouldCommit()) {
        await connection.query('ROLLBACK');
        return output;
      }
      if (before !== JSON.stringify(state.data)) {
        await connection.query('UPDATE "WorkbenchState" SET state = $2, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $1', [id, state]);
      }
      await connection.query('COMMIT');
      return output;
    } catch (error) {
      await connection.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  }

  const attemptWindow = new Map<string, { count: number; until: number }>();

  async function handleApi(req: Request, res: Response) {
    const end = res.end.bind(res);
    try {
      if (req.method === 'POST' && /^\/api\/auth\/(?:login|claim-admin|register-client)$/.test(req.path)) {
        const key = req.path;
        const time = Date.now();
        const prior = attemptWindow.get(key);
        const limit = prior && prior.until > time ? prior : { count: 0, until: time + 60000 };
        if (++limit.count > 12) {
          res.setHeader('Retry-After', Math.ceil((limit.until - time) / 1000));
          res.status(429).json({ error: { code: 'TRY_LATER', message: 'Try again in one minute.' } });
          return;
        }
        attemptWindow.set(key, limit);
      }
      if (req.path === '/api/auth/status') {
        res.setHeader('Cache-Control', 'no-store');
      }
      const isRead = (req.method === 'GET' || req.method === 'HEAD') && !req.path.endsWith('/download');
      if (isRead) {
        const result = await pool.query<{ state: PersistedState }>('SELECT state FROM "WorkbenchState" WHERE id = $1', [id]);
        if (!result.rows[0]) throw new Error('Workbench workspace is unavailable.');
        createPmcasApp(makeStore(result.rows[0].state)).app(req, res);
        return;
      }
      // Buffer the response body until commit so success never precedes durable storage.
      const args = await update((store) => new Promise<Parameters<Response['end']>>((resolve, reject) => {
        const disconnected = () => reject(new Error('The client disconnected before the operation completed.'));
        res.once('close', disconnected);
        res.end = ((...values: Parameters<Response['end']>) => {
          res.off('close', disconnected);
          resolve(values);
          return res;
        }) as Response['end'];
        createPmcasApp(store).app(req, res);
      }), () => res.statusCode < 400 || res.locals.commitRejectedImport === true);
      res.end = end;
      end(...args);
    } catch {
      res.end = end;
      if (!res.headersSent && !res.destroyed) {
        for (const key of res.getHeaderNames()) res.removeHeader(key);
        res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Unable to save or read data from PostgreSQL. Check that the database is running.' } });
      }
    }
  }

  async function processNextAudit() {
    const pending = await pool.query(
      `SELECT 1 FROM "WorkbenchState" s,
       LATERAL jsonb_array_elements(s.state->'data'->'jobs') job
       WHERE s.id = $1 AND job->>'type' = 'audit_run'
         AND (job->>'status' = 'queued' OR
           (job->>'status' = 'running' AND COALESCE(job->>'leaseUntil', '') <= $2))
       LIMIT 1`, [id, new Date().toISOString()],
    );
    if (pending.rowCount === 0) return;
    await update((store) => {
      const now = new Date().toISOString();
      const job = store.data.jobs.find((item) => item.type === 'audit_run' &&
        (item.status === 'queued' || (item.status === 'running' && (item.leaseUntil ?? '') <= now)));
      if (!job) return;
      const run = store.data.auditRuns.find((item) => item.id === job.resultRefId);
      const owner = run && store.getUserById(run.createdBy);
      if (!owner || !run || job.attempts >= job.maxAttempts) {
        job.status = 'failed';
        job.errorCategory = 'AUDIT_NOT_RUN';
        job.errorMessage = 'The audit owner is unavailable or retry attempts were exhausted.';
        job.leaseUntil = null;
        job.updatedAt = now;
        if (run) run.status = 'failed';
        return;
      }
      store.executeAuditJob(job.id, owner.id, owner.name, randomBytes(12).toString('hex'));
    });
  }

  await update((store) => { store.ensureReferences(); });
  return { pool, handleApi, processNextAudit };
}
