import test from 'node:test';
import assert from 'node:assert/strict';
import { setTranslationLocale, translate } from '../src/client/localize.ts';
import { defaultPeriod } from '../src/client/period.ts';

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
