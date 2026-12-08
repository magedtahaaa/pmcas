import { formatNumber } from '../shared/format.ts';
import type { MetricAvailability, ReportSnapshot } from '../shared/types.ts';

/**
 * Plain-text report a client downloads from the portal. English lines; the portal route translates them.
 * Internal fields stay out: resolution notes, assignees, AI drafts and dataset revision ids.
 * Timestamps are shown as dates in the client's reporting time zone.
 */
export function buildClientReportLines(
  report: ReportSnapshot,
  client: { name: string; reportingTimezone: string },
): string[] {
  const m = report.snapshotMetrics;
  const currency = report.currency ?? '';
  const metric = (label: string, entry: MetricAvailability<number>, format: (value: number) => string) =>
    `- ${label}: ${entry.available && entry.value !== null ? format(entry.value) : 'Unavailable'}`;
  const money = (value: number) => `${formatNumber(value, 2)} ${currency}`.trim();
  const count = (value: number) => formatNumber(value, 0);
  const percent = (value: number) => `${formatNumber(value, 2)}%`;

  return [
    report.title,
    client.name,
    `Period: ${report.periodStart} — ${report.periodEnd}`,
    '',
    'Key metrics',
    metric('Spend', m.spend, money),
    metric('Impressions', m.impressions, count),
    metric('Clicks', m.clicks, count),
    metric('CTR', m.ctr, percent),
    metric('CPC', m.cpc, money),
    metric('Platform Conversions', m.platformConversions, count),
    metric('CPA', m.cpa, money),
    metric('ROAS', m.roas, (value) => `${formatNumber(value, 2)}x`),
    metric('Independent Conversions', m.independentConversions, count),
    metric('Conversion Discrepancy', m.discrepancyPct, percent),
    '',
    'What we checked',
    ...report.snapshotRuleResults.flatMap((rule) => [
      `- ${rule.ruleName} · ${rule.status}: ${rule.observedValue}. ${rule.reason}`,
      ...(rule.status === 'fail' && rule.recommendation ? [`  Recommended next step: ${rule.recommendation}`] : []),
    ]),
    '',
    'Findings',
    ...(report.snapshotFindings.length === 0
      ? ['- No open findings.']
      : report.snapshotFindings.map((finding) => `- ${finding.title} · ${finding.severity} · ${finding.status}`)),
    '',
    'Assumptions',
    ...report.assumptions
      .filter((assumption) => !assumption.startsWith('Audit snapshot bound to'))
      .map((assumption) => `- ${withLocalDates(assumption, client.reportingTimezone)}`),
  ];
}

export function withLocalDates(text: string, timeZone: string) {
  return text.replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/g, (iso) => {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  });
}
