import { auditComponentsAr } from "@/lib/i18n/ar/audit-components";
import { auditsAr } from "@/lib/i18n/ar/audits";
import { brandsAr } from "@/lib/i18n/ar/brands";
import { commonAr } from "@/lib/i18n/ar/common";
import { contentAr } from "@/lib/i18n/ar/content";
import { reportsAr } from "@/lib/i18n/ar/reports";
import { workflowAr } from "@/lib/i18n/ar/workflow";

/**
 * Saudi-dialect Arabic, keyed by the English source string.
 * Later spreads win: template/demo content, then the shared glossary, keep one wording per term.
 */
export const arDictionary: Record<string, string> = {
  ...brandsAr,
  ...auditsAr,
  ...auditComponentsAr,
  ...workflowAr,
  ...reportsAr,
  ...contentAr,
  ...commonAr,
};
