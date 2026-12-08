import React, { useEffect, useState } from 'react';
import { CheckCircle2, PauseCircle, RefreshCw, Users } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { translate } from '../localize.ts';
import { plans, type PortalProfile } from '../../shared/plans.ts';
import type { Client, User } from '../../shared/types.ts';

export function PortalRequests({ workspaceId, onChanged }: { workspaceId: string; onChanged: () => void }) {
  const [requests, setRequests] = useState<Array<PortalProfile & { user: User; client: Client }>>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  async function load() {
    try {
      const data = await apiFetch<{ requests: typeof requests }>('/api/workspaces/' + encodeURIComponent(workspaceId) + '/portal-requests');
      setRequests(data.requests);
    } catch (err) { setError(err instanceof Error ? err.message : 'ما قدرنا نحمّل الطلبات.'); }
  }
  useEffect(() => { void load(); }, [workspaceId]);
  async function review(id: string, status: PortalProfile['status']) {
    setBusyId(id); setError('');
    try {
      await apiFetch('/api/workspaces/' + encodeURIComponent(workspaceId) + '/portal-requests/' + encodeURIComponent(id), {
        method: 'PATCH', body: JSON.stringify({ status }),
      });
      await load(); onChanged();
    } catch (err) { setError(err instanceof Error ? err.message : 'ما قدرنا نراجع الطلب.'); }
    finally { setBusyId(''); }
  }
  return <section className="portal-card"><div className="portal-report-heading"><h2 className="inline-flex items-center gap-2"><Users size={20} />{translate('Client portal requests')}</h2><button type="button" className="public-text-link" onClick={() => void load()}><RefreshCw size={16} />{translate('Refresh requests')}</button></div>{error && <p role="alert" className="form-error">{translate(error)}</p>}
    {!requests.length ? <p>{translate('No client registration requests yet.')}</p> : <div className="portal-request-list">{requests.map((request) => <article key={request.id}><div><small><bdi>{translate(request.id)}</bdi></small><h3>{request.client.name}</h3><p>{request.user.name} · <bdi>{request.user.email}</bdi></p><p>{plans.find((plan) => plan.id === request.planId)?.name} · {translate(request.status)} · {translate(request.planStatus)}</p></div><div className="portal-action-row">{request.status !== 'approved' && <button type="button" className="public-button secondary" disabled={busyId === request.id} onClick={() => void review(request.id, 'approved')}><CheckCircle2 size={17} />{translate('Approve client access')}</button>}{request.status !== 'suspended' && <button type="button" className="public-text-link" disabled={busyId === request.id} onClick={() => void review(request.id, 'suspended')}><PauseCircle size={17} />{translate('Suspend client access')}</button>}</div></article>)}</div>}
  </section>;
}
