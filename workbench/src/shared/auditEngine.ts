import {
  areDefinitionsCompatibleForReconciliation,
  computeOverviewMetrics,
  enumerateDates,
  previousEqualPeriod,
} from './metrics.ts';
import { describeTimezoneMismatch } from './timezones.ts';
import type {
  AuditRuleResult,
  AuditRun,
  CampaignDailyFact,
  Client,
  ConversionDailyFact,
  ConversionDefinition,
  DatasetRevision,
  Finding,
  RuleConfig,
  RuleId,
  SourceAccount,
} from './types.ts';

export interface EvaluateAuditParams {
  runId: string;
  client: Client;
  periodStart: string;
  periodEnd: string;
  definitionId: string;
  comparisonDefinitionId: string | null;
  scopeAccountIds: string[];
  revisionIds: string[];
  ruleConfig: RuleConfig;
  sourceAccounts: SourceAccount[];
  definitions: ConversionDefinition[];
  revisions: DatasetRevision[];
  campaignFacts: CampaignDailyFact[];
  conversionFacts: ConversionDailyFact[];
  evaluatedAt?: string;
}

export function evaluateAuditRules(params: EvaluateAuditParams): AuditRuleResult[] {
  const {
    runId,
    client,
    periodStart,
    periodEnd,
    definitionId,
    comparisonDefinitionId,
    scopeAccountIds,
    revisionIds,
    ruleConfig,
    sourceAccounts,
    definitions,
    revisions,
    campaignFacts,
    conversionFacts,
    evaluatedAt = new Date().toISOString(),
  } = params;

  const expectedDates = enumerateDates(periodStart, periodEnd);
  const defMap = new Map(definitions.map((d) => [d.id, d]));
  const primaryDef = defMap.get(definitionId);
  const comparisonDef = comparisonDefinitionId ? defMap.get(comparisonDefinitionId) : undefined;

  const scopedAccounts =
    scopeAccountIds.length > 0
      ? sourceAccounts.filter((a) => scopeAccountIds.includes(a.id))
      : sourceAccounts.filter((a) => a.clientId === client.id);

  const scopedAccountIdList = scopedAccounts.map((a) => a.id);

  const overview = computeOverviewMetrics({
    periodStart,
    periodEnd,
    campaignFacts,
    conversionFacts,
    sourceAccounts: scopedAccounts,
    definitions,
    selectedDefinitionId: definitionId,
    comparisonDefinitionId,
    filterAccountIds: scopedAccountIdList,
    fxConfigured: client.fxConfigured,
  });

  const results: AuditRuleResult[] = [];

  // Daily rows stay on the source's calendar day. Say so on the date-sensitive rules whenever an
  // imported revision used here was recorded in a different time zone from the client.
  const timezoneNote = describeTimezoneMismatch(
    revisions.filter((r) => r.clientId === client.id && revisionIds.includes(r.id)).map((r) => r.sourceTimezone),
    client.reportingTimezone,
  );
  const withTimezoneNote = (text: string) => (timezoneNote ? `${text} ${timezoneNote}` : text);

  // AUD-01 · Data coverage
  const presentDatesByAccount = new Map<string, Set<string>>();
  for (const acc of scopedAccounts) {
    presentDatesByAccount.set(acc.id, new Set());
  }
  for (const f of campaignFacts) {
    if (f.date >= periodStart && f.date <= periodEnd && presentDatesByAccount.has(f.sourceAccountId)) {
      presentDatesByAccount.get(f.sourceAccountId)!.add(f.date);
    }
  }
  for (const f of conversionFacts) {
    if (f.date >= periodStart && f.date <= periodEnd && presentDatesByAccount.has(f.sourceAccountId)) {
      presentDatesByAccount.get(f.sourceAccountId)!.add(f.date);
    }
  }

  const missingPairs: string[] = [];
  const missingDateSet = new Set<string>();
  for (const acc of scopedAccounts) {
    const present = presentDatesByAccount.get(acc.id) ?? new Set();
    for (const d of expectedDates) {
      if (!present.has(d)) {
        missingPairs.push(`${acc.label}: ${d}`);
        missingDateSet.add(d);
      }
    }
  }

  const totalExpectedSlots = scopedAccounts.length * expectedDates.length;
  const presentSlots = totalExpectedSlots - missingPairs.length;

  if (!client.expectedDailyCadence || expectedDates.length === 0 || scopedAccounts.length === 0) {
    results.push({
      id: `${runId}-AUD-01`,
      runId,
      ruleId: 'AUD-01',
      ruleName: 'Data coverage',
      status: 'insufficient_evidence',
      severity: 'low',
      observedValue: 'Cadence not configured',
      thresholdValue: 'Daily expected source calendar',
      numerator: null,
      denominator: null,
      reason: withTimezoneNote('Expected source calendar or scoped accounts are not configured.'),
      recommendation: 'Verify source calendar and active account scope in settings.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else if (missingPairs.length > 0) {
    const lastActiveRev = revisions
      .filter((r) => r.clientId === client.id && r.status === 'active')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    results.push({
      id: `${runId}-AUD-01`,
      runId,
      ruleId: 'AUD-01',
      ruleName: 'Data coverage',
      status: 'fail',
      severity: 'medium',
      observedValue: `${presentSlots}/${totalExpectedSlots} account-days present (${missingDateSet.size} missing date${missingDateSet.size === 1 ? '' : 's'})`,
      thresholdValue: `100% of ${expectedDates.length} expected days`,
      numerator: presentSlots,
      denominator: totalExpectedSlots,
      reason: withTimezoneNote(`Missing expected daily facts for: ${missingPairs.slice(0, 5).join(', ')}${missingPairs.length > 5 ? ` (+${missingPairs.length - 5} more)` : ''}. Last active revision: ${lastActiveRev?.id ?? 'none'}.`),
      recommendation: 'Reimport missing days for the affected source accounts or confirm whether campaigns were paused.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
        missingDates: Array.from(missingDateSet).sort(),
      },
      evaluatedAt,
    });
  } else {
    results.push({
      id: `${runId}-AUD-01`,
      runId,
      ruleId: 'AUD-01',
      ruleName: 'Data coverage',
      status: 'pass',
      severity: 'low',
      observedValue: `${presentSlots}/${totalExpectedSlots} account-days covered`,
      thresholdValue: `100% of ${expectedDates.length} expected days`,
      numerator: presentSlots,
      denominator: totalExpectedSlots,
      reason: withTimezoneNote('All scoped source accounts have daily coverage across the audit period.'),
      recommendation: 'No action required.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  }

  // AUD-02 · Spend with no conversions
  // Campaigns in an account that reports platform conversions only as an account-level total have
  // no campaign-level count to check, so they are left out instead of being flagged as zero.
  const aggregateOnlyAccounts = new Set(overview.platformAggregateOnlyAccountIds);
  const evaluableCampaigns = overview.campaigns.filter((c) => !aggregateOnlyAccounts.has(c.sourceAccountId));
  const skippedCampaignCount = overview.campaigns.length - evaluableCampaigns.length;
  const skippedNote = skippedCampaignCount > 0
    ? ` ${skippedCampaignCount} campaign(s) in accounts that report conversions only as account-level totals were not checked.`
    : '';
  const zeroConvCampaigns = evaluableCampaigns.filter(
    (c) => c.spend >= ruleConfig.aud02SpendFloor && c.platformConversions === 0
  );
  const periodComplete = missingPairs.length === 0;
  if (primaryDef && overview.campaigns.length > 0 && evaluableCampaigns.length === 0) {
    results.push({
      id: `${runId}-AUD-02`,
      runId,
      ruleId: 'AUD-02',
      ruleName: 'Spend with no conversions',
      status: 'insufficient_evidence',
      severity: 'medium',
      observedValue: 'Account-level conversion totals only',
      thresholdValue: `Spend >= ${ruleConfig.aud02SpendFloor} with 0 conversions`,
      numerator: null,
      denominator: null,
      reason: `Conversions under "${primaryDef.canonicalName}" are reported only as account-level totals for the scoped accounts, so spend cannot be checked campaign by campaign.`,
      recommendation: 'Import platform conversions with campaign IDs to check spend without conversions per campaign.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else if (!primaryDef || overview.campaigns.length === 0) {
    results.push({
      id: `${runId}-AUD-02`,
      runId,
      ruleId: 'AUD-02',
      ruleName: 'Spend with no conversions',
      status: 'insufficient_evidence',
      severity: 'medium',
      observedValue: 'Unavailable',
      thresholdValue: `Spend >= ${ruleConfig.aud02SpendFloor} with 0 conversions`,
      numerator: null,
      denominator: null,
      reason: 'Missing mapped conversion definition or campaign spend facts.',
      recommendation: 'Map a primary conversion definition and import campaign spend.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else if (zeroConvCampaigns.length > 0) {
    const worst = zeroConvCampaigns[0];
    results.push({
      id: `${runId}-AUD-02`,
      runId,
      ruleId: 'AUD-02',
      ruleName: 'Spend with no conversions',
      status: 'fail',
      severity: 'high',
      observedValue: `${worst.campaignName}: ${worst.spend.toFixed(2)} ${worst.currency}, 0 conversions`,
      thresholdValue: `Spend >= ${ruleConfig.aud02SpendFloor} ${worst.currency} with 0 conversions`,
      numerator: worst.spend,
      denominator: 0,
      reason: `${zeroConvCampaigns.length} campaign(s) met the ${ruleConfig.aud02SpendFloor} spend floor with 0 recorded conversions under "${primaryDef.canonicalName}"${periodComplete ? '' : ' (partial period coverage noted)'}.${skippedNote}`,
      recommendation: 'Verify conversion tag firing, UTM attribution, and landing page funnel for the flagged campaigns.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else {
    results.push({
      id: `${runId}-AUD-02`,
      runId,
      ruleId: 'AUD-02',
      ruleName: 'Spend with no conversions',
      status: 'pass',
      severity: 'low',
      observedValue: `0 campaigns above ${ruleConfig.aud02SpendFloor} with zero conversions`,
      thresholdValue: `Spend >= ${ruleConfig.aud02SpendFloor} with 0 conversions`,
      numerator: 0,
      denominator: evaluableCampaigns.length,
      reason: `Every campaign meeting the spend floor recorded at least one mapped conversion.${skippedNote}`,
      recommendation: 'No action required.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  }

  // AUD-03 · Conversion mismatch
  const compat = areDefinitionsCompatibleForReconciliation(primaryDef, comparisonDef);
  const platCount = overview.summary.platformConversions.value;
  const indepCount = overview.summary.independentConversions.value;

  if (
    !comparisonDef ||
    !compat.compatible ||
    platCount === null ||
    indepCount === null ||
    indepCount < ruleConfig.aud03MinComparisonConversions
  ) {
    const reasonText = !compat.compatible
      ? compat.reason ?? 'Incompatible attribution settings.'
      : indepCount === null
      ? 'No independent comparison conversion data available for this period.'
      : `Comparison volume (${indepCount}) is below the minimum threshold of ${ruleConfig.aud03MinComparisonConversions} conversions.`;
    results.push({
      id: `${runId}-AUD-03`,
      runId,
      ruleId: 'AUD-03',
      ruleName: 'Conversion mismatch',
      status: 'insufficient_evidence',
      severity: 'high',
      observedValue:
        platCount !== null && indepCount !== null
          ? `Platform ${platCount} vs Comparison ${indepCount}`
          : 'Unavailable',
      thresholdValue: `|discrepancy| >= ${ruleConfig.aud03DiscrepancyPctThreshold}% with >= ${ruleConfig.aud03MinComparisonConversions} comparison conversions`,
      numerator: platCount,
      denominator: indepCount,
      reason: withTimezoneNote(reasonText),
      recommendation: 'Align attribution windows and credit-date conventions or expand period to meet minimum comparison volume.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else {
    const discrepancyPct = overview.summary.discrepancyPct.value ?? 0;
    const absDiscrepancy = Math.abs(discrepancyPct);
    const failed = absDiscrepancy >= ruleConfig.aud03DiscrepancyPctThreshold;
    results.push({
      id: `${runId}-AUD-03`,
      runId,
      ruleId: 'AUD-03',
      ruleName: 'Conversion mismatch',
      status: failed ? 'fail' : 'pass',
      severity: failed ? 'high' : 'low',
      observedValue: `${discrepancyPct > 0 ? '+' : ''}${discrepancyPct.toFixed(2)}% (Platform ${platCount} vs Comparison ${indepCount})`,
      thresholdValue: `|discrepancy| >= ${ruleConfig.aud03DiscrepancyPctThreshold}%`,
      numerator: platCount,
      denominator: indepCount,
      reason: withTimezoneNote(failed
        ? `Eligible conversion discrepancy of ${discrepancyPct.toFixed(2)}% exceeds ±${ruleConfig.aud03DiscrepancyPctThreshold}% threshold (Platform ${platCount} vs Comparison ${indepCount} under ${primaryDef?.attributionWindow} / ${primaryDef?.creditDateConvention}).`
        : `Eligible conversion discrepancy of ${discrepancyPct.toFixed(2)}% is within ±${ruleConfig.aud03DiscrepancyPctThreshold}% tolerance.`),
      recommendation: failed
        ? 'Audit conversion deduplication keys, server-side event delivery, and tag triggers between ad platform and independent source.'
        : 'No action required.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  }

  // AUD-04 · Campaign attribution coverage
  // Only campaigns from accounts inside this audit's scope count as known (any date, so a
  // conversion credited after the campaign stopped spending still maps).
  const knownCampaignIds = new Set(
    campaignFacts
      .filter((c) => scopedAccountIdList.length === 0 || scopedAccountIdList.includes(c.sourceAccountId))
      .map((c) => c.campaignId)
  );
  const indepCampaignRows = conversionFacts.filter(
    (f) =>
      f.date >= periodStart &&
      f.date <= periodEnd &&
      f.definitionId === comparisonDefinitionId &&
      (scopedAccountIdList.length === 0 || scopedAccountIdList.includes(f.sourceAccountId))
  );

  if (!comparisonDefinitionId || indepCampaignRows.length === 0) {
    results.push({
      id: `${runId}-AUD-04`,
      runId,
      ruleId: 'AUD-04',
      ruleName: 'Campaign attribution coverage',
      status: 'insufficient_evidence',
      severity: 'medium',
      observedValue: 'No independent rows',
      thresholdValue: '100% campaign ID mapping for campaign reporting',
      numerator: null,
      denominator: null,
      reason: 'No independent conversion rows present to check campaign attribution coverage.',
      recommendation: 'Import independent conversion CSV to inspect campaign ID coverage.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
      },
      evaluatedAt,
    });
  } else {
    const unmappedRows = indepCampaignRows.filter(
      (f) => f.campaignId === null || !knownCampaignIds.has(f.campaignId)
    );
    const totalIndepCount = indepCampaignRows.reduce((acc, r) => acc + r.conversions, 0);
    const unmappedCount = unmappedRows.reduce((acc, r) => acc + r.conversions, 0);
    const unmappedIds = Array.from(
      new Set(unmappedRows.map((r) => (r.campaignId === null ? '(blank aggregate)' : r.campaignId)))
    );

    if (ruleConfig.aud04RequireCampaignAttribution && unmappedRows.length > 0) {
      results.push({
        id: `${runId}-AUD-04`,
        runId,
        ruleId: 'AUD-04',
        ruleName: 'Campaign attribution coverage',
        status: 'fail',
        severity: 'medium',
        observedValue: `${unmappedCount} of ${totalIndepCount} conversions lack mapped campaign IDs`,
        thresholdValue: '0 unmapped campaign rows when campaign attribution is required',
        numerator: totalIndepCount - unmappedCount,
        denominator: totalIndepCount,
        reason: `Unmapped or blank campaign IDs found in independent conversion rows: ${unmappedIds.join(', ')}.`,
        recommendation: 'Fix UTM campaign parameter mapping or classify this source as aggregate-only in client settings.',
        provenance: {
          periodStart,
          periodEnd,
          revisionIds,
          definitionId,
          comparisonDefinitionId,
          scopedAccountIds: scopedAccountIdList,
          unmappedCampaignIds: unmappedIds,
        },
        evaluatedAt,
      });
    } else if (unmappedRows.length > 0) {
      results.push({
        id: `${runId}-AUD-04`,
        runId,
        ruleId: 'AUD-04',
        ruleName: 'Campaign attribution coverage',
        status: 'pass',
        severity: 'low',
        observedValue: `${unmappedCount} of ${totalIndepCount} conversions lack mapped campaign IDs`,
        thresholdValue: 'Campaign attribution not required for this client',
        numerator: totalIndepCount - unmappedCount,
        denominator: totalIndepCount,
        reason: `Campaign attribution is not required for this client. ${unmappedCount} of ${totalIndepCount} independent conversions have no matching campaign ID (${unmappedIds.join(', ')}) and are kept as an unattributed remainder.`,
        recommendation: 'No action required unless campaign-level reporting is needed for this client.',
        provenance: {
          periodStart,
          periodEnd,
          revisionIds,
          definitionId,
          comparisonDefinitionId,
          scopedAccountIds: scopedAccountIdList,
          unmappedCampaignIds: unmappedIds,
        },
        evaluatedAt,
      });
    } else {
      results.push({
        id: `${runId}-AUD-04`,
        runId,
        ruleId: 'AUD-04',
        ruleName: 'Campaign attribution coverage',
        status: 'pass',
        severity: 'low',
        observedValue: `${totalIndepCount}/${totalIndepCount} mapped`,
        thresholdValue: '100% campaign ID mapping',
        numerator: totalIndepCount,
        denominator: totalIndepCount,
        reason: 'All independent conversion rows map to known campaign IDs.',
        recommendation: 'No action required.',
        provenance: {
          periodStart,
          periodEnd,
          revisionIds,
          definitionId,
          comparisonDefinitionId,
          scopedAccountIds: scopedAccountIdList,
        },
        evaluatedAt,
      });
    }
  }

  // AUD-05 · Efficiency variance (CPA vs equal-duration previous period)
  const { prevStart, prevEnd } = previousEqualPeriod(periodStart, periodEnd);
  const prevOverview = computeOverviewMetrics({
    periodStart: prevStart,
    periodEnd: prevEnd,
    campaignFacts,
    conversionFacts,
    sourceAccounts: scopedAccounts,
    definitions,
    selectedDefinitionId: definitionId,
    comparisonDefinitionId,
    filterAccountIds: scopedAccountIdList,
    fxConfigured: client.fxConfigured,
  });

  const curConv = overview.summary.platformConversions.value ?? 0;
  const prevConv = prevOverview.summary.platformConversions.value ?? 0;
  const curCpa = overview.summary.cpa.value;
  const prevCpa = prevOverview.summary.cpa.value;

  if (
    curCpa === null ||
    prevCpa === null ||
    prevCpa <= 0 ||
    curConv < ruleConfig.aud05MinConversionsPerPeriod ||
    prevConv < ruleConfig.aud05MinConversionsPerPeriod
  ) {
    results.push({
      id: `${runId}-AUD-05`,
      runId,
      ruleId: 'AUD-05',
      ruleName: 'Efficiency variance',
      status: 'insufficient_evidence',
      severity: 'medium',
      observedValue:
        curCpa !== null && prevCpa !== null
          ? `CPA ${curCpa.toFixed(2)} vs prior ${prevCpa.toFixed(2)} (convs: ${curConv}/${prevConv})`
          : 'Insufficient prior period data',
      thresholdValue: `CPA +${ruleConfig.aud05EfficiencyVariancePctThreshold}% with >= ${ruleConfig.aud05MinConversionsPerPeriod} conversions/period`,
      numerator: curConv,
      denominator: prevConv,
      reason: `Requires >= ${ruleConfig.aud05MinConversionsPerPeriod} conversions in both current (${periodStart}..${periodEnd}: ${curConv}) and adjacent prior period (${prevStart}..${prevEnd}: ${prevConv}).`,
      recommendation: 'Ensure baseline prior-period data is imported or widen the comparison window.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
        previousPeriodStart: prevStart,
        previousPeriodEnd: prevEnd,
      },
      evaluatedAt,
    });
  } else {
    const variancePct = Math.round((((curCpa - prevCpa) / prevCpa) * 100 + Number.EPSILON) * 100) / 100;
    const failed = variancePct >= ruleConfig.aud05EfficiencyVariancePctThreshold;
    results.push({
      id: `${runId}-AUD-05`,
      runId,
      ruleId: 'AUD-05',
      ruleName: 'Efficiency variance',
      status: failed ? 'fail' : 'pass',
      severity: failed ? 'medium' : 'low',
      observedValue: `${variancePct > 0 ? '+' : ''}${variancePct.toFixed(2)}% CPA (${prevCpa.toFixed(2)} → ${curCpa.toFixed(2)})`,
      thresholdValue: `CPA increase >= +${ruleConfig.aud05EfficiencyVariancePctThreshold}%`,
      numerator: curCpa,
      denominator: prevCpa,
      reason: failed
        ? `CPA rose by +${variancePct.toFixed(2)}% from ${prevCpa.toFixed(2)} (${prevStart}..${prevEnd}) to ${curCpa.toFixed(2)} (${periodStart}..${periodEnd}).`
        : `CPA variance of ${variancePct > 0 ? '+' : ''}${variancePct.toFixed(2)}% is within +${ruleConfig.aud05EfficiencyVariancePctThreshold}% tolerance.`,
      recommendation: failed
        ? 'Review bid strategy changes, CPC inflation, creative fatigue, and conversion rate drops across top-spend campaigns.'
        : 'No action required.',
      provenance: {
        periodStart,
        periodEnd,
        revisionIds,
        definitionId,
        comparisonDefinitionId,
        scopedAccountIds: scopedAccountIdList,
        previousPeriodStart: prevStart,
        previousPeriodEnd: prevEnd,
      },
      evaluatedAt,
    });
  }

  return results;
}

export function buildFindingFingerprint(clientId: string, ruleId: RuleId, scopeKey: string, definitionId: string): string {
  return `${clientId}::${ruleId}::${scopeKey}::${definitionId}`;
}

/** A run over every connected account is the client's whole scope; otherwise the explicit list. */
export function auditScopeKey(scopeAccountIds: string[], connectedAccountIds: string[]): string {
  const requested = new Set(scopeAccountIds);
  if (requested.size === 0) return 'all_accounts';
  const coversAll = connectedAccountIds.length > 0 && connectedAccountIds.every((id) => requested.has(id));
  return coversAll ? 'all_accounts' : [...requested].sort().join(',');
}

export function reconcileFindingsFromRun(params: {
  run: AuditRun;
  existingFindings: Finding[];
  actorId: string;
  actorName: string;
  idFactory: () => string;
}): Finding[] {
  const { run, existingFindings, actorId, actorName, idFactory } = params;
  const legacyScopeKey = run.scopeAccountIds.length > 0 ? [...run.scopeAccountIds].sort().join(',') : 'all_accounts';
  const scopeKey = run.scopeKey ?? legacyScopeKey;
  const now = run.completedAt ?? new Date().toISOString();
  const updated = existingFindings.map((f) => ({
    ...f,
    evidence: [...f.evidence],
    activity: [...f.activity],
  }));

  for (const res of run.results) {
    const fp = buildFindingFingerprint(run.clientId, res.ruleId, scopeKey, run.definitionId);
    let existing = updated.find((f) => f.fingerprint === fp);
    if (!existing && scopeKey === 'all_accounts') {
      // Findings created before scope keys existed were keyed by the account list of that day.
      // Adopt the most recent one for this rule and definition instead of opening a duplicate.
      const prefix = `${run.clientId}::${res.ruleId}::`;
      const suffix = `::${run.definitionId}`;
      existing = updated
        .filter((f) => f.fingerprint.startsWith(prefix) && f.fingerprint.endsWith(suffix) &&
          !updated.some((other) => other !== f && other.fingerprint === fp))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      if (existing) existing.fingerprint = fp;
    }

    if (res.status === 'fail') {
      if (!existing) {
        const findingId = idFactory();
        updated.push({
          id: findingId,
          clientId: run.clientId,
          fingerprint: fp,
          ruleId: res.ruleId,
          title: `${res.ruleId}: ${res.ruleName}`,
          description: res.reason,
          recommendation: res.recommendation,
          severity: res.severity,
          status: 'open',
          assigneeId: null,
          dueDate: null,
          resolutionNote: null,
          verificationRationale: null,
          latestRunId: run.id,
          rowVersion: 1,
          createdAt: now,
          updatedAt: now,
          evidence: [
            {
              id: idFactory(),
              findingId,
              auditRunId: run.id,
              ruleResultId: res.id,
              observedValue: res.observedValue,
              expectedValue: res.thresholdValue,
              sourceWindow: `${run.periodStart} to ${run.periodEnd}`,
              summary: res.reason,
              createdAt: now,
            },
          ],
          activity: [
            {
              id: idFactory(),
              findingId,
              actorId,
              actorName,
              action: 'finding_opened',
              fromStatus: null,
              toStatus: 'open',
              note: `Opened automatically from audit run ${run.id}.`,
              createdAt: now,
            },
          ],
        });
      } else {
        // Attach evidence without duplicating the finding (§9 / AC-07)
        const alreadyHasRunEvidence = existing.evidence.some((ev) => ev.auditRunId === run.id);
        if (!alreadyHasRunEvidence) {
          existing.evidence.push({
            id: idFactory(),
            findingId: existing.id,
            auditRunId: run.id,
            ruleResultId: res.id,
            observedValue: res.observedValue,
            expectedValue: res.thresholdValue,
            sourceWindow: `${run.periodStart} to ${run.periodEnd}`,
            summary: res.reason,
            createdAt: now,
          });
        }
        existing.latestRunId = run.id;
        existing.description = res.reason;
        existing.updatedAt = now;

        // Reopen if previously resolved, verified or dismissed: the problem is back.
        if (existing.status === 'resolved' || existing.status === 'verified' || existing.status === 'dismissed') {
          const prevStatus = existing.status;
          existing.status = 'open';
          existing.rowVersion += 1;
          existing.activity.push({
            id: idFactory(),
            findingId: existing.id,
            actorId,
            actorName,
            action: 'reopened_on_recurrence',
            fromStatus: prevStatus,
            toStatus: 'open',
            note: `Reopened automatically after recurrence in audit run ${run.id}.`,
            createdAt: now,
          });
        } else if (!alreadyHasRunEvidence) {
          existing.activity.push({
            id: idFactory(),
            findingId: existing.id,
            actorId,
            actorName,
            action: 'evidence_attached',
            fromStatus: existing.status,
            toStatus: existing.status,
            note: `Attached corroborating evidence from audit run ${run.id}.`,
            createdAt: now,
          });
        }
      }
    } else if (res.status === 'pass' && existing && existing.status === 'resolved') {
      // Comparable passing run provides evidence for verification; analyst/system notes passing run
      const alreadyHasRunEvidence = existing.evidence.some((ev) => ev.auditRunId === run.id);
      if (!alreadyHasRunEvidence) {
        existing.evidence.push({
          id: idFactory(),
          findingId: existing.id,
          auditRunId: run.id,
          ruleResultId: res.id,
          observedValue: res.observedValue,
          expectedValue: res.thresholdValue,
          sourceWindow: `${run.periodStart} to ${run.periodEnd}`,
          summary: `Passing check recorded in run ${run.id}: ${res.reason}`,
          createdAt: now,
        });
        existing.latestRunId = run.id;
        existing.updatedAt = now;
        existing.activity.push({
          id: idFactory(),
          findingId: existing.id,
          actorId,
          actorName,
          action: 'passing_evidence_recorded',
          fromStatus: existing.status,
          toStatus: existing.status,
          note: `Passing audit result observed in run ${run.id}; ready for verification.`,
          createdAt: now,
        });
      }
    }
    // Note: res.status === 'insufficient_evidence' NEVER closes a finding (§9)
  }

  return updated;
}
