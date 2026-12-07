import type {
  CampaignDailyFact,
  ConversionDailyFact,
  ConversionDefinition,
  CreditDateConvention,
  ImportRowError,
  ImportType,
} from './types.ts';

export const CAMPAIGN_CSV_HEADERS = [
  'date',
  'account_id',
  'campaign_id',
  'campaign_name',
  'currency',
  'spend',
  'impressions',
  'clicks',
] as const;

export const CONVERSION_CSV_HEADERS = [
  'date',
  'source_account_id',
  'campaign_id',
  'event_key',
  'conversions',
  'conversion_value',
  'currency',
  'attribution_window',
] as const;

const FORBIDDEN_PII_HEADERS = new Set([
  'email',
  'e_mail',
  'phone',
  'phone_number',
  'mobile',
  'ssn',
  'ip_address',
  'ip',
  'full_name',
  'first_name',
  'last_name',
  'address',
  'street_address',
  'user_id',
  'customer_email',
]);

const SUPPORTED_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'AED', 'SAR', 'CAD', 'AUD']);
const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_CSV_ROWS = 10000;

export function parseCsvMatrix(raw: string): { headers: string[]; rows: string[][] } {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) {
    return { headers: [], rows: [] };
  }

  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          lines.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    lines.push(currentRow);
  }

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = lines[0].map((h) => h.trim());
  const rows = lines.slice(1);
  return { headers, rows };
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === val;
}

export interface CsvMappingConfig {
  columnMap?: Record<string, string>;
  dateConvention: CreditDateConvention;
  sourceTimezone: string;
  defaultDefinitionId?: string;
  /**
   * Set by flows where the uploader never states a credit date (the client portal): each mapped
   * row takes its definition's convention instead of failing a check the uploader cannot answer.
   */
  useDefinitionCreditDate?: boolean;
}

export interface CsvValidationResult {
  valid: boolean;
  headers: string[];
  detectedPeriodStart: string | null;
  detectedPeriodEnd: string | null;
  rowCount: number;
  errors: ImportRowError[];
  campaignFacts: Omit<CampaignDailyFact, 'id' | 'revisionId'>[];
  conversionFacts: Omit<ConversionDailyFact, 'id' | 'revisionId'>[];
  previewRows: Record<string, string>[];
}

export function validateAndParseCsv(params: {
  rawCsv: string;
  type: ImportType;
  clientId: string;
  sourceAccountId: string;
  mapping: CsvMappingConfig;
  definitionByEventKey?: Record<string, string>;
  /** Mapped definitions, used to reject rows whose attribution window or credit date differs. */
  definitionsById?: Record<string, Pick<ConversionDefinition, 'canonicalName' | 'attributionWindow' | 'creditDateConvention'>>;
  allowedExternalAccountIds?: string[];
  sourceAccountIdsByExternalId?: Record<string, string>;
}): CsvValidationResult {
  const { rawCsv, type, clientId, sourceAccountId, mapping, definitionByEventKey = {}, definitionsById = {} } = params;
  const errors: ImportRowError[] = [];
  const creditDateCheckedDefinitions = new Set<string>();
  const allowedAccounts = params.allowedExternalAccountIds ? new Set(params.allowedExternalAccountIds) : null;

  if (Buffer.byteLength(rawCsv, 'utf8') > MAX_CSV_BYTES) {
    errors.push({
      line: 1,
      code: 'FILE_TOO_LARGE',
      field: 'file',
      message: 'CSV exceeds 5 MB limit.',
    });
    return {
      valid: false,
      headers: [],
      detectedPeriodStart: null,
      detectedPeriodEnd: null,
      rowCount: 0,
      errors,
      campaignFacts: [],
      conversionFacts: [],
      previewRows: [],
    };
  }

  const { headers, rows } = parseCsvMatrix(rawCsv);
  if (headers.length === 0 || rows.length === 0) {
    errors.push({
      line: 1,
      code: 'EMPTY_CSV',
      field: 'file',
      message: 'CSV must contain a header row and at least one data row.',
    });
    return {
      valid: false,
      headers,
      detectedPeriodStart: null,
      detectedPeriodEnd: null,
      rowCount: 0,
      errors,
      campaignFacts: [],
      conversionFacts: [],
      previewRows: [],
    };
  }

  if (rows.length > MAX_CSV_ROWS) {
    errors.push({
      line: 1,
      code: 'TOO_MANY_ROWS',
      field: 'file',
      message: `CSV exceeds ${MAX_CSV_ROWS} row safety bound.`,
    });
    return {
      valid: false,
      headers,
      detectedPeriodStart: null,
      detectedPeriodEnd: null,
      rowCount: rows.length,
      errors,
      campaignFacts: [],
      conversionFacts: [],
      previewRows: [],
    };
  }

  for (const h of headers) {
    if (FORBIDDEN_PII_HEADERS.has(h.toLowerCase())) {
      errors.push({
        line: 1,
        code: 'DIRECT_PII_REJECTED',
        field: h,
        message: `Direct personal identifier column "${h}" is disallowed in aggregate audit imports.`,
      });
    }
  }

  const requiredHeaders = type === 'campaign_csv' ? CAMPAIGN_CSV_HEADERS : CONVERSION_CSV_HEADERS;
  const columnMap = mapping.columnMap ?? {};

  const headerIndex = new Map<string, number>();
  const usedIndices = new Set<number>();
  headers.forEach((h, idx) => headerIndex.set(h, idx));

  const resolvedIndices: Record<string, number> = {};
  for (const req of requiredHeaders) {
    const mappedHeader = columnMap[req] || req;
    const idx = headerIndex.get(mappedHeader);
    if (idx === undefined) {
      errors.push({
        line: 1,
        code: 'MISSING_COLUMN',
        field: req,
        message: `Required column "${req}" (mapped to "${mappedHeader}") is missing.`,
      });
    } else {
      if (usedIndices.has(idx)) errors.push({ line: 1, code: 'DUPLICATE_MAPPING', field: req, message: 'Each field must use a different column.' });
      resolvedIndices[req] = idx;
      usedIndices.add(idx);
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      headers,
      detectedPeriodStart: null,
      detectedPeriodEnd: null,
      rowCount: rows.length,
      errors,
      campaignFacts: [],
      conversionFacts: [],
      previewRows: [],
    };
  }

  const campaignFacts: Omit<CampaignDailyFact, 'id' | 'revisionId'>[] = [];
  const conversionFacts: Omit<ConversionDailyFact, 'id' | 'revisionId'>[] = [];
  const seenGrain = new Set<string>();
  const previewRows: Record<string, string>[] = [];
  let minDate: string | null = null;
  let maxDate: string | null = null;

  rows.forEach((row, idx) => {
    const lineNum = idx + 2;
    const getCell = (col: string) => (row[resolvedIndices[col]] ?? '').trim();

    if (row.length !== headers.length) {
      errors.push({ line: lineNum, code: 'INVALID_COLUMN_COUNT', field: 'row', message: 'The number of cells must match the header.' });
      return;
    }

    if (idx < 8) {
      const obj: Record<string, string> = {};
      headers.forEach((h, hIdx) => {
        obj[h] = row[hIdx] ?? '';
      });
      previewRows.push(obj);
    }

    const date = getCell('date');
    if (!isValidIsoDate(date)) {
      errors.push({
        line: lineNum,
        code: 'INVALID_DATE',
        field: 'date',
        message: `Invalid ISO date "${date}". Expected YYYY-MM-DD.`,
        context: date,
      });
      return;
    }

    if (!minDate || date < minDate) minDate = date;
    if (!maxDate || date > maxDate) maxDate = date;

    const currency = getCell('currency').toUpperCase();
    if (!SUPPORTED_CURRENCIES.has(currency)) {
      errors.push({
        line: lineNum,
        code: 'UNSUPPORTED_CURRENCY',
        field: 'currency',
        message: `Unsupported currency "${currency}".`,
        context: currency,
      });
      return;
    }

    if (type === 'campaign_csv') {
      const accountId = getCell('account_id');
      const campaignId = getCell('campaign_id');
      const campaignName = getCell('campaign_name');
      const spendStr = getCell('spend');
      const impressionsStr = getCell('impressions');
      const clicksStr = getCell('clicks');

      if (!accountId || !campaignId || !campaignName) {
        errors.push({
          line: lineNum,
          code: 'MISSING_REQUIRED_ID',
          field: !accountId ? 'account_id' : !campaignId ? 'campaign_id' : 'campaign_name',
          message: 'account_id, campaign_id, and campaign_name are required.',
        });
        return;
      }

      if (allowedAccounts && !allowedAccounts.has(accountId)) {
        errors.push({ line: lineNum, code: 'ACCOUNT_MISMATCH', field: 'account_id', message: 'The row does not match the selected ad account.' });
        return;
      }
      const spend = Number(spendStr);
      const impressions = Number(impressionsStr);
      const clicks = Number(clicksStr);

      if (!spendStr || !Number.isFinite(spend) || spend < 0) {
        errors.push({
          line: lineNum,
          code: 'INVALID_NUMERIC_BOUND',
          field: 'spend',
          message: `Spend must be a non-negative number (got "${spendStr}").`,
        });
        return;
      }
      if (!impressionsStr || !Number.isSafeInteger(impressions) || impressions < 0) {
        errors.push({
          line: lineNum,
          code: 'INVALID_INTEGER_BOUND',
          field: 'impressions',
          message: `Impressions must be a non-negative integer (got "${impressionsStr}").`,
        });
        return;
      }
      if (!clicksStr || !Number.isSafeInteger(clicks) || clicks < 0) {
        errors.push({
          line: lineNum,
          code: 'INVALID_INTEGER_BOUND',
          field: 'clicks',
          message: `Clicks must be a non-negative integer (got "${clicksStr}").`,
        });
        return;
      }

      const grainKey = `${sourceAccountId}|${campaignId}|${date}`;
      if (seenGrain.has(grainKey)) {
        errors.push({
          line: lineNum,
          code: 'DUPLICATE_GRAIN',
          field: 'campaign_id',
          message: `Duplicate campaign grain for (${accountId}, ${campaignId}, ${date}).`,
        });
        return;
      }
      seenGrain.add(grainKey);

      campaignFacts.push({
        clientId,
        sourceAccountId,
        campaignId,
        campaignName,
        date,
        currency,
        spend: Number(spend.toFixed(4)),
        impressions,
        clicks,
      });
    } else {
      const sourceAccIdCell = getCell('source_account_id');
      const campaignIdRaw = getCell('campaign_id');
      const campaignId = campaignIdRaw === '' ? null : campaignIdRaw;
      const eventKey = getCell('event_key');
      const conversionsStr = getCell('conversions');
      const valueStr = getCell('conversion_value');
      const attributionWindow = getCell('attribution_window');

      if (!sourceAccIdCell || !eventKey || !attributionWindow) {
        errors.push({
          line: lineNum,
          code: 'MISSING_REQUIRED_ID',
          field: !sourceAccIdCell ? 'source_account_id' : !eventKey ? 'event_key' : 'attribution_window',
          message: 'source_account_id, event_key, and attribution_window are required.',
        });
        return;
      }

      if (allowedAccounts && !allowedAccounts.has(sourceAccIdCell)) {
        errors.push({ line: lineNum, code: 'ACCOUNT_MISMATCH', field: 'source_account_id', message: 'The row belongs to an account outside this client scope.' });
        return;
      }
      const conversions = Number(conversionsStr);
      if (!conversionsStr || !Number.isSafeInteger(conversions) || conversions < 0) {
        errors.push({
          line: lineNum,
          code: 'INVALID_CONVERSIONS',
          field: 'conversions',
          message: `Conversions must be a non-negative integer (got "${conversionsStr}").`,
        });
        return;
      }

      let conversionValue: number | null = null;
      if (valueStr !== '') {
        const parsedVal = Number(valueStr);
        if (!Number.isFinite(parsedVal) || parsedVal < 0) {
          errors.push({
            line: lineNum,
            code: 'INVALID_CONVERSION_VALUE',
            field: 'conversion_value',
            message: `Conversion value must be blank or a non-negative number (got "${valueStr}").`,
          });
          return;
        }
        conversionValue = Number(parsedVal.toFixed(4));
      }

      const rowSourceAccountId = params.sourceAccountIdsByExternalId?.[sourceAccIdCell] ?? sourceAccountId;
      const scopeTag = campaignId === null ? 'AGGREGATE' : `CAMPAIGN:${campaignId}`;
      const grainKey = `${rowSourceAccountId}|${scopeTag}|${eventKey}|${date}|${attributionWindow}`;
      if (seenGrain.has(grainKey)) {
        errors.push({
          line: lineNum,
          code: 'DUPLICATE_GRAIN',
          field: 'event_key',
          message: `Duplicate conversion grain for (${scopeTag}, ${eventKey}, ${date}).`,
        });
        return;
      }
      seenGrain.add(grainKey);

      const definitionId =
        definitionByEventKey[eventKey] ?? mapping.defaultDefinitionId ?? `unmapped:${eventKey}`;

      // Rows of one definition must describe the same thing; otherwise reconciliation and
      // efficiency comparisons would silently mix windows or credit dates.
      const definition = definitionsById[definitionId];
      const creditDateConvention = definition && mapping.useDefinitionCreditDate
        ? definition.creditDateConvention
        : mapping.dateConvention;
      if (definition) {
        if (!mapping.useDefinitionCreditDate && !creditDateCheckedDefinitions.has(definitionId)) {
          creditDateCheckedDefinitions.add(definitionId);
          if (definition.creditDateConvention !== mapping.dateConvention) {
            errors.push({
              line: lineNum,
              code: 'CREDIT_DATE_MISMATCH',
              field: 'date',
              message: `Credit date mismatch: ${definition.canonicalName} requires ${definition.creditDateConvention}; this import is set to ${mapping.dateConvention}.`,
            });
          }
        }
        if (attributionWindow !== definition.attributionWindow) {
          errors.push({
            line: lineNum,
            code: 'ATTRIBUTION_WINDOW_MISMATCH',
            field: 'attribution_window',
            message: `Attribution window mismatch: this row has ${attributionWindow}; ${definition.canonicalName} requires ${definition.attributionWindow}.`,
          });
          return;
        }
      }

      conversionFacts.push({
        clientId,
        sourceAccountId: rowSourceAccountId,
        campaignId,
        eventKey,
        definitionId,
        date,
        conversions,
        conversionValue,
        currency,
        attributionWindow,
        creditDateConvention,
      });
    }
  });

  return {
    valid: errors.length === 0,
    headers,
    detectedPeriodStart: minDate,
    detectedPeriodEnd: maxDate,
    rowCount: rows.length,
    errors,
    campaignFacts,
    conversionFacts,
    previewRows,
  };
}

/**
 * Escapes spreadsheet formula injection prefixes (=, +, -, @, tab, CR)
 * and safely quotes CSV fields per §11.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',');
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(','));
  return [headerLine, ...bodyLines].join('\n');
}
