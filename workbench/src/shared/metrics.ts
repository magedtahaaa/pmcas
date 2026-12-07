import type {
  CampaignDailyFact,
  CampaignDrilldownRow,
  ConversionDailyFact,
  ConversionDefinition,
  MetricAvailability,
  OverviewDailyPoint,
  OverviewMetricsSummary,
  SourceAccount,
} from './types.ts';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function enumerateDates(start: string, end: string): string[] {
  const result: string[] = [];
  const cur = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  if (Number.isNaN(cur.getTime()) || Number.isNaN(last.getTime()) || cur > last) {
    return result;
  }
  let guard = 0;
  while (cur <= last && guard < 400) {
    result.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
    guard++;
  }
  return result;
}

export function previousEqualPeriod(start: string, end: string): { prevStart: string; prevEnd: string } {
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  const days = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const prevEnd = new Date(s.getTime());
  prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
  const prevStart = new Date(prevEnd.getTime());
  prevStart.setUTCDate(prevStart.getUTCDate() - (days - 1));
  return {
    prevStart: prevStart.toISOString().slice(0, 10),
    prevEnd: prevEnd.toISOString().slice(0, 10),
  };
}

export function areDefinitionsCompatibleForReconciliation(
  platformDef: ConversionDefinition | undefined,
  comparisonDef: ConversionDefinition | undefined
): { compatible: boolean; reason: string | null } {
  if (!platformDef || !comparisonDef) {
    return {
      compatible: false,
      reason: 'Missing primary or comparison conversion definition for reconciliation.',
    };
  }
  if (platformDef.creditDateConvention !== comparisonDef.creditDateConvention) {
    return {
      compatible: false,
      reason: `Credit date mismatch: ${platformDef.canonicalName} uses ${platformDef.creditDateConvention}, whereas ${comparisonDef.canonicalName} uses ${comparisonDef.creditDateConvention}.`,
    };
  }
  if (platformDef.attributionWindow !== comparisonDef.attributionWindow) {
    return {
      compatible: false,
      reason: `Attribution window mismatch: ${platformDef.attributionWindow} vs ${comparisonDef.attributionWindow}.`,
    };
  }
  return { compatible: true, reason: null };
}

export interface ComputeOverviewParams {
  periodStart: string;
  periodEnd: string;
  campaignFacts: CampaignDailyFact[];
  conversionFacts: ConversionDailyFact[];
  sourceAccounts: SourceAccount[];
  definitions: ConversionDefinition[];
  selectedDefinitionId: string;
  comparisonDefinitionId: string | null;
  filterAccountIds?: string[];
  filterCampaignId?: string | null;
  fxConfigured?: boolean;
}

export function computeOverviewMetrics(params: ComputeOverviewParams): {
  summary: OverviewMetricsSummary;
  dailySeries: OverviewDailyPoint[];
  campaigns: CampaignDrilldownRow[];
  /** Accounts whose platform conversions in scope exist only as account-level totals. */
  platformAggregateOnlyAccountIds: string[];
} {
  const {
    periodStart,
    periodEnd,
    campaignFacts,
    conversionFacts,
    sourceAccounts,
    definitions,
    selectedDefinitionId,
    comparisonDefinitionId,
    filterAccountIds,
    filterCampaignId,
    fxConfigured = false,
  } = params;

  const accountMap = new Map<string, SourceAccount>(sourceAccounts.map((a) => [a.id, a]));
  const defMap = new Map<string, ConversionDefinition>(definitions.map((d) => [d.id, d]));

  const scopedCampaignFacts = campaignFacts.filter((f) => {
    if (f.date < periodStart || f.date > periodEnd) return false;
    if (filterAccountIds && filterAccountIds.length > 0 && !filterAccountIds.includes(f.sourceAccountId)) {
      return false;
    }
    if (filterCampaignId && f.campaignId !== filterCampaignId) return false;
    return true;
  });

  const scopedConversionFacts = conversionFacts.filter((f) => {
    if (f.date < periodStart || f.date > periodEnd) return false;
    if (filterAccountIds && filterAccountIds.length > 0 && !filterAccountIds.includes(f.sourceAccountId)) {
      return false;
    }
    if (filterCampaignId && f.campaignId !== filterCampaignId) return false;
    return true;
  });

  const hasCampaignCoverage = scopedCampaignFacts.length > 0;
  let totalSpend = 0;
  let totalImpressions = 0;
  let totalClicks = 0;

  for (const f of scopedCampaignFacts) {
    totalSpend += f.spend;
    totalImpressions += f.impressions;
    totalClicks += f.clicks;
  }

  // Separate platform definition vs independent comparison definition
  const primaryDef = defMap.get(selectedDefinitionId);
  const comparisonDef = comparisonDefinitionId ? defMap.get(comparisonDefinitionId) : undefined;

  const primaryConvFacts = scopedConversionFacts.filter((f) => f.definitionId === selectedDefinitionId);
  const comparisonConvFacts = comparisonDefinitionId
    ? scopedConversionFacts.filter((f) => f.definitionId === comparisonDefinitionId)
    : [];

  // Only spend and the conversion definitions on screen can be mixed into one total; other
  // definitions in another currency must not block spend, CPA or ROAS for this view.
  const currencies = new Set<string>();
  scopedCampaignFacts.forEach((f) => currencies.add(f.currency));
  primaryConvFacts.forEach((f) => currencies.add(f.currency));
  comparisonConvFacts.forEach((f) => currencies.add(f.currency));
  const mixedCurrencies = Array.from(currencies).sort();
  const hasMixedCurrencyError = mixedCurrencies.length > 1 && !fxConfigured;
  const primaryCurrency = mixedCurrencies.length === 1 ? mixedCurrencies[0] : null;

  // Platform side: a blank campaignId row is the account-level total, never added on top of that
  // account's campaign rows. The choice is made per source account, so an account that only
  // reports totals still counts while another account in scope reports by campaign.
  const platformAccountsWithCampaignRows = new Set(
    primaryConvFacts.filter((f) => f.campaignId !== null).map((f) => f.sourceAccountId)
  );
  const usesPlatformRow = (f: ConversionDailyFact) =>
    f.campaignId !== null || (!filterCampaignId && !platformAccountsWithCampaignRows.has(f.sourceAccountId));

  let totalPlatformConversions = 0;
  let totalPlatformValue = 0;
  let platformHasValue = false;
  let platformExcludedAggregateCount = 0;
  let platformCampaignGrainCount = 0;
  const platformAggregateOnlyAccountIds = new Set<string>();

  for (const f of primaryConvFacts) {
    if (f.campaignId !== null) platformCampaignGrainCount += f.conversions;
    if (!usesPlatformRow(f)) {
      platformExcludedAggregateCount += f.conversions;
      continue;
    }
    if (f.campaignId === null) platformAggregateOnlyAccountIds.add(f.sourceAccountId);
    totalPlatformConversions += f.conversions;
    if (f.conversionValue !== null) {
      totalPlatformValue += f.conversionValue;
      platformHasValue = true;
    }
  }

  let independentConversionsSum = 0;
  let independentValueSum = 0;
  let independentHasCoverage = comparisonConvFacts.length > 0;
  let independentHasValue = false;

  // For independent sources, aggregate rows (campaignId === null) and campaign-grain rows can coexist across different accounts;
  // sum per source account avoiding mixing aggregate+campaign within the same account if both exist.
  const compByAccount = new Map<string, { campCount: number; campVal: number; aggCount: number; aggVal: number; hasCamp: boolean }>();
  for (const f of comparisonConvFacts) {
    const entry = compByAccount.get(f.sourceAccountId) ?? {
      campCount: 0,
      campVal: 0,
      aggCount: 0,
      aggVal: 0,
      hasCamp: false,
    };
    if (f.campaignId !== null) {
      entry.hasCamp = true;
      entry.campCount += f.conversions;
      if (f.conversionValue !== null) {
        entry.campVal += f.conversionValue;
        independentHasValue = true;
      }
    } else {
      entry.aggCount += f.conversions;
      if (f.conversionValue !== null) {
        entry.aggVal += f.conversionValue;
        independentHasValue = true;
      }
    }
    compByAccount.set(f.sourceAccountId, entry);
  }
  for (const entry of compByAccount.values()) {
    if (entry.hasCamp && !filterCampaignId) {
      independentConversionsSum += entry.campCount + entry.aggCount;
      independentValueSum += entry.campVal + entry.aggVal;
    } else if (entry.hasCamp) {
      independentConversionsSum += entry.campCount;
      independentValueSum += entry.campVal;
    } else {
      independentConversionsSum += entry.aggCount;
      independentValueSum += entry.aggVal;
    }
  }

  const spendAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: `Mixed currencies (${mixedCurrencies.join(', ')}) without configured FX policy` }
    : hasCampaignCoverage
    ? { value: round2(totalSpend), available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No campaign spend facts in selected period' };

  const impressionsAvail: MetricAvailability<number> = hasCampaignCoverage
    ? { value: totalImpressions, available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No impression facts in selected period' };

  const clicksAvail: MetricAvailability<number> = hasCampaignCoverage
    ? { value: totalClicks, available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No click facts in selected period' };

  const ctrAvail: MetricAvailability<number> = !hasCampaignCoverage
    ? { value: null, available: false, unavailableReason: 'No campaign coverage' }
    : totalImpressions <= 0
    ? { value: null, available: false, unavailableReason: '0 impressions — CTR unavailable' }
    : { value: round2((totalClicks / totalImpressions) * 100), available: true, unavailableReason: null };

  const cpcAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: 'Mixed currencies without FX' }
    : !hasCampaignCoverage
    ? { value: null, available: false, unavailableReason: 'No campaign coverage' }
    : totalClicks <= 0
    ? { value: null, available: false, unavailableReason: '0 clicks — CPC unavailable' }
    : { value: round2(totalSpend / totalClicks), available: true, unavailableReason: null };

  const platformConvAvail: MetricAvailability<number> =
    primaryConvFacts.length > 0
      ? { value: totalPlatformConversions, available: true, unavailableReason: null }
      : { value: null, available: false, unavailableReason: 'No conversion facts for selected definition' };

  const platformValueAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: 'Mixed currencies without FX' }
    : primaryConvFacts.length > 0 && platformHasValue
    ? { value: round2(totalPlatformValue), available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No conversion value recorded' };

  const convRateAvail: MetricAvailability<number> =
    !primaryDef
      ? { value: null, available: false, unavailableReason: 'No conversion definition selected' }
      : primaryConvFacts.length === 0
      ? { value: null, available: false, unavailableReason: 'No conversion facts in period' }
      : totalClicks <= 0
      ? { value: null, available: false, unavailableReason: '0 eligible clicks — CVR unavailable' }
      : { value: round2((totalPlatformConversions / totalClicks) * 100), available: true, unavailableReason: null };

  const cpaAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: 'Mixed currencies without FX' }
    : !hasCampaignCoverage || primaryConvFacts.length === 0
    ? { value: null, available: false, unavailableReason: 'Missing spend or conversion coverage' }
    : totalPlatformConversions <= 0
    ? { value: null, available: false, unavailableReason: '0 conversions — CPA unavailable' }
    : { value: round2(totalSpend / totalPlatformConversions), available: true, unavailableReason: null };

  const roasAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: 'Mixed currencies without FX' }
    : !hasCampaignCoverage || !platformHasValue
    ? { value: null, available: false, unavailableReason: 'Missing spend or attributed value' }
    : totalSpend <= 0
    ? { value: null, available: false, unavailableReason: '0 ad spend — ROAS unavailable' }
    : { value: round2(totalPlatformValue / totalSpend), available: true, unavailableReason: null };

  const indepConvAvail: MetricAvailability<number> = independentHasCoverage
    ? { value: independentConversionsSum, available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No independent conversion comparison data in period' };

  const indepValAvail: MetricAvailability<number> = hasMixedCurrencyError
    ? { value: null, available: false, unavailableReason: 'Mixed currencies without FX' }
    : independentHasCoverage && independentHasValue
    ? { value: round2(independentValueSum), available: true, unavailableReason: null }
    : { value: null, available: false, unavailableReason: 'No independent outcome value recorded' };

  // Reconciliation discrepancy: (Platform count - Comparison count) / Comparison count * 100
  let discrepancyPctAvail: MetricAvailability<number> = {
    value: null,
    available: false,
    unavailableReason: 'Comparison source unavailable',
  };
  let discrepancySignedCount: number | null = null;
  let discrepancyEligible = false;
  let discrepancyReason: string | null = null;

  if (!comparisonDefinitionId) {
    discrepancyReason = 'No comparison definition selected';
  } else {
    const compat = areDefinitionsCompatibleForReconciliation(primaryDef, comparisonDef);
    if (!compat.compatible) {
      discrepancyReason = compat.reason;
      discrepancyPctAvail = { value: null, available: false, unavailableReason: compat.reason };
    } else if (!independentHasCoverage || primaryConvFacts.length === 0) {
      discrepancyReason = 'Incomplete coverage in primary or comparison source';
      discrepancyPctAvail = { value: null, available: false, unavailableReason: discrepancyReason };
    } else if (independentConversionsSum <= 0) {
      discrepancyReason = 'Comparison conversion count is zero — percentage discrepancy unavailable';
      discrepancyPctAvail = { value: null, available: false, unavailableReason: discrepancyReason };
    } else {
      discrepancyEligible = true;
      discrepancySignedCount = totalPlatformConversions - independentConversionsSum;
      const pct = round2(((totalPlatformConversions - independentConversionsSum) / independentConversionsSum) * 100);
      discrepancyPctAvail = { value: pct, available: true, unavailableReason: null };
    }
  }

  // Daily trend series
  const allDates = enumerateDates(periodStart, periodEnd);
  const dailyMap = new Map<string, OverviewDailyPoint>();
  for (const d of allDates) {
    dailyMap.set(d, {
      date: d,
      spend: 0,
      impressions: 0,
      clicks: 0,
      platformConversions: 0,
      platformConversionValue: 0,
      independentConversions: 0,
      independentConversionValue: 0,
    });
  }

  for (const f of scopedCampaignFacts) {
    const pt = dailyMap.get(f.date);
    if (pt) {
      pt.spend = round4(pt.spend + f.spend);
      pt.impressions += f.impressions;
      pt.clicks += f.clicks;
    }
  }

  for (const f of primaryConvFacts) {
    if (!usesPlatformRow(f)) continue;
    const pt = dailyMap.get(f.date);
    if (pt) {
      pt.platformConversions += f.conversions;
      pt.platformConversionValue = round4(pt.platformConversionValue + (f.conversionValue ?? 0));
    }
  }

  for (const f of comparisonConvFacts) {
    const pt = dailyMap.get(f.date);
    if (pt) {
      pt.independentConversions += f.conversions;
      pt.independentConversionValue = round4(pt.independentConversionValue + (f.conversionValue ?? 0));
    }
  }

  // Campaign drill-down rows
  const campMap = new Map<string, CampaignDrilldownRow>();
  for (const f of scopedCampaignFacts) {
    const key = `${f.sourceAccountId}::${f.campaignId}`;
    const acc = accountMap.get(f.sourceAccountId);
    const existing = campMap.get(key) ?? {
      campaignId: f.campaignId,
      campaignName: f.campaignName,
      sourceAccountId: f.sourceAccountId,
      sourceLabel: acc?.label ?? f.sourceAccountId,
      provider: acc?.provider ?? 'google_ads',
      currency: f.currency,
      spend: 0,
      impressions: 0,
      clicks: 0,
      ctr: null,
      cpc: null,
      platformConversions: 0,
      platformValue: 0,
      independentConversions: 0,
      cpa: null,
      roas: null,
    };
    existing.spend = round4(existing.spend + f.spend);
    existing.impressions += f.impressions;
    existing.clicks += f.clicks;
    campMap.set(key, existing);
  }

  for (const f of primaryConvFacts) {
    if (!f.campaignId) continue;
    // Match by campaignId across accounts or same source account
    for (const row of campMap.values()) {
      if (row.campaignId === f.campaignId && row.sourceAccountId === f.sourceAccountId) {
        row.platformConversions += f.conversions;
        row.platformValue = round4(row.platformValue + (f.conversionValue ?? 0));
      }
    }
  }

  for (const f of comparisonConvFacts) {
    if (!f.campaignId) continue;
    for (const row of campMap.values()) {
      if (row.campaignId === f.campaignId) {
        row.independentConversions += f.conversions;
      }
    }
  }

  const campaigns = Array.from(campMap.values()).map((r) => ({
    ...r,
    spend: round2(r.spend),
    platformValue: round2(r.platformValue),
    ctr: r.impressions > 0 ? round2((r.clicks / r.impressions) * 100) : null,
    cpc: r.clicks > 0 ? round2(r.spend / r.clicks) : null,
    cpa: r.platformConversions > 0 ? round2(r.spend / r.platformConversions) : null,
    roas: r.spend > 0 && r.platformValue > 0 ? round2(r.platformValue / r.spend) : null,
  }));

  campaigns.sort((a, b) => b.spend - a.spend);

  return {
    summary: {
      spend: spendAvail,
      impressions: impressionsAvail,
      clicks: clicksAvail,
      ctr: ctrAvail,
      cpc: cpcAvail,
      platformConversions: platformConvAvail,
      platformConversionValue: platformValueAvail,
      conversionRate: convRateAvail,
      cpa: cpaAvail,
      roas: roasAvail,
      independentConversions: indepConvAvail,
      independentConversionValue: indepValAvail,
      discrepancyPct: discrepancyPctAvail,
      discrepancySignedCount,
      discrepancyEligible,
      discrepancyReason,
      currency: primaryCurrency,
      mixedCurrencies,
      aggregateOnlyConversionCount: platformExcludedAggregateCount,
      campaignGrainConversionCount: platformCampaignGrainCount,
    },
    platformAggregateOnlyAccountIds: Array.from(platformAggregateOnlyAccountIds).sort(),
    dailySeries: Array.from(dailyMap.values()),
    campaigns,
  };
}
