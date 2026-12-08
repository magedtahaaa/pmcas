import {
  RISK_TONE,
  SEVERITY_TONE,
  type ClientReportDocument,
  type ClientReportItem,
  type ClientReportTone,
} from "@/branding/client-report";
import { formatAuditEnum, formatScore } from "@/lib/audits/format";
import { formatDate } from "@/lib/brands/format";
import { getAuditSectionName } from "@/lib/findings/constants";
import type { Locale } from "@/lib/i18n/config";
import { translate, type TranslationVars } from "@/lib/i18n/translate";
import { getRecommendationOwnerLabel } from "@/lib/recommendations/constants";
import { buildAuditReportModel, isolateValue } from "@/lib/reports/audit-report";
import { buildActionPlan, buildClientSummary, getDiagnosisText } from "@/lib/reports/client-narrative";
import type { AuditReportRecord } from "@/lib/reports/queries";
import { getScalingReadiness } from "@/lib/reports/readiness";
import { toDisplayScore } from "@/lib/scoring";

/** Findings the consultant accepted (as is or edited). Drafts and dismissed findings never reach the client. */
const CLIENT_FINDING_STATUSES = new Set(["ACCEPTED", "EDITED"]);
/** Recommendations past draft. Dismissed ones never reach the client. */
const CLIENT_RECOMMENDATION_STATUSES = new Set(["ACCEPTED", "IN_PROGRESS", "COMPLETED"]);

export type ClientVisibility = {
  audit: AuditReportRecord;
  heldBack: { draftFindings: number; draftRecommendations: number };
};

/**
 * Narrows an audit to what a client report may show: accepted findings, recommendations past draft
 * whose finding is shown, and non-rejected experiments whose recommendation is shown (or that stand alone).
 * Also counts the drafts held back so the consultant sees them before approving.
 */
export function selectClientVisibleItems(audit: AuditReportRecord): ClientVisibility {
  const findings = audit.findings.filter((finding) => CLIENT_FINDING_STATUSES.has(finding.status));
  const findingIds = new Set(findings.map((finding) => finding.id));
  const recommendations = audit.recommendations.filter((recommendation) =>
    CLIENT_RECOMMENDATION_STATUSES.has(recommendation.status) && findingIds.has(recommendation.findingId));
  const recommendationIds = new Set(recommendations.map((recommendation) => recommendation.id));
  const experiments = audit.experiments.filter((experiment) => experiment.status !== "REJECTED" &&
    (experiment.recommendationId === null || recommendationIds.has(experiment.recommendationId)));

  return {
    audit: { ...audit, findings, recommendations, experiments },
    heldBack: {
      draftFindings: audit.findings.filter((finding) => finding.status === "DRAFT").length,
      draftRecommendations: audit.recommendations.filter((recommendation) => recommendation.status === "DRAFT").length,
    },
  };
}

const SEVERITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
const PRIORITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
const rank = (order: string[], value: string) => {
  const index = order.indexOf(value);
  return index === -1 ? order.length : index;
};

/**
 * Builds the frozen client document for one approved report version. Pure: everything it needs is passed in.
 * Consultant criterion notes and internal workflow fields are never copied into the document.
 */
export function buildClientReportDocument(
  record: AuditReportRecord,
  { locale, reference, version, issuedAt }: { locale: Locale; reference: string; version: number; issuedAt: Date },
): ClientReportDocument {
  const { audit } = selectClientVisibleItems(record);
  const tr = (text: string, vars?: TranslationVars) => translate(locale, text, vars);
  const report = buildAuditReportModel(audit, locale);
  const completion = report.scoreSummary.completionPercentage;
  const readiness = getScalingReadiness({
    overallRiskLevel: report.overallRiskLevel,
    overallScore: report.overallScore,
    overallConfidence: report.overallConfidence,
    completionPercentage: completion,
    scalingReadiness: audit.scalingReadiness,
  }, locale);

  const findings = [...audit.findings].sort((a, b) => rank(SEVERITY_ORDER, a.severity) - rank(SEVERITY_ORDER, b.severity));
  const recommendations = [...audit.recommendations].sort((a, b) => rank(PRIORITY_ORDER, a.priority) - rank(PRIORITY_ORDER, b.priority));
  const experiments = [...audit.experiments].sort((a, b) => b.priorityScore - a.priorityScore || b.impact - a.impact);
  const criticalOrHigh = findings.filter((finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH");
  const enumLabel = (value: string | null | undefined) => tr(formatAuditEnum(value));
  const owner = (value: string) => tr(getRecommendationOwnerLabel(value) ?? formatAuditEnum(value));

  const summary = [
    buildClientSummary({
      overallScore: report.overallScore,
      overallConfidence: report.overallConfidence,
      readinessLabel: readiness.label,
      completionPercentage: completion,
      highestRiskSections: report.highestRiskSections,
      criticalHighFindingsCount: criticalOrHigh.length,
      recommendationsCount: recommendations.length,
      experimentsCount: experiments.length,
    }, locale),
    getDiagnosisText({ ...report, criticalOrHighFindings: criticalOrHigh, topRecommendations: recommendations.slice(0, 5) }, locale),
  ];

  const findingItems: ClientReportItem[] = findings.map((finding) => ({
    title: tr(finding.title),
    tags: [
      { label: enumLabel(finding.severity), tone: SEVERITY_TONE[finding.severity] ?? "neutral" },
      { label: tr("{level} confidence", { level: enumLabel(finding.confidence) }) },
    ],
    body: tr(finding.description),
    fields: [
      { label: tr("Section"), value: tr(getAuditSectionName(finding.sectionKey)) },
      { label: tr("Evidence"), value: tr(finding.evidence) },
      { label: tr("Business impact"), value: tr(finding.businessImpact) },
      ...(finding.relatedMetricName ? [{
        label: tr("Related metric"),
        value: finding.relatedMetricValue === null || finding.relatedMetricValue === undefined
          ? tr(finding.relatedMetricName)
          : `${tr(finding.relatedMetricName)}: ${isolateValue(String(Number(finding.relatedMetricValue)), locale)}`,
      }] : []),
    ],
  }));

  const recommendationItems: ClientReportItem[] = recommendations.map((recommendation) => ({
    title: tr(recommendation.title),
    tags: [{ label: tr("{level} priority", { level: enumLabel(recommendation.priority) }), tone: SEVERITY_TONE[recommendation.priority] ?? "neutral" }],
    body: tr(recommendation.rationale),
    fields: [
      { label: tr("Expected impact"), value: tr(recommendation.expectedImpact) },
      { label: tr("Suggested owner"), value: owner(recommendation.suggestedOwner) },
      { label: tr("Effort"), value: isolateValue(`${recommendation.effort}/5`, locale) },
      { label: tr("Related finding"), value: tr(recommendation.finding.title) },
    ],
  }));

  const experimentItems: ClientReportItem[] = experiments.map((experiment) => ({
    title: tr(experiment.proposedChange || experiment.hypothesis),
    tags: [
      { label: tr("Priority: {score}", { score: experiment.priorityScore }) },
      { label: enumLabel(experiment.status) },
    ],
    body: tr(experiment.hypothesis),
    fields: [
      { label: tr("Problem observed"), value: tr(experiment.problemObserved) },
      { label: tr("Primary metric"), value: tr(experiment.primaryMetric) },
      { label: tr("Funnel stage"), value: tr(experiment.funnelStage) },
      { label: tr("Owner"), value: owner(experiment.owner) },
      ...(experiment.deadline ? [{ label: tr("Deadline"), value: formatDate(experiment.deadline, locale) }] : []),
    ],
  }));

  const actionPlan = buildActionPlan({
    completionPercentage: completion,
    criticalHighFindingsCount: criticalOrHigh.length,
    topRecommendations: recommendations,
    roadmapExperiments: experiments,
  }, locale);

  const tone = (risk: string | null | undefined): ClientReportTone => (risk ? RISK_TONE[risk] ?? "neutral" : "neutral");

  return {
    schema: 1,
    kind: "consulting",
    locale,
    title: tr("Consulting audit report"),
    subtitle: tr(audit.title),
    clientName: audit.brand.name,
    reference,
    version,
    issuedOn: formatDate(issuedAt, locale),
    labels: {
      reference: tr("Reference"),
      version: tr("Version"),
      issuedOn: tr("Issued on"),
      summary: tr("Executive summary"),
      poweredBy: "Powered by PMCAS",
    },
    tiles: [
      { label: tr("Overall score"), value: isolateValue(formatScore(report.overallScore), locale) },
      { label: tr("Risk level"), value: enumLabel(report.overallRiskLevel), tone: tone(report.overallRiskLevel) },
      { label: tr("Confidence"), value: enumLabel(report.overallConfidence) },
      { label: tr("Scaling readiness"), value: readiness.label },
    ],
    summary,
    scoreTable: {
      title: tr("Section scores"),
      columns: [tr("Section"), tr("Score"), tr("Risk level"), tr("Confidence")],
      rows: report.sections.map((section) => ({
        name: tr(section.name),
        score: section.score?.score === null || section.score?.score === undefined ? null : toDisplayScore(section.score.score),
        scoreText: isolateValue(formatScore(section.score?.score), locale),
        risk: enumLabel(section.score?.riskLevel),
        tone: tone(section.score?.riskLevel),
        confidence: enumLabel(section.score?.confidence),
      })),
    },
    sections: [
      { title: tr("Key findings"), items: findingItems, empty: tr("No findings were confirmed in this audit.") },
      { title: tr("Recommendations"), items: recommendationItems, empty: tr("No recommendations in this report.") },
      { title: tr("Experiment roadmap"), items: experimentItems, empty: tr("No experiments planned yet.") },
      {
        title: tr("Suggested action plan"),
        items: actionPlan.map((step) => ({ title: `${step.step} · ${step.label}`, body: step.value })),
      },
    ],
    disclaimer: tr("Scores are directional signals, not a final verdict. Each score is paired with a confidence level that separates documented evidence from informed assumptions."),
  };
}
