import { EmptyState } from "@/components/layout/empty-state";
import { getI18n } from "@/lib/i18n/server";

export default async function FindingNotFoundPage() {
  const { t } = await getI18n();

  return (
    <EmptyState
      title={t("Finding not found")}
      description={t("This finding may have been removed or the link may be incorrect.")}
      actionLabel={t("Back to findings")}
      actionHref="/findings"
      tone="findings"
    />
  );
}
