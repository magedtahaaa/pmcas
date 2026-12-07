import { isPlainNumericText, stripSpreadsheetControlCharacters } from "./cell-values.ts";

export type CsvValue = string | number | boolean | Date | null | undefined;

export type CsvColumn<Row> = {
  key: keyof Row;
  header: string;
};

export type CsvRow = Record<string, CsvValue>;

export type CsvDataset = {
  columns: CsvColumn<CsvRow>[];
  rows: CsvRow[];
};

export function buildCsv<Row extends Record<string, CsvValue>>({
  columns,
  rows,
}: {
  columns: CsvColumn<Row>[];
  rows: Row[];
}) {
  const headerLine = columns.map((column) => escapeCsvCell(column.header)).join(",");
  const rowLines = rows.map((row) =>
    columns.map((column) => escapeCsvCell(row[column.key])).join(","),
  );

  return [headerLine, ...rowLines].join("\r\n");
}

function escapeCsvCell(value: CsvValue) {
  if (value === null || value === undefined) {
    return "\"\"";
  }

  const rawValue = value instanceof Date ? value.toISOString() : String(value);
  const normalizedValue = rawValue.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Spreadsheet-facing text must not be interpreted as a formula. Preserve
  // actual numbers (including negatives, even when stored as text) as numbers.
  const isFormulaLike =
    typeof value === "string" &&
    !isPlainNumericText(normalizedValue) &&
    /^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(normalizedValue);
  // Control characters (other than tab/newline) are removed after the formula check, so a
  // hidden leading control character cannot be used to smuggle a formula past it.
  const cleanValue = typeof value === "string" ? stripSpreadsheetControlCharacters(normalizedValue) : normalizedValue;
  const safeValue = isFormulaLike ? `\t${cleanValue}` : cleanValue;

  return `"${safeValue.replace(/"/g, "\"\"")}"`;
}

export function withUtf8Bom(csv: string) {
  return `\uFEFF${csv}`;
}

/** YYYY-MM-DD in the server's local time zone, the same day the app shows on screen. */
export function toLocalIsoDate(value: Date) {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}
