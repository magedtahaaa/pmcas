import React, { useEffect, useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import { translate } from '../localize.ts';
import type { WorkspaceReportBranding } from '../../shared/types.ts';

const MAX_LOGO_BYTES = 300 * 1024;
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read the logo file.'));
    reader.readAsDataURL(file);
  });
}

/** Partner name and logo printed on every client report of this workspace, with "Powered by PMCAS". */
export function ReportBrandingPanel({ workspaceId, branding, onSaved }: {
  workspaceId: string;
  branding: WorkspaceReportBranding | null | undefined;
  onSaved: () => void;
}) {
  const [partnerName, setPartnerName] = useState(branding?.partnerName ?? '');
  const [logo, setLogo] = useState<string | null>(branding?.logoDataUrl ?? null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPartnerName(branding?.partnerName ?? '');
    setLogo(branding?.logoDataUrl ?? null);
  }, [branding?.partnerName, branding?.logoDataUrl]);

  async function chooseLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setMessage({ ok: false, text: 'The logo must be a PNG, JPEG or WebP image. SVG is not accepted.' });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setMessage({ ok: false, text: 'The logo must be smaller than 300 KB.' });
      return;
    }
    setMessage(null);
    setLogo(await readAsDataUrl(file));
  }

  async function save(branding: { partnerName: string; logoDataUrl: string | null } | null) {
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch(`/api/workspaces/${encodeURIComponent(workspaceId)}/report-branding`, {
        method: 'PUT', body: JSON.stringify({ branding }),
      });
      setMessage({ ok: true, text: branding ? 'Report branding saved. It applies to every client report in this workspace.' : 'Report branding removed. Reports now carry PMCAS branding only.' });
      onSaved();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiError ? err.message : 'Unable to save report branding.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
        <ImageIcon className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
        <h2>{translate('Client report branding')}</h2>
      </div>
      <p className="mb-4 text-xs leading-5 text-slate-500">
        {translate('The partner name and logo appear at the top of every client report in this workspace, with "Powered by PMCAS" at the bottom. Leave it empty to use PMCAS branding only.')}
      </p>
      <form
        className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]"
        onSubmit={(event) => { event.preventDefault(); void save({ partnerName: partnerName.trim(), logoDataUrl: logo }); }}
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="rb-name" className="mb-1 block text-xs text-slate-500">{translate('Partner name')}</label>
            <input id="rb-name" type="text" required maxLength={80} value={partnerName}
              onChange={(event) => setPartnerName(event.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-950" />
          </div>
          <div>
            <label htmlFor="rb-logo" className="mb-1 block text-xs text-slate-500">{translate('Partner logo (PNG, JPEG or WebP, up to 300 KB)')}</label>
            <p className="mb-1 text-xs text-slate-500">{translate('Use a white or light version of the logo: the report header is dark.')}</p>
            <input id="rb-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void chooseLogo(event)}
              className="block w-full text-sm" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving || !partnerName.trim()} className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {translate('Save report branding')}
            </button>
            {logo && (
              <button type="button" onClick={() => setLogo(null)} className="rounded-md border border-slate-300 px-4 py-2 text-sm dark:border-slate-700">
                {translate('Remove logo')}
              </button>
            )}
            {branding && (
              <button type="button" disabled={saving} onClick={() => void save(null)} className="rounded-md border border-slate-300 px-4 py-2 text-sm dark:border-slate-700">
                {translate('Use PMCAS branding only')}
              </button>
            )}
          </div>
          {message && (
            <p role={message.ok ? 'status' : 'alert'} className={message.ok ? 'text-sm text-emerald-700 dark:text-emerald-300' : 'text-sm text-red-700 dark:text-red-300'}>
              {translate(message.text)}
            </p>
          )}
        </div>
        <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-md bg-[#14213d] p-4 text-center">
          {logo
            ? <img src={logo} alt={translate('Partner logo preview')} className="max-h-16 max-w-full object-contain" />
            : <span className="text-sm text-slate-300">{partnerName.trim() || translate('No logo yet')}</span>}
          <small className="text-[11px] text-slate-400" dir="ltr">Powered by PMCAS</small>
        </div>
      </form>
    </section>
  );
}
