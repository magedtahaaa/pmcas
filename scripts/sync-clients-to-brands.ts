// Create a consulting brand for every client in the client-performance workspace that has none yet,
// and link the two through Brand.workbenchClientId.
//   - Only inserts. Existing brands, audits and Workbench data are never changed or deleted.
//   - Safe to run repeatedly: clients that already have a linked brand are skipped.
// Usage: node scripts/sync-clients-to-brands.ts [--namespace local-v1] [--dry-run]
import pg from "pg";

import { workbenchClientIdCandidates } from "../lib/brands/workbench-link.ts";

try {
  process.loadEnvFile(new URL("../.env", import.meta.url));
} catch {
  // Environment may already be provided by the shell.
}

type WorkbenchClient = { id: string; name: string; active?: boolean };
type CampaignFact = { clientId: string; date: string; spend?: number };
type SourceAccount = { clientId: string; provider?: string; mode?: string };

type BrandProfile = {
  industry: string;
  businessModel: "ECOMMERCE" | "LEAD_GENERATION" | "MARKETPLACE" | "SAAS" | "SERVICE" | "OTHER";
  mainGoal: string;
};

// Business context for the synthetic Saudi sample clients (keys follow the sample-client id convention).
const SAMPLE_PROFILES: Record<string, BrandProfile> = {
  velox: {
    industry: "التجزئة الإلكترونية — مستلزمات رياضية",
    businessModel: "ECOMMERCE",
    mainGoal: "رفع مبيعات المتجر الإلكتروني بعد ضبط تتبّع التحويلات",
  },
  lumen: {
    industry: "الرعاية الصحية — عيادات أسنان",
    businessModel: "SERVICE",
    mainGoal: "زيادة المواعيد المؤكدة من الإعلانات وتقليل الحجوزات الملغاة",
  },
  nakhla: {
    industry: "الأغذية — حلويات وتمور",
    businessModel: "ECOMMERCE",
    mainGoal: "زيادة الطلبات في المواسم والمناسبات بتكلفة استحواذ ثابتة",
  },
  rayhan: {
    industry: "التجزئة — عطور",
    businessModel: "ECOMMERCE",
    mainGoal: "رفع متوسط قيمة الطلب وتكرار الشراء",
  },
  itqan: {
    industry: "التعليم والتدريب",
    businessModel: "LEAD_GENERATION",
    mainGoal: "زيادة التسجيلات المدفوعة في الدورات",
  },
  naqaa: {
    industry: "الخدمات المنزلية — تنظيف",
    businessModel: "SERVICE",
    mainGoal: "زيادة الحجوزات عبر WhatsApp والموقع",
  },
};

const PROVIDER_CHANNELS: Record<string, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta",
  meta: "Meta",
  tiktok_ads: "TikTok",
  tiktok: "TikTok",
  snapchat_ads: "Snapchat",
  snapchat: "Snapchat",
};

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const namespaceIndex = args.indexOf("--namespace");
const namespace = namespaceIndex >= 0 ? args[namespaceIndex + 1] : "local-v1";
if (!namespace) throw new Error("--namespace needs a value.");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const asList = <T>(value: unknown): T[] => (Array.isArray(value) ? value : Object.values(value ?? {})) as T[];

function sampleKey(clientId: string) {
  const match = clientId.match(/^(?:sample-)?client-(.+)$/);
  return match ? match[1] : null;
}

function monthlySpend(facts: CampaignFact[]) {
  const days = new Set(facts.map((fact) => fact.date));
  if (days.size === 0) return null;
  const total = facts.reduce((sum, fact) => sum + Number(fact.spend ?? 0), 0);
  return Math.round((total / days.size) * 30);
}

const client = new pg.Client({ connectionString });
await client.connect();

try {
  const stateResult = await client.query<{ state: { data?: Record<string, unknown> } }>(
    'SELECT state FROM "WorkbenchState" WHERE id = $1',
    [namespace],
  );
  const data = stateResult.rows[0]?.state?.data;
  if (!data) throw new Error(`Workbench namespace "${namespace}" was not found.`);

  const clients = asList<WorkbenchClient>(data.clients).filter((entry) => entry.active !== false);
  const facts = asList<CampaignFact>(data.campaignFacts);
  const accounts = asList<SourceAccount>(data.sourceAccounts);

  await client.query("BEGIN");
  let created = 0;

  for (const entry of clients) {
    const linked = await client.query('SELECT id FROM "Brand" WHERE "workbenchClientId" = ANY($1::text[]) LIMIT 1', [
      workbenchClientIdCandidates(entry.id),
    ]);
    if (linked.rowCount) {
      console.log(`skip    ${entry.id} (already linked to ${linked.rows[0].id})`);
      continue;
    }

    const key = sampleKey(entry.id);
    const profile = key ? SAMPLE_PROFILES[key] : undefined;
    const channels = [
      ...new Set(
        accounts
          .filter((account) => account.clientId === entry.id && account.mode === "campaign_media")
          .map((account) => PROVIDER_CHANNELS[account.provider ?? ""])
          .filter((channel): channel is string => Boolean(channel)),
      ),
    ];
    const spend = monthlySpend(facts.filter((fact) => fact.clientId === entry.id));

    const brandId = `brand-${entry.id}`;
    console.log(`create  ${brandId} ← ${entry.id} (${entry.name})`);
    created += 1;
    if (dryRun) continue;

    await client.query(
      `INSERT INTO "Brand" (id, name, industry, market, "businessModel", "monthlyAdSpend", "mainChannels", "mainGoal", notes, "workbenchClientId", "updatedAt")
       VALUES ($1, $2, $3, 'Saudi Arabia', $4::"BusinessModel", $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
       ON CONFLICT ("workbenchClientId") DO NOTHING`,
      [
        brandId,
        entry.name,
        profile?.industry ?? null,
        profile?.businessModel ?? "OTHER",
        spend,
        channels,
        profile?.mainGoal ?? null,
        "أُنشئت من ملف العميل في أداء العميل. الإنفاق الشهري تقديري من بيانات الحملات المستوردة.",
        entry.id,
      ],
    );
  }

  await client.query(dryRun ? "ROLLBACK" : "COMMIT");
  console.log(`${dryRun ? "Would create" : "Created"} ${created} brand(s) for namespace ${namespace}.`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => undefined);
  throw error;
} finally {
  await client.end();
}
