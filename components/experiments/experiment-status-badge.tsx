"use client";

import { Badge } from "@/components/ui/badge";
import { formatAuditEnum } from "@/lib/audits/format";
import type { ExperimentStatusValue } from "@/lib/experiments/constants";
import { useI18n } from "@/lib/i18n/client";

const experimentStatusConfig = {
  BACKLOG: { variant: "neutral", label: "Backlog" },
  PLANNED: { variant: "warning", label: "Planned" },
  RUNNING: { variant: "default", label: "Running" },
  COMPLETED: { variant: "success", label: "Completed" },
  PAUSED: { variant: "secondary", label: "Paused" },
  REJECTED: { variant: "danger", label: "Rejected" },
} as const;

export function ExperimentStatusBadge({ status }: { status: ExperimentStatusValue | string }) {
  const { t } = useI18n();
  const config =
    status in experimentStatusConfig
      ? experimentStatusConfig[status as ExperimentStatusValue]
      : null;

  return (
    <Badge variant={config?.variant ?? "neutral"}>
      {t(config?.label ?? formatAuditEnum(status))}
    </Badge>
  );
}
