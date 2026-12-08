// Add the Arabic consulting-audit demos (scripts/consulting-demo-content.ts) to brands linked to the
// sample clients. Non-destructive: only inserts; an audit whose id already exists is skipped, and
// nothing else in the database is changed or deleted. Run scripts/sync-clients-to-brands.ts first.
// Usage: node scripts/seed-consulting-demo.ts [--dry-run]
import pg from "pg";

import { workbenchClientIdCandidates } from "../lib/brands/workbench-link.ts";
import { calculatePriorityScore, deriveLegacyEase } from "../lib/prioritization/index.ts";
import {
  calculateAuditScoreFromRecords,
  getPersistedAuditScore,
  getRiskLevelFromScore,
  normalizeCriterionScore,
} from "../lib/scoring/index.ts";
import { CONSULTING_DEMO_AUDITS, type DemoAudit } from "./consulting-demo-content.ts";

try {
  process.loadEnvFile(new URL("../.env", import.meta.url));
} catch {
  // Environment may already be provided by the shell.
}

const TEMPLATE_ID = "pmcas-mvp-template-v1";
const dryRun = process.argv.includes("--dry-run");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

/** Fail before touching the database if the content is inconsistent. */
function validateDemoAudit(audit: DemoAudit, criteriaIds: Set<string>) {
  const problems: string[] = [];
  const responded = new Set(audit.responses.map((response) => response.criteriaId));
  for (const id of criteriaIds) if (!responded.has(id)) problems.push(`missing response for ${id}`);
  for (const id of responded) if (!criteriaIds.has(id)) problems.push(`unknown criterion ${id}`);
  if (responded.size !== audit.responses.length) problems.push("duplicate responses");
  const findingKeys = new Set(audit.findings.map((finding) => finding.key));
  const recommendationKeys = new Set(audit.recommendations.map((recommendation) => recommendation.key));
  const experimentKeys = new Set(audit.experiments.map((experiment) => experiment.key));
  for (const finding of audit.findings) if (!responded.has(finding.criteriaId)) problems.push(`finding ${finding.key} has no response`);
  for (const recommendation of audit.recommendations)
    if (!findingKeys.has(recommendation.findingKey)) problems.push(`recommendation ${recommendation.key} → unknown finding`);
  for (const experiment of audit.experiments)
    if (!recommendationKeys.has(experiment.recommendationKey)) problems.push(`experiment ${experiment.key} → unknown recommendation`);
  for (const item of audit.evidence) {
    if (item.criteriaId && !responded.has(item.criteriaId)) problems.push(`evidence ${item.key} → unknown criterion`);
    if (item.findingKey && !findingKeys.has(item.findingKey)) problems.push(`evidence ${item.key} → unknown finding`);
    if (item.recommendationKey && !recommendationKeys.has(item.recommendationKey)) problems.push(`evidence ${item.key} → unknown recommendation`);
    if (item.experimentKey && !experimentKeys.has(item.experimentKey)) problems.push(`evidence ${item.key} → unknown experiment`);
  }
  return problems;
}

const client = new pg.Client({ connectionString });
await client.connect();

try {
  const sections = await client.query<{ id: string; name: string; weight: number }>(
    'SELECT id, name, weight FROM "AuditSection" WHERE "templateId" = $1',
    [TEMPLATE_ID],
  );
  const criteria = await client.query<{ id: string; sectionId: string; weight: number }>(
    'SELECT c.id, c."sectionId", c.weight FROM "AuditCriteria" c JOIN "AuditSection" s ON s.id = c."sectionId" WHERE s."templateId" = $1',
    [TEMPLATE_ID],
  );
  if (criteria.rowCount === 0) throw new Error(`Audit template ${TEMPLATE_ID} was not found. Run the base seed first.`);
  const criteriaIds = new Set(criteria.rows.map((row) => row.id));
  const templateSections = sections.rows.map((section) => ({
    ...section,
    criteria: criteria.rows.filter((row) => row.sectionId === section.id).map((row) => ({ id: row.id, weight: row.weight })),
  }));

  for (const audit of CONSULTING_DEMO_AUDITS) {
    const problems = validateDemoAudit(audit, criteriaIds);
    if (problems.length) throw new Error(`${audit.auditId}: ${problems.join("; ")}`);
  }

  await client.query("BEGIN");

  for (const audit of CONSULTING_DEMO_AUDITS) {
    const existing = await client.query('SELECT 1 FROM "Audit" WHERE id = $1', [audit.auditId]);
    if (existing.rowCount) {
      console.log(`skip    ${audit.auditId} (already exists)`);
      continue;
    }
    const brand = await client.query<{ id: string }>(
      'SELECT id FROM "Brand" WHERE "workbenchClientId" = ANY($1::text[]) LIMIT 1',
      [workbenchClientIdCandidates(audit.workbenchClientId)],
    );
    if (!brand.rowCount) {
      console.log(`skip    ${audit.auditId} (no brand linked to ${audit.workbenchClientId}; run sync-clients-to-brands first)`);
      continue;
    }
    const brandId = brand.rows[0].id;
    const id = (kind: string, key: string) => `${audit.auditId}-${kind}-${key}`;
    const responseId = (criteriaId: string) => id("response", criteriaId.replace(/^criteria-/, ""));

    const score = getPersistedAuditScore(
      calculateAuditScoreFromRecords(
        templateSections,
        audit.responses.map((response) => ({ criteriaId: response.criteriaId, score0To5: response.score0To5, confidence: response.confidence })),
      ),
    );
    console.log(`create  ${audit.auditId} → ${brandId} (score ${score.overallScore?.toFixed(1)}, ${score.overallRisk}, ${score.overallConfidence})`);
    if (dryRun) continue;

    await client.query(
      `INSERT INTO "Audit" (id, "brandId", "templateId", title, "auditDate", "overallScore", "overallRisk", "overallConfidence", "scalingReadiness", summary, "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7::"RiskLevel", $8::"ConfidenceLevel", $9, $10, CURRENT_TIMESTAMP)`,
      [audit.auditId, brandId, TEMPLATE_ID, audit.title, audit.auditDate, score.overallScore, score.overallRisk,
        score.overallConfidence, audit.scalingReadiness, audit.summary],
    );

    for (const response of audit.responses) {
      const normalized = normalizeCriterionScore(response.score0To5);
      await client.query(
        `INSERT INTO "AuditResponse" (id, "auditId", "criteriaId", "score0To5", "normalizedScore", "riskLevel", confidence, notes, "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6::"RiskLevel", $7::"ConfidenceLevel", $8, CURRENT_TIMESTAMP)`,
        [responseId(response.criteriaId), audit.auditId, response.criteriaId, response.score0To5, normalized,
          getRiskLevelFromScore(normalized), response.confidence, response.notes],
      );
    }

    for (const finding of audit.findings) {
      await client.query(
        `INSERT INTO "Finding" (id, "auditId", "auditResponseId", "sectionKey", title, description, evidence, severity, confidence,
           "businessImpact", "relatedMetricName", "relatedMetricValue", status, "updatedAt")
         VALUES ($1, $2, $3, $4::"AuditSectionKey", $5, $6, $7, $8::"Severity", $9::"ConfidenceLevel", $10, $11, $12, $13::"FindingStatus", CURRENT_TIMESTAMP)`,
        [id("finding", finding.key), audit.auditId, responseId(finding.criteriaId), finding.sectionKey, finding.title,
          finding.description, finding.evidence, finding.severity, finding.confidence, finding.businessImpact,
          finding.relatedMetricName ?? null, finding.relatedMetricValue ?? null, finding.status],
      );
    }

    for (const recommendation of audit.recommendations) {
      await client.query(
        `INSERT INTO "Recommendation" (id, "auditId", "findingId", title, rationale, "expectedImpact", effort, priority,
           "suggestedOwner", confidence, status, "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::"Priority", $9::"SuggestedOwner", $10::"ConfidenceLevel", $11::"RecommendationStatus", CURRENT_TIMESTAMP)`,
        [id("recommendation", recommendation.key), audit.auditId, id("finding", recommendation.findingKey), recommendation.title,
          recommendation.rationale, recommendation.expectedImpact, recommendation.effort, recommendation.priority,
          recommendation.suggestedOwner, recommendation.confidence, recommendation.status],
      );
    }

    for (const experiment of audit.experiments) {
      await client.query(
        `INSERT INTO "Experiment" (id, "auditId", "recommendationId", "funnelStage", "problemObserved", evidence, hypothesis,
           "proposedChange", "primaryMetric", "secondaryMetric", impact, "confidenceScore", ease, effort, "priorityScore", owner,
           status, result, learning, "nextAction", deadline, "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::"SuggestedOwner", $17::"ExperimentStatus",
           $18, $19, $20, $21, CURRENT_TIMESTAMP)`,
        [id("experiment", experiment.key), audit.auditId, id("recommendation", experiment.recommendationKey), experiment.funnelStage,
          experiment.problemObserved, experiment.evidence, experiment.hypothesis, experiment.proposedChange, experiment.primaryMetric,
          experiment.secondaryMetric ?? null, experiment.impact, experiment.confidenceScore, deriveLegacyEase(experiment.effort),
          experiment.effort,
          calculatePriorityScore({ impact: experiment.impact, confidence: experiment.confidenceScore, effort: experiment.effort }),
          experiment.owner, experiment.status, experiment.result ?? null, experiment.learning ?? null, experiment.nextAction ?? null,
          experiment.deadline ?? null],
      );
    }

    for (const item of audit.evidence) {
      await client.query(
        `INSERT INTO "EvidenceItem" (id, "auditId", "auditResponseId", "findingId", "recommendationId", "experimentId", title,
           description, source, "metricName", "metricValue", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)`,
        [id("evidence", item.key), audit.auditId, item.criteriaId ? responseId(item.criteriaId) : null,
          item.findingKey ? id("finding", item.findingKey) : null,
          item.recommendationKey ? id("recommendation", item.recommendationKey) : null,
          item.experimentKey ? id("experiment", item.experimentKey) : null,
          item.title, item.description, item.source, item.metricName ?? null, item.metricValue ?? null],
      );
    }
  }

  await client.query(dryRun ? "ROLLBACK" : "COMMIT");
  console.log(dryRun ? "Dry run: nothing was written." : "Consulting demo audits are in place.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => undefined);
  throw error;
} finally {
  await client.end();
}
