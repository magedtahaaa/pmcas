"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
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
  Moon,
  Settings,
  ShieldAlert,
  Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { NAV_GROUPS, SHARED_KEYS, resolveNavHref, type NavIcon } from "@/branding/navigation";
import type { SharedClient } from "@/components/layout/use-shared-workspace";
import { useThemeMode } from "@/components/layout/theme-toggle";
import { useI18n } from "@/lib/i18n/client";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { CONSULTING_BASE_PATH } from "@/lib/routing";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: FolderKanban,
  overview: BarChart3,
  data: Database,
  checks: ListChecks,
  alerts: ShieldAlert,
  reports: FileText,
  dashboard: Gauge,
  brands: Building2,
  audits: ClipboardList,
  reviews: ClipboardCheck,
  clientReports: FileSearch,
  findings: AlertTriangle,
  recommendations: Lightbulb,
  experiments: FlaskConical,
  exports: Download,
  settings: Settings,
};

const itemClassName =
  "pmcas-sidebar-item flex w-full min-h-[38px] items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-text aria-disabled:pointer-events-none aria-disabled:opacity-40";

export type ShellUser = { name: string; email: string } | null;

export function Sidebar({
  open,
  activeNavId,
  clients,
  activeClient,
  adminWorkspaceId,
  onSelectClient,
  user,
}: {
  open: boolean;
  activeNavId: string | null;
  clients: SharedClient[];
  activeClient: SharedClient | null;
  adminWorkspaceId: string | null;
  onSelectClient: (clientId: string) => void;
  user: ShellUser;
}) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [isDark, toggleTheme] = useThemeMode();
  const [isPending, startTransition] = useTransition();
  const clientReference = activeClient ? activeClient.reference ?? activeClient.id : null;

  function switchLocale() {
    const nextLocale = locale === "ar" ? "en" : "ar";
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
    try {
      window.localStorage.setItem(SHARED_KEYS.locale, nextLocale);
    } catch {
      // The cookie alone is enough for the server.
    }
    startTransition(() => router.refresh());
  }

  return (
    <aside
      id="consulting-sidebar"
      className={cn(
        open ? "fixed inset-y-14 start-0 z-20 flex shadow-lg" : "hidden",
        "pmcas-sidebar w-64 shrink-0 flex-col justify-between gap-6 overflow-y-auto border-e border-sidebar-border bg-background p-4 lg:sticky lg:top-14 lg:flex lg:h-[calc(100vh-3.5rem)] lg:bg-transparent lg:shadow-none",
      )}
    >
      <div className="space-y-6">
        <div>
          <label htmlFor="sidebar-client" className="mb-1.5 block text-xs font-medium text-sidebar-muted">
            {t("Active client")}
          </label>
          <select
            id="sidebar-client"
            value={activeClient?.id ?? ""}
            onChange={(event) => {
              if (!event.target.value) return;
              onSelectClient(event.target.value);
              router.push(`/brands/by-client/${encodeURIComponent(event.target.value)}`);
            }}
            className="w-full rounded-md border border-sidebar-border bg-sidebar-hover px-3 py-2 text-xs font-medium text-sidebar-text"
          >
            <option value="" disabled>
              {t("Select client...")}
            </option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name} ({client.reportingCurrency ?? "SAR"})
              </option>
            ))}
          </select>
          {activeClient ? (
            <div className="mt-1.5 font-mono text-xs text-sidebar-muted">
              {activeClient.reportingCurrency} · {activeClient.reportingTimezone}
            </div>
          ) : null}
        </div>

        <nav aria-label={t("Workspace navigation")} className="space-y-5">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((item) => !item.adminOnly || adminWorkspaceId);
            if (items.length === 0) return null;
            const title =
              group.id === "client" && activeClient ? `${group.label[locale]} · ${activeClient.name}` : group.label[locale];

            return (
              <div key={group.id}>
                <p className="truncate px-3 pb-1.5 text-[11px] font-semibold text-sidebar-muted">
                  <bdi>{title}</bdi>
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = NAV_ICONS[item.icon];
                    const href = resolveNavHref(item, { client: clientReference, workspace: adminWorkspaceId });
                    const active = activeNavId === item.id;
                    const content = (
                      <>
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label[locale]}</span>
                      </>
                    );

                    if (!href) {
                      return (
                        <span key={item.id} aria-disabled="true" className={itemClassName}>
                          {content}
                        </span>
                      );
                    }

                    // Consulting pages stay inside Next.js; the rest of the system is a full page load.
                    return item.consulting ? (
                      <Link
                        key={item.id}
                        href={href.slice(CONSULTING_BASE_PATH.length) || "/"}
                        aria-current={active ? "page" : undefined}
                        className={itemClassName}
                      >
                        {content}
                      </Link>
                    ) : (
                      <a key={item.id} href={href} aria-current={active ? "page" : undefined} className={itemClassName}>
                        {content}
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-sidebar-border pt-4">
        {user ? (
          <div className="text-xs">
            <div className="font-medium text-sidebar-text">{user.name}</div>
            <div className="truncate font-mono text-sidebar-muted" dir="ltr">
              {user.email}
            </div>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={switchLocale}
            disabled={isPending}
            className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-sidebar-border px-2.5 py-2 text-xs font-medium hover:bg-sidebar-hover"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === "en" ? "AR (RTL)" : "EN (LTR)"}</span>
          </button>
          <button
            type="button"
            aria-label={t(isDark ? "Switch to light mode" : "Switch to dark mode")}
            aria-pressed={isDark}
            onClick={toggleTheme}
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-md border border-sidebar-border px-2.5 py-2 hover:bg-sidebar-hover"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
