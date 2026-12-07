import test from 'node:test';
import assert from 'node:assert/strict';

// Modules below import the Prisma client transitively; it never connects in these tests.
process.env.DATABASE_URL ??= 'postgresql://pmcas-test@127.0.0.1:1/unused';

const { calculateAuditScoreFromRecords, getPersistedAuditScore } = await import('../lib/scoring/index.ts');
const { buildAuditReportModel } = await import('../lib/reports/audit-report.ts');
const { getScalingReadiness } = await import('../lib/reports/readiness.ts');
const { calculatePriorityScore } = await import('../lib/prioritization/index.ts');
const { parseExperimentFormData } = await import('../lib/experiments/validation.ts');
const { parseCreateExperimentFormData } = await import('../lib/audits/manual-workflow-validation.ts');
const { buildCsv } = await import('../lib/export/csv.ts');
const { decimalToNumber, stripXmlInvalidCharacters } = await import('../lib/export/cell-values.ts');
const { buildDataRowXml } = await import('../lib/export/workbook.ts');

const sections = [
  { id: 's1', name: 'Measurement', weight: 2, criteria: [{ id: 'c1', weight: 1 }, { id: 'c2', weight: 1 }] },
  { id: 's2', name: 'Funnel', weight: 1, criteria: [{ id: 'c3', weight: 1 }, { id: 'c4', weight: 1 }] },
];

function reportRecord({ responses, storedScore = 43, findings = [], recommendations = [], experiments = [] }) {
  return {
    id: 'audit-1', title: 'Audit', overallScore: storedScore, overallRisk: 'RISK_AREA', overallConfidence: 'MEDIUM',
    scalingReadiness: null, summary: null, brand: { id: 'b', name: 'Brand' },
    template: { sections: sections.map((section, index) => ({ ...section, sectionKey: `KEY_${index}`, description: '' })) },
    responses, findings, recommendations, experiments,
  };
}

const response = (criteriaId, score0To5, confidence = 'HIGH') => ({ criteriaId, score0To5, confidence });

test('overall score always comes from current responses, never a stale stored value', () => {
  const responses = [response('c1', 1), response('c2', 2), response('c3', 3)];
  const computed = calculateAuditScoreFromRecords(sections, responses);
  const report = buildAuditReportModel(reportRecord({ responses, storedScore: 43 }));
  assert.equal(report.overallScore, computed.overallScore);
  assert.notEqual(Math.round(report.overallScore), 43);

  const unscored = buildAuditReportModel(reportRecord({ responses: [], storedScore: 43 }));
  assert.equal(unscored.overallScore, null, 'no fallback to the stored cache');

  assert.deepEqual(getPersistedAuditScore(calculateAuditScoreFromRecords(sections, [])),
    { overallScore: null, overallRisk: null, overallConfidence: 'LOW' });
  assert.equal(getPersistedAuditScore(computed).overallScore, Math.round(computed.overallScore * 100) / 100);
});

test('dismissed and rejected items are not counted as active report items', () => {
  const report = buildAuditReportModel(reportRecord({
    responses: [response('c1', 4)],
    findings: [
      { id: 'f1', status: 'ACCEPTED', severity: 'HIGH' },
      { id: 'f2', status: 'DISMISSED', severity: 'CRITICAL' },
    ],
    recommendations: [
      { id: 'r1', status: 'ACCEPTED', priority: 'HIGH' },
      { id: 'r2', status: 'DISMISSED', priority: 'CRITICAL' },
    ],
    experiments: [
      { id: 'e1', status: 'PLANNED', priorityScore: 5, impact: 4, confidenceScore: 3 },
      { id: 'e2', status: 'REJECTED', priorityScore: 9, impact: 5, confidenceScore: 5 },
    ],
  }));
  assert.deepEqual(report.criticalOrHighFindings.map((f) => f.id), ['f1']);
  assert.deepEqual(report.topRecommendations.map((r) => r.id), ['r1']);
  assert.deepEqual(report.experimentPreview.map((e) => e.id), ['e1']);
  assert.equal(report.excludedItemCount, 3);
  assert.match(report.executiveSummary.at(-1), /1 critical\/high findings, 1 recommendations, and 1 experiments/);
  assert.match(report.executiveSummary.at(-1), /3 dismissed or rejected item\(s\) excluded/);
});

test('Ready to Scale requires coverage and confidence, and explains itself', () => {
  const base = { overallRiskLevel: 'STRONG', overallScore: 90, overallConfidence: 'HIGH', scalingReadiness: null };
  assert.equal(getScalingReadiness({ ...base, completionPercentage: 20 }).label, 'Readiness Not Assessed');
  const partial = getScalingReadiness({ ...base, completionPercentage: 60 });
  assert.equal(partial.label, 'Ready With Caution');
  assert.match(partial.reason, /60%/);
  assert.equal(getScalingReadiness({ ...base, completionPercentage: 90, overallConfidence: 'LOW' }).label, 'Ready With Caution');
  assert.equal(getScalingReadiness({ ...base, completionPercentage: 90 }).label, 'Ready to Scale');
  assert.equal(getScalingReadiness({ ...base, overallRiskLevel: 'CRITICAL_GAP', overallScore: 20, completionPercentage: 10 }).label, 'Scaling Blocked');
  const consultant = getScalingReadiness({ ...base, completionPercentage: 10, scalingReadiness: 'Not ready to scale' });
  assert.equal(consultant.source, 'consultant');
  assert.equal(consultant.variant, 'danger');
});

function experimentForm(extra = {}) {
  const form = new FormData();
  const values = {
    recommendationId: 'rec-1', funnelStage: 'Checkout', problemObserved: 'p', evidence: 'e', hypothesis: 'h',
    proposedChange: 'c', primaryMetric: 'CVR', impact: '5', confidenceScore: '4', effort: '3',
    owner: 'MARKETING_MANAGER', status: 'BACKLOG', ...extra,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

test('experiment priority is Impact + Confidence − Effort; ease no longer counts', () => {
  assert.equal(calculatePriorityScore({ impact: 5, confidence: 4, effort: 3 }), 6);
  for (const parse of [parseExperimentFormData, parseCreateExperimentFormData]) {
    const parsed = parse(experimentForm({ ease: '5' }));
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.priorityScore, 6);
    assert.equal(parsed.data.ease, 3, 'legacy column stores the complement of effort');
    assert.equal(parse(experimentForm()).success, true, 'the form no longer needs ease');
  }
});

test('CSV keeps negative numbers numeric and strips control characters', () => {
  const csv = buildCsv({
    columns: [{ key: 'metric', header: 'metric' }, { key: 'text', header: 'text' }, { key: 'formula', header: 'formula' }],
    rows: [{ metric: '-12.5', text: 'a\u0007b\u0000c', formula: '\u0001=HYPERLINK("x")' }],
  });
  const [metric, text, formula] = csv.split('\r\n')[1].split(',');
  assert.equal(metric, '"-12.5"');
  assert.equal(text, '"abc"');
  assert.equal(formula.startsWith('"\t='), true, 'a hidden control character cannot smuggle a formula');
  assert.equal(decimalToNumber({ toString: () => '-3.25' }), -3.25);
  assert.equal(decimalToNumber(null), '');
});

test('XLSX cells drop XML-invalid characters and keep numeric scores as numbers', () => {
  assert.equal(stripXmlInvalidCharacters('ok\u0000\u000B￾text\uD800'), 'oktext');
  const columns = [
    { key: 'priorityScore', header: 'Priority Score' },
    { key: 'confidenceScore', header: 'Confidence Score' },
    { key: 'value', header: 'Related Metric Value' },
    { key: 'note', header: 'Notes' },
  ];
  const xml = buildDataRowXml({ priorityScore: -2, confidenceScore: 4, value: -12.5, note: 'bad\u0000char' }, columns, 8, false);
  assert.match(xml, /<c r="A8" s="\d+"><v>-2<\/v><\/c>/);
  assert.match(xml, /<c r="B8" s="\d+"><v>4<\/v><\/c>/);
  assert.match(xml, /<c r="C8" s="\d+"><v>-12.5<\/v><\/c>/);
  assert.match(xml, /badchar/);
  assert.doesNotMatch(xml, /\u0000/);
});
