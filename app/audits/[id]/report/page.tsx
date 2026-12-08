import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, Download, FileText } from "lucide-react";

import { ExperimentScoreBadge } from "@/components/experiments/experiment-score-badge";
import { ExperimentStatusBadge } from "@/components/experiments/experiment-status-badge";
import { FindingSeverityBadge } from "@/components/findings/finding-severity-badge";
import { ConfidenceBadge } from "@/components/layout/confidence-badge";
import { PageHeader } from "@/components/layout/page-header";
import { RiskBadge } from "@/components/layout/risk-badge";
import { ScoreBadge } from "@/components/layout/score-badge";
import { StatusBadge } from "@/components/layout/status-badge";
import { ClientReportDelivery } from "@/components/reports/client-report-delivery";
import { RecommendationPriorityBadge } from "@/components/recommendations/recommendation-priority-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuditSectionName } from "@/lib/findings/constants";
import { getRecommendationOwnerLabel } from "@/lib/recommendations/constants";
import { formatAuditEnum, toBadgeConfidenceLevel, toBadgeRiskLevel, toWorkflowStatus } from "@/lib/audits/format";
import { formatDate } from "@/lib/brands/format";
import { getI18n } from "@/lib/i18n/server";
import { buildAuditReportModel } from "@/lib/reports/audit-report";
import { buildActionPlan, buildClientSummary, getDiagnosisText, getRiskReason } from "@/lib/reports/client-narrative";
import { getScalingReadiness } from "@/lib/reports/readiness";
import { getAuditReport } from "@/lib/reports/queries";
import { getClientReportReadiness, listClientReportVersions } from "@/lib/reports/client-report-versions";

export const dynamic = "force-dynamic";

export default async function ClientReadyAuditReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [audit, { t, locale }, versions, deliveryReadiness] = await Promise.all([
    getAuditReport(id), getI18n(), listClientReportVersions(id), getClientReportReadiness(id),
  ]);

  if (!audit || !deliveryReadiness) {
    notFound();
  }
  const latestVersion = versions[0] ?? null;
  const deliveryBadge = !latestVersion
    ? { label: t("Not approved yet"), variant: "neutral" as const }
    : versions.some((version) => version.status === "PUBLISHED")
      ? { label: t("Published to client"), variant: "success" as const }
      : { label: t("Approved, not published"), variant: "warning" as const };

  const report = buildAuditReportModel(audit, locale);
  const overallRisk = toBadgeRiskLevel(report.overallRiskLevel);
  const overallConfidence = toBadgeConfidenceLevel(report.overallConfidence);
  const priorityFindings = report.priorityFindings.slice(0, 6);
  const topRecommendations = report.topRecommendations.slice(0, 6);
  const roadmapExperiments = report.experimentPreview.slice(0, 6);
  const readiness = getScalingReadiness({
    overallRiskLevel: report.overallRiskLevel,
    overallScore: report.overallScore,
    overallConfidence: report.overallConfidence,
    completionPercentage: report.scoreSummary.completionPercentage,
    scalingReadiness: audit.scalingReadiness,
  }, locale);
  const clientSummary = buildClientSummary({
    overallScore: report.overallScore,
    overallConfidence: report.overallConfidence,
    readinessLabel: readiness.label,
    completionPercentage: report.scoreSummary.completionPercentage,
    highestRiskSections: report.highestRiskSections,
    criticalHighFindingsCount: report.criticalOrHighFindings.length,
    recommendationsCount: report.activeRecommendations.length,
    experimentsCount: report.activeExperiments.length,
  }, locale);
  const actionPlan = buildActionPlan({
    completionPercentage: report.scoreSummary.completionPercentage,
    criticalHighFindingsCount: report.criticalOrHighFindings.length,
    topRecommendations,
    roadmapExperiments,
  }, locale);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={t("Client-ready audit report")}
        title={t("{brand} PMCAS Report", { brand: audit.brand.name })}
        description={t("Presentation-ready audit output built from the current scored responses, findings, recommendations, and experiments.")}
        tone="reports"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href={`/audits/${audit.id}/summary`}>
                <ArrowLeft className="me-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                {t("Audit Summary")}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/audits/${audit.id}`}>{t("Audit Workspace")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/exports?auditId=${encodeURIComponent(audit.id)}`}>
                <Download className="me-2 h-4 w-4" aria-hidden="true" />
                {t("Export Center")}
              </Link>
            </Button>
            <Badge variant={deliveryBadge.variant}>{deliveryBadge.label}</Badge>
          </div>
        }
      />

      <ClientReportDelivery
        auditId={audit.id}
        readiness={deliveryReadiness}
        versions={versions.map((version) => ({
          id: version.id,
          reference: version.reference,
          version: version.version,
          status: version.status,
          approvedByName: version.approvedByName,
          approvedOn: formatDate(version.approvedAt, locale),
          publishedOn: version.publishedAt ? formatDate(version.publishedAt, locale) : null,
        }))}
      />

      <Card className="overflow-hidden border-slate-300 bg-slate-50/90">
        <CardHeader className="border-b border-slate-300 bg-background/90">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{t("Client-ready audit report")}</Badge>
                <Badge variant="neutral">{audit.brand.name}</Badge>
                <Badge variant="outline">{formatDate(audit.auditDate, locale)}</Badge>
                <Badge variant={deliveryBadge.variant}>{deliveryBadge.label}</Badge>
              </div>
              <CardTitle className="max-w-4xl text-2xl leading-8">{t(audit.title)}</CardTitle>
              <p className="max-w-4xl text-sm leading-6 text-muted-foreground">
                {t("This report is rule-based and uses the current PMCAS audit data without AI-generated claims. Scores are directional and should be read together with confidence and completion.")}
              </p>
            </div>
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-slate-900"
              aria-hidden="true"
            >
              <FileText className="h-6 w-6" />
            </span>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-md border border-border/80 bg-background p-5">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Executive summary")}
            </p>
            <p className="mt-3 text-base leading-7 text-foreground">{clientSummary}</p>
          </div>
          <div className="space-y-3 rounded-md border border-slate-300 bg-slate-100/70 p-4">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Report context")}
            </p>
            <MetaLine label={t("Brand")} value={audit.brand.name} />
            <MetaLine label={t("Audit")} value={t(audit.title)} />
            <MetaLine label={t("Readiness")} value={readiness.label} />
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <HealthTile label={t("Overall score")} tone="audits">
          {report.overallScore !== null ? (
            <ScoreBadge score={report.overallScore} />
          ) : (
            <Badge variant="neutral">{t("Not scored yet")}</Badge>
          )}
        </HealthTile>
        <HealthTile label={t("Readiness")} tone={readiness.tone}>
          <Badge variant={readiness.variant}>{readiness.label}</Badge>
          <span className="mt-2 block text-xs leading-5 text-muted-foreground">{readiness.reason}</span>
        </HealthTile>
        <HealthTile label={t("Completion")} tone={report.scoreSummary.completionPercentage < 100 ? "findings" : "audits"}>
          {report.scoreSummary.completionPercentage}%
        </HealthTile>
        <HealthTile label={t("Confidence")} tone="neutral">
          {overallConfidence ? (
            <ConfidenceBadge confidence={overallConfidence} />
          ) : (
            <Badge variant="neutral">{t("No confidence")}</Badge>
          )}
        </HealthTile>
        <HealthTile label={t("Critical/high findings")} tone="findings">
          {report.criticalOrHighFindings.length}
        </HealthTile>
        <HealthTile label={t("Recommendations")} tone="recommendations">
          {report.activeRecommendations.length}
        </HealthTile>
        <HealthTile label={t("Experiments")} tone="experiments">
          {report.activeExperiments.length}
        </HealthTile>
        <HealthTile label={t("Risk state")} tone={overallRisk ? "findings" : "neutral"}>
          {overallRisk ? <RiskBadge risk={overallRisk} /> : <Badge variant="neutral">{t("No risk yet")}</Badge>}
        </HealthTile>
      </section>

      <Card className="border-s-4 border-s-teal-600 border-teal-300/85 bg-teal-50/80">
        <CardHeader>
          <CardTitle>{t("Key diagnosis")}</CardTitle>
          <p className="text-sm leading-6 text-muted-foreground">
            {t("The main risk pattern based on scored sections and finding severity.")}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Highest-risk sections")}
            </p>
            {report.highestRiskSections.length > 0 ? (
              <div className="space-y-3">
                {report.highestRiskSections.slice(0, 4).map((section) => {
                  const risk = toBadgeRiskLevel(section.riskLevel);
                  const confidence = toBadgeConfidenceLevel(section.confidence);

                  return (
                    <div
                      key={section.sectionId}
                      className="rounded-md border border-teal-300/85 bg-background/90 p-4 shadow-sm shadow-slate-950/5"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold leading-6">
                            {t(section.sectionName)}
                          </p>
                          <p className="text-sm leading-6 text-muted-foreground">
                            {getRiskReason(section.riskLevel, locale)}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                          {section.score !== null ? <ScoreBadge score={section.score} /> : null}
                          {risk ? <RiskBadge risk={risk} /> : null}
                          {confidence ? <ConfidenceBadge confidence={confidence} /> : null}
                          <Badge variant="outline">
                            {t("{answered}/{total} answered", {
                              answered: section.answeredCriteria,
                              total: section.totalCriteria,
                            })}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyBlock
                title={t("No scored risk areas yet")}
                description={t("Highest-risk sections will appear after criteria responses are scored.")}
              />
            )}
          </div>

          <div className="space-y-3 rounded-md border border-teal-300/85 bg-background/90 p-4">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("What the data suggests")}
            </p>
            <div className="rounded-md border border-border/80 bg-muted/15 p-3">
              <p className="text-sm leading-6 text-foreground">{getDiagnosisText(report, locale)}</p>
            </div>
            <div className="border-t pt-3">
              <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                {t("Why this matters")}
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {t("These areas determine whether the consultant can confidently scale spend, improve conversion flow, and prioritize action without relying on unsupported assumptions.")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <ReportSection
        title={t("Critical findings")}
        description={t("Highest-severity findings first, limited to the most important client discussion points.")}
        toneClass="border-s-copper-600 border-copper-300/85 bg-copper-50/80"
      >
        {priorityFindings.length > 0 ? (
          <div className="grid gap-4">
            {priorityFindings.map((finding, index) => {
              const confidence = toBadgeConfidenceLevel(finding.confidence);
              const status = toWorkflowStatus(finding.status);

              return (
                <article
                  key={finding.id}
                  className="rounded-md border border-copper-300/85 bg-background/95 p-4 shadow-sm shadow-slate-950/5"
                >
                  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="min-w-0 space-y-3">
                      <div className="space-y-1">
                        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                          {t("Finding {number} · {section}", {
                            number: index + 1,
                            section: t(getAuditSectionName(finding.sectionKey)),
                          })}
                        </p>
                        <p className="break-words text-base font-semibold leading-6">
                          {t(finding.title)}
                        </p>
                      </div>
                      <Snippet label={t("Business impact")}>{t(finding.businessImpact)}</Snippet>
                      <Snippet label={t("Evidence")}>{t(finding.evidence)}</Snippet>
                    </div>
                    <div className="space-y-3 rounded-md border border-copper-300/85 bg-copper-50/85 p-3">
                      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                        {t("Client discussion priority")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <FindingSeverityBadge severity={finding.severity} />
                        {confidence ? <ConfidenceBadge confidence={confidence} /> : null}
                        {status ? <StatusBadge status={status} /> : null}
                      </div>
                      <MetaLine label={t("Section")} value={t(getAuditSectionName(finding.sectionKey))} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyBlock
            title={t("No critical findings recorded yet")}
            description={t("Critical and high findings will appear after audit findings are captured.")}
          />
        )}
      </ReportSection>

      <ReportSection
        title={t("Priority recommendations")}
        description={t("Top priority recommendations derived from existing findings.")}
        toneClass="border-s-teal-600 border-teal-300/85 bg-teal-50/80"
      >
        {topRecommendations.length > 0 ? (
          <div className="grid gap-4">
            {topRecommendations.map((recommendation, index) => {
              const status = toWorkflowStatus(recommendation.status);

              return (
                <article
                  key={recommendation.id}
                  className="rounded-md border border-teal-300/85 bg-background/95 p-4 shadow-sm shadow-slate-950/5"
                >
                  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="min-w-0 space-y-3">
                      <div className="space-y-1">
                        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                          {t("Action item {number}", { number: index + 1 })}
                        </p>
                        <p className="break-words text-base font-semibold leading-6">
                          {t(recommendation.title)}
                        </p>
                      </div>
                      <Snippet label={t("Expected impact")}>{t(recommendation.expectedImpact)}</Snippet>
                      <Snippet label={t("Related finding")}>{t(recommendation.finding.title)}</Snippet>
                    </div>
                    <div className="space-y-3 rounded-md border border-teal-300/85 bg-teal-50/85 p-3">
                      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                        {t("Delivery context")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <RecommendationPriorityBadge priority={recommendation.priority} />
                        {status ? <StatusBadge status={status} /> : null}
                      </div>
                      <MetaLine
                        label={t("Owner")}
                        value={t(getRecommendationOwnerLabel(recommendation.suggestedOwner) ?? formatAuditEnum(recommendation.suggestedOwner))}
                      />
                      <MetaLine label={t("Effort")} value={`${recommendation.effort}/5`} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyBlock
            title={t("No recommendations created yet")}
            description={t("Recommendations will appear once findings are translated into action items.")}
          />
        )}
      </ReportSection>

      <ReportSection
        title={t("Experiment roadmap")}
        description={t("Concise preview of prioritized experiments and operational actions.")}
        toneClass="border-s-slate-600 border-slate-300/85 bg-slate-50/80"
      >
        {roadmapExperiments.length > 0 ? (
          <div className="grid gap-4">
            {roadmapExperiments.map((experiment, index) => (
              <article
                key={experiment.id}
                className="rounded-md border border-slate-300/85 bg-background/95 p-4 shadow-sm shadow-slate-950/5"
              >
                <div className="grid gap-4 xl:grid-cols-[88px_minmax(0,1fr)_320px]">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-semibold text-slate-900">
                    {index + 1}
                  </div>
                  <div className="min-w-0 space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                        {t("Roadmap item")}
                      </p>
                      <p className="break-words text-base font-semibold leading-6">
                        {t(experiment.proposedChange || experiment.hypothesis)}
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <MetaLine label={t("Funnel stage")} value={t(experiment.funnelStage)} />
                      <MetaLine label={t("Primary metric")} value={t(experiment.primaryMetric)} />
                    </div>
                  </div>
                  <div className="space-y-3 rounded-md border border-slate-300/85 bg-slate-50/85 p-3">
                    <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                      {t("Priority signals")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        {t("Priority: {score}", { score: experiment.priorityScore })}
                      </Badge>
                      <ExperimentStatusBadge status={experiment.status} />
                      <ExperimentScoreBadge label={t("Impact")} value={experiment.impact} />
                      <ExperimentScoreBadge label={t("Confidence")} value={experiment.confidenceScore} />
                      <Badge variant="neutral">
                        {t("Effort: {score}/5", { score: experiment.effort })}
                      </Badge>
                    </div>
                    <MetaLine
                      label={t("Deadline")}
                      value={formatDate(experiment.deadline, locale)}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyBlock
            title={t("No experiments created yet")}
            description={t("Experiment previews will appear after recommendations are prioritized for testing.")}
          />
        )}
      </ReportSection>

      <Card className="border-s-4 border-s-slate-600 border-slate-300 bg-slate-50/90">
        <CardHeader>
          <CardTitle>{t("Suggested action plan")}</CardTitle>
          <p className="text-sm leading-6 text-muted-foreground">
            {t("Simple next steps derived from the current findings, recommendations, and experiments.")}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-3">
          {actionPlan.map((item) => (
            <div key={item.label} className="rounded-md border bg-background/90 p-4 shadow-sm shadow-slate-950/5">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{item.step}</Badge>
                <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                  {item.label}
                </p>
              </div>
              <p className="mt-2 text-sm leading-6 text-foreground">{item.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function HealthTile({
  label,
  tone,
  children,
}: {
  label: string;
  tone: "audits" | "findings" | "recommendations" | "experiments" | "neutral";
  children: ReactNode;
}) {
  const toneClass = {
    audits: "border-s-teal-600 border-teal-300/85 bg-teal-50/80",
    findings: "border-s-copper-600 border-copper-300/85 bg-copper-50/80",
    recommendations: "border-s-teal-600 border-teal-300/85 bg-teal-50/80",
    experiments: "border-s-slate-600 border-slate-300/85 bg-slate-50/80",
    neutral: "border-s-slate-400 border-border/80 bg-card",
  }[tone];

  return (
    <Card className={`border-s-4 ${toneClass}`}>
      <CardContent className="space-y-3 p-4">
        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
          {label}
        </p>
        <div className="break-words text-2xl font-semibold leading-8">{children}</div>
      </CardContent>
    </Card>
  );
}

function ReportSection({
  title,
  description,
  toneClass,
  children,
}: {
  title: string;
  description: string;
  toneClass: string;
  children: ReactNode;
}) {
  return (
    <Card className={`border-s-4 ${toneClass}`}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function MetaLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/80 bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words text-sm leading-6 text-foreground">{value}</p>
    </div>
  );
}

function Snippet({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-border/80 bg-muted/20 p-3">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 line-clamp-3 break-words text-sm leading-6 text-muted-foreground">
        {children}
      </p>
    </div>
  );
}

function EmptyBlock({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-md border border-dashed bg-background/70 p-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

