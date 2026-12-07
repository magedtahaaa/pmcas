import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import express from 'express';
import { openWorkbenchDatabase } from '../src/server/postgres.ts';

const url = process.env.PMCAS_TEST_DATABASE_URL ?? process.env.DATABASE_URL;
assert.ok(url, 'Provide a dedicated PostgreSQL test database with the PMCAS migrations applied.');

async function start(demo: boolean, namespace: string) {
  const db = await openWorkbenchDatabase(url!, demo, namespace);
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use((req, res) => { void db.handleApi(req, res); });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const request = (path: string, args?: { body?: unknown; cookie?: string; method?: string }) =>
    fetch('http://127.0.0.1:' + address.port + '/api' + path, {
      method: args?.method ?? (args?.body ? 'POST' : 'GET'),
      headers: {
        ...(args?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(args?.cookie ? { Cookie: args.cookie } : {}),
      },
      body: args?.body ? JSON.stringify(args.body) : undefined,
    });
  const close = async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await db.pool.end();
  };
  return { db, request, close };
}

function session(response: Response): string {
  const value = response.headers.get('set-cookie');
  assert.ok(value?.includes('HttpOnly'));
  return value!.split(';')[0];
}

async function json(response: Response, status: number) {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
}

test('PostgreSQL: real account registration, durable login and independent workspaces', async () => {
  const namespace = 'test-local-' + randomUUID();
  let current = await start(false, namespace);
  try {
    assert.equal((await current.request('/workspaces')).status, 401);
    assert.equal((await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } })).status, 403);
    const credentials = { name: 'Local Test Owner', email: 'owner@example.invalid', password: randomUUID() };
    const registered = await current.request('/auth/claim-admin', { body: credentials });
    const cookie = session(registered);
    const account = await json(registered, 200);
    assert.equal(account.user.email, credentials.email);
    assert.equal(account.token, undefined);
    const first = await json(await current.request('/workspaces', { cookie }), 200);
    assert.deepEqual(first.workspaces[0].clients, []);
    const workspaceId = first.workspaces[0].workspace.id;
    const created = await json(await current.request('/workspaces/' + workspaceId + '/clients', {
      cookie, body: { name: 'Synthetic owner test', reportingTimezone: 'Asia/Riyadh', reportingCurrency: 'SAR', mediaProvider: 'meta_ads', mediaAccountId: 'TEST-123', independentAccountId: 'TEST-ABC' },
    }), 201);
    await current.close();
    current = await start(false, namespace);
    const after = await json(await current.request('/workspaces', { cookie }), 200);
    assert.equal(after.workspaces[0].clients[0].id, created.client.id);
    assert.equal((await current.request('/auth/claim-admin', { body: credentials })).status, 409);
    assert.equal((await current.request('/auth/login', { body: { email: credentials.email, password: 'incorrect credential' } })).status, 401);
    assert.equal((await current.request('/auth/login', { body: credentials })).status, 200);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('PostgreSQL: two CSVs, queued audit, worker restart, finding history and immutable export', async () => {
  const namespace = 'test-demo-' + randomUUID();
  let current = await start(true, namespace);
  try {
    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const analyst = session(await current.request('/auth/demo-signin', { body: { userId: 'user-omar' } }));
    const viewer = session(await current.request('/auth/demo-signin', { body: { userId: 'user-elena' } }));
    const client = '/clients/client-velox';
    assert.equal((await current.request('/clients/client-lumen/overview', { cookie: analyst })).status, 403);
    const inventory = await json(await current.request(client + '/data', { cookie: analyst }), 200);
    for (const [type, file, mode] of [
      ['campaign_csv', 'rakd_campaign_nov08_14.csv', 'campaign_media'],
      ['conversion_csv', 'rakd_conversions_nov08_14.csv', 'independent_conversion'],
    ]) {
      const rawCsv = (await readFile(new URL('../public/samples/' + file, import.meta.url), 'utf8')).replace(/2026-11-(08|09|10|11|12|13|14)/g, (_date, day) => '2026-11-' + (Number(day) + 7));
      const sourceAccount = inventory.sourceAccounts.find((row: { mode: string }) => row.mode === mode);
      const body = { rawCsv, type, fileName: file, sourceAccountId: sourceAccount.id, dateConvention: 'click_date', sourceTimezone: sourceAccount.timezone };
      const preview = await json(await current.request(client + '/imports/preview', { body, cookie: analyst }), 200);
      assert.equal(preview.valid, true, JSON.stringify(preview.errors));
      const result = await current.request(client + '/imports', { body, cookie: analyst });
      assert.ok(result.ok, await result.text());
      const replay = await json(await current.request(client + '/imports', { body, cookie: analyst }), 201);
      assert.equal(replay.idempotentReplay, true);
    }
    const definitionId = inventory.definitions.find((row: { origin: string }) => row.origin === 'ad_platform').id;
    const comparisonDefinitionId = inventory.definitions.find((row: { origin: string }) => row.origin === 'independent_analytics').id;
    const body = { periodStart: '2026-11-15', periodEnd: '2026-11-21', definitionId, comparisonDefinitionId, scopeAccountIds: [], idempotencyKey: 'restart-audit-' + randomUUID() };
    const launched = await json(await current.request(client + '/audits', { body, cookie: analyst }), 201);
    assert.equal(launched.job.status, 'queued');
    await current.close();
    current = await start(true, namespace);
    await current.db.processNextAudit();
    const { job } = await json(await current.request(client + '/jobs/' + launched.job.id, { cookie: analyst }), 200);
    assert.equal(job.status, 'completed');
    const runs = await json(await current.request(client + '/audits', { cookie: analyst }), 200);
    assert.equal(runs.runs.find((row: { id: string }) => row.id === launched.run.id).results.length, 5);
    const findings = await json(await current.request(client + '/findings', { cookie: analyst }), 200);
    assert.ok(findings.findings.length > 0);
    const generated = await json(await current.request(client + '/reports', {
      cookie: admin, body: { auditRunId: launched.run.id, title: 'PostgreSQL acceptance report' },
    }), 201);
    const download = client + '/reports/' + generated.report.id + '/download?format=markdown';
    assert.equal((await current.request(download, { cookie: viewer })).status, 403);
    const firstDownload = await current.request(download, { cookie: admin });
    assert.equal(firstDownload.status, 200);
    const contents = await firstDownload.text();
    assert.match(contents, /PostgreSQL acceptance report/);
    await current.close();
    current = await start(true, namespace);
    const afterRestart = await current.request(download, { cookie: admin });
    assert.equal(afterRestart.status, 200);
    assert.equal(await afterRestart.text(), contents);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Security: logout revocation survives restart and rejected mutations roll back all fields', async () => {
  const namespace = 'test-security-' + randomUUID();
  let current = await start(true, namespace);
  try {
    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const client = '/clients/client-velox';
    const before = await json(await current.request(client + '/findings', { cookie: admin }), 200);
    const finding = before.findings[0];
    const rejected = await current.request(client + '/findings/' + finding.id, {
      method: 'PATCH', cookie: admin,
      body: { expectedRowVersion: finding.rowVersion, status: 'dismissed', assigneeId: 'user-omar', resolutionNote: 'x', note: '' },
    });
    assert.equal(rejected.status, 400);
    const after = await json(await current.request(client + '/findings', { cookie: admin }), 200);
    assert.deepEqual(after.findings.find((row: { id: string }) => row.id === finding.id), finding);
    assert.equal((await current.request('/auth/logout', { cookie: admin, body: {} })).status, 200);
    await current.close();
    current = await start(true, namespace);
    assert.equal((await current.request('/workspaces', { cookie: admin })).status, 401);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Security: repeated credential guessing receives 429 without disclosing account existence', async () => {
  const namespace = 'test-rate-' + randomUUID();
  const current = await start(false, namespace);
  try {
    for (let index = 0; index < 12; index++) {
      const response = await current.request('/auth/login', { body: { email: 'unknown@example.invalid', password: 'wrong-passcode' } });
      assert.equal(response.status, 401);
      assert.equal((await response.json()).error.code, 'INVALID_CREDENTIALS');
    }
    const blocked = await current.request('/auth/login', { body: { email: 'different@example.invalid', password: 'wrong-passcode' } });
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Security: invalid CSV rejection history persists without changing active revisions', async () => {
  const namespace = 'test-rejection-' + randomUUID();
  const current = await start(true, namespace);
  try {
    const cookie = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const before = await json(await current.request('/clients/client-velox/data', { cookie }), 200);
    const response = await current.request('/clients/client-velox/imports', {
      cookie,
      body: {
        rawCsv: 'date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks\n2026-12-06,412-889-1024,CMP-BAD,Test,USD,-1,10,1',
        fileName: 'rejected.csv', type: 'campaign_csv', sourceAccountId: 'act-velox-gads',
        dateConvention: 'click_date', sourceTimezone: 'America/New_York', idempotencyKey: 'rejected-regression',
      },
    });
    const rejected = await json(response, 422);
    const after = await json(await current.request('/clients/client-velox/data', { cookie }), 200);
    assert.equal(after.revisions.find((row: { id: string }) => row.id === rejected.revision.id)?.status, 'rejected');
    assert.deepEqual(after.revisions.filter((row: { status: string }) => row.status === 'active'), before.revisions.filter((row: { status: string }) => row.status === 'active'));
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Portal: isolated registration, reviewed activation, published-only reports, suspension and stable references', async () => {
  const namespace = 'test-portal-' + randomUUID();
  let current = await start(true, namespace);
  try {
    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const create = (email: string) => current.request('/auth/register-client', {
      body: { name: 'Portal Test', company: 'Test Company', email, password: randomUUID(), planId: 'audit' },
    });
    const firstResponse = await create('first@example.invalid');
    const firstCookie = session(firstResponse);
    const first = await json(firstResponse, 200);
    const secondCookie = session(await create('second@example.invalid'));
    assert.equal(first.user.accountType, 'client');
    const forbidden = await current.request('/auth/register-client', {
      body: { name: 'Bad Role', company: 'Bad Company', email: 'bad@example.invalid', password: randomUUID(), role: 'workspace_admin' },
    });
    assert.equal(forbidden.status, 400);
    const portal = await json(await current.request('/portal', { cookie: firstCookie }), 200);
    const second = await json(await current.request('/portal', { cookie: secondCookie }), 200);
    assert.notEqual(portal.client.id, second.client.id);
    assert.match(portal.client.reference, /^CL-\d{4}-\d{4}$/);
    assert.equal(portal.reports.length, 0);
    assert.equal(portal.profile.status, 'pending');
    // The consultant sees the request on the home table; the new client has no data yet.
    const pending = (await current.db.consultingSummary(admin))?.find((entry) => entry.clientId === portal.client.id);
    assert.equal(pending?.portalStatus, 'pending');
    assert.equal(pending?.dataChecks.hasData, false);
    // Self-registration is logged under the client, not the administrator.
    const { rows: logRows } = await current.db.pool.query('SELECT state FROM "WorkbenchState" WHERE id=$1', [namespace]);
    const created = logRows[0].state.data.activityLog.find((entry: { event: string; clientId: string }) =>
      entry.event === 'client_created' && entry.clientId === portal.client.id);
    assert.equal(created?.actorId, first.user.id);
    assert.deepEqual(portal.accounts.map((account: { label: string }) => account.label).sort(),
      ['Google Ads · Test Company', 'Store orders · Test Company']);
    // The new-brand form may link only clients this user may see.
    assert.equal((await current.db.resolveClientForUser(admin, portal.client.id))?.name, 'Test Company');
    assert.equal(await current.db.resolveClientForUser(firstCookie, portal.client.id), null);
    assert.equal(await current.db.resolveClientForUser(admin, 'client-unknown'), null);
    for (const path of ['/workspaces', '/clients/client-velox/overview', '/workspaces/ws-northstar/settings']) {
      assert.equal((await current.request(path, { cookie: firstCookie })).status, 403);
    }
    assert.equal((await current.request('/auth/demo-signin', { body: { userId: first.user.id } })).status, 404);
    const status = await json(await current.request('/auth/status'), 200);
    assert.ok(!status.demoPersonas.some((row: { id: string }) => row.id === first.user.id));
    assert.equal((await current.request('/portal/imports/preview', { cookie: firstCookie, body: {} })).status, 403);
    const requestPath = '/workspaces/ws-northstar/portal-requests/' + portal.profile.id;
    assert.equal((await current.request(requestPath, { cookie: firstCookie, method: 'PATCH', body: { status: 'approved' } })).status, 403);
    assert.equal((await current.request(requestPath, { cookie: admin, method: 'PATCH', body: { status: 'approved' } })).status, 200);

    const source = portal.accounts[0];
    const upload = {
      rawCsv: 'date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks\n2026-12-06,' + source.externalAccountId + ',PORTAL-CAMPAIGN,Portal,SAR,350,10000,250',
      fileName: 'portal.csv', type: 'campaign_csv', sourceAccountId: source.id,
    };
    assert.equal((await current.request('/portal/imports/preview', { cookie: firstCookie, body: { ...upload, sourceAccountId: 'act-velox-gads' } })).status, 404);
    assert.equal((await current.request('/portal/imports/preview', { cookie: firstCookie, body: { ...upload, clientId: 'client-velox' } })).status, 400);
    const preview = await json(await current.request('/portal/imports/preview', { cookie: firstCookie, body: upload }), 200);
    assert.equal(preview.valid, true);
    await json(await current.request('/portal/imports/commit', { cookie: firstCookie, body: upload }), 201);
    assert.equal((await current.db.consultingSummary(admin))?.find((entry) => entry.clientId === portal.client.id)?.dataChecks.hasData, true);
    const uploaded = await json(await current.request('/portal', { cookie: firstCookie }), 200);
    assert.equal(uploaded.uploads.length, 1);
    assert.equal((await json(await current.request('/portal', { cookie: secondCookie }), 200)).uploads.length, 0);
    assert.equal((await current.request('/portal/plan', { cookie: firstCookie, method: 'PATCH', body: { planId: 'invalid' } })).status, 400);

    // Seed a synthetic report for publication checks. A real report still requires a completed audit.
    const { rows } = await current.db.pool.query('SELECT state FROM "WorkbenchState" WHERE id=$1', [namespace]);
    const state = rows[0].state;
    const original = state.data.reports[0];
    const report = structuredClone(original);
    report.id = 'rep-portal-test';
    report.clientId = portal.client.id;
    report.geminiDraftSummary = 'INTERNAL-SECRET-DRAFT';
    report.snapshotFindings[0].resolutionNote = 'INTERNAL-SECRET-NOTE';
    state.data.reports.push(report);
    await current.db.pool.query('UPDATE "WorkbenchState" SET state=$2 WHERE id=$1', [namespace, state]);
    assert.equal((await json(await current.request('/portal', { cookie: firstCookie }), 200)).reports.length, 0);
    const publication = '/clients/' + portal.client.id + '/reports/' + report.id + '/publication';
    assert.equal((await current.request(publication, { cookie: admin, body: { published: true } })).status, 200);
    const visible = await json(await current.request('/portal', { cookie: firstCookie }), 200);
    assert.equal(visible.reports.length, 1);
    assert.doesNotMatch(JSON.stringify(visible), /INTERNAL-SECRET|geminiDraftSummary|resolutionNote|passwordHash/);
    assert.equal((await json(await current.request('/portal', { cookie: secondCookie }), 200)).reports.length, 0);
    assert.equal((await current.request('/portal/reports/' + report.id + '/download', { cookie: secondCookie })).status, 404);
    const download = await current.request('/portal/reports/' + report.id + '/download', { cookie: firstCookie });
    assert.equal(download.status, 200);
    assert.doesNotMatch(await download.text(), /INTERNAL-SECRET/);
    assert.equal((await current.request(publication, { cookie: firstCookie, body: { published: false } })).status, 403);
    assert.equal((await current.request(publication, { cookie: admin, body: { published: 'true' } })).status, 400);
    assert.equal((await current.request(publication, { cookie: admin, body: { published: false } })).status, 200);
    assert.equal((await json(await current.request('/portal', { cookie: firstCookie }), 200)).reports.length, 0);
    assert.equal((await current.request('/portal/reports/' + report.id + '/download', { cookie: firstCookie })).status, 404);
    assert.equal((await current.request(publication, { cookie: admin, body: { published: true } })).status, 200);

    await current.close();
    current = await start(true, namespace);
    const reopened = await json(await current.request('/portal', { cookie: firstCookie }), 200);
    assert.equal(reopened.client.reference, portal.client.reference);
    assert.equal((await current.request('/clients/' + portal.client.reference + '/overview', { cookie: admin })).status, 200);
    assert.equal((await current.request(requestPath, { cookie: admin, method: 'PATCH', body: { status: 'suspended' } })).status, 200);
    assert.equal((await current.request('/portal', { cookie: firstCookie })).status, 403);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id=$1', [namespace]);
    await current.close();
  }
});

test('Security: credential-path spellings share one rate-limit bucket and download variants cannot skip the export log', async () => {
  const namespace = 'test-paths-' + randomUUID();
  const current = await start(true, namespace);
  try {
    for (const path of ['/auth/login', '/auth/LOGIN', '/auth/login/', '/auth/Login/']) {
      for (let index = 0; index < 3; index++) {
        const response = await current.request(path, { body: { email: 'unknown@example.invalid', password: 'wrong-passcode' } });
        assert.notEqual(response.status, 429, path);
      }
    }
    assert.equal((await current.request('/auth/login', { body: { email: 'unknown@example.invalid', password: 'wrong-passcode' } })).status, 429);
    assert.equal((await current.request('/auth/LOGIN/', { body: { email: 'unknown@example.invalid', password: 'wrong-passcode' } })).status, 429);

    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const exports = async () => (await current.db.pool.query(
      `SELECT count(*)::int AS n FROM "WorkbenchState" s, jsonb_array_elements(s.state->'data'->'activityLog') e
       WHERE s.id = $1 AND e->>'event' = 'report_exported'`, [namespace])).rows[0].n as number;
    const before = await exports();
    const download = '/clients/client-velox/reports/rep-velox-init/download';
    for (const variant of [download + '/', download.replace('download', 'DOWNLOAD')]) {
      assert.equal((await current.request(variant, { cookie: admin })).status, 404, variant);
    }
    assert.equal(await exports(), before);
    assert.equal((await current.request(download, { cookie: admin })).status, 200);
    assert.equal(await exports(), before + 1);
  } finally {
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Gemini draft summary runs outside the database lock and still saves the draft', async () => {
  const namespace = 'test-gemini-' + randomUUID();
  const env = { ...process.env };
  const realFetch = globalThis.fetch;
  let providerCalls = 0;
  let release!: () => void;
  const released = new Promise<void>((resolve) => { release = resolve; });
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes('generativelanguage.googleapis.com')) return realFetch(input, init);
    providerCalls++;
    await released;
    const text = JSON.stringify({ summaryText: 'Synthetic draft summary.', citedFindingIds: [] });
    return new Response(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  Object.assign(process.env, { PMCAS_ENABLE_GEMINI_SUMMARY: 'true', PMCAS_GEMINI_MODEL: 'synthetic-test-model', GEMINI_API_KEY: 'synthetic-test-key' });
  const current = await start(true, namespace);
  try {
    const draftPath = '/clients/client-velox/reports/rep-velox-init/draft-summary';
    const viewer = session(await current.request('/auth/demo-signin', { body: { userId: 'user-elena' } }));
    assert.equal((await current.request(draftPath, { cookie: viewer, body: {} })).status, 403);
    assert.equal(providerCalls, 0, 'unauthorized requests must not reach the provider');

    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const pending = current.request(draftPath, { cookie: admin, body: {} });
    for (let wait = 0; providerCalls === 0 && wait < 100; wait++) await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(providerCalls, 1);

    // While the provider call is outstanding, another write must still commit promptly.
    const write = current.request('/auth/demo-signin', { body: { userId: 'user-omar' } });
    const outcome = await Promise.race([write.then((response) => response.status), new Promise((resolve) => setTimeout(() => resolve('blocked'), 2000))]);
    assert.equal(outcome, 200);

    release();
    const drafted = await json(await pending, 200);
    assert.equal(drafted.report.geminiDraftSummary, 'Synthetic draft summary.');
    assert.equal(drafted.report.geminiApproved, false);
    const stored = await current.db.pool.query(
      `SELECT r->>'geminiDraftSummary' AS summary FROM "WorkbenchState" s, jsonb_array_elements(s.state->'data'->'reports') r
       WHERE s.id = $1 AND r->>'id' = 'rep-velox-init'`, [namespace]);
    assert.equal(stored.rows[0].summary, 'Synthetic draft summary.');
  } finally {
    release();
    globalThis.fetch = realFetch;
    process.env = env;
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});

test('Consulting: session resolver for /consulting pages and summary limited to authorized clients', async () => {
  const namespace = 'test-consulting-' + randomUUID();
  const brandId = 'test-brand-' + randomUUID();
  const current = await start(true, namespace);
  try {
    const admin = session(await current.request('/auth/demo-signin', { body: { userId: 'user-nadia' } }));
    const analyst = session(await current.request('/auth/demo-signin', { body: { userId: 'user-omar' } }));
    assert.equal(await current.db.resolveSessionUser(undefined), null);
    assert.equal(await current.db.resolveSessionUser('pmcas_demo_session=forged'), null);
    assert.equal((await current.db.resolveSessionUser(admin))?.id, 'user-nadia');
    assert.equal(await current.db.consultingSummary(undefined), null);

    // Linked through the owner-workspace id; the demo id must still resolve to it.
    await current.db.pool.query(
      `INSERT INTO "Brand" (id, name, "workbenchClientId", "updatedAt") VALUES ($1, 'Test brand', 'sample-client-velox', CURRENT_TIMESTAMP)`,
      [brandId],
    );
    const forAdmin = await current.db.consultingSummary(admin);
    const velox = forAdmin?.find((entry) => entry.clientId === 'client-velox');
    assert.equal(velox?.brandId, brandId);
    assert.equal(velox?.latestAudit, null);
    assert.ok((velox?.dataChecks.openFindings ?? 0) > 0);
    assert.ok(forAdmin?.some((entry) => entry.clientId === 'client-lumen'));

    const forAnalyst = await current.db.consultingSummary(analyst);
    assert.ok(forAnalyst?.every((entry) => entry.clientId !== 'client-lumen'), 'analyst must not see unauthorized clients');
  } finally {
    await current.db.pool.query('DELETE FROM "Brand" WHERE id = $1', [brandId]);
    await current.db.pool.query('DELETE FROM "WorkbenchState" WHERE id = $1', [namespace]);
    await current.close();
  }
});
