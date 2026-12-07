"use client";

import { LocaleToggle } from "@/components/layout/locale-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/client";

export function Topbar() {
  const { t } = useI18n();

  return (
    <header className="pmcas-app-header sticky top-0 z-10 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{t("Performance Marketing & Conversion Audit System")}</p>
        <p className="text-xs text-muted-foreground">{t("Internal consulting workspace")}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="neutral" className="max-lg:hidden">
          {t("MVP workspace")}
        </Badge>
        <LocaleToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}
