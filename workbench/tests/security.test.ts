import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import http from 'node:http';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { createPmcasApp } from '../src/server/app.ts';
import { PmcasStore } from '../src/server/store.ts';
import { createSeedData } from '../src/server/seedData.ts';
import { localHttpSecurity } from '../src/server/httpSecurity.ts';
import { buildCsvDocument } from '../src/shared/csv.ts';

async function harness() {
  const store = new PmcasStore(createSeedData(), { durable: true, demoMode: true, secret: randomBytes(32) });
  const app = express();
  app.disable('x-powered-by');
  let port = 0;
  app.use((req, res, next) => localHttpSecurity(port, true)(req, res, next));
  app.use(createPmcasApp(store).app);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = (server.address() as { port: number }).port;
  const request = (path: string, options: RequestInit = {}) => fetch('http://127.0.0.1:' + port + '/api' + path, options);
  const login = async (id: string) => {
    const response = await request('/auth/demo-signin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: id }),
    });
    assert.equal(response.status, 200);
    const cookie = response.headers.get('set-cookie')!.split(';')[0];
    assert.match(response.headers.get('set-cookie')!, /HttpOnly/);
    assert.match(response.headers.get('set-cookie')!, /SameSite=Strict/);
    return cookie;
  };
  const spoofHost = () => new Promise<number>((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/health', headers: { Host: 'evil.example' } },
      (response) => { response.resume(); resolve(response.statusCode!); });
    req.on('error', reject);
  });
  return { store, request, login, spoofHost, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}

test('Host spoofing, cross-origin CSRF, form posts, malformed JSON and oversized bodies are denied', async () => {
  const h = await harness();
  try {
    assert.equal(await h.spoofHost(), 403);
    assert.equal((await h.request('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' })).status, 403);
    assert.equal((await h.request('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'x=y' })).status, 415);
    assert.equal((await h.request('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken' })).status, 400);
    assert.equal((await h.request('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: 'a'.repeat(6 * 1024 * 1024) }) })).status, 413);
    const response = await h.request('/health');
    assert.match(response.headers.get('content-security-policy')!, /frame-ancestors 'none'/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-powered-by'), null);
  } finally { await h.close(); }
});

test('Unauthenticated, forged and replayed logged-out sessions fail closed', async () => {
  const h = await harness();
  try {
    assert.equal((await h.request('/workspaces')).status, 401);
    assert.equal((await h.request('/workspaces', { headers: { Cookie: 'pmcas_demo_session=forged.signature' } })).status, 401);
    const cookie = await h.login('user-nadia');
    assert.equal((await h.request('/workspaces', { headers: { Cookie: cookie } })).status, 200);
    assert.equal((await h.request('/auth/logout', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: '{}' })).status, 200);
    assert.equal((await h.request('/workspaces', { headers: { Cookie: cookie } })).status, 401);
  } finally { await h.close(); }
});

test('Signed malformed claims, expiration, signature tampering and password changes invalidate tokens', () => {
  const key = randomBytes(32);
  const store = new PmcasStore(createSeedData(), { durable: true, demoMode: true, secret: key });
  const sign = (claims: unknown) => {
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    return payload + '.' + createHmac('sha256', key).update(payload).digest('base64url');
  };
  const now = Math.floor(Date.now() / 1000);
  for (const claims of [null, {}, { userId: 'user-nadia', email: 'x' }, { userId: 'user-nadia', email: 'x', iat: now - 10, exp: now - 1 }, { userId: 'user-nadia', email: 'x', iat: now, exp: now + 999999 }]) {
    assert.equal(store.verifySessionToken(sign(claims)), null);
  }
  const token = store.issueSessionToken(store.getUserById('user-nadia')!);
  assert.ok(store.verifySessionToken(token));
  assert.equal(store.verifySessionToken(token + 'x'), null);
  store.data.users[0].passwordHash = store.hashPassword('a different test credential');
  assert.equal(store.verifySessionToken(token), null);
});

test('IDOR matrix rejects foreign clients, revisions, findings, jobs and reports across read and write routes', async () => {
  const h = await harness();
  try {
    const cookie = await h.login('user-omar');
    const foreign = '/clients/client-lumen';
    for (const path of ['/overview', '/data', '/audits', '/findings', '/reports', '/jobs/unknown', '/imports/unknown/errors.csv', '/reports/rep-lumen-init/download']) {
      assert.equal((await h.request(foreign + path, { headers: { Cookie: cookie } })).status, 403, path);
    }
    for (const [path, body] of [
      ['/audits', { periodStart: '2026-11-08', periodEnd: '2026-11-14', definitionId: 'anything' }],
      ['/reports', { auditRunId: 'anything' }],
    ] as const) {
      assert.equal((await h.request(foreign + path, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).status, 403);
    }
    const res = await h.request('/workspaces/ws-northstar/settings', { headers: { Cookie: cookie } });
    assert.equal(res.status, 403);
    assert.doesNotMatch(await res.text(), /passwordHash|signingKey|stack/);
  } finally { await h.close(); }
});

test('Viewer writes and ungranted exports are denied, including explicit summary approvals', async () => {
  const h = await harness();
  try {
    const cookie = await h.login('user-elena');
    const headers = { Cookie: cookie, 'Content-Type': 'application/json' };
    for (const [path, body] of [
      ['/clients/client-velox/reports', { auditRunId: 'run-velox-init' }],
      ['/clients/client-velox/reports/rep-velox-init/approve-summary', { approved: true }],
    ] as const) assert.equal((await h.request(path, { method: 'POST', headers, body: JSON.stringify(body) })).status, 403);
    assert.equal((await h.request('/clients/client-velox/reports/rep-velox-init/download', { headers })).status, 403);
  } finally { await h.close(); }
});

test('Workspace admins cannot edit foreign source accounts or demote the final administrator', () => {
  const store = new PmcasStore();
  store.data.clients.find((client) => client.id === 'client-lumen')!.workspaceId = 'foreign';
  assert.throws(() => store.updateSourceAccountStatus({
    userId: 'user-nadia', workspaceId: 'ws-northstar', accountId: 'act-lumen-gads',
    status: 'disconnected', correlationId: 'security-test',
  }), /not found/);
  const owner = store.data.memberships.find((membership) => membership.userId === 'user-nadia' && membership.clientId === null)!;
  assert.throws(() => store.updateMembership({
    userId: 'user-nadia', workspaceId: owner.workspaceId, membershipId: owner.id,
    role: 'viewer', canExport: false, correlationId: 'security-test',
  }), /at least one/);
  assert.equal(owner.role, 'workspace_admin');
});

test('Impossible dates, excessive ranges and foreign overview scopes are rejected', () => {
  const store = new PmcasStore();
  for (const [periodStart, periodEnd] of [['2026-02-30', '2026-03-05'], ['2026-11-14', '2026-11-08'], ['1900-01-01', '2100-01-01'], ['bad', 'bad']]) {
    assert.throws(() => store.getClientOverview({ userId: 'user-nadia', clientId: 'client-velox', periodStart, periodEnd }), /valid date/);
  }
  assert.throws(() => store.getClientOverview({ userId: 'user-nadia', clientId: 'client-velox', definitionId: 'def-lumen-ga4-purchase' }), /this client/);
});

test('Formula payloads are neutralized and SQL injection strings cannot select another tenant', async () => {
  const csv = buildCsvDocument(['value'], [['=1+1'], ['+cmd'], ['@SUM(A1)'], ['\t=HYPERLINK("https://evil.example")'], ['normal']]);
  assert.doesNotMatch(csv, /(?:^|\n)[=+@]/);
  const h = await harness();
  try {
    const cookie = await h.login('user-omar');
    const res = await h.request('/clients/' + encodeURIComponent("' OR 1=1 --") + '/data', { headers: { Cookie: cookie } });
    assert.equal(res.status, 403);
    assert.doesNotMatch(await res.text(), /passwordHash|PostgreSQL|SELECT|stack/);
  } finally { await h.close(); }
});

test('Mixed-account CSV rows retain their own source and do not create false zero-conversion campaigns', () => {
  const store = new PmcasStore();
  const accounts = store.data.sourceAccounts.filter((account) => account.clientId === 'client-velox');
  const media = accounts.find((account) => account.mode === 'campaign_media')!;
  const orders = accounts.find((account) => account.mode === 'independent_conversion')!;
  const definitions = store.data.conversionDefinitions.filter((definition) => definition.clientId === 'client-velox');
  const primary = definitions.find((definition) => definition.origin === 'ad_platform')!;
  const comparison = definitions.find((definition) => definition.origin === 'independent_analytics')!;
  const rawCsv = [
    'date,source_account_id,campaign_id,event_key,conversions,conversion_value,currency,attribution_window',
    `2026-12-06,${media.externalAccountId},CMP-101,${primary.sourceEventKey},3,600,USD,${primary.attributionWindow}`,
    `2026-12-06,${orders.externalAccountId},CMP-101,${comparison.sourceEventKey},4,800,USD,${comparison.attributionWindow}`,
  ].join('\n');
  const result = store.commitCsvImport({
    userId: 'user-nadia', clientId: 'client-velox', rawCsv, fileName: 'mixed-test.csv',
    type: 'conversion_csv', sourceAccountId: orders.id,
    mapping: { dateConvention: 'click_date', sourceTimezone: 'America/New_York' },
    idempotencyKey: 'mixed-source-regression', correlationId: 'security-test',
  });
  assert.equal(result.revision.status, 'active');
  const rows = store.data.conversionFacts.filter((fact) => fact.revisionId === result.revision.id);
  assert.equal(rows.find((fact) => fact.definitionId === primary.id)!.sourceAccountId, media.id);
  assert.equal(rows.find((fact) => fact.definitionId === comparison.id)!.sourceAccountId, orders.id);
  store.commitCsvImport({
    userId: 'user-nadia', clientId: 'client-velox', fileName: 'campaign-test.csv',
    rawCsv: `date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks\n2026-12-06,${media.externalAccountId},CMP-101,Test,USD,100,1000,20`,
    type: 'campaign_csv', sourceAccountId: media.id,
    mapping: { dateConvention: 'click_date', sourceTimezone: 'America/New_York' },
    idempotencyKey: 'mixed-source-campaign', correlationId: 'security-test',
  });
  const overview = store.getClientOverview({
    userId: 'user-nadia', clientId: 'client-velox', periodStart: '2026-12-06', periodEnd: '2026-12-06',
    definitionId: primary.id, comparisonDefinitionId: comparison.id,
  });
  assert.equal(overview.summary.platformConversions.value, 3);
  assert.equal(overview.campaigns[0].platformConversions, 3);
  store.commitCsvImport({
    userId: 'user-nadia', clientId: 'client-velox', rawCsv, fileName: 'alternate-anchor.csv',
    type: 'conversion_csv', sourceAccountId: media.id,
    mapping: { dateConvention: 'click_date', sourceTimezone: 'America/New_York' },
    idempotencyKey: 'mixed-source-other-anchor', correlationId: 'security-test',
  });
  const repeated = store.getClientOverview({
    userId: 'user-nadia', clientId: 'client-velox', periodStart: '2026-12-06', periodEnd: '2026-12-06',
    definitionId: primary.id, comparisonDefinitionId: comparison.id,
  });
  assert.equal(repeated.summary.platformConversions.value, 3);
});

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Tokens whose last signature character differs only in bits a lenient base64url decode ignores. */
function signatureAliases(token: string): string[] {
  const last = BASE64URL.indexOf(token.slice(-1));
  const group = last - (last % 4);
  return [0, 1, 2, 3].map((offset) => BASE64URL[group + offset])
    .filter((char) => char !== token.slice(-1))
    .map((char) => token.slice(0, -1) + char);
}

test('Non-canonical signature encodings are rejected, so a logged-out session cannot be revived', async () => {
  const store = new PmcasStore(createSeedData(), { durable: true, demoMode: true, secret: randomBytes(32) });
  const token = store.issueSessionToken(store.getUserById('user-nadia')!);
  assert.ok(store.verifySessionToken(token));
  const aliases = signatureAliases(token);
  assert.equal(aliases.length, 3);
  for (const alias of aliases) assert.equal(store.verifySessionToken(alias), null, alias.slice(-1));

  const h = await harness();
  try {
    const cookie = await h.login('user-nadia');
    assert.equal((await h.request('/auth/logout', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: '{}' })).status, 200);
    const [name, value] = cookie.split('=');
    for (const alias of [value, ...signatureAliases(value)]) {
      assert.equal((await h.request('/workspaces', { headers: { Cookie: name + '=' + alias } })).status, 401, alias.slice(-1));
    }
  } finally { await h.close(); }
});

test('Revocation also matches the session ID, independent of the token string', () => {
  const store = new PmcasStore(createSeedData(), { durable: true, demoMode: true, secret: randomBytes(32) });
  const token = store.issueSessionToken(store.getUserById('user-nadia')!);
  store.revokeSessionToken(token);
  const entry = store.data.revokedSessions!.at(-1)!;
  assert.match(entry.sessionId!, /^[0-9a-f-]{36}$/);
  entry.digest = 'different-digest';
  assert.equal(store.verifySessionToken(token), null);
});

test('API routes match exact, case-sensitive paths only', async () => {
  const h = await harness();
  try {
    const cookie = await h.login('user-nadia');
    const json = { Cookie: cookie, 'Content-Type': 'application/json' };
    for (const path of ['/auth/LOGIN', '/auth/login/', '/auth/Claim-Admin']) {
      assert.equal((await h.request(path, { method: 'POST', headers: json, body: JSON.stringify({ email: 'x@y.z', password: 'wrong-passcode' }) })).status, 404, path);
    }
    for (const path of ['/clients/client-velox/reports/rep-velox-init/download/', '/clients/client-velox/reports/rep-velox-init/DOWNLOAD', '/portal/', '/Workspaces']) {
      assert.equal((await h.request(path, { headers: { Cookie: cookie } })).status, 404, path);
    }
    assert.equal((await h.request('/clients/client-velox/reports/rep-velox-init/download', { headers: { Cookie: cookie } })).status, 200);
  } finally { await h.close(); }
});

test('Rule configuration changes are limited to clients in the administered workspace', () => {
  const store = new PmcasStore();
  store.data.clients.find((client) => client.id === 'client-lumen')!.workspaceId = 'foreign';
  const before = store.data.ruleConfigs.length;
  const thresholds = {
    aud02SpendFloor: 999999, aud03DiscrepancyPctThreshold: 20, aud03MinComparisonConversions: 20,
    aud04RequireCampaignAttribution: true, aud05EfficiencyVariancePctThreshold: 25, aud05MinConversionsPerPeriod: 10,
  };
  for (const clientId of ['client-lumen', 'client-does-not-exist']) {
    assert.throws(() => store.updateRuleConfig({
      userId: 'user-nadia', workspaceId: 'ws-northstar', clientId, ...thresholds, correlationId: 'security-test',
    }), /Choose a client in this workspace/, clientId);
  }
  assert.equal(store.data.ruleConfigs.length, before);
  const created = store.updateRuleConfig({
    userId: 'user-nadia', workspaceId: 'ws-northstar', clientId: 'client-velox', ...thresholds, correlationId: 'security-test',
  });
  assert.equal(created.clientId, 'client-velox');
});

test('A hosted origin is trusted exactly, and the first administrator needs the setup code', async () => {
  const { parsePublicOrigin } = await import('../src/server/httpSecurity.ts');
  assert.throws(() => parsePublicOrigin('https://pmcas.example.com/app'));
  const origin = parsePublicOrigin('https://pmcas.example.com')!;
  const store = new PmcasStore(createSeedData(), { durable: true, demoMode: false, secret: randomBytes(32) });
  const app = express();
  app.use(localHttpSecurity(0, true, origin));
  app.use(createPmcasApp(store).app);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as { port: number }).port;
  const send = (path: string, body: unknown, headers: Record<string, string>) => new Promise<{ status: number; body: string; hsts?: string }>((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, path, method: 'POST', headers: {
      Host: 'pmcas.example.com', 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload), ...headers,
    } }, (response) => {
      let text = '';
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => resolve({ status: response.statusCode!, body: text, hsts: response.headers['strict-transport-security'] as string | undefined }));
    });
    req.on('error', reject);
    req.end(payload);
  });
  const previous = process.env.PMCAS_SETUP_TOKEN;
  process.env.PMCAS_SETUP_TOKEN = 'operator-setup-code-123';
  try {
    const claim = { password: 'a-long-passcode-1', email: 'owner@example.com', name: 'Owner' };
    assert.equal((await send('/api/auth/claim-admin', claim, { Origin: 'http://pmcas.example.com' })).status, 403, 'http origin is not the https origin');
    const noCode = await send('/api/auth/claim-admin', claim, { Origin: 'https://pmcas.example.com' });
    assert.equal(noCode.status, 403);
    assert.match(noCode.body, /SETUP_TOKEN_INVALID/);
    assert.equal(noCode.hsts, 'max-age=31536000');
    const ok = await send('/api/auth/claim-admin', { ...claim, setupToken: 'operator-setup-code-123' }, { Origin: 'https://pmcas.example.com' });
    assert.equal(ok.status, 200, ok.body);
  } finally {
    if (previous === undefined) delete process.env.PMCAS_SETUP_TOKEN; else process.env.PMCAS_SETUP_TOKEN = previous;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Report branding is admin-only, refuses SVG and oversized logos, and data-check documents hide internal fields', async () => {
  const h = await harness();
  try {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const png = 'data:image/png;base64,' + Buffer.concat([pngHeader, Buffer.alloc(64)]).toString('base64');
    const svgBytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const put = (cookie: string, branding: unknown) => h.request('/workspaces/ws-northstar/report-branding', {
      method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ branding }),
    });
    const analyst = await h.login('user-omar');
    assert.equal((await put(analyst, { partnerName: 'Test Partner', logoDataUrl: png })).status, 403);
    const admin = await h.login('user-nadia');
    for (const logo of [
      'data:image/svg+xml;base64,' + svgBytes.toString('base64'),
      'data:image/png;base64,' + svgBytes.toString('base64'),
      'data:image/png;base64,' + Buffer.concat([pngHeader, Buffer.alloc(301 * 1024)]).toString('base64'),
      'https://example.invalid/logo.png',
    ]) assert.equal((await put(admin, { partnerName: 'Test Partner', logoDataUrl: logo })).status, 400, logo.slice(0, 30));
    assert.equal(h.store.reportBrandingForClient('client-velox'), null);
    assert.equal((await put(admin, { partnerName: 'Test Partner', logoDataUrl: png })).status, 200);
    assert.deepEqual(h.store.reportBrandingForClient('client-velox'), { partnerName: 'Test Partner', logoDataUrl: png });

    const documentPath = '/clients/client-velox/reports/rep-velox-init/document';
    const response = await h.request(documentPath, { headers: { Cookie: analyst } });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.document.kind, 'data-check');
    assert.equal(payload.branding.partnerName, 'Test Partner');
    assert.doesNotMatch(JSON.stringify(payload), /resolutionNote|assignee|revisionIds|geminiDraftSummary|passwordHash/);
    assert.equal((await h.request('/clients/client-lumen/reports/rep-lumen-init/document', { headers: { Cookie: analyst } })).status, 403);
    assert.equal((await h.request(documentPath, { headers: { Cookie: await h.login('user-samir') } })).status, 403);

    assert.equal((await put(admin, null)).status, 200);
    assert.equal(h.store.reportBrandingForClient('client-velox'), null);
  } finally { await h.close(); }
});
