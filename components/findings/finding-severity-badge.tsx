"use client";

import { Badge } from "@/components/ui/badge";
import { formatAuditEnum } from "@/lib/audits/format";
import { useI18n } from "@/lib/i18n/client";

export function FindingSeverityBadge({ severity }: { severity: string }) {
  const { t } = useI18n();
  const variant =
    severity === "CRITICAL" ? "danger" : severity === "LOW" ? "neutral" : "warning";
  const className =
    severity === "HIGH" ? "border-copper-500/60 bg-copper-100 text-copper-950" : undefined;

  return (
    <Badge variant={variant} className={className}>
      {t(formatAuditEnum(severity))}
    </Badge>
  );
}
