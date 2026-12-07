/**
 * Experiment prioritization (approved model): Priority = Impact + Confidence − Effort.
 * Each input is a 1–5 whole number, so the score ranges from −3 to 9.
 *
 * The legacy `ease` column is kept for backward compatibility only. It no longer affects
 * priority; new experiments store the complement of effort so old exports stay readable.
 */
export const PRIORITY_FORMULA_LABEL = "Impact + Confidence − Effort";

export type PriorityInputs = {
  impact: number;
  confidence: number;
  effort: number;
};

export function calculatePriorityScore({ impact, confidence, effort }: PriorityInputs) {
  return impact + confidence - effort;
}

export function deriveLegacyEase(effort: number) {
  return 6 - effort;
}
