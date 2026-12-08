import React, { useEffect, useState } from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { ApiError, apiFetch } from '../api.ts';
import type { ClientReportPayload, ClientReportTone } from '../../../../branding/client-report.ts';
import '../report-view.css';

export type ReportViewKind = 'consulting' | 'data-check';

const TEXT = {
  ar: {
    save: 'حفظ PDF', back: 'رجوع', loading: 'جارٍ فتح التقرير…', hint: 'من نافذة الطباعة اختر «حفظ بتنسيق PDF».',
    notFound: 'التقرير غير متاح. قد يكون غير منشور أو مسحوباً.', preview: 'معاينة داخلية',
    status: { approved: 'معتمد وغير منشور', published: 'منشور للعميل', withdrawn: 'مسحوب من البوابة' },
  },
  en: {
    save: 'Save PDF', back: 'Back', loading: 'Opening the report…', hint: 'In the print dialog choose "Save as PDF".',
    notFound: 'This report is not available. It may be unpublished or withdrawn.', preview: 'Internal preview',
    status: { approved: 'Approved, not published', published: 'Published to client', withdrawn: 'Withdrawn from portal' },
  },
} as const;

function endpointFor(kind: ReportViewKind, id: string, isClient: boolean, clientId: string | null) {
  const encoded = encodeURIComponent(id);
  if (kind === 'consulting') return isClient ? `/api/portal/consulting-reports/${encoded}/document` : `/api/consulting-reports/${encoded}/document`;
  if (isClient) return `/api/portal/reports/${encoded}/document`;
  return clientId ? `/api/clients/${encodeURIComponent(clientId)}/reports/${encoded}/document` : null;
}

const toneClass = (tone?: ClientReportTone) => 'rv-tone-' + (tone ?? 'neutral');

/**
 * A client report as the client receives it: partner branding on top, "Powered by PMCAS" at the bottom,
 * laid out for A4 so the browser's "Save as PDF" gives a clean file. Renders the document as given.
 */
export function ClientReportView({ kind, id, isClient, clientId, onBack }: {
  kind: ReportViewKind; id: string; isClient: boolean; clientId: string | null; onBack: () => void;
}) {
  const [payload, setPayload] = useState<ClientReportPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uiLocale = document.documentElement.lang === 'en' ? 'en' : 'ar';

  useEffect(() => {
    const path = endpointFor(kind, id, isClient, clientId);
    if (!path) {
      setError(TEXT[uiLocale].notFound);
      return;
    }
    let cancelled = false;
    apiFetch<ClientReportPayload>(path, { headers: { 'Accept-Language': uiLocale } })
      .then((result) => { if (!cancelled) setPayload(result); })
      .catch((err) => { if (!cancelled) setError(err instanceof ApiError && err.status !== 404 ? err.message : TEXT[uiLocale].notFound); });
    return () => { cancelled = true; };
  }, [kind, id, isClient, clientId, uiLocale]);

  useEffect(() => {
    if (payload) document.title = `${payload.document.reference} · ${payload.document.clientName}`;
  }, [payload]);

  const doc = payload?.document;
  const locale = doc?.locale ?? uiLocale;
  const text = TEXT[locale];
  const branding = payload?.branding ?? null;

  return (
    <div className="rv-shell" dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
      <div className="rv-toolbar">
        <button type="button" className="rv-button quiet" onClick={onBack}>
          <ArrowRight size={16} aria-hidden="true" className="rv-back-icon" />{text.back}
        </button>
        {payload?.status && <span className={'rv-status rv-status-' + payload.status}>{text.preview} · {text.status[payload.status]}</span>}
        <span className="rv-toolbar-hint">{text.hint}</span>
        <button type="button" className="rv-button" disabled={!doc} onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />{text.save}
        </button>
      </div>

      {error && <p className="rv-message" role="alert">{error}</p>}
      {!error && !doc && <p className="rv-message" role="status">{text.loading}</p>}

      {doc && (
        <article className="rv-page">
          <header className="rv-brand">
            {branding?.logoDataUrl
              ? <img src={branding.logoDataUrl} alt={branding.partnerName} className="rv-brand-logo" />
              : branding
                ? <strong className="rv-brand-name">{branding.partnerName}</strong>
                : <span className="rv-brand-pmcas"><img src="/brand/pmcas-icon.png" alt="" />PMCAS</span>}
            <span className="rv-brand-kind">{doc.title}</span>
          </header>

          <section className="rv-cover">
            <h1>{doc.clientName}</h1>
            <p className="rv-subtitle">{doc.subtitle}</p>
            <dl className="rv-meta">
              <div><dt>{doc.labels.reference}</dt><dd><bdi>{doc.reference}</bdi></dd></div>
              {doc.version !== null && <div><dt>{doc.labels.version}</dt><dd>{doc.version}</dd></div>}
              <div><dt>{doc.labels.issuedOn}</dt><dd>{doc.issuedOn}</dd></div>
            </dl>
          </section>

          <section className="rv-tiles">
            {doc.tiles.map((tile) => (
              <div key={tile.label} className={'rv-tile ' + toneClass(tile.tone)}>
                <span>{tile.label}</span>
                <strong>{tile.value}</strong>
              </div>
            ))}
          </section>

          <section className="rv-block">
            <h2>{doc.labels.summary}</h2>
            {doc.summary.map((paragraph, index) => <p key={index} className="rv-summary">{paragraph}</p>)}
          </section>

          {doc.scoreTable && (
            <section className="rv-block">
              <h2>{doc.scoreTable.title}</h2>
              <table className="rv-scores">
                <thead><tr>{doc.scoreTable.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
                <tbody>
                  {doc.scoreTable.rows.map((row) => (
                    <tr key={row.name}>
                      <th scope="row">{row.name}</th>
                      <td>
                        <div className="rv-bar"><i className={toneClass(row.tone)} style={{ width: `${row.score ?? 0}%` }} /></div>
                        <span className="rv-num">{row.scoreText}</span>
                      </td>
                      <td><span className={'rv-tag ' + toneClass(row.tone)}>{row.risk}</span></td>
                      <td>{row.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {doc.sections.map((section) => (
            <section key={section.title} className="rv-block">
              <h2>{section.title}</h2>
              {section.intro && <p className="rv-intro">{section.intro}</p>}
              {section.items.length === 0
                ? <p className="rv-empty">{section.empty}</p>
                : section.items.map((item, index) => (
                  <div key={index} className="rv-item">
                    <div className="rv-item-head">
                      <h3>{item.title}</h3>
                      {item.tags && <div className="rv-tags">{item.tags.map((tag) => <span key={tag.label} className={'rv-tag ' + toneClass(tag.tone)}>{tag.label}</span>)}</div>}
                    </div>
                    {item.body && <p>{item.body}</p>}
                    {item.fields && item.fields.length > 0 && (
                      <dl className="rv-fields">
                        {item.fields.map((field) => <div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}
                      </dl>
                    )}
                  </div>
                ))}
            </section>
          ))}

          <p className="rv-disclaimer">{doc.disclaimer}</p>

          <footer className="rv-footer">
            <span>{branding?.partnerName ?? 'PMCAS'}</span>
            <span className="rv-powered" dir="ltr"><img src="/brand/pmcas-icon.png" alt="" />{doc.labels.poweredBy}</span>
          </footer>
        </article>
      )}
    </div>
  );
}
