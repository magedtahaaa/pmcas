import type { Locale } from "@/lib/i18n/config";
import { translate } from "@/lib/i18n/translate";
import type { ScoringConfidenceLevel, ScoringRiskLevel } from "@/lib/scoring";

/** Minimum share of answered criteria before any positive readiness signal is shown. */
export const READINESS_MIN_COMPLETION = 50;
/** "Ready to Scale" additionally needs most of the audit answered with non-low confidence. */
export const READY_TO_SCALE_MIN_COMPLETION = 80;

export type ReadinessSignal = {
  label: string;
  tone: "findings" | "audits" | "recommendations" | "neutral";
  variant: "danger" | "warning" | "success" | "neutral";
  reason: string;
  source: "consultant" | "calculated";
};

const GENERIC_CAPTURED_VALUES = ["CAPTURED", "NOT_CAPTURED", "NOT CAPTURED", "TRUE", "FALSE", "YES", "NO"];

function formatLabel(value: string) {
  return value
    .trim()
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/**
 * Readiness label for the client report. A consultant-entered readiness note always wins.
 * The calculated signal is directional: blockers show at any completion, positive signals
 * only once enough of the audit is answered, and "Ready to Scale" needs strong, well-covered,
 * non-low-confidence evidence.
 */
export function getScalingReadiness(
  {
    overallRiskLevel,
    overallScore,
    overallConfidence,
    completionPercentage,
    scalingReadiness,
  }: {
    overallRiskLevel: ScoringRiskLevel | string | null;
    overallScore: number | null;
    overallConfidence: ScoringConfidenceLevel | string | null;
    completionPercentage: number;
    scalingReadiness: string | null;
  },
  locale: Locale = "en",
): ReadinessSignal {
  // English output is unchanged for existing callers; Arabic uses the same keys via the dictionary.
  const tr = (text: string, vars?: Record<string, string | number>) => translate(locale, text, vars);
  const captured = scalingReadiness?.trim();

  if (captured && !GENERIC_CAPTURED_VALUES.includes(captured.toUpperCase())) {
    const normalized = captured.toUpperCase().replace(/\s+/g, "_");
    // Consultant text is shown as written unless it matches a known readiness label.
    // In Arabic, match the note as written first (the content dictionary keys raw text).
    const translatedAsWritten = locale === "en" ? captured : tr(captured);
    const label = translatedAsWritten !== captured ? translatedAsWritten : tr(formatLabel(captured));
    const reason = tr("Readiness entered by the consultant.");

    if (normalized.includes("BLOCK") || normalized.includes("NOT_READY") || normalized.includes("NOT_TO_SCALE")) {
      return { label, tone: "findings", variant: "danger", reason, source: "consultant" };
    }
    if (normalized.includes("CAUTION") || normalized.includes("INTERVENTION") || normalized.includes("NEED")) {
      return { label, tone: "findings", variant: "warning", reason, source: "consultant" };
    }
    return { label, tone: "recommendations", variant: "success", reason, source: "consultant" };
  }

  if (overallScore === null) {
    return {
      label: tr("Readiness Not Assessed"),
      tone: "neutral",
      variant: "neutral",
      reason: tr("No criteria have been scored yet."),
      source: "calculated",
    };
  }

  const coverage = tr("{percent}% of criteria answered", { percent: completionPercentage });

  if (overallRiskLevel === "CRITICAL_GAP" || overallScore < 40) {
    return { label: tr("Scaling Blocked"), tone: "findings", variant: "danger", reason: tr("Critical gap in the scored criteria ({coverage}).", { coverage }), source: "calculated" };
  }

  if (overallRiskLevel === "RISK_AREA" || overallScore < 60) {
    return { label: tr("Needs Intervention"), tone: "findings", variant: "warning", reason: tr("Risk area in the scored criteria ({coverage}).", { coverage }), source: "calculated" };
  }

  if (completionPercentage < READINESS_MIN_COMPLETION) {
    return {
      label: tr("Readiness Not Assessed"),
      tone: "neutral",
      variant: "neutral",
      reason: tr("Only {coverage}; at least {minimum}% is needed before a positive readiness signal.", {
        coverage,
        minimum: READINESS_MIN_COMPLETION,
      }),
      source: "calculated",
    };
  }

  if (overallRiskLevel === "STRONG" || overallScore >= 80) {
    if (completionPercentage >= READY_TO_SCALE_MIN_COMPLETION && overallConfidence !== "LOW") {
      const confidence = String(overallConfidence ?? "unknown").toLowerCase();
      return {
        label: tr("Ready to Scale"),
        tone: "recommendations",
        variant: "success",
        reason: tr("Strong score with {coverage} and {confidence} confidence.", {
          coverage,
          confidence: locale === "en" ? confidence : tr(confidence.charAt(0).toUpperCase() + confidence.slice(1)),
        }),
        source: "calculated",
      };
    }
    const missing = completionPercentage < READY_TO_SCALE_MIN_COMPLETION
      ? tr("only {coverage} (needs {minimum}%)", { coverage, minimum: READY_TO_SCALE_MIN_COMPLETION })
      : tr("confidence is low");
    return { label: tr("Ready With Caution"), tone: "audits", variant: "warning", reason: tr("Strong score, but {missing}.", { missing }), source: "calculated" };
  }

  return { label: tr("Ready With Caution"), tone: "audits", variant: "warning", reason: tr("Needs improvement in the scored criteria ({coverage}).", { coverage }), source: "calculated" };
}
