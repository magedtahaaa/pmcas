import { formatAuditEnum, formatScore } from "@/lib/audits/format";
import type { AuditReportModel } from "@/lib/reports/audit-report";

// Client-facing report narrative, kept out of the page component (AGENTS.md: no domain logic in UI).

export function buildClientSummary({
  overallScore,
  overallConfidence,
  readinessLabel,
  completionPercentage,
  highestRiskSections,
  criticalHighFindingsCount,
  recommendationsCount,
  experimentsCount,
}: {
  overallScore: number | null;
  overallConfidence: string | null;
  readinessLabel: string;
  completionPercentage: number;
  highestRiskSections: Array<{ sectionName: string; riskLevel: string | null }>;
  criticalHighFindingsCount: number;
  recommendationsCount: number;
  experimentsCount: number;
}) {
  const scoreText =
    overallScore === null
      ? "The audit is not fully scored yet, so conclusions should be treated as a partial diagnostic"
      : `The audit currently scores ${formatScore(overallScore)} with ${formatAuditEnum(
          overallConfidence,
        ).toLowerCase()} confidence`;
  const riskText =
    highestRiskSections.length > 0
      ? `The main risk areas are ${highestRiskSections
          .slice(0, 3)
          .map((section) => `${section.sectionName} (${formatAuditEnum(section.riskLevel)})`)
          .join(", ")}`
      : "The main risk areas are not available until more criteria are scored";

  return `${scoreText}. The current readiness signal is ${readinessLabel.toLowerCase()}, with ${completionPercentage}% of criteria completed. ${riskText}. The report includes ${criticalHighFindingsCount} critical/high findings, ${recommendationsCount} recommendations, and ${experimentsCount} experiments to guide the next action discussion.`;
}

export function getDiagnosisText(report: AuditReportModel) {
  if (report.highestRiskSections.length === 0) {
    return "The diagnosis is incomplete because no scored risk sections are available yet.";
  }

  const sectionNames = report.highestRiskSections
    .slice(0, 3)
    .map((section) => section.sectionName)
    .join(", ");

  return `The current audit points to ${sectionNames} as the main areas to review before treating the account as ready to scale. This is supported by ${report.criticalOrHighFindings.length} critical/high findings and ${report.topRecommendations.length} prioritized recommendations.`;
}

export function getRiskReason(riskLevel: string | null) {
  switch (riskLevel) {
    case "CRITICAL_GAP":
      return "Critical gap: this area can block confident scaling decisions.";
    case "RISK_AREA":
      return "Risk area: this area may create material friction or unreliable interpretation.";
    case "NEEDS_IMPROVEMENT":
      return "Needs improvement: this area should be tightened before it is treated as stable.";
    case "STRONG":
      return "Strong: this area is comparatively stable but still included in the report view.";
    default:
      return "More scored responses are needed before risk can be interpreted.";
  }
}

export function buildActionPlan({
  completionPercentage,
  criticalHighFindingsCount,
  topRecommendations,
  roadmapExperiments,
}: {
  completionPercentage: number;
  criticalHighFindingsCount: number;
  topRecommendations: Array<{ title: string }>;
  roadmapExperiments: Array<{ primaryMetric: string; proposedChange: string }>;
}) {
  const firstRecommendation = topRecommendations[0]?.title;
  const firstExperiment = roadmapExperiments[0];

  return [
    {
      step: "Step 1",
      label: "Immediate actions",
      value:
        criticalHighFindingsCount > 0
          ? "Review the critical/high findings and confirm which blockers must be addressed before scaling decisions."
          : "Review the current findings and complete any missing criteria before presenting final conclusions.",
    },
    {
      step: "Step 2",
      label: "Short-term actions",
      value: firstRecommendation
        ? `Prioritize the top recommendation: ${firstRecommendation}.`
        : "Create recommendations from accepted findings before defining the next action sequence.",
    },
    {
      step: "Step 3",
      label: "Next measurement step",
      value: firstExperiment
        ? `Track ${firstExperiment.primaryMetric} for the proposed change: ${firstExperiment.proposedChange}.`
        : completionPercentage < 100
          ? "Complete unanswered criteria so section scores and confidence can be interpreted more reliably."
          : "Select the primary metric for the next approved experiment before implementation.",
    },
  ];
}
