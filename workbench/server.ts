import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { localHttpSecurity } from './src/server/httpSecurity.ts';
import { openWorkbenchDatabase } from './src/server/postgres.ts';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PMCAS_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local port.');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required. Start PostgreSQL and apply the project migrations.');
const demo = process.argv.includes('--demo');
const db = await openWorkbenchDatabase(databaseUrl, demo);
const app = express();
app.disable('x-powered-by');

app.use(localHttpSecurity(port, process.argv.includes('--production')));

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

const server = app.listen(port, '127.0.0.1', () => {
  console.log('PMCAS ' + (demo ? 'demo' : 'workspace') + ' running at http://127.0.0.1:' + port);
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
