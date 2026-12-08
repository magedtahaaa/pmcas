import { portalRouter } from './portal.ts';
import { formatNumber } from '../shared/format.ts';
import { decorateReferences } from './references.ts';
import { collectUserText, translateForLocale } from '../client/localize.ts';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { buildCsvDocument } from '../shared/csv.ts';
import { generateReportDraftSummary, type DraftSummary } from './geminiService.ts';
import { HttpError, PmcasStore } from './store.ts';
import { normalizeLogoDataUrl } from './reportBranding.ts';
import { buildDataCheckDocument } from './reportDocument.ts';

declare global {
  namespace Express {
    interface Request {
      authUserId?: string;
      correlationId?: string;
    }
  }
}

export function createPmcasApp(providedStore?: PmcasStore) {
  const store = providedStore ?? new PmcasStore();
  const app = express();
  app.disable('x-powered-by');
  // Only exact, canonical API paths reach handlers. Express otherwise matches /LOGIN and
  // /login/ to /login, which let requests skip path-based controls (rate limit, export log).
  app.set('case sensitive routing', true);
  app.set('strict routing', true);
  const durable = store.getStorageMode() === 'postgres_durable';
  const cookieName = store.demoMode ? 'pmcas_demo_session' : 'pmcas_local_session';

  function respondWithSession(res: Response, result: { user: unknown; token: string }) {
    if (!durable) return res.json(result);
    // Path '/' so the consulting pages (/consulting) share the same sign-in. Drop any older /api-scoped cookie,
    // which browsers would otherwise send first and shadow the new one.
    res.cookie(cookieName, result.token, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/', maxAge: 43200000 });
    res.clearCookie(cookieName, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/api' });
    return res.json({ user: result.user });
  }

  app.use(express.json({ limit: '6mb' }));
  app.use((_req, res, next) => {
    const json = res.json.bind(res);
    res.json = (value: unknown) => json(decorateReferences(value, store.ensureReferences()));
    next();
  });
  for (const name of ['id', 'reportId', 'findingId', 'jobId', 'revisionId', 'membershipId', 'accountId']) {
    app.param(name, (req, _res, next, value: string) => {
      if (/^[A-Z]{2}-\d{4}-\d+$/.test(value)) {
        const entry = Object.entries(store.ensureReferences()).find(([, reference]) => reference === value);
        if (entry) req.params[name] = entry[0];
      }
      next();
    });
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    const corr = (req.headers['x-correlation-id'] as string) || crypto.randomUUID();
    req.correlationId = /^[A-Za-z0-9._-]{1,100}$/.test(corr) ? corr : crypto.randomUUID();
    res.setHeader('X-Correlation-Id', req.correlationId);
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const cookie = req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(cookieName + '='));
    const token = durable ? cookie?.slice(cookieName.length + 1) : authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    if (!token) {
      return next(new HttpError(401, 'UNAUTHENTICATED', 'Authentication token is required.'));
    }
    const claims = store.verifySessionToken(token);
    if (!claims) {
      return next(new HttpError(401, 'SESSION_EXPIRED', 'Session token is invalid or expired.'));
    }
    const user = store.getUserById(claims.userId);
    if (!user) {
      return next(new HttpError(401, 'USER_INACTIVE', 'User account is inactive.'));
    }
    if (user.accountType === 'client' && !(req.path === '/api/portal' || req.path.startsWith('/api/portal/')) &&
        !['/api/auth/me', '/api/auth/logout'].includes(req.path)) {
      return next(new HttpError(403, 'INTERNAL_ACCESS_DENIED', 'This account uses the client portal.'));
    }
    req.authUserId = user.id;
    next();
  };

  app.use(portalRouter(store, requireAuth, respondWithSession));

  // --- Health & Readiness ---
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'pmcas-server',
      storageMode: store.getStorageMode(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/ready', (_req, res) => {
    res.json({
      ready: true,
      storageMode: store.getStorageMode(),
      workspacesLoaded: store.data.workspaces.length,
    });
  });

  // --- Auth (UI-01) ---
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      ...store.getAuthStatus(),
      demoPersonas:
        !store.demoMode
          ? []
          : store.data.users.filter((user) => user.issuer === 'pmcas-preview' && user.accountType !== 'client').map((u) => {
              const memberships = store.data.memberships.filter((m) => m.userId === u.id);
              const primary = memberships[0];
              const clientName = store.data.clients.find((client) => client.id === primary?.clientId)?.name;
              const role =
                primary?.role === 'workspace_admin'
                  ? 'Workspace admin · all clients'
                  : primary?.role === 'analyst'
                  ? 'Analyst'
                  : primary?.canExport
                  ? 'Viewer · export allowed'
                  : 'Viewer · no export';
              return {
                id: u.id,
                name: u.name,
                email: u.email,
                roleLabel: role,
                clientName: clientName ?? null,
              };
            }),
    });
  });

  app.post('/api/auth/claim-admin', (req, res, next) => {
    try {
      const schema = z.object({
        password: z.string().min(12).max(128), email: z.email().max(254), name: z.string().trim().min(1).max(100),
        setupToken: z.string().max(200).optional(),
      });
      const { password, email, name, setupToken } = schema.parse(req.body);
      const result = store.claimAdminPassword(password, email, name, setupToken);
      respondWithSession(res, result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/login', (req, res, next) => {
    try {
      const schema = z.object({
        email: z.string().trim().email().max(254),
        password: z.string().min(1).max(128),
      });
      const { email, password } = schema.parse(req.body);
      const result = store.loginWithPassword(email, password);
      respondWithSession(res, result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/demo-signin', (req, res, next) => {
    try {
      const schema = z.object({ userId: z.string().min(1) });
      const { userId } = schema.parse(req.body);
      const result = store.loginDemoPersona(userId);
      respondWithSession(res, result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookie = req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(cookieName + '='));
    const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : undefined;
    const token = durable ? cookie?.slice(cookieName.length + 1) : bearer;
    if (token) store.revokeSessionToken(token);
    res.clearCookie(cookieName, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/api' });
    res.clearCookie(cookieName, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/' });
    res.json({ signedOut: true });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = store.getUserById(req.authUserId!);
    if (durable) {
      // Sessions issued before the consulting pages joined this server were scoped to /api.
      // Re-issue the same token site-wide so /consulting sees it; its signed expiry still applies.
      const token = req.headers.cookie?.split(';').map((part) => part.trim())
        .find((part) => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
      if (token) {
        res.cookie(cookieName, token, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/', maxAge: 43200000 });
        res.clearCookie(cookieName, { secure: process.env.PMCAS_SECURE_COOKIES === 'true', httpOnly: true, sameSite: 'strict', path: '/api' });
      }
    }
    res.json({ user, authStatus: store.getAuthStatus() });
  });

  // --- Workspaces & Clients (UI-02) ---
  app.get('/api/workspaces', requireAuth, (req, res) => {
    const workspaces = store.listAuthorizedWorkspacesAndClients(req.authUserId!);
    res.json({ workspaces, storageMode: store.getStorageMode() });
  });

  // --- Client Overview (UI-03) ---
  app.get('/api/clients/:id/overview', requireAuth, (req, res, next) => {
    try {
      const clientId = req.params.id;
      const periodStart = typeof req.query.periodStart === 'string' ? req.query.periodStart : undefined;
      const periodEnd = typeof req.query.periodEnd === 'string' ? req.query.periodEnd : undefined;
      const definitionId = typeof req.query.definitionId === 'string' ? req.query.definitionId : undefined;
      const comparisonDefinitionId =
        req.query.comparisonDefinitionId === 'none'
          ? null
          : typeof req.query.comparisonDefinitionId === 'string'
          ? req.query.comparisonDefinitionId
          : undefined;
      const accountIds =
        typeof req.query.accountIds === 'string' && req.query.accountIds.length > 0
          ? req.query.accountIds.split(',')
          : undefined;
      const campaignId =
        typeof req.query.campaignId === 'string' && req.query.campaignId.length > 0
          ? req.query.campaignId
          : null;

      const overview = store.getClientOverview({
        userId: req.authUserId!,
        clientId,
        periodStart,
        periodEnd,
        definitionId,
        comparisonDefinitionId,
        accountIds,
        campaignId,
      });
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });

  // --- Data & CSV Imports (UI-04) ---
  app.get('/api/clients/:id/data', requireAuth, (req, res, next) => {
    try {
      const inventory = store.getClientDataInventory(req.authUserId!, req.params.id);
      res.json(inventory);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/clients/:id/imports/:revisionId/errors.csv', requireAuth, (req, res, next) => {
    try {
      const access = store.requireClientAccess(req.authUserId!, req.params.id, 'analyst');
      if (!access.canExport) throw new HttpError(403, 'EXPORT_PERMISSION_DENIED', 'This account cannot download import errors.');
      const rev = store.data.revisions.find(
        (r) => r.id === req.params.revisionId && r.clientId === req.params.id
      );
      if (!rev) {
        throw new HttpError(404, 'REVISION_NOT_FOUND', 'Revision not found.');
      }
      const csv = buildCsvDocument(
        ['line', 'code', 'field', 'message', 'context'],
        rev.errors.map((e) => [e.line, e.code, e.field, e.message, e.context ?? ''])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${store.ensureReferences()[rev.id]}-errors.csv"`);
      res.send('\uFEFF' + csv);
    } catch (err) {
      next(err);
    }
  });

  const importBodySchema = z.object({
    rawCsv: z.string().max(5 * 1024 * 1024).min(1),
    fileName: z.string().min(1).max(200).default('upload.csv'),
    type: z.enum(['campaign_csv', 'conversion_csv']),
    sourceAccountId: z.string().min(1),
    dateConvention: z.enum(['click_date', 'conversion_date']),
    sourceTimezone: z.string().min(1).default('UTC'),
    defaultDefinitionId: z.string().optional(),
    columnMap: z.record(z.string(), z.string()).optional(),
    idempotencyKey: z.string().min(1).max(200).optional(),
  });

  app.post('/api/clients/:id/imports/preview', requireAuth, (req, res, next) => {
    try {
      const parsed = importBodySchema.parse(req.body);
      const preview = store.previewCsvImport({
        userId: req.authUserId!,
        clientId: req.params.id,
        rawCsv: parsed.rawCsv,
        type: parsed.type,
        sourceAccountId: parsed.sourceAccountId,
        mapping: {
          columnMap: parsed.columnMap,
          dateConvention: parsed.dateConvention,
          sourceTimezone: parsed.sourceTimezone,
          defaultDefinitionId: parsed.defaultDefinitionId,
        },
      });
      res.json(preview);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/clients/:id/imports', requireAuth, (req, res, next) => {
    try {
      const parsed = importBodySchema.parse(req.body);
      const idempotencyKey =
        parsed.idempotencyKey ||
        (typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'] : '') ||
        crypto.randomUUID();

      const result = store.commitCsvImport({
        userId: req.authUserId!,
        clientId: req.params.id,
        rawCsv: parsed.rawCsv,
        fileName: parsed.fileName,
        type: parsed.type,
        sourceAccountId: parsed.sourceAccountId,
        mapping: {
          columnMap: parsed.columnMap,
          dateConvention: parsed.dateConvention,
          sourceTimezone: parsed.sourceTimezone,
          defaultDefinitionId: parsed.defaultDefinitionId,
        },
        idempotencyKey,
        correlationId: req.correlationId!,
      });

      if (result.revision.status === 'rejected') res.locals.commitRejectedImport = true;
      res.status(result.revision.status === 'rejected' ? 422 : 201).json(result);
    } catch (err) {
      next(err);
    }
  });

  // --- Audits & Jobs (UI-05) ---
  app.get('/api/clients/:id/audits', requireAuth, (req, res, next) => {
    try {
      const runs = store.listAuditRuns(req.authUserId!, req.params.id);
      res.json({ runs });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/clients/:id/audits', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        definitionId: z.string().min(1),
        comparisonDefinitionId: z.string().nullable().default(null),
        scopeAccountIds: z.array(z.string().max(200)).max(100).default([]),
        idempotencyKey: z.string().max(200).optional(),
      });
      const body = schema.parse(req.body);
      const { run, job } = store.startAuditRun({
        userId: req.authUserId!,
        clientId: req.params.id,
        ...body,
        correlationId: req.correlationId!,
      });
      res.status(201).json({ run, job });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/clients/:id/jobs/:jobId', requireAuth, (req, res, next) => {
    try {
      const job = store.getJobStatus(req.authUserId!, req.params.id, req.params.jobId);
      res.json({ job });
    } catch (err) {
      next(err);
    }
  });

  // --- Findings (UI-06) ---
  app.get('/api/clients/:id/findings', requireAuth, (req, res, next) => {
    try {
      const data = store.listFindings(req.authUserId!, req.params.id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/clients/:id/findings/:findingId', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        expectedRowVersion: z.number().int().positive(),
        status: z.enum(['open', 'in_progress', 'resolved', 'verified', 'dismissed']).optional(),
        assigneeId: z.string().nullable().optional(),
        dueDate: z.iso.date().nullable().optional(),
        resolutionNote: z.string().max(10000).nullable().optional(),
        verificationRationale: z.string().max(10000).nullable().optional(),
        note: z.string().max(10000).optional(),
      });
      const body = schema.parse(req.body);
      const updated = store.updateFinding({
        userId: req.authUserId!,
        clientId: req.params.id,
        findingId: req.params.findingId,
        expectedRowVersion: body.expectedRowVersion,
        status: body.status,
        assigneeId: body.assigneeId,
        dueDate: body.dueDate,
        resolutionNote: body.resolutionNote,
        verificationRationale: body.verificationRationale,
        note: body.note,
        correlationId: req.correlationId!,
      });
      res.json({ finding: updated });
    } catch (err) {
      next(err);
    }
  });

  // --- Reports & Exports (UI-07) ---
  app.get('/api/clients/:id/reports', requireAuth, (req, res, next) => {
    try {
      const data = store.listReports(req.authUserId!, req.params.id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/clients/:id/reports', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        auditRunId: z.string().min(1),
        title: z.string().max(200).optional(),
      });
      const body = schema.parse(req.body);
      const report = store.createReportSnapshot({
        userId: req.authUserId!,
        clientId: req.params.id,
        auditRunId: body.auditRunId,
        title: body.title,
        correlationId: req.correlationId!,
      });
      res.status(201).json({ report });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/clients/:id/reports/:reportId/draft-summary', requireAuth, async (req, res, next) => {
    try {
      const { client } = store.requireClientAccess(req.authUserId!, req.params.id, 'analyst');
      const report = store.data.reports.find(
        (r) => r.id === req.params.reportId && r.clientId === client.id
      );
      if (!report) {
        throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
      }
      // Durable mode calls this handler twice: first without the database lock to make the
      // external call (prepare), then inside the write transaction with the prepared draft.
      const prepared = res.locals.preparedDraftSummary as DraftSummary | undefined;
      const draft = prepared ?? await generateReportDraftSummary(report);
      const handOff = res.locals.prepareDraftSummary as ((value: DraftSummary) => void) | undefined;
      if (handOff) {
        handOff(draft);
        return;
      }
      report.geminiDraftSummary = draft.summaryText;
      report.geminiApproved = false;
      report.geminiModel = draft.model;
      res.json({ report, citedFindingIds: draft.citedFindingIds });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/clients/:id/reports/:reportId/approve-summary', requireAuth, (req, res, next) => {
    try {
      const { client } = store.requireClientAccess(req.authUserId!, req.params.id, 'analyst');
      const report = store.data.reports.find(
        (r) => r.id === req.params.reportId && r.clientId === client.id
      );
      if (!report) {
        throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
      }
      if (!report.geminiDraftSummary) {
        throw new HttpError(400, 'NO_DRAFT_SUMMARY', 'No Gemini draft summary exists on this report.');
      }
      report.geminiApproved = z.object({ approved: z.boolean() }).parse(req.body).approved;
      res.json({ report });
    } catch (err) {
      next(err);
    }
  });

  // Preview of a report exactly as the client would see it in the portal (branding included).
  app.get('/api/clients/:id/reports/:reportId/document', requireAuth, (req, res, next) => {
    try {
      const access = store.requireClientAccess(req.authUserId!, req.params.id);
      const report = store.data.reports.find((entry) => entry.id === req.params.reportId && entry.clientId === access.client.id);
      if (!report) throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
      const locale = req.get('Accept-Language')?.startsWith('en') ? 'en' : 'ar';
      res.json({
        document: buildDataCheckDocument(report, access.client, { locale, reference: store.ensureReferences()[report.id] ?? report.id }),
        branding: store.reportBrandingForClient(access.client.id),
        status: report.publishedAt ? 'published' : 'approved',
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/clients/:id/reports/:reportId/download', requireAuth, (req, res, next) => {
    try {
      const format = typeof req.query.format === 'string' ? req.query.format : 'markdown';
      const { client, report } = store.getAuthorizedReportForExport(
        req.authUserId!,
        req.params.id,
        req.params.reportId
      );
      const actor = store.getUserById(req.authUserId!)!;

      store.logActivity({
        workspaceId: client.workspaceId,
        clientId: client.id,
        actorId: actor.id,
        actorEmail: actor.email,
        event: 'report_exported',
        scope: `client:${client.id}`,
        correlationId: req.correlationId!,
        details: `Downloaded report ${report.id} in format=${format}.`,
      });

      if (format === 'metrics_csv') {
        const csv = buildCsvDocument(
          [
            'campaign_id',
            'campaign_name',
            'source_label',
            'provider',
            'currency',
            'spend',
            'impressions',
            'clicks',
            'ctr_pct',
            'cpc',
            'platform_conversions',
            'platform_value',
            'independent_conversions',
            'cpa',
            'roas',
          ],
          report.snapshotCampaigns.map((c) => [
            c.campaignId,
            c.campaignName,
            c.sourceLabel,
            c.provider,
            c.currency,
            c.spend,
            c.impressions,
            c.clicks,
            c.ctr,
            c.cpc,
            c.platformConversions,
            c.platformValue,
            c.independentConversions,
            c.cpa,
            c.roas,
          ])
        );
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${store.ensureReferences()[report.id]}-metrics.csv"`);
        return res.send('\uFEFF' + csv);
      }

      if (format === 'findings_csv') {
        const csv = buildCsvDocument(
          ['finding_id', 'rule_id', 'title', 'severity', 'status', 'assignee', 'resolution_note'],
          report.snapshotFindings.map((f) => [
            f.id,
            f.ruleId,
            f.title,
            f.severity,
            f.status,
            f.assigneeName ?? '',
            f.resolutionNote ?? '',
          ])
        );
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${store.ensureReferences()[report.id]}-findings.csv"`);
        return res.send('\uFEFF' + csv);
      }

      // Readable deterministic Markdown report
      const m = report.snapshotMetrics;
      const lines = [
        `# ${report.title}`,
        ``,
        `- **Client:** ${client.name} (${client.id})`,
        `- **Period:** ${report.periodStart} to ${report.periodEnd}`,
        `- **Currency:** ${report.currency ?? 'Mixed / Unavailable'}`,
        `- **Primary Definition:** ${report.definitionName}`,
        `- **Comparison Definition:** ${report.comparisonDefinitionName ?? 'None'}`,
        `- **Rule Set Version:** v${report.ruleVersion}`,
        `- **Dataset Revisions:** ${report.revisionIds.join(', ')}`,
        `- **Generated At:** ${report.createdAt}`,
        ``,
        ...(report.geminiApproved && report.geminiDraftSummary
          ? [`## Approved Executive Summary`, ``, report.geminiDraftSummary, ``]
          : []),
        `## Metrics Summary`,
        ``,
        `| Metric | Value | Notes |`,
        `|---|---|---|`,
        `| Spend | ${m.spend.available ? `${formatNumber(m.spend.value ?? 0, 2)} ${report.currency ?? ''}` : 'Unavailable'} | ${m.spend.unavailableReason ?? 'OK'} |`,
        `| Impressions | ${m.impressions.available ? m.impressions.value : 'Unavailable'} | ${m.impressions.unavailableReason ?? 'OK'} |`,
        `| Clicks | ${m.clicks.available ? m.clicks.value : 'Unavailable'} | ${m.clicks.unavailableReason ?? 'OK'} |`,
        `| CTR | ${m.ctr.available ? `${m.ctr.value?.toFixed(2)}%` : 'Unavailable'} | ${m.ctr.unavailableReason ?? 'OK'} |`,
        `| CPC | ${m.cpc.available ? `${formatNumber(m.cpc.value ?? 0, 2)}` : 'Unavailable'} | ${m.cpc.unavailableReason ?? 'OK'} |`,
        `| Platform Conversions | ${m.platformConversions.available ? m.platformConversions.value : 'Unavailable'} | ${m.platformConversions.unavailableReason ?? 'OK'} |`,
        `| CPA | ${m.cpa.available ? `${formatNumber(m.cpa.value ?? 0, 2)}` : 'Unavailable'} | ${m.cpa.unavailableReason ?? 'OK'} |`,
        `| ROAS | ${m.roas.available ? `${m.roas.value?.toFixed(2)}x` : 'Unavailable'} | ${m.roas.unavailableReason ?? 'OK'} |`,
        `| Independent Conversions | ${m.independentConversions.available ? m.independentConversions.value : 'Unavailable'} | ${m.independentConversions.unavailableReason ?? 'OK'} |`,
        `| Conversion Discrepancy | ${m.discrepancyPct.available ? `${m.discrepancyPct.value?.toFixed(2)}%` : 'Unavailable'} | ${m.discrepancyReason ?? 'Eligible comparison'} |`,
        ``,
        `## Audit Rule Results`,
        ``,
        ...report.snapshotRuleResults.map(
          (r) => `- **${r.ruleId} (${r.ruleName})** [${r.status.toUpperCase()}]: ${r.observedValue} — ${r.reason}`
        ),
        ``,
        `## Findings Snapshot`,
        ``,
        ...report.snapshotFindings.map(
          (f) => `- **${f.id}** (${f.ruleId}, ${f.severity}, ${f.status}): ${f.title}${f.assigneeName ? ` — Assignee: ${f.assigneeName}` : ''}`
        ),
        ``,
        `## Assumptions & Provenance`,
        ``,
        ...report.assumptions.map((a) => `- ${a}`),
      ];

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${store.ensureReferences()[report.id]}.md"`);
      const language = req.get('Accept-Language')?.split(',')[0].startsWith('ar') ? 'ar' : 'en';
      return res.send(translateForLocale(lines.join('\n'), language, [client.name, report.title, ...collectUserText(report)]));
    } catch (err) {
      next(err);
    }
  });

  // --- Workspace Settings (UI-08) ---
  app.get('/api/workspaces/:id/settings', requireAuth, (req, res, next) => {
    try {
      const settings = store.getWorkspaceSettings(req.authUserId!, req.params.id);
      res.json(settings);
    } catch (err) {
      next(err);
    }
  });

  // Partner identity on client reports (logo, name). Workspace administrators only.
  app.put('/api/workspaces/:id/report-branding', requireAuth, (req, res, next) => {
    try {
      const { branding } = z.object({
        branding: z.object({
          partnerName: z.string().trim().min(1).max(80),
          logoDataUrl: z.string().max(420_000).nullable(),
        }).strict().nullable(),
      }).strict().parse(req.body);
      const reportBranding = store.setWorkspaceReportBranding({
        userId: req.authUserId!, workspaceId: req.params.id, correlationId: req.correlationId!,
        branding: branding && { partnerName: branding.partnerName, logoDataUrl: branding.logoDataUrl ? normalizeLogoDataUrl(branding.logoDataUrl) : null },
      });
      res.json({ reportBranding });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/workspaces/:id/clients', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(120),
        reportingTimezone: z.string().min(2).max(80),
        reportingCurrency: z.string().trim().regex(/^[A-Z]{3}$/),
        mediaProvider: z.enum(['google_ads','meta_ads','tiktok_ads','snapchat_ads']).optional(),
        mediaAccountId: z.string().trim().min(1).max(100).optional(),
        independentAccountId: z.string().trim().min(1).max(100).optional(),
        platformEvent: z.string().trim().min(1).max(100).optional(),
        independentEvent: z.string().trim().min(1).max(100).optional(),
        creditDateConvention: z.enum(['click_date','conversion_date']).optional(),
        attributionWindow: z.string().trim().min(1).max(60).optional(),
      });
      const body = schema.parse(req.body);
      const client = store.createClient({
        userId: req.authUserId!,
        workspaceId: req.params.id,
        ...body,
        correlationId: req.correlationId!,
      });
      res.status(201).json({ client });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/workspaces/:id/clients/:clientId/rules', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        aud02SpendFloor: z.number().min(0),
        aud03DiscrepancyPctThreshold: z.number().min(1).max(500),
        aud03MinComparisonConversions: z.number().int().min(1),
        aud04RequireCampaignAttribution: z.boolean(),
        aud05EfficiencyVariancePctThreshold: z.number().min(1).max(500),
        aud05MinConversionsPerPeriod: z.number().int().min(1),
      });
      const body = schema.parse(req.body);
      const ruleConfig = store.updateRuleConfig({
        userId: req.authUserId!,
        workspaceId: req.params.id,
        clientId: req.params.clientId,
        ...body,
        correlationId: req.correlationId!,
      });
      res.status(201).json({ ruleConfig });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/workspaces/:id/memberships', requireAuth, (req, res, next) => {
    try {
      const input = z.object({
        clientId: z.string().min(1), name: z.string().trim().min(1).max(100),
        email: z.email().max(254), password: z.string().min(12).max(128).optional(),
        role: z.enum(['analyst', 'viewer']), canExport: z.boolean(),
      }).parse(req.body);
      const membership = store.addClientMember({
        ...input, workspaceId: req.params.id, actorId: req.authUserId!, correlationId: req.correlationId!,
      });
      res.status(201).json({ membership });
    } catch (err) { next(err); }
  });

  app.patch('/api/workspaces/:id/memberships/:membershipId', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        role: z.enum(['workspace_admin', 'analyst', 'viewer']),
        canExport: z.boolean(),
      });
      const body = schema.parse(req.body);
      const membership = store.updateMembership({
        userId: req.authUserId!,
        workspaceId: req.params.id,
        membershipId: req.params.membershipId,
        ...body,
        correlationId: req.correlationId!,
      });
      res.json({ membership });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/workspaces/:id/source-accounts/:accountId', requireAuth, (req, res, next) => {
    try {
      const schema = z.object({
        status: z.enum(['csv_manual', 'connected_readonly', 'disconnected', 'stale']),
      });
      const body = schema.parse(req.body);
      const account = store.updateSourceAccountStatus({
        userId: req.authUserId!,
        workspaceId: req.params.id,
        accountId: req.params.accountId,
        status: body.status,
        correlationId: req.correlationId!,
      });
      res.json({ account });
    } catch (err) {
      next(err);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resource not found.' } });
  });

  // Centralized error handler (never leaks stack traces or cross-tenant details)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({
        error: {
          code: err.code,
          message: err.message,
          correlationId: req.correlationId,
          details: err.details,
        },
      });
    }
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Invalid request payload.',
          correlationId: req.correlationId,
          details: err.issues,
        },
      });
    }
    if (err && typeof err === 'object' && 'status' in err && (err.status === 400 || err.status === 413)) {
      return res.status(err.status).json({ error: { code: 'INVALID_REQUEST', message: 'The request is malformed or too large.' } });
    }
    const message = 'Unable to complete the request.';
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message,
        correlationId: req.correlationId,
      },
    });
  });

  return { app, store };
}
