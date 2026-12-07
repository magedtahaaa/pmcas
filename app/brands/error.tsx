"use client";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";

export default function BrandsError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Brands")}
        description={t("Something blocked the brand workspace from loading.")}
        tone="brands"
      />

      <Card>
        <CardContent className="flex min-h-64 flex-col items-center justify-center text-center">
          <h2 className="text-base font-semibold">{t("Brands could not load")}</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {t("Check that the local database is running, then try again.")}
          </p>
          <Button type="button" className="mt-5" onClick={reset}>
            {t("Try again")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
