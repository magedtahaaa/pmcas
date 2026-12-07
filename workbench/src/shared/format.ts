/** Number with thousands separators and fixed decimals, Latin digits (e.g. 6,012.00). */
export function formatNumber(value: number, fractionDigits: number) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}
