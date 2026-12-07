import { translate } from '../localize.ts';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload, XCircle } from 'lucide-react';
import { ApiError, apiFetch, downloadAuthorizedFile } from '../api.ts';
import { StatusIndicator } from '../components/StatusBadge.tsx';
import {
  Client,
  ConversionDefinition,
  CreditDateConvention,
  DatasetRevision,
  ImportRowError,
  ImportType,
  JobRecord,
  Role,
  SourceAccount,
} from '../../shared/types.ts';

interface DataInventoryResponse {
  client: Client;
  sourceAccounts: SourceAccount[];
  definitions: ConversionDefinition[];
  revisions: DatasetRevision[];
  jobs: JobRecord[];
}

interface PreviewResponse {
  valid: boolean;
  headers: string[];
  detectedPeriodStart: string | null;
  detectedPeriodEnd: string | null;
  rowCount: number;
  errors: ImportRowError[];
  previewRows: Record<string, string>[];
  warnings: string[];
  willReplaceRevisions: Array<{
    id: string;
    fileName: string;
    periodStart: string;
    periodEnd: string;
    rowCount: number;
  }>;
  idempotentDuplicateRevisionId: string | null;
}

interface DataImportsScreenProps {
  clientId: string;
  role: Role;
}

const SAMPLE_PARTIAL_OVERLAP = `date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks
2026-11-12,act_884102991,CMP-104,Paid Social — Winter Launch,USD,68.00,5100,45
2026-11-14,act_884102991,CMP-104,Paid Social — Winter Launch,USD,68.00,5200,46`;

const SAMPLE_CORRECTION_CAMPAIGN = `date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks
2026-11-01,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-02,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-03,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-04,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-05,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-06,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-07,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-08,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5000,42
2026-11-09,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5050,43
2026-11-10,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5100,44
2026-11-11,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5120,45
2026-11-12,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5150,46
2026-11-13,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5180,47
2026-11-14,act_884102991,CMP-104,Paid Social — Winter Launch,USD,65.00,5200,48`;

const SAMPLE_INVALID_DUPLICATE = `date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks
2026-11-14,412-889-1024,CMP-102,Search — Performance Running,USD,75.00,1000,15
2026-11-14,412-889-1024,CMP-102,Search — Performance Running,USD,75.00,1000,15`;

export function DataImportsScreen({ clientId, role }: DataImportsScreenProps) {
  const [inventory, setInventory] = useState<DataInventoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [importType, setImportType] = useState<ImportType>('campaign_csv');
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [dateConvention, setDateConvention] = useState<CreditDateConvention>('click_date');
  const [sourceTimezone, setSourceTimezone] = useState('America/New_York');
  const [fileName, setFileName] = useState('custom_upload.csv');
  const [rawCsv, setRawCsv] = useState('');
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});

  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [commitMessage, setCommitMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DataInventoryResponse>(`/api/clients/${encodeURIComponent(clientId)}/data`);
      setInventory(res);
      setSourceTimezone(res.client.reportingTimezone);
      const firstMatch = res.sourceAccounts.find((a) =>
        importType === 'campaign_csv' ? a.mode === 'campaign_media' : a.mode === 'independent_conversion'
      ) ?? res.sourceAccounts[0];
      if (firstMatch) setSourceAccountId(firstMatch.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load datasets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPreview(null);
    setCommitMessage(null);
    setRawCsv('');
    void loadInventory();
  }, [clientId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a CSV file no larger than 5 MiB.');
      return;
    }
    try {
      const text = await file.text();
      setFileName(file.name);
      setRawCsv(text);
      setPreview(null);
      setCommitMessage(null);
    } catch {
      setError('The selected file could not be read.');
    }
  };

  const loadPreset = (name: string, csv: string, type: ImportType, accountHint: string) => {
    setImportType(type);
    setColumnMap({});
    setFileName(name);
    setRawCsv(csv);
    setPreview(null);
    setCommitMessage(null);
    const matched = inventory?.sourceAccounts.find((a) => a.id.includes(accountHint));
    if (matched) setSourceAccountId(matched.id);
  };

  const handlePreview = async () => {
    setBusy(true);
    setError(null);
    setCommitMessage(null);
    try {
      const res = await apiFetch<PreviewResponse>(
        `/api/clients/${encodeURIComponent(clientId)}/imports/preview`,
        {
          method: 'POST',
          body: JSON.stringify({
            rawCsv,
            fileName,
            type: importType,
            sourceAccountId,
            dateConvention,
            sourceTimezone,
            columnMap: Object.fromEntries(Object.entries(columnMap).filter(([, header]) => header.trim())),
          }),
        }
      );
      setPreview(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Preview failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCommit = async () => {
    setBusy(true);
    setError(null);
    setCommitMessage(null);
    try {
      const res = await apiFetch<{ job: JobRecord; revision: DatasetRevision; idempotentReplay: boolean }>(
        `/api/clients/${encodeURIComponent(clientId)}/imports`,
        {
          method: 'POST',
          body: JSON.stringify({
            rawCsv,
            fileName,
            type: importType,
            sourceAccountId,
            dateConvention,
            sourceTimezone,
            columnMap: Object.fromEntries(Object.entries(columnMap).filter(([, header]) => header.trim())),
          }),
        }
      );
      setCommitMessage(
        res.idempotentReplay
          ? `Idempotent replay: returned existing active revision ${res.revision.id}.`
          : `Committed revision ${res.revision.id} (${res.revision.rowCount} rows, job ${res.job.status}).`
      );
      await loadInventory();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Commit failed.');
      }
      await loadInventory();
    } finally {
      setBusy(false);
    }
  };

  if (loading && !inventory) {
    return <div className="text-sm text-slate-500">{translate("Loading dataset inventory...")}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {translate(inventory?.client.name)} {translate("· Data & CSV Imports")}
              </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Validate campaign or independent conversion CSVs, preview revision replacement impact, and track source freshness.")}
              </p>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-lg px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {translate(error)}
        </div>
      )}

      {commitMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-lg px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{translate(commitMessage)}</span>
        </div>
      )}

      {/* CSV Import Panel (Analysts & Admins only) */}
      {role !== 'viewer' && inventory && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {translate("Import CSV Batch")}
              </h2>
            </div>

            {clientId === 'client-velox' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">{translate("Test fixtures:")}</span>
                <button
                  type="button"
                  onClick={() => loadPreset('meta_partial_overlap_nov12_14.csv', SAMPLE_PARTIAL_OVERLAP, 'campaign_csv', 'meta')}
                  className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {translate("Load Partial Overlap (Nov 12–14)")}
              </button>
                <button
                  type="button"
                  onClick={() => loadPreset('meta_full_correction_nov01_14.csv', SAMPLE_CORRECTION_CAMPAIGN, 'campaign_csv', 'meta')}
                  className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {translate("Load Full Correction (Nov 01–14)")}
              </button>
                <button
                  type="button"
                  onClick={() => loadPreset('invalid_duplicate_grain.csv', SAMPLE_INVALID_DUPLICATE, 'campaign_csv', 'gads')}
                  className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {translate("Load Duplicate-Grain Error Sample")}
              </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="imp-type" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {translate("Dataset Type")}
              </label>
              <select
                id="imp-type"
                value={importType}
                onChange={(e) => setImportType(e.target.value as ImportType)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="campaign_csv">{translate("Campaign Daily CSV")}</option>
                <option value="conversion_csv">{translate("Conversion Totals CSV")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="imp-acc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {translate("Target Source Account")}
              </label>
              <select
                id="imp-acc"
                value={sourceAccountId}
                onChange={(e) => { setSourceAccountId(e.target.value); setPreview(null); }}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                {inventory.sourceAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {translate(acc.label)} ({translate(acc.currency)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="imp-conv" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {translate("Date Convention")}
              </label>
              <select
                id="imp-conv"
                value={dateConvention}
                onChange={(e) => { setDateConvention(e.target.value as CreditDateConvention); setPreview(null); }}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="click_date">{translate("Click Date")}</option>
                <option value="conversion_date">{translate("Conversion Date")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="imp-tz" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {translate("Source Timezone")}
              </label>
              <input
                id="imp-tz"
                type="text"
                value={sourceTimezone}
                onChange={(e) => { setSourceTimezone(e.target.value); setPreview(null); }}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="imp-csv" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {translate("CSV Content (")}{' '}{translate(fileName)})
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{translate("Choose .csv file")}</span>
                <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
              </label>
            </div>
            <textarea
              id="imp-csv"
              rows={5}
              value={rawCsv}
              onChange={(e) => {
                setRawCsv(e.target.value);
                setPreview(null);
              }}
              placeholder={
                (importType === 'campaign_csv'
                  ? 'date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks'
                  : 'date,source_account_id,campaign_id,event_key,conversions,conversion_value,currency,attribution_window')
              }
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          <details className="rounded-md border border-slate-200 p-3 dark:border-slate-700">
            <summary className="cursor-pointer text-sm font-medium">{translate("Map CSV columns")}
              </summary>
            <p className="mt-2 text-xs text-slate-500">{translate("Enter the header from your file for any column named differently.")}
              </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(importType === 'campaign_csv'
                ? ['date','account_id','campaign_id','campaign_name','currency','spend','impressions','clicks']
                : ['date','source_account_id','campaign_id','event_key','conversions','conversion_value','currency','attribution_window']
              ).map((name) => (
                <label key={name} className="text-xs">
                  {translate(name)}
                  <input value={columnMap[name] ?? ''} placeholder={translate(name)}
                    onChange={(e) => { setColumnMap((previous) => ({ ...previous, [name]: e.target.value })); setPreview(null); }}
                    className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950" />
                </label>
              ))}
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy || !rawCsv.trim() || !sourceAccountId}
              onClick={handlePreview}
              className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              {translate("Preview & Validate")}
              </button>
            {preview && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCommit}
                className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
              >
                {translate(preview.valid ? 'Confirm & Commit Revision' : 'Submit (Will Reject & Log Errors)')}
              </button>
            )}
          </div>

          {preview && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <StatusIndicator
                    tone={preview.valid ? 'pass' : 'fail'}
                    label={translate(preview.valid ? 'Validation Passed' : `${preview.errors.length} Validation Error(s)`)}
                  />
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {translate("Rows:")}{' '}{translate(preview.rowCount)} {translate("· Detected Period:")}{' '}{translate(preview.detectedPeriodStart ?? '—')} {translate("to")}{' '}{translate(preview.detectedPeriodEnd ?? '—')}
                  </span>
                </div>
                {preview.idempotentDuplicateRevisionId && (
                  <span className="text-xs font-mono text-teal-700 dark:text-teal-400">
                    {translate("Matches active revision")}{' '}{translate(preview.idempotentDuplicateRevisionId)} {translate("(idempotent)")}</span>
                )}
              </div>

              {preview.warnings.map((warning) => (
                <div key={warning} role="note" className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md text-xs text-amber-900 dark:text-amber-200">
                  {translate(warning)}
                </div>
              ))}

              {preview.willReplaceRevisions.length > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md text-xs text-amber-900 dark:text-amber-200">
                  {translate("Will atomically supersede active revision(s):")}{' '}{translate(' ')}
                  {translate(preview.willReplaceRevisions.map((r) => `${r.id} (${r.periodStart}..${r.periodEnd})`).join(', '))}.
                </div>
              )}

              {preview.errors.length > 0 && (
                <div className="border border-red-200 dark:border-red-900 rounded-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200">
                      <tr>
                        <th className="py-2 px-3">{translate("Line")}</th>
                        <th className="py-2 px-3">{translate("Code")}</th>
                        <th className="py-2 px-3">{translate("Field")}</th>
                        <th className="py-2 px-3">{translate("Message")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-red-100 dark:divide-red-900/50 font-mono">
                      {preview.errors.map((e, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3">{translate(e.line)}</td>
                          <td className="py-2 px-3">{translate(e.code)}</td>
                          <td className="py-2 px-3">{translate(e.field)}</td>
                          <td className="py-2 px-3 font-sans">{translate(e.message)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Source Account Freshness */}
      {inventory && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {translate("Source Account Coverage & Freshness")}
              </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-6">{translate("Account")}</th>
                  <th className="py-2.5 px-4">{translate("Mode")}</th>
                  <th className="py-2.5 px-4">{translate("Currency / TZ")}</th>
                  <th className="py-2.5 px-4">{translate("Integration Status")}</th>
                  <th className="py-2.5 px-6">{translate("Last Synced")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {inventory.sourceAccounts.map((acc) => (
                  <tr key={acc.id}>
                    <td className="py-3 px-6">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{translate(acc.label)}</div>
                      <div className="text-xs font-mono text-slate-500">{translate(acc.externalAccountId)}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono">{translate(acc.mode)}</td>
                    <td className="py-3 px-4 text-xs font-mono">{translate(acc.currency)} · {translate(acc.timezone)}</td>
                    <td className="py-3 px-4">
                      <StatusIndicator
                        tone={acc.status === 'disconnected' ? 'fail' : acc.status === 'stale' ? 'warning' : 'pass'}
                        label={translate(acc.status)}
                      />
                    </td>
                    <td className="py-3 px-6 text-xs font-mono text-slate-600 dark:text-slate-400">
                      {translate(acc.lastSyncedAt ?? 'Never synced')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Dataset Revisions History */}
      {inventory && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {translate("Dataset Revisions & Batch History")}
              </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 font-medium text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-6">{translate("Revision ID")}</th>
                  <th className="py-2.5 px-3">{translate("File")}</th>
                  <th className="py-2.5 px-3">{translate("Type")}</th>
                  <th className="py-2.5 px-3">{translate("Period")}</th>
                  <th className="py-2.5 px-3 text-right">{translate("Rows")}</th>
                  <th className="py-2.5 px-3">{translate("Status")}</th>
                  <th className="py-2.5 px-6 text-right">{translate("Lineage / Errors")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {inventory.revisions.map((rev) => (
                  <tr key={rev.id}>
                    <td className="py-3 px-6 font-mono text-slate-900 dark:text-slate-100">{translate(rev.id)}</td>
                    <td className="py-3 px-3">{translate(rev.fileName)}</td>
                    <td className="py-3 px-3 font-mono">{translate(rev.type)}</td>
                    <td className="py-3 px-3 font-mono">
                      {translate(rev.periodStart ? `${rev.periodStart}..${rev.periodEnd}` : '—')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{translate(rev.rowCount)}</td>
                    <td className="py-3 px-3">
                      <StatusIndicator
                        tone={rev.status === 'active' ? 'pass' : rev.status === 'rejected' ? 'fail' : 'neutral'}
                        label={translate(rev.status)}
                      />
                    </td>
                    <td className="py-3 px-6 text-right font-mono">
                      {translate(rev.errors.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            downloadAuthorizedFile(
                              `/api/clients/${encodeURIComponent(clientId)}/imports/${encodeURIComponent(rev.id)}/errors.csv`,
                              `${rev.id}-errors.csv`
                            )
                          }
                          className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{translate("Errors CSV (")}{' '}{translate(rev.errors.length)})</span>
                        </button>
                      ) : rev.replacesRevisionId ? (
                        <span className="text-slate-500">{translate("Replaces")}{' '}{translate(rev.replacesRevisionId)}</span>
                      ) : (
                        <span className="text-slate-400">{translate("Initial batch")}</span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
