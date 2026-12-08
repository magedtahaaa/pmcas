import { formatScore } from "@/lib/audits/format";
import type { Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/translate";
import {
  formatConfidenceWord,
  formatRiskSectionList,
  isolateValue,
  type AuditReportModel,
} from "@/lib/reports/audit-report";

// Client-facing report narrative, kept out of the page component (AGENTS.md: no domain logic in UI).
// Every builder takes an optional locale; English output is the default and stays unchanged.

type Vars = Record<string, string | number>;

export function buildClientSummary(
  {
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
  },
  locale: Locale = "en",
) {
  const tr = (text: string, vars?: Vars) => translate(locale, text, vars);
  const scoreText =
    overallScore === null
      ? tr("The audit is not fully scored yet, so conclusions should be treated as a partial diagnostic")
      : tr("The audit currently scores {score} with {confidence} confidence", {
          score: isolateValue(formatScore(overallScore), locale),
          confidence: formatConfidenceWord(overallConfidence, locale),
        });
  const riskText =
    highestRiskSections.length > 0
      ? tr("The main risk areas are {sections}", {
          sections: formatRiskSectionList(highestRiskSections.slice(0, 3), locale),
        })
      : tr("The main risk areas are not available until more criteria are scored");

  return tr(
    "{scoreText}. The current readiness signal is {readiness}, with {completion}% of criteria completed. {riskText}. The report includes {critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments to guide the next action discussion.",
    {
      scoreText,
      readiness: locale === "en" ? readinessLabel.toLowerCase() : readinessLabel,
      completion: completionPercentage,
      riskText,
      critical: criticalHighFindingsCount,
      recommendations: recommendationsCount,
      experiments: experimentsCount,
    },
  );
}

export function getDiagnosisText(report: AuditReportModel, locale: Locale = "en") {
  if (report.highestRiskSections.length === 0) {
    return translate(locale, "The diagnosis is incomplete because no scored risk sections are available yet.");
  }

  const sectionNames = report.highestRiskSections
    .slice(0, 3)
    .map((section) => translate(locale, section.sectionName))
    .join(locale === "en" ? ", " : "، ");

  return translate(
    locale,
    "The current audit points to {sections} as the main areas to review before treating the account as ready to scale. This is supported by {critical} critical/high findings and {recommendations} prioritized recommendations.",
    {
      sections: sectionNames,
      critical: report.criticalOrHighFindings.length,
      recommendations: report.topRecommendations.length,
    },
  );
}

export function getRiskReason(riskLevel: string | null, locale: Locale = "en") {
  switch (riskLevel) {
    case "CRITICAL_GAP":
      return translate(locale, "Critical gap: this area can block confident scaling decisions.");
    case "RISK_AREA":
      return translate(locale, "Risk area: this area may create material friction or unreliable interpretation.");
    case "NEEDS_IMPROVEMENT":
      return translate(locale, "Needs improvement: this area should be tightened before it is treated as stable.");
    case "STRONG":
      return translate(locale, "Strong: this area is comparatively stable but still included in the report view.");
    default:
      return translate(locale, "More scored responses are needed before risk can be interpreted.");
  }
}

export function buildActionPlan(
  {
    completionPercentage,
    criticalHighFindingsCount,
    topRecommendations,
    roadmapExperiments,
  }: {
    completionPercentage: number;
    criticalHighFindingsCount: number;
    topRecommendations: Array<{ title: string }>;
    roadmapExperiments: Array<{ primaryMetric: string; proposedChange: string }>;
  },
  locale: Locale = "en",
) {
  const tr = (text: string, vars?: Vars) => translate(locale, text, vars);
  const firstRecommendation = topRecommendations[0]?.title;
  const firstExperiment = roadmapExperiments[0];

  return [
    {
      step: tr("Step {number}", { number: 1 }),
      label: tr("Immediate actions"),
      value:
        criticalHighFindingsCount > 0
          ? tr("Review the critical/high findings and confirm which blockers must be addressed before scaling decisions.")
          : tr("Review the current findings and complete any missing criteria before presenting final conclusions."),
    },
    {
      step: tr("Step {number}", { number: 2 }),
      label: tr("Short-term actions"),
      value: firstRecommendation
        ? tr("Prioritize the top recommendation: {title}.", { title: tr(firstRecommendation) })
        : tr("Create recommendations from accepted findings before defining the next action sequence."),
    },
    {
      step: tr("Step {number}", { number: 3 }),
      label: tr("Next measurement step"),
      value: firstExperiment
        ? tr("Track {metric} for the proposed change: {change}.", {
            metric: tr(firstExperiment.primaryMetric),
            // The sentence adds its own full stop.
            change: tr(firstExperiment.proposedChange).trim().replace(/[.。]+$/u, ""),
          })
        : completionPercentage < 100
          ? tr("Complete unanswered criteria so section scores and confidence can be interpreted more reliably.")
          : tr("Select the primary metric for the next approved experiment before implementation."),
    },
  ];
}
