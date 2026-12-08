import Link from "next/link";
import { FileText } from "lucide-react";

import { AuditCategoryCard } from "@/components/audit/audit-category-card";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WorkflowList } from "@/components/workflow/workflow-list-card";
import { getAuditCategoryItems } from "@/lib/audits/queries";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [audits, { t }] = await Promise.all([getAuditCategoryItems(), getI18n()]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Client Reports")}
        description={t("Select an audit and open its polished client-ready report output.")}
        tone="reports"
        actions={
          <Button asChild variant="outline">
            <Link href="/audit-reviews">{t("Audit reviews")}</Link>
          </Button>
        }
      />

      {audits.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t("No client reports yet")}
          description={t("Client-ready report pages become available after an audit is created.")}
          actionLabel={t("Go to brands")}
          actionHref="/brands"
          tone="reports"
        />
      ) : (
        <Card className="border-slate-300 bg-slate-50/90">
          <CardHeader>
            <CardTitle>{t("Available client reports")}</CardTitle>
            <CardDescription>
              {t("Open a presentation-friendly report for any audit. Specific report pages stay outside the sidebar until selected here.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WorkflowList>
              {audits.map((audit) => (
                <AuditCategoryCard
                  key={audit.id}
                  audit={audit}
                  primaryHref={`/audits/${audit.id}/report`}
                  primaryLabel={t("Open report")}
                  tone="reports"
                  secondaryActions={[
                    {
                      href: `/audits/${audit.id}/summary`,
                      label: t("Summary"),
                    },
                    {
                      href: `/exports?auditId=${encodeURIComponent(audit.id)}`,
                      label: t("Exports"),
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
