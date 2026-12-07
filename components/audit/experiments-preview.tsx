import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, FlaskConical } from "lucide-react";

import { ExperimentScoreBadge } from "@/components/experiments/experiment-score-badge";
import { ExperimentStatusBadge } from "@/components/experiments/experiment-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  WorkflowList,
  WorkflowMetaGrid,
  WorkflowMetaItem,
  WorkflowSnippet,
} from "@/components/workflow/workflow-list-card";
import { formatAuditEnum } from "@/lib/audits/format";
import { formatDate } from "@/lib/brands/format";
import { getI18n } from "@/lib/i18n/server";

export type ExperimentPreviewItem = {
  id: string;
  funnelStage: string;
  hypothesis: string;
  proposedChange: string;
  primaryMetric: string;
  impact: number;
  confidenceScore: number;
  effort: number;
  priorityScore: number;
  owner: string;
  status: string;
  deadline: Date | null;
  recommendation: {
    title: string;
  } | null;
};

export async function ExperimentsPreview({
  experiments,
  embedded = false,
  emptyAction,
}: {
  experiments: ExperimentPreviewItem[];
  embedded?: boolean;
  emptyAction?: ReactNode;
}) {
  const { t, locale } = await getI18n();
  const content = (
    <CardContent className={embedded ? "p-0" : undefined}>
      {experiments.length > 0 ? (
        <WorkflowList>
          {experiments.map((experiment) => (
            <article
              key={experiment.id}
              className="rounded-md border border-s-4 border-slate-300/85 border-s-slate-600 bg-slate-50/80 p-4 shadow-sm shadow-slate-950/5 transition-colors hover:border-slate-500/70 hover:bg-slate-100/65"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-4">
                  <div className="space-y-2">
                    <Link
                      href={`/experiments/${experiment.id}`}
                      className="block break-words text-sm font-semibold leading-6 text-foreground hover:text-primary"
                    >
                      {t(experiment.proposedChange || experiment.hypothesis)}
                    </Link>
                    <p className="line-clamp-2 break-words text-xs leading-5 text-muted-foreground">
                      {t("Recommendation: {title}", {
                        title: experiment.recommendation
                          ? t(experiment.recommendation.title)
                          : t("Not linked"),
                      })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        {t("Priority")}: <bdi dir="ltr">{experiment.priorityScore}</bdi>
                      </Badge>
                      <ExperimentStatusBadge status={experiment.status} />
                      <ExperimentScoreBadge label="Impact" value={experiment.impact} />
                      <ExperimentScoreBadge
                        label="Confidence"
                        value={experiment.confidenceScore}
                      />
                      <Badge variant="neutral">
                        {t("Effort")}: <bdi dir="ltr">{experiment.effort}/5</bdi>
                      </Badge>
                    </div>
                  </div>

                  <WorkflowMetaGrid className="sm:grid-cols-2 xl:grid-cols-4">
                    <WorkflowMetaItem label={t("Funnel stage")}>
                      {t(experiment.funnelStage)}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label={t("Primary metric")}>
                      {t(experiment.primaryMetric)}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label={t("Owner")}>
                      {t(formatAuditEnum(experiment.owner))}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label={t("Deadline")}>
                      {experiment.deadline ? formatDate(experiment.deadline, locale) : t("Not set")}
                    </WorkflowMetaItem>
                  </WorkflowMetaGrid>

                  <WorkflowSnippet label={t("Hypothesis")}>{t(experiment.hypothesis)}</WorkflowSnippet>
                </div>

                <Button asChild variant="outline" size="sm" className="w-full shrink-0 sm:w-auto">
                  <Link href={`/experiments/${experiment.id}`}>
                    {t("Open experiment")}
                    <ArrowUpRight className="ms-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </WorkflowList>
      ) : (
        <div className="flex min-h-40 flex-col items-center justify-center rounded-md border border-dashed bg-muted/10 p-6 text-center">
          <FlaskConical className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">{t("No experiments yet")}</p>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
            {t("Experiments will appear after recommendations are prioritized for testing.")}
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
        <CardTitle>{t("Experiments")}</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          {t("Prioritized tests and operational actions linked to this audit.")}
        </p>
      </CardHeader>
      {content}
    </Card>
  );
}
