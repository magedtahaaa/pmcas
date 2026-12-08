import test from 'node:test';
import assert from 'node:assert/strict';

// Modules below import the Prisma client transitively; it never connects in these tests.
process.env.DATABASE_URL ??= 'postgresql://pmcas-test@127.0.0.1:1/unused';

const { buildClientReportDocument, selectClientVisibleItems } = await import('../lib/reports/client-document.ts');

const sections = [
  { id: 's1', name: 'Measurement & Data Audit', sectionKey: 'MEASUREMENT_DATA_AUDIT', description: '', weight: 1, criteria: [{ id: 'c1', weight: 1 }] },
  { id: 's2', name: 'Funnel Leakage Audit', sectionKey: 'FUNNEL_LEAKAGE_AUDIT', description: '', weight: 1, criteria: [{ id: 'c2', weight: 1 }] },
];

const finding = (id, status, severity = 'HIGH') => ({
  id, status, severity, confidence: 'HIGH', sectionKey: 'MEASUREMENT_DATA_AUDIT', title: 'Finding ' + id,
  description: 'Description ' + id, evidence: 'Evidence ' + id, businessImpact: 'Impact ' + id,
  relatedMetricName: null, relatedMetricValue: null,
});
const recommendation = (id, findingId, status) => ({
  id, findingId, status, priority: 'HIGH', title: 'Recommendation ' + id, rationale: 'Why ' + id,
  expectedImpact: 'Gain ' + id, suggestedOwner: 'MEDIA_BUYER', effort: 2, finding: { id: findingId, title: 'Finding ' + findingId },
});
const experiment = (id, recommendationId, status = 'PLANNED') => ({
  id, recommendationId, status, priorityScore: 6, impact: 4, confidenceScore: 4, hypothesis: 'If ' + id,
  proposedChange: 'Change ' + id, problemObserved: 'Problem ' + id, primaryMetric: 'CPA', funnelStage: 'Retargeting',
  owner: 'MEDIA_BUYER', deadline: null,
});

function record() {
  return {
    id: 'audit-1', title: 'Conversion audit', scalingReadiness: null, brand: { id: 'b1', name: 'Khutwa' },
    template: { sections },
    responses: [{ criteriaId: 'c1', score0To5: 3, confidence: 'HIGH' }, { criteriaId: 'c2', score0To5: 2, confidence: 'MEDIUM' }],
    findings: [finding('f1', 'ACCEPTED', 'CRITICAL'), finding('f2', 'EDITED'), finding('f3', 'DRAFT'), finding('f4', 'DISMISSED')],
    recommendations: [
      recommendation('r1', 'f1', 'ACCEPTED'), recommendation('r2', 'f2', 'DRAFT'),
      recommendation('r3', 'f3', 'ACCEPTED'), recommendation('r4', 'f1', 'DISMISSED'),
    ],
    experiments: [experiment('e1', 'r1'), experiment('e2', 'r2'), experiment('e3', 'r1', 'REJECTED'), experiment('e4', null)],
  };
}

test('client visibility keeps accepted work only and counts held-back drafts', () => {
  const { audit, heldBack } = selectClientVisibleItems(record());
  assert.deepEqual(audit.findings.map((item) => item.id), ['f1', 'f2']);
  // r2 is a draft, r3 hangs off a draft finding, r4 is dismissed.
  assert.deepEqual(audit.recommendations.map((item) => item.id), ['r1']);
  // e2 follows a hidden recommendation, e3 is rejected, e4 stands alone.
  assert.deepEqual(audit.experiments.map((item) => item.id), ['e1', 'e4']);
  assert.deepEqual(heldBack, { draftFindings: 1, draftRecommendations: 1 });
});

test('client document is frozen content without drafts, dismissed items or consultant notes', () => {
  const source = record();
  source.responses[0].notes = 'INTERNAL CONSULTANT NOTE';
  const document = buildClientReportDocument(source, {
    locale: 'en', reference: 'CR-2026-0001', version: 2, issuedAt: new Date('2026-12-08T10:00:00Z'),
  });
  const text = JSON.stringify(document);
  assert.equal(document.kind, 'consulting');
  assert.equal(document.reference, 'CR-2026-0001');
  assert.equal(document.version, 2);
  assert.equal(document.clientName, 'Khutwa');
  for (const hidden of ['Finding f3', 'Finding f4', 'Recommendation r2', 'Recommendation r3', 'Recommendation r4', 'Change e2', 'Change e3', 'INTERNAL CONSULTANT NOTE']) {
    assert.ok(!text.includes(hidden), hidden + ' must not reach the client');
  }
  const [findings, recommendations, experiments] = document.sections;
  assert.deepEqual(findings.items.map((item) => item.title), ['Finding f1', 'Finding f2']);
  assert.deepEqual(recommendations.items.map((item) => item.title), ['Recommendation r1']);
  assert.equal(experiments.items.length, 2);
  assert.equal(document.scoreTable.rows.length, 2);
  assert.equal(document.scoreTable.rows[0].score, 60);
  assert.match(document.disclaimer, /directional/);
});

test('client document translates labels and keeps numbers in order for Arabic', () => {
  const document = buildClientReportDocument(record(), {
    locale: 'ar', reference: 'CR-2026-0001', version: 1, issuedAt: new Date('2026-12-08T10:00:00Z'),
  });
  assert.equal(document.title, 'تقرير التدقيق الاستشاري');
  assert.equal(document.labels.poweredBy, 'Powered by PMCAS');
  assert.equal(document.tiles[0].label, 'الدرجة الكلية');
  assert.ok(document.tiles[0].value.startsWith('⁦'), 'score is isolated for right-to-left text');
  assert.equal(document.sections[0].items[0].tags[1].label, 'ثقة عالية');
});
