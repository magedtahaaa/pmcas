import { evaluateAuditRules, reconcileFindingsFromRun } from '../shared/auditEngine.ts';
import type {
  AuditRun, Campaign, CampaignDailyFact, Client, ConversionDailyFact, ConversionDefinition, DatasetRevision,
  Finding, ProviderType, RuleConfig, SourceAccount,
} from '../shared/types.ts';

/**
 * Extra synthetic Saudi clients for the demo workspace. Each client gets two weeks of daily
 * campaign and conversion facts (Nov 01–14, Asia/Riyadh, SAR), an audit run for Nov 08–14 and
 * the findings that run produces. The scenarios are chosen so the demo shows different states:
 * a healthy account, spend without conversions, rising acquisition cost and missing days.
 */

interface CampaignSpec {
  code: string;
  name: string;
  account: 'a' | 'b';
  spend: number;
  clicks: number;
  impressions: number;
  /** Platform conversions per day in week 1 and week 2. */
  platform: [number, number];
  /** Independent (store / CRM) conversions per day in week 1 and week 2. */
  independent: [number, number];
  value: number;
  /** Last day (1-14) with campaign data; later days are missing from the import. */
  lastDay?: number;
}

interface ClientSpec {
  key: string;
  name: string;
  kind: 'commercial' | 'service';
  media: Array<{ slot: 'a' | 'b'; provider: ProviderType; external: string; label: string }>;
  independent: { provider: ProviderType; external: string; label: string };
  platformName: string;
  independentName: string;
  campaigns: CampaignSpec[];
  analystNote?: string;
}

const SPECS: ClientSpec[] = [
  {
    key: 'nakhla', name: 'حلويات نخلة', kind: 'commercial',
    media: [
      { slot: 'a', provider: 'snapchat_ads', external: 'snap_55120871', label: 'Snapchat Ads · نخلة' },
      { slot: 'b', provider: 'tiktok_ads', external: 'tt_7781204', label: 'TikTok Ads · نخلة' },
    ],
    independent: { provider: 'backend_orders', external: 'salla_nakhla_orders', label: 'متجر سلة · طلبات نخلة' },
    platformName: 'طلب في المنصة (نقرة 7 أيام · تاريخ النقر)',
    independentName: 'طلب مدفوع في سلة (نقرة 7 أيام · تاريخ النقر)',
    campaigns: [
      { code: 'NKH-11', name: 'سناب — بوكسات القهوة', account: 'a', spend: 320, clicks: 210, impressions: 26000, platform: [6, 6], independent: [5, 5], value: 185 },
      { code: 'NKH-12', name: 'سناب — طلبات المناسبات', account: 'a', spend: 260, clicks: 150, impressions: 19000, platform: [4, 4], independent: [3, 3], value: 420 },
      { code: 'NKH-21', name: 'تيك توك — تمور محشية', account: 'b', spend: 150, clicks: 120, impressions: 31000, platform: [0, 0], independent: [0, 0], value: 0 },
    ],
  },
  {
    key: 'rayhan', name: 'عطور ريحان', kind: 'commercial',
    media: [
      { slot: 'a', provider: 'meta_ads', external: 'act_662019334', label: 'Meta Ads · ريحان' },
      { slot: 'b', provider: 'google_ads', external: '508-221-7730', label: 'Google Ads · ريحان' },
    ],
    independent: { provider: 'backend_orders', external: 'zid_rayhan_orders', label: 'متجر زد · طلبات ريحان' },
    platformName: 'شراء في المنصة (نقرة 7 أيام · تاريخ النقر)',
    independentName: 'طلب مؤكد في زد (نقرة 7 أيام · تاريخ النقر)',
    campaigns: [
      { code: 'RYH-11', name: 'ريلز — عود ملكي', account: 'a', spend: 420, clicks: 260, impressions: 38000, platform: [7, 7], independent: [7, 7], value: 390 },
      { code: 'RYH-21', name: 'بحث — عطور رجالية', account: 'b', spend: 280, clicks: 140, impressions: 9000, platform: [5, 5], independent: [5, 5], value: 340 },
      { code: 'RYH-22', name: 'بحث — هدايا عطور', account: 'b', spend: 190, clicks: 95, impressions: 7200, platform: [3, 3], independent: [3, 3], value: 520 },
    ],
  },
  {
    key: 'itqan', name: 'أكاديمية إتقان للتدريب', kind: 'service',
    media: [
      { slot: 'a', provider: 'meta_ads', external: 'act_301884520', label: 'Meta Ads · إتقان' },
      { slot: 'b', provider: 'google_ads', external: '611-905-4418', label: 'Google Ads · إتقان' },
    ],
    independent: { provider: 'backend_orders', external: 'crm_itqan_leads', label: 'نظام CRM · تسجيلات مؤكدة' },
    platformName: 'نموذج تسجيل في المنصة (نقرة 7 أيام · تاريخ النقر)',
    independentName: 'تسجيل مؤكد في CRM (نقرة 7 أيام · تاريخ النقر)',
    campaigns: [
      { code: 'ITQ-11', name: 'نماذج — دورة إدارة المشاريع PMP', account: 'a', spend: 380, clicks: 170, impressions: 24000, platform: [8, 5], independent: [6, 4], value: 0 },
      { code: 'ITQ-21', name: 'بحث — دورات معتمدة في الرياض', account: 'b', spend: 300, clicks: 110, impressions: 6400, platform: [5, 3], independent: [5, 3], value: 0 },
    ],
  },
  {
    key: 'naqaa', name: 'نقاء لخدمات التنظيف المنزلي', kind: 'service',
    media: [
      { slot: 'a', provider: 'snapchat_ads', external: 'snap_90412766', label: 'Snapchat Ads · نقاء' },
      { slot: 'b', provider: 'google_ads', external: '733-410-2259', label: 'Google Ads · نقاء' },
    ],
    independent: { provider: 'backend_orders', external: 'crm_naqaa_bookings', label: 'حجوزات واتساب · نظام نقاء' },
    platformName: 'حجز في المنصة (نقرة 7 أيام · تاريخ النقر)',
    independentName: 'حجز مؤكد عبر واتساب (نقرة 7 أيام · تاريخ النقر)',
    analystNote: 'ملف سناب لآخر ثلاثة أيام ما وصلنا، طلبناه من فريق العميل.',
    campaigns: [
      { code: 'NQA-11', name: 'سناب — تنظيف شامل للفلل', account: 'a', spend: 240, clicks: 160, impressions: 21000, platform: [5, 5], independent: [4, 4], value: 650, lastDay: 11 },
      { code: 'NQA-21', name: 'بحث — شركة تنظيف بالرياض', account: 'b', spend: 210, clicks: 90, impressions: 5100, platform: [4, 4], independent: [4, 3], value: 480 },
    ],
  },
];

const DAYS = Array.from({ length: 14 }, (_, index) => `2026-11-${String(index + 1).padStart(2, '0')}`);
const wave = (base: number, index: number, amount = 0.08) => Math.max(0, Math.round(base * (1 + amount * Math.sin(index * 1.3))));

export interface SaudiSeedRows {
  clients: Client[];
  sourceAccounts: SourceAccount[];
  campaigns: Campaign[];
  conversionDefinitions: ConversionDefinition[];
  revisions: DatasetRevision[];
  campaignFacts: CampaignDailyFact[];
  conversionFacts: ConversionDailyFact[];
  ruleConfigs: RuleConfig[];
  auditRuns: AuditRun[];
  findings: Finding[];
}

export function createSaudiClients(input: {
  workspaceId: string; adminId: string; adminName: string; nextId: (prefix: string) => string; existingFindings: Finding[];
}): SaudiSeedRows {
  const out: SaudiSeedRows = {
    clients: [], sourceAccounts: [], campaigns: [], conversionDefinitions: [], revisions: [],
    campaignFacts: [], conversionFacts: [], ruleConfigs: [], auditRuns: [], findings: [],
  };
  let findings = input.existingFindings;

  SPECS.forEach((spec, specIndex) => {
    const clientId = `client-${spec.key}`;
    const client: Client = {
      id: clientId, workspaceId: input.workspaceId, name: spec.name, reportingTimezone: 'Asia/Riyadh',
      reportingCurrency: 'SAR', active: true, expectedDailyCadence: true, fxConfigured: false,
    };
    const accountId = (slot: string) => `act-${spec.key}-${slot}`;
    const independentId = `act-${spec.key}-orders`;
    const accounts: SourceAccount[] = [
      ...spec.media.map((media) => ({
        id: accountId(media.slot), clientId, provider: media.provider, externalAccountId: media.external, label: media.label,
        timezone: 'Asia/Riyadh', currency: 'SAR', status: 'csv_manual' as const, mode: 'campaign_media' as const,
        lastSyncedAt: '2026-11-15T07:30:00.000Z',
      })),
      {
        id: independentId, clientId, provider: spec.independent.provider, externalAccountId: spec.independent.external,
        label: spec.independent.label, timezone: 'Asia/Riyadh', currency: 'SAR', status: 'csv_manual',
        mode: 'independent_conversion', lastSyncedAt: '2026-11-15T07:35:00.000Z',
      },
    ];
    const platformDef: ConversionDefinition = {
      id: `def-${spec.key}-platform`, clientId, canonicalName: spec.platformName, sourceEventKey: `${spec.key}_platform`,
      countSemantics: 'all_conversions', creditDateConvention: 'click_date', origin: 'ad_platform',
      attributionWindow: '7d_click_1d_view', version: 1, active: true,
    };
    const independentDef: ConversionDefinition = {
      id: `def-${spec.key}-confirmed`, clientId, canonicalName: spec.independentName, sourceEventKey: `${spec.key}_confirmed`,
      countSemantics: 'unique_orders', creditDateConvention: 'click_date', origin: 'independent_analytics',
      attributionWindow: '7d_click_1d_view', version: 1, active: true,
    };
    const revisions: DatasetRevision[] = [
      ...spec.media.map((media) => {
        const lastDay = Math.min(...spec.campaigns.filter((c) => c.account === media.slot).map((c) => c.lastDay ?? 14));
        return {
          id: `rev-${spec.key}-camp-${media.slot}`, clientId, uploadedBy: input.adminId, type: 'campaign_csv' as const,
          sourceAccountId: accountId(media.slot), fileHash: `sha256-seed-${spec.key}-${media.slot}`,
          fileName: `${spec.key}_${media.provider.replace('_ads', '')}_campaign_nov01_nov${String(lastDay).padStart(2, '0')}.csv`,
          mappingVersion: 1, dateConvention: 'click_date' as const, sourceTimezone: 'Asia/Riyadh',
          periodStart: '2026-11-01', periodEnd: DAYS[lastDay - 1], status: 'active' as const, replacesRevisionId: null,
          rowCount: lastDay * spec.campaigns.filter((c) => c.account === media.slot).length,
          createdAt: '2026-11-15T07:30:00.000Z', errors: [],
        };
      }),
      {
        id: `rev-${spec.key}-conv`, clientId, uploadedBy: input.adminId, type: 'conversion_csv', sourceAccountId: independentId,
        fileHash: `sha256-seed-${spec.key}-conv`, fileName: `${spec.key}_conversions_nov01_nov14.csv`, mappingVersion: 1,
        dateConvention: 'click_date', sourceTimezone: 'Asia/Riyadh', periodStart: '2026-11-01', periodEnd: '2026-11-14',
        status: 'active', replacesRevisionId: null, rowCount: 14 * spec.campaigns.length * 2,
        createdAt: '2026-11-15T07:35:00.000Z', errors: [],
      },
    ];

    for (const campaign of spec.campaigns) {
      out.campaigns.push({
        id: `cmp-${spec.key}-${campaign.code.toLowerCase()}`, clientId, sourceAccountId: accountId(campaign.account),
        externalCampaignId: campaign.code, name: campaign.name, status: 'active',
      });
      DAYS.forEach((date, index) => {
        const week = index < 7 ? 0 : 1;
        if (index + 1 <= (campaign.lastDay ?? 14)) {
          out.campaignFacts.push({
            id: input.nextId('cf'), revisionId: `rev-${spec.key}-camp-${campaign.account}`, clientId,
            sourceAccountId: accountId(campaign.account), campaignId: campaign.code, campaignName: campaign.name, date,
            currency: 'SAR', spend: wave(campaign.spend, index + specIndex), impressions: wave(campaign.impressions, index),
            clicks: wave(campaign.clicks, index + 2),
          });
        }
        const platform = campaign.platform[week];
        const independent = campaign.independent[week];
        if (platform > 0 && index + 1 <= (campaign.lastDay ?? 14)) {
          out.conversionFacts.push({
            id: input.nextId('cv'), revisionId: `rev-${spec.key}-conv`, clientId, sourceAccountId: accountId(campaign.account),
            campaignId: campaign.code, eventKey: platformDef.sourceEventKey, definitionId: platformDef.id, date,
            conversions: platform, conversionValue: platform * campaign.value, currency: 'SAR',
            attributionWindow: '7d_click_1d_view', creditDateConvention: 'click_date',
          });
        }
        if (independent > 0) {
          out.conversionFacts.push({
            id: input.nextId('cv'), revisionId: `rev-${spec.key}-conv`, clientId, sourceAccountId: independentId,
            campaignId: campaign.code, eventKey: independentDef.sourceEventKey, definitionId: independentDef.id, date,
            conversions: independent, conversionValue: independent * campaign.value, currency: 'SAR',
            attributionWindow: '7d_click_1d_view', creditDateConvention: 'click_date',
          });
        }
      });
    }

    const ruleConfig: RuleConfig = {
      id: `rc-${spec.key}-v1`, clientId, version: 1, aud01ExpectedCadenceDays: 7, aud02SpendFloor: 200,
      aud03DiscrepancyPctThreshold: 20, aud03MinComparisonConversions: 20, aud04RequireCampaignAttribution: true,
      aud05EfficiencyVariancePctThreshold: 25, aud05MinConversionsPerPeriod: 10, updatedAt: '2026-11-01T09:00:00.000Z',
    };
    const runId = `run-${spec.key}-init`;
    const scopeAccountIds = accounts.map((account) => account.id);
    const revisionIds = revisions.map((revision) => revision.id);
    const evaluatedAt = `2026-11-15T0${8 + (specIndex % 2)}:${String(30 + specIndex * 5).padStart(2, '0')}:00.000Z`;
    const results = evaluateAuditRules({
      runId, client, periodStart: '2026-11-08', periodEnd: '2026-11-14', definitionId: platformDef.id,
      comparisonDefinitionId: independentDef.id, scopeAccountIds, revisionIds, ruleConfig, sourceAccounts: accounts,
      definitions: [platformDef, independentDef], revisions,
      campaignFacts: out.campaignFacts.filter((fact) => fact.clientId === clientId),
      conversionFacts: out.conversionFacts.filter((fact) => fact.clientId === clientId),
      evaluatedAt,
    });
    const run: AuditRun = {
      id: runId, clientId, workspaceId: input.workspaceId, createdBy: input.adminId, periodStart: '2026-11-08',
      periodEnd: '2026-11-14', definitionId: platformDef.id, comparisonDefinitionId: independentDef.id, scopeAccountIds,
      scopeKey: 'all_accounts', revisionIds, ruleConfigVersion: 1, status: 'completed', createdAt: evaluatedAt,
      completedAt: evaluatedAt, results,
    };
    findings = reconcileFindingsFromRun({
      run, existingFindings: findings, actorId: input.adminId, actorName: input.adminName, idFactory: () => input.nextId('fnd'),
    });
    if (spec.analystNote) {
      const coverage = findings.find((finding) => finding.clientId === clientId && finding.ruleId === 'AUD-01');
      if (coverage) {
        coverage.status = 'in_progress';
        coverage.assigneeId = input.adminId;
        coverage.dueDate = '2026-11-17';
        coverage.rowVersion += 1;
        coverage.activity.push({
          id: input.nextId('act'), findingId: coverage.id, actorId: input.adminId, actorName: input.adminName,
          action: 'status_changed', fromStatus: 'open', toStatus: 'in_progress', note: spec.analystNote,
          createdAt: '2026-11-15T10:10:00.000Z',
        });
      }
    }

    out.clients.push(client);
    out.sourceAccounts.push(...accounts);
    out.conversionDefinitions.push(platformDef, independentDef);
    out.revisions.push(...revisions);
    out.ruleConfigs.push(ruleConfig);
    out.auditRuns.push(run);
  });

  out.findings = findings;
  return out;
}
