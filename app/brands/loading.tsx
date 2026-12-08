import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

export default async function BrandsLoading() {
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Brands")}
        description={t("Loading client profiles and business context.")}
        tone="brands"
      />

      <Card>
        <CardHeader>
          <CardTitle>{t("Client profiles")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-12 rounded-md bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
