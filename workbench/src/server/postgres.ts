import { randomBytes } from 'node:crypto';
import { workbenchClientIdCandidates } from '../../../lib/brands/workbench-link.ts';
import type { Request, Response } from 'express';
import pg from 'pg';
import { createPmcasApp } from './app.ts';
import type { DraftSummary } from './geminiService.ts';
import { createSeedData, type PmcasStoreData } from './seedData.ts';
import { HttpError, PmcasStore } from './store.ts';
import type { ClientReportDocument, ClientReportPayload } from '../../../branding/client-report.ts';

type PersistedState = { data: PmcasStoreData; signingKey: string };

/** Channel names used for consulting brands (same wording as scripts/sync-clients-to-brands.ts). */
const CHANNEL_NAMES: Partial<Record<string, string>> = {
  google_ads: 'Google Ads', meta_ads: 'Meta', tiktok_ads: 'TikTok', snapchat_ads: 'Snapchat',
};
const DRAFT_SUMMARY_PATH = /^\/api\/clients\/[^/]+\/reports\/[^/]+\/draft-summary$/;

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
  // demo-v3: Saudi synthetic clients (SAR, Asia/Riyadh). Older demo rows are left untouched.
  const id = namespace ?? (demoMode ? 'demo-v3' : 'local-v1');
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

  async function readState() {
    const result = await pool.query<{ state: PersistedState }>('SELECT state FROM "WorkbenchState" WHERE id = $1', [id]);
    if (!result.rows[0]) throw new Error('Workbench workspace is unavailable.');
    return result.rows[0].state;
  }

  /**
   * Run the draft-summary route once against a read-only snapshot, without the row lock,
   * so the slow external call cannot block every other write. The route authorizes the
   * request, makes the call and hands the draft back instead of responding. If it responds
   * instead (403, 404, provider failure), that response is final and nothing is written.
   */
  async function prepareDraftSummary(req: Request, res: Response) {
    const state = await readState();
    const originalEnd = res.end;
    const originalJson = res.json;
    try {
      return await new Promise<{ draft: DraftSummary } | { args: Parameters<Response['end']> }>((resolve, reject) => {
        const disconnected = () => reject(new Error('The client disconnected before the operation completed.'));
        res.once('close', disconnected);
        res.locals.prepareDraftSummary = (draft: DraftSummary) => {
          res.off('close', disconnected);
          resolve({ draft });
        };
        res.end = ((...values: Parameters<Response['end']>) => {
          res.off('close', disconnected);
          resolve({ args: values });
          return res;
        }) as Response['end'];
        createPmcasApp(makeStore(state)).app(req, res);
      });
    } finally {
      res.end = originalEnd;
      res.json = originalJson;
      delete res.locals.prepareDraftSummary;
      // Keep one correlation ID across both passes.
      if (req.correlationId) req.headers['x-correlation-id'] = req.correlationId;
    }
  }

  async function handleApi(req: Request, res: Response) {
    const end = res.end.bind(res);
    try {
      // Routing is exact, but count case and trailing-slash variants in the same bucket anyway,
      // so a path spelling can never earn extra credential attempts.
      const authPath = /^\/api\/auth\/(login|claim-admin|register-client)\/?$/i.exec(req.path);
      if (req.method === 'POST' && authPath) {
        const key = '/api/auth/' + authPath[1].toLowerCase();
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
      // Downloads record an export activity entry, so they must take the write path.
      const isRead = (req.method === 'GET' || req.method === 'HEAD') && !/\/download\/?$/i.test(req.path);
      if (isRead) {
        createPmcasApp(makeStore(await readState())).app(req, res);
        return;
      }
      if (req.method === 'POST' && DRAFT_SUMMARY_PATH.test(req.path)) {
        const prepared = await prepareDraftSummary(req, res);
        if ('args' in prepared) {
          end(...prepared.args);
          return;
        }
        res.locals.preparedDraftSummary = prepared.draft;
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
  const sessionCookieName = demoMode ? 'pmcas_demo_session' : 'pmcas_local_session';

  /**
   * Resolves the signed-in internal user from the session cookie, for pages served outside /api
   * (the consulting track). Client-portal accounts are not allowed there.
   */
  async function sessionContext(cookieHeader: string | undefined, authorization?: string) {
    const bearer = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : '';
    const token = bearer || cookieHeader?.split(';').map((part) => part.trim())
      .filter((part) => part.startsWith(sessionCookieName + '='))
      .map((part) => part.slice(sessionCookieName.length + 1))
      .find(Boolean);
    if (!token) return null;
    const store = makeStore(await readState());
    const claims = store.verifySessionToken(token);
    if (!claims) return null;
    const user = store.getUserById(claims.userId);
    if (!user || user.accountType === 'client') return null;
    return { store, user };
  }

  async function resolveSessionUser(cookieHeader: string | undefined) {
    const context = await sessionContext(cookieHeader);
    return context ? { id: context.user.id, name: context.user.name, email: context.user.email } : null;
  }

  /**
   * A client this internal user may see, with what a new consulting brand for it can start from.
   * Used when the consultant opens the consulting audit of a client that has no linked brand yet.
   */
  async function resolveClientForUser(cookieHeader: string | undefined, clientId: string) {
    const context = await sessionContext(cookieHeader);
    if (!context) return null;
    const client = context.store.listAuthorizedWorkspacesAndClients(context.user.id)
      .flatMap((entry) => entry.clients).find((entry) => entry.id === clientId);
    if (!client) return null;
    const channels = [...new Set(context.store.data.sourceAccounts
      .filter((account) => account.clientId === client.id && account.mode === 'campaign_media')
      .map((account) => CHANNEL_NAMES[account.provider])
      .filter((channel): channel is string => Boolean(channel)))];
    return { id: client.id, name: client.name, currency: client.reportingCurrency, channels };
  }

  /**
   * Read-only consulting status for the clients this user may see: the linked brand and its latest audit.
   * Returns null when there is no valid internal session.
   */
  async function consultingSummary(cookieHeader: string | undefined, authorization?: string) {
    const context = await sessionContext(cookieHeader, authorization);
    if (!context) return null;
    const clients = context.store.listAuthorizedWorkspacesAndClients(context.user.id).flatMap((entry) => entry.clients);
    const candidates = clients.flatMap((client) => workbenchClientIdCandidates(client.id).map((key) => ({ key, clientId: client.id })));
    if (candidates.length === 0) return [];
    const rows = await pool.query<{
      workbenchClientId: string; brandId: string; brandName: string;
      auditId: string | null; auditTitle: string | null; overallScore: number | null;
      overallRisk: string | null; overallConfidence: string | null; auditDate: Date | null;
    }>(
      `SELECT b."workbenchClientId", b.id AS "brandId", b.name AS "brandName",
              a.id AS "auditId", a.title AS "auditTitle", a."overallScore", a."overallRisk"::text AS "overallRisk",
              a."overallConfidence"::text AS "overallConfidence", a."auditDate"
       FROM "Brand" b
       LEFT JOIN LATERAL (
         SELECT id, title, "overallScore", "overallRisk", "overallConfidence", "auditDate"
         FROM "Audit" WHERE "brandId" = b.id
         ORDER BY "auditDate" DESC NULLS LAST, "createdAt" DESC LIMIT 1
       ) a ON true
       WHERE b."workbenchClientId" = ANY($1::text[])`,
      [candidates.map((candidate) => candidate.key)],
    );
    const byKey = new Map(rows.rows.map((row) => [row.workbenchClientId, row]));
    const openFindings = context.store.data.findings.filter((finding) => finding.status === 'open' || finding.status === 'in_progress');
    return clients.map((client) => {
      const row = workbenchClientIdCandidates(client.id).map((key) => byKey.get(key)).find(Boolean);
      const clientFindings = openFindings.filter((finding) => finding.clientId === client.id);
      const data = context.store.data;
      return {
        clientId: client.id,
        portalStatus: (data.portalProfiles ?? []).find((profile) => profile.clientId === client.id)?.status ?? null,
        dataChecks: {
          hasData: data.revisions.some((revision) => revision.clientId === client.id && revision.status === 'active'),
          completedRuns: data.auditRuns.filter((run) => run.clientId === client.id && run.status === 'completed').length,
          openFindings: clientFindings.length,
          highSeverity: clientFindings.filter((finding) => finding.severity === 'high').length,
        },
        brandId: row?.brandId ?? null,
        brandName: row?.brandName ?? null,
        latestAudit: row?.auditId ? {
          id: row.auditId,
          title: row.auditTitle,
          overallScore: row.overallScore === null ? null : Number(row.overallScore),
          overallRisk: row.overallRisk,
          overallConfidence: row.overallConfidence,
          auditDate: row.auditDate ? new Date(row.auditDate).toISOString() : null,
        } : null,
      };
    });
  }

  /** Signed-in client-portal account with an approved profile, or null. */
  async function portalContext(cookieHeader: string | undefined) {
    const token = cookieHeader?.split(';').map((part) => part.trim())
      .filter((part) => part.startsWith(sessionCookieName + '='))
      .map((part) => part.slice(sessionCookieName.length + 1))
      .find(Boolean);
    if (!token) return null;
    const store = makeStore(await readState());
    const claims = store.verifySessionToken(token);
    const user = claims && store.getUserById(claims.userId);
    if (!user || user.accountType !== 'client') return null;
    const profile = store.data.portalProfiles?.find((entry) => entry.userId === user.id);
    const client = store.data.clients.find((entry) => entry.id === profile?.clientId && entry.active);
    if (!profile || !client || profile.status !== 'approved' || !store.getEffectiveClientAccess(user.id, client.id).allowed) return null;
    return { store, user, client };
  }

  type ClientReportRow = {
    id: string; reference: string; version: number; status: 'APPROVED' | 'PUBLISHED' | 'WITHDRAWN';
    document: ClientReportDocument; publishedAt: Date | null; auditId: string; workbenchClientId: string | null;
  };

  async function readClientReport(id: string) {
    const result = await pool.query<ClientReportRow>(
      `SELECT r.id, r.reference, r.version, r.status::text AS status, r.document, r."publishedAt", r."auditId",
              b."workbenchClientId"
       FROM "ClientReport" r JOIN "Brand" b ON b.id = r."brandId" WHERE r.id = $1`, [id]);
    return result.rows[0] ?? null;
  }

  /** The Workbench client a consulting brand is linked to, if this store has it. */
  function linkedClient(store: PmcasStore, workbenchClientId: string | null) {
    if (!workbenchClientId) return null;
    return store.data.clients.find((client) => workbenchClientIdCandidates(client.id).includes(workbenchClientId)) ?? null;
  }

  const statusName = (status: ClientReportRow['status']) =>
    status === 'PUBLISHED' ? 'published' as const : status === 'WITHDRAWN' ? 'withdrawn' as const : 'approved' as const;

  /**
   * Internal preview of a consulting client report version, with the branding the client would see.
   * A linked report needs access to that client; an unlinked one is visible to any internal user,
   * like the rest of the consulting track.
   */
  async function consultingReportForUser(cookieHeader: string | undefined, id: string): Promise<ClientReportPayload | 'unauthenticated' | null> {
    const context = await sessionContext(cookieHeader);
    if (!context) return 'unauthenticated';
    const row = await readClientReport(id);
    if (!row) return null;
    const client = linkedClient(context.store, row.workbenchClientId);
    if (row.workbenchClientId) {
      if (!client || !context.store.getEffectiveClientAccess(context.user.id, client.id).allowed) return null;
    }
    return { document: row.document, branding: client ? context.store.reportBrandingForClient(client.id) : null, status: statusName(row.status) };
  }

  /**
   * Publishes (or withdraws) a consulting report version in the linked client's portal. Workspace administrators
   * of that client only. Publishing a version withdraws the audit's other published versions, so the client sees one.
   */
  async function setConsultingReportPublication(cookieHeader: string | undefined, id: string, published: boolean, correlationId: string) {
    const context = await sessionContext(cookieHeader);
    if (!context) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    const row = await readClientReport(id);
    if (!row) throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    const client = linkedClient(context.store, row.workbenchClientId);
    if (!client) throw new HttpError(409, 'BRAND_NOT_LINKED', 'Link this brand to a client before publishing its report.');
    context.store.requireWorkspaceAdmin(context.user.id, client.workspaceId);

    const connection = await pool.connect();
    try {
      await connection.query('BEGIN');
      if (published) {
        await connection.query(
          `UPDATE "ClientReport" SET status = 'WITHDRAWN', "updatedAt" = now()
           WHERE "auditId" = $1 AND status = 'PUBLISHED' AND id <> $2`, [row.auditId, id]);
        await connection.query(
          `UPDATE "ClientReport" SET status = 'PUBLISHED', "publishedAt" = now(), "updatedAt" = now() WHERE id = $1`, [id]);
      } else {
        await connection.query(`UPDATE "ClientReport" SET status = 'WITHDRAWN', "updatedAt" = now() WHERE id = $1`, [id]);
      }
      await connection.query('COMMIT');
    } catch (error) {
      await connection.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
    await update((store) => {
      store.logActivity({
        workspaceId: client.workspaceId, clientId: client.id, actorId: context.user.id, actorEmail: context.user.email,
        event: published ? 'report_published' : 'report_unpublished', scope: 'client:' + client.id, correlationId,
        details: 'Consulting report ' + row.reference + (published ? ' published to client portal.' : ' withdrawn from client portal.'),
      });
    });
    return { id, status: published ? 'published' as const : 'withdrawn' as const };
  }

  /** Published consulting reports of the signed-in portal client, newest first. */
  async function portalConsultingReports(cookieHeader: string | undefined) {
    const context = await portalContext(cookieHeader);
    if (!context) return null;
    const result = await pool.query<{ id: string; reference: string; version: number; document: ClientReportDocument; publishedAt: Date }>(
      `SELECT r.id, r.reference, r.version, r.document, r."publishedAt"
       FROM "ClientReport" r JOIN "Brand" b ON b.id = r."brandId"
       WHERE r.status = 'PUBLISHED' AND b."workbenchClientId" = ANY($1::text[])
       ORDER BY r."publishedAt" DESC`, [workbenchClientIdCandidates(context.client.id)]);
    return result.rows.map((row) => ({
      id: row.id, reference: row.reference, version: row.version, publishedAt: new Date(row.publishedAt).toISOString(),
      title: row.document.title, subtitle: row.document.subtitle, tiles: row.document.tiles.slice(0, 3),
    }));
  }

  /** One published consulting report of the signed-in portal client, with the workspace branding. */
  async function portalConsultingReport(cookieHeader: string | undefined, id: string): Promise<ClientReportPayload | 'unauthenticated' | null> {
    const context = await portalContext(cookieHeader);
    if (!context) return 'unauthenticated';
    const row = await readClientReport(id);
    if (!row || row.status !== 'PUBLISHED' || !row.workbenchClientId ||
      !workbenchClientIdCandidates(context.client.id).includes(row.workbenchClientId)) return null;
    return { document: row.document, branding: context.store.reportBrandingForClient(context.client.id) };
  }

  return {
    pool, handleApi, processNextAudit, resolveSessionUser, resolveClientForUser, consultingSummary,
    consultingReportForUser, setConsultingReportPublication, portalConsultingReports, portalConsultingReport,
  };
}
