import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, BarChart3, ClipboardList, ExternalLink } from "lucide-react";

import { BrandEditPanel } from "@/components/forms/brand-edit-panel";
import type { BrandFormValues } from "@/components/forms/brand-form";
import { StartAuditButton } from "@/components/audit/start-audit-button";
import { ConfidenceBadge } from "@/components/layout/confidence-badge";
import { PageHeader } from "@/components/layout/page-header";
import { RiskBadge } from "@/components/layout/risk-badge";
import { ScoreBadge } from "@/components/layout/score-badge";
import { StatusBadge } from "@/components/layout/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  WorkflowMetaGrid,
  WorkflowMetaItem,
} from "@/components/workflow/workflow-list-card";
import {
  formatBusinessModel,
  formatChannels,
  formatDate,
  formatMetricValue,
  formatMoney,
  formatNullable,
  toDecimalInputValue,
} from "@/lib/brands/format";
import { getBrandProfile } from "@/lib/brands/queries";
import { getActiveAuditTemplateSummary } from "@/lib/audits/queries";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";
import type {
  ConfidenceLevel as BadgeConfidenceLevel,
  RiskLevel as BadgeRiskLevel,
} from "@/types/audit";

export const dynamic = "force-dynamic";

type BrandProfile = NonNullable<Awaited<ReturnType<typeof getBrandProfile>>>;
type BrandAudit = BrandProfile["audits"][number];
type BrandMetric = BrandProfile["metrics"][number];

function toRiskBadgeValue(risk: string | null | undefined): BadgeRiskLevel | null {
  switch (risk) {
    case "STRONG":
      return "strong";
    case "NEEDS_IMPROVEMENT":
      return "needs-improvement";
    case "RISK_AREA":
      return "risk-area";
    case "CRITICAL_GAP":
      return "critical-gap";
    default:
      return null;
  }
}

function toConfidenceBadgeValue(
  confidence: string | null | undefined,
): BadgeConfidenceLevel | null {
  switch (confidence) {
    case "LOW":
      return "low";
    case "MEDIUM":
      return "medium";
    case "HIGH":
      return "high";
    default:
      return null;
  }
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </dt>
      <dd className="break-words text-sm leading-6 text-foreground">{value}</dd>
    </div>
  );
}

function EmptyPreview({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-md border border-dashed p-6 text-center">
      <ClipboardList className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

function RelatedAuditCard({
  audit,
  isLatest,
  t,
  locale,
}: {
  audit: BrandAudit;
  isLatest: boolean;
  t: Translate;
  locale: Locale;
}) {
  const risk = toRiskBadgeValue(audit.overallRisk);
  const confidence = toConfidenceBadgeValue(audit.overallConfidence);

  return (
    <article className="rounded-md border border-border/80 bg-muted/10 p-4 shadow-sm shadow-slate-950/5 transition-colors hover:border-primary/30 hover:bg-muted/20">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-2">
            <Link
              href={`/audits/${audit.id}`}
              className="block break-words text-sm font-semibold leading-6 text-foreground hover:text-primary"
            >
              {t(audit.title)}
            </Link>
            <div className="flex flex-wrap gap-2">
              {isLatest ? <Badge variant="neutral">{t("Latest")}</Badge> : null}
              <StatusBadge status="draft" />
              {typeof audit.overallScore === "number" ? (
                <ScoreBadge score={audit.overallScore} />
              ) : (
                <Badge variant="neutral">{t("No score")}</Badge>
              )}
              {risk ? (
                <RiskBadge risk={risk} />
              ) : (
                <Badge variant="neutral">{t("No risk level")}</Badge>
              )}
              {confidence ? (
                <ConfidenceBadge confidence={confidence} />
              ) : (
                <Badge variant="neutral">{t("No confidence level")}</Badge>
              )}
            </div>
          </div>

          <WorkflowMetaGrid className="sm:grid-cols-2 xl:grid-cols-3">
            <WorkflowMetaItem label={t("Audit date")}>
              {formatDate(audit.auditDate, locale)}
            </WorkflowMetaItem>
            <WorkflowMetaItem label={t("Created")}>
              {formatDate(audit.createdAt, locale)}
            </WorkflowMetaItem>
            <WorkflowMetaItem label={t("Status")}>
              <StatusBadge status="draft" />
            </WorkflowMetaItem>
          </WorkflowMetaGrid>

          {audit.summary ? (
            <p className="line-clamp-3 break-words text-sm leading-6 text-muted-foreground">
              {t(audit.summary)}
            </p>
          ) : null}
        </div>

        <Button asChild variant="outline" size="sm" className="w-full shrink-0 sm:w-auto">
          <Link href={`/audits/${audit.id}`}>
            {t("Open")}
            <ArrowUpRight className="ms-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  );
}

function BrandMetricCard({
  metric,
  t,
  locale,
}: {
  metric: BrandMetric;
  t: Translate;
  locale: Locale;
}) {
  return (
    <article className="rounded-md border border-border/80 bg-muted/10 p-4 shadow-sm shadow-slate-950/5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="break-words text-sm font-semibold leading-6 text-foreground">
            {t(metric.name)}
          </p>
          {metric.notes ? (
            <p className="line-clamp-3 break-words text-sm leading-6 text-muted-foreground">
              {t(metric.notes)}
            </p>
          ) : null}
        </div>

        <div className="shrink-0 sm:text-end">
          <p className="break-words text-lg font-semibold leading-7">
            {formatMetricValue(metric.value, locale)}
            {metric.unit ? (
              <span className="text-sm font-normal text-muted-foreground"> {t(metric.unit)}</span>
            ) : null}
          </p>
        </div>
      </div>

      <WorkflowMetaGrid className="mt-4 sm:grid-cols-2 xl:grid-cols-2">
        <WorkflowMetaItem label={t("Source")}>{t(formatNullable(metric.source))}</WorkflowMetaItem>
        <WorkflowMetaItem label={t("Date")}>{formatDate(metric.date, locale)}</WorkflowMetaItem>
      </WorkflowMetaGrid>
    </article>
  );
}

export default async function BrandProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [brand, activeAuditTemplate, { t, locale }] = await Promise.all([
    getBrandProfile(id),
    getActiveAuditTemplateSummary(),
    getI18n(),
  ]);

  if (!brand) {
    notFound();
  }

  const latestAudit = brand.audits[0];
  const latestRisk = toRiskBadgeValue(latestAudit?.overallRisk);
  const latestConfidence = toConfidenceBadgeValue(latestAudit?.overallConfidence);
  const editValues: BrandFormValues & { id: string } = {
    id: brand.id,
    name: brand.name,
    industry: brand.industry,
    website: brand.website,
    market: brand.market,
    businessModel: brand.businessModel,
    monthlyAdSpend: toDecimalInputValue(brand.monthlyAdSpend),
    monthlyRevenue: toDecimalInputValue(brand.monthlyRevenue),
    averageOrderValue: toDecimalInputValue(brand.averageOrderValue),
    mainChannels: brand.mainChannels,
    mainGoal: brand.mainGoal,
    notes: brand.notes,
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={t("Brand profile")}
        title={brand.name}
        description={t(
          "Business context, financial baselines, related metrics, and audit history for this client.",
        )}
        tone="brands"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href="/brands">
                <ArrowLeft className="me-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                {t("Back to brands")}
              </Link>
            </Button>
            {brand.workbenchClientId ? (
              <Button asChild variant="outline">
                {/* Client-performance pages live outside /consulting, so this is a full page load. */}
                <a href={`/clients/${encodeURIComponent(brand.workbenchClientId)}/overview`}>
                  <BarChart3 className="me-2 h-4 w-4" aria-hidden="true" />
                  {t("Performance data")}
                </a>
              </Button>
            ) : null}
            <StartAuditButton brandId={brand.id} disabled={!activeAuditTemplate} />
            {latestAudit ? (
              <Button asChild>
                <Link href={`/audits/${latestAudit.id}`}>{t("Open latest audit")}</Link>
              </Button>
            ) : (
              <Button type="button" disabled>
                {t("Open latest audit")}
              </Button>
            )}
          </div>
        }
      />

      {!activeAuditTemplate ? (
        <Card>
          <CardContent className="py-4">
            <p className="text-sm font-medium">{t("No active audit template is available.")}</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {t("Activate a PMCAS audit template before creating a new audit for this brand.")}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t("Monthly ad spend")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatMoney(brand.monthlyAdSpend, locale)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("Monthly revenue")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatMoney(brand.monthlyRevenue, locale)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("Average order value")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatMoney(brand.averageOrderValue, locale)}
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader>
            <CardTitle>{t("Brand overview")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5 md:grid-cols-2">
              <DetailItem label={t("Industry")} value={t(formatNullable(brand.industry))} />
              <DetailItem label={t("Market")} value={t(formatNullable(brand.market))} />
              <DetailItem
                label={t("Business model")}
                value={t(formatBusinessModel(brand.businessModel))}
              />
              <DetailItem label={t("Created")} value={formatDate(brand.createdAt, locale)} />
              <DetailItem
                label={t("Website")}
                value={
                  brand.website ? (
                    <a
                      href={brand.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-w-0 items-center gap-2 break-all text-primary hover:underline"
                    >
                      <bdi>{brand.website}</bdi>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    t("Not set")
                  )
                }
              />
              <DetailItem
                label={t("Main channels")}
                value={
                  brand.mainChannels.length > 0
                    ? brand.mainChannels.map((channel) => t(channel)).join(locale === "ar" ? "، " : ", ")
                    : t(formatChannels(brand.mainChannels))
                }
              />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Latest audit")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {latestAudit ? (
              <>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t(latestAudit.title)}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("Audit date: {date}", { date: formatDate(latestAudit.auditDate, locale) })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {typeof latestAudit.overallScore === "number" ? (
                    <ScoreBadge score={latestAudit.overallScore} />
                  ) : (
                    <Badge variant="neutral">{t("No score")}</Badge>
                  )}
                  {latestRisk ? <RiskBadge risk={latestRisk} /> : null}
                  {latestConfidence ? <ConfidenceBadge confidence={latestConfidence} /> : null}
                </div>
                {latestAudit.summary ? (
                  <p className="text-sm leading-6 text-muted-foreground">
                    {t(latestAudit.summary)}
                  </p>
                ) : null}
              </>
            ) : (
              <EmptyPreview
                title={t("No audits yet")}
                description={t("Start a new audit when the client context is ready.")}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("Business context")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <DetailItem label={t("Main goal")} value={t(formatNullable(brand.mainGoal))} />
            <DetailItem label={t("Notes")} value={t(formatNullable(brand.notes))} />
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                {t("Channel tags")}
              </p>
              {brand.mainChannels.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {brand.mainChannels.map((channel) => (
                    <Badge key={channel} variant="neutral">
                      {t(channel)}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t("No channels captured.")}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Financial metrics")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <DetailItem label={t("Ad spend")} value={formatMoney(brand.monthlyAdSpend, locale)} />
              <DetailItem label={t("Revenue")} value={formatMoney(brand.monthlyRevenue, locale)} />
              <DetailItem label="AOV" value={formatMoney(brand.averageOrderValue, locale)} />
            </dl>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("Related audits")}</CardTitle>
          </CardHeader>
          <CardContent>
            {brand.audits.length > 0 ? (
              <div className="space-y-3">
                {brand.audits.map((audit, index) => (
                  <RelatedAuditCard
                    key={audit.id}
                    audit={audit}
                    isLatest={index === 0}
                    t={t}
                    locale={locale}
                  />
                ))}
              </div>
            ) : (
              <EmptyPreview
                title={t("No related audits")}
                description={t("New audits for this brand will appear here after they are created.")}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("Related brand metrics")}</CardTitle>
          </CardHeader>
          <CardContent>
            {brand.metrics.length > 0 ? (
              <div className="space-y-3">
                {brand.metrics.map((metric) => (
                  <BrandMetricCard key={metric.id} metric={metric} t={t} locale={locale} />
                ))}
              </div>
            ) : (
              <EmptyPreview
                title={t("No brand metrics")}
                description={t("Manual KPI entries and imported metrics will appear here after capture.")}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <BrandEditPanel brand={editValues} />
    </div>
  );
}
