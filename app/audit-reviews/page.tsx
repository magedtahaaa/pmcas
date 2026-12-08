import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { AuditCategoryCard } from "@/components/audit/audit-category-card";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WorkflowList } from "@/components/workflow/workflow-list-card";
import { getAuditCategoryItems } from "@/lib/audits/queries";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function AuditReviewsPage() {
  const audits = await getAuditCategoryItems();
  const { t } = await getI18n();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Audit Reviews")}
        description={t("Select an audit and open its internal consultant summary view.")}
        tone="reports"
        actions={
          <Button asChild variant="outline">
            <Link href="/audits">{t("All audits")}</Link>
          </Button>
        }
      />

      {audits.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={t("No audit reviews yet")}
          description={t("Audit summaries become available after an audit is created.")}
          actionLabel={t("Go to brands")}
          actionHref="/brands"
          tone="reports"
        />
      ) : (
        <Card className="border-slate-300 bg-slate-50/90">
          <CardHeader>
            <CardTitle>{t("Available audit summaries")}</CardTitle>
            <CardDescription>
              {t("Open the internal report view for any audit without adding record-specific sidebar links.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WorkflowList>
              {audits.map((audit) => (
                <AuditCategoryCard
                  key={audit.id}
                  audit={audit}
                  primaryHref={`/audits/${audit.id}/summary`}
                  primaryLabel={t("Open summary")}
                  tone="reports"
                  secondaryActions={[
                    {
                      href: `/audits/${audit.id}`,
                      label: t("Workspace"),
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
