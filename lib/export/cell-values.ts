/**
 * Characters XML 1.0 forbids (C0 controls except tab/newline/carriage return, DEL-adjacent
 * non-characters and lone surrogates). Left in, they corrupt an XLSX file.
 */
const XML_INVALID = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Control characters other than tab and newline, removed from spreadsheet text. */
const SPREADSHEET_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function stripXmlInvalidCharacters(value: string) {
  return value.replace(XML_INVALID, "");
}

export function stripSpreadsheetControlCharacters(value: string) {
  return value.replace(SPREADSHEET_CONTROL, "");
}

/** A plain number written as text (for example a database decimal): never a formula. */
export function isPlainNumericText(value: string) {
  return /^-?\d+(\.\d+)?$/.test(value.trim());
}

/** Prisma Decimal (or any toString-able numeric) to a real number for exports. */
export function decimalToNumber(value: { toString: () => string } | number | null | undefined) {
  if (value === null || value === undefined) return "";
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : value.toString();
}
