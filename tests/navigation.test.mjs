import test from 'node:test';
import assert from 'node:assert/strict';

const { NAV_GROUPS, activeNavItemId, navBreadcrumb, resolveNavHref } = await import('../branding/navigation.ts');
const { workbenchClientIdCandidates } = await import('../lib/brands/workbench-link.ts');
const { CONSULTING_BASE_PATH, withBasePath } = await import('../lib/routing.ts');

test('one navigation map: every item has a unique id and both labels', () => {
  const ids = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      assert.ok(item.label.ar && item.label.en, item.id);
      assert.equal(Boolean(item.consulting), item.href.startsWith(CONSULTING_BASE_PATH + '/'), item.id);
    }
  }
});

test('active item and breadcrumb follow the path across both halves of the system', () => {
  assert.equal(activeNavItemId('/workspaces'), 'clients');
  assert.equal(activeNavItemId('/clients/sample-client-velox/audits'), 'client-audits');
  assert.equal(activeNavItemId('/consulting'), 'consulting-dashboard');
  assert.equal(activeNavItemId('/consulting/audits/abc'), 'consulting-audits');
  assert.equal(activeNavItemId('/consulting/audits/abc/summary'), 'consulting-reviews');
  assert.equal(activeNavItemId('/consulting/audits/abc/report'), 'consulting-reports');
  assert.equal(activeNavItemId('/consulting/brands/by-client/x'), 'consulting-brands');
  assert.equal(activeNavItemId('/portal'), null);
  assert.deepEqual(navBreadcrumb('/clients/x/findings', 'ar'), { group: 'أداء العميل', page: 'نتائج الفحص' });
  assert.deepEqual(navBreadcrumb('/consulting/findings', 'ar'), { group: 'التدقيق الاستشاري', page: 'النتائج' });
  assert.equal(navBreadcrumb('/sign-in', 'en'), null);
});

test('client and workspace placeholders resolve, and stay disabled until known', () => {
  const overview = NAV_GROUPS.flatMap((group) => group.items).find((item) => item.id === 'client-overview');
  assert.equal(resolveNavHref(overview, { client: null }), null);
  assert.equal(resolveNavHref(overview, { client: 'a b' }), '/clients/a%20b/overview');
  assert.equal(withBasePath('/exports'), '/consulting/exports');
});

test('sample client ids in demo and owner workspaces resolve to the same brand link', () => {
  assert.deepEqual(workbenchClientIdCandidates('client-velox'), ['client-velox', 'sample-client-velox']);
  assert.deepEqual(workbenchClientIdCandidates('sample-client-velox'), ['sample-client-velox', 'client-velox']);
  assert.deepEqual(workbenchClientIdCandidates('cl_123'), ['cl_123']);
});

test('the client to link a new brand to is read only from a well-formed internal header', async () => {
  const { parseClientToLink } = await import('../lib/brands/workbench-link.ts');
  const header = encodeURIComponent(JSON.stringify({ id: 'client-1', name: 'متجر', currency: 'SAR', channels: ['Google Ads', 3] }));
  assert.deepEqual(parseClientToLink(header), { id: 'client-1', name: 'متجر', currency: 'SAR', channels: ['Google Ads'] });
  assert.equal(parseClientToLink(null), null);
  assert.equal(parseClientToLink('%E0%A4%A'), null);
  assert.equal(parseClientToLink(encodeURIComponent(JSON.stringify({ name: 'x' }))), null);
});

test('displayed scores never cross a risk threshold, and metric values accept % and thousands separators', async () => {
  const { toDisplayScore, getRiskLevelFromScore } = await import('../lib/scoring/index.ts');
  const { normalizeMetricNumber } = await import('../lib/audits/manual-workflow-validation.ts');
  for (const score of [39.76, 59.999, 79.5, 80, 0, 100]) {
    assert.equal(getRiskLevelFromScore(toDisplayScore(score)), getRiskLevelFromScore(score), String(score));
  }
  assert.equal(normalizeMetricNumber('-23.7%'), '-23.7');
  assert.equal(normalizeMetricNumber('1,250'), '1250');
  assert.equal(normalizeMetricNumber(null), null);
});
