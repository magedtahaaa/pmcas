"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { activeNavItemId, navBreadcrumb } from "@/branding/navigation";
import { Sidebar, type ShellUser } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { useSharedWorkspace } from "@/components/layout/use-shared-workspace";
import { useI18n } from "@/lib/i18n/client";
import { CONSULTING_BASE_PATH } from "@/lib/routing";

/** Same frame as the client-performance pages: 56px header, 256px sidebar, one navigation map. */
export function AppShell({ children, user }: { children: React.ReactNode; user: ShellUser }) {
  const pathname = usePathname();
  const { locale, t } = useI18n();
  // The mobile menu belongs to the page it was opened on, so it closes by itself on navigation.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const { clients, activeClient, adminWorkspaceId, selectClient } = useSharedWorkspace();
  const fullPath = `${CONSULTING_BASE_PATH}${pathname === "/" ? "" : pathname}`;
  const activeNavId = activeNavItemId(fullPath);
  const breadcrumb = navBreadcrumb(fullPath, locale);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Topbar menuOpen={menuOpen} onToggleMenu={() => setMenuPath(menuOpen ? null : pathname)} activeClient={activeClient} />
      <div className="relative flex flex-1">
        {menuOpen ? (
          <button
            type="button"
            aria-label={t("Close navigation menu")}
            onClick={() => setMenuPath(null)}
            className="fixed inset-x-0 bottom-0 top-14 z-10 bg-black/40 lg:hidden"
          />
        ) : null}
        <Sidebar
          open={menuOpen}
          activeNavId={activeNavId}
          clients={clients}
          activeClient={activeClient}
          adminWorkspaceId={adminWorkspaceId}
          onSelectClient={selectClient}
          user={user}
        />
        <main className="min-w-0 max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {breadcrumb ? (
            <nav aria-label={t("Breadcrumb")} className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{breadcrumb.group}</span>
              <span aria-hidden="true">›</span>
              <span aria-current="page" className="font-medium text-foreground">
                {breadcrumb.page}
              </span>
            </nav>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
