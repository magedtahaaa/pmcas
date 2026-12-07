import React, { useEffect, useState } from 'react';
import { ArrowUpRight, BadgeCheck, Check, CheckCircle2, ChevronDown, Database, FileCheck2, FileSpreadsheet, GitCompareArrows, History, LayoutDashboard, ListChecks, Lock, Menu, ShieldCheck, Sparkles, Target, Upload, UserCheck, X } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { translate } from '../localize.ts';
import { plans } from '../../shared/plans.ts';
import type { Locale } from '../i18n.ts';
import type { User } from '../../shared/types.ts';

interface Props {
  page: 'home' | 'pricing' | 'signup';
  locale: Locale;
  onLocale: () => void;
  navigate: (path: string) => void;
  onAuthenticated: (user: User, token?: string) => Promise<void>;
  signedIn: boolean;
}

export function PublicSite({ page, locale, onLocale, navigate, onAuthenticated, signedIn }: Props) {
  const ar = locale === 'ar';
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(new URLSearchParams(location.search).get('plan') ?? 'audit');
  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); };
    const onOutside = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.public-header')) setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onOutside);
    };
  }, [menu]);
  const go = (path: string) => { setMenu(false); navigate(path); };
  const copy = {
    services: ar ? 'المزايا' : 'Features', how: ar ? 'كيف نعمل' : 'How it works', outputs: ar ? 'المخرجات' : 'Outputs',
    pricing: ar ? 'الباقات' : 'Plans', login: ar ? 'تسجيل الدخول' : 'Sign in',
    start: ar ? 'ابدأ مراجعة نشاطك' : 'Start your review',
  };
  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('password') !== form.get('confirm')) {
      setError(ar ? 'رمزا الدخول غير متطابقين.' : 'The passcodes do not match.');
      return;
    }
    setBusy(true); setError('');
    try {
      const response = await apiFetch<{ user: User; token?: string }>('/api/auth/register-client', {
        method: 'POST', body: JSON.stringify({
          name: form.get('name'), company: form.get('company'), email: form.get('email'),
          password: form.get('password'), planId: selectedPlan,
        }),
      });
      await onAuthenticated(response.user, response.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally { setBusy(false); }
  }
  const L = (arabic: string, english: string) => (ar ? arabic : english);
  const startPath = signedIn ? '/workspaces' : '/sign-up';
  const link = (path: string) => (event: React.MouseEvent) => { event.preventDefault(); go(path); };

  const kpis = [
    { label: L('الإنفاق الإعلاني', 'Ad spend'), value: '48,200', unit: 'SAR', delta: '+6.1%' },
    { label: L('تحويلات المنصة', 'Platform conversions'), value: '1,240', unit: '', delta: '+3.4%' },
    { label: L('التحويلات المستقلة', 'Independent conversions'), value: '986', unit: '', delta: '−1.2%' },
    { label: L('فارق التحويلات', 'Conversion gap'), value: '20.4', unit: '%', delta: L('يحتاج مراجعة', 'Needs review'), warn: true },
  ];
  const bars = [[62, 48, 40], [70, 55, 44], [58, 47, 41], [84, 66, 50], [76, 63, 49], [92, 74, 57], [80, 69, 54]];
  const days = ar ? ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'] : ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const previewFindings = [
    { title: L('تحويلات المنصة أعلى من المصدر المستقل بـ 20%', 'Platform conversions run 20% above the independent source'), sev: L('عالية', 'High'), tone: 'high', status: L('مفتوحة', 'Open') },
    { title: L('حملة بإنفاق 3,400 SAR بدون تحويلات', 'Campaign spent 3,400 SAR with no conversions'), sev: L('عالية', 'High'), tone: 'high', status: L('قيد المعالجة', 'In progress') },
    { title: L('18% من التحويلات بدون معرّف حملة', '18% of conversions lack a campaign ID'), sev: L('متوسطة', 'Medium'), tone: 'medium', status: L('تم التحقق', 'Verified') },
  ];

  return (
    <div className="public-site">
      <header className="public-header">
        <div className="public-header-inner">
          <a href="/" className="public-logo" onClick={link('/')}>
            <img src="/brand/pmcas-icon.png" width={32} height={32} alt="" /> PMCAS
          </a>
          <nav aria-label={ar ? 'التنقّل الرئيسي' : 'Main navigation'} className={menu ? 'public-nav open' : 'public-nav'}>
            <a href="/#services" onClick={() => setMenu(false)}>{copy.services}</a>
            <a href="/#process" onClick={() => setMenu(false)}>{copy.how}</a>
            <a href="/#outputs" onClick={() => setMenu(false)}>{copy.outputs}</a>
            <a href="/pricing" aria-current={page === 'pricing' ? 'page' : undefined} onClick={link('/pricing')}>{copy.pricing}</a>
          </nav>
          <div className="public-header-actions">
            <button onClick={onLocale} className="public-language">{ar ? 'EN' : 'العربية'}</button>
            <a href={signedIn ? '/workspaces' : '/sign-in'} onClick={link(signedIn ? '/workspaces' : '/sign-in')} className="public-login">{signedIn ? L('مساحتي', 'My workspace') : copy.login}</a>
            {!signedIn && <a href="/sign-up" onClick={link('/sign-up')} className="public-button small public-header-cta">{L('ابدأ الآن', 'Get started')}</a>}
            <button aria-label={ar ? 'قائمة الموقع' : 'Site menu'} aria-expanded={menu} onClick={() => setMenu((value) => !value)} className="public-menu">{menu ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
      </header>

      {page === 'home' && <>
        <section className="public-hero">
          <div className="hero-horizon" aria-hidden="true" />
          <div className="public-hero-copy">
            <a href="#process" className="public-chip pmcas-rise"><span>{L('جديد', 'New')}</span>{L('مراجعة أداء مبنية على الأدلة، بقرار بشري', 'Evidence-based performance reviews, human-approved')}<ArrowUpRight size={15} /></a>
            <h1 className="pmcas-rise pmcas-rise-2">{ar ? <>افهم أداء تسويقك.<br />وابدأ بالإصلاح الصح.</> : <>Understand your marketing.<br />Fix what matters first.</>}</h1>
            <p className="public-lead pmcas-rise pmcas-rise-3">{L('من ملفات حملات متفرقة إلى صورة واحدة للإنفاق والتحويلات، ونتائج موثقة تعرف منها إيه اللي محتاج يتصلح، ومين المسؤول، وإيه الخطوة الجاية.', 'Turn scattered campaign exports into one clear view of spend and conversions, with evidence-backed findings, owners and next steps.')}</p>
            <div className="public-hero-actions pmcas-rise pmcas-rise-3">
              <a className="public-button" href="/sign-up" onClick={link(startPath)}>{copy.start}<ArrowUpRight size={19} /></a>
              <a className="public-button secondary" href="#outputs">{L('شوف المخرجات', 'See the outputs')}<ChevronDown size={18} /></a>
            </div>
          </div>

          <div className="hero-frame pmcas-rise pmcas-rise-3" aria-label={L('مثال توضيحي لمساحة المراجعة ببيانات تجريبية', 'Illustrative review workspace with sample data')}>
            <div className="hero-frame-bar">
              <span className="frame-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="frame-title">{L('مساحة المراجعة · متجر تجريبي', 'Review workspace · Sample store')}</span>
              <span className="frame-tag">{L('بيانات تجريبية', 'Sample data')}</span>
            </div>
            <div className="hero-frame-body">
              <aside className="frame-side" aria-hidden="true">
                {[[LayoutDashboard, L('نظرة عامة', 'Overview')], [Upload, L('البيانات', 'Data')], [ListChecks, L('المراجعات', 'Audits')], [Target, L('النتائج', 'Findings')], [FileCheck2, L('التقارير', 'Reports')]].map(([Icon, label], index) => {
                  const I = Icon as typeof Target;
                  return <span key={String(label)} className={index === 0 ? 'active' : ''}><I size={15} />{String(label)}</span>;
                })}
              </aside>
              <div className="frame-main">
                <div className="frame-kpis">
                  {kpis.map((kpi) => <div key={kpi.label} className={kpi.warn ? 'warn' : ''}>
                    <small>{kpi.label}</small>
                    <strong dir="ltr">{kpi.value}{kpi.unit && <em>{kpi.unit}</em>}</strong>
                    <span><bdi>{kpi.delta}</bdi></span>
                  </div>)}
                </div>
                <div className="frame-grid">
                  <div className="frame-chart">
                    <div className="frame-chart-head"><b>{L('الإنفاق مقابل التحويلات', 'Spend vs conversions')}</b><span className="legend"><i className="s" />{L('الإنفاق', 'Spend')}<i className="p" />{L('المنصة', 'Platform')}<i className="c" />{L('المستقل', 'Independent')}</span></div>
                    <div className="frame-bars" aria-hidden="true">
                      {bars.map((group, index) => <div key={index}><div className="g"><i className="s" style={{ height: group[0] + '%' }} /><i className="p" style={{ height: group[1] + '%' }} /><i className="c" style={{ height: group[2] + '%' }} /></div><small>{days[index]}</small></div>)}
                    </div>
                  </div>
                  <div className="frame-findings">
                    <b>{L('أحدث النتائج', 'Latest findings')}</b>
                    {previewFindings.map((finding) => <div key={finding.title}>
                      <span className={'sev ' + finding.tone}>{finding.sev}</span>
                      <p>{finding.title}</p>
                      <small>{finding.status}</small>
                    </div>)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="public-sources" aria-label={L('مصادر البيانات', 'Data sources')}>
          <p>{L('صدّر بياناتك كملفات CSV من المنصات اللي بتشتغل عليها، زي', 'Export your data as CSV from the platforms you already use, such as')}</p>
          <ul>{['Meta Ads', 'Google Ads', 'TikTok Ads', 'Snapchat Ads', 'GA4', L('نظام الطلبات / CRM', 'Orders / CRM')].map((name) => <li key={name}><FileSpreadsheet size={16} />{name}</li>)}</ul>
        </section>

        <section id="services" className="public-section">
          <div className="public-section-heading">
            <p className="public-eyebrow">{L('من البيانات إلى المتابعة', 'From data to follow-through')}</p>
            <h2>{L('كل مراجعة بتبدأ بسؤال واضح.', 'Every review starts with a clear question.')}</h2>
            <p>{L('هل البيانات كاملة؟ هل التحويلات متطابقة؟ وفين المراجعة تستاهل الأولوية؟', 'Is the data complete? Do conversions agree? Where should the review start?')}</p>
          </div>
          <div className="bento">
            <article className="bento-card wide feature">
              <div className="bento-copy"><GitCompareArrows size={24} /><h3>{L('مطابقة التحويلات بين المنصة ومصدرك', 'Reconcile platform and independent conversions')}</h3><p>{L('قارن اللي المنصة بتقوله باللي سجّله نظام الطلبات أو التحليلات، وشوف الفرق لكل حساب وحملة بنفس تعريف التحويل ونافذة الإسناد.', 'Compare what ad platforms report with your orders or analytics, per account and campaign, using the same conversion definition and attribution window.')}</p></div>
              <div className="bento-visual reconcile" aria-hidden="true">
                {[[L('المنصة', 'Platform'), 100, 'p', '1,240'], [L('المستقل', 'Independent'), 80, 'c', '986']].map(([label, width, tone, value]) => <div key={String(label)}><span>{String(label)}</span><div><i className={String(tone)} style={{ width: width + '%' }} /></div><b dir="ltr">{String(value)}</b></div>)}
                <p><span className="sev high">{L('فارق 20.4%', '20.4% gap')}</span>{L('أعلى من حد المراجعة (15%)', 'Above the 15% review threshold')}</p>
              </div>
            </article>
            <article className="bento-card"><Database size={24} /><h3>{L('بيانات تقدر تراجعها', 'Data you can inspect')}</h3><p>{L('استيراد CSV بمعاينة قبل الحفظ، وأخطاء واضحة لكل سطر، وإصدارات محفوظة لكل تحديث.', 'CSV imports with a preview before saving, clear errors per row, and a saved revision for every update.')}</p></article>
            <article className="bento-card"><ListChecks size={24} /><h3>{L('قواعد مراجعة قابلة للتفسير', 'Explainable audit rules')}</h3><p>{L('كل قاعدة بتوضح القيمة المرصودة والحد المعتمد وسبب النتيجة. مفيش صندوق أسود.', 'Each rule shows the observed value, the threshold and the reason. No black box.')}</p></article>
            <article className="bento-card"><UserCheck size={24} /><h3>{L('القرار للمراجع', 'The reviewer decides')}</h3><p>{L('النتائج بتطلع كمسودة. المراجع يقبلها أو يعدّلها أو يستبعدها قبل ما توصل للعميل.', 'Findings arrive as drafts. The reviewer accepts, edits or dismisses them before the client sees anything.')}</p></article>
            <article className="bento-card"><History size={24} /><h3>{L('تقارير ثابتة بإصدارها', 'Reports pinned to their data')}</h3><p>{L('التقرير المنشور بيفضل مرتبط بإصدار البيانات اللي اتعمل عليه، حتى لو البيانات اتحدثت بعدها.', 'A published report stays tied to the data revision it was built on, even after the data changes.')}</p></article>
          </div>
        </section>

        <section id="outputs" className="public-section">
          <div className="feature-row">
            <div className="feature-copy">
              <p className="public-eyebrow">{L('المخرجات اللي هتستلمها', 'What you take away')}</p>
              <h2>{L('تقرير تفهمه، ومتابعة عارفة طريقها.', 'A report you understand. A follow-up that knows where it is going.')}</h2>
              <p>{L('كل نتيجة راجعة لبياناتها، ومعاها نطاق المراجعة والفترة وسبب القرار.', 'Every finding traces back to its data, with the review scope, period and rationale.')}</p>
              <ul className="checklist">{[L('ملخص للإنفاق والتحويلات والفروق', 'Spend, conversions and discrepancies'), L('نتائج بأدلة وخطورة وحالة واضحة', 'Findings with evidence, severity and status'), L('مسؤول وموعد لكل إجراء', 'An owner and due date for every action'), L('تقارير بينشرها الفريق لحسابك', 'Reports the team publishes to your account')].map((text) => <li key={text}><CheckCircle2 size={19} />{text}</li>)}</ul>
              <a href="/pricing" className="public-text-link" onClick={link('/pricing')}>{L('اختار نطاق المراجعة', 'Choose your review scope')}<ArrowUpRight size={17} /></a>
            </div>
            <div className="feature-visual" aria-hidden="true">
              <div className="mock-card">
                <div className="mock-head"><b>{L('تقرير مراجعة الأداء', 'Performance review report')}</b><span className="frame-tag">RP-2026-0001</span></div>
                <div className="mock-metrics">{[[L('الإنفاق', 'Spend'), '48,200 SAR'], [L('تكلفة التحويل', 'Cost per conversion'), '48.9 SAR'], [L('النتائج المفتوحة', 'Open findings'), '4']].map(([label, value]) => <div key={label}><small>{label}</small><strong dir="ltr">{value}</strong></div>)}</div>
                {[[L('مراجعة تعريف التحويل في Meta', 'Review the Meta conversion definition'), L('سارة · 14 ديسمبر', 'Sara · Dec 14'), 'progress'], [L('إيقاف الحملة بدون تحويلات', 'Pause the zero-conversion campaign'), L('عمر · 10 ديسمبر', 'Omar · Dec 10'), 'done']].map(([title, owner, state]) => <div className="mock-row" key={title}><span className={'dot ' + state} /><p>{title}<small>{owner}</small></p><span className={'status ' + state}>{state === 'done' ? L('تم', 'Done') : L('قيد التنفيذ', 'In progress')}</span></div>)}
              </div>
            </div>
          </div>

          <div className="feature-row reverse">
            <div className="feature-copy">
              <p className="public-eyebrow">{L('مساحة مستقلة لكل عميل', 'A private space for each client')}</p>
              <h2>{L('العميل يشوف اللي يخصه بس.', 'Each client sees only their own work.')}</h2>
              <p>{L('بوابة العميل منفصلة عن أدوات الإدارة. العميل يرفع ملفاته ويتابع التقدم، والتقارير بتظهر له بعد ما الفريق ينشرها.', 'The client portal is separate from internal tools. Clients upload files and follow progress; reports appear once the team publishes them.')}</p>
              <ul className="checklist">{[L('رفع ملفات بتحقق فوري قبل الحفظ', 'File uploads validated before saving'), L('صلاحيات لكل عميل ومساحة عمل', 'Permissions per client and workspace'), L('سجل نشاط لكل تغيير في النتائج', 'An activity log for every finding change')].map((text) => <li key={text}><CheckCircle2 size={19} />{text}</li>)}</ul>
            </div>
            <div className="feature-visual" aria-hidden="true">
              <div className="mock-card">
                <div className="mock-head"><b>{L('بوابة العميل', 'Client portal')}</b><span className="frame-tag"><Lock size={12} />{L('خاص', 'Private')}</span></div>
                <div className="mock-steps">{[[L('تم استلام البيانات', 'Data received'), 'done'], [L('المراجعة جارية', 'Review in progress'), 'progress'], [L('التقرير جاهز', 'Report ready'), 'todo']].map(([label, state]) => <div key={label} className={state}><span />{label}</div>)}</div>
                <div className="mock-upload"><Upload size={18} /><p>campaigns-november.csv<small>{L('312 صف · بدون أخطاء', '312 rows · no errors')}</small></p><BadgeCheck size={18} className="ok" /></div>
              </div>
            </div>
          </div>
        </section>

        <section id="process" className="public-section">
          <div className="public-section-heading"><p className="public-eyebrow">{L('خطوات واضحة من أول يوم', 'A clear process from day one')}</p><h2>{L('اعرف إيه اللي هيحصل، خطوة بخطوة.', 'Know what happens next, step by step.')}</h2></div>
          <ol className="process">{[
            [L('عرّفنا بنشاطك', 'Tell us about your business'), L('أنشئ حساب شركتك وحدد نطاق المراجعة المناسب.', 'Create your company account and request a review scope.')],
            [L('جهّز بياناتك', 'Prepare your data'), L('بعد تفعيل الحساب، ارفع ملفاتك وراجع نتيجة التحقق.', 'After approval, upload your files and check validation.')],
            [L('راجع النتائج', 'Review the findings'), L('الفريق يفحص الأدلة ويحدد الإجراءات اللي تستاهل الأولوية.', 'The team reviews evidence and prioritizes the next actions.')],
            [L('تابع بخطة واضحة', 'Follow a clear plan'), L('شوف تقدم المراجعة والتقارير المنشورة لك في مساحتك.', 'Track progress and reports published to your portal.')],
          ].map(([title, text], index) => <li key={title}><span className="process-step" dir="ltr">{String(index + 1).padStart(2, '0')}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </section>

        <section className="public-section public-faq">
          <div className="public-section-heading"><p className="public-eyebrow">{L('أسئلة شائعة', 'FAQ')}</p><h2>{L('قبل ما تبدأ', 'Before you begin')}</h2></div>
          <div className="faq-list">{[
            [L('هل محتاج أربط حساباتي الإعلانية؟', 'Do I need to connect ad accounts?'), L('لأ. النسخة الحالية بتشتغل بملفات CSV للحملات والتحويلات، والفريق بيوضح لك التنسيق المطلوب حسب نطاق المراجعة.', 'No. The current version uses campaign and conversion CSV files. The team explains the required format for your scope.')],
            [L('هل المخرجات توصيات آلية نهائية؟', 'Are these final automated recommendations?'), L('لأ. القواعد بتساعد في اكتشاف اللي محتاج مراجعة، والفريق بيراجع الأدلة ويعتمد المخرجات قبل نشر التقرير لك.', 'No. Rules flag items for review; the team checks the evidence and approves outputs before publishing your report.')],
            [L('السعر بيتحدد إزاي؟', 'How is pricing determined?'), L('حسب عدد العملاء وحجم البيانات ونطاق المراجعة والمتابعة. تختار الباقة وتبعت الطلب، والفريق يتفق معاك على النطاق والسعر.', 'By number of clients, data volume, review scope and follow-up. Request a plan and agree the scope and quote with the team.')],
            [L('مين يقدر يشوف بياناتي؟', 'Who can see my data?'), L('فريق المراجعة المصرّح له على حسابك فقط. كل عميل له مساحة مستقلة وصلاحيات محددة.', 'Only the review team authorized on your account. Each client has a separate space with its own permissions.')],
          ].map(([title, text]) => <details key={title}><summary>{title}<ChevronDown size={18} /></summary><p>{text}</p></details>)}</div>
        </section>

        <section className="public-final">
          <div className="final-glow" aria-hidden="true" />
          <Sparkles size={26} />
          <h2>{L('ابدأ بصورة أوضح عن أداء نشاطك.', 'Start with a clearer picture of your performance.')}</h2>
          <p>{L('أنشئ حساب شركتك في دقيقتين، والفريق يتواصل معاك لتحديد نطاق المراجعة.', 'Create your company account in two minutes; the team will follow up to agree the review scope.')}</p>
          <div className="public-hero-actions"><a className="public-button" href="/sign-up" onClick={link(startPath)}>{copy.start}<ArrowUpRight size={19} /></a><a className="public-button secondary" href="/pricing" onClick={link('/pricing')}>{L('شوف الباقات', 'View plans')}</a></div>
        </section>
      </>}

      {page === 'pricing' && <section className="public-section public-pricing">
        <div className="hero-horizon small" aria-hidden="true" />
        <div className="public-section-heading"><p className="public-eyebrow">{L('نطاق يناسب طريقة شغلك', 'A scope that fits your work')}</p><h1>{L('مراجعة أولى، أو متابعة مستمرة.', 'A first review. Or an ongoing partnership.')}</h1><p>{L('اختار النطاق الأقرب لاحتياجك. بنراجع حجم البيانات وطريقة المتابعة، وبعدين نتفق معاك على عرض السعر قبل بدء الخدمة.', 'Choose the scope closest to your needs. We review data volume and follow-up, then agree a quote before work begins.')}</p></div>
        <div className="public-plan-grid">{plans.map((plan, index) => <article key={plan.id} className={index === 1 ? 'public-plan featured' : 'public-plan'}>
          {index === 1 && <span className="plan-badge">{L('موصى به للمتابعة', 'Recommended for follow-up')}</span>}
          <h2>{ar ? plan.name : plan.en}</h2>
          <p>{ar ? plan.description : ['Understand your campaign data and review priorities.', 'Turn a review into a structured follow-up.', 'Agree a tailored scope for multiple clients and a team.'][index]}</p>
          <strong>{L('عرض سعر مخصص', 'Tailored quote')}</strong><small>{L('بعد تحديد النطاق وحجم البيانات', 'After agreeing scope and data volume')}</small>
          <a className={index === 1 ? 'public-button' : 'public-button secondary'} href={'/sign-up?plan=' + plan.id} onClick={link(signedIn ? '/workspaces' : '/sign-up?plan=' + plan.id)}>{L('اطلب الباقة', 'Request this plan')}<ArrowUpRight size={18} /></a>
          <ul>{(ar ? plan.features : [
            ['Campaign and conversion review', 'Evidence-backed findings', 'Saved review report', 'Private client workspace'],
            ['Performance audit outputs', 'Agreed review cadence', 'Action owners and due dates', 'Published progress reports'],
            ['Tailored review scope', 'Client-specific permissions', 'Review team coordination', 'Agreed data and support limits'],
          ][index]).map((feature) => <li key={feature}><Check size={17} />{feature}</li>)}</ul>
        </article>)}</div>
        <p className="public-pricing-note"><ShieldCheck size={16} />{L('اختيار الباقة بيسجل طلب مراجعة. السعر والمدة والمخرجات بيتفق عليها قبل أي دفع.', 'Choosing a plan creates a review request. Price, timeline and deliverables are agreed before any payment.')}</p>
      </section>}

      {page === 'signup' && <section className="public-signup">
        <div className="signup-copy">
          <p className="public-eyebrow">{L('مساحتك الخاصة تبدأ هنا', 'Your workspace starts here')}</p>
          <h1>{L('خلّي المراجعة منظمة من أول خطوة.', 'Keep your review organized from day one.')}</h1>
          <p className="public-lead">{L('أنشئ حساب شركتك واختار نطاق المراجعة. المسؤول بيراجع الطلب ويفعّل رفع البيانات والمتابعة.', 'Create your company account and choose a review scope. An administrator reviews the request and enables data uploads.')}</p>
          <ul className="checklist">{[L('مساحة خاصة لشركتك', 'A private space for your company'), L('رفع ملفات بتحقق فوري', 'File uploads with instant validation'), L('تقارير بتوصلك بعد اعتمادها', 'Reports delivered after approval')].map((text) => <li key={text}><CheckCircle2 size={19} />{text}</li>)}</ul>
          <div className="public-signup-note"><ShieldCheck size={20} /><span>{L('هتدخل على بوابة العميل الخاصة بشركتك. تفعيل الحساب وطلب الباقة بيتموا بمراجعة المسؤول.', 'You will enter your company portal. Account activation and plan requests are reviewed by an administrator.')}</span></div>
        </div>
        <form onSubmit={register} className="public-form">
          <h2>{L('إنشاء حساب العميل', 'Create a client account')}</h2>
          {error && <p role="alert" className="form-error">{translate(error)}</p>}
          <label>{L('الاسم الكامل', 'Full name')}<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
          <label>{L('اسم الشركة أو النشاط', 'Company or business')}<input name="company" required minLength={2} maxLength={120} autoComplete="organization" /></label>
          <label>{L('البريد الإلكتروني', 'Email')}<input name="email" type="email" required maxLength={254} autoComplete="email" dir="ltr" /></label>
          <div className="form-pair">
            <label>{L('رمز الدخول', 'Passcode')}<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /><small>{L('12 حرف على الأقل', 'At least 12 characters')}</small></label>
            <label>{L('تأكيد رمز الدخول', 'Confirm passcode')}<input name="confirm" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
          </div>
          <label>{L('نطاق المراجعة', 'Review scope')}<select value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{ar ? plan.name : plan.en}</option>)}</select></label>
          <button className="public-button" disabled={busy}>{busy ? L('جارٍ إنشاء الحساب…', 'Creating account…') : L('أنشئ حسابي', 'Create my account')}<ArrowUpRight size={18} /></button>
          <p className="public-small">{L('عندك حساب بالفعل؟', 'Already have an account?')} <a href="/sign-in" onClick={link('/sign-in')}>{copy.login}</a></p>
        </form>
      </section>}

      <footer className="public-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <a href="/" className="public-logo" onClick={link('/')}><img src="/brand/pmcas-icon.png" width={28} height={28} alt="" /> PMCAS</a>
            <p>{L('نظام مراجعة أداء التسويق والتحويلات. وضوح في البيانات، وتنظيم في المتابعة.', 'Performance Marketing & Conversion Audit System. Clear data, organized follow-through.')}</p>
          </div>
          <div><h3>{L('المنتج', 'Product')}</h3><a href="/#services">{copy.services}</a><a href="/#outputs">{copy.outputs}</a><a href="/#process">{copy.how}</a></div>
          <div><h3>{L('الحساب', 'Account')}</h3><a href="/pricing" onClick={link('/pricing')}>{copy.pricing}</a><a href="/sign-up" onClick={link('/sign-up')}>{L('إنشاء حساب', 'Create account')}</a><a href="/sign-in" onClick={link('/sign-in')}>{copy.login}</a></div>
          <div><h3>{L('اللغة', 'Language')}</h3><button onClick={onLocale}>{ar ? 'English' : 'العربية'}</button></div>
        </div>
        <div className="footer-base"><span dir="ltr">© 2026 PMCAS</span><span>{L('كل الأرقام في هذه الصفحة بيانات توضيحية.', 'All figures on this page are illustrative sample data.')}</span></div>
      </footer>
    </div>
  );
}
