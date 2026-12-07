"use client";

import { EmptyState } from "@/components/layout/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useI18n } from "@/lib/i18n/client";

export function ExperimentsTablePlaceholder() {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Experiment backlog")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Hypothesis")}</TableHead>
              <TableHead>{t("Primary metric")}</TableHead>
              <TableHead>{t("Impact")}</TableHead>
              <TableHead>{t("Confidence")}</TableHead>
              <TableHead>{t("Effort")}</TableHead>
              <TableHead>{t("Status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody />
        </Table>
        <EmptyState
          title={t("No experiments yet")}
          description={t(
            "Accepted recommendations can later be converted into prioritized experiments.",
          )}
        />
      </CardContent>
    </Card>
  );
}
