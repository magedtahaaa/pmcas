"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, Send, Undo2 } from "lucide-react";

import { approveClientReport, type ApproveClientReportState } from "@/app/audits/[id]/report/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";

export type ClientReportVersionView = {
  id: string;
  reference: string;
  version: number;
  status: "APPROVED" | "PUBLISHED" | "WITHDRAWN";
  approvedByName: string | null;
  approvedOn: string;
  publishedOn: string | null;
};

const STATUS_BADGE = {
  APPROVED: { label: "Approved, not published", variant: "warning" },
  PUBLISHED: { label: "Published to client", variant: "success" },
  WITHDRAWN: { label: "Withdrawn", variant: "neutral" },
} as const;

function ApproveButton() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <CheckCircle2 className="me-2 h-4 w-4" aria-hidden="true" />
      {pending ? t("Approving…") : t("Approve a version for the client")}
    </Button>
  );
}

/**
 * Consultant controls for the client report: approve a frozen version, preview it as the client sees it,
 * then publish it to the linked client's portal (or withdraw it). Publishing is checked by the server.
 */
export function ClientReportDelivery({
  auditId,
  versions,
  readiness,
}: {
  auditId: string;
  versions: ClientReportVersionView[];
  readiness: { draftFindings: number; draftRecommendations: number; visibleFindings: number; linkedToClient: boolean };
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, formAction] = useActionState<ApproveClientReportState, FormData>(
    approveClientReport.bind(null, auditId),
    {},
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [router, state]);

  async function setPublished(id: string, published: boolean) {
    setBusy(id);
    setError(null);
    try {
      const response = await fetch(`/api/consulting-reports/${encodeURIComponent(id)}/publication`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(t(body?.error?.message ?? "Unable to update publication right now."));
        return;
      }
      router.refresh();
    } catch {
      setError(t("Unable to update publication right now."));
    } finally {
      setBusy(null);
    }
  }

  const held = readiness.draftFindings + readiness.draftRecommendations;

  return (
    <Card>
      <CardHeader className="space-y-2">
        <CardTitle>{t("Client delivery")}</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          {t("Approving freezes the report as it is now. The client sees only a published version, in their portal, with your workspace's report branding.")}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {held > 0 ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {t("{findings} draft finding(s) and {recommendations} draft recommendation(s) will not appear in the client report until you accept them.", {
              findings: readiness.draftFindings,
              recommendations: readiness.draftRecommendations,
            })}
          </p>
        ) : null}
        {!readiness.linkedToClient ? (
          <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            {t("This brand is not linked to a client yet, so a version can be approved and previewed but not published to a portal.")}
          </p>
        ) : null}

        <form action={formAction} className="flex flex-wrap items-center gap-3">
          <ApproveButton />
          {state.message ? (
            <p role="status" className={state.ok ? "text-sm text-emerald-700" : "text-sm text-red-700"}>{state.message}</p>
          ) : null}
        </form>
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}

        {versions.length === 0 ? (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            {t("No version approved yet. The client sees nothing until you approve and publish one.")}
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {versions.map((version) => {
              const badge = STATUS_BADGE[version.status];
              return (
                <li key={version.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong><bdi>{version.reference}</bdi></strong>
                      <Badge variant="outline">{t("Version {version}", { version: version.version })}</Badge>
                      <Badge variant={badge.variant}>{t(badge.label)}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("Approved {date} by {name}", { date: version.approvedOn, name: version.approvedByName ?? t("Not set") })}
                      {version.publishedOn ? ` · ${t("Published {date}", { date: version.publishedOn })}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <a href={`/report-view/consulting/${encodeURIComponent(version.id)}`} target="_blank" rel="noopener">
                        <Eye className="me-2 h-4 w-4" aria-hidden="true" />
                        {t("Preview as the client sees it")}
                      </a>
                    </Button>
                    {version.status === "PUBLISHED" ? (
                      <Button variant="outline" size="sm" disabled={busy === version.id} onClick={() => setPublished(version.id, false)}>
                        <Undo2 className="me-2 h-4 w-4" aria-hidden="true" />
                        {t("Withdraw from portal")}
                      </Button>
                    ) : (
                      <Button size="sm" disabled={busy === version.id || !readiness.linkedToClient} onClick={() => setPublished(version.id, true)}>
                        <Send className="me-2 h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                        {t("Publish to client portal")}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
