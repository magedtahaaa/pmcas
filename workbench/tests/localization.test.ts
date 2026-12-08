import test from 'node:test';
import assert from 'node:assert/strict';
import { setTranslationLocale, translate } from '../src/client/localize.ts';
import { defaultPeriod } from '../src/client/period.ts';
import { describeActivity, describeFindingNote } from '../src/client/activity.ts';

test('Arabic labels, interpolated metrics and English switching preserve technical values', () => {
  setTranslationLocale('ar');
  assert.equal(translate('Create Client'), 'إنشاء العميل');
  assert.equal(translate('Scope: 2026-11-08 to 2026-11-14'), 'النطاق 2026-11-08 إلى 2026-11-14');
  assert.equal(translate('sample-client-velox'), 'sample-client-velox');
  assert.equal(translate(0), 0);
  assert.equal(translate('owner@example.com'), 'owner@example.com');
  setTranslationLocale('en');
  assert.equal(translate('Create Client'), 'Create Client');
});

test('Imported sample clients open on a populated period', () => {
  assert.deepEqual(defaultPeriod('sample-client-velox'), { start: '2026-11-08', end: '2026-11-14' });
  assert.deepEqual(defaultPeriod('sample-client-lumen'), { start: '2026-11-08', end: '2026-11-14' });
});

test('Translation keeps numeric thresholds and technical CSV headers intact', () => {
  setTranslationLocale('ar');
  assert.equal(translate('10 conversions').includes('1صفر'), false);
  assert.ok(translate('10 conversions').includes('10'));
});


test('Presentation references remain stable, scoped and unique after new records', async () => {
  const { ensureReferences, decorateReferences } = await import('../src/server/references.ts');
  const { createSeedData } = await import('../src/server/seedData.ts');
  const data = createSeedData();
  const before = { ...ensureReferences(data) };
  data.clients.push({ ...data.clients[0], id: 'client-reference-new' });
  const book = ensureReferences(data);
  assert.equal(new Set(Object.values(book)).size, Object.keys(book).length);
  for (const [id, code] of Object.entries(before)) assert.equal(book[id], code);
  const exposed = decorateReferences({ details: 'Client client-reference-new completed.' }, book) as { _references: Record<string, string> };
  assert.deepEqual(exposed._references, { 'client-reference-new': book['client-reference-new'] });
});

test('Activity lines read as whole Arabic sentences and keep file names and references as stored', () => {
  setTranslationLocale('ar');
  assert.equal(describeActivity('Client registration submitted for administrative review.'), 'أرسل العميل طلب تسجيل، وهو بانتظار مراجعة الإدارة.');
  assert.equal(describeActivity('Portal account status set to approved.'), 'تغيّرت حالة حساب العميل في البوابة إلى: معتمد.');
  const committed = describeActivity('Committed rawabi-platform-conversions.csv (28 rows, 2026-11-24..2026-12-07) as rev-1.');
  assert.ok(committed.includes('rawabi-platform-conversions.csv'), committed);
  assert.ok(!/[A-Za-z]{4,} [A-Za-z]{4,}/.test(committed.replace('rawabi-platform-conversions.csv', '')), committed);
  assert.equal(describeFindingNote('Opened automatically from audit run run-1.'), 'انفتحت تلقائيًا من الفحص run-1.');
  assert.equal(describeFindingNote('Checked with the store team.'), 'Checked with the store team.');
  assert.ok(translate('Requires >= 10 conversions in both current').includes('تحويلات'));
  setTranslationLocale('en');
  assert.equal(describeActivity('Portal account status set to approved.'), 'Portal account status set to approved.');
});

test('the client report download is complete, formatted, translated and free of internal notes', async () => {
  const { buildClientReportLines } = await import('../src/server/clientReport.ts');
  const { translateForLocale, collectUserText } = await import('../src/client/localize.ts');
  const metric = (value: number | null) => ({ value, available: value !== null, unavailableReason: null });
  const report = {
    title: 'Store review', periodStart: '2026-11-24', periodEnd: '2026-12-07', currency: 'SAR',
    assumptions: ['Audit snapshot bound to immutable dataset revisions: rev-INTERNAL.', 'Deterministic rule-set v1 evaluated on 2026-12-07T22:32:52.843Z.'],
    geminiDraftSummary: 'INTERNAL-DRAFT',
    snapshotMetrics: {
      spend: metric(6012), impressions: metric(48210), clicks: metric(1530), ctr: metric(3.1736), cpc: metric(3.93),
      platformConversions: metric(90), cpa: metric(66.8), roas: metric(null), independentConversions: metric(118),
      discrepancyPct: metric(-23.73),
    },
    snapshotRuleResults: [{ ruleName: 'Conversion Discrepancy', status: 'fail', observedValue: '-23.73%',
      reason: 'Platform and independent conversions differ.', recommendation: 'Review conversion tracking.' }],
    snapshotFindings: [{ title: 'Conversion Discrepancy', severity: 'high', status: 'in_progress',
      assigneeName: 'INTERNAL-ASSIGNEE', resolutionNote: 'INTERNAL-NOTE' }],
  } as never;
  const text = buildClientReportLines(report, { name: 'متجر روابي', reportingTimezone: 'Asia/Riyadh' }).join('\n');
  assert.match(text, /evaluated on 2026-12-08\./);
  assert.match(text, /Spend: 6,012\.00 SAR/);
  assert.match(text, /Impressions: 48,210/);
  assert.match(text, /ROAS: Unavailable/);
  assert.match(text, /Recommended next step: Review conversion tracking\./);
  assert.doesNotMatch(text, /INTERNAL/);
  const arabic = translateForLocale(text, 'ar', ['متجر روابي', 'Store review', ...collectUserText(report)]);
  assert.match(arabic, /أهم المؤشرات/);
  assert.match(arabic, /الإنفاق: 6,012\.00 SAR/);
  assert.match(arabic, /^Store review$/m);
});

test('Arabic data-check documents keep amounts and English metric labels in reading order', async () => {
  const { buildDataCheckDocument } = await import('../src/server/reportDocument.ts');
  const { createSeedData } = await import('../src/server/seedData.ts');
  const data = createSeedData();
  const report = data.reports[0];
  const client = data.clients.find((entry) => entry.id === report.clientId)!;
  const ar = buildDataCheckDocument(report, client, { locale: 'ar', reference: 'RP-TEST' });
  assert.equal(ar.locale, 'ar');
  assert.match(ar.summary[0], /\u2067CTR: \u2066[\d.,]+%\u2069\u2069/);
  for (const item of ar.sections[0].items) {
    for (const field of item.fields ?? []) {
      assert.doesNotMatch(field.value.replace(/\u2066[^\u2069]*\u2069/g, ''), /\d SAR|\d%/, field.value);
    }
  }
  const en = buildDataCheckDocument(report, client, { locale: 'en', reference: 'RP-TEST' });
  assert.doesNotMatch(JSON.stringify(en), /[\u2066\u2067\u2069]/);
});
