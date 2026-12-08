import { translate } from '../localize.ts';
import { defaultPeriod } from '../period.ts';
import React, { useEffect, useState } from 'react';
import { ArrowRight, Play, ShieldAlert } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import { StatusIndicator } from '../components/StatusBadge.tsx';
import {
  AuditRun,
  Client,
  ConversionDefinition,
  JobRecord,
  Role,
  SourceAccount,
} from '../../shared/types.ts';

interface AuditsScreenProps {
  clientId: string;
  role: Role;
  onViewFindings: () => void;
}

export function AuditsScreen({ clientId, role, onViewFindings }: AuditsScreenProps) {
  const [runs, setRuns] = useState<AuditRun[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [definitions, setDefinitions] = useState<ConversionDefinition[]>([]);
  const [accounts, setAccounts] = useState<SourceAccount[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');

  const [periodStart, setPeriodStart] = useState(() => defaultPeriod(clientId).start);
  const [periodEnd, setPeriodEnd] = useState(() => defaultPeriod(clientId).end);
  const [definitionId, setDefinitionId] = useState('');
  const [comparisonDefinitionId, setComparisonDefinitionId] = useState('');
  const [lastJob, setLastJob] = useState<JobRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [auditsRes, dataRes] = await Promise.all([
        apiFetch<{ runs: AuditRun[] }>(`/api/clients/${encodeURIComponent(clientId)}/audits`),
        apiFetch<{ client: Client; definitions: ConversionDefinition[]; sourceAccounts: SourceAccount[] }>(
          `/api/clients/${encodeURIComponent(clientId)}/data`
        ),
      ]);
      setRuns(auditsRes.runs);
      setClient(dataRes.client);
      setDefinitions(dataRes.definitions);
      setAccounts(dataRes.sourceAccounts);

      if (auditsRes.runs.length > 0 && !selectedRunId) {
        setSelectedRunId(auditsRes.runs[0].id);
      }
      const primary = dataRes.definitions.find((d) => d.origin === 'ad_platform') ?? dataRes.definitions[0];
      const comp = dataRes.definitions.find((d) => d.origin === 'independent_analytics');
      if (!definitionId && primary) setDefinitionId(primary.id);
      if (!comparisonDefinitionId && comp) setComparisonDefinitionId(comp.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load audits.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRuns([]);
    setSelectedRunId('');
    setDefinitionId('');
    setComparisonDefinitionId('');
    setLastJob(null);
    void loadAll();
  }, [clientId]);

  const pendingJob = lastJob?.status === 'queued' || lastJob?.status === 'running';
  const pendingRun = runs.some((run) => run.status === 'queued' || run.status === 'running');
  useEffect(() => {
    if (!pendingJob && !pendingRun) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const [auditResult, jobResult] = await Promise.all([
          apiFetch<{ runs: AuditRun[] }>('/api/clients/' + encodeURIComponent(clientId) + '/audits'),
          pendingJob && lastJob && apiFetch<{ job: JobRecord }>('/api/clients/' + encodeURIComponent(clientId) + '/jobs/' + encodeURIComponent(lastJob.id)),
        ]);
        if (cancelled) return;
        setRuns(auditResult.runs);
        if (jobResult) setLastJob(jobResult.job);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to refresh audit status.');
      }
    }, 1100);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [clientId, lastJob?.id, pendingJob, pendingRun]);

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const scopeAccountIds = accounts.filter((a) => a.status !== 'disconnected').map((a) => a.id);
      const res = await apiFetch<{ run: AuditRun; job: JobRecord }>(
        `/api/clients/${encodeURIComponent(clientId)}/audits`,
        {
          method: 'POST',
          body: JSON.stringify({
            periodStart,
            periodEnd,
            definitionId,
            comparisonDefinitionId: comparisonDefinitionId || null,
            scopeAccountIds,
          }),
        }
      );
      setLastJob(res.job);
      await loadAll();
      setSelectedRunId(res.run.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to launch audit.');
    } finally {
      setBusy(false);
    }
  };

  const selectedRun = runs.find((r) => r.id === selectedRunId) ?? runs[0] ?? null;

  if (loading && runs.length === 0) {
    return <div className="text-sm text-slate-500">{translate("Loading audit runs...")}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {client?.name} {translate("· Deterministic Audits")}
              </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {translate("Evaluate AUD-01 through AUD-05 against immutable active dataset revisions and conversion definitions.")}
              </p>
        </div>
        <button
          type="button"
          onClick={onViewFindings}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span>{translate("Inspect findings")}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-lg px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {translate(error)}
        </div>
      )}

      {role !== 'viewer' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {translate("Start New Audit Run")}
              </h2>
          <form onSubmit={handleRunAudit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label htmlFor="aud-start" className="block text-xs text-slate-500 mb-1">
                {translate("Start date")}
              </label>
              <input
                id="aud-start"
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="aud-end" className="block text-xs text-slate-500 mb-1">
                {translate("End date")}
              </label>
              <input
                id="aud-end"
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="aud-def" className="block text-xs text-slate-500 mb-1">
                {translate("Primary Definition")}
              </label>
              <select
                id="aud-def"
                value={definitionId}
                onChange={(e) => setDefinitionId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                {definitions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {translate(d.canonicalName)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="aud-comp" className="block text-xs text-slate-500 mb-1">
                {translate("Comparison Source")}
              </label>
              <select
                id="aud-comp"
                value={comparisonDefinitionId}
                onChange={(e) => setComparisonDefinitionId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="">{translate("None")}</option>
                {definitions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {translate(d.canonicalName)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={busy || !definitionId}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{translate(busy ? 'Evaluating...' : 'Run audit')}</span>
            </button>
          </form>
          {lastJob && (
            <p className="mt-3 text-xs font-mono text-slate-600 dark:text-slate-400">
              {translate("Job")}{' '}{translate(lastJob.id)} {translate("· Status:")}{' '}{translate(lastJob.status)} {translate("· Attempts:")}{' '}{translate(lastJob.attempts)}/{translate(lastJob.maxAttempts)} {translate("· Progress:")}{' '}{translate(lastJob.progressCurrent)}/{translate(lastJob.progressTotal)}
            </p>
          )}
        </section>
      )}

      {/* Past Runs */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{translate("Audit Run History")}
              </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-2.5 px-6">{translate("Run ID")}</th>
                <th className="py-2.5 px-3">{translate("Period")}</th>
                <th className="py-2.5 px-3">{translate("Rule Set")}</th>
                <th className="py-2.5 px-3">{translate("Revisions")}</th>
                <th className="py-2.5 px-3">{translate("Status")}</th>
                <th className="py-2.5 px-6 text-right">{translate("Outcomes (Pass / Fail / Insuff)")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    {translate('No data checks yet. Run the first check above once data is imported.')}
                  </td>
                </tr>
              ) : null}
              {runs.map((run) => {
                const passCount = run.results.filter((r) => r.status === 'pass').length;
                const failCount = run.results.filter((r) => r.status === 'fail').length;
                const insuffCount = run.results.filter((r) => r.status === 'insufficient_evidence').length;
                const active = selectedRun?.id === run.id;
                return (
                  <tr
                    key={run.id}
                    onClick={() => setSelectedRunId(run.id)}
                    className={`cursor-pointer ${
                      active ? 'bg-teal-50/60 dark:bg-teal-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-6 font-mono font-medium text-slate-900 dark:text-slate-100">{translate(run.id)}</td>
                    <td className="py-3 px-3 font-mono">{translate(run.periodStart)}..{translate(run.periodEnd)}</td>
                    <td className="py-3 px-3 font-mono">v{translate(run.ruleConfigVersion)}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{translate(run.revisionIds.length)} {translate("active")}</td>
                    <td className="py-3 px-3">
                      <StatusIndicator
                        tone={run.status === 'completed' ? 'pass' : run.status === 'failed' ? 'fail' : 'info'}
                        label={translate(run.status)}
                      />
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums">
                      {translate(passCount)} / <span className={failCount > 0 ? 'text-red-700 dark:text-red-400 font-semibold' : ''}>{translate(failCount)}</span> / {translate(insuffCount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Selected Run Rule Results */}
      {selectedRun && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {translate("Rule Evaluation Details ·")}{' '}{translate(selectedRun.id)}
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {translate("Snapshots:")}{' '}{translate(selectedRun.revisionIds.join(', '))}
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {selectedRun.results.map((res) => (
              <div key={res.id} className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {translate(res.ruleId)} · {translate(res.ruleName)}
                    </span>
                    <StatusIndicator
                      tone={res.status === 'pass' ? 'pass' : res.status === 'fail' ? 'fail' : 'warning'}
                      label={
                        translate(res.status === 'insufficient_evidence'
                          ? 'Insufficient evidence'
                          : `${res.status.toUpperCase()} · ${res.severity} impact`)
                      }
                    />
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{translate(res.reason)}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {translate("Recommended action:")}{' '}{translate(res.recommendation)}
                  </p>
                </div>
                <div className="lg:text-right shrink-0 space-y-1 font-mono text-xs tabular-nums">
                  <div className="text-slate-900 dark:text-slate-100 font-medium">
                    {translate("Observed:")}{' '}{translate(res.observedValue)}
                  </div>
                  <div className="text-slate-500">{translate("Threshold:")}{' '}{translate(res.thresholdValue)}</div>
                  {res.numerator !== null && res.denominator !== null && (
                    <div className="text-slate-500">
                      {translate("Ratio inputs:")}{' '}{translate(res.numerator)} / {translate(res.denominator)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
