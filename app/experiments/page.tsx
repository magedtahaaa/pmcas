import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  ListChecks,
  PauseCircle,
  PlayCircle,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ExperimentScoreBadge } from "@/components/experiments/experiment-score-badge";
import { ExperimentStatusBadge } from "@/components/experiments/experiment-status-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  WorkflowFilterActions,
  WorkflowFilterBar,
  WorkflowFilterSelect,
} from "@/components/workflow/workflow-filter-select";
import {
  WorkflowItemCard,
  WorkflowList,
  WorkflowMetaGrid,
  WorkflowMetaItem,
  WorkflowSnippet,
} from "@/components/workflow/workflow-list-card";
import { formatAuditEnum } from "@/lib/audits/format";
import { formatDate } from "@/lib/brands/format";
import {
  experimentScoreOptions,
  experimentStatusOptions,
  getExperimentOwnerLabel,
} from "@/lib/experiments/constants";
import {
  getExperimentsWorkflowData,
  parseExperimentFilters,
} from "@/lib/experiments/queries";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";

export const dynamic = "force-dynamic";

function formatCount(value: number, intl: string) {
  return new Intl.NumberFormat(intl).format(value);
}

export default async function ExperimentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t, locale, intl } = await getI18n();
  const filters = parseExperimentFilters(await searchParams);
  const { experiments, counts, filterBrands, primaryMetrics } =
    await getExperimentsWorkflowData(filters);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Experiments")}
        description={t(
          "Manage prioritized tests and operational actions tied to recommendations, audits, brands, and measurable learning.",
        )}
        tone="experiments"
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-7">
        <ExperimentCounter
          icon={FlaskConical}
          label={t("Total")}
          value={formatCount(counts.total, intl)}
        />
        <ExperimentCounter
          icon={Activity}
          label={t("Backlog")}
          value={formatCount(counts.backlog, intl)}
        />
        <ExperimentCounter
          icon={ListChecks}
          label={t("Planned")}
          value={formatCount(counts.planned, intl)}
        />
        <ExperimentCounter
          icon={PlayCircle}
          label={t("Running")}
          value={formatCount(counts.running, intl)}
        />
        <ExperimentCounter
          icon={CheckCircle2}
          label={t("Completed")}
          value={formatCount(counts.completed, intl)}
        />
        <ExperimentCounter
          icon={PauseCircle}
          label={t("Paused")}
          value={formatCount(counts.paused, intl)}
        />
        <ExperimentCounter
          icon={XCircle}
          label={t("Rejected")}
          value={formatCount(counts.rejected, intl)}
        />
      </section>

      <Card className="border-slate-300/85 bg-slate-50/80">
        <CardHeader>
          <CardTitle>{t("Filters")}</CardTitle>
        </CardHeader>
        <CardContent>
          <WorkflowFilterBar action="/experiments">
            <WorkflowFilterSelect label="Status" name="status" value={filters.status}>
              <option value="">{t("All statuses")}</option>
              {experimentStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </WorkflowFilterSelect>

            <ScoreFilterSelect
              label="Impact"
              name="impact"
              value={filters.impact}
              emptyLabel={t("All impact levels")}
              t={t}
            />
            <ScoreFilterSelect
              label="Confidence"
              name="confidenceScore"
              value={filters.confidenceScore}
              emptyLabel={t("All confidence levels")}
              t={t}
            />
            <ScoreFilterSelect
              label="Effort"
              name="effort"
              value={filters.effort}
              emptyLabel={t("All effort levels")}
              t={t}
            />

            <WorkflowFilterSelect label="Brand" name="brandId" value={filters.brandId}>
              <option value="">{t("All brands")}</option>
              {filterBrands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </WorkflowFilterSelect>

            <WorkflowFilterSelect
              label="Primary metric"
              name="primaryMetric"
              value={filters.primaryMetric}
              className="basis-full md:basis-[28rem] md:flex-[2_1_28rem]"
            >
              <option value="">{t("All primary metrics")}</option>
              {primaryMetrics.map((metric) => (
                <option key={metric} value={metric}>
                  {t(metric)}
                </option>
              ))}
            </WorkflowFilterSelect>

            <WorkflowFilterActions>
              <Button type="submit" className="min-w-24 flex-1">
                {t("Apply")}
              </Button>
              <Button asChild variant="outline" className="min-w-24 flex-1">
                <Link href="/experiments">{t("Clear")}</Link>
              </Button>
            </WorkflowFilterActions>
          </WorkflowFilterBar>
        </CardContent>
      </Card>

      <Card className="border-slate-300/85 bg-slate-50/80">
        <CardHeader>
          <CardTitle>{t("Experiments workflow")}</CardTitle>
        </CardHeader>
        <CardContent>
          {experiments.length > 0 ? (
            <WorkflowList>
              {experiments.map((experiment) => (
                <WorkflowItemCard
                  key={experiment.id}
                  title={t(experiment.hypothesis)}
                  href={`/experiments/${experiment.id}`}
                  description={t(experiment.problemObserved)}
                  tone="experiments"
                  badges={
                    <>
                      <ExperimentStatusBadge status={experiment.status} />
                      <ExperimentScoreBadge label="Impact" value={experiment.impact} />
                      <ExperimentScoreBadge
                        label="Confidence"
                        value={experiment.confidenceScore}
                      />
                      <ExperimentScoreBadge label="Effort" value={experiment.effort} />
                      <Badge variant="outline">
                        {t("Priority")}: <bdi dir="ltr">{experiment.priorityScore}</bdi>
                      </Badge>
                    </>
                  }
                >
                  <WorkflowMetaGrid>
                    <WorkflowMetaItem label="Funnel stage">
                      {t(experiment.funnelStage)}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Primary metric">
                      {t(experiment.primaryMetric)}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Secondary metric">
                      {experiment.secondaryMetric ? t(experiment.secondaryMetric) : t("Not set")}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Recommendation">
                      {experiment.recommendation ? (
                        <Link
                          href={`/recommendations/${experiment.recommendation.id}`}
                          className="hover:text-primary"
                        >
                          {t(experiment.recommendation.title)}
                        </Link>
                      ) : (
                        t("Not linked")
                      )}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Brand">
                      <Link
                        href={`/brands/${experiment.brand.id}`}
                        className="font-medium hover:text-primary"
                      >
                        {experiment.brand.name}
                      </Link>
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Audit">
                      <Link href={`/audits/${experiment.audit.id}`} className="hover:text-primary">
                        {t(experiment.audit.title)}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {formatDate(experiment.audit.auditDate, locale)}
                      </span>
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Owner">
                      {t(getExperimentOwnerLabel(experiment.owner) ?? formatAuditEnum(experiment.owner))}
                    </WorkflowMetaItem>
                    <WorkflowMetaItem label="Section">{t(experiment.sectionName)}</WorkflowMetaItem>
                  </WorkflowMetaGrid>
                  <WorkflowSnippet label="Result / learning">
                    {t(
                      experiment.result ||
                        experiment.learning ||
                        "No result or learning captured yet.",
                    )}
                  </WorkflowSnippet>
                </WorkflowItemCard>
              ))}
            </WorkflowList>
          ) : (
            <EmptyState
              title={t("No experiments match this view")}
              description={t(
                "No experiments are available for the current filters. Use Clear in the filters card to reset the list.",
              )}
              actionLabel={t("Clear filters")}
              actionHref="/experiments"
              tone="experiments"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ExperimentCounter({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <Card className="border-slate-300/85 bg-slate-50/80 transition-colors hover:border-slate-500/70">
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-slate-900">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-normal">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ScoreFilterSelect({
  label,
  name,
  value,
  emptyLabel,
  t,
}: {
  label: string;
  name: string;
  value?: number;
  emptyLabel: string;
  t: Translate;
}) {
  return (
    <WorkflowFilterSelect label={label} name={name} value={value ? String(value) : undefined}>
      <option value="">{emptyLabel}</option>
      {experimentScoreOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {t(option.label)}
        </option>
      ))}
    </WorkflowFilterSelect>
  );
}
