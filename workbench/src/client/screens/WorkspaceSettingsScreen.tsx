import { PortalRequests } from '../components/PortalRequests.tsx';
import { ReportBrandingPanel } from '../components/ReportBrandingPanel.tsx';
import { translate } from '../localize.ts';
import { formatLocalDateTime } from '../period.ts';
import { describeActivity } from '../activity.ts';
import React, { useEffect, useState } from 'react';
import { Plus, Shield, Sliders } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import {
  ActivityLogEntry,
  Client,
  ConversionDefinition,
  Membership,
  Role,
  RuleConfig,
  SourceAccount,
  SourceAccountStatus,
  User,
  Workspace,
} from '../../shared/types.ts';

interface WorkspaceSettingsResponse {
  workspace: Workspace;
  clients: Client[];
  users: User[];
  memberships: Membership[];
  sourceAccounts: SourceAccount[];
  conversionDefinitions: ConversionDefinition[];
  ruleConfigs: RuleConfig[];
  activityLog: ActivityLogEntry[];
}

interface WorkspaceSettingsScreenProps {
  workspaceId: string;
  onClientCreated: () => void;
}

export function WorkspaceSettingsScreen({ workspaceId, onClientCreated }: WorkspaceSettingsScreenProps) {
  const [data, setData] = useState<WorkspaceSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newClientName, setNewClientName] = useState('');
  const [newClientTz, setNewClientTz] = useState('Asia/Riyadh');
  const [newClientCurrency, setNewClientCurrency] = useState('USD');

  const [ruleClientId, setRuleClientId] = useState('');
  const [aud02Floor, setAud02Floor] = useState(200);
  const [aud03Pct, setAud03Pct] = useState(20);
  const [aud03MinConv, setAud03MinConv] = useState(20);
  const [aud05Pct, setAud05Pct] = useState(25);
  const [aud05MinConv, setAud05MinConv] = useState(10);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<WorkspaceSettingsResponse>(
        `/api/workspaces/${encodeURIComponent(workspaceId)}/settings`
      );
      setData(res);
      if (res.clients.length > 0 && !ruleClientId) {
        const cid = res.clients[0].id;
        setRuleClientId(cid);
        const latestRc = res.ruleConfigs
          .filter((r) => r.clientId === cid)
          .sort((a, b) => b.version - a.version)[0];
        if (latestRc) {
          setAud02Floor(latestRc.aud02SpendFloor);
          setAud03Pct(latestRc.aud03DiscrepancyPctThreshold);
          setAud03MinConv(latestRc.aud03MinComparisonConversions);
          setAud05Pct(latestRc.aud05EfficiencyVariancePctThreshold);
          setAud05MinConv(latestRc.aud05MinConversionsPerPeriod);
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load workspace settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, [workspaceId]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const fields = new FormData(e.currentTarget as HTMLFormElement);
      const res = await apiFetch<{ client: Client }>(
        `/api/workspaces/${encodeURIComponent(workspaceId)}/clients`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: newClientName,
            reportingTimezone: newClientTz,
            reportingCurrency: newClientCurrency,
            mediaProvider: fields.get('mediaProvider'),
            mediaAccountId: String(fields.get('mediaAccountId') ?? '').trim() || undefined,
            independentAccountId: String(fields.get('independentAccountId') ?? '').trim() || undefined,
            platformEvent: String(fields.get('platformEvent') ?? '').trim() || undefined,
            independentEvent: String(fields.get('independentEvent') ?? '').trim() || undefined,
            creditDateConvention: fields.get('creditDateConvention'),
            attributionWindow: String(fields.get('attributionWindow') ?? '').trim() || undefined,
          }),
        }
      );
      setNewClientName('');
      setFeedback(`Created client "${res.client.name}".`);
      await loadSettings();
      onClientCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create client.');
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleClientId) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch<{ ruleConfig: RuleConfig }>(
        `/api/workspaces/${encodeURIComponent(workspaceId)}/clients/${encodeURIComponent(ruleClientId)}/rules`,
        {
          method: 'POST',
          body: JSON.stringify({
            aud02SpendFloor: Number(aud02Floor),
            aud03DiscrepancyPctThreshold: Number(aud03Pct),
            aud03MinComparisonConversions: Number(aud03MinConv),
            aud04RequireCampaignAttribution: true,
            aud05EfficiencyVariancePctThreshold: Number(aud05Pct),
            aud05MinConversionsPerPeriod: Number(aud05MinConv),
          }),
        }
      );
      setFeedback(`Saved RuleConfig v${res.ruleConfig.version} for client ${ruleClientId}.`);
      await loadSettings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save rule config.');
    }
  };

  const handleAddMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    setError(null);
    setFeedback(null);
    try {
      await apiFetch('/api/workspaces/' + encodeURIComponent(workspaceId) + '/memberships', {
        method: 'POST',
        body: JSON.stringify({
          clientId: fields.get('clientId'), name: fields.get('name'), email: fields.get('email'),
          password: fields.get('password') || undefined, role: fields.get('role'),
          canExport: fields.get('canExport') === 'on',
        }),
      });
      form.reset();
      setFeedback('Client access granted.');
      await loadSettings();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to add account.');
    }
  };

  const handleMembershipUpdate = async (memId: string, role: Role, canExport: boolean) => {
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(
        `/api/workspaces/${encodeURIComponent(workspaceId)}/memberships/${encodeURIComponent(memId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ role, canExport }),
        }
      );
      setFeedback('Updated membership permissions.');
      await loadSettings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update membership.');
    }
  };

  const handleAccountStatus = async (accountId: string, status: SourceAccountStatus) => {
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(
        `/api/workspaces/${encodeURIComponent(workspaceId)}/source-accounts/${encodeURIComponent(accountId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      setFeedback('Updated source account integration mode.');
      await loadSettings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update integration mode.');
    }
  };

  if (loading && !data) {
    return <div className="text-sm text-slate-500">{translate("Loading workspace settings...")}</div>;
  }

  if (error && !data) {
    return (
      <div role="alert" className="bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 rounded-lg p-6 text-sm text-red-700 dark:text-red-300">
        {translate(error)}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {data.workspace.name} {translate("· Workspace Settings")}
              </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Manage clients, memberships, conversion definitions, integration modes, versioned rule thresholds, and workspace audit logs.")}
              </p>
      </div>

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

      <PortalRequests workspaceId={workspaceId} onChanged={() => { void loadSettings(); onClientCreated(); }} />

      {data && <ReportBrandingPanel workspaceId={workspaceId} branding={data.workspace.reportBranding} onSaved={() => { void loadSettings(); }} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Client */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-2 text-sm font-semibold mb-4">
            <Plus className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h2>{translate("Add Scoped Client")}
              </h2>
          </div>
          <form onSubmit={handleCreateClient} className="space-y-3">
            <div>
              <label htmlFor="ws-cname" className="block text-xs text-slate-500 mb-1">
                {translate("Client Name")}
              </label>
              <input
                id="ws-cname"
                type="text"
                required
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder={translate("e.g., Meridian Outdoor Co.")}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ws-ctz" className="block text-xs text-slate-500 mb-1">
                  {translate("Reporting Timezone")}
              </label>
                <input
                  id="ws-ctz"
                  type="text"
                  required
                  value={newClientTz}
                  onChange={(e) => setNewClientTz(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="ws-ccur" className="block text-xs text-slate-500 mb-1">
                  {translate("Currency (3-letter)")}
              </label>
                <input
                  id="ws-ccur"
                  type="text"
                  maxLength={3}
                  minLength={3}
                  required
                  value={newClientCurrency}
                  onChange={(e) => setNewClientCurrency(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>
            <details className="rounded-md border border-slate-200 p-3 dark:border-slate-700">
              <summary className="cursor-pointer text-sm font-medium">{translate("CSV source setup")}
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs">{translate("Ad platform")}<select name="mediaProvider" className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950">
                    <option value="google_ads">{translate("Google Ads")}</option><option value="meta_ads">{translate("Meta Ads")}</option>
                    <option value="tiktok_ads">{translate("TikTok Ads")}</option><option value="snapchat_ads">{translate("Snapchat Ads")}</option>
                  </select>
                </label>
                <label className="text-xs">{translate("Conversion credit date")}<select name="creditDateConvention" className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950">
                    <option value="click_date">{translate("Click date")}</option><option value="conversion_date">{translate("Conversion date")}</option>
                  </select>
                </label>
                {[
                  ['mediaAccountId', 'Ad account ID', 'From campaign CSV'],
                  ['independentAccountId', 'Comparison source ID', 'From conversion CSV'],
                  ['platformEvent', 'Platform event key', 'purchase_platform'],
                  ['independentEvent', 'Comparison event key', 'order_confirmed'],
                  ['attributionWindow', 'Attribution window', '7d_click_1d_view'],
                ].map(([name, label, placeholder]) => (
                  <label className="text-xs" key={name}>{translate(label)}
                    <input name={name} placeholder={translate(placeholder)} maxLength={name === 'attributionWindow' ? 60 : 100}
                      className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950" />
                  </label>
                ))}
              </div>
            </details>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover cursor-pointer"
            >
              {translate("Create Client")}
              </button>
          </form>
        </section>

        {/* Versioned Rule Config */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex items-center gap-2 text-sm font-semibold mb-4">
            <Sliders className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <h2>{translate("Versioned Rule Thresholds")}
              </h2>
          </div>
          <form onSubmit={handleSaveRules} className="space-y-3">
            <div>
              <label htmlFor="rc-client" className="block text-xs text-slate-500 mb-1">
                {translate("Client")}
              </label>
              <select
                id="rc-client"
                value={ruleClientId}
                onChange={(e) => setRuleClientId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({translate(c.reportingCurrency)})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">{translate("AUD-02 Spend Floor")}
              </label>
                <input
                  type="number"
                  value={aud02Floor}
                  onChange={(e) => setAud02Floor(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">{translate("AUD-03 Discrepancy %")}
              </label>
                <input
                  type="number"
                  value={aud03Pct}
                  onChange={(e) => setAud03Pct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">{translate("AUD-03 Min Conv")}
              </label>
                <input
                  type="number"
                  value={aud03MinConv}
                  onChange={(e) => setAud03MinConv(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">{translate("AUD-05 CPA Var %")}
              </label>
                <input
                  type="number"
                  value={aud05Pct}
                  onChange={(e) => setAud05Pct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">{translate("AUD-05 Min Conv")}
              </label>
                <input
                  type="number"
                  value={aud05MinConv}
                  onChange={(e) => setAud05MinConv(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] text-xs font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover cursor-pointer"
            >
              {translate("Publish New Rule Version")}
              </button>
          </form>
        </section>
      </div>

      {/* Role & Export Grants */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Shield className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-base font-semibold">{translate("Memberships & Export Grants")}
              </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-2.5 px-6">{translate("User")}</th>
                <th className="py-2.5 px-3">{translate("Scope")}</th>
                <th className="py-2.5 px-3">{translate("Role")}</th>
                <th className="py-2.5 px-6">{translate("Export Grant")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.memberships.map((mem) => {
                const user = data.users.find((u) => u.id === mem.userId);
                const client = data.clients.find((c) => c.id === mem.clientId);
                return (
                  <tr key={mem.id}>
                    <td className="py-3 px-6">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{user?.name}</div>
                      <div className="font-mono text-slate-500">{user?.email}</div>
                    </td>
                    <td className="py-3 px-3 font-mono">{translate(client ? client.name : 'Workspace-wide')}</td>
                    <td className="py-3 px-3">
                      <select
                        aria-label={translate(`Role for ${user?.name}`)}
                        value={mem.role}
                        onChange={(e) => handleMembershipUpdate(mem.id, e.target.value as Role, mem.canExport)}
                        className="px-2 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                      >
                        {mem.clientId === null && <option value="workspace_admin">{translate("workspace_admin")}</option>}
                        <option value="analyst">{translate("analyst")}</option>
                        <option value="viewer">{translate("viewer")}</option>
                      </select>
                    </td>
                    <td className="py-3 px-6">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mem.canExport}
                          onChange={(e) => handleMembershipUpdate(mem.id, mem.role, e.target.checked)}
                        />
                        <span className="font-mono">{translate(mem.canExport ? 'Granted' : 'Denied')}</span>
                      </label>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Integration Modes */}
      {data.clients.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold">{translate("Add client member")}
              </h2>
          <form onSubmit={handleAddMember} className="mt-4 grid gap-3 md:grid-cols-3">
            <label className="text-xs">{translate("Client")}<select name="clientId" required className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950">
                {data.clients.map((client) => <option value={client.id} key={client.id}>{client.name}</option>)}
              </select>
            </label>
            <label className="text-xs">{translate("Name")}<input name="name" required maxLength={100} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950" />
            </label>
            <label className="text-xs">{translate("Email")}<input name="email" required type="email" className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950" />
            </label>
            <label className="text-xs">{translate("Initial passcode for a new account")}<input name="password" type="password" minLength={12} autoComplete="new-password" className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950" />
            </label>
            <label className="text-xs">{translate("Role")}<select name="role" className="mt-1 block w-full rounded border border-slate-300 bg-white p-2 dark:bg-slate-950">
                <option value="viewer">{translate("Viewer")}</option><option value="analyst">{translate("Analyst")}</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="canExport" /> {translate("Allow report export")}
              </label>
            <button type="submit" className="w-fit rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary">{translate("Grant access")}
              </button>
          </form>
        </section>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">{translate("Enabled Source Integration Modes")}
              </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-2.5 px-6">{translate("Source Account")}</th>
                <th className="py-2.5 px-3">{translate("Provider")}</th>
                <th className="py-2.5 px-6">{translate("Mode")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.sourceAccounts.map((acc) => (
                <tr key={acc.id}>
                  <td className="py-3 px-6 font-medium">{acc.label}</td>
                  <td className="py-3 px-3 font-mono">{translate(acc.provider)}</td>
                  <td className="py-3 px-6">
                    <select
                      aria-label={translate(`Integration mode for ${acc.label}`)}
                      value={acc.status}
                      onChange={(e) => handleAccountStatus(acc.id, e.target.value as SourceAccountStatus)}
                      className="px-2 py-1 font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="csv_manual">{translate("csv_manual")}</option>
                      <option value="connected_readonly">{translate("connected_readonly")}</option>
                      <option value="stale">{translate("stale")}</option>
                      <option value="disconnected">{translate("disconnected")}</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Workspace Audit Log */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold">{translate("Workspace Audit Log")}
              </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-2.5 px-6">{translate("Timestamp")}</th>
                <th className="py-2.5 px-3">{translate("Actor")}</th>
                <th className="py-2.5 px-3">{translate("Event")}</th>
                <th className="py-2.5 px-3">{translate("Scope")}</th>
                <th className="py-2.5 px-6">{translate("Details")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.activityLog.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-6 font-mono text-slate-500 whitespace-nowrap">
                    {formatLocalDateTime(log.createdAt, true)}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{translate(log.actorEmail)}</td>
                  <td className="py-2.5 px-3 font-mono">{translate(log.event)}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-500">{translate(log.scope)}</td>
                  <td className="py-2.5 px-6">{describeActivity(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
