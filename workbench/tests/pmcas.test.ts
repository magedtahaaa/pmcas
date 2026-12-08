import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createPmcasApp } from '../src/server/app.ts';
import { escapeCsvCell } from '../src/shared/csv.ts';
import { computeOverviewMetrics } from '../src/shared/metrics.ts';

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const { app } = createPmcasApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind test server');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function signInAs(baseUrl: string, userId: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/demo-signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { token: string };
  return body.token;
}

test('AC-01: Tenant isolation denies unauthorized client requests (Omar -> Lumen = 403)', async () => {
  await withServer(async (baseUrl) => {
    const omarToken = await signInAs(baseUrl, 'user-omar');

    const veloxRes = await fetch(`${baseUrl}/api/clients/client-velox/overview`, {
      headers: { Authorization: `Bearer ${omarToken}` },
    });
    assert.equal(veloxRes.status, 200);

    for (const endpoint of [
      '/api/clients/client-lumen/overview',
      '/api/clients/client-lumen/data',
      '/api/clients/client-lumen/findings',
      '/api/clients/client-lumen/reports',
      '/api/workspaces/ws-northstar/settings',
    ]) {
      const denied = await fetch(`${baseUrl}${endpoint}`, {
        headers: { Authorization: `Bearer ${omarToken}` },
      });
      assert.equal(denied.status, 403, `Expected 403 on ${endpoint}`);
    }
  });
});

test('AC-05 & AC-06: §8 Exact numeric fixture (Spend 500, Clicks 100, Plat 20, Val 1500, Indep 25) & Lumen attribution mismatch', async () => {
  await withServer(async (baseUrl) => {
    const nadiaToken = await signInAs(baseUrl, 'user-nadia');

    // Exact §8 fixture on Velox CMP-102 during 2026-11-08..2026-11-14
    const res = await fetch(
      `${baseUrl}/api/clients/client-velox/overview?periodStart=2026-11-08&periodEnd=2026-11-14&campaignId=CMP-102`,
      { headers: { Authorization: `Bearer ${nadiaToken}` } }
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as any;
    assert.equal(body.summary.spend.value, 500);
    assert.equal(body.summary.clicks.value, 100);
    assert.equal(body.summary.cpc.value, 5);
    assert.equal(body.summary.platformConversions.value, 20);
    assert.equal(body.summary.platformConversionValue.value, 1500);
    assert.equal(body.summary.cpa.value, 25);
    assert.equal(body.summary.conversionRate.value, 20);
    assert.equal(body.summary.roas.value, 3);
    assert.equal(body.summary.independentConversions.value, 25);
    assert.equal(body.summary.discrepancyPct.value, -20);
    assert.equal(body.summary.discrepancySignedCount, -5);

    // Check AUD-03 on Lumen yields insufficient_evidence due to click_date 7d vs conversion_date 30d
    const lumenAudits = await fetch(`${baseUrl}/api/clients/client-lumen/audits`, {
      headers: { Authorization: `Bearer ${nadiaToken}` },
    });
    const lumenData = (await lumenAudits.json()) as any;
    const aud03 = lumenData.runs[0].results.find((r: any) => r.ruleId === 'AUD-03');
    assert.equal(aud03.status, 'insufficient_evidence');
  });
});

test('AC-05 edge cases: Zero denominator and mixed currency return unavailable with reasons', () => {
  const zeroRes = computeOverviewMetrics({
    periodStart: '2026-11-08',
    periodEnd: '2026-11-08',
    campaignFacts: [
      {
        id: '1',
        revisionId: 'r1',
        clientId: 'c1',
        sourceAccountId: 'a1',
        campaignId: 'CMP-Z',
        campaignName: 'Zero Click',
        date: '2026-11-08',
        currency: 'USD',
        spend: 100,
        impressions: 0,
        clicks: 0,
      },
    ],
    conversionFacts: [],
    sourceAccounts: [],
    definitions: [],
    selectedDefinitionId: 'd1',
    comparisonDefinitionId: null,
  });
  assert.equal(zeroRes.summary.cpc.available, false);
  assert.equal(zeroRes.summary.ctr.available, false);
  assert.equal(zeroRes.summary.cpa.available, false);

  const mixedRes = computeOverviewMetrics({
    periodStart: '2026-11-08',
    periodEnd: '2026-11-08',
    campaignFacts: [
      {
        id: '1',
        revisionId: 'r1',
        clientId: 'c1',
        sourceAccountId: 'a1',
        campaignId: 'CMP-1',
        campaignName: 'USD Camp',
        date: '2026-11-08',
        currency: 'USD',
        spend: 100,
        impressions: 1000,
        clicks: 10,
      },
      {
        id: '2',
        revisionId: 'r1',
        clientId: 'c1',
        sourceAccountId: 'a1',
        campaignId: 'CMP-2',
        campaignName: 'EUR Camp',
        date: '2026-11-08',
        currency: 'EUR',
        spend: 100,
        impressions: 1000,
        clicks: 10,
      },
    ],
    conversionFacts: [],
    sourceAccounts: [],
    definitions: [],
    selectedDefinitionId: 'd1',
    comparisonDefinitionId: null,
    fxConfigured: false,
  });
  assert.equal(mixedRes.summary.spend.available, false);
  assert.deepEqual(mixedRes.summary.mixedCurrencies.sort(), ['EUR', 'USD']);
});

test('AC-02, AC-03, AC-04 & AC-08: CSV validation, idempotent replay, replacement revision & historical report immutability', async () => {
  await withServer(async (baseUrl) => {
    const omarToken = await signInAs(baseUrl, 'user-omar');

    // Read initial snapshot report metrics before replacement
    const beforeRepRes = await fetch(`${baseUrl}/api/clients/client-velox/reports`, {
      headers: { Authorization: `Bearer ${omarToken}` },
    });
    const beforeRep = (await beforeRepRes.json()) as any;
    const origReport = beforeRep.reports.find((r: any) => r.id === 'rep-velox-init');
    const origSpend = origReport.snapshotMetrics.spend.value;

    // 1. Invalid duplicate-grain CSV returns 422 and keeps active revisions intact (AC-03)
    const invalidCsv = `date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks
2026-11-14,412-889-1024,CMP-102,Search — Performance Running,USD,75.00,1000,15
2026-11-14,412-889-1024,CMP-102,Search — Performance Running,USD,75.00,1000,15`;
    const invalidRes = await fetch(`${baseUrl}/api/clients/client-velox/imports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
      body: JSON.stringify({
        rawCsv: invalidCsv,
        fileName: 'dup.csv',
        type: 'campaign_csv',
        sourceAccountId: 'act-velox-gads',
        dateConvention: 'click_date',
        sourceTimezone: 'America/New_York',
        idempotencyKey: 'test-dup-1',
      }),
    });
    assert.equal(invalidRes.status, 422);
    const invalidBody = (await invalidRes.json()) as any;
    assert.equal(invalidBody.revision.status, 'rejected');
    assert.equal(invalidBody.revision.errors[0].code, 'DUPLICATE_GRAIN');

    // 2. Valid replacement for Meta Ads Nov 01..Nov 14 supersedes rev-velox-meta-nov (AC-02, AC-04)
    const validMetaCsv = [
      'date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks',
      ...Array.from({ length: 14 }, (_, i) => {
        const day = String(i + 1).padStart(2, '0');
        return `2026-11-${day},act_884102991,CMP-104,Paid Social — Winter Launch,USD,50.00,4000,40`;
      }),
    ].join('\n');

    const commitRes1 = await fetch(`${baseUrl}/api/clients/client-velox/imports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
      body: JSON.stringify({
        rawCsv: validMetaCsv,
        fileName: 'meta_full_nov01_14.csv',
        type: 'campaign_csv',
        sourceAccountId: 'act-velox-meta',
        dateConvention: 'click_date',
        sourceTimezone: 'America/New_York',
        idempotencyKey: 'test-meta-replace-1',
      }),
    });
    assert.equal(commitRes1.status, 201);
    const body1 = (await commitRes1.json()) as any;
    assert.equal(body1.revision.status, 'active');
    assert.equal(body1.revision.replacesRevisionId, 'rev-velox-meta-nov');

    // Identical retry with different idempotencyKey still returns same revision (AC-03 / AC-08)
    const commitRes2 = await fetch(`${baseUrl}/api/clients/client-velox/imports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
      body: JSON.stringify({
        rawCsv: validMetaCsv,
        fileName: 'meta_full_nov01_14.csv',
        type: 'campaign_csv',
        sourceAccountId: 'act-velox-meta',
        dateConvention: 'click_date',
        sourceTimezone: 'America/New_York',
        idempotencyKey: 'test-meta-replace-2',
      }),
    });
    const body2 = (await commitRes2.json()) as any;
    assert.equal(body2.idempotentReplay, true);
    assert.equal(body2.revision.id, body1.revision.id);

    // Historical snapshot report still reproduces prior spend (AC-04)
    const afterRepRes = await fetch(`${baseUrl}/api/clients/client-velox/reports`, {
      headers: { Authorization: `Bearer ${omarToken}` },
    });
    const afterRep = (await afterRepRes.json()) as any;
    const afterOrig = afterRep.reports.find((r: any) => r.id === 'rep-velox-init');
    assert.equal(afterOrig.snapshotMetrics.spend.value, origSpend);
  });
});

test('AC-07: Deterministic re-audit attaches evidence without duplication & optimistic concurrency rejects stale version', async () => {
  await withServer(async (baseUrl) => {
    const omarToken = await signInAs(baseUrl, 'user-omar');

    const fndBeforeRes = await fetch(`${baseUrl}/api/clients/client-velox/findings`, {
      headers: { Authorization: `Bearer ${omarToken}` },
    });
    const fndBefore = ((await fndBeforeRes.json()) as any).findings;
    const countBefore = fndBefore.length;
    const targetFinding = fndBefore.find((f: any) => f.ruleId === 'AUD-03');

    // Run identical audit again
    const runRes = await fetch(`${baseUrl}/api/clients/client-velox/audits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
      body: JSON.stringify({
        periodStart: '2026-11-08',
        periodEnd: '2026-11-14',
        definitionId: 'def-velox-platform-purchase',
        comparisonDefinitionId: 'def-velox-backend-order',
        scopeAccountIds: ['act-velox-gads', 'act-velox-meta', 'act-velox-orders'],
      }),
    });
    assert.equal(runRes.status, 201);

    const fndAfterRes = await fetch(`${baseUrl}/api/clients/client-velox/findings`, {
      headers: { Authorization: `Bearer ${omarToken}` },
    });
    const fndAfter = ((await fndAfterRes.json()) as any).findings;
    assert.equal(fndAfter.length, countBefore, 'Should not duplicate active findings');

    const updatedTarget = fndAfter.find((f: any) => f.id === targetFinding.id);
    assert.equal(updatedTarget.evidence.length, targetFinding.evidence.length + 1);

    // Verification without rationale fails with 400
    const badVerify = await fetch(
      `${baseUrl}/api/clients/client-velox/findings/${targetFinding.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
        body: JSON.stringify({
          expectedRowVersion: updatedTarget.rowVersion,
          status: 'verified',
        }),
      }
    );
    assert.equal(badVerify.status, 400);

    // Valid update increments rowVersion, stale version returns 409 Conflict
    const goodUpdate = await fetch(
      `${baseUrl}/api/clients/client-velox/findings/${targetFinding.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
        body: JSON.stringify({
          expectedRowVersion: updatedTarget.rowVersion,
          status: 'verified',
          verificationRationale: 'Confirmed tag dedup fix against checkout order ledger.',
        }),
      }
    );
    assert.equal(goodUpdate.status, 200);

    const staleUpdate = await fetch(
      `${baseUrl}/api/clients/client-velox/findings/${targetFinding.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${omarToken}` },
        body: JSON.stringify({
          expectedRowVersion: updatedTarget.rowVersion, // stale!
          status: 'open',
          note: 'Reopening with stale version',
        }),
      }
    );
    assert.equal(staleUpdate.status, 409);
  });
});

test('AC-09 & AC-12: Export permission enforcement & CSV formula injection escaping', async () => {
  await withServer(async (baseUrl) => {
    const elenaToken = await signInAs(baseUrl, 'user-elena'); // viewer with canExport: false
    const omarToken = await signInAs(baseUrl, 'user-omar'); // analyst with canExport: true

    const denied = await fetch(
      `${baseUrl}/api/clients/client-velox/reports/rep-velox-init/download?format=markdown`,
      { headers: { Authorization: `Bearer ${elenaToken}` } }
    );
    assert.equal(denied.status, 403);

    const allowed = await fetch(
      `${baseUrl}/api/clients/client-velox/reports/rep-velox-init/download?format=markdown`,
      { headers: { Authorization: `Bearer ${omarToken}` } }
    );
    assert.equal(allowed.status, 200);
    const mdText = await allowed.text();
    assert.ok(mdText.includes('ركض للمستلزمات الرياضية'));
    assert.ok(mdText.includes('AUD-03'));

    // Formula escaping check (§11)
    assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
    assert.equal(escapeCsvCell('+1234'), "'+1234");
    assert.equal(escapeCsvCell('-100'), "'-100");
    assert.equal(escapeCsvCell('@SUM(A1)'), "'@SUM(A1)");
  });
});
