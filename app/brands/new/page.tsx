import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { createBrandAction } from "@/app/brands/actions";
import { BrandForm } from "@/components/forms/brand-form";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NewBrandPage() {
  const { t } = await getI18n();

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("Create brand")}
        description={t("Capture the first layer of client context before data imports and audits.")}
        tone="brands"
        actions={
          <Button asChild variant="outline">
            <Link href="/brands">
              <ArrowLeft className="me-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              {t("Back to brands")}
            </Link>
          </Button>
        }
      />

      <BrandForm action={createBrandAction} submitLabel={t("Create brand")} />
    </div>
  );
}
