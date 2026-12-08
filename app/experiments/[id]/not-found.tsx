import { EmptyState } from "@/components/layout/empty-state";
import { getI18n } from "@/lib/i18n/server";

export default async function ExperimentNotFound() {
  const { t } = await getI18n();

  return (
    <EmptyState
      title={t("Experiment not found")}
      description={t(
        "This experiment could not be found. It may have been removed or the link may be incorrect.",
      )}
      actionLabel={t("Back to experiments")}
      actionHref="/experiments"
      tone="experiments"
    />
  );
}
