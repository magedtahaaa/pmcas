import React, { useEffect, useState } from 'react';
import { apiFetch } from './api.ts';
import { translate } from './localize.ts';

export interface ConsultingClientSummary {
  clientId: string;
  /** Client-portal sign-up status, when the client registered through the portal. */
  portalStatus: 'pending' | 'approved' | 'suspended' | null;
  dataChecks: { hasData: boolean; completedRuns: number; openFindings: number; highSeverity: number };
  brandId: string | null;
  brandName: string | null;
  latestAudit: {
    id: string;
    title: string | null;
    overallScore: number | null;
    overallRisk: string | null;
    overallConfidence: string | null;
    auditDate: string | null;
  } | null;
}

/** Consulting status per client (linked brand + latest audit) from the unified server. */
export function useConsultingSummary() {
  const [summary, setSummary] = useState<Map<string, ConsultingClientSummary> | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ clients: ConsultingClientSummary[] }>('/api/consulting/summary')
      .then((body) => {
        if (!cancelled) setSummary(new Map(body.clients.map((entry) => [entry.clientId, entry])));
      })
      .catch(() => {
        if (!cancelled) setSummary(new Map());
      });
    return () => { cancelled = true; };
  }, []);

  return summary;
}

const RISK_STYLES: Record<string, { label: string; className: string }> = {
  STRONG: { label: 'Strong', className: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900' },
  NEEDS_IMPROVEMENT: { label: 'Needs improvement', className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900' },
  RISK_AREA: { label: 'Risk area', className: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900' },
  CRITICAL_GAP: { label: 'Critical gap', className: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900' },
};

const CONFIDENCE_LABELS: Record<string, string> = {
  LOW: 'Low confidence',
  MEDIUM: 'Medium confidence',
  HIGH: 'High confidence',
};

export function RiskPill({ risk }: { risk: string | null }) {
  const style = risk ? RISK_STYLES[risk] : undefined;
  if (!style) return null;
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${style.className}`}>
      {translate(style.label)}
    </span>
  );
}

/** Score out of 100 with its risk level (and optionally confidence), or a "not started" note. */
export function ConsultingScore({ entry, showConfidence = false }: { entry: ConsultingClientSummary | undefined; showConfidence?: boolean }) {
  const audit = entry?.latestAudit;
  if (!entry?.brandId) {
    return <span className="text-xs text-slate-500 dark:text-slate-400">{translate('Not linked')}</span>;
  }
  if (!audit || audit.overallScore === null) {
    return <span className="text-xs text-slate-500 dark:text-slate-400">{translate('Audit not started')}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
        <bdi dir="ltr">{Math.floor(audit.overallScore + 1e-9)} / 100</bdi>
      </span>
      <RiskPill risk={audit.overallRisk} />
      {showConfidence && audit.overallConfidence && CONFIDENCE_LABELS[audit.overallConfidence] ? (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{translate(CONFIDENCE_LABELS[audit.overallConfidence])}</span>
      ) : null}
    </span>
  );
}

/** Open data-check issues for a client: count plus high-severity count. */
export function DataCheckStatus({ entry }: { entry: ConsultingClientSummary | undefined }) {
  if (!entry) return <span className="text-xs text-slate-400">—</span>;
  const { hasData, completedRuns, openFindings, highSeverity } = entry.dataChecks;
  // "No open issues" only means something once data was imported and checked at least once.
  if (!hasData || (completedRuns === 0 && openFindings === 0)) {
    return (
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {translate(hasData ? 'Data received · not checked yet' : 'No data yet')}
      </span>
    );
  }
  if (openFindings === 0) {
    return (
      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900">
        {translate('No open issues')}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
      <span>{translate('Open issues')}: <bdi className="font-mono tabular-nums">{openFindings}</bdi></span>
      {highSeverity > 0 ? (
        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900">
          {translate('High')}: <bdi className="ms-1 font-mono tabular-nums">{highSeverity}</bdi>
        </span>
      ) : null}
    </span>
  );
}
