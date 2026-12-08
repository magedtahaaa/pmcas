import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";

import {
  formatAuditEnum,
  toBadgeConfidenceLevel,
  toWorkflowStatus,
} from "@/lib/audits/format";
import { getAuditSectionName } from "@/lib/findings/constants";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";
import { ConfidenceBadge } from "@/components/layout/confidence-badge";
import { StatusBadge } from "@/components/layout/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  WorkflowList,
  WorkflowMetaGrid,
  WorkflowMetaItem,
  WorkflowSnippet,
} from "@/components/workflow/workflow-list-card";

export type RecommendationPreviewItem = {
  id: string;
  title: string;
  priority: string;
  suggestedOwner: string;
  confidence: string;
  status: string;
  expectedImpact: string;
  finding: {
    sectionKey: string;
    title: string;
  };
};

function PriorityBadge({ priority, t }: { priority: string; t: Translate }) {
  const variant =
    priority === "CRITICAL" ? "danger" : priority === "LOW" ? "neutral" : "warning";
  const className =
    priority === "HIGH" ? "border-copper-500/60 bg-copper-100 text-copper-950" : undefined;

  return (
    <Badge variant={variant} className={className}>
      {t(formatAuditEnum(priority))}
    </Badge>
  );
}

export async function RecommendationsPreview({
  recommendations,
  embedded = false,
  emptyAction,
}: {
  recommendations: RecommendationPreviewItem[];
  embedded?: boolean;
  emptyAction?: ReactNode;
}) {
  const { t } = await getI18n();
  const content = (
    <CardContent className={embedded ? "p-0" : undefined}>
      {recommendations.length > 0 ? (
        <WorkflowList>
          {recommendations.map((recommendation) => {
            const confidence = toBadgeConfidenceLevel(recommendation.confidence);
            const status = toWorkflowStatus(recommendation.status);

            return (
              <article
                key={recommendation.id}
                className="rounded-md border border-s-4 border-teal-300/85 border-s-teal-600 bg-teal-50/80 p-4 shadow-sm shadow-slate-950/5 transition-colors hover:border-teal-500/70 hover:bg-teal-100/65"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="space-y-2">
                      <Link
                        href={`/recommendations/${recommendation.id}`}
                        className="block break-words text-sm font-semibold leading-6 text-foreground hover:text-primary"
                      >
                        {t(recommendation.title)}
                      </Link>
                      <p className="line-clamp-2 break-words text-xs leading-5 text-muted-foreground">
                        {t("From: {title}", { title: t(recommendation.finding.title) })}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <PriorityBadge priority={recommendation.priority} t={t} />
                        {confidence ? <ConfidenceBadge confidence={confidence} /> : null}
                        {status ? <StatusBadge status={status} /> : null}
                      </div>
                    </div>

                    <WorkflowMetaGrid className="sm:grid-cols-2 xl:grid-cols-4">
                      <WorkflowMetaItem label={t("Section")}>
                        {t(getAuditSectionName(recommendation.finding.sectionKey))}
                      </WorkflowMetaItem>
                      <WorkflowMetaItem label={t("Owner")}>
                        {t(formatAuditEnum(recommendation.suggestedOwner))}
                      </WorkflowMetaItem>
                      <WorkflowMetaItem label={t("Priority")}>
                        <PriorityBadge priority={recommendation.priority} t={t} />
                      </WorkflowMetaItem>
                      <WorkflowMetaItem label={t("Status")}>
                        {status ? <StatusBadge status={status} /> : t("Not set")}
                      </WorkflowMetaItem>
                    </WorkflowMetaGrid>

                    <WorkflowSnippet label={t("Expected impact")}>
                      {t(recommendation.expectedImpact)}
                    </WorkflowSnippet>
                  </div>

                  <Button asChild variant="outline" size="sm" className="w-full shrink-0 sm:w-auto">
                    <Link href={`/recommendations/${recommendation.id}`}>
                      {t("Open recommendation")}
                      <ArrowUpRight className="ms-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </WorkflowList>
      ) : (
        <div className="flex min-h-40 flex-col items-center justify-center rounded-md border border-dashed bg-muted/10 p-6 text-center">
          <ClipboardCheck className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">{t("No recommendations yet")}</p>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
            {t("Recommendations tied to audit findings will appear here when available.")}
          </p>
          {emptyAction ? <div className="mt-4">{emptyAction}</div> : null}
        </div>
      )}
    </CardContent>
  );

  if (embedded) {
    return content;
  }

  return (
    <Card>
      <CardHeader className="gap-1">
        <CardTitle>{t("Recommendations")}</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          {t("Action items tied to audit findings and ready for consultant review.")}
        </p>
      </CardHeader>
      {content}
    </Card>
  );
}
