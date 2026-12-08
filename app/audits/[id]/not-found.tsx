import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function AuditWorkspaceNotFound() {
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Audit workspace")}
        title={t("Audit not found")}
        description={t("The requested audit does not exist in the local PMCAS database.")}
        tone="audits"
        actions={
          <Button asChild variant="outline">
            <Link href="/brands">{t("Back to brands")}</Link>
          </Button>
        }
      />

      <EmptyState
        title={t("No matching audit")}
        description={t("Return to a brand profile and open an existing audit from the audit preview.")}
        actionLabel={t("View brands")}
        actionHref="/brands"
        tone="audits"
      />
    </div>
  );
}
