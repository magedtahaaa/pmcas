import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { localHttpSecurity, parsePublicOrigin } from './src/server/httpSecurity.ts';
import { openWorkbenchDatabase } from './src/server/postgres.ts';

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
const db = await openWorkbenchDatabase(databaseUrl, demo);
const app = express();
app.disable('x-powered-by');
if (process.env.PMCAS_TRUST_PROXY === 'true') app.set('trust proxy', 1);

app.use(localHttpSecurity(port, process.argv.includes('--production'), publicOrigin));

app.use('/api', express.json({ limit: '6mb' }));
app.use('/api', (error: { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(error.status === 413 ? 413 : 400).json({ error: { code: 'INVALID_REQUEST', message: 'The request is malformed or too large.' } });
});
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  return void db.handleApi(req, res);
});
if (process.argv.includes('--production')) {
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
