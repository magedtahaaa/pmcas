"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/client";
import type { ConfidenceLevel } from "@/types/audit";

const confidenceConfig = {
  low: { label: "Low confidence", variant: "neutral" },
  medium: { label: "Medium confidence", variant: "warning" },
  high: { label: "High confidence", variant: "success" },
} as const;

export function ConfidenceBadge({ confidence }: { confidence: ConfidenceLevel }) {
  const { t } = useI18n();
  const config = confidenceConfig[confidence];

  return <Badge variant={config.variant}>{t(config.label)}</Badge>;
}
