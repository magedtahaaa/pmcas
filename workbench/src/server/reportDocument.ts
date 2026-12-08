import type { ClientReportDocument, ClientReportItem, ClientReportTone } from '../../../branding/client-report.ts';
import { collectUserText, translateForLocale } from '../client/localize.ts';
import { formatNumber } from '../shared/format.ts';
import type { MetricAvailability, ReportSnapshot } from '../shared/types.ts';
import { withLocalDates } from './clientReport.ts';

const SEVERITY_TONE: Record<string, ClientReportTone> = { high: 'risk', medium: 'needs', low: 'neutral' };
const RULE_TONE: Record<string, ClientReportTone> = { fail: 'risk', pass: 'strong', insufficient_evidence: 'neutral' };

/** Left-to-right isolation keeps values such as "9,538.73 SAR" in order inside right-to-left text. */
const isolate = (value: string, locale: 'ar' | 'en') => (locale === 'ar' ? `⁦${value}⁩` : value);

/** Amounts such as "624.84 SAR" or "27.27%" inside translated Arabic sentences, kept in reading order. */
const AMOUNT = /(?:[A-Z]{3}\s?)?\d[\d,]*(?:\.\d+)?(?:\s?(?:[A-Z]{3}\b|%|x\b))?/g;
const isolateAmounts = (text: string, locale: 'ar' | 'en') =>
  locale === 'ar' ? text.replace(AMOUNT, (match) => `⁦${match}⁩`) : text;

/** A "label: value" pair as one right-to-left unit, so English labels such as CTR do not reorder the line. */
const pair = (label: string, value: string, locale: 'ar' | 'en') =>
  locale === 'ar' ? `⁧${label}: ${value}⁩` : `${label}: ${value}`;

function issuedOn(iso: string, timeZone: string, locale: 'ar' | 'en') {
  const options: Intl.DateTimeFormatOptions = { timeZone, year: 'numeric', month: 'short', day: 'numeric' };
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-US', options).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * A published data-check snapshot as a client report document, in the same shape as the consulting report.
 * Same content rules as the plain-text download: no resolution notes, assignees, AI drafts or revision ids.
 * Built in English and translated as a whole; the client's own names are kept as written.
 */
export function buildDataCheckDocument(
  report: ReportSnapshot,
  client: { name: string; reportingTimezone: string },
  { locale, reference }: { locale: 'ar' | 'en'; reference: string },
): ClientReportDocument {
  const m = report.snapshotMetrics;
  const currency = report.currency ?? '';
  const keep = [client.name, report.title, ...collectUserText(report)];
  const tr = (text: string) => translateForLocale(text, locale, keep);
  const value = (entry: MetricAvailability<number>, format: (n: number) => string) =>
    entry.available && entry.value !== null ? isolate(format(entry.value), locale) : tr('Unavailable');
  const money = (n: number) => `${formatNumber(n, 2)} ${currency}`.trim();
  const count = (n: number) => formatNumber(n, 0);
  const percent = (n: number) => `${formatNumber(n, 2)}%`;

  const checks: ClientReportItem[] = report.snapshotRuleResults.map((rule) => ({
    title: tr(rule.ruleName),
    tags: [{ label: tr(rule.status), tone: RULE_TONE[rule.status] ?? 'neutral' }],
    body: isolateAmounts(tr(rule.reason), locale),
    fields: [
      { label: tr('Observed'), value: isolateAmounts(tr(rule.observedValue), locale) },
      ...(rule.status === 'fail' && rule.recommendation ? [{ label: tr('Recommended next step'), value: isolateAmounts(tr(rule.recommendation), locale) }] : []),
    ],
  }));
  const findings: ClientReportItem[] = report.snapshotFindings.map((finding) => ({
    title: isolateAmounts(tr(finding.title), locale),
    tags: [
      { label: tr(finding.severity), tone: SEVERITY_TONE[finding.severity] ?? 'neutral' },
      { label: tr(finding.status) },
    ],
  }));
  const assumptions: ClientReportItem[] = report.assumptions
    .filter((assumption) => !assumption.startsWith('Audit snapshot bound to'))
    .map((assumption) => ({ title: tr(withLocalDates(assumption, client.reportingTimezone)) }));

  return {
    schema: 1,
    kind: 'data-check',
    locale,
    title: tr('Data check report'),
    subtitle: `${report.title} · ${isolate(`${report.periodStart} — ${report.periodEnd}`, locale)}`,
    clientName: client.name,
    reference,
    version: null,
    issuedOn: issuedOn(report.publishedAt ?? report.createdAt, client.reportingTimezone, locale),
    labels: {
      reference: tr('Reference'),
      version: tr('Version'),
      issuedOn: tr('Issued on'),
      summary: tr('Key metrics'),
      poweredBy: 'Powered by PMCAS',
    },
    tiles: [
      { label: tr('Spend'), value: value(m.spend, money) },
      { label: tr('Platform Conversions'), value: value(m.platformConversions, count) },
      { label: tr('Independent Conversions'), value: value(m.independentConversions, count) },
      { label: tr('Conversion Discrepancy'), value: value(m.discrepancyPct, percent) },
    ],
    summary: [
      [
        pair(tr('Impressions'), value(m.impressions, count), locale),
        pair(tr('Clicks'), value(m.clicks, count), locale),
        pair(tr('CTR'), value(m.ctr, percent), locale),
        pair(tr('CPC'), value(m.cpc, money), locale),
        pair(tr('CPA'), value(m.cpa, money), locale),
        pair(tr('ROAS'), value(m.roas, (n) => `${formatNumber(n, 2)}x`), locale),
      ].join(' · '),
    ],
    sections: [
      { title: tr('What we checked'), items: checks, empty: tr('No checks in this report.') },
      { title: tr('Findings'), items: findings, empty: tr('No open findings.') },
      { title: tr('Assumptions'), items: assumptions },
    ],
    disclaimer: tr('Figures come from the files you shared for this period. Each check is a fixed, explainable rule; read the results together with the assumptions above.'),
  };
}
