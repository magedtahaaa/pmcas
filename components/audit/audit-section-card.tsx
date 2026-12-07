import {
  formatAuditEnum,
  formatScore,
  toBadgeConfidenceLevel,
  toBadgeRiskLevel,
  toWorkflowStatus,
} from "@/lib/audits/format";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";
import type { SectionScoreResult } from "@/lib/scoring";
import Link from "next/link";
import { ConfidenceBadge } from "@/components/layout/confidence-badge";
import { RiskBadge } from "@/components/layout/risk-badge";
import { ScoreBadge } from "@/components/layout/score-badge";
import { StatusBadge } from "@/components/layout/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CriteriaResponseCard,
  type CriteriaResponseCardCriterion,
  type CriteriaResponseCardEvidence,
  type CriteriaResponseCardResponse,
} from "@/components/audit/criteria-response-card";
import type { FindingPreviewItem } from "@/components/audit/findings-preview";
import type { RecommendationPreviewItem } from "@/components/audit/recommendations-preview";
import type { ReactNode } from "react";

export type AuditSectionWorkspaceItem = {
  id: string;
  sectionKey: string;
  name: string;
  description: string | null;
  criteria: Array<
    CriteriaResponseCardCriterion & {
      response: CriteriaResponseCardResponse | null;
      evidenceItems: CriteriaResponseCardEvidence[];
    }
  >;
};

export async function AuditSectionCard({
  auditId,
  anchorId,
  section,
  score,
  findings,
  recommendations,
}: {
  auditId: string;
  anchorId: string;
  section: AuditSectionWorkspaceItem;
  score: SectionScoreResult;
  findings: FindingPreviewItem[];
  recommendations: RecommendationPreviewItem[];
}) {
  const { t } = await getI18n();
  const risk = toBadgeRiskLevel(score.riskLevel);
  const confidence = toBadgeConfidenceLevel(score.confidence);

  return (
    <section id={anchorId} tabIndex={-1} className="scroll-mt-24 focus:outline-none">
      <Card className="overflow-hidden border-teal-300/85 shadow-md shadow-slate-950/5">
        <CardHeader className="gap-4 border-b border-teal-300/85 bg-teal-100/55 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
          <div className="space-y-2">
            <CardTitle className="text-lg">{t(section.name)}</CardTitle>
            {section.description ? (
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                {t(section.description)}
              </p>
            ) : null}
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t(formatAuditEnum(section.sectionKey))}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap gap-2 sm:justify-end">
            {score.score !== null ? <ScoreBadge score={score.score} /> : <Badge variant="neutral">{t(formatScore(null))}</Badge>}
            {risk ? <RiskBadge risk={risk} /> : <Badge variant="neutral">{t("No risk")}</Badge>}
            {confidence ? (
              <ConfidenceBadge confidence={confidence} />
            ) : (
              <Badge variant="neutral">{t("No confidence")}</Badge>
            )}
            <Badge variant="outline">
              {t("{answered} / {total} answered", {
                answered: score.answeredCriteria,
                total: score.totalCriteria,
              })}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 bg-background p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <SummaryTile
              label={t("Section score")}
              value={score.score === null ? t(formatScore(null)) : <bdi>{formatScore(score.score)}</bdi>}
            />
            <SummaryTile label={t("Completion")} value={`${score.completionPercentage}%`} />
            <SummaryTile label={t("Criteria")} value={`${section.criteria.length}`} />
          </div>

          <div className="space-y-4 rounded-lg border border-border/70 bg-muted/20 p-3 sm:p-4">
            {section.criteria.map((criterion) => (
              <CriteriaResponseCard
                key={criterion.id}
                auditId={auditId}
                criterion={criterion}
                response={criterion.response}
                evidenceItems={criterion.evidenceItems}
              />
            ))}
          </div>

          <div className="grid gap-4 border-t pt-5 xl:grid-cols-2">
            <SectionPreview
              t={t}
              title={t("Section findings")}
              emptyText={t("No findings are linked to this section yet.")}
              items={findings.map((finding) => ({
                id: finding.id,
                title: t(finding.title),
                href: `/findings/${finding.id}`,
                badges: [
                  <SeverityBadge key="severity" severity={finding.severity} t={t} />,
                  toWorkflowStatus(finding.status) ? (
                    <StatusBadge key="status" status={toWorkflowStatus(finding.status)!} />
                  ) : null,
                  toBadgeConfidenceLevel(finding.confidence) ? (
                    <ConfidenceBadge
                      key="confidence"
                      confidence={toBadgeConfidenceLevel(finding.confidence)!}
                    />
                  ) : null,
                ],
              }))}
            />
            <SectionPreview
              t={t}
              title={t("Section recommendations")}
              emptyText={t("No recommendations are linked to this section yet.")}
              items={recommendations.map((recommendation) => ({
                id: recommendation.id,
                title: t(recommendation.title),
                href: `/recommendations/${recommendation.id}`,
                badges: [
                  <PriorityBadge key="priority" priority={recommendation.priority} t={t} />,
                  <Badge key="owner" variant="neutral">
                    {t(formatAuditEnum(recommendation.suggestedOwner))}
                  </Badge>,
                  toBadgeConfidenceLevel(recommendation.confidence) ? (
                    <ConfidenceBadge
                      key="confidence"
                      confidence={toBadgeConfidenceLevel(recommendation.confidence)!}
                    />
                  ) : null,
                  toWorkflowStatus(recommendation.status) ? (
                    <StatusBadge key="status" status={toWorkflowStatus(recommendation.status)!} />
                  ) : null,
                ],
              }))}
            />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function SummaryTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-md border border-border/80 bg-muted/30 p-4 shadow-sm shadow-slate-950/5">
      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
    </div>
  );
}

function SectionPreview({
  t,
  title,
  emptyText,
  items,
}: {
  t: Translate;
  title: string;
  emptyText: string;
  items: Array<{ id: string; title: string; href?: string; badges: ReactNode[] }>;
}) {
  const visibleItems = items.slice(0, 3);
  const hiddenCount = items.length - visibleItems.length;

  return (
    <div className="rounded-lg border border-border/80 bg-muted/20 p-4 shadow-sm shadow-slate-950/5">
      <div className="flex items-center justify-between gap-3 border-b pb-3">
        <p className="text-sm font-semibold">{title}</p>
        {items.length > 0 ? <Badge variant="outline">{items.length}</Badge> : null}
      </div>
      {items.length > 0 ? (
        <div className="mt-4 space-y-3">
          {visibleItems.map((item) => (
            <div key={item.id} className="rounded-md border bg-background p-3">
              {item.href ? (
                <Link
                  href={item.href}
                  className="block break-words text-sm font-medium leading-5 hover:text-primary"
                >
                  {item.title}
                </Link>
              ) : (
                <p className="break-words text-sm font-medium leading-5">{item.title}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {item.badges.filter(Boolean)}
              </div>
            </div>
          ))}
          {hiddenCount > 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("View all in the full preview below · {count} more", { count: hiddenCount })}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{emptyText}</p>
      )}
    </div>
  );
}

function SeverityBadge({ severity, t }: { severity: string; t: Translate }) {
  const variant =
    severity === "CRITICAL" ? "danger" : severity === "LOW" ? "neutral" : "warning";
  const className =
    severity === "HIGH" ? "border-copper-500/60 bg-copper-100 text-copper-950" : undefined;

  return (
    <Badge variant={variant} className={className}>
      {t(formatAuditEnum(severity))}
    </Badge>
  );
}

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
