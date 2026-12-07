import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, CheckCircle2, ChevronDown, FileCheck2, Layers3, Menu, ShieldCheck, Target, X } from 'lucide-react';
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
    services: ar ? 'ماذا نقدم' : 'Services', how: ar ? 'كيف نعمل' : 'How it works',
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
  return (
    <div className="public-site">
      <header className="public-header">
        <a href="/" className="public-logo" onClick={(event) => { event.preventDefault(); go('/'); }}>
          <img src="/brand/pmcas-icon.png" width={38} height={38} alt="" /> PMCAS
        </a>
        <nav aria-label={ar ? 'التنقّل الرئيسي' : 'Main navigation'} className={menu ? 'public-nav open' : 'public-nav'}>
          <a href="/#services" onClick={() => setMenu(false)}>{copy.services}</a>
          <a href="/#process" onClick={() => setMenu(false)}>{copy.how}</a>
          <a href="/pricing" aria-current={page === 'pricing' ? 'page' : undefined} onClick={(event) => { event.preventDefault(); go('/pricing'); }}>{copy.pricing}</a>
        </nav>
        <div className="public-header-actions">
          <button onClick={onLocale} className="public-language">{ar ? 'EN' : 'العربية'}</button>
          <a href={signedIn ? '/workspaces' : '/sign-in'} onClick={(event) => { event.preventDefault(); go(signedIn ? '/workspaces' : '/sign-in'); }} className="public-login">{signedIn ? (ar ? 'مساحتي' : 'My workspace') : copy.login}</a>
          <button aria-label={ar ? 'قائمة الموقع' : 'Site menu'} aria-expanded={menu} onClick={() => setMenu((value) => !value)} className="public-menu">{menu ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </header>

      {page === 'home' && <>
        <section className="public-hero">
          <div className="public-hero-copy">
            <p className="public-eyebrow">{ar ? 'وضوح أكبر. قرارات أدق.' : 'Clearer evidence. Better decisions.'}</p>
            <h1>{ar ? <>افهم أداء تسويقك.<br /><span>وابدأ بالإصلاح الصح.</span></> : <>Understand your marketing.<br /><span>Act on what matters.</span></>}</h1>
            <p className="public-lead">{ar ? 'من بيانات حملات متفرقة إلى صورة واضحة للإنفاق والتحويلات، ونتائج موثقة تعرف منها ماذا تصلح، ومن المسؤول، وما الخطوة التالية.' : 'Bring campaign data together, understand spend and conversions, and turn evidence into clear actions with owners and next steps.'}</p>
            <div className="public-hero-actions">
              <a className="public-button" href="/sign-up" onClick={(event) => { event.preventDefault(); go(signedIn ? '/workspaces' : '/sign-up'); }}>{copy.start}<ArrowUpRight size={20} /></a>
              <a href="#outputs" className="public-text-link">{ar ? 'شاهد المخرجات' : 'Explore the outputs'}<ChevronDown size={17} /></a>
            </div>
            <p className="public-small">{ar ? 'مراجعة منظمة بالأدلة، مع تحكم كامل للمراجع البشري.' : 'Evidence-based reviews, with a human reviewer in control.'}</p>
          </div>
          <div className="product-preview" aria-label={ar ? 'مثال توضيحي لتقرير ببيانات تجريبية' : 'Illustrative report with sample data'}>
            <div className="preview-top"><span className="preview-live-dot" />{ar ? 'ملخص مراجعة الأداء' : 'Performance review'}<span className="preview-demo">{ar ? 'بيانات تجريبية' : 'Sample data'}</span></div>
            <div className="preview-title">{ar ? 'الأرقام تحكي قصة أوضح.' : 'A clearer story in your numbers.'}</div>
            <div className="preview-stats"><div><small>{ar ? 'الإنفاق' : 'Ad spend'}</small><strong dir="ltr">1,050 <em>SAR</em></strong></div><div><small>{ar ? 'تحويلات المنصة' : 'Platform conversions'}</small><strong>7</strong></div><div><small>{ar ? 'التحويلات المستقلة' : 'Independent conversions'}</small><strong>70</strong></div></div>
            <div className="preview-chart" aria-hidden="true">{[38, 52, 43, 76, 62, 88, 72, 95, 83, 67, 90, 100].map((height, index) => <div key={index} style={{ height: height + '%' }} />)}</div>
            <div className="preview-insight"><div className="preview-insight-icon"><Target size={21} /></div><div><strong>{ar ? 'فارق التحويلات يحتاج مراجعة' : 'Conversion discrepancy needs a review'}</strong><p>{ar ? 'تحقق من تعريفات التحويل وإعدادات الإسناد قبل تغيير الميزانية.' : 'Check conversion definitions and attribution before changing the budget.'}</p></div></div>
            <div className="preview-bottom"><FileCheck2 size={16} />{ar ? 'تقرير محفوظ · مرجع RP-2026-0001' : 'Saved report · RP-2026-0001'}</div>
          </div>
        </section>

        <section id="services" className="public-section">
          <div className="public-section-heading"><p className="public-eyebrow">{ar ? 'من البيانات إلى المتابعة' : 'From data to follow-through'}</p><h2>{ar ? 'كل مراجعة تبدأ بسؤال واضح.' : 'Every review starts with a clear question.'}</h2><p>{ar ? 'هل البيانات مكتملة؟ هل التحويلات متطابقة؟ وأين تستحق المراجعة الأولوية؟' : 'Is the data complete? Do conversions agree? Where should the review start?'}</p></div>
          <div className="public-service-grid">{[
            { icon: Layers3, title: ar ? 'بيانات يمكن مراجعتها' : 'Data you can inspect', text: ar ? 'استورد ملفات الحملات والتحويلات، وراجع الأخطاء والإصدارات قبل اعتماد البيانات.' : 'Import campaign and conversion files, review validation errors and preserve dataset revisions.' },
            { icon: Target, title: ar ? 'نتائج مرتبطة بالأدلة' : 'Findings backed by evidence', text: ar ? 'افحص التغطية وجودة الإسناد وفروق التحويلات وتغير تكلفة الاكتساب في سياقها.' : 'Review data coverage, attribution, conversion discrepancies and acquisition costs in context.' },
            { icon: FileCheck2, title: ar ? 'مخرجات قابلة للمتابعة' : 'Outputs you can act on', text: ar ? 'نتائج بمسؤول وموعد وحالة، وتقارير محفوظة يراجعها الفريق وينشرها للعميل.' : 'Assign findings, dates and statuses, then share reviewed report snapshots with the client.' },
          ].map(({ icon: Icon, title, text }) => <article key={title} className="public-service-card"><Icon size={26} /><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>

        <section id="process" className="public-process">
          <div className="public-section-heading"><p className="public-eyebrow">{ar ? 'خطوات واضحة من البداية' : 'A clear process from day one'}</p><h2>{ar ? 'تعرّف على الرحلة، قبل ما تبدأ.' : 'Know what happens next.'}</h2></div>
          <div className="public-process-grid">{[
            [ar ? 'عرّفنا بنشاطك' : 'Tell us about your business', ar ? 'أنشئ حساب شركتك وحدد نطاق المراجعة المناسب.' : 'Create your company account and request a review scope.'],
            [ar ? 'جهّز بياناتك' : 'Prepare your data', ar ? 'بعد اعتماد الحساب، ارفع ملفاتك وراجع نتيجة التحقق.' : 'After account approval, upload your files and check validation.'],
            [ar ? 'راجع النتائج' : 'Review the findings', ar ? 'يفحص الفريق الأدلة ويحدد الإجراءات التي تستحق الأولوية.' : 'The team reviews evidence and prioritizes the next actions.'],
            [ar ? 'تابع بخطة واضحة' : 'Follow a clear plan', ar ? 'شاهد تقدم المراجعة والتقارير المنشورة لك في مساحتك.' : 'Track review progress and reports published to your portal.'],
          ].map(([title, text], index) => <article key={title}><span className="process-step">{String(index + 1).padStart(2, '0')}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>

        <section id="outputs" className="public-section public-output">
          <div><p className="public-eyebrow">{ar ? 'المخرجات التي تتوقعها' : 'What you take away'}</p><h2>{ar ? 'تقرير تفهمه، ومتابعة تعرف طريقها.' : 'An understandable report. An actionable follow-up.'}</h2><p>{ar ? 'ترجع كل نتيجة إلى بياناتها، وتعرف نطاق المراجعة والفترة ومبررات القرار. يظل التقرير المحفوظ مرتبطًا بإصداره حتى بعد تحديث البيانات.' : 'Trace findings to their data, understand the review scope and rationale, and retain a snapshot even after data updates.'}</p><a href="/pricing" className="public-text-link" onClick={(event) => { event.preventDefault(); go('/pricing'); }}>{ar ? 'اختر نطاق المراجعة' : 'Choose your review scope'}<ArrowUpRight size={18} /></a></div>
          <div className="output-list">{[ar ? 'ملخص للإنفاق والتحويلات والفروق' : 'Spend, conversions and discrepancies', ar ? 'نتائج لها أدلة وحالة واضحة' : 'Findings with evidence and clear status', ar ? 'مسؤول ومواعيد للإجراءات' : 'Action owners and due dates', ar ? 'تقارير ينشرها الفريق لحسابك' : 'Reports published to your account'].map((text) => <div key={text}><CheckCircle2 size={21} /><span>{text}</span></div>)}</div>
        </section>

        <section className="public-trust"><ShieldCheck size={30} /><div><h2>{ar ? 'العميل يشوف اللي يخصه.' : 'Each client sees their own work.'}</h2><p>{ar ? 'مساحة العميل مستقلة عن أدوات الإدارة. التقارير تظهر بعد نشرها، والوصول للملفات والمخرجات مرتبط بصلاحيات الحساب.' : 'Client screens are separate from internal tools. Reports appear after publication and access follows account permissions.'}</p></div></section>
        <section className="public-section public-faq"><h2>{ar ? 'أسئلة قبل البداية' : 'Before you begin'}</h2>{[
          [ar ? 'هل أحتاج ربط حساباتي الإعلانية؟' : 'Do I need to connect ad accounts?', ar ? 'النسخة الحالية تعمل بملفات CSV للحملات والتحويلات. يوضح الفريق تنسيق البيانات المطلوب حسب نطاق المراجعة.' : 'The current version uses campaign and conversion CSV files. The team will explain the required data format.'],
          [ar ? 'هل المخرجات توصيات آلية نهائية؟' : 'Are these final automated recommendations?', ar ? 'القواعد تساعد في اكتشاف ما يحتاج المراجعة. يراجع الفريق الأدلة ويعتمد المخرجات قبل نشر التقرير لك.' : 'Rules flag items for review. The team reviews evidence and approves outputs before publishing your report.'],
          [ar ? 'كيف يتم تحديد السعر؟' : 'How is pricing determined?', ar ? 'حسب عدد العملاء وحجم البيانات ونطاق المراجعة والمتابعة. تختار الباقة وترسل الطلب، ثم يتفق الفريق معك على النطاق والسعر.' : 'Pricing depends on clients, data volume, review scope and follow-up. Request a plan and agree the scope and quote with the team.'],
        ].map(([title, text]) => <details key={title}><summary>{title}<ChevronDown size={18} /></summary><p>{text}</p></details>)}</section>
        <section className="public-final"><h2>{ar ? 'ابدأ بصورة أوضح عن أداء نشاطك.' : 'Start with a clearer picture.'}</h2><a className="public-button" href="/sign-up" onClick={(event) => { event.preventDefault(); go(signedIn ? '/workspaces' : '/sign-up'); }}>{copy.start}<ArrowUpRight size={20} /></a></section>
      </>}

      {page === 'pricing' && <section className="public-section public-pricing">
        <div className="public-section-heading"><p className="public-eyebrow">{ar ? 'نطاق يناسب طريقة شغلك' : 'A scope that fits your work'}</p><h1>{ar ? 'مراجعة أولى، أو متابعة مستمرة.' : 'A first review. Or an ongoing partnership.'}</h1><p>{ar ? 'اختر النطاق الأقرب لاحتياجك. نراجع حجم البيانات وطريقة المتابعة، ثم نتفق معك على عرض السعر قبل بدء الخدمة.' : 'Choose the scope closest to your needs. We review data volume and follow-up, then agree a quote before work begins.'}</p></div>
        <div className="public-plan-grid">{plans.map((plan, index) => <article key={plan.id} className={index === 1 ? 'public-plan featured' : 'public-plan'}><h2>{ar ? plan.name : plan.en}</h2><p>{ar ? plan.description : ['Understand your campaign data and review priorities.', 'Turn a review into a structured follow-up.', 'Agree a tailored scope for multiple clients and a team.'][index]}</p><strong>{ar ? 'عرض سعر مخصص' : 'Tailored quote'}</strong><small>{ar ? 'بعد تحديد النطاق وحجم البيانات' : 'After agreeing scope and data volume'}</small><ul>{(ar ? plan.features : [
          ['Campaign and conversion review', 'Evidence-backed findings', 'Saved review report', 'Private client workspace'],
          ['Performance audit outputs', 'Agreed review cadence', 'Action owners and due dates', 'Published progress reports'],
          ['Tailored review scope', 'Client-specific permissions', 'Review team coordination', 'Agreed data and support limits'],
        ][index]).map((feature) => <li key={feature}><Check size={17} />{feature}</li>)}</ul><a className="public-button" href={'/sign-up?plan=' + plan.id} onClick={(event) => { event.preventDefault(); go(signedIn ? '/workspaces' : '/sign-up?plan=' + plan.id); }}>{ar ? 'اطلب الباقة' : 'Request this plan'}<ArrowUpRight size={18} /></a></article>)}</div>
        <p className="public-pricing-note">{ar ? 'اختيار الباقة يسجل طلبًا للمراجعة. يتم الاتفاق على السعر والمدة والمخرجات قبل أي دفع.' : 'Choosing a plan creates a review request. Price, timeline and deliverables are agreed before payment.'}</p>
      </section>}

      {page === 'signup' && <section className="public-signup">
        <div><p className="public-eyebrow">{ar ? 'مساحتك الخاصة تبدأ هنا' : 'Your workspace starts here'}</p><h1>{ar ? 'خلّي المراجعة منظمة من أول خطوة.' : 'Keep your review organized from day one.'}</h1><p className="public-lead">{ar ? 'أنشئ حساب شركتك، واختر نطاق المراجعة. يراجع المسؤول الطلب ويفعّل رفع البيانات والمتابعة.' : 'Create your company account and choose a review scope. An administrator reviews the request and enables data uploads.'}</p><div className="public-signup-note"><ShieldCheck size={22} /><span>{ar ? 'ستدخل إلى بوابة العميل الخاصة بشركتك. تفعيل الحساب وطلب الباقة يتمان بمراجعة المسؤول.' : 'You will enter your company portal. Account activation and plan requests are reviewed by an administrator.'}</span></div></div>
        <form onSubmit={register} className="public-form">
          <h2>{ar ? 'إنشاء حساب العميل' : 'Create a client account'}</h2>
          {error && <p role="alert" className="form-error">{translate(error)}</p>}
          <label>{ar ? 'الاسم الكامل' : 'Full name'}<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
          <label>{ar ? 'اسم الشركة أو النشاط' : 'Company or business'}<input name="company" required minLength={2} maxLength={120} autoComplete="organization" /></label>
          <label>{ar ? 'البريد الإلكتروني' : 'Email'}<input name="email" type="email" required maxLength={254} autoComplete="email" dir="ltr" /></label>
          <label>{ar ? 'رمز الدخول' : 'Passcode'}<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /><small>{ar ? '١٢ حرفًا على الأقل' : 'At least 12 characters'}</small></label>
          <label>{ar ? 'تأكيد رمز الدخول' : 'Confirm passcode'}<input name="confirm" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
          <label>{ar ? 'نطاق المراجعة' : 'Review scope'}<select value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{ar ? plan.name : plan.en}</option>)}</select></label>
          <button className="public-button" disabled={busy}>{busy ? (ar ? 'جارٍ إنشاء الحساب…' : 'Creating account…') : (ar ? 'أنشئ حسابي' : 'Create my account')}<ArrowUpRight size={18} /></button>
          <p className="public-small">{ar ? 'عندك حساب بالفعل؟' : 'Already have an account?'} <a href="/sign-in" onClick={(event) => { event.preventDefault(); go('/sign-in'); }}>{copy.login}</a></p>
        </form>
      </section>}
      <footer className="public-footer"><a href="/" onClick={(event) => { event.preventDefault(); go('/'); }}>PMCAS</a><span>{ar ? 'وضوح في البيانات. تنظيم في المتابعة.' : 'Clear data. Organized follow-through.'}</span><a href="/pricing" onClick={(event) => { event.preventDefault(); go('/pricing'); }}>{copy.pricing}</a><a href="/sign-in" onClick={(event) => { event.preventDefault(); go('/sign-in'); }}>{copy.login}</a></footer>
    </div>
  );
}
