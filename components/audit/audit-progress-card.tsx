import { formatScore, toBadgeRiskLevel } from "@/lib/audits/format";
import { getI18n } from "@/lib/i18n/server";
import type { AuditScoreSummary } from "@/lib/scoring";
import { RiskBadge } from "@/components/layout/risk-badge";
import { ScoreBadge } from "@/components/layout/score-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function AuditProgressCard({
  summary,
  auditSummary,
  scalingReadiness,
  sectionAnchors,
}: {
  summary: AuditScoreSummary;
  auditSummary: string | null;
  scalingReadiness: string | null;
  sectionAnchors: Record<string, string>;
}) {
  const { t } = await getI18n();

  return (
    <Card className="border-teal-300/85 bg-teal-50/80 shadow-md shadow-slate-950/5">
      <CardHeader className="border-b border-teal-300/85 bg-teal-100/60 p-4">
        <CardTitle>{t("Audit progress")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        <div className="rounded-md border border-border/80 bg-muted/20 p-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                {t("{percent}% complete", { percent: summary.completionPercentage })}
              </span>
              <span className="text-muted-foreground">
                {t("{answered} / {total} criteria", {
                  answered: summary.answeredCriteria,
                  total: summary.totalCriteria,
                })}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-primary"
                style={{ width: `${summary.completionPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {summary.overallScore !== null ? (
            <ScoreBadge score={summary.overallScore} />
          ) : (
            <Badge variant="neutral">{t(formatScore(null))}</Badge>
          )}
          {summary.overallRiskLevel ? (
            <RiskBadge risk={toBadgeRiskLevel(summary.overallRiskLevel) ?? "critical-gap"} />
          ) : null}
        </div>

        <div className="space-y-2 rounded-md border border-copper-300/85 bg-copper-50/85 p-3">
          <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
            {t("Highest-risk sections")}
          </p>
          {summary.highestRiskSections.length > 0 ? (
            <div className="space-y-2">
              {summary.highestRiskSections.slice(0, 3).map((section) => {
                const risk = toBadgeRiskLevel(section.riskLevel);
                const anchorId = sectionAnchors[section.sectionId];

                return (
                  <a
                    key={section.sectionId}
                    href={anchorId ? `#${anchorId}` : undefined}
                    className="block rounded-md border border-border/80 bg-muted/20 px-3 py-2 transition-colors hover:bg-muted/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0 break-words text-sm font-medium leading-5">
                        {t(section.sectionName)}
                      </span>
                      {risk ? <RiskBadge risk={risk} /> : null}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span>
                        {section.score === null ? t(formatScore(null)) : <bdi>{formatScore(section.score)}</bdi>}
                      </span>
                      <span>
                        {t("{answered}/{total} answered · {percent}%", {
                          answered: section.answeredCriteria,
                          total: section.totalCriteria,
                          percent: section.completionPercentage,
                        })}
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("No scored sections yet.")}</p>
          )}
        </div>

        {scalingReadiness ? (
          <div className="space-y-1 rounded-md border border-border/80 bg-background p-3">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Scaling readiness")}
            </p>
            <p className="line-clamp-4 text-sm leading-6 text-muted-foreground">
              {t(scalingReadiness)}
            </p>
          </div>
        ) : null}

        {auditSummary ? (
          <div className="space-y-1 rounded-md border border-border/80 bg-background p-3">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Audit summary")}
            </p>
            <p className="line-clamp-4 text-sm leading-6 text-muted-foreground">
              {t(auditSummary)}
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
