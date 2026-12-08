import { translate } from '../localize.ts';
import { defaultPeriod, isSampleClient } from '../period.ts';
import React, { useEffect, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Filter, Play, RotateCcw } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import { ConsultingScore, useConsultingSummary } from '../consultingSummary.tsx';
import { Locale, t } from '../i18n.ts';
import {
  CampaignDrilldownRow,
  Client,
  ConversionDefinition,
  OverviewDailyPoint,
  OverviewMetricsSummary,
  Role,
  SourceAccount,
} from '../../shared/types.ts';

interface OverviewApiResponse {
  client: Client;
  role: Role;
  canExport: boolean;
  periodStart: string;
  periodEnd: string;
  selectedDefinition: ConversionDefinition | null;
  comparisonDefinition: ConversionDefinition | null;
  sourceAccounts: SourceAccount[];
  definitions: ConversionDefinition[];
  activeRevisionIds: string[];
  summary: OverviewMetricsSummary;
  dailySeries: OverviewDailyPoint[];
  campaigns: CampaignDrilldownRow[];
  platformAggregateOnlyAccountIds: string[];
  timezoneNote: string | null;
}

interface OverviewScreenProps {
  clientId: string;
  locale: Locale;
  onNavigateToAudits: () => void;
}

export function OverviewScreen({ clientId, locale, onNavigateToAudits }: OverviewScreenProps) {
  const consultingSummary = useConsultingSummary();
  const [periodStart, setPeriodStart] = useState(() => defaultPeriod(clientId).start);
  const [periodEnd, setPeriodEnd] = useState(() => defaultPeriod(clientId).end);
  const [definitionId, setDefinitionId] = useState<string>('');
  const [comparisonDefinitionId, setComparisonDefinitionId] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  const [data, setData] = useState<OverviewApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset filters whenever clientId changes (AC-01)
  useEffect(() => {
    setData(null);
    setDefinitionId('');
    setComparisonDefinitionId('');
    setSelectedAccountId('');
    setSelectedCampaignId('');
    setPeriodStart(defaultPeriod(clientId).start);
    setPeriodEnd(defaultPeriod(clientId).end);
  }, [clientId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        qs.set('periodStart', periodStart);
        qs.set('periodEnd', periodEnd);
        if (definitionId) qs.set('definitionId', definitionId);
        if (comparisonDefinitionId) qs.set('comparisonDefinitionId', comparisonDefinitionId);
        if (selectedAccountId) qs.set('accountIds', selectedAccountId);
        if (selectedCampaignId) qs.set('campaignId', selectedCampaignId);

        const res = await apiFetch<OverviewApiResponse>(
          `/api/clients/${encodeURIComponent(clientId)}/overview?${qs.toString()}`
        );
        if (!cancelled) {
          setData(res);
          if (!definitionId && res.selectedDefinition) {
            setDefinitionId(res.selectedDefinition.id);
          }
          if (!comparisonDefinitionId && res.comparisonDefinition) {
            setComparisonDefinitionId(res.comparisonDefinition.id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load overview.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [clientId, periodStart, periodEnd, definitionId, comparisonDefinitionId, selectedAccountId, selectedCampaignId]);

  const applyPreset = (start: string, end: string) => {
    setPeriodStart(start);
    setPeriodEnd(end);
  };

  const resetFilters = () => {
    setPeriodStart(defaultPeriod(clientId).start);
    setPeriodEnd(defaultPeriod(clientId).end);
    setSelectedAccountId('');
    setSelectedCampaignId('');
  };

  const fmtCurrency = (val: number | null, currency: string | null) => {
    if (val === null) return t(locale, 'unavailable');
    return `${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency ?? ''}`.trim();
  };

  const fmtNum = (val: number | null) => {
    if (val === null) return t(locale, 'unavailable');
    return val.toLocaleString();
  };

  if (loading && !data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 rounded-lg p-6">
        <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-sm">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span>{translate(error)}</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, client } = data;
  const currency = summary.currency ?? client.reportingCurrency;

  const metricCards = [
    {
      label: t(locale, 'spend'),
      value: summary.spend.available ? fmtCurrency(summary.spend.value, currency) : t(locale, 'unavailable'),
      sub: summary.spend.unavailableReason ?? `${fmtNum(summary.impressions.value)} impr · ${fmtNum(summary.clicks.value)} clicks`,
    },
    {
      label: `${t(locale, 'cpc')} / ${t(locale, 'ctr')}`,
      value: summary.cpc.available ? fmtCurrency(summary.cpc.value, currency) : t(locale, 'unavailable'),
      sub: summary.ctr.available
        ? `CTR ${summary.ctr.value?.toFixed(2)}%`
        : summary.cpc.unavailableReason ?? summary.ctr.unavailableReason ?? '',
    },
    {
      label: t(locale, 'platformConversions'),
      value: summary.platformConversions.available ? fmtNum(summary.platformConversions.value) : t(locale, 'unavailable'),
      sub: summary.conversionRate.available
        ? `CVR ${summary.conversionRate.value?.toFixed(2)}% · Val ${fmtCurrency(summary.platformConversionValue.value, currency)}`
        : summary.platformConversions.unavailableReason ?? summary.conversionRate.unavailableReason ?? '',
    },
    {
      label: `${t(locale, 'cpa')} / ${t(locale, 'roas')}`,
      value: summary.cpa.available ? fmtCurrency(summary.cpa.value, currency) : t(locale, 'unavailable'),
      sub: summary.roas.available
        ? `ROAS ${summary.roas.value?.toFixed(2)}×`
        : summary.cpa.unavailableReason ?? summary.roas.unavailableReason ?? '',
    },
    {
      label: t(locale, 'discrepancy'),
      value: summary.discrepancyPct.available
        ? `${(summary.discrepancyPct.value ?? 0) > 0 ? '+' : ''}${summary.discrepancyPct.value?.toFixed(2)}%`
        : t(locale, 'unavailable'),
      sub: summary.discrepancyPct.available
        ? `Platform ${summary.platformConversions.value} vs Indep ${summary.independentConversions.value} (${summary.discrepancySignedCount! > 0 ? '+' : ''}${summary.discrepancySignedCount})`
        : summary.discrepancyReason ?? 'Unavailable',
      highlight:
        summary.discrepancyPct.available && Math.abs(summary.discrepancyPct.value ?? 0) >= 20
          ? 'text-red-700 dark:text-red-400'
          : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Scoped Context */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {client.name} · {translate(t(locale, 'navOverview'))}
          </h1>
          <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
            {translate("Scope:")}{' '}{translate(periodStart)} {translate("to")}{' '}{translate(periodEnd)} {translate("· TZ")}{' '}{translate(client.reportingTimezone)} {translate("· Currency")}{' '}{translate(currency)} {translate("· Revisions")}{' '}{translate(data.activeRevisionIds.length)} {translate("active")}
              </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{translate("Reset filters")}</span>
          </button>
          {data.role !== 'viewer' && (
            <button
              type="button"
              onClick={onNavigateToAudits}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{translate(t(locale, 'runAudit'))}</span>
            </button>
          )}
        </div>
      </div>

      {/* Consulting audit for the same client (linked brand) */}
      <section
        aria-label={translate("Consulting audit")}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{translate("Consulting audit")}</p>
          <div className="mt-1.5">
            <ConsultingScore entry={consultingSummary?.get(clientId)} showConfidence />
          </div>
          {consultingSummary?.get(clientId)?.latestAudit?.title ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{translate(consultingSummary.get(clientId)!.latestAudit!.title!)}</p>
          ) : null}
        </div>
        <a
          href={`/consulting/brands/by-client/${encodeURIComponent(clientId)}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md hover:border-primary hover:text-primary whitespace-nowrap"
        >
          {translate("Open consulting audit")}
        </a>
      </section>

      {/* Filter Bar */}
      <section
        aria-label={translate("Overview filters")}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4"
      >
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 pb-2">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{translate("Scope")}</span>
          </div>

          <div>
            <label htmlFor="ov-start" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {translate("Start date")}
              </label>
            <input
              id="ov-start"
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="ov-end" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {translate("End date")}
              </label>
            <input
              id="ov-end"
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          {isSampleClient(clientId) && <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => applyPreset('2026-11-08', '2026-11-14')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                periodStart === '2026-11-08' && periodEnd === '2026-11-14'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {translate("Nov 08–14")}
              </button>
            <button
              type="button"
              onClick={() => applyPreset('2026-11-01', '2026-11-07')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                periodStart === '2026-11-01' && periodEnd === '2026-11-07'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {translate("Nov 01–07")}
              </button>
            <button
              type="button"
              onClick={() => applyPreset('2026-11-01', '2026-11-14')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                periodStart === '2026-11-01' && periodEnd === '2026-11-14'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {translate("Nov 01–14")}
              </button>
          </div>}

          <div>
            <label htmlFor="ov-account" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {translate("Source Account")}
              </label>
            <select
              id="ov-account"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            >
              <option value="">{translate("All scoped accounts")}</option>
              {data.sourceAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ov-def" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {translate("Primary Conversion Definition")}
              </label>
            <select
              id="ov-def"
              value={definitionId}
              onChange={(e) => setDefinitionId(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md max-w-[230px]"
            >
              {data.definitions.map((def) => (
                <option key={def.id} value={def.id}>
                  {translate(def.canonicalName)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ov-comp" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {translate("Comparison Source")}
              </label>
            <select
              id="ov-comp"
              value={comparisonDefinitionId}
              onChange={(e) => setComparisonDefinitionId(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md max-w-[230px]"
            >
              <option value="none">{translate("None")}</option>
              {data.definitions.map((def) => (
                <option key={def.id} value={def.id}>
                  {translate(def.canonicalName)}
                </option>
              ))}
            </select>
          </div>

          {selectedCampaignId && (
            <button
              type="button"
              onClick={() => setSelectedCampaignId('')}
              className="px-2.5 py-1.5 text-xs font-mono border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 rounded-md cursor-pointer"
            >
              {translate("Campaign:")}{' '}{translate(selectedCampaignId)} ×
            </button>
          )}
        </div>
      </section>

      {/* KPI Strip */}
      <section aria-label={translate("Reconciled metrics summary")} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{translate(card.label)}</div>
            <div className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${card.highlight ?? 'text-slate-900 dark:text-slate-100'}`}>
              {translate(card.value)}
            </div>
            <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono leading-relaxed">
              {translate(card.sub)}
            </div>
          </div>
        ))}
      </section>

      {/* Platform blank-campaign rows are account totals: chosen per account, never added on top of campaign rows */}
      {summary.aggregateOnlyConversionCount > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <span className="font-semibold">{translate("Account-level totals excluded:")}</span>{' '}
          <span className="font-mono tabular-nums">{summary.aggregateOnlyConversionCount}</span> {translate("conversion(s) with blank")}{' '}
          <code className="font-mono">campaign_id</code> {translate("belong to accounts that also report by campaign, so they are not added on top.")}</div>
      )}
      {data.platformAggregateOnlyAccountIds.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <span className="font-semibold">{translate("Includes account-level totals:")}</span>{' '}
          {translate("these accounts report platform conversions without campaign rows, so their totals count but campaign drill-down shows none:")}{' '}
          <span className="font-mono">{data.platformAggregateOnlyAccountIds
            .map((id) => data.sourceAccounts.find((acc) => acc.id === id)?.label ?? id).join(', ')}</span>
        </div>
      )}
      {data.timezoneNote && (
        <div role="note" className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          {translate(data.timezoneNote)}
        </div>
      )}

      {/* Daily Trend Chart / Accessible Table Equivalent */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {translate("Daily Spend vs. Platform & Independent Conversions")}
              </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translate(data.selectedDefinition?.canonicalName ?? 'No primary definition')} {translate("· Comparison:")}{' '}{translate(' ')}
              {translate(data.comparisonDefinition?.canonicalName ?? 'None')}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                viewMode === 'chart'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {translate("Chart")}
              </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {translate("Daily Data Table")}
              </button>
          </div>
        </div>

        {translate(viewMode === 'chart' ? (
          <div className="h-72 w-full" aria-label={translate("Daily spend and conversions chart")}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.dailySeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--pmcas-line)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--pmcas-secondary-ink)' }} stroke="var(--pmcas-line)" />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'var(--pmcas-secondary-ink)' }} stroke="var(--pmcas-line)" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'var(--pmcas-secondary-ink)' }} stroke="var(--pmcas-line)" />
                <Tooltip
                  contentStyle={{ background: 'var(--pmcas-surface)', borderColor: 'var(--pmcas-line)', borderRadius: 8 }}
                  labelStyle={{ color: 'var(--pmcas-ink)' }}
                  itemStyle={{ color: 'var(--pmcas-ink)' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} formatter={(label) => <span className="text-slate-700 dark:text-slate-300">{translate(label)}</span>} />
                <Bar
                  yAxisId="left"
                  dataKey="spend"
                  name={translate(`Spend (${currency})`)}
                  fill="var(--pmcas-chart-spend)"
                  stroke="var(--pmcas-chart-spend-edge)"
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="platformConversions"
                  name={translate("Platform Conversions")}
                  stroke="var(--pmcas-chart-platform)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="independentConversions"
                  name={translate("Independent Conversions")}
                  stroke="var(--pmcas-chart-comparison)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3">{translate("Date")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Spend")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Impressions")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Clicks")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Platform Conv")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Independent Conv")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                {data.dailySeries.map((pt) => (
                  <tr key={pt.date}>
                    <td className="py-2 px-3">{translate(pt.date)}</td>
                    <td className="py-2 px-3 text-right">{translate(pt.spend.toFixed(2))}</td>
                    <td className="py-2 px-3 text-right">{translate(pt.impressions.toLocaleString())}</td>
                    <td className="py-2 px-3 text-right">{translate(pt.clicks.toLocaleString())}</td>
                    <td className="py-2 px-3 text-right">{translate(pt.platformConversions)}</td>
                    <td className="py-2 px-3 text-right">{translate(pt.independentConversions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      {/* Campaign Drilldown Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {translate("Campaign Fact Drill-Down")}
              </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translate("Click any campaign row to isolate its scoped metrics and reconciliation totals.")}
              </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-6">{translate("Campaign")}</th>
                <th className="py-3 px-3">{translate("Source")}</th>
                <th className="py-3 px-3 text-right">{translate("Spend")}</th>
                <th className="py-3 px-3 text-right">{translate("Clicks")}</th>
                <th className="py-3 px-3 text-right">{translate("CPC")}</th>
                <th className="py-3 px-3 text-right">{translate("Plat Conv")}</th>
                <th className="py-3 px-3 text-right">{translate("Indep Conv")}</th>
                <th className="py-3 px-3 text-right">{translate("CPA")}</th>
                <th className="py-3 px-6 text-right">{translate("ROAS")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {data.campaigns.map((row) => {
                const isSelected = selectedCampaignId === row.campaignId;
                return (
                  <tr
                    key={`${row.sourceAccountId}-${row.campaignId}`}
                    onClick={() =>
                      setSelectedCampaignId(isSelected ? '' : row.campaignId)
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-teal-50/70 dark:bg-teal-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-6">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{row.campaignName}</div>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400">{row.campaignId}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">{row.sourceLabel}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{translate(row.spend.toFixed(2))} {translate(row.currency)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{translate(row.clicks.toLocaleString())}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {translate(row.cpc !== null ? row.cpc.toFixed(2) : '—')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{translate(row.platformConversions)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{translate(row.independentConversions)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {translate(row.cpa !== null ? row.cpa.toFixed(2) : 'Unavailable')}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums">
                      {translate(row.roas !== null ? `${row.roas.toFixed(2)}×` : 'Unavailable')}
                    </td>
                  </tr>
                );
              })}
              {data.campaigns.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-sm text-slate-500">
                    {translate(t(locale, 'noData'))}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
