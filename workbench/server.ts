import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { localHttpSecurity, parsePublicOrigin } from './src/server/httpSecurity.ts';
import { openWorkbenchDatabase } from './src/server/postgres.ts';
import { HttpError } from './src/server/store.ts';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PMCAS_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local port.');
const publicOrigin = parsePublicOrigin(process.env.PMCAS_PUBLIC_ORIGIN);
// Loopback unless a hosted deployment says otherwise (inside a container behind a reverse proxy).
const bindHost = process.env.PMCAS_BIND_HOST?.trim() || '127.0.0.1';
if (publicOrigin?.protocol === 'https:' && process.env.PMCAS_SECURE_COOKIES !== 'true') {
  throw new Error('An https PMCAS_PUBLIC_ORIGIN requires PMCAS_SECURE_COOKIES=true.');
}
if (publicOrigin && !process.argv.includes('--demo') && !process.env.PMCAS_ADMIN_PASSCODE?.trim() && !process.env.PMCAS_SETUP_TOKEN?.trim()) {
  throw new Error('A hosted workspace needs PMCAS_SETUP_TOKEN (first administrator setup) or PMCAS_ADMIN_PASSCODE.');
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required. Start PostgreSQL and apply the project migrations.');
const demo = process.argv.includes('--demo');
// Optional separate state namespace, e.g. for an isolated end-to-end test workspace on another port.
const namespace = process.env.PMCAS_NAMESPACE?.trim() || undefined;
if (namespace && !/^[a-z0-9][a-z0-9-]{2,39}$/.test(namespace)) throw new Error('PMCAS_NAMESPACE must be 3-40 lowercase letters, digits or dashes.');
if (namespace && ['local-v1', 'demo-v1', 'demo-v2', 'demo-v3'].includes(namespace)) throw new Error('PMCAS_NAMESPACE must not reuse the built-in workspaces.');
const db = await openWorkbenchDatabase(databaseUrl, demo, namespace);
const app = express();
app.disable('x-powered-by');
if (process.env.PMCAS_TRUST_PROXY === 'true') app.set('trust proxy', 1);

app.use(localHttpSecurity(port, process.argv.includes('--production'), publicOrigin));

app.use('/api', express.json({ limit: '6mb' }));
app.use('/api', (error: { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(error.status === 413 ? 413 : 400).json({ error: { code: 'INVALID_REQUEST', message: 'The request is malformed or too large.' } });
});
// Consulting status per client for the home table and client overview (read-only, same session).
app.get('/api/consulting/summary', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const clients = await db.consultingSummary(req.headers.cookie, req.headers.authorization);
    if (!clients) {
      res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
      return;
    }
    res.json({ clients });
  } catch {
    res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Unable to read consulting data from PostgreSQL.' } });
  }
});
// Client report versions of consulting audits (stored with the consulting data in PostgreSQL).
function sendRouteError(res: express.Response, error: unknown) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof z.ZodError) {
    res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'The request is malformed.' } });
    return;
  }
  console.error(error);
  res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Unable to read reports from PostgreSQL.' } });
}
function sendReport(res: express.Response, payload: unknown) {
  if (payload === 'unauthenticated') {
    res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
  } else if (!payload) {
    res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: 'Report not found.' } });
  } else {
    res.json(payload);
  }
}
app.get('/api/consulting-reports/:id/document', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try { sendReport(res, await db.consultingReportForUser(req.headers.cookie, req.params.id)); } catch (error) { sendRouteError(res, error); }
});
app.post('/api/consulting-reports/:id/publication', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { published } = z.object({ published: z.boolean() }).strict().parse(req.body);
    res.json({ report: await db.setConsultingReportPublication(req.headers.cookie, req.params.id, published, randomUUID()) });
  } catch (error) { sendRouteError(res, error); }
});
app.get('/api/portal/consulting-reports', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const reports = await db.portalConsultingReports(req.headers.cookie);
    if (!reports) {
      res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
      return;
    }
    res.json({ reports });
  } catch (error) { sendRouteError(res, error); }
});
app.get('/api/portal/consulting-reports/:id/document', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try { sendReport(res, await db.portalConsultingReport(req.headers.cookie, req.params.id)); } catch (error) { sendRouteError(res, error); }
});
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  return void db.handleApi(req, res);
});
// Consulting track (Next.js, basePath /consulting) runs inside this server: one origin, one sign-in.
const production = process.argv.includes('--production');
const repoRoot = path.resolve(root, '..');
const createNextApp = createRequire(path.join(repoRoot, 'package.json'))('next') as (options: { dev: boolean; dir: string; hostname: string; port: number }) => {
  prepare: () => Promise<void>;
  getRequestHandler: () => (req: express.Request, res: express.Response) => Promise<void>;
};
// Host and port let Next.js reach this server when it renders the page a server action redirects to.
const consultingApp = createNextApp({ dev: !production, dir: repoRoot, hostname: bindHost === '0.0.0.0' ? '127.0.0.1' : bindHost, port });
await consultingApp.prepare();
const handleConsulting = consultingApp.getRequestHandler();
const USER_HEADERS = ['x-pmcas-user-name', 'x-pmcas-user-email', 'x-pmcas-client'];

app.use(async (req, res, next) => {
  if (req.path !== '/consulting' && !req.path.startsWith('/consulting/')) return next();
  for (const header of USER_HEADERS) delete req.headers[header];
  // Next.js build assets need no session; every page, action and download does.
  if (!req.path.startsWith('/consulting/_next/')) {
    let user: Awaited<ReturnType<typeof db.resolveSessionUser>> = null;
    try {
      user = await db.resolveSessionUser(req.headers.cookie);
    } catch {
      res.status(503).send('PMCAS is waiting for PostgreSQL.');
      return;
    }
    if (!user) {
      if (req.method === 'GET' || req.method === 'HEAD') {
        res.redirect(302, '/sign-in?next=' + encodeURIComponent(req.originalUrl));
      } else {
        res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in again.' } });
      }
      return;
    }
    req.headers['x-pmcas-user-name'] = encodeURIComponent(user.name);
    req.headers['x-pmcas-user-email'] = encodeURIComponent(user.email);
    // New consulting brand for a client: pass the client only when this user may see it.
    const clientId = req.path === '/consulting/brands/new' && typeof req.query.client === 'string' ? req.query.client : '';
    if (clientId) {
      const client = await db.resolveClientForUser(req.headers.cookie, clientId).catch(() => null);
      if (client) req.headers['x-pmcas-client'] = encodeURIComponent(JSON.stringify(client));
    }
  }
  try {
    await handleConsulting(req, res);
  } catch (error) {
    next(error);
  }
});

if (production) {
  app.use(express.static(path.join(root, 'dist')));
  app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist/index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

const server = app.listen(port, bindHost, () => {
  console.log('PMCAS ' + (demo ? 'demo' : 'workspace') + ' running at ' + (publicOrigin?.origin ?? 'http://127.0.0.1:' + port));
});
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.keepAliveTimeout = 5000;
let processing = false;
const worker = setInterval(async () => {
  if (processing) return;
  processing = true;
  try { await db.processNextAudit(); }
  catch { console.error('Audit worker paused until PostgreSQL is available.'); }
  finally { processing = false; }
}, 1000);
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    clearInterval(worker);
    server.close(() => { void db.pool.end(); });
  });
}
