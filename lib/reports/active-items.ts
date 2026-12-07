/**
 * Dismissed findings/recommendations and rejected experiments stay visible in their own lists
 * for traceability, but they are not active work and must not be counted in summaries.
 */
export function isActiveFinding(item: { status: string }) {
  return item.status !== "DISMISSED";
}

export function isActiveRecommendation(item: { status: string }) {
  return item.status !== "DISMISSED";
}

export function isActiveExperiment(item: { status: string }) {
  return item.status !== "REJECTED";
}

type StatusItem = { status: string };

export function splitActiveItems<T extends {
  findings: StatusItem[];
  recommendations: StatusItem[];
  experiments: StatusItem[];
}>(items: T) {
  const findings = items.findings.filter(isActiveFinding) as T["findings"];
  const recommendations = items.recommendations.filter(isActiveRecommendation) as T["recommendations"];
  const experiments = items.experiments.filter(isActiveExperiment) as T["experiments"];

  return {
    findings,
    recommendations,
    experiments,
    excludedCount:
      items.findings.length - findings.length +
      items.recommendations.length - recommendations.length +
      items.experiments.length - experiments.length,
  };
}
