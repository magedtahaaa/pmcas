import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAuditRules } from '../src/shared/auditEngine.ts';
import { validateAndParseCsv } from '../src/shared/csv.ts';
import { computeOverviewMetrics } from '../src/shared/metrics.ts';
import { describeTimezoneMismatch } from '../src/shared/timezones.ts';
import type {
  CampaignDailyFact, Client, ConversionDailyFact, ConversionDefinition, DatasetRevision, RuleConfig, SourceAccount,
} from '../src/shared/types.ts';

// Synthetic fixtures. Semantics under test: a blank campaign_id row on the platform side is the
// account-level total (never added on top of campaign rows); on the independent side it is the
// unattributed remainder (added to attributed rows).

const DAY = '2026-11-10';
let seq = 0;
const id = (prefix: string) => `${prefix}-${++seq}`;

const client: Client = {
  id: 'client-t', workspaceId: 'ws-t', name: 'Test Client', reportingTimezone: 'Asia/Riyadh',
  reportingCurrency: 'USD', active: true, expectedDailyCadence: true, fxConfigured: false,
};

function account(accountId: string, mode: SourceAccount['mode'] = 'campaign_media'): SourceAccount {
  return {
    id: accountId, clientId: client.id, provider: mode === 'campaign_media' ? 'google_ads' : 'backend_orders',
    externalAccountId: 'EXT-' + accountId, label: 'Account ' + accountId, timezone: client.reportingTimezone,
    currency: 'USD', status: 'csv_manual', mode, lastSyncedAt: null,
  };
}

function definition(defId: string, origin: ConversionDefinition['origin'], window = '7d_click_1d_view'): ConversionDefinition {
  return {
    id: defId, clientId: client.id, canonicalName: defId, sourceEventKey: defId + '_event', countSemantics: 'all_conversions',
    creditDateConvention: 'click_date', origin, attributionWindow: window, version: 1, active: true,
  };
}

function spend(accountId: string, campaignId: string, amount: number, date = DAY): CampaignDailyFact {
  return {
    id: id('cf'), revisionId: 'rev-camp', clientId: client.id, sourceAccountId: accountId, campaignId,
    campaignName: 'Campaign ' + campaignId, date, currency: 'USD', spend: amount, impressions: 1000, clicks: 100,
  };
}

function conv(accountId: string, campaignId: string | null, defId: string, conversions: number,
  value: number | null = null, extra: Partial<ConversionDailyFact> = {}): ConversionDailyFact {
  return {
    id: id('cv'), revisionId: 'rev-conv', clientId: client.id, sourceAccountId: accountId, campaignId,
    eventKey: defId + '_event', definitionId: defId, date: DAY, conversions, conversionValue: value,
    currency: 'USD', attributionWindow: '7d_click_1d_view', creditDateConvention: 'click_date', ...extra,
  };
}

const platform = definition('def-platform', 'ad_platform');
const backend = definition('def-backend', 'independent_analytics');
const otherDef = definition('def-other', 'ad_platform');

function overview(campaignFacts: CampaignDailyFact[], conversionFacts: ConversionDailyFact[], comparison: string | null = null) {
  return computeOverviewMetrics({
    periodStart: DAY, periodEnd: DAY, campaignFacts, conversionFacts,
    sourceAccounts: [account('a'), account('b'), account('orders', 'independent_conversion')],
    definitions: [platform, backend, otherDef], selectedDefinitionId: platform.id, comparisonDefinitionId: comparison,
  });
}

const ruleConfig: RuleConfig = {
  id: 'rc-t', clientId: client.id, version: 1, aud01ExpectedCadenceDays: 7, aud02SpendFloor: 200,
  aud03DiscrepancyPctThreshold: 20, aud03MinComparisonConversions: 1, aud04RequireCampaignAttribution: true,
  aud05EfficiencyVariancePctThreshold: 25, aud05MinConversionsPerPeriod: 10, updatedAt: '2026-11-01T00:00:00Z',
};

function revision(revId: string, sourceAccountId: string, sourceTimezone: string): DatasetRevision {
  return {
    id: revId, clientId: client.id, uploadedBy: 'user-t', type: 'campaign_csv', sourceAccountId, fileHash: revId,
    fileName: revId + '.csv', mappingVersion: 1, dateConvention: 'click_date', sourceTimezone, periodStart: DAY,
    periodEnd: DAY, status: 'active', replacesRevisionId: null, rowCount: 1, createdAt: '2026-11-11T00:00:00Z', errors: [],
  };
}

function audit(campaignFacts: CampaignDailyFact[], conversionFacts: ConversionDailyFact[], options: {
  config?: Partial<RuleConfig>; scope?: string[]; revisions?: DatasetRevision[];
} = {}) {
  const accounts = [account('a'), account('b'), account('orders', 'independent_conversion')];
  return evaluateAuditRules({
    runId: 'run-t', client, periodStart: DAY, periodEnd: DAY, definitionId: platform.id,
    comparisonDefinitionId: backend.id, scopeAccountIds: options.scope ?? accounts.map((a) => a.id),
    revisionIds: (options.revisions ?? []).map((r) => r.id), ruleConfig: { ...ruleConfig, ...options.config },
    sourceAccounts: accounts, definitions: [platform, backend], revisions: options.revisions ?? [],
    campaignFacts, conversionFacts, evaluatedAt: '2026-11-11T00:00:00Z',
  });
}

test('Platform conversions choose campaign or account-total rows per account, not once for the whole scope', () => {
  const result = overview(
    [spend('a', 'CMP-A', 100), spend('b', 'CMP-B', 100)],
    [conv('a', 'CMP-A', platform.id, 5, 50), conv('b', null, platform.id, 5, 50)],
  );
  assert.equal(result.summary.platformConversions.value, 10);
  assert.equal(result.summary.cpa.value, 20);
  assert.equal(result.summary.roas.value, 0.5);
  assert.equal(result.summary.aggregateOnlyConversionCount, 0, 'no account-level rows were excluded');
  assert.equal(result.dailySeries[0].platformConversions, 10, 'daily chart matches the summary');
});

test('Within one account, campaign rows win over the account total, and the excluded total is reported', () => {
  const result = overview([spend('a', 'CMP-A', 100)], [conv('a', 'CMP-A', platform.id, 4), conv('a', null, platform.id, 10)]);
  assert.equal(result.summary.platformConversions.value, 4);
  assert.equal(result.summary.aggregateOnlyConversionCount, 10);
  assert.equal(result.dailySeries[0].platformConversions, 4);
});

test('Independent blank-campaign rows stay an unattributed remainder that is added', () => {
  const result = overview(
    [spend('a', 'CMP-A', 100)],
    [conv('a', 'CMP-A', platform.id, 4), conv('orders', 'CMP-A', backend.id, 44), conv('orders', null, backend.id, 3)],
    backend.id,
  );
  assert.equal(result.summary.independentConversions.value, 47);
});

test('ROAS and conversion value are unavailable when only excluded rows carry value', () => {
  const result = overview([spend('a', 'CMP-A', 100)], [conv('a', 'CMP-A', platform.id, 4, null), conv('a', null, platform.id, 10, 900)]);
  assert.equal(result.summary.roas.available, false);
  assert.equal(result.summary.roas.value, null);
  assert.equal(result.summary.platformConversionValue.available, false);
});

test('Currencies from definitions outside the selection do not block spend or CPA', () => {
  const result = overview(
    [spend('a', 'CMP-A', 100)],
    [conv('a', 'CMP-A', platform.id, 5), conv('a', 'CMP-A', otherDef.id, 2, 10, { currency: 'EUR' })],
  );
  assert.deepEqual(result.summary.mixedCurrencies, ['USD']);
  assert.equal(result.summary.spend.value, 100);
  assert.equal(result.summary.cpa.value, 20);
  const mixed = overview(
    [spend('a', 'CMP-A', 100)],
    [conv('a', 'CMP-A', platform.id, 5, 10, { currency: 'EUR' })],
  );
  assert.equal(mixed.summary.spend.available, false, 'a selected definition in another currency still blocks totals');
});

test('Conversion rows must use the attribution window and credit date of their definition', () => {
  const header = 'date,source_account_id,campaign_id,event_key,conversions,conversion_value,currency,attribution_window';
  const parse = (rows: string[], dateConvention: 'click_date' | 'conversion_date' = 'click_date') => validateAndParseCsv({
    rawCsv: [header, ...rows].join('\n'), type: 'conversion_csv', clientId: client.id, sourceAccountId: 'a',
    mapping: { dateConvention, sourceTimezone: client.reportingTimezone },
    definitionByEventKey: { [platform.sourceEventKey]: platform.id },
    definitionsById: { [platform.id]: platform },
    allowedExternalAccountIds: ['EXT-a'], sourceAccountIdsByExternalId: { 'EXT-a': 'a' },
  });
  const mixedWindows = parse([
    `${DAY},EXT-a,CMP-A,${platform.sourceEventKey},10,,USD,7d_click_1d_view`,
    `${DAY},EXT-a,CMP-A,${platform.sourceEventKey},4,,USD,1d_view`,
  ]);
  assert.equal(mixedWindows.valid, false);
  assert.deepEqual(mixedWindows.errors.map((e) => [e.line, e.code]), [[3, 'ATTRIBUTION_WINDOW_MISMATCH']]);

  const wrongDate = parse([`${DAY},EXT-a,CMP-A,${platform.sourceEventKey},10,,USD,7d_click_1d_view`], 'conversion_date');
  assert.deepEqual(wrongDate.errors.map((e) => e.code), ['CREDIT_DATE_MISMATCH']);

  const ok = parse([`${DAY},EXT-a,CMP-A,${platform.sourceEventKey},10,,USD,7d_click_1d_view`]);
  assert.equal(ok.valid, true);
});

test('AUD-02 does not flag campaigns whose account reports platform conversions only as an account total', () => {
  const onlyTotals = audit([spend('a', 'CMP-A', 300)], [conv('a', null, platform.id, 12), conv('orders', 'CMP-A', backend.id, 12)]);
  const aud02 = onlyTotals.find((r) => r.ruleId === 'AUD-02')!;
  assert.equal(aud02.status, 'insufficient_evidence');
  assert.match(aud02.reason, /account-level/);

  const mixed = audit(
    [spend('a', 'CMP-A', 300), spend('b', 'CMP-B', 300)],
    [conv('a', null, platform.id, 12), conv('orders', 'CMP-A', backend.id, 12)],
  );
  const flagged = mixed.find((r) => r.ruleId === 'AUD-02')!;
  assert.equal(flagged.status, 'fail', 'an account with no conversion rows at all is still flagged');
  assert.match(flagged.observedValue, /Campaign CMP-B/);
  assert.match(flagged.reason, /1 campaign\(s\)/);
});

test('AUD-04 reports unmapped conversions honestly when attribution is not required', () => {
  const facts = [spend('a', 'CMP-A', 100)];
  const conversions = [conv('a', 'CMP-A', platform.id, 4), conv('orders', 'CMP-A', backend.id, 7), conv('orders', null, backend.id, 3)];
  const required = audit(facts, conversions).find((r) => r.ruleId === 'AUD-04')!;
  assert.equal(required.status, 'fail');
  const optional = audit(facts, conversions, { config: { aud04RequireCampaignAttribution: false } }).find((r) => r.ruleId === 'AUD-04')!;
  assert.equal(optional.status, 'pass');
  assert.equal(optional.numerator, 7);
  assert.equal(optional.denominator, 10);
  assert.match(optional.observedValue, /3 of 10/);
  assert.doesNotMatch(optional.reason, /All independent conversion rows map/);
});

test('AUD-04 only counts campaign IDs from accounts inside the audit scope as known', () => {
  const facts = [spend('a', 'CMP-A', 100), spend('b', 'CMP-B', 100)];
  const conversions = [conv('a', 'CMP-A', platform.id, 4), conv('orders', 'CMP-B', backend.id, 5)];
  const result = audit(facts, conversions, { scope: ['a', 'orders'] }).find((r) => r.ruleId === 'AUD-04')!;
  assert.equal(result.status, 'fail');
  assert.deepEqual(result.provenance.unmappedCampaignIds, ['CMP-B']);
});

test('Source time zones that differ from the client are noted, never silently treated as converted', () => {
  assert.equal(describeTimezoneMismatch(['Asia/Riyadh'], 'Asia/Riyadh'), null);
  const note = describeTimezoneMismatch(['America/New_York', 'Asia/Riyadh', 'America/New_York'], 'Asia/Riyadh')!;
  assert.match(note, /America\/New_York/);
  assert.match(note, /Asia\/Riyadh/);
  assert.match(note, /not shifted/);

  const facts = [spend('a', 'CMP-A', 100)];
  const conversions = [conv('a', 'CMP-A', platform.id, 4), conv('orders', 'CMP-A', backend.id, 5)];
  const shifted = audit(facts, conversions, { revisions: [revision('rev-ny', 'a', 'America/New_York')] });
  for (const ruleId of ['AUD-01', 'AUD-03'] as const) {
    assert.match(shifted.find((r) => r.ruleId === ruleId)!.reason, /America\/New_York/, ruleId);
  }
  const aligned = audit(facts, conversions, { revisions: [revision('rev-ry', 'a', 'Asia/Riyadh')] });
  assert.doesNotMatch(aligned.find((r) => r.ruleId === 'AUD-01')!.reason, /not shifted/);
});
