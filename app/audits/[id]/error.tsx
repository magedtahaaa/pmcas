"use client";

import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";

export default function AuditWorkspaceError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Audit workspace")}
        title={t("Audit could not load")}
        description={t("Something blocked the selected audit workspace from loading.")}
        tone="audits"
        actions={
          <Button asChild variant="outline">
            <Link href="/brands">{t("Back to brands")}</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex min-h-64 flex-col items-center justify-center text-center">
          <h2 className="text-base font-semibold">{t("Workspace unavailable")}</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {t("Check that the local database is running, then try again.")}
          </p>
          <Button type="button" className="mt-5" onClick={reset}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
