import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { createBrandAction } from "@/app/brands/actions";
import { BrandForm } from "@/components/forms/brand-form";
import { getClientToLink } from "@/lib/brands/linked-client";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NewBrandPage() {
  const { t } = await getI18n();
  const client = await getClientToLink();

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

      {client ? (
        <p className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm" role="status">
          {t("This brand will be linked to the client {name} in client performance.", { name: client.name })}
        </p>
      ) : null}

      <BrandForm
        action={createBrandAction}
        submitLabel={t("Create brand")}
        defaultValues={
          client
            ? { name: client.name, market: client.currency === "SAR" ? t("Saudi Arabia") : null, mainChannels: client.channels }
            : undefined
        }
      />
    </div>
  );
}
