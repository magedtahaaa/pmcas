import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function BrandNotFound() {
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Brand profile")}
        title={t("Brand not found")}
        description={t("The requested brand profile does not exist in the local PMCAS database.")}
        tone="brands"
        actions={
          <Button asChild variant="outline">
            <Link href="/brands">{t("Back to brands")}</Link>
          </Button>
        }
      />

      <EmptyState
        title={t("No matching brand")}
        description={t("Return to the brand list and open an existing client profile.")}
        actionLabel={t("View brands")}
        actionHref="/brands"
        tone="brands"
      />
    </div>
  );
}
