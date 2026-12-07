"use client";

import { Badge } from "@/components/ui/badge";
import { formatAuditEnum } from "@/lib/audits/format";
import { useI18n } from "@/lib/i18n/client";

export function RecommendationPriorityBadge({ priority }: { priority: string }) {
  const { t } = useI18n();
  const variant =
    priority === "CRITICAL" ? "danger" : priority === "LOW" ? "neutral" : "warning";
  const className =
    priority === "HIGH" ? "border-copper-500/60 bg-copper-100 text-copper-950" : undefined;

  return (
    <Badge variant={variant} className={className}>
      {t(formatAuditEnum(priority))}
    </Badge>
  );
}
