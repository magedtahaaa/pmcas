import { formatAuditEnum, formatScore } from "@/lib/audits/format";
import type { Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/translate";
import { calculateAuditScoreFromRecords } from "@/lib/scoring";
import { splitActiveItems } from "@/lib/reports/active-items";
import type { AuditReportRecord } from "@/lib/reports/queries";

export type AuditReportModel = ReturnType<typeof buildAuditReportModel>;

/** `locale` only changes the generated narrative text; English output is the default and stays stable. */
export function buildAuditReportModel(audit: AuditReportRecord, locale: Locale = "en") {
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
      locale,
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
  locale,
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
  locale: Locale;
}) {
  const tr = (text: string, vars?: Record<string, string | number>) => translate(locale, text, vars);
  const summary: string[] = [];

  if (overallScore === null) {
    summary.push(tr("This audit is not fully scored yet, so the report should be treated as a partial diagnostic view."));
  } else {
    summary.push(
      tr("The current directional audit score is {score} with {confidence} confidence.", {
        score: isolateValue(formatScore(overallScore), locale),
        confidence: formatConfidenceWord(overallConfidence, locale),
      }),
    );
  }

  summary.push(
    tr("Criteria completion is {percent}% ({answered} of {total} checks answered).", {
      percent: completionPercentage,
      answered: answeredCriteria,
      total: totalCriteria,
    }),
  );

  if (audit.scalingReadiness) {
    summary.push(tr("Scaling readiness note: {note}", { note: audit.scalingReadiness }));
  } else {
    summary.push(tr("Scaling readiness has not been captured yet."));
  }

  if (highestRiskSections.length > 0) {
    summary.push(
      tr("Highest-risk sections: {sections}.", {
        sections: formatRiskSectionList(highestRiskSections, locale),
      }),
    );
  } else {
    summary.push(tr("No scored high-risk sections are available yet."));
  }

  const counts = {
    critical: criticalOrHighFindingsCount,
    recommendations: recommendationsCount,
    experiments: experimentsCount,
    excluded: excludedItemCount,
  };
  summary.push(
    excludedItemCount > 0
      ? tr(
          "{critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments are currently active for this audit ({excluded} dismissed or rejected item(s) excluded).",
          counts,
        )
      : tr(
          "{critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments are currently active for this audit.",
          counts,
        ),
  );

  return summary;
}

/** Lowercased enum label in English ("medium"); the dictionary label in other locales. */
export function formatConfidenceWord(confidence: string | null | undefined, locale: Locale = "en") {
  const label = formatAuditEnum(confidence);
  return locale === "en" ? label.toLowerCase() : translate(locale, label);
}

/** "Section (Risk Level), ..." with section names and risk labels translated outside English. */
export function formatRiskSectionList(
  sections: Array<{ sectionName: string; riskLevel: string | null }>,
  locale: Locale = "en",
) {
  return sections
    .map((section) =>
      translate(locale, "{section} ({risk})", {
        section: translate(locale, section.sectionName),
        risk: translate(locale, formatAuditEnum(section.riskLevel)),
      }),
    )
    .join(locale === "en" ? ", " : "، ");
}

/** Keeps LTR values such as "35 / 100" in order inside right-to-left sentences. */
export function isolateValue(value: string, locale: Locale = "en") {
  return locale === "ar" ? `\u2066${value}\u2069` : value;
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
