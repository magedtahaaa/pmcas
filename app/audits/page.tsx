import Link from "next/link";
import { ClipboardCheck, PlusCircle } from "lucide-react";

import { AuditCategoryCard } from "@/components/audit/audit-category-card";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WorkflowList } from "@/components/workflow/workflow-list-card";
import { getAuditCategoryItems } from "@/lib/audits/queries";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function AuditsPage() {
  const audits = await getAuditCategoryItems();
  const { t } = await getI18n();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Audits")}
        description={t("Browse every PMCAS audit across brands and open the diagnostic workspace.")}
        tone="audits"
        actions={
          <Button asChild>
            <Link href="/brands">
              <PlusCircle className="me-2 h-4 w-4" aria-hidden="true" />
              {t("Start from brand")}
            </Link>
          </Button>
        }
      />

      {audits.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={t("No audits yet")}
          description={t("Open a brand profile and start a PMCAS audit when the client context is ready.")}
          actionLabel={t("Go to brands")}
          actionHref="/brands"
          tone="audits"
        />
      ) : (
        <Card className="border-teal-300/85 bg-teal-50/80">
          <CardHeader>
            <CardTitle>{t("Audit workspaces")}</CardTitle>
            <CardDescription>
              {t("Audits available across all brands: {count}", { count: audits.length })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WorkflowList>
              {audits.map((audit) => (
                <AuditCategoryCard
                  key={audit.id}
                  audit={audit}
                  primaryHref={`/audits/${audit.id}`}
                  primaryLabel={t("Open workspace")}
                  secondaryActions={[
                    {
                      href: `/audits/${audit.id}/summary`,
                      label: t("View summary"),
                    },
                    {
                      href: `/audits/${audit.id}/report`,
                      label: t("Client report"),
                    },
                  ]}
                />
              ))}
            </WorkflowList>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
