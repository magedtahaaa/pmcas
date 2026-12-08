import crypto from 'node:crypto';
import { Router, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { HttpError, type PmcasStore } from './store.ts';
import { plans } from '../shared/plans.ts';
import { collectUserText, translateForLocale } from '../client/localize.ts';
import { buildClientReportLines } from './clientReport.ts';
import { buildDataCheckDocument } from './reportDocument.ts';

const planId = z.enum(['audit', 'follow-up', 'teams']);

export function portalRouter(store: PmcasStore, requireAuth: RequestHandler,
  respondWithSession: (res: Response, result: { user: unknown; token: string }) => unknown) {
  // Match the parent app: exact, case-sensitive paths only.
  const router = Router({ caseSensitive: true, strict: true });

  function profileFor(userId: string) {
    const profile = store.data.portalProfiles?.find((entry) => entry.userId === userId);
    const client = store.data.clients.find((entry) => entry.id === profile?.clientId && entry.active);
    if (!profile || !client || !store.getEffectiveClientAccess(userId, client.id).allowed) throw new HttpError(403, 'PORTAL_ACCESS_DENIED', 'Client portal access is required.');
    if (profile.status === 'suspended') throw new HttpError(403, 'ACCOUNT_SUSPENDED', 'This client account is suspended.');
    return { profile, client };
  }

  function publishedFor(userId: string, reportId?: string) {
    const { client, profile } = profileFor(userId);
    if (profile.status !== 'approved') return [];
    return store.data.reports.filter((report) => report.clientId === client.id && report.publishedAt &&
      (!reportId || report.id === reportId)).sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));
  }

  router.get('/api/plans', (_req, res) => res.json({ plans }));

  router.post('/api/auth/register-client', (req, res, next) => {
    try {
      const input = z.object({
        name: z.string().trim().min(2).max(100), email: z.email().trim().max(254),
        password: z.string().min(12).max(128), company: z.string().trim().min(2).max(120),
        planId: planId.default('audit'),
      }).strict().parse(req.body);
      if (store.data.users.some((user) => user.email.toLowerCase() === input.email.toLowerCase())) {
        throw new HttpError(409, 'ACCOUNT_UNAVAILABLE', 'An account with this email already exists. Sign in instead.');
      }
      const owner = store.data.memberships.find((membership) => membership.clientId === null &&
        membership.role === 'workspace_admin' && store.getUserById(membership.userId)?.accountType !== 'client' &&
        store.getUserById(membership.userId));
      if (!owner || !store.demoMode && !store.data.adminClaimed) {
        throw new HttpError(503, 'REGISTRATION_UNAVAILABLE', 'Registration is unavailable until the workspace is configured.');
      }
      const userId = store.nextId('user');
      const email = input.email.toLowerCase();
      const client = store.createClient({
        userId: owner.userId, workspaceId: owner.workspaceId, name: input.company,
        reportingTimezone: 'Asia/Riyadh', reportingCurrency: 'SAR', correlationId: req.correlationId!,
        activityActor: { id: userId, email },
      });
      const user = {
        id: userId, email, name: input.name,
        issuer: 'pmcas-local', subject: crypto.randomUUID(), active: true, accountType: 'client' as const,
        passwordHash: store.hashPassword(input.password),
      };
      store.data.users.push(user);
      store.data.memberships.push({
        id: store.nextId('mem'), userId: user.id, workspaceId: client.workspaceId,
        clientId: client.id, role: 'analyst', canExport: true,
      });
      (store.data.portalProfiles ??= []).push({
        id: store.nextId('profile'), userId: user.id, clientId: client.id, planId: input.planId,
        status: 'pending', planStatus: 'requested', createdAt: new Date().toISOString(),
      });
      store.logActivity({
        workspaceId: client.workspaceId, clientId: client.id, actorId: user.id, actorEmail: user.email,
        event: 'client_registration_requested', scope: 'client:' + client.id, correlationId: req.correlationId!,
        details: 'Client registration submitted for administrative review.',
      });
      const publicUser = store.getUserById(user.id)!;
      respondWithSession(res, { user: publicUser, token: store.issueSessionToken(publicUser) });
    } catch (error) { next(error); }
  });

  router.get('/api/portal', requireAuth, (req, res, next) => {
    try {
      const { profile, client } = profileFor(req.authUserId!);
      const reports = publishedFor(req.authUserId!).map((report) => ({
        id: report.id, title: report.title, publishedAt: report.publishedAt,
        periodStart: report.periodStart, periodEnd: report.periodEnd, currency: report.currency,
        metrics: report.snapshotMetrics,
        findings: report.snapshotFindings.map(({ id, title, severity, status }) => ({ id, title, severity, status })),
      }));
      const uploads = store.data.revisions.filter((revision) => revision.clientId === client.id).map((revision) => ({
        id: revision.id, fileName: revision.fileName, status: revision.status, rowCount: revision.rowCount,
        createdAt: revision.createdAt, type: revision.type, errors: revision.errors,
      }));
      const accounts = store.data.sourceAccounts.filter((account) => account.clientId === client.id)
        .map(({ id, label, mode, externalAccountId }) => ({ id, label, mode, externalAccountId }));
      res.json({ profile, client, reports, uploads, accounts, plans });
    } catch (error) { next(error); }
  });

  router.patch('/api/portal/plan', requireAuth, (req, res, next) => {
    try {
      const { profile } = profileFor(req.authUserId!);
      profile.planId = z.object({ planId }).strict().parse(req.body).planId;
      profile.planStatus = 'requested';
      res.json({ profile });
    } catch (error) { next(error); }
  });

  router.post('/api/portal/imports/:action', requireAuth, (req, res, next) => {
    try {
      const { profile, client } = profileFor(req.authUserId!);
      if (profile.status !== 'approved') throw new HttpError(403, 'ACCOUNT_PENDING', 'Your account is awaiting administrator approval.');
      const input = z.object({
        rawCsv: z.string().min(1).max(5 * 1024 * 1024), fileName: z.string().min(1).max(200),
        type: z.enum(['campaign_csv', 'conversion_csv']), sourceAccountId: z.string().max(200),
      }).strict().parse(req.body);
      const params = {
        ...input, userId: req.authUserId!, clientId: client.id,
        mapping: { dateConvention: 'click_date' as const, sourceTimezone: client.reportingTimezone, useDefinitionCreditDate: true },
      };
      if (req.params.action === 'preview') return res.json(store.previewCsvImport(params));
      if (req.params.action !== 'commit') throw new HttpError(404, 'NOT_FOUND', 'Resource not found.');
      const result = store.commitCsvImport({
        ...params, idempotencyKey: crypto.randomUUID(), correlationId: req.correlationId!,
      });
      if (result.revision.status === 'rejected') res.locals.commitRejectedImport = true;
      res.status(result.revision.status === 'rejected' ? 422 : 201).json({
        revision: { id: result.revision.id, status: result.revision.status, errors: result.revision.errors },
      });
    } catch (error) { next(error); }
  });

  // The published report as a client document (same view and branding as the consulting report).
  router.get('/api/portal/reports/:reportId/document', requireAuth, (req, res, next) => {
    try {
      const { client } = profileFor(req.authUserId!);
      const report = publishedFor(req.authUserId!, req.params.reportId)[0];
      if (!report) throw new HttpError(404, 'REPORT_NOT_FOUND', 'Published report not found.');
      const locale = req.get('Accept-Language')?.startsWith('en') ? 'en' : 'ar';
      res.json({
        document: buildDataCheckDocument(report, client, { locale, reference: store.ensureReferences()[report.id] ?? report.id }),
        branding: store.reportBrandingForClient(client.id),
      });
    } catch (error) { next(error); }
  });

  router.get('/api/portal/reports/:reportId/download', requireAuth, (req, res, next) => {
    try {
      const { client } = profileFor(req.authUserId!);
      if (!store.getEffectiveClientAccess(req.authUserId!, client.id).canExport) {
        throw new HttpError(403, 'EXPORT_PERMISSION_DENIED', 'Export permission is required to download this report.');
      }
      const report = publishedFor(req.authUserId!, req.params.reportId)[0];
      if (!report) throw new HttpError(404, 'REPORT_NOT_FOUND', 'Published report not found.');
      const reference = store.ensureReferences()[report.id];
      const language = req.get('Accept-Language')?.startsWith('en') ? 'en' : 'ar';
      res.setHeader('Content-Disposition', 'attachment; filename="' + reference + '.txt"');
      res.type('text/plain').send(translateForLocale(buildClientReportLines(report, client).join('\n'), language,
        [client.name, report.title, ...collectUserText(report)]));
    } catch (error) { next(error); }
  });

  router.get('/api/workspaces/:id/portal-requests', requireAuth, (req, res, next) => {
    try {
      store.requireWorkspaceAdmin(req.authUserId!, req.params.id);
      const profiles = (store.data.portalProfiles ?? []).filter((profile) =>
        store.data.clients.some((client) => client.id === profile.clientId && client.workspaceId === req.params.id));
      res.json({ requests: profiles.map((profile) => ({
        ...profile, user: store.getUserById(profile.userId),
        client: store.data.clients.find((client) => client.id === profile.clientId),
      })) });
    } catch (error) { next(error); }
  });

  router.patch('/api/workspaces/:id/portal-requests/:profileId', requireAuth, (req, res, next) => {
    try {
      store.requireWorkspaceAdmin(req.authUserId!, req.params.id);
      const input = z.object({ status: z.enum(['pending', 'approved', 'suspended']) }).strict().parse(req.body);
      const profile = store.data.portalProfiles?.find((entry) => entry.id === req.params.profileId &&
        store.data.clients.some((client) => client.id === entry.clientId && client.workspaceId === req.params.id));
      if (!profile) throw new HttpError(404, 'NOT_FOUND', 'Client request not found.');
      profile.status = input.status;
      if (input.status === 'approved') profile.planStatus = 'confirmed';
      const actor = store.getUserById(req.authUserId!)!;
      store.logActivity({
        workspaceId: req.params.id, clientId: profile.clientId, actorId: actor.id, actorEmail: actor.email,
        event: 'portal_account_reviewed', scope: 'client:' + profile.clientId, correlationId: req.correlationId!,
        details: 'Portal account status set to ' + profile.status + '.',
      });
      res.json({ profile });
    } catch (error) { next(error); }
  });

  router.post('/api/clients/:id/reports/:reportId/publication', requireAuth, (req, res, next) => {
    try {
      const access = store.requireClientAccess(req.authUserId!, req.params.id);
      store.requireWorkspaceAdmin(req.authUserId!, access.client.workspaceId);
      const { published } = z.object({ published: z.boolean() }).strict().parse(req.body);
      const report = store.data.reports.find((entry) => entry.id === req.params.reportId && entry.clientId === access.client.id);
      if (!report) throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found.');
      report.publishedAt = published ? new Date().toISOString() : null;
      const actor = store.getUserById(req.authUserId!)!;
      store.logActivity({
        workspaceId: access.client.workspaceId, clientId: access.client.id, actorId: actor.id, actorEmail: actor.email,
        event: published ? 'report_published' : 'report_unpublished', scope: 'client:' + access.client.id,
        correlationId: req.correlationId!, details: 'Report ' + report.id + (published ? ' published to client portal.' : ' withdrawn from client portal.'),
      });
      res.json({ report });
    } catch (error) { next(error); }
  });
  return router;
}
