import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Building2,
  ClipboardCheck,
  FlaskConical,
  Target,
} from "lucide-react";

import { SectionScorePreview } from "@/components/charts/section-score-preview";
import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { ConfidenceBadge } from "@/components/layout/confidence-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { RiskBadge } from "@/components/layout/risk-badge";
import { ScoreBadge } from "@/components/layout/score-badge";
import { StatusBadge } from "@/components/layout/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNullable } from "@/lib/brands/format";
import { formatScore, toBadgeConfidenceLevel, toBadgeRiskLevel } from "@/lib/audits/format";
import { getDashboardSummary } from "@/lib/dashboard/queries";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

/** Fills a translated template's {placeholders} with nodes, isolating each value with <bdi>. */
function fillTemplate(template: string, values: Record<string, ReactNode>) {
  return template.split(/\{(\w+)\}/g).map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index}>{values[part] ?? `{${part}}`}</bdi>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

function NotAvailableLabel({ children }: { children: string }) {
  return <span className="text-xs text-muted-foreground">{children}</span>;
}

function InlineEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-md border border-dashed bg-muted/10 p-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

export default async function DashboardPage() {
  const [dashboard, { t, locale, intl }] = await Promise.all([getDashboardSummary(), getI18n()]);
  const numberFormat = new Intl.NumberFormat(intl);
  const formatCount = (value: number) => numberFormat.format(value);
  const latestAudit = dashboard.recentAudits[0];
  const sectionScorePreview = dashboard.sectionScorePreview;
  const sectionScoreChartData =
    sectionScorePreview?.sections.map((section) => ({
      section: t(section.shortName),
      fullSectionName: t(section.sectionName),
      score: section.chartScore,
      isScored: section.score !== null,
      scoreLabel: t(formatScore(section.score)),
      completionLabel: t("{answered}/{total} answered", {
        answered: section.answeredCriteria,
        total: section.totalCriteria,
      }),
    })) ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="PMCAS"
        title={t("Consulting dashboard")}
        description={t(
          "A foundation view for brand audits, draft findings, recommendations, and experiments.",
        )}
        tone="dashboard"
        actions={
          <Button asChild>
            <Link href="/brands/new">{t("Create brand")}</Link>
          </Button>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardMetricCard
          icon={Target}
          label={t("Brands")}
          value={formatCount(dashboard.counts.activeBrands)}
          description={t("Total brands. Active status is not modeled yet.")}
          tone="brands"
        />
        <DashboardMetricCard
          icon={ClipboardCheck}
          label={t("Open audits")}
          value={formatCount(dashboard.counts.openAudits)}
          description={t("All audits are treated as draft until audit status exists.")}
          tone="audits"
        />
        <DashboardMetricCard
          icon={Activity}
          label={t("Draft findings")}
          value={formatCount(dashboard.counts.draftFindings)}
          description={t("{accepted} accepted, {total} total", {
            accepted: formatCount(dashboard.counts.acceptedFindings),
            total: formatCount(dashboard.counts.totalFindings),
          })}
          tone="findings"
        />
        <DashboardMetricCard
          icon={FlaskConical}
          label={t("Experiments")}
          value={formatCount(dashboard.counts.experiments)}
          description={t("{count} recommendations tracked", {
            count: formatCount(dashboard.counts.recommendations),
          })}
          tone="experiments"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card className="border-teal-300/85 bg-teal-50/80">
          <CardHeader>
            <CardTitle>{t("Section score preview")}</CardTitle>
            {sectionScorePreview ? (
              <CardDescription>
                {fillTemplate(t("Latest audit: {audit} for {brand}"), {
                  audit: t(sectionScorePreview.auditTitle),
                  brand: sectionScorePreview.brandName,
                })}
              </CardDescription>
            ) : (
              <CardDescription>{t("Latest audit section scores will appear here.")}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {sectionScorePreview ? (
              <SectionScorePreview data={sectionScoreChartData} />
            ) : (
              <InlineEmptyState
                title={t("No audit scores yet")}
                description={t("Create an audit and answer criteria to build a section score preview.")}
              />
            )}
          </CardContent>
        </Card>

        <Card className="border-teal-300/85 bg-teal-50/80">
          <CardHeader>
            <CardTitle>{t("Recent audit activity")}</CardTitle>
            <CardDescription>{t("Newest audits across all brands.")}</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.recentAudits.length > 0 ? (
              <div className="space-y-3">
                {dashboard.recentAudits.map((audit) => {
                  const risk = toBadgeRiskLevel(audit.overallRisk);
                  const confidence = toBadgeConfidenceLevel(audit.overallConfidence);

                  return (
                    <div
                      key={audit.id}
                      className="rounded-md border border-border/80 bg-muted/10 p-3 transition-colors hover:border-primary/25 hover:bg-muted/20"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <Link
                            href={`/audits/${audit.id}`}
                            className="line-clamp-2 text-sm font-medium leading-5 hover:text-primary"
                          >
                            {t(audit.title)}
                          </Link>
                          <p className="break-words text-xs text-muted-foreground">
                            <bdi>{audit.brand.name}</bdi> - {formatDate(audit.auditDate, locale)}
                          </p>
                        </div>
                        <Button asChild variant="outline" size="sm" className="shrink-0">
                          <Link href={`/audits/${audit.id}`}>
                            {t("Open")}
                            <ArrowUpRight
                              className="ms-2 h-4 w-4 rtl:-scale-x-100"
                              aria-hidden="true"
                            />
                          </Link>
                        </Button>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {typeof audit.overallScore === "number" ? (
                          <ScoreBadge score={audit.overallScore} />
                        ) : (
                          <Badge variant="neutral">{t("No score")}</Badge>
                        )}
                        {risk ? <RiskBadge risk={risk} /> : null}
                        {confidence ? <ConfidenceBadge confidence={confidence} /> : null}
                        <StatusBadge status={audit.status} />
                      </div>

                      <p className="mt-3 text-xs leading-5 text-muted-foreground">
                        {t(
                          "{responses} responses - {findings} findings - {recommendations} recommendations",
                          {
                            responses: formatCount(audit.counts.responses),
                            findings: formatCount(audit.counts.findings),
                            recommendations: formatCount(audit.counts.recommendations),
                          },
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <InlineEmptyState
                title={t("No recent audit activity")}
                description={t("Create a brand profile and start an audit when client context is ready.")}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="border-teal-300/80 bg-teal-50/80">
          <CardHeader>
            <CardTitle>{t("Quick actions")}</CardTitle>
            <CardDescription>{t("Common dashboard shortcuts.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full justify-start">
              <Link href="/brands/new">
                <Building2 className="me-2 h-4 w-4" aria-hidden="true" />
                {t("Create brand")}
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/brands">{t("Go to brands")}</Link>
            </Button>
            {latestAudit ? (
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href={`/audits/${latestAudit.id}`}>{t("Open latest audit")}</Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" className="w-full justify-start" disabled>
                {t("Open latest audit")}
              </Button>
            )}
            {dashboard.counts.completedAudits === null ? (
              <NotAvailableLabel>
                {t("Completed audit status is not available in the MVP schema.")}
              </NotAvailableLabel>
            ) : null}
          </CardContent>
        </Card>

        {dashboard.latestBrandActivity.length > 0 ? (
          <Card className="border-teal-300/80 bg-teal-50/80">
            <CardHeader>
              <CardTitle>{t("Latest brand activity")}</CardTitle>
              <CardDescription>{t("Recently updated brand profiles.")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {dashboard.latestBrandActivity.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/brands/${brand.id}`}
                    className="rounded-md border border-border/80 bg-muted/10 p-3 transition-colors hover:border-primary/25 hover:bg-muted/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="line-clamp-2 break-words text-sm font-medium">
                          {brand.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t(formatNullable(brand.market))}
                        </p>
                      </div>
                      <Badge variant="neutral">
                        {t("{count} audits", { count: formatCount(brand.counts.audits) })}
                      </Badge>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">
                      {t(formatNullable(brand.industry))} -{" "}
                      {t("Updated {date}", { date: formatDate(brand.updatedAt, locale) })}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {t("{count} metrics captured", { count: formatCount(brand.counts.metrics) })}
                    </p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            title={t("No brand activity")}
            description={t("Create a brand profile to start tracking consulting activity.")}
            actionLabel={t("Create brand")}
            actionHref="/brands/new"
            tone="brands"
          />
        )}
      </section>
    </div>
  );
}
