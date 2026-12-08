"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/client";

function getScoreVariant(value: number) {
  if (value >= 4) {
    return "success";
  }

  if (value === 3) {
    return "warning";
  }

  return "neutral";
}

export function ExperimentScoreBadge({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const { t } = useI18n();

  return (
    <Badge variant={getScoreVariant(value)}>
      {t(label)}: <bdi dir="ltr">{value}/5</bdi>
    </Badge>
  );
}
