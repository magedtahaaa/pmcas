import React, { useEffect, useState } from 'react';
import { formatNumber } from '../../shared/format.ts';
import { ArrowUpRight, CheckCircle2, Clock3, FileCheck2, FileText, FolderOpen, LayoutDashboard, LogOut, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { translate } from '../localize.ts';
import { plans, type PortalProfile } from '../../shared/plans.ts';
import type { Client, OverviewMetricsSummary, User } from '../../shared/types.ts';
import type { Locale } from '../i18n.ts';

interface PortalData {
  profile: PortalProfile; client: Client;
  accounts: Array<{ id: string; label: string; mode: string; externalAccountId: string }>;
  uploads: Array<{ id: string; fileName: string; status: string; rowCount: number; createdAt: string }>;
  reports: Array<{
    id: string; title: string; periodStart: string; periodEnd: string; currency: string;
    metrics: OverviewMetricsSummary; findings: Array<{ id: string; title: string; severity: string; status: string }>;
  }>;
}
interface ConsultingReportCard {
  id: string; reference: string; version: number; publishedAt: string; title: string; subtitle: string;
  tiles: Array<{ label: string; value: string }>;
}
interface Props {
  user: User; pathname: string; locale: Locale; onLocale: () => void;
  navigate: (path: string) => void; onSignOut: () => void;
}

export function PortalScreen({ user, pathname, locale, onLocale, navigate, onSignOut }: Props) {
  const ar = locale === 'ar';
  const [data, setData] = useState<PortalData | null>(null);
  const [consulting, setConsulting] = useState<ConsultingReportCard[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [rawCsv, setRawCsv] = useState('');
  // Empty when the contents were pasted; a descriptive name is used on upload.
  const [fileName, setFileName] = useState('');
  const [type, setType] = useState<'campaign_csv' | 'conversion_csv'>('campaign_csv');
  const [accountId, setAccountId] = useState('');
  const [preview, setPreview] = useState<{ valid: boolean; rowCount: number; errors: Array<{ line: number; message: string }> } | null>(null);
  const page = pathname.split('/')[2] ?? 'overview';

  async function load() {
    setRefreshing(true); setError('');
    try {
      const response = await apiFetch<PortalData>('/api/portal');
      setData(response);
      // Consulting reports live with the consulting data; a failure here must not hide the rest of the portal.
      const consultingReports = await apiFetch<{ reports: ConsultingReportCard[] }>('/api/portal/consulting-reports').catch(() => ({ reports: [] }));
      setConsulting(consultingReports.reports);
      setAccountId((current) => current || response.accounts[0]?.id || '');
    } catch (err) { setData(null); setError(err instanceof Error ? err.message : 'Unable to load the portal.'); }
    finally { setRefreshing(false); }
  }
  useEffect(() => { void load(); }, [pathname, user.id]);

  async function upload(action: 'preview' | 'commit') {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await apiFetch<{ valid: boolean; rowCount: number; errors: Array<{ line: number; message: string }> }>(
        '/api/portal/imports/' + action, { method: 'POST', body: JSON.stringify({ rawCsv, fileName: fileName || (type === 'campaign_csv' ? 'pasted-campaigns.csv' : 'pasted-conversions.csv'), type, sourceAccountId: accountId }) });
      if (action === 'preview') setPreview(response);
      else {
        setPreview(null); setRawCsv(''); setFileName('');
        setNotice(ar ? 'تم حفظ بياناتك، وصارت متاحة لفريق المراجعة.' : 'Your data is saved and available to the review team.');
        await load();
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Upload failed.'); }
    finally { setBusy(false); }
  }
  async function choosePlan(planId: string) {
    setBusy(true); setError('');
    try {
      await apiFetch('/api/portal/plan', { method: 'PATCH', body: JSON.stringify({ planId }) });
      setNotice(ar ? 'تم إرسال طلب الباقة، والفريق بيتفق معك على النطاق والسعر.' : 'Plan request sent. The team will agree the scope and quote with you.');
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Request failed.'); }
    finally { setBusy(false); }
  }
  const tabs = [
    { id: 'overview', path: '/portal', label: ar ? 'الرئيسية' : 'Overview', icon: LayoutDashboard },
    { id: 'data', path: '/portal/data', label: ar ? 'بيانات المراجعة' : 'Review data', icon: Upload },
    { id: 'reports', path: '/portal/reports', label: ar ? 'تقاريري' : 'My reports', icon: FileCheck2 },
    { id: 'plan', path: '/portal/plan', label: ar ? 'الباقة والحساب' : 'Plan and account', icon: FolderOpen },
  ];
  const title = tabs.find((tab) => tab.id === page)?.label ?? tabs[0].label;
  const report = data?.reports[0];
  const activeUploads = data?.uploads.filter((entry) => entry.status === 'active') ?? [];

  return <div className="client-portal">
    <header className="portal-header"><a className="public-logo" href="/" onClick={(event) => { event.preventDefault(); navigate('/'); }}><img src="/brand/pmcas-icon.png" width={30} height={30} alt="" />PMCAS</a><span className="portal-header-label">{ar ? 'بوابة العميل' : 'Client portal'}</span><div className="portal-header-end"><button onClick={onLocale}>{ar ? 'English' : 'العربية'}</button><button onClick={onSignOut}><LogOut size={16} />{ar ? 'خروج' : 'Sign out'}</button></div></header>
    <div className="portal-frame"><aside className="portal-sidebar"><div className="portal-company"><ShieldCheck size={24} /><div><strong>{data?.client.name ?? user.name}</strong><small>{ar ? 'مساحة شركتك' : 'Your company workspace'}</small></div></div><nav aria-label={ar ? 'تنقّل العميل' : 'Client navigation'}>{tabs.map(({ id, path, label, icon: Icon }) => <a key={id} href={path} aria-current={page === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); setNotice(''); navigate(path); }}><Icon size={19} />{label}</a>)}</nav><div className="portal-profile"><strong>{user.name}</strong><span dir="ltr">{user.email}</span></div></aside>
    <main className="portal-main">
      <div className="portal-page-heading"><p className="public-eyebrow">{data?.client.name}</p><h1>{title}</h1><p>{ar ? 'كل اللي تحتاجه لمتابعة المراجعة في مكان واحد.' : 'Everything you need to follow your review, in one place.'}</p></div>
      <button className="public-text-link portal-refresh" disabled={refreshing} onClick={() => void load()}><RefreshCw size={16} />{refreshing ? (ar ? 'جارٍ التحديث…' : 'Refreshing…') : (ar ? 'تحديث الحالة' : 'Refresh status')}</button>
      {error && <div role="alert" className="form-error">{translate(error)}</div>}
      {notice && <div role="status" className="portal-notice"><CheckCircle2 size={20} />{notice}</div>}
      {!data && !error && <p role="status">{ar ? 'جارٍ تحميل مساحتك…' : 'Loading your workspace…'}</p>}
      {data && <>
        {data.profile.status === 'pending' && <div className="portal-pending"><Clock3 size={24} /><div><strong>{ar ? 'طلبك وصلنا، والخطوة الجاية عند فريق المراجعة.' : 'Your request is in. The review team takes the next step.'}</strong><p>{ar ? 'تقدر الحين تراجع الباقة وحسابك، ورفع البيانات يتاح لك بعد ما يعتمد المسؤول حسابك.' : 'You can review your account and plan. Uploads become available after administrator approval.'}</p></div></div>}
        {page === 'overview' && <>
          <div className="portal-progress">{[
            { title: ar ? 'الحساب' : 'Account', done: data.profile.status === 'approved', detail: data.profile.status === 'approved' ? (ar ? 'تم التفعيل' : 'Approved') : (ar ? 'بانتظار المراجعة' : 'Awaiting review') },
            { title: ar ? 'البيانات' : 'Data', done: activeUploads.length > 0, detail: activeUploads.length ? (ar ? 'تم استلام البيانات' : 'Data received') : (ar ? 'بانتظار الملفات' : 'Awaiting files') },
            { title: ar ? 'التقرير' : 'Report', done: data.reports.length + consulting.length > 0, detail: data.reports.length + consulting.length ? (ar ? 'تقرير متاح للقراءة' : 'Report available') : (ar ? 'يظهر بعد ما ينشره الفريق' : 'Available after publication') },
          ].map((step) => <article key={step.title} className={step.done ? 'done' : undefined}>{step.done ? <CheckCircle2 size={23} /> : <Clock3 size={23} />}<h2>{step.title}</h2><p>{step.detail}</p></article>)}</div>
          <section className="portal-card portal-next"><div><p className="public-eyebrow">{ar ? 'الخطوة الجاية' : 'Your next step'}</p><h2>{data.profile.status === 'pending' ? (ar ? 'راجع نطاق المراجعة المطلوب.' : 'Review your requested scope.') : consulting.length === 0 && activeUploads.length === 0 ? (ar ? 'جهّز بيانات حملاتك والتحويلات.' : 'Prepare campaign and conversion data.') : data.reports.length + consulting.length === 0 ? (ar ? 'بياناتك وصلت، والفريق يراجعها الحين.' : 'Your data is in. The team is reviewing it.') : (ar ? 'تابع تقاريرك المنشورة.' : 'Follow your published reports.')}</h2><p>{ar ? 'فريق المراجعة يحدد معك النطاق، ويتحقق من البيانات، وينشر المخرجات في حسابك.' : 'The team agrees the scope, reviews the data and publishes the outputs to your account.'}</p></div><button className="public-button" onClick={() => navigate(data.profile.status === 'pending' ? '/portal/plan' : data.reports.length + consulting.length > 0 ? '/portal/reports' : '/portal/data')}>{ar ? 'كمّل الخطوة' : 'Continue'}<ArrowUpRight size={19} /></button></section>
          {report && <section className="portal-card"><p className="public-eyebrow">{ar ? 'آخر تقرير منشور' : 'Latest published report'}</p><h2>{report.title}</h2><p>{report.periodStart} — {report.periodEnd}</p><button className="public-text-link" onClick={() => navigate('/portal/reports')}>{ar ? 'عرض التقرير' : 'View report'}<ArrowUpRight size={18} /></button></section>}
        </>}
        {page === 'data' && <>
          <section className="portal-card"><h2>{ar ? 'رفع بيانات المراجعة' : 'Upload review data'}</h2><p>{ar ? 'ملفات CSV حجمها 5 ميجابايت أو أقل. راجع الأخطاء قبل ما تأكد الحفظ.' : 'CSV files up to 5 MiB. Review validation before saving.'}</p>
            {data.profile.status === 'approved' && <div className="portal-upload-form">
              <label>{ar ? 'نوع البيانات' : 'Dataset type'}<select value={type} onChange={(event) => { setType(event.target.value as typeof type); setPreview(null); }}><option value="campaign_csv">{ar ? 'بيانات الحملات' : 'Campaign data'}</option><option value="conversion_csv">{ar ? 'بيانات التحويلات' : 'Conversion data'}</option></select></label>
              <label>{ar ? 'حساب المصدر' : 'Source account'}<select value={accountId} onChange={(event) => { setAccountId(event.target.value); setPreview(null); }}>{data.accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}</select></label>
              <label className="portal-file"><Upload size={20} /><span>{ar ? 'اختيار ملف CSV' : 'Choose a CSV file'}</span><input type="file" accept=".csv,text/csv" onChange={async (event) => {
                const file = event.target.files?.[0]; if (!file) return;
                if (!file.name.toLowerCase().endsWith('.csv') || file.size > 5 * 1024 * 1024) { setError(ar ? 'اختر ملف CSV حجمه 5 ميجابايت أو أقل.' : 'Choose a CSV file up to 5 MiB.'); return; }
                setRawCsv(await file.text()); setFileName(file.name); setPreview(null); setError('');
              }} /></label>
              <label className="portal-full">{ar ? 'محتوى الملف' : 'File contents'}<textarea dir="ltr" value={rawCsv} rows={5} onChange={(event) => { setRawCsv(event.target.value); setFileName(''); setPreview(null); }} /></label>
              <details className="portal-full"><summary>{ar ? 'تنسيق الملفات وحسابات المصادر' : 'File format and source accounts'}</summary><code dir="ltr">{type === 'campaign_csv' ? 'date,account_id,campaign_id,campaign_name,currency,spend,impressions,clicks' : 'date,source_account_id,campaign_id,event_key,conversions,conversion_value,currency,attribution_window'}</code><p>{ar ? 'استخدم معرّف الحساب الخاص بكل مصدر داخل الملف.' : 'Use each source account ID in your file.'}</p>{data.accounts.map((account) => <p key={account.id}>{account.label} <bdi>{account.externalAccountId}</bdi></p>)}</details>
              <div className="portal-full portal-action-row"><button className="public-button" disabled={busy || !rawCsv} onClick={() => void upload('preview')}>{busy ? (ar ? 'جارٍ التحقق…' : 'Checking…') : (ar ? 'معاينة وتحقق' : 'Preview and validate')}</button>{preview?.valid && <button className="public-button secondary" disabled={busy} onClick={() => void upload('commit')}>{ar ? 'تأكيد حفظ البيانات' : 'Confirm upload'}</button>}</div>
              {preview && <div className="portal-full" role="status"><p>{preview.valid ? (ar ? 'البيانات اجتازت التحقق' : 'Validation passed') : (ar ? 'الملف يحتاج تعديلات' : 'Please correct this file')} · {preview.rowCount} {ar ? 'صف' : 'rows'}</p>{preview.errors.map((entry, index) => <p key={index} className="form-error">{ar ? 'سطر' : 'Line'} {entry.line} · {translate(entry.message)}</p>)}</div>}
            </div>}
          </section>
          <section className="portal-card"><h2>{ar ? 'سجل الملفات' : 'Upload history'}</h2>{data.uploads.length === 0 ? <p>{ar ? 'ملفاتك بتظهر هنا بعد أول رفع.' : 'Your files will appear here after the first upload.'}</p> : <div className="portal-upload-list">{data.uploads.map((entry) => <article key={entry.id}><FileCheck2 size={22} /><div><strong>{entry.fileName}</strong><small><bdi>{translate(entry.id)}</bdi> · {entry.rowCount} {ar ? 'صف' : 'rows'}</small></div><span>{translate(entry.status)}</span></article>)}</div>}</section>
        </>}
        {page === 'reports' && <>{consulting.map((entry) => <section key={entry.id} className="portal-card"><div className="portal-report-heading"><div><small><bdi>{entry.reference}</bdi> · {ar ? 'النسخة' : 'Version'} {entry.version}</small><h2>{entry.title}</h2><p>{entry.subtitle}</p></div><a className="public-button" href={'/report-view/consulting/' + encodeURIComponent(entry.id)} target="_blank" rel="noopener"><FileText size={17} />{ar ? 'عرض وحفظ PDF' : 'View and save PDF'}</a></div><div className="portal-report-metrics">{entry.tiles.map((tile) => <div key={tile.label}><small>{tile.label}</small><strong><bdi>{tile.value}</bdi></strong></div>)}</div></section>)}{data.reports.length === 0 && consulting.length === 0 ? <section className="portal-card portal-empty"><FileCheck2 size={38} /><h2>{ar ? 'تقاريرك تظهر هنا بعد اعتمادها.' : 'Your reports appear here after publication.'}</h2><p>{ar ? 'فريق المراجعة ينشر التقرير في حسابك أول ما يجهز.' : 'The review team publishes your report when it is ready.'}</p></section> : data.reports.map((entry) => <section key={entry.id} className="portal-card"><div className="portal-report-heading"><div><small><bdi>{translate(entry.id)}</bdi></small><h2>{entry.title}</h2><p>{entry.periodStart} — {entry.periodEnd}</p></div><a className="public-button secondary" href={'/report-view/data-check/' + encodeURIComponent(entry.id)} target="_blank" rel="noopener"><FileText size={17} />{ar ? 'عرض وحفظ PDF' : 'View and save PDF'}</a></div><div className="portal-report-metrics"><div><small>{ar ? 'الإنفاق' : 'Spend'}</small><strong><bdi>{entry.metrics.spend.value === null ? '—' : formatNumber(entry.metrics.spend.value, 2) + ' ' + entry.currency}</bdi></strong></div><div><small>{ar ? 'تحويلات المنصة' : 'Platform conversions'}</small><strong>{entry.metrics.platformConversions.value === null ? '—' : formatNumber(entry.metrics.platformConversions.value, 0)}</strong></div><div><small>{ar ? 'التحويلات المستقلة' : 'Independent conversions'}</small><strong>{entry.metrics.independentConversions.value === null ? '—' : formatNumber(entry.metrics.independentConversions.value, 0)}</strong></div></div><h3>{ar ? 'نتائج المراجعة' : 'Review findings'}</h3>{entry.findings.map((finding) => <div className="portal-finding" key={finding.id}><strong>{translate(finding.title)}</strong><span>{translate(finding.status)} · {translate(finding.severity)}</span></div>)}</section>)}</>}
        {page === 'plan' && <><section className="portal-card"><p className="public-eyebrow">{ar ? 'الطلب الحالي' : 'Current request'}</p><h2>{ar ? plans.find((plan) => plan.id === data.profile.planId)?.name : plans.find((plan) => plan.id === data.profile.planId)?.en}</h2><p>{data.profile.planStatus === 'confirmed' ? (ar ? 'راجعنا طلبك، والفريق بيتفق معك على تفاصيل النطاق والسعر.' : 'Request reviewed. The team will agree scope and pricing with you.') : (ar ? 'طلب الباقة بانتظار مراجعة الفريق.' : 'Your plan request is awaiting review.')}</p><p>{ar ? 'الأسعار تتحدد بعرض سعر، واختيار الباقة لحاله ما يسجّل أي دفعة أو اشتراك مدفوع.' : 'Pricing is by quote. Choosing a plan alone does not create a payment or paid subscription.'}</p></section><div className="portal-plan-options">{plans.map((plan) => <article className="portal-card" key={plan.id}><h2>{ar ? plan.name : plan.en}</h2><p>{ar ? plan.description : 'An agreed scope tailored to your review needs.'}</p><button className="public-button secondary" disabled={busy || data.profile.planId === plan.id} onClick={() => void choosePlan(plan.id)}>{data.profile.planId === plan.id ? (ar ? 'الباقة المطلوبة' : 'Requested plan') : (ar ? 'اطلب هذي الباقة' : 'Request this plan')}</button></article>)}</div><section className="portal-card"><h2>{ar ? 'بيانات حسابك' : 'Your account'}</h2><p>{user.name}</p><p><bdi>{user.email}</bdi></p><p>{data.client.name}</p><small><bdi>{translate(data.profile.id)}</bdi></small></section></>}
      </>}
    </main></div>
  </div>;
}
