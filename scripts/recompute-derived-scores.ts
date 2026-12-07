// Recalculate stored values derived from other columns, so existing rows match current rules:
//   - Audit.overallScore / overallRisk / overallConfidence from the audit's responses
//   - Experiment.priorityScore = Impact + Confidence − Effort
// Only those columns are updated; nothing is deleted. Safe to run repeatedly.
// Usage: node scripts/recompute-derived-scores.ts [--dry-run]
import pg from "pg";
import { calculateAuditScoreFromRecords, getPersistedAuditScore, type ScoringConfidenceLevel } from "../lib/scoring/index.ts";
import { calculatePriorityScore } from "../lib/prioritization/index.ts";

try {
  process.loadEnvFile(new URL("../.env", import.meta.url));
} catch {
  // Environment may already be provided by the shell.
}

const dryRun = process.argv.includes("--dry-run");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const client = new pg.Client({ connectionString });
await client.connect();

try {
  await client.query("BEGIN");

  const audits = await client.query<{ id: string; templateId: string; overallScore: number | null; overallRisk: string | null; overallConfidence: string }>(
    'SELECT id, "templateId", "overallScore", "overallRisk", "overallConfidence" FROM "Audit" FOR UPDATE',
  );
  const sections = await client.query<{ id: string; templateId: string; name: string; weight: number }>(
    'SELECT id, "templateId", name, weight FROM "AuditSection"',
  );
  const criteria = await client.query<{ id: string; sectionId: string; weight: number }>(
    'SELECT id, "sectionId", weight FROM "AuditCriteria"',
  );
  const responses = await client.query<{ auditId: string; criteriaId: string; score0To5: number; confidence: ScoringConfidenceLevel }>(
    'SELECT "auditId", "criteriaId", "score0To5", confidence FROM "AuditResponse"',
  );

  let auditUpdates = 0;
  for (const audit of audits.rows) {
    const templateSections = sections.rows
      .filter((section) => section.templateId === audit.templateId)
      .map((section) => ({
        ...section,
        criteria: criteria.rows.filter((criterion) => criterion.sectionId === section.id),
      }));
    const next = getPersistedAuditScore(
      calculateAuditScoreFromRecords(templateSections, responses.rows.filter((response) => response.auditId === audit.id)),
    );
    const unchanged = next.overallScore === audit.overallScore && next.overallRisk === audit.overallRisk &&
      next.overallConfidence === audit.overallConfidence;
    if (unchanged) continue;
    auditUpdates += 1;
    console.log(`Audit ${audit.id}: score ${audit.overallScore ?? "—"} → ${next.overallScore ?? "—"}, risk ${audit.overallRisk ?? "—"} → ${next.overallRisk ?? "—"}, confidence ${audit.overallConfidence} → ${next.overallConfidence}`);
    if (!dryRun) {
      await client.query(
        'UPDATE "Audit" SET "overallScore" = $2, "overallRisk" = $3, "overallConfidence" = $4 WHERE id = $1',
        [audit.id, next.overallScore, next.overallRisk, next.overallConfidence],
      );
    }
  }

  const experiments = await client.query<{ id: string; impact: number; confidenceScore: number; effort: number; priorityScore: number }>(
    'SELECT id, impact, "confidenceScore", effort, "priorityScore" FROM "Experiment" FOR UPDATE',
  );
  let experimentUpdates = 0;
  for (const experiment of experiments.rows) {
    const next = calculatePriorityScore({ impact: experiment.impact, confidence: experiment.confidenceScore, effort: experiment.effort });
    if (next === experiment.priorityScore) continue;
    experimentUpdates += 1;
    console.log(`Experiment ${experiment.id}: priority ${experiment.priorityScore} → ${next}`);
    if (!dryRun) {
      await client.query('UPDATE "Experiment" SET "priorityScore" = $2 WHERE id = $1', [experiment.id, next]);
    }
  }

  await client.query(dryRun ? "ROLLBACK" : "COMMIT");
  console.log(`${dryRun ? "Dry run: would update" : "Updated"} ${auditUpdates} audit(s) and ${experimentUpdates} experiment(s).`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
