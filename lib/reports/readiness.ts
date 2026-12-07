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
export function getScalingReadiness({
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
}): ReadinessSignal {
  const captured = scalingReadiness?.trim();

  if (captured && !GENERIC_CAPTURED_VALUES.includes(captured.toUpperCase())) {
    const normalized = captured.toUpperCase().replace(/\s+/g, "_");
    const label = formatLabel(captured);
    const reason = "Readiness entered by the consultant.";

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
      label: "Readiness Not Assessed",
      tone: "neutral",
      variant: "neutral",
      reason: "No criteria have been scored yet.",
      source: "calculated",
    };
  }

  const coverage = `${completionPercentage}% of criteria answered`;

  if (overallRiskLevel === "CRITICAL_GAP" || overallScore < 40) {
    return { label: "Scaling Blocked", tone: "findings", variant: "danger", reason: `Critical gap in the scored criteria (${coverage}).`, source: "calculated" };
  }

  if (overallRiskLevel === "RISK_AREA" || overallScore < 60) {
    return { label: "Needs Intervention", tone: "findings", variant: "warning", reason: `Risk area in the scored criteria (${coverage}).`, source: "calculated" };
  }

  if (completionPercentage < READINESS_MIN_COMPLETION) {
    return {
      label: "Readiness Not Assessed",
      tone: "neutral",
      variant: "neutral",
      reason: `Only ${coverage}; at least ${READINESS_MIN_COMPLETION}% is needed before a positive readiness signal.`,
      source: "calculated",
    };
  }

  if (overallRiskLevel === "STRONG" || overallScore >= 80) {
    if (completionPercentage >= READY_TO_SCALE_MIN_COMPLETION && overallConfidence !== "LOW") {
      return { label: "Ready to Scale", tone: "recommendations", variant: "success", reason: `Strong score with ${coverage} and ${String(overallConfidence ?? "unknown").toLowerCase()} confidence.`, source: "calculated" };
    }
    const missing = completionPercentage < READY_TO_SCALE_MIN_COMPLETION
      ? `only ${coverage} (needs ${READY_TO_SCALE_MIN_COMPLETION}%)`
      : "confidence is low";
    return { label: "Ready With Caution", tone: "audits", variant: "warning", reason: `Strong score, but ${missing}.`, source: "calculated" };
  }

  return { label: "Ready With Caution", tone: "audits", variant: "warning", reason: `Needs improvement in the scored criteria (${coverage}).`, source: "calculated" };
}
