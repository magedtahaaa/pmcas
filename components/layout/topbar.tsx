"use client";

import { Menu, X } from "lucide-react";

import { NAV_GROUPS } from "@/branding/navigation";
import type { SharedClient } from "@/components/layout/use-shared-workspace";
import { useI18n } from "@/lib/i18n/client";

const zoneLinkClassName =
  "whitespace-nowrap rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

/** Same three-zone header as the client-performance pages: brand · the three areas · sign out. */
export function Topbar({
  menuOpen,
  onToggleMenu,
  activeClient,
}: {
  menuOpen: boolean;
  onToggleMenu: () => void;
  activeClient: SharedClient | null;
}) {
  const { locale, t } = useI18n();
  const clientReference = activeClient ? activeClient.reference ?? activeClient.id : null;

  async function signOut() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } finally {
      // "/" is the public home served outside Next.js, so this must be a full page load.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    }
  }

  return (
    <header className="pmcas-app-header sticky top-0 z-30 flex h-14 items-center justify-between gap-3 px-3 sm:px-4 lg:gap-8 lg:px-6">
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          aria-label={t("Toggle navigation menu")}
          aria-controls="consulting-sidebar"
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-md p-2 hover:bg-muted lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <a
          href="/workspaces"
          className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-semibold tracking-tight"
        >
          {/* Served by the unified server outside /consulting, so next/image does not apply. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/pmcas-icon.png" alt="" width={30} height={30} className="pmcas-brand-icon shrink-0" />
          PMCAS
        </a>
      </div>

      <nav aria-label={t("Primary sections")} className="hidden items-center gap-1 text-sm font-medium lg:flex">
        <a href="/workspaces" className={zoneLinkClassName}>
          {NAV_GROUPS[0].label[locale]}
        </a>
        {clientReference ? (
          <a href={`/clients/${encodeURIComponent(clientReference)}/overview`} className={zoneLinkClassName}>
            {NAV_GROUPS[1].label[locale]}
          </a>
        ) : null}
        <a href="/consulting/dashboard" aria-current="page" className={zoneLinkClassName}>
          {NAV_GROUPS[2].label[locale]}
        </a>
      </nav>

      <div className="shrink-0">
        <button
          type="button"
          onClick={() => void signOut()}
          className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-border px-3.5 py-2 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
        >
          {t("Sign out")}
        </button>
      </div>
    </header>
  );
}
