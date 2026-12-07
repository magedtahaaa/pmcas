import Link from "next/link";
import { ArrowDownToLine, Clock, FileSpreadsheet } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/layout/status-badge";
import { formatAuditEnum } from "@/lib/audits/format";
import { formatDate } from "@/lib/brands/format";
import {
  AUDIT_CSV_EXPORT_DEFINITIONS,
  AUDIT_XLSX_REPORT_DEFINITIONS,
  DEFAULT_WORKBOOK_FORMATTING_RULES,
  FULL_AUDIT_WORKBOOK_DEFINITION,
  FULL_AUDIT_WORKBOOK_DOWNLOAD_TYPE,
  getExportCenterData,
} from "@/lib/export";
import { getI18n } from "@/lib/i18n/server";
import { withBasePath } from "@/lib/routing";

export const dynamic = "force-dynamic";

export default async function ExportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const selectedAuditId = getSingleParam(params.auditId);
  const [{ audits, selectedAudit, exportHistory }, { t, locale, intl }] = await Promise.all([
    getExportCenterData(selectedAuditId),
    getI18n(),
  ]);
  const formatDateTime = (value: Date) =>
    new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" }).format(value);
  const latestExportByType = new Map(
    exportHistory.map((exportRecord) => [exportRecord.exportType, exportRecord]),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Exports")}
        description={t("Download the default professional audit workbook, or use raw CSV datasets for analysis and external processing.")}
        tone="exports"
      />

      {audits.length > 0 ? (
        <>
          <Card className="border-teal-300/85 bg-teal-50/80">
            <CardHeader>
              <CardTitle>{t("Selected audit")}</CardTitle>
              <CardDescription>
                {t("Choose which audit should be used for workbook and CSV downloads.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={withBasePath("/exports")} className="flex flex-col gap-3 lg:flex-row lg:items-end">
                <label className="min-w-0 flex-1 space-y-2">
                  <span className="text-sm font-medium text-foreground">{t("Audit")}</span>
                  <select
                    name="auditId"
                    defaultValue={selectedAudit?.id ?? ""}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pe-10 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {audits.map((audit) => (
                      <option key={audit.id} value={audit.id}>
                        {[t(audit.title), audit.brand.name, formatDate(audit.auditDate, locale), t("Draft")].join(" - ")}
                      </option>
                    ))}
                  </select>
                </label>
                <Button type="submit" className="w-full lg:w-auto">
                  {t("Use audit")}
                </Button>
              </form>

              {selectedAudit ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="neutral">{selectedAudit.brand.name}</Badge>
                  <Badge variant="outline">{formatDate(selectedAudit.auditDate, locale)}</Badge>
                  <StatusBadge status="draft" />
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-s-8 border-s-teal-700 border-teal-300/90 bg-teal-50/85 shadow-sm shadow-teal-900/10">
            <CardHeader className="gap-2">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-xl">{t(FULL_AUDIT_WORKBOOK_DEFINITION.name)}</CardTitle>
                    <Badge variant="success">{t("Recommended")}</Badge>
                    <Badge variant="default">{t("Default export")}</Badge>
                    <Badge variant="outline">{t("Formatted XLSX")}</Badge>
                    <Badge variant="neutral">{t("Multiple sheets")}</Badge>
                  </div>
                  <CardDescription className="max-w-4xl">
                    {t(FULL_AUDIT_WORKBOOK_DEFINITION.description)}
                  </CardDescription>
                </div>
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-teal-300 bg-teal-100 text-teal-900"
                  aria-hidden="true"
                >
                  ⬇️
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="space-y-3 rounded-md border border-teal-300/85 bg-background/90 p-4">
                <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                  {t("Best for audit review and sharing")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Summary", "Sections", "Findings", "Recommendations", "Experiments"].map(
                    (sheetName) => (
                      <Badge key={sheetName} variant="neutral">
                        {t("{sheet} sheet", { sheet: t(sheetName) })}
                      </Badge>
                    ),
                  )}
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {t("The workbook is the primary PMCAS export deliverable: one formatted file with multiple sheets, report metadata blocks, readable sections, filters, frozen table headers, and wrapped long text for internal or client-facing review.")}
                </p>
                <div className="space-y-2 border-t border-teal-100 pt-3">
                  <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                    {t("Default workbook formatting")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_WORKBOOK_FORMATTING_RULES.slice(0, 8).map((rule) => (
                      <Badge key={rule} variant="outline">
                        {t(rule)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  {t("Workbook and individual XLSX downloads are not added to CSV export history because the current database enum does not include dedicated workbook export types.")}
                </p>
              </div>

              {selectedAudit ? (
                <Button asChild size="lg" className="w-full justify-start lg:w-auto">
                  <Link
                    prefetch={false}
                    href={`/exports/download?auditId=${encodeURIComponent(
                      selectedAudit.id,
                    )}&type=${FULL_AUDIT_WORKBOOK_DOWNLOAD_TYPE}`}
                  >
                    <ArrowDownToLine className="me-2 h-4 w-4" aria-hidden="true" />
                    {t("Download Full Audit Workbook")}
                  </Link>
                </Button>
              ) : (
                <Button type="button" disabled size="lg" className="w-full justify-start lg:w-auto">
                  {t("Download Full Audit Workbook")}
                </Button>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t("Individual Formatted Reports")}</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {t("Download a single formatted Excel report for a specific audit area. Best when you only need one part of the audit in a professional readable format.")}
              </p>
            </div>
            <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {AUDIT_XLSX_REPORT_DEFINITIONS.map((definition) => (
                <Card
                  key={definition.downloadType}
                  className="border-s-4 border-s-teal-700 border-teal-300/85 bg-teal-50/80"
                >
                  <CardHeader className="gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle>{t(definition.name)}</CardTitle>
                        <CardDescription>{t(definition.description)}</CardDescription>
                      </div>
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-teal-300 bg-teal-100 text-teal-900"
                        aria-hidden="true"
                      >
                        ⬇️
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 rounded-md border border-teal-300/85 bg-background/90 p-3">
                      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                        {t("Includes")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {definition.includes.map((item) => (
                          <Badge key={item} variant="neutral">
                            {t(item)}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-md border border-teal-300/85 bg-background/90 p-3">
                      <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                        {t("Format")}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {t("Metadata block, frozen table headers, centered content, borders, readable dates, wrapped long text, and semantic status styling.")}
                      </p>
                    </div>

                    {selectedAudit ? (
                      <Button asChild className="w-full justify-start">
                        <Link
                          prefetch={false}
                          href={`/exports/download?auditId=${encodeURIComponent(
                            selectedAudit.id,
                          )}&type=${definition.downloadType}`}
                        >
                          <ArrowDownToLine className="me-2 h-4 w-4" aria-hidden="true" />
                          {t("Download XLSX")}
                        </Link>
                      </Button>
                    ) : (
                      <Button type="button" disabled className="w-full justify-start">
                        {t("Download XLSX")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </section>
          </div>

          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t("Raw CSV Exports")}</h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {t("Use CSV exports when you need raw datasets for analysis, import, or external processing. Each CSV downloads one dataset without workbook formatting.")}
              </p>
            </div>
            <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {AUDIT_CSV_EXPORT_DEFINITIONS.map((definition) => {
                const latestExport = latestExportByType.get(definition.type);

                return (
                  <Card
                    key={definition.type}
                    className="border-border/80 bg-background"
                  >
                    <CardHeader className="gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <CardTitle>{t(definition.name)}</CardTitle>
                          <CardDescription>{t(definition.description)}</CardDescription>
                        </div>
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-slate-900"
                          aria-hidden="true"
                        >
                          ⬇️
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2 rounded-md border border-border/80 bg-muted/10 p-3">
                        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                          {t("Includes")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {definition.includes.map((item) => (
                            <Badge key={item} variant="neutral">
                              {t(item)}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-md border border-border/80 bg-background/80 p-3">
                        <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                          {t("Last export")}
                        </p>
                        {latestExport ? (
                          <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {formatDateTime(latestExport.exportedAt)} ·{" "}
                            {t("{count} rows", { count: latestExport.rowCount })}
                          </p>
                        ) : (
                          <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {t("Not exported yet for this audit.")}
                          </p>
                        )}
                      </div>

                      {selectedAudit ? (
                        <Button asChild variant="outline" className="w-full justify-start">
                          <Link
                            prefetch={false}
                            href={`/exports/download?auditId=${encodeURIComponent(
                              selectedAudit.id,
                            )}&type=${definition.type}`}
                          >
                            <ArrowDownToLine className="me-2 h-4 w-4" aria-hidden="true" />
                            {t("Download CSV")}
                          </Link>
                        </Button>
                      ) : (
                        <Button type="button" disabled variant="outline" className="w-full justify-start">
                          {t("Download CSV")}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </section>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t("Export history")}</CardTitle>
              <CardDescription>
                {t("Recent CSV files generated for the selected audit.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {exportHistory.length > 0 ? (
                <div className="space-y-3">
                  {exportHistory.map((exportRecord) => (
                    <div
                      key={exportRecord.id}
                      className="flex flex-col gap-3 rounded-md border border-border/80 bg-muted/10 p-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="break-words text-sm font-medium">
                          <bdi>{exportRecord.fileName}</bdi>
                        </p>
                        <p className="text-xs leading-5 text-muted-foreground">
                          {t(formatAuditEnum(exportRecord.exportType))} ·{" "}
                          {t("{count} rows", { count: exportRecord.rowCount })}
                        </p>
                      </div>
                      <Badge variant="neutral" className="shrink-0">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateTime(exportRecord.exportedAt)}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-40 flex-col items-center justify-center rounded-md border border-dashed bg-muted/10 p-6 text-center">
                  <FileSpreadsheet className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-medium">{t("No CSV exports for this audit yet")}</p>
                  <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
                    {t("Download any export above to create a basic export history record.")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <EmptyState
          title={t("No audits available for export")}
          description={t("Create a brand audit before downloading PMCAS CSV outputs.")}
          actionLabel={t("Go to brands")}
          actionHref="/brands"
          tone="exports"
        />
      )}
    </div>
  );
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
