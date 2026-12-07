"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n/client";

export function BrandFoundationForm() {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Brand context")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="brand-name">{t("Brand name")}</Label>
              <Input id="brand-name" placeholder={t("Example: Acme Skincare")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">{t("Industry")}</Label>
              <Input id="industry" placeholder={t("Example: DTC beauty")} />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="primary-offer">{t("Primary offer")}</Label>
              <Input id="primary-offer" placeholder={t("Example: starter bundle")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="primary-channel">{t("Primary channel")}</Label>
              <Input id="primary-channel" placeholder={t("Example: Meta Ads")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="context">{t("Business context")}</Label>
            <Textarea
              id="context"
              placeholder={t("Capture current goals, known constraints, funnel notes, team context, and available data sources.")}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" disabled>
              {t("Save brand later")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
