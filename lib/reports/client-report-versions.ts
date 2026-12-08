import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import type { Locale } from "@/lib/i18n/config";
import { buildClientReportDocument, selectClientVisibleItems } from "@/lib/reports/client-document";
import { getAuditReport } from "@/lib/reports/queries";

/** Versions of an audit's client report, newest first. The document itself stays out of the list. */
export function listClientReportVersions(auditId: string) {
  return prisma.clientReport.findMany({
    where: { auditId },
    orderBy: { version: "desc" },
    select: {
      id: true, reference: true, version: true, status: true,
      approvedByName: true, approvedAt: true, publishedAt: true,
    },
  });
}

export type ClientReportVersionSummary = Awaited<ReturnType<typeof listClientReportVersions>>[number];

/** What approving now would hold back from the client, so the consultant sees it first. */
export async function getClientReportReadiness(auditId: string) {
  const audit = await getAuditReport(auditId);
  if (!audit) return null;
  const { heldBack, audit: visible } = selectClientVisibleItems(audit);
  const brand = await prisma.brand.findUnique({ where: { id: audit.brand.id }, select: { workbenchClientId: true } });
  return {
    ...heldBack,
    visibleFindings: visible.findings.length,
    linkedToClient: Boolean(brand?.workbenchClientId),
  };
}

function referenceFor(year: number, sequence: number) {
  return `CR-${year}-${String(sequence).padStart(4, "0")}`;
}

/**
 * Freezes the audit as the next client report version. The document is built from the audit as it is now;
 * later edits to the audit do not change it. Retries once if two approvals race for the same number.
 */
export async function createClientReportVersion(auditId: string, { locale, approvedByName }: { locale: Locale; approvedByName: string | null }) {
  const audit = await getAuditReport(auditId);
  if (!audit) return null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const issuedAt = new Date();
        const year = issuedAt.getUTCFullYear();
        const [latest, yearCount] = await Promise.all([
          tx.clientReport.findFirst({ where: { auditId }, orderBy: { version: "desc" }, select: { version: true } }),
          tx.clientReport.count({ where: { reference: { startsWith: `CR-${year}-` } } }),
        ]);
        const version = (latest?.version ?? 0) + 1;
        const reference = referenceFor(year, yearCount + 1);
        const document = buildClientReportDocument(audit, { locale, reference, version, issuedAt });
        return tx.clientReport.create({
          data: {
            reference, auditId, brandId: audit.brand.id, version, approvedByName,
            approvedAt: issuedAt, document: document as unknown as Prisma.InputJsonValue,
          },
          select: { id: true, reference: true, version: true },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && attempt < 2) continue;
      throw error;
    }
  }
  return null;
}
