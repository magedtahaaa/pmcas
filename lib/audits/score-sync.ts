import { prisma } from "@/lib/db/prisma";
import { calculateAuditScoreFromRecords, getPersistedAuditScore } from "@/lib/scoring";

/**
 * Recalculate an audit's scores from its current responses and store them on the Audit row,
 * so list views (dashboard, brand profile, audit list) show the same score as the audit page.
 */
export async function syncAuditScore(auditId: string) {
  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    select: {
      template: {
        select: {
          sections: {
            select: {
              id: true,
              name: true,
              weight: true,
              criteria: { select: { id: true, weight: true } },
            },
          },
        },
      },
      responses: { select: { criteriaId: true, score0To5: true, confidence: true } },
    },
  });

  if (!audit) return null;

  const persisted = getPersistedAuditScore(
    calculateAuditScoreFromRecords(audit.template.sections, audit.responses),
  );

  await prisma.audit.update({ where: { id: auditId }, data: persisted, select: { id: true } });

  return persisted;
}
