"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { PlusCircle } from "lucide-react";

import { createAuditForBrandAction } from "@/app/audits/actions";
import { Button } from "@/components/ui/button";
import { initialCreateAuditFormState } from "@/lib/audits/action-state";
import { useI18n } from "@/lib/i18n/client";

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  const { t } = useI18n();

  return (
    <Button type="submit" variant="outline" disabled={disabled || pending}>
      <PlusCircle className="me-2 h-4 w-4" aria-hidden="true" />
      {pending ? t("Creating audit...") : t("Start new audit")}
    </Button>
  );
}

export function StartAuditButton({
  brandId,
  disabled,
}: {
  brandId: string;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const action = createAuditForBrandAction.bind(null, brandId);
  const [state, formAction] = useActionState(action, initialCreateAuditFormState);

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <SubmitButton disabled={disabled} />
      </form>
      {state.message ? (
        <p className="max-w-xs text-sm leading-5 text-destructive">{t(state.message)}</p>
      ) : null}
    </div>
  );
}
