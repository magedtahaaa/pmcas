import { translate } from '../localize.ts';
import { formatNumber } from '../../shared/format.ts';
import { formatLocalDateTime } from '../period.ts';
import React, { useEffect, useState } from 'react';
import { Check, Download, FileText, Sparkles } from 'lucide-react';
import { ApiError, apiFetch, downloadAuthorizedFile } from '../api.ts';
import { StatusIndicator } from '../components/StatusBadge.tsx';
import { AuditRun, Client, ReportSnapshot, Role } from '../../shared/types.ts';

interface ReportsScreenProps {
  clientId: string;
  role: Role;
}

export function ReportsScreen({ clientId, role }: ReportsScreenProps) {
  const [client, setClient] = useState<Client | null>(null);
  const [canExport, setCanExport] = useState(false);
  const [reports, setReports] = useState<ReportSnapshot[]>([]);
  const [runs, setRuns] = useState<AuditRun[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [newRunId, setNewRunId] = useState<string>('');
  const [newTitle, setNewTitle] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [geminiBusy, setGeminiBusy] = useState(false);
  const [summaryEnabled, setSummaryEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const [repRes, audRes, authRes] = await Promise.all([
        apiFetch<{ client: Client; canExport: boolean; reports: ReportSnapshot[] }>(
          `/api/clients/${encodeURIComponent(clientId)}/reports`
        ),
        apiFetch<{ runs: AuditRun[] }>(`/api/clients/${encodeURIComponent(clientId)}/audits`),
        apiFetch<{ geminiEnabled: boolean; geminiConfigured: boolean }>('/api/auth/status'),
      ]);
      setSummaryEnabled(authRes.geminiEnabled && authRes.geminiConfigured);
      setClient(repRes.client);
      setCanExport(repRes.canExport);
      setReports(repRes.reports);
      setRuns(audRes.runs.filter((r) => r.status === 'completed'));

      if (repRes.reports.length > 0 && !selectedReportId) {
        setSelectedReportId(repRes.reports[0].id);
      }
      const completed = audRes.runs.filter((run) => run.status === 'completed');
      if (!completed.some((run) => run.id === newRunId)) {
        setNewRunId(completed[0]?.id ?? '');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setReports([]);
    setSelectedReportId('');
    setNewRunId('');
    void loadReports();
  }, [clientId]);

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRunId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ report: ReportSnapshot }>(
        `/api/clients/${encodeURIComponent(clientId)}/reports`,
        {
          method: 'POST',
          body: JSON.stringify({ auditRunId: newRunId, title: newTitle || undefined }),
        }
      );
      setNewTitle('');
      await loadReports();
      setSelectedReportId(res.report.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create snapshot report.');
    } finally {
      setBusy(false);
    }
  };

  const handleGeminiDraft = async (reportId: string) => {
    setGeminiBusy(true);
    setError(null);
    try {
      await apiFetch<{ report: ReportSnapshot }>(
        `/api/clients/${encodeURIComponent(clientId)}/reports/${encodeURIComponent(reportId)}/draft-summary`,
        { method: 'POST' }
      );
      await loadReports();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate Gemini summary.');
    } finally {
      setGeminiBusy(false);
    }
  };

  const handleApproveGemini = async (reportId: string, approved: boolean) => {
    setGeminiBusy(true);
    setError(null);
    try {
      await apiFetch<{ report: ReportSnapshot }>(
        `/api/clients/${encodeURIComponent(clientId)}/reports/${encodeURIComponent(reportId)}/approve-summary`,
        {
          method: 'POST',
          body: JSON.stringify({ approved }),
        }
      );
      await loadReports();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to approve summary.');
    } finally {
      setGeminiBusy(false);
    }
  };

  const handleDownload = async (reportId: string, format: 'markdown' | 'metrics_csv' | 'findings_csv') => {
    setError(null);
    try {
      const ext = format === 'markdown' ? 'md' : 'csv';
      await downloadAuthorizedFile(
        `/api/clients/${encodeURIComponent(clientId)}/reports/${encodeURIComponent(reportId)}/download?format=${format}`,
        `${reportId}.${ext}`
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Download denied or failed.');
    }
  };

  const togglePublication = async (report: ReportSnapshot) => {
    setBusy(true); setError(null);
    try {
      await apiFetch('/api/clients/' + encodeURIComponent(clientId) + '/reports/' + encodeURIComponent(report.id) + '/publication', {
        method: 'POST', body: JSON.stringify({ published: !report.publishedAt }),
      });
      await loadReports();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to publish report.'); }
    finally { setBusy(false); }
  };

  const selected = reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null;

  if (loading && reports.length === 0) {
    return <div className="text-sm text-slate-500">{translate("Loading snapshot reports...")}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {client?.name} {translate("· Snapshot Reports & Exports")}
              </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Immutable reports bound to audit runs and dataset revisions. Historical reports reproduce prior revisions even after newer corrections.")}
              </p>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-lg px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {translate(error)}
        </div>
      )}

      {role !== 'viewer' && canExport && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            {translate("Generate New Snapshot Report")}
              </h2>
          <form onSubmit={handleCreateSnapshot} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="rep-run" className="block text-xs text-slate-500 mb-1">
                {translate("Completed Audit Run")}
              </label>
              <select
                id="rep-run"
                value={newRunId}
                onChange={(e) => setNewRunId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {translate(r.id)} ({translate(r.periodStart)}..{translate(r.periodEnd)})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="rep-title" className="block text-xs text-slate-500 mb-1">
                {translate("Report Title (optional)")}
              </label>
              <input
                id="rep-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={translate("e.g., Post-Correction Verification Report")}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !newRunId}
              className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              {translate(busy ? 'Creating...' : 'Create Snapshot Report')}
            </button>
          </form>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {translate("Saved Snapshots (")}{' '}{translate(reports.length)})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {reports.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedReportId(rep.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  selected?.id === rep.id
                    ? 'bg-teal-50/70 dark:bg-teal-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="text-xs font-mono text-slate-500">
                  {translate(rep.id)} {translate("· Run")}{' '}{translate(rep.auditRunId)}
                </div>
                <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {translate(rep.title)}
                </div>
                <div className="mt-1 text-xs font-mono text-slate-500">
                  {translate(rep.periodStart)}..{translate(rep.periodEnd)} · {translate(rep.currency ?? 'Mixed')} {translate("· Rule v")}{' '}{translate(rep.ruleVersion)}
                </div>
              </button>
            ))}
            {reports.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                {translate("No snapshot reports created yet.")}</div>
            )}
          </div>
        </section>

        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-6">
          {translate(selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {translate("Snapshot")}{' '}{translate(selected.id)} {translate("· Template")}{' '}{translate(selected.templateVersion)} {translate("· Created")}{' '}{formatLocalDateTime(selected.createdAt)}
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {translate(selected.title)}
                  </h2>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {translate("Definition:")}{' '}{translate(selected.definitionName)} {translate("· Comparison:")}{' '}{translate(selected.comparisonDefinitionName ?? 'None')}
                  </div>
                </div>

                {translate(canExport ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(selected.id, 'markdown')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{translate("Report (.md)")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(selected.id, 'metrics_csv')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{translate("Metrics CSV")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(selected.id, 'findings_csv')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{translate("Findings CSV")}</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-mono text-amber-700 dark:text-amber-400">
                    {translate("Export permission not granted for your account")}</span>
                ))}
              </div>

              {/* Snapshot Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums text-xs">
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                  <div className="text-slate-500 font-sans">{translate("Spend")}</div>
                  <div className="mt-1 text-base font-semibold">
                    {translate(selected.snapshotMetrics.spend.available
                      ? `${formatNumber(selected.snapshotMetrics.spend.value ?? 0, 2)} ${selected.currency ?? ''}`
                      : 'Unavailable')}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                  <div className="text-slate-500 font-sans">{translate("Platform / Indep Conv")}</div>
                  <div className="mt-1 text-base font-semibold">
                    {translate(selected.snapshotMetrics.platformConversions.value ?? '—')} / {translate(selected.snapshotMetrics.independentConversions.value ?? '—')}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                  <div className="text-slate-500 font-sans">{translate("CPA / ROAS")}</div>
                  <div className="mt-1 text-base font-semibold">
                    {translate(selected.snapshotMetrics.cpa.value?.toFixed(2) ?? '—')} / {translate(selected.snapshotMetrics.roas.value?.toFixed(2) ?? '—')}×
                  </div>
                </div>
                <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-md">
                  <div className="text-slate-500 font-sans">{translate("Discrepancy")}</div>
                  <div className="mt-1 text-base font-semibold">
                    {translate(selected.snapshotMetrics.discrepancyPct.available
                      ? `${selected.snapshotMetrics.discrepancyPct.value?.toFixed(2)}%`
                      : 'Unavailable')}
                  </div>
                </div>
              </div>

              {/* Optional Gemini Summary Draft */}
              <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-md space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                    <span>{translate("Optional AI Executive Summary Draft")}</span>
                    {selected.geminiDraftSummary && (
                      <StatusIndicator
                        tone={selected.geminiApproved ? 'pass' : 'warning'}
                        label={translate(selected.geminiApproved ? 'Analyst approved for export' : 'Draft · Unapproved')}
                      />
                    )}
                  </div>
                  {role !== 'viewer' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={geminiBusy || !summaryEnabled}
                        onClick={() => handleGeminiDraft(selected.id)}
                        title={!summaryEnabled ? translate('Gemini summaries require configuration in workspace settings.') : undefined}
                        className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                      >
                        {translate(geminiBusy ? 'Drafting...' : selected.geminiDraftSummary ? 'Regenerate Draft' : 'Draft with Gemini')}
                      </button>
                      {selected.geminiDraftSummary && !selected.geminiApproved && (
                        <button
                          type="button"
                          disabled={geminiBusy}
                          onClick={() => handleApproveGemini(selected.id, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded hover:bg-emerald-800 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{translate("Approve for Export")}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {!summaryEnabled && <span className="mb-2 block">{translate('Gemini summaries are disabled. Report exports are ready to use.')}</span>}
                  {translate(selected.geminiDraftSummary ??
                    'Deterministic report exports work fully without Gemini. Optionally draft an executive summary strictly from aggregated snapshot metrics and finding IDs.')}
                </p>
              </div>

              <div className="portal-publication">
                <div><strong>{translate('Client report visibility')}</strong><p>{translate(selected.publishedAt ? 'Published in the client portal' : 'Internal draft. Publish when the client report is ready.')}</p></div>
                <div className="flex flex-wrap gap-2">
                  <a className="public-button secondary" target="_blank" rel="noopener"
                    href={`/report-view/data-check/${encodeURIComponent(selected.id)}?client=${encodeURIComponent(clientId)}`}>
                    {translate('Preview as the client sees it')}
                  </a>
                  {role === 'workspace_admin' && <button type="button" disabled={busy} className="public-button secondary" onClick={() => void togglePublication(selected)}>
                    {translate(selected.publishedAt ? 'Unpublish report' : 'Publish to client')}
                  </button>}
                </div>
              </div>

              {/* Assumptions & Revisions */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {translate("Assumptions & Immutable Provenance")}</h3>
                <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  {selected.assumptions.map((a, idx) => (
                    <li key={idx}>{translate(a)}</li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              {translate("Select a report snapshot to preview or download.")}</div>
          ))}
        </section>
      </div>
    </div>
  );
}
