import { translate } from '../localize.ts';
import { formatLocalDateTime } from '../period.ts';
import { describeFindingNote } from '../activity.ts';
import React, { useEffect, useState } from 'react';
import { Clock, History, MessageSquarePlus } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import { StatusIndicator } from '../components/StatusBadge.tsx';
import { Client, Finding, FindingStatus, Role, Severity, User } from '../../shared/types.ts';

interface FindingsResponse {
  client: Client;
  findings: Finding[];
  assignableUsers: User[];
}

interface FindingsScreenProps {
  clientId: string;
  role: Role;
}

export function FindingsScreen({ clientId, role }: FindingsScreenProps) {
  const [data, setData] = useState<FindingsResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [ruleFilter, setRuleFilter] = useState<string>('all');

  const [assigneeId, setAssigneeId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [nextStatus, setNextStatus] = useState<FindingStatus>('open');
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [verificationRationale, setVerificationRationale] = useState<string>('');
  const [note, setNote] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadFindings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<FindingsResponse>(`/api/clients/${encodeURIComponent(clientId)}/findings`);
      setData(res);
      if (res.findings.length > 0) {
        const current = res.findings.find((f) => f.id === selectedId) ?? res.findings[0];
        setSelectedId(current.id);
        syncForm(current);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load findings.');
    } finally {
      setLoading(false);
    }
  };

  const syncForm = (f: Finding) => {
    setAssigneeId(f.assigneeId ?? '');
    setDueDate(f.dueDate ?? '');
    setNextStatus(f.status);
    setResolutionNote(f.resolutionNote ?? '');
    setVerificationRationale(f.verificationRationale ?? '');
    setNote('');
  };

  useEffect(() => {
    setData(null);
    setSelectedId('');
    setFeedback(null);
    void loadFindings();
  }, [clientId]);

  const filtered = (data?.findings ?? []).filter((f) => {
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
    if (ruleFilter !== 'all' && f.ruleId !== ruleFilter) return false;
    return true;
  });

  // The edit form always belongs to selectedId. Never fall back to another finding while the form
  // still holds the previous one's values, or a save would write them to the wrong record.
  const selected = filtered.find((f) => f.id === selectedId) ?? null;

  useEffect(() => {
    if (!data || selected) return;
    const next = filtered[0];
    setSelectedId(next?.id ?? '');
    if (next) syncForm(next);
  }, [data, selected, statusFilter, severityFilter, ruleFilter]);

  const handleSelectFinding = (f: Finding) => {
    setSelectedId(f.id);
    syncForm(f);
    setFeedback(null);
    setError(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch<{ finding: Finding }>(
        `/api/clients/${encodeURIComponent(clientId)}/findings/${encodeURIComponent(selected.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            expectedRowVersion: selected.rowVersion,
            status: nextStatus,
            assigneeId: assigneeId || null,
            dueDate: dueDate || null,
            resolutionNote: resolutionNote || null,
            verificationRationale: verificationRationale || null,
            note: note || undefined,
          }),
        }
      );
      setFeedback(`Saved finding ${res.finding.id} (v${res.finding.rowVersion}).`);
      await loadFindings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update finding.');
    } finally {
      setBusy(false);
    }
  };

  const statusTone = (status: FindingStatus) => {
    if (status === 'verified') return 'pass';
    if (status === 'open') return 'fail';
    if (status === 'in_progress') return 'warning';
    if (status === 'resolved') return 'info';
    return 'neutral';
  };

  if (loading && !data) {
    return <div className="text-sm text-slate-500">{translate("Loading findings...")}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {data?.client.name} {translate("· Findings & Remediation")}
              </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Triage audit symptoms, assign owners and due dates, record fixes, and verify against fresh evidence.")}
              </p>
      </div>

      {/* Filters */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center gap-4">
        <div>
          <label htmlFor="fnd-status" className="block text-xs text-slate-500 mb-1">
            {translate("Status")}
              </label>
          <select
            id="fnd-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="all">{translate("All statuses")}</option>
            <option value="open">{translate("Open")}</option>
            <option value="in_progress">{translate("In Progress")}</option>
            <option value="resolved">{translate("Resolved")}</option>
            <option value="verified">{translate("Verified")}</option>
            <option value="dismissed">{translate("Dismissed")}</option>
          </select>
        </div>

        <div>
          <label htmlFor="fnd-sev" className="block text-xs text-slate-500 mb-1">
            {translate("Severity")}
              </label>
          <select
            id="fnd-sev"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="all">{translate("All severities")}</option>
            <option value="high">{translate("High")}</option>
            <option value="medium">{translate("Medium")}</option>
            <option value="low">{translate("Low")}</option>
          </select>
        </div>

        <div>
          <label htmlFor="fnd-rule" className="block text-xs text-slate-500 mb-1">
            {translate("Rule")}
              </label>
          <select
            id="fnd-rule"
            value={ruleFilter}
            onChange={(e) => setRuleFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="all">{translate("All rules")}</option>
            <option value="AUD-01">{translate("AUD-01 · Data coverage")}</option>
            <option value="AUD-02">{translate("AUD-02 · Spend with no conversions")}</option>
            <option value="AUD-03">{translate("AUD-03 · Conversion mismatch")}</option>
            <option value="AUD-04">{translate("AUD-04 · Campaign attribution coverage")}</option>
            <option value="AUD-05">{translate("AUD-05 · Efficiency variance")}</option>
          </select>
        </div>
      </section>

      {error && (
        <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-lg px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {translate(error)}
        </div>
      )}

      {feedback && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-lg px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          {translate(feedback)}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Findings List */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {translate("Findings (")}{' '}{translate(filtered.length)})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((f) => {
              const isSelected = selected?.id === f.id;
              const owner = data?.assignableUsers.find((u) => u.id === f.assigneeId);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSelectFinding(f)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-teal-50/70 dark:bg-teal-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500">{translate(f.id)} · v{translate(f.rowVersion)}</span>
                    <StatusIndicator tone={statusTone(f.status)} label={translate(f.status.replace('_', ' '))} />
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {translate(f.title)}
                  </div>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {translate(f.description)}
                  </div>
                  <div className="mt-2 text-xs font-mono text-slate-500">
                    {translate("Severity:")}{' '}{translate(f.severity)} {translate("· Owner:")}{' '}{owner?.name ?? translate('Unassigned')} {translate("· Evidence:")}{' '}{translate(f.evidence.length)}
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                {translate("No findings match the selected filters.")}</div>
            )}
          </div>
        </section>

        {/* Detail & Workflow Panel */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-6">
          {translate(selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {translate(selected.id)} · {translate("Finding reference")}
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {translate(selected.title)}
                  </h2>
                </div>
                <StatusIndicator
                  tone={statusTone(selected.status)}
                  label={translate(`${selected.status.replace('_', ' ')} · ${selected.severity} severity`)}
                />
              </div>

              <details className="text-xs text-slate-500 dark:text-slate-400">
                <summary>{translate('Technical details')}</summary>
                <p className="mt-2 break-all" dir="ltr">{selected.id}</p>
                <p className="mt-2 break-all" dir="ltr">{selected.fingerprint}</p>
              </details>
              <div className="space-y-2 text-sm">
                <p className="text-slate-800 dark:text-slate-200">{translate(selected.description)}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {translate("Recommendation:")}{' '}{translate(selected.recommendation)}
                </p>
              </div>

              {/* Evidence Snapshots */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  {translate("Attached Run Evidence (")}{' '}{translate(selected.evidence.length)})
                </h3>
                <div className="border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {selected.evidence.map((ev) => (
                    <div key={ev.id} className="p-3 space-y-1">
                      <div className="flex flex-wrap justify-between gap-2 font-mono text-slate-500">
                        <span>{translate("Run:")}{' '}{translate(ev.auditRunId)}</span>
                        <span>{translate("Window:")}{' '}{translate(ev.sourceWindow)}</span>
                      </div>
                      <div className="font-mono text-slate-900 dark:text-slate-100">
                        {translate("Observed:")}{' '}{translate(ev.observedValue)} {translate("· Expected:")}{' '}{translate(ev.expectedValue)}
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">{translate(ev.summary)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lifecycle Update Form (Analysts & Admins) */}
              {role !== 'viewer' && (
                <form onSubmit={handleUpdate} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{translate("Triage, Assign & Verify (Row v")}{' '}{translate(selected.rowVersion)})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="upd-status" className="block text-xs text-slate-500 mb-1">
                        {translate("Transition Status")}
              </label>
                      <select
                        id="upd-status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as FindingStatus)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      >
                        <option value="open">{translate("Open")}</option>
                        <option value="in_progress">{translate("In Progress")}</option>
                        <option value="resolved">{translate("Resolved")}</option>
                        <option value="verified">{translate("Verified")}</option>
                        <option value="dismissed">{translate("Dismissed")}</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="upd-owner" className="block text-xs text-slate-500 mb-1">
                        {translate("Assignee")}
              </label>
                      <select
                        id="upd-owner"
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      >
                        <option value="">{translate("Unassigned")}</option>
                        {data?.assignableUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="upd-due" className="block text-xs text-slate-500 mb-1">
                        {translate("Due Date")}
              </label>
                      <input
                        id="upd-due"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="upd-res" className="block text-xs text-slate-500 mb-1">
                      {translate("Resolution Note")}
              </label>
                    <input
                      id="upd-res"
                      type="text"
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder={translate("Describe configuration fix or tag correction")}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                    />
                  </div>

                  {nextStatus === 'verified' && (
                    <div>
                      <label htmlFor="upd-ver" className="block text-xs text-slate-500 mb-1">
                        {translate("Verification Rationale (required unless a newer passing audit run is attached)")}
              </label>
                      <input
                        id="upd-ver"
                        type="text"
                        value={verificationRationale}
                        onChange={(e) => setVerificationRationale(e.target.value)}
                        placeholder={translate("e.g., Confirmed passing run after Nov 14 data replacement")}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="upd-note" className="block text-xs text-slate-500 mb-1">
                      {translate("Activity Note (required for reopen or dismiss)")}
              </label>
                    <input
                      id="upd-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={translate("Audit trail comment")}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
                  >
                    {translate(busy ? 'Saving...' : 'Save Finding Update')}
                  </button>
                </form>
              )}

              {/* Activity Timeline */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-3">
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{translate("Ordered Activity History")}</span>
                </h3>
                <div className="space-y-3">
                  {selected.activity.map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-3 text-xs">
                      <div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">{act.actorName}</span>{translate(' ')}
                        <span className="font-mono text-slate-500">({translate(act.action)})</span>
                        {act.fromStatus && act.toStatus && act.fromStatus !== act.toStatus && (
                          <span className="font-mono text-slate-600 dark:text-slate-400">
                            {translate(' ')}· {translate(act.fromStatus)} → {translate(act.toStatus)}
                          </span>
                        )}
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5">{act.note ? describeFindingNote(act.note) : null}</p>
                      </div>
                      <span className="font-mono text-slate-400 shrink-0 flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatLocalDateTime(act.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              {translate("Select a finding to inspect evidence and history.")}</div>
          ))}
        </section>
      </div>
    </div>
  );
}
