import { GoogleGenAI, Type } from '@google/genai';
import type { ReportSnapshot } from '../shared/types.ts';

export interface DraftSummary {
  summaryText: string;
  citedFindingIds: string[];
  model: string;
}

/** Stay below the HTTP server's 15-second request timeout. */
export const DRAFT_SUMMARY_TIMEOUT_MS = 12000;

export async function generateReportDraftSummary(report: ReportSnapshot): Promise<DraftSummary> {
  if (process.env.PMCAS_ENABLE_GEMINI_SUMMARY !== 'true') {
    throw new Error('Optional Gemini report summary feature is disabled.');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in the local environment. Deterministic reporting remains fully available.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Strictly aggregate snapshot payload — NO raw CSV rows, NO PII, NO credentials (§10)
  const safePayload = {
    period: `${report.periodStart} to ${report.periodEnd}`,
    currency: report.currency,
    metrics: {
      spend: report.snapshotMetrics.spend.value,
      clicks: report.snapshotMetrics.clicks.value,
      impressions: report.snapshotMetrics.impressions.value,
      cpc: report.snapshotMetrics.cpc.value,
      cpa: report.snapshotMetrics.cpa.value,
      roas: report.snapshotMetrics.roas.value,
      platformConversions: report.snapshotMetrics.platformConversions.value,
      independentConversions: report.snapshotMetrics.independentConversions.value,
      discrepancyPct: report.snapshotMetrics.discrepancyPct.value,
    },
    ruleResults: report.snapshotRuleResults.map((r) => ({
      ruleId: r.ruleId,
      status: r.status,
      observedValue: r.observedValue,
      thresholdValue: r.thresholdValue,
    })),
    findings: report.snapshotFindings.map((f) => ({
      id: f.id,
      ruleId: f.ruleId,
      severity: f.severity,
      status: f.status,
    })),
  };

  const model = process.env.PMCAS_GEMINI_MODEL?.trim();
  if (!model) throw new Error('Set PMCAS_GEMINI_MODEL to an available Gemini model.');
  const response = await ai.models.generateContent({
    model,
    contents: `Draft a concise 3-4 sentence executive audit summary based strictly on these verified snapshot numbers and findings:\n${JSON.stringify(safePayload, null, 2)}`,
    config: {
      abortSignal: AbortSignal.timeout(DRAFT_SUMMARY_TIMEOUT_MS),
      systemInstruction:
        'You are a performance marketing audit assistant. Only state numbers and finding IDs that appear verbatim in the provided JSON. Do not invent metrics or speculate beyond the evidence.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summaryText: {
            type: Type.STRING,
            description: 'Concise 3-4 sentence factual summary referencing exact metrics and finding IDs.',
          },
          citedFindingIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Finding IDs referenced in the summaryText.',
          },
        },
        required: ['summaryText', 'citedFindingIds'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty summary response.');
  }

  const parsed = JSON.parse(rawText) as { summaryText?: string; citedFindingIds?: string[] };
  const validFindingIds = new Set(report.snapshotFindings.map((f) => f.id));
  const cited = (parsed.citedFindingIds ?? []).filter((id) => validFindingIds.has(id));

  return {
    summaryText: (parsed.summaryText ?? '').trim(),
    citedFindingIds: cited,
    model,
  };
}
