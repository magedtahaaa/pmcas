import { formatAuditEnum, formatScore } from "@/lib/audits/format";
import { calculateAuditScoreFromRecords } from "@/lib/scoring";
import { splitActiveItems } from "@/lib/reports/active-items";
import type { AuditReportRecord } from "@/lib/reports/queries";

export type AuditReportModel = ReturnType<typeof buildAuditReportModel>;

export function buildAuditReportModel(audit: AuditReportRecord) {
  const scoreSummary = calculateAuditScoreFromRecords(audit.template.sections, audit.responses);
  // Dismissed/rejected items stay in their own lists but never count as active report items.
  const active = splitActiveItems(audit);
  const sectionScoresById = new Map(
    scoreSummary.sectionScores.map((sectionScore) => [sectionScore.sectionId, sectionScore]),
  );
  const sections = audit.template.sections.map((section) => ({
    id: section.id,
    sectionKey: section.sectionKey,
    name: section.name,
    description: section.description,
    score: sectionScoresById.get(section.id) ?? null,
  }));
  // Always derived from current responses; the stored Audit.overallScore is only a cache.
  const overallScore = scoreSummary.overallScore;
  const overallRiskLevel = scoreSummary.overallRiskLevel;
  const overallConfidence = scoreSummary.overallConfidence;
  const criticalOrHighFindings = active.findings.filter(
    (finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH",
  );
  const priorityFindings = buildPriorityFindings(active.findings);
  const topRecommendations = [...active.recommendations]
    .sort((a, b) => getPriorityRank(a.priority) - getPriorityRank(b.priority))
    .slice(0, 5);
  const experimentPreview = [...active.experiments]
    .sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
      if (b.impact !== a.impact) return b.impact - a.impact;
      return b.confidenceScore - a.confidenceScore;
    })
    .slice(0, 5);

  return {
    scoreSummary,
    sections,
    overallScore,
    overallRiskLevel,
    overallConfidence,
    highestRiskSections: scoreSummary.highestRiskSections.slice(0, 4),
    criticalOrHighFindings,
    priorityFindings,
    topRecommendations,
    experimentPreview,
    activeFindings: active.findings,
    activeRecommendations: active.recommendations,
    activeExperiments: active.experiments,
    excludedItemCount: active.excludedCount,
    executiveSummary: buildExecutiveSummary({
      audit,
      overallScore,
      overallConfidence,
      completionPercentage: scoreSummary.completionPercentage,
      answeredCriteria: scoreSummary.answeredCriteria,
      totalCriteria: scoreSummary.totalCriteria,
      highestRiskSections: scoreSummary.highestRiskSections.slice(0, 3),
      criticalOrHighFindingsCount: criticalOrHighFindings.length,
      recommendationsCount: active.recommendations.length,
      experimentsCount: active.experiments.length,
      excludedItemCount: active.excludedCount,
    }),
  };
}

function buildPriorityFindings(findings: AuditReportRecord["findings"]) {
  const sorted = [...findings].sort(
    (a, b) => getSeverityRank(a.severity) - getSeverityRank(b.severity),
  );
  const criticalOrHigh = sorted.filter(
    (finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH",
  );

  if (criticalOrHigh.length > 0) {
    return criticalOrHigh.slice(0, 5);
  }

  const mediumFindings = sorted.filter((finding) => finding.severity === "MEDIUM");

  return (mediumFindings.length > 0 ? mediumFindings : sorted).slice(0, 5);
}

function buildExecutiveSummary({
  audit,
  overallScore,
  overallConfidence,
  completionPercentage,
  answeredCriteria,
  totalCriteria,
  highestRiskSections,
  criticalOrHighFindingsCount,
  recommendationsCount,
  experimentsCount,
  excludedItemCount,
}: {
  audit: AuditReportRecord;
  overallScore: number | null;
  overallConfidence: string | null;
  completionPercentage: number;
  answeredCriteria: number;
  totalCriteria: number;
  highestRiskSections: Array<{ sectionName: string; riskLevel: string | null }>;
  criticalOrHighFindingsCount: number;
  recommendationsCount: number;
  experimentsCount: number;
  excludedItemCount: number;
}) {
  const summary: string[] = [];

  if (overallScore === null) {
    summary.push("This audit is not fully scored yet, so the report should be treated as a partial diagnostic view.");
  } else {
    summary.push(
      `The current directional audit score is ${formatScore(overallScore)} with ${formatAuditEnum(
        overallConfidence,
      ).toLowerCase()} confidence.`,
    );
  }

  summary.push(
    `Criteria completion is ${completionPercentage}% (${answeredCriteria} of ${totalCriteria} checks answered).`,
  );

  if (audit.scalingReadiness) {
    summary.push(`Scaling readiness note: ${audit.scalingReadiness}`);
  } else {
    summary.push("Scaling readiness has not been captured yet.");
  }

  if (highestRiskSections.length > 0) {
    summary.push(
      `Highest-risk sections: ${highestRiskSections
        .map((section) => `${section.sectionName} (${formatAuditEnum(section.riskLevel)})`)
        .join(", ")}.`,
    );
  } else {
    summary.push("No scored high-risk sections are available yet.");
  }

  summary.push(
    `${criticalOrHighFindingsCount} critical/high findings, ${recommendationsCount} recommendations, and ${experimentsCount} experiments are currently active for this audit${excludedItemCount > 0 ? ` (${excludedItemCount} dismissed or rejected item(s) excluded)` : ""}.`,
  );

  return summary;
}

function getSeverityRank(severity: string) {
  switch (severity) {
    case "CRITICAL":
      return 1;
    case "HIGH":
      return 2;
    case "MEDIUM":
      return 3;
    case "LOW":
      return 4;
    default:
      return 5;
  }
}

function getPriorityRank(priority: string) {
  switch (priority) {
    case "CRITICAL":
      return 1;
    case "HIGH":
      return 2;
    case "MEDIUM":
      return 3;
    case "LOW":
      return 4;
    default:
      return 5;
  }
}
