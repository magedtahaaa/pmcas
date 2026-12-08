import { translate } from '../localize.ts';
import React from 'react';
import { ArrowRight, Building2, Lock } from 'lucide-react';
import { Client, Role, Workspace } from '../../shared/types.ts';
import { ConsultingScore, DataCheckStatus, useConsultingSummary } from '../consultingSummary.tsx';

export interface AuthorizedWorkspaceEntry {
  workspace: Workspace;
  isWorkspaceAdmin: boolean;
  clients: Array<Client & { role: Role; canExport: boolean }>;
}

interface WorkspacesScreenProps {
  workspaces: AuthorizedWorkspaceEntry[];
  activeClientId: string | null;
  onSelectClient: (clientId: string) => void;
  onOpenSettings: (workspaceId: string) => void;
}

const ROLE_LABELS: Record<Role, string> = {
  workspace_admin: 'Workspace Admin',
  analyst: 'Analyst',
  viewer: 'Viewer',
};

export function WorkspacesScreen({
  workspaces,
  activeClientId,
  onSelectClient,
  onOpenSettings,
}: WorkspacesScreenProps) {
  const summary = useConsultingSummary();
  if (workspaces.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center">
        <Lock className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          {translate("No authorized workspaces")}
              </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Ask a workspace administrator to grant you client or workspace membership.")}
              </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {translate("Clients overview")}
              </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {translate("Every client in one place: data-check status and consulting audit score. Open a client to see its performance, or go to its consulting audit.")}
              </p>
      </div>

      {workspaces.map((entry) => {
        const pendingRequests = entry.clients.filter((client) => summary?.get(client.id)?.portalStatus === 'pending').length;
        return (
        <section
          key={entry.workspace.id}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
        >
          {entry.isWorkspaceAdmin && pendingRequests > 0 ? (
            <div role="status" className="px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 text-sm">
              <span>{translate('Client sign-up requests waiting for your approval')}: <bdi className="font-mono tabular-nums">{pendingRequests}</bdi></span>
              <button
                type="button"
                onClick={() => onOpenSettings(entry.workspace.id)}
                className="px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
              >
                {translate('Review requests')}
              </button>
            </div>
          ) : null}
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Building2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {entry.workspace.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {translate(entry.workspace.id)} {translate("· Default TZ:")}{' '}{translate(entry.workspace.defaultTimezone)} · {translate("Clients")}: <bdi className="tabular-nums">{entry.clients.length}</bdi>
              </p>
              </div>
            </div>
            {entry.isWorkspaceAdmin && (
              <button
                type="button"
                onClick={() => onOpenSettings(entry.workspace.id)}
                className="px-3.5 py-2 min-h-[40px] text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                {translate("Workspace settings")}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-6 text-start">{translate("Client")}</th>
                  <th className="py-3 px-4 text-start">{translate("Data checks")}</th>
                  <th className="py-3 px-4 text-start">{translate("Consulting audit")}</th>
                  <th className="py-3 px-6 text-end">{translate("Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {entry.clients.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                      {translate(entry.isWorkspaceAdmin
                        ? 'No clients yet. Add one from workspace settings, or share the sign-up page so clients can request access.'
                        : 'No clients are shared with you yet.')}
                    </td>
                  </tr>
                ) : null}
                {entry.clients.map((client) => {
                  const isCurrent = client.id === activeClientId;
                  const status = summary?.get(client.id);
                  return (
                    <tr
                      key={client.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {client.name}
                        </div>
                        {status?.portalStatus === 'pending' ? (
                          <span className="mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900">
                            {translate('Sign-up awaiting approval')}
                          </span>
                        ) : null}
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <bdi className="font-mono">{client.reportingCurrency}</bdi> · {translate(ROLE_LABELS[client.role])}
                          {client.canExport ? null : <> · {translate('View-only (No export)')}</>}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <DataCheckStatus entry={status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <ConsultingScore entry={status} />
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/consulting/brands/by-client/${encodeURIComponent(client.id)}`}
                            className="inline-flex items-center px-3 py-2 min-h-[40px] text-xs font-medium rounded-md whitespace-nowrap text-slate-600 dark:text-slate-300 hover:text-primary"
                          >
                            {translate('Consulting audit')}
                          </a>
                          <button
                            type="button"
                            onClick={() => onSelectClient(client.id)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                              isCurrent
                                ? 'bg-primary text-on-primary hover:bg-primary-hover'
                                : 'border border-slate-300 dark:border-slate-700 hover:border-primary hover:text-primary transition-colors'
                            }`}
                          >
                            <span>{translate(isCurrent ? 'Open current' : 'Select client')}</span>
                            <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        );
      })}
    </div>
  );
}
