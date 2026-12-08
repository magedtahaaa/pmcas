"use client";

import { EmptyState } from "@/components/layout/empty-state";
import { StatusBadge } from "@/components/layout/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useI18n } from "@/lib/i18n/client";

export function FindingsTablePlaceholder() {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Findings table")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Finding")}</TableHead>
              <TableHead>{t("Section")}</TableHead>
              <TableHead>{t("Severity")}</TableHead>
              <TableHead>{t("Confidence")}</TableHead>
              <TableHead>{t("Status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody />
        </Table>
        <EmptyState
          title={t("No findings yet")}
          description={t(
            "Draft findings will appear here after audit criteria and evidence capture are implemented.",
          )}
        />
        <div className="sr-only">
          <StatusBadge status="draft" />
        </div>
      </CardContent>
    </Card>
  );
}
