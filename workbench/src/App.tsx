import { PublicSite } from './client/screens/PublicSite.tsx';
import { PortalScreen } from './client/screens/PortalScreen.tsx';
import { ClientReportView } from './client/screens/ClientReportView.tsx';
import { setTranslationLocale, translate } from './client/localize.ts';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Database,
  Download,
  FileSearch,
  FileText,
  FlaskConical,
  FolderKanban,
  Gauge,
  Languages,
  Lightbulb,
  ListChecks,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { NAV_GROUPS, SHARED_KEYS, activeNavItemId, navBreadcrumb, resolveNavHref, type NavIcon } from '../../branding/navigation.ts';
import { workbenchClientIdCandidates } from '../../lib/brands/workbench-link.ts';
import { apiFetch, setAuthToken } from './client/api.ts';
import { Locale, t } from './client/i18n.ts';
import { AuditsScreen } from './client/screens/AuditsScreen.tsx';
import { DataImportsScreen } from './client/screens/DataImportsScreen.tsx';
import { FindingsScreen } from './client/screens/FindingsScreen.tsx';
import { OverviewScreen } from './client/screens/OverviewScreen.tsx';
import { ReportsScreen } from './client/screens/ReportsScreen.tsx';
import { SignInScreen } from './client/screens/SignInScreen.tsx';
import { WorkspaceSettingsScreen } from './client/screens/WorkspaceSettingsScreen.tsx';
import { AuthorizedWorkspaceEntry, WorkspacesScreen } from './client/screens/WorkspacesScreen.tsx';
import { Role, User } from './shared/types.ts';

type ParsedRoute =
  | { view: 'sign-in' }
  | { view: 'workspaces' }
  | { view: 'workspace-settings'; workspaceId: string }
  | {
      view: 'client-overview' | 'client-data' | 'client-audits' | 'client-findings' | 'client-reports';
      clientId: string;
    };

const NAV_ICONS: Record<NavIcon, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>> = {
  home: FolderKanban, overview: BarChart3, data: Database, checks: ListChecks, alerts: ShieldAlert, reports: FileText,
  dashboard: Gauge, brands: Building2, audits: ClipboardList, reviews: ClipboardCheck, clientReports: FileSearch,
  findings: AlertTriangle, recommendations: Lightbulb, experiments: FlaskConical, exports: Download, settings: Settings,
};

/** Locale is shared with the consulting pages through a cookie (they render on the server). */
function readSharedLocale(): Locale {
  const cookie = document.cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(SHARED_KEYS.locale + '='));
  const value = cookie?.slice(SHARED_KEYS.locale.length + 1) ?? localStorage.getItem(SHARED_KEYS.locale);
  return value === 'en' ? 'en' : 'ar';
}

/** After sign-in, return to the consulting page that asked for it (same-origin /consulting paths only). */
function followConsultingReturn() {
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || !/^\/consulting(\/|$|\?)/.test(next) || next.startsWith('//')) return false;
  // Guard against a bounce loop if the consulting pages still can't see the session.
  const bounces = Number(sessionStorage.getItem('pmcas-consulting-bounce') ?? '0');
  if (bounces >= 2) {
    sessionStorage.removeItem('pmcas-consulting-bounce');
    return false;
  }
  sessionStorage.setItem('pmcas-consulting-bounce', String(bounces + 1));
  window.location.assign(next);
  return true;
}

function parsePath(pathname: string): ParsedRoute {
  if (pathname === '/sign-in') return { view: 'sign-in' };
  if (pathname === '/workspaces' || pathname === '/') return { view: 'workspaces' };

  const wsMatch = pathname.match(/^\/workspaces\/([^/]+)\/settings$/);
  if (wsMatch) {
    return { view: 'workspace-settings', workspaceId: decodeURIComponent(wsMatch[1]) };
  }

  const clientMatch = pathname.match(/^\/clients\/([^/]+)\/(overview|data|audits|findings|reports)$/);
  if (clientMatch) {
    const clientId = decodeURIComponent(clientMatch[1]);
    const tab = clientMatch[2];
    return { view: `client-${tab}` as ParsedRoute['view'] & `client-${string}`, clientId } as ParsedRoute;
  }

  return { view: 'workspaces' };
}

export default function App() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<AuthorizedWorkspaceEntry[]>([]);
  const [storageMode, setStorageMode] = useState<'synthetic_preview' | 'postgres_durable'>('synthetic_preview');
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/sign-in');
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>(readSharedLocale);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('pmcas-theme-v2') !== 'light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  setTranslationLocale(locale);

  useEffect(() => {
    localStorage.setItem(SHARED_KEYS.locale, locale);
    document.cookie = `${SHARED_KEYS.locale}=${locale}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    localStorage.setItem('pmcas-theme-v2', darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(new URL(nextPath, window.location.origin).pathname);
    window.scrollTo({ top: 0, behavior: 'instant' });
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setPathname(window.location.pathname || '/workspaces');
      setMobileMenuOpen(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const trigger = document.querySelector<HTMLButtonElement>('[aria-controls="workbench-sidebar"]');
        const controls = [trigger, ...document.querySelectorAll<HTMLElement>('#workbench-sidebar button:not(:disabled), #workbench-sidebar select')].filter(Boolean) as HTMLElement[];
        event.preventDefault();
        const current = controls.indexOf(document.activeElement as HTMLElement);
        const next = event.shiftKey
          ? (current - 1 + controls.length) % controls.length
          : (current + 1) % controls.length;
        controls[next]?.focus();
      }
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        document.querySelector<HTMLButtonElement>('[aria-controls="workbench-sidebar"]')?.focus();
      }
    };
    const media = window.matchMedia('(min-width: 1024px)');
    const closeDesktopMenu = () => { if (media.matches) setMobileMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    media.addEventListener('change', closeDesktopMenu);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      media.removeEventListener('change', closeDesktopMenu);
    };
  }, [mobileMenuOpen]);

  const loadWorkspaces = useCallback(async () => {
    const res = await apiFetch<{
      workspaces: AuthorizedWorkspaceEntry[];
      storageMode: 'synthetic_preview' | 'postgres_durable';
    }>('/api/workspaces');
    setWorkspaces(res.workspaces);
    setStorageMode(res.storageMode);
    return res.workspaces;
  }, []);

  const handleAuthenticated = async (signedInUser: User, token?: string) => {
    setAuthToken(token ?? null);
    setUser(signedInUser);
    if (signedInUser.accountType === 'client') {
      setSessionNotice(null);
      // A client who opened a portal page before signing in returns to that page.
      const requested = window.location.pathname;
      navigate(/^\/portal\/(data|reports|plan)$/.test(requested) ? requested : '/portal');
      return;
    }
    const list = await loadWorkspaces();
    setSessionNotice(null);
    const firstClient = list.flatMap((w) => w.clients)[0];
    setActiveClientId(firstClient?.id ?? null);
    if (!followConsultingReturn()) navigate('/workspaces');
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const session = await apiFetch<{ user: User }>('/api/auth/me');
        if (cancelled) return;
        setUser(session.user);
        if (session.user.accountType === 'client') {
          if (window.location.pathname === '/sign-in') navigate('/portal');
          return;
        }
        const list = await loadWorkspaces();
        if (cancelled) return;
        if (window.location.pathname === '/sign-in') {
          const first = list.flatMap((entry) => entry.clients)[0];
          if (first) setActiveClientId(first.id);
          if (!followConsultingReturn()) navigate('/workspaces');
        }
      } catch {
        // A missing or expired session shows the sign-in form.
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    })();
    return () => { cancelled = true; };
  }, [loadWorkspaces, navigate]);

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', body: '{}' });
    } catch (error) {
      setSessionNotice(error instanceof Error ? error.message : 'Unable to sign out.');
      return;
    }
    setAuthToken(null);
    setUser(null);
    setWorkspaces([]);
    setActiveClientId(null);
    navigate('/');
  };

  const handleSelectClient = (clientId: string, subView: 'overview' | 'data' | 'audits' | 'findings' | 'reports' = 'overview') => {
    // Clearing prior client data happens cleanly via key={clientId} and state reset on clientId change
    setActiveClientId(clientId);
    const reference = workspaces.flatMap((entry) => entry.clients).find((client) => client.id === clientId)?.reference ?? clientId;
    navigate(`/clients/${encodeURIComponent(reference)}/${subView}`);
  };

  const allAuthorizedClients = useMemo(
    () => workspaces.flatMap((w) => w.clients),
    [workspaces]
  );

  const adminWorkspace = useMemo(
    () => workspaces.find((w) => w.isWorkspaceAdmin)?.workspace ?? null,
    [workspaces]
  );

  // Share the selected client with the consulting pages (same origin).
  useEffect(() => {
    const entry = allAuthorizedClients.find((client) => client.id === activeClientId);
    if (entry) localStorage.setItem(SHARED_KEYS.activeClient, entry.reference ?? entry.id);
  }, [activeClientId, allAuthorizedClients]);

  useEffect(() => {
    if (activeClientId || allAuthorizedClients.length === 0) return;
    const stored = localStorage.getItem(SHARED_KEYS.activeClient);
    const match = allAuthorizedClients.find((client) => client.reference === stored || client.id === stored);
    if (match) setActiveClientId(match.id);
  }, [activeClientId, allAuthorizedClients]);

  const route = useMemo(() => {
    const parsed = parsePath(pathname);
    if ('clientId' in parsed) {
      // Links from the consulting pages may carry the owner-workspace id of a sample client (see lib/brands/workbench-link.ts).
      const candidates = workbenchClientIdCandidates(parsed.clientId);
      const match = allAuthorizedClients.find((client) => candidates.includes(client.id) || client.reference === parsed.clientId);
      if (match) return { ...parsed, clientId: match.id };
    }
    return parsed;
  }, [pathname, allAuthorizedClients]);

  // Keep activeClientId synced when navigating directly to a client URL
  useEffect(() => {
    if ('clientId' in route && route.clientId !== activeClientId) {
      setActiveClientId(route.clientId);
    }
  }, [route, activeClientId]);

  const currentClient = useMemo(
    () => allAuthorizedClients.find((c) => c.id === activeClientId) ?? null,
    [allAuthorizedClients, activeClientId]
  );

  const currentRole: Role = currentClient?.role ?? 'viewer';

  if (checkingSession) return <main className="p-8" role="status">{translate("Opening PMCAS…")}</main>;

  const publicPage = pathname === '/' ? 'home' : pathname === '/pricing' ? 'pricing' : pathname === '/sign-up' ? 'signup' : null;
  if (publicPage) {
    return <PublicSite key={publicPage} page={publicPage} locale={locale}
      onLocale={() => setLocale((value) => value === 'ar' ? 'en' : 'ar')}
      navigate={(path) => navigate(user?.accountType === 'client' && path === '/workspaces' ? '/portal' : path)}
      onAuthenticated={handleAuthenticated} signedIn={!!user} />;
  }
  // Client report view (portal clients and internal previews), outside the app shell so it prints cleanly.
  const reportView = /^\/report-view\/(consulting|data-check)\/([^/]+)$/.exec(pathname);
  if (user && reportView) {
    const isClient = user.accountType === 'client';
    return <ClientReportView kind={reportView[1] as 'consulting' | 'data-check'} id={decodeURIComponent(reportView[2])}
      isClient={isClient} clientId={new URLSearchParams(window.location.search).get('client')}
      onBack={() => { if (window.history.length > 1) window.history.back(); else navigate(isClient ? '/portal/reports' : '/workspaces'); }} />;
  }
  if (user?.accountType === 'client') {
    return <PortalScreen user={user} pathname={pathname.startsWith('/portal') ? pathname : '/portal'}
      locale={locale} onLocale={() => setLocale((value) => value === 'ar' ? 'en' : 'ar')}
      navigate={navigate} onSignOut={() => void handleSignOut()} />;
  }

  if (!user) {
    return (
      <div>
        <button
          type="button"
          className="fixed top-4 end-4 z-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          onClick={() => setLocale((current) => current === 'ar' ? 'en' : 'ar')}
        >
          {locale === 'ar' ? 'English' : 'العربية'}
        </button>
        <a href="/" onClick={(event) => { event.preventDefault(); navigate('/'); }} className="fixed top-4 start-4 z-10 text-sm underline">{locale === 'ar' ? 'الصفحة الرئيسية' : 'Home'}</a>
        <SignInScreen
          onAuthenticated={handleAuthenticated}
          sessionNotice={sessionNotice}
        />
      </div>
    );
  }

  const clientScopedId = 'clientId' in route ? route.clientId : activeClientId;
  const scopedClientEntry = allAuthorizedClients.find((c) => c.id === clientScopedId) ?? null;

  const clientReference = scopedClientEntry?.reference ?? scopedClientEntry?.id ?? null;
  const activeNavId = activeNavItemId(pathname);
  const breadcrumbBase = navBreadcrumb(pathname, locale);
  const breadcrumb = breadcrumbBase && activeNavId?.startsWith('client-') && scopedClientEntry
    ? { ...breadcrumbBase, group: `${breadcrumbBase.group} · ${scopedClientEntry.name}` }
    : breadcrumbBase;
  // One grouped navigation shared with the consulting pages (branding/navigation.ts).
  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    title: group.id === 'client' && scopedClientEntry ? `${group.label[locale]} · ${scopedClientEntry.name}` : group.label[locale],
    items: group.items
      .filter((item) => !item.adminOnly || adminWorkspace)
      .map((item) => {
        const href = resolveNavHref(item, { client: clientReference, workspace: adminWorkspace?.id });
        const clientView = item.id.startsWith('client-') ? item.id.slice('client-'.length) as 'overview' | 'data' | 'audits' | 'findings' | 'reports' : null;
        return {
          id: item.id,
          label: item.label[locale],
          Icon: NAV_ICONS[item.icon],
          href,
          disabled: !href,
          active: activeNavId === item.id,
          // Consulting pages are served by the same server; a normal link loads them.
          onClick: item.consulting ? null : () => {
            setMobileMenuOpen(false);
            if (clientView && clientScopedId) handleSelectClient(clientScopedId, clientView);
            else if (href) navigate(href);
          },
        };
      }),
  })).filter((group) => group.items.length > 0);

  const renderScreen = () => {
    if (route.view === 'workspaces') {
      return (
        <WorkspacesScreen
          workspaces={workspaces}
          activeClientId={activeClientId}
          onSelectClient={(id) => handleSelectClient(id, 'overview')}
          onOpenSettings={(wsId) => navigate(`/workspaces/${encodeURIComponent(wsId)}/settings`)}
        />
      );
    }

    if (route.view === 'workspace-settings') {
      return (
        <WorkspaceSettingsScreen
          workspaceId={route.workspaceId}
          onClientCreated={() => void loadWorkspaces()}
        />
      );
    }

    if ('clientId' in route) {
      // Force fresh mount when switching clients so zero stale data leaks across client transitions (AC-01)
      const cid = route.clientId;
      if (route.view === 'client-overview') {
        return (
          <OverviewScreen
            key={cid}
            clientId={cid}
            locale={locale}
            onNavigateToAudits={() => handleSelectClient(cid, 'audits')}
          />
        );
      }
      if (route.view === 'client-data') {
        return <DataImportsScreen key={cid} clientId={cid} role={currentRole} />;
      }
      if (route.view === 'client-audits') {
        return (
          <AuditsScreen
            key={cid}
            clientId={cid}
            role={currentRole}
            onViewFindings={() => handleSelectClient(cid, 'findings')}
          />
        );
      }
      if (route.view === 'client-findings') {
        return <FindingsScreen key={cid} clientId={cid} role={currentRole} />;
      }
      if (route.view === 'client-reports') {
        return <ReportsScreen key={cid} clientId={cid} role={currentRole} />;
      }
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="pmcas-app-header h-14 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-8 sticky top-0 z-30">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            aria-label={translate("Toggle navigation menu")}
            aria-controls="workbench-sidebar"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {translate(mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />)}
          </button>
          <a
            href="/workspaces"
            onClick={(e) => {
              e.preventDefault();
              navigate('/workspaces');
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <img src="/brand/pmcas-icon.png" alt="" width={30} height={30} className="pmcas-brand-icon shrink-0" />
            {translate("PMCAS")}</a>
        </div>

        {/* Zone 2: the three areas of the system */}
        <nav aria-label={translate("Primary sections")} className="hidden lg:flex items-center gap-1 text-sm font-medium">
          {[
            { id: 'home', label: NAV_GROUPS[0].label[locale], active: activeNavId === 'clients' || activeNavId === 'settings', onClick: () => navigate('/workspaces') },
            ...(clientScopedId ? [{ id: 'client', label: NAV_GROUPS[1].label[locale], active: !!activeNavId?.startsWith('client-'), onClick: () => handleSelectClient(clientScopedId, 'overview') }] : []),
          ].map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={entry.onClick}
              aria-current={entry.active ? 'page' : undefined}
              className="px-3 py-1.5 rounded-full whitespace-nowrap cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 aria-[current=page]:bg-slate-100 dark:aria-[current=page]:bg-slate-800 aria-[current=page]:text-slate-900 dark:aria-[current=page]:text-slate-100"
            >
              {entry.label}
            </button>
          ))}
          <a
            href="/consulting/dashboard"
            className="px-3 py-1.5 rounded-full whitespace-nowrap text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          >
            {NAV_GROUPS[2].label[locale]}
          </a>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSignOut}
            className="px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-full hover:border-primary hover:text-primary whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {translate(t(locale, 'signOut'))}
          </button>
        </div>
      </header>

      {/* Main Workspace Frame: Sidebar + Content Viewport */}
      <div className="flex-1 flex relative">
        {mobileMenuOpen && (
          <button
            type="button"
            aria-label={translate('Close navigation menu')}
            onClick={() => setMobileMenuOpen(false)}
            className="pmcas-menu-backdrop fixed inset-x-0 top-14 bottom-0 z-10 lg:hidden"
          />
        )}
        {/* Sidebar */}
        <aside
          id="workbench-sidebar"
          className={`${
            mobileMenuOpen ? 'fixed inset-y-14 start-0 z-20 flex shadow-lg' : 'hidden'
          } pmcas-sidebar lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:flex lg:shadow-none w-64 shrink-0 flex-col justify-between gap-6 border-e border-sidebar-border p-4 overflow-y-auto`}
        >
          <div className="space-y-6">
            {/* Scoped Client Selector */}
            <div>
              <label htmlFor="sidebar-client" className="block text-xs font-medium text-sidebar-muted mb-1.5">
                {translate(t(locale, 'clientScope'))}
              </label>
              <select
                id="sidebar-client"
                value={clientScopedId ?? ''}
                onChange={(e) => {
                  if (e.target.value) handleSelectClient(e.target.value, 'overview');
                }}
                className="w-full px-3 py-2 text-xs font-medium bg-sidebar-hover text-sidebar-text border border-sidebar-border rounded-md"
              >
                <option value="" disabled>
                  {translate("Select client...")}</option>
                {allAuthorizedClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {translate(c.name)} ({translate(c.reportingCurrency)})
                  </option>
                ))}
              </select>
              {scopedClientEntry && (
                <div className="mt-1.5 text-xs font-mono text-sidebar-muted">
                  {translate(scopedClientEntry.reportingCurrency)} · {translate(scopedClientEntry.reportingTimezone)} · {translate(scopedClientEntry.role)}
                </div>
              )}
            </div>

            {/* Sidebar Navigation */}
            <nav aria-label={translate("Workspace navigation")} className="space-y-5">
              {navGroups.map((group) => (
                <div key={group.id}>
                  <p className="px-3 pb-1.5 text-[11px] font-semibold text-sidebar-muted truncate"><bdi>{group.title}</bdi></p>
                  <div className="space-y-0.5">
                    {group.items.map(({ id, label, Icon, href, disabled, active, onClick }) => {
                      const className = "pmcas-sidebar-item w-full flex items-center gap-2.5 px-3 py-2 min-h-[38px] text-sm font-medium rounded-md text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-text transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
                      const content = (<><Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span></>);
                      return onClick || !href ? (
                        <button key={id} type="button" disabled={disabled} onClick={onClick ?? undefined} aria-current={active ? 'page' : undefined} className={className}>
                          {content}
                        </button>
                      ) : (
                        <a key={id} href={href} aria-current={active ? 'page' : undefined} className={className}>{content}</a>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          {/* Operator Profile + RTL/Theme Utilities */}
          <div className="pt-4 border-t border-sidebar-border space-y-3">
            <div className="text-xs">
              <div className="font-medium text-sidebar-text">{translate(user.name)}</div>
              <div className="font-mono text-sidebar-muted truncate">{translate(user.email)}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLocale((l) => (l === 'en' ? 'ar' : 'en'))}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[40px] text-xs font-medium border border-sidebar-border rounded-md hover:bg-sidebar-hover cursor-pointer"
              >
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{translate(locale === 'en' ? 'AR (RTL)' : 'EN (LTR)')}</span>
              </button>
              <button
                type="button"
                aria-label={translate("Toggle color theme")}
                aria-pressed={darkMode}
                onClick={() => setDarkMode((d) => !d)}
                className="px-2.5 py-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-sidebar-border rounded-md hover:bg-sidebar-hover cursor-pointer"
              >
                {translate(darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />)}
              </button>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main inert={mobileMenuOpen} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px]">
          {storageMode === 'synthetic_preview' && (
            <div className="mb-6 px-4 py-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md text-xs text-amber-900 dark:text-amber-200 font-mono">
              {translate(t(locale, 'syntheticBanner'))}
            </div>
          )}
          {breadcrumb && (
            <nav aria-label={translate('Breadcrumb')} className="mb-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <bdi>{breadcrumb.group}</bdi>
              <span aria-hidden="true">›</span>
              <span aria-current="page" className="font-medium text-slate-900 dark:text-slate-100">{breadcrumb.page}</span>
            </nav>
          )}
          {translate(renderScreen())}
        </main>
      </div>
    </div>
  );
}
