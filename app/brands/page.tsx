import Link from "next/link";
import { ArrowUpRight, PlusCircle } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  WorkflowList,
  WorkflowMetaGrid,
  WorkflowMetaItem,
  WorkflowSnippet,
} from "@/components/workflow/workflow-list-card";
import { formatBusinessModel } from "@/lib/brands/constants";
import { formatDate, formatMoney, formatNullable } from "@/lib/brands/format";
import { getBrands } from "@/lib/brands/queries";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";

export const dynamic = "force-dynamic";

type BrandListItem = Awaited<ReturnType<typeof getBrands>>[number];

export default async function BrandsPage() {
  const [brands, { t, locale }] = await Promise.all([getBrands(), getI18n()]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Brands")}
        description={t("Manage client profiles, business context, metrics, imports, and audit history.")}
        tone="brands"
        actions={
          <Button asChild>
            <Link href="/brands/new">
              <PlusCircle className="me-2 h-4 w-4" aria-hidden="true" />
              {t("New brand")}
            </Link>
          </Button>
        }
      />

      {brands.length === 0 ? (
        <EmptyState
          icon={PlusCircle}
          title={t("No brands yet")}
          description={t("Add the first client or brand profile to begin the PMCAS workflow.")}
          actionLabel={t("Create brand")}
          actionHref="/brands/new"
          tone="brands"
        />
      ) : (
        <Card className="border-teal-300/80 bg-teal-50/80">
          <CardHeader className="gap-1">
            <CardTitle>{t("Client profiles")}</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">
              {t("Brands available for audit work: {count}", { count: brands.length })}
            </p>
          </CardHeader>
          <CardContent>
            <WorkflowList>
              {brands.map((brand) => (
                <BrandListCard key={brand.id} brand={brand} t={t} locale={locale} />
              ))}
            </WorkflowList>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function BrandListCard({
  brand,
  t,
  locale,
}: {
  brand: BrandListItem;
  t: Translate;
  locale: Locale;
}) {
  return (
    <article className="rounded-md border border-s-4 border-teal-300/80 border-s-teal-600 bg-teal-50/80 p-5 shadow-sm shadow-slate-950/5 transition-colors hover:border-teal-500/70 hover:bg-teal-100/65">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-4">
          <div className="space-y-2">
            <Link
              href={`/brands/${brand.id}`}
              className="block break-words text-base font-semibold leading-6 text-foreground hover:text-primary"
            >
              {brand.name}
            </Link>
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">{t(formatBusinessModel(brand.businessModel))}</Badge>
              <ContextBadge emptyLabel={t("Industry not set")} value={brand.industry} t={t} />
              <ContextBadge emptyLabel={t("Market not set")} value={brand.market} t={t} />
            </div>
          </div>

          <WorkflowMetaGrid className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <WorkflowMetaItem label={t("Monthly ad spend")}>
              {formatMoney(brand.monthlyAdSpend, locale)}
            </WorkflowMetaItem>
            <WorkflowMetaItem label={t("Monthly revenue")}>
              {formatMoney(brand.monthlyRevenue, locale)}
            </WorkflowMetaItem>
            <WorkflowMetaItem label="AOV">
              {formatMoney(brand.averageOrderValue, locale)}
            </WorkflowMetaItem>
            <WorkflowMetaItem label={t("Audits")}>{brand._count.audits}</WorkflowMetaItem>
            <WorkflowMetaItem label={t("Metrics")}>{brand._count.metrics}</WorkflowMetaItem>
            <WorkflowMetaItem label={t("Created")}>
              {formatDate(brand.createdAt, locale)}
            </WorkflowMetaItem>
          </WorkflowMetaGrid>

          <div className="rounded-md border border-border/70 bg-muted/25 p-3">
            <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
              {t("Main channels")}
            </p>
            <ChannelTags channels={brand.mainChannels} t={t} />
          </div>

          <WorkflowSnippet label={t("Main goal")}>
            {t(formatNullable(brand.mainGoal))}
          </WorkflowSnippet>
        </div>

        <Button asChild variant="outline" className="w-full shrink-0 sm:w-auto">
          <Link href={`/brands/${brand.id}`}>
            {t("Open profile")}
            <ArrowUpRight className="ms-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  );
}

function ContextBadge({
  emptyLabel,
  value,
  t,
}: {
  emptyLabel: string;
  value: string | null | undefined;
  t: Translate;
}) {
  const displayValue = value?.trim();

  return (
    <Badge variant={displayValue ? "outline" : "neutral"}>
      {displayValue ? t(displayValue) : emptyLabel}
    </Badge>
  );
}

function ChannelTags({ channels, t }: { channels: string[]; t: Translate }) {
  if (channels.length === 0) {
    return <p className="mt-1 text-sm text-muted-foreground">{t("No channels captured.")}</p>;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {channels.map((channel) => (
        <Badge key={channel} variant="neutral">
          {t(channel)}
        </Badge>
      ))}
    </div>
  );
}
