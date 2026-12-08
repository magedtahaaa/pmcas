"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { getI18n } from "@/lib/i18n/server";
import { createClientReportVersion } from "@/lib/reports/client-report-versions";

export type ApproveClientReportState = { ok?: boolean; message?: string };

function decodeHeader(value: string | null) {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Consultant approves the audit as it is now as the next client report version. Nothing is published yet. */
// Bound to the audit id and used with useActionState; the previous state is not needed.
export async function approveClientReport(auditId: string): Promise<ApproveClientReportState> {
  const { t, locale } = await getI18n();
  try {
    // Set by the unified server after it checks the session (stripped from incoming requests).
    const approvedByName = decodeHeader((await headers()).get("x-pmcas-user-name"));
    const created = await createClientReportVersion(auditId, { locale, approvedByName });
    if (!created) return { ok: false, message: t("Audit not found.") };
    revalidatePath(`/audits/${auditId}/report`);
    return { ok: true, message: t("Version {version} approved as {reference}. Preview it, then publish it to the client portal.", { version: created.version, reference: created.reference }) };
  } catch (error) {
    console.error(error);
    return { ok: false, message: t("Unable to approve the report right now. Try again.") };
  }
}
