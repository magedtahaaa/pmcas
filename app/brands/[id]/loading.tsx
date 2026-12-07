import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";

export default async function BrandProfileLoading() {
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Brand profile")}
        title={t("Loading brand")}
        description={t("Loading business context, metrics, and audit history.")}
        tone="brands"
      />

      <section className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle>{t("Loading")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 rounded-md bg-muted" />
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
