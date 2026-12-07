/**
 * Daily CSV rows are bucketed by the source's own calendar day. They cannot be moved into the
 * client's reporting time zone without hourly data, so PMCAS keeps them as recorded and says so
 * wherever day-level comparisons could be affected.
 */
export function describeTimezoneMismatch(sourceTimezones: string[], reportingTimezone: string): string | null {
  const differing = [...new Set(sourceTimezones.filter((zone) => zone && zone !== reportingTimezone))].sort();
  if (differing.length === 0) return null;
  return `Time zone note: daily rows recorded in ${differing.join(', ')} are not shifted to the client's ${reportingTimezone} reporting days, so totals near midnight can fall on a different day.`;
}
