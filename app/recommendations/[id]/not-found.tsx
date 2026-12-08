import { EmptyState } from "@/components/layout/empty-state";
import { getI18n } from "@/lib/i18n/server";

export default async function RecommendationNotFoundPage() {
  const { t } = await getI18n();

  return (
    <EmptyState
      title={t("Recommendation not found")}
      description={t("This recommendation may have been removed or the link may be incorrect.")}
      actionLabel={t("Back to recommendations")}
      actionHref="/recommendations"
      tone="recommendations"
    />
  );
}
