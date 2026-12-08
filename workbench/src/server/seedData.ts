import type { PortalProfile } from '../shared/plans.ts';
import { evaluateAuditRules, reconcileFindingsFromRun } from '../shared/auditEngine.ts';
import type {
  ActivityLogEntry,
  AuditRun,
  Campaign,
  CampaignDailyFact,
  Client,
  ConversionDailyFact,
  ConversionDefinition,
  DatasetRevision,
  Finding,
  JobRecord,
  Membership,
  ReportSnapshot,
  RuleConfig,
  SourceAccount,
  User,
  Workspace,
} from '../shared/types.ts';
import { computeOverviewMetrics } from '../shared/metrics.ts';
import { createSaudiClients } from './seedSaudiClients.ts';

export interface PmcasStoreData {
  workspaces: Workspace[];
  clients: Client[];
  users: Array<User & { passwordHash: string | null }>;
  memberships: Membership[];
  sourceAccounts: SourceAccount[];
  campaigns: Campaign[];
  conversionDefinitions: ConversionDefinition[];
  revisions: DatasetRevision[];
  campaignFacts: CampaignDailyFact[];
  conversionFacts: ConversionDailyFact[];
  ruleConfigs: RuleConfig[];
  auditRuns: AuditRun[];
  findings: Finding[];
  reports: ReportSnapshot[];
  jobs: JobRecord[];
  activityLog: ActivityLogEntry[];
  adminClaimed: boolean;
  portalProfiles?: PortalProfile[];
  publicReferences?: Record<string, string>;
  revokedSessions?: Array<{ digest: string; sessionId?: string; expiresAt: number }>;
}

export function createSeedData(): PmcasStoreData {
  let seq = 1000;
  const nextId = (prefix: string) => `${prefix}-${++seq}`;

  const workspaces: Workspace[] = [
    {
      id: 'ws-northstar',
      name: 'استوديو سنا للتسويق بالأداء',
      defaultTimezone: 'Asia/Riyadh',
      defaultLocale: 'ar',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
  ];

  const clients: Client[] = [
    {
      id: 'client-velox',
      workspaceId: 'ws-northstar',
      name: 'ركض للمستلزمات الرياضية',
      reportingTimezone: 'Asia/Riyadh',
      reportingCurrency: 'SAR',
      active: true,
      expectedDailyCadence: true,
      fxConfigured: false,
    },
    {
      id: 'client-lumen',
      workspaceId: 'ws-northstar',
      name: 'عيادات بسمة لطب الأسنان',
      reportingTimezone: 'Asia/Riyadh',
      reportingCurrency: 'SAR',
      active: true,
      expectedDailyCadence: true,
      fxConfigured: false,
    },
  ];

  const users: Array<User & { passwordHash: string | null }> = [
    {
      id: 'user-nadia',
      email: 'noura.alqahtani@sana-studio.test',
      name: 'نورة القحطاني',
      issuer: 'pmcas-preview',
      subject: 'sub-nadia',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-omar',
      email: 'abdullah.alshehri@sana-studio.test',
      name: 'عبدالله الشهري',
      issuer: 'pmcas-preview',
      subject: 'sub-omar',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-elena',
      email: 'reem.alotaibi@sana-studio.test',
      name: 'ريم العتيبي',
      issuer: 'pmcas-preview',
      subject: 'sub-elena',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-samir',
      email: 'faisal.alzahrani@sana-studio.test',
      name: 'فيصل الزهراني',
      issuer: 'pmcas-preview',
      subject: 'sub-samir',
      active: true,
      passwordHash: null,
    },
  ];

  const memberships: Membership[] = [
    // Nadia: Workspace admin across Northstar (full access to both clients + settings + exports)
    {
      id: 'mem-nadia-ws',
      userId: 'user-nadia',
      workspaceId: 'ws-northstar',
      clientId: null,
      role: 'workspace_admin',
      canExport: true,
    },
    // Omar: Analyst assigned ONLY to Velox Athletic Gear (cannot access Lumen)
    {
      id: 'mem-omar-velox',
      userId: 'user-omar',
      workspaceId: 'ws-northstar',
      clientId: 'client-velox',
      role: 'analyst',
      canExport: true,
    },
    // Elena: Viewer assigned ONLY to Velox Athletic Gear WITHOUT export grant (AC-09)
    {
      id: 'mem-elena-velox',
      userId: 'user-elena',
      workspaceId: 'ws-northstar',
      clientId: 'client-velox',
      role: 'viewer',
      canExport: false,
    },
    // Samir: Viewer assigned ONLY to Lumen Home Goods WITH export grant
    {
      id: 'mem-samir-lumen',
      userId: 'user-samir',
      workspaceId: 'ws-northstar',
      clientId: 'client-lumen',
      role: 'viewer',
      canExport: true,
    },
  ];

  const sourceAccounts: SourceAccount[] = [
    {
      id: 'act-velox-gads',
      clientId: 'client-velox',
      provider: 'google_ads',
      externalAccountId: '412-889-1024',
      label: 'Google Ads · ركض',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-15T08:10:00.000Z',
    },
    {
      id: 'act-velox-meta',
      clientId: 'client-velox',
      provider: 'meta_ads',
      externalAccountId: 'act_884102991',
      label: 'Meta Ads · ركض',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-13T07:45:00.000Z',
    },
    {
      id: 'act-velox-orders',
      clientId: 'client-velox',
      provider: 'backend_orders',
      externalAccountId: 'salla_rakd_orders',
      label: 'متجر سلة · الطلبات المؤكدة',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'csv_manual',
      mode: 'independent_conversion',
      lastSyncedAt: '2026-11-15T08:15:00.000Z',
    },
    {
      id: 'act-velox-tiktok',
      clientId: 'client-velox',
      provider: 'tiktok_ads',
      externalAccountId: 'tt_9910421',
      label: 'TikTok Ads · ركض (غير مربوط)',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'disconnected',
      mode: 'campaign_media',
      lastSyncedAt: null,
    },
    {
      id: 'act-lumen-gads',
      clientId: 'client-lumen',
      provider: 'google_ads',
      externalAccountId: '771-330-9912',
      label: 'Google Ads · بسمة',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-15T09:00:00.000Z',
    },
    {
      id: 'act-lumen-ga4',
      clientId: 'client-lumen',
      provider: 'ga4',
      externalAccountId: 'ga4_39182041',
      label: 'GA4 · موقع حجوزات بسمة',
      timezone: 'Asia/Riyadh',
      currency: 'SAR',
      status: 'csv_manual',
      mode: 'independent_conversion',
      lastSyncedAt: '2026-11-15T09:05:00.000Z',
    },
  ];

  const campaigns: Campaign[] = [
    {
      id: 'cmp-velox-101',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      externalCampaignId: 'CMP-101',
      name: 'بحث — اسم المتجر',
      status: 'active',
    },
    {
      id: 'cmp-velox-102',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      externalCampaignId: 'CMP-102',
      name: 'بحث — أحذية الجري',
      status: 'active',
    },
    {
      id: 'cmp-velox-104',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-meta',
      externalCampaignId: 'CMP-104',
      name: 'سوشال — تخفيضات الشتاء',
      status: 'active',
    },
    {
      id: 'cmp-lumen-201',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      externalCampaignId: 'CMP-201',
      name: 'بحث — تقويم الأسنان',
      status: 'active',
    },
    {
      id: 'cmp-lumen-202',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      externalCampaignId: 'CMP-202',
      name: 'Performance Max — تبييض الأسنان',
      status: 'active',
    },
  ];

  const conversionDefinitions: ConversionDefinition[] = [
    {
      id: 'def-velox-platform-purchase',
      clientId: 'client-velox',
      canonicalName: 'شراء في المنصة (نقرة 7 أيام · تاريخ النقر)',
      sourceEventKey: 'purchase_platform',
      countSemantics: 'all_conversions',
      creditDateConvention: 'click_date',
      origin: 'ad_platform',
      attributionWindow: '7d_click_1d_view',
      version: 1,
      active: true,
    },
    {
      id: 'def-velox-backend-order',
      clientId: 'client-velox',
      canonicalName: 'طلب مؤكد في سلة (نقرة 7 أيام · تاريخ النقر)',
      sourceEventKey: 'order_confirmed',
      countSemantics: 'unique_orders',
      creditDateConvention: 'click_date',
      origin: 'independent_analytics',
      attributionWindow: '7d_click_1d_view',
      version: 1,
      active: true,
    },
    {
      id: 'def-lumen-platform-purchase',
      clientId: 'client-lumen',
      canonicalName: 'حجز موعد من Google Ads (نقرة 7 أيام · تاريخ النقر)',
      sourceEventKey: 'gads_purchase',
      countSemantics: 'one_per_click',
      creditDateConvention: 'click_date',
      origin: 'ad_platform',
      attributionWindow: '7d_click_1d_view',
      version: 1,
      active: true,
    },
    {
      id: 'def-lumen-ga4-purchase',
      clientId: 'client-lumen',
      canonicalName: 'حجز موعد في GA4 (آخر مصدر غير مباشر 30 يوم · تاريخ التحويل)',
      sourceEventKey: 'ga4_purchase',
      countSemantics: 'unique_orders',
      creditDateConvention: 'conversion_date',
      origin: 'independent_analytics',
      attributionWindow: 'last_non_direct_30d',
      version: 1,
      active: true,
    },
  ];

  const revisions: DatasetRevision[] = [
    {
      id: 'rev-velox-camp-nov',
      clientId: 'client-velox',
      uploadedBy: 'user-omar',
      type: 'campaign_csv',
      sourceAccountId: 'act-velox-gads',
      fileHash: 'sha256-seed-velox-camp-gads-nov',
      fileName: 'rakd_gads_campaign_nov01_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'Asia/Riyadh',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-14',
      status: 'active',
      replacesRevisionId: null,
      rowCount: 28,
      createdAt: '2026-11-15T08:10:00.000Z',
      errors: [],
    },
    {
      id: 'rev-velox-meta-nov',
      clientId: 'client-velox',
      uploadedBy: 'user-omar',
      type: 'campaign_csv',
      sourceAccountId: 'act-velox-meta',
      fileHash: 'sha256-seed-velox-meta-nov',
      fileName: 'rakd_meta_campaign_nov01_nov12.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'Asia/Riyadh',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-12',
      status: 'active',
      replacesRevisionId: null,
      rowCount: 12,
      createdAt: '2026-11-13T07:45:00.000Z',
      errors: [],
    },
    {
      id: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      uploadedBy: 'user-omar',
      type: 'conversion_csv',
      sourceAccountId: 'act-velox-orders',
      fileHash: 'sha256-seed-velox-conv-nov',
      fileName: 'rakd_conversions_nov01_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'Asia/Riyadh',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-14',
      status: 'active',
      replacesRevisionId: null,
      rowCount: 44,
      createdAt: '2026-11-15T08:15:00.000Z',
      errors: [],
    },
    {
      id: 'rev-lumen-camp-nov',
      clientId: 'client-lumen',
      uploadedBy: 'user-nadia',
      type: 'campaign_csv',
      sourceAccountId: 'act-lumen-gads',
      fileHash: 'sha256-seed-lumen-camp-nov',
      fileName: 'basma_gads_campaign_nov08_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'Asia/Riyadh',
      periodStart: '2026-11-08',
      periodEnd: '2026-11-14',
      status: 'active',
      replacesRevisionId: null,
      rowCount: 14,
      createdAt: '2026-11-15T09:00:00.000Z',
      errors: [],
    },
    {
      id: 'rev-lumen-conv-nov',
      clientId: 'client-lumen',
      uploadedBy: 'user-nadia',
      type: 'conversion_csv',
      sourceAccountId: 'act-lumen-ga4',
      fileHash: 'sha256-seed-lumen-conv-nov',
      fileName: 'basma_bookings_nov08_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'conversion_date',
      sourceTimezone: 'Asia/Riyadh',
      periodStart: '2026-11-08',
      periodEnd: '2026-11-14',
      status: 'active',
      replacesRevisionId: null,
      rowCount: 21,
      createdAt: '2026-11-15T09:05:00.000Z',
      errors: [],
    },
  ];

  const campaignFacts: CampaignDailyFact[] = [];
  const conversionFacts: ConversionDailyFact[] = [];

  // Build Velox Nov 01 - Nov 07 (Baseline efficient period: 28 conversions, ~$18 CPA)
  const week1Dates = [
    '2026-11-01',
    '2026-11-02',
    '2026-11-03',
    '2026-11-04',
    '2026-11-05',
    '2026-11-06',
    '2026-11-07',
  ];
  week1Dates.forEach((date, idx) => {
    // CMP-101 Brand Core
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-velox-camp-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-101',
      campaignName: 'بحث — اسم المتجر',
      date,
      currency: 'SAR',
      spend: 60,
      impressions: 3200,
      clicks: 90,
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-101',
      eventKey: 'purchase_platform',
      definitionId: 'def-velox-platform-purchase',
      date,
      conversions: 4,
      conversionValue: 380,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-orders',
      campaignId: 'CMP-101',
      eventKey: 'order_confirmed',
      definitionId: 'def-velox-backend-order',
      date,
      conversions: 4,
      conversionValue: 380,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });

    // CMP-102 Performance Running week 1
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-velox-camp-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-102',
      campaignName: 'بحث — أحذية الجري',
      date,
      currency: 'SAR',
      spend: 55,
      impressions: 1200,
      clicks: 24,
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-102',
      eventKey: 'purchase_platform',
      definitionId: 'def-velox-platform-purchase',
      date,
      conversions: idx < 5 ? 3 : 2,
      conversionValue: (idx < 5 ? 3 : 2) * 85,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-orders',
      campaignId: 'CMP-102',
      eventKey: 'order_confirmed',
      definitionId: 'def-velox-backend-order',
      date,
      conversions: idx < 5 ? 3 : 2,
      conversionValue: (idx < 5 ? 3 : 2) * 85,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });

    // CMP-104 Meta Social week 1
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-velox-meta-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-meta',
      campaignId: 'CMP-104',
      campaignName: 'سوشال — تخفيضات الشتاء',
      date,
      currency: 'SAR',
      spend: 45,
      impressions: 4100,
      clicks: 38,
    });
  });

  // Build Velox Nov 08 - Nov 14:
  // CMP-102 totals EXACTLY the §8/AC-06 fixture:
  // Spend = 500, Clicks = 100, Platform Conv = 20, Platform Value = 1500, Indep Conv = 25!
  const week2Dates = [
    '2026-11-08',
    '2026-11-09',
    '2026-11-10',
    '2026-11-11',
    '2026-11-12',
    '2026-11-13',
    '2026-11-14',
  ];
  const cmp102DailySpend = [70, 70, 70, 70, 70, 75, 75]; // sum = 500
  const cmp102DailyClicks = [14, 14, 14, 14, 14, 15, 15]; // sum = 100
  const cmp102DailyPlatConv = [3, 3, 3, 3, 3, 3, 2]; // sum = 20
  const cmp102DailyIndepConv = [4, 4, 4, 3, 3, 4, 3]; // sum = 25

  week2Dates.forEach((date, idx) => {
    // CMP-101 Brand Core (high CPA jump to ensure AUD-05 triggers clearly)
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-velox-camp-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-101',
      campaignName: 'بحث — اسم المتجر',
      date,
      currency: 'SAR',
      spend: 100,
      impressions: 3500,
      clicks: 95,
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-101',
      eventKey: 'purchase_platform',
      definitionId: 'def-velox-platform-purchase',
      date,
      conversions: idx < 4 ? 2 : 1, // 11 total
      conversionValue: (idx < 4 ? 2 : 1) * 90,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-orders',
      campaignId: 'CMP-101',
      eventKey: 'order_confirmed',
      definitionId: 'def-velox-backend-order',
      date,
      conversions: idx < 5 ? 3 : 2, // 19 total -> overall discrepancy triggers AUD-03
      conversionValue: (idx < 5 ? 3 : 2) * 90,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });

    // CMP-102 Performance Running (§8 exact fixture!)
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-velox-camp-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-102',
      campaignName: 'بحث — أحذية الجري',
      date,
      currency: 'SAR',
      spend: cmp102DailySpend[idx],
      impressions: 1000,
      clicks: cmp102DailyClicks[idx],
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      campaignId: 'CMP-102',
      eventKey: 'purchase_platform',
      definitionId: 'def-velox-platform-purchase',
      date,
      conversions: cmp102DailyPlatConv[idx],
      conversionValue: cmp102DailyPlatConv[idx] * 75, // 20 * 75 = 1500
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-velox-conv-nov',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-orders',
      campaignId: 'CMP-102',
      eventKey: 'order_confirmed',
      definitionId: 'def-velox-backend-order',
      date,
      conversions: cmp102DailyIndepConv[idx],
      conversionValue: cmp102DailyIndepConv[idx] * 75, // 25 * 75 = 1875
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });

    // CMP-104 Meta Social: ONLY Nov 08 - Nov 12 imported (Nov 13 & 14 missing -> triggers AUD-01!)
    // Also 0 conversions despite $340 spend -> triggers AUD-02!
    if (idx < 5) {
      campaignFacts.push({
        id: nextId('cf'),
        revisionId: 'rev-velox-meta-nov',
        clientId: 'client-velox',
        sourceAccountId: 'act-velox-meta',
        campaignId: 'CMP-104',
        campaignName: 'سوشال — تخفيضات الشتاء',
        date,
        currency: 'SAR',
        spend: 68, // 5 * 68 = 340 >= 200 floor
        impressions: 5200,
        clicks: 44,
      });
    }
  });

  // Add an aggregate-only (blank campaign_id) independent backend row on Nov 12 for AUD-04 demo
  conversionFacts.push({
    id: nextId('cv'),
    revisionId: 'rev-velox-conv-nov',
    clientId: 'client-velox',
    sourceAccountId: 'act-velox-orders',
    campaignId: null,
    eventKey: 'order_confirmed',
    definitionId: 'def-velox-backend-order',
    date: '2026-11-12',
    conversions: 3,
    conversionValue: 225,
    currency: 'SAR',
    attributionWindow: '7d_click_1d_view',
    creditDateConvention: 'click_date',
  });

  // Build Lumen Home Goods (EUR, Europe/Berlin) Nov 08 - Nov 14
  // Clean coverage & conversions, but incompatible attribution definitions between Google Ads & GA4
  week2Dates.forEach((date) => {
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-lumen-camp-nov',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      campaignId: 'CMP-201',
      campaignName: 'بحث — تقويم الأسنان',
      date,
      currency: 'SAR',
      spend: 120,
      impressions: 2400,
      clicks: 80,
    });
    campaignFacts.push({
      id: nextId('cf'),
      revisionId: 'rev-lumen-camp-nov',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      campaignId: 'CMP-202',
      campaignName: 'Performance Max — تبييض الأسنان',
      date,
      currency: 'SAR',
      spend: 90,
      impressions: 3100,
      clicks: 65,
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-lumen-conv-nov',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      campaignId: 'CMP-201',
      eventKey: 'gads_purchase',
      definitionId: 'def-lumen-platform-purchase',
      date,
      conversions: 4,
      conversionValue: 640,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-lumen-conv-nov',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      campaignId: 'CMP-202',
      eventKey: 'gads_purchase',
      definitionId: 'def-lumen-platform-purchase',
      date,
      conversions: 3,
      conversionValue: 450,
      currency: 'SAR',
      attributionWindow: '7d_click_1d_view',
      creditDateConvention: 'click_date',
    });
    conversionFacts.push({
      id: nextId('cv'),
      revisionId: 'rev-lumen-conv-nov',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-ga4',
      campaignId: 'CMP-201',
      eventKey: 'ga4_purchase',
      definitionId: 'def-lumen-ga4-purchase',
      date,
      conversions: 4,
      conversionValue: 620,
      currency: 'SAR',
      attributionWindow: 'last_non_direct_30d',
      creditDateConvention: 'conversion_date',
    });
  });

  const ruleConfigs: RuleConfig[] = [
    {
      id: 'rc-velox-v1',
      clientId: 'client-velox',
      version: 1,
      aud01ExpectedCadenceDays: 7,
      aud02SpendFloor: 200,
      aud03DiscrepancyPctThreshold: 20,
      aud03MinComparisonConversions: 20,
      aud04RequireCampaignAttribution: true,
      aud05EfficiencyVariancePctThreshold: 25,
      aud05MinConversionsPerPeriod: 10,
      updatedAt: '2026-11-01T09:00:00.000Z',
    },
    {
      id: 'rc-lumen-v1',
      clientId: 'client-lumen',
      version: 1,
      aud01ExpectedCadenceDays: 7,
      aud02SpendFloor: 200,
      aud03DiscrepancyPctThreshold: 20,
      aud03MinComparisonConversions: 20,
      aud04RequireCampaignAttribution: true,
      aud05EfficiencyVariancePctThreshold: 25,
      aud05MinConversionsPerPeriod: 10,
      updatedAt: '2026-11-01T09:00:00.000Z',
    },
  ];

  // Run initial deterministic audit for Velox (Nov 08 - Nov 14)
  const veloxRunId = 'run-velox-init';
  const veloxScopeAccounts = ['act-velox-gads', 'act-velox-meta', 'act-velox-orders'];
  const veloxRevisions = ['rev-velox-camp-nov', 'rev-velox-meta-nov', 'rev-velox-conv-nov'];
  const veloxResults = evaluateAuditRules({
    runId: veloxRunId,
    client: clients[0],
    periodStart: '2026-11-08',
    periodEnd: '2026-11-14',
    definitionId: 'def-velox-platform-purchase',
    comparisonDefinitionId: 'def-velox-backend-order',
    scopeAccountIds: veloxScopeAccounts,
    revisionIds: veloxRevisions,
    ruleConfig: ruleConfigs[0],
    sourceAccounts: sourceAccounts.filter((a) => a.clientId === 'client-velox'),
    definitions: conversionDefinitions.filter((d) => d.clientId === 'client-velox'),
    revisions: revisions.filter((r) => r.clientId === 'client-velox'),
    campaignFacts: campaignFacts.filter((f) => f.clientId === 'client-velox'),
    conversionFacts: conversionFacts.filter((f) => f.clientId === 'client-velox'),
    evaluatedAt: '2026-11-15T08:20:00.000Z',
  });

  const veloxRun: AuditRun = {
    id: veloxRunId,
    clientId: 'client-velox',
    workspaceId: 'ws-northstar',
    createdBy: 'user-omar',
    periodStart: '2026-11-08',
    periodEnd: '2026-11-14',
    definitionId: 'def-velox-platform-purchase',
    comparisonDefinitionId: 'def-velox-backend-order',
    scopeAccountIds: veloxScopeAccounts,
    revisionIds: veloxRevisions,
    ruleConfigVersion: 1,
    status: 'completed',
    createdAt: '2026-11-15T08:19:50.000Z',
    completedAt: '2026-11-15T08:20:00.000Z',
    results: veloxResults,
  };

  // Run initial audit for Lumen (Nov 08 - Nov 14)
  const lumenRunId = 'run-lumen-init';
  const lumenScopeAccounts = ['act-lumen-gads', 'act-lumen-ga4'];
  const lumenRevisions = ['rev-lumen-camp-nov', 'rev-lumen-conv-nov'];
  const lumenResults = evaluateAuditRules({
    runId: lumenRunId,
    client: clients[1],
    periodStart: '2026-11-08',
    periodEnd: '2026-11-14',
    definitionId: 'def-lumen-platform-purchase',
    comparisonDefinitionId: 'def-lumen-ga4-purchase',
    scopeAccountIds: lumenScopeAccounts,
    revisionIds: lumenRevisions,
    ruleConfig: ruleConfigs[1],
    sourceAccounts: sourceAccounts.filter((a) => a.clientId === 'client-lumen'),
    definitions: conversionDefinitions.filter((d) => d.clientId === 'client-lumen'),
    revisions: revisions.filter((r) => r.clientId === 'client-lumen'),
    campaignFacts: campaignFacts.filter((f) => f.clientId === 'client-lumen'),
    conversionFacts: conversionFacts.filter((f) => f.clientId === 'client-lumen'),
    evaluatedAt: '2026-11-15T09:10:00.000Z',
  });

  const lumenRun: AuditRun = {
    id: lumenRunId,
    clientId: 'client-lumen',
    workspaceId: 'ws-northstar',
    createdBy: 'user-nadia',
    periodStart: '2026-11-08',
    periodEnd: '2026-11-14',
    definitionId: 'def-lumen-platform-purchase',
    comparisonDefinitionId: 'def-lumen-ga4-purchase',
    scopeAccountIds: lumenScopeAccounts,
    revisionIds: lumenRevisions,
    ruleConfigVersion: 1,
    status: 'completed',
    createdAt: '2026-11-15T09:09:50.000Z',
    completedAt: '2026-11-15T09:10:00.000Z',
    results: lumenResults,
  };

  let findings: Finding[] = [];
  findings = reconcileFindingsFromRun({
    run: veloxRun,
    existingFindings: findings,
    actorId: 'user-omar',
    actorName: 'عبدالله الشهري',
    idFactory: () => nextId('fnd'),
  });

  // Pre-triage one finding into in_progress with an assignee so the workflow feels alive
  const aud03Finding = findings.find((f) => f.ruleId === 'AUD-03');
  if (aud03Finding) {
    aud03Finding.status = 'in_progress';
    aud03Finding.assigneeId = 'user-omar';
    aud03Finding.dueDate = '2026-11-18';
    aud03Finding.rowVersion = 2;
    aud03Finding.activity.push({
      id: nextId('act'),
      findingId: aud03Finding.id,
      actorId: 'user-omar',
      actorName: 'عبدالله الشهري',
      action: 'status_changed',
      fromStatus: 'open',
      toStatus: 'in_progress',
      note: 'نتحقق من وسم التحويلات المحسّنة في صفحة تأكيد الطلب، شكله ناقص.',
      createdAt: '2026-11-15T10:30:00.000Z',
    });
  }

  const veloxOverview = computeOverviewMetrics({
    periodStart: '2026-11-08',
    periodEnd: '2026-11-14',
    campaignFacts: campaignFacts.filter((f) => f.clientId === 'client-velox'),
    conversionFacts: conversionFacts.filter((f) => f.clientId === 'client-velox'),
    sourceAccounts: sourceAccounts.filter((a) => a.clientId === 'client-velox'),
    definitions: conversionDefinitions.filter((d) => d.clientId === 'client-velox'),
    selectedDefinitionId: 'def-velox-platform-purchase',
    comparisonDefinitionId: 'def-velox-backend-order',
    filterAccountIds: veloxScopeAccounts,
    fxConfigured: false,
  });

  const reports: ReportSnapshot[] = [
    {
      id: 'rep-velox-init',
      clientId: 'client-velox',
      auditRunId: veloxRunId,
      createdBy: 'user-omar',
      templateVersion: 'pmcas-report-v1',
      title: 'ركض للمستلزمات الرياضية · مراجعة أسبوعية للإعلانات والتحويلات (8–14 نوفمبر)',
      periodStart: '2026-11-08',
      periodEnd: '2026-11-14',
      currency: 'SAR',
      definitionName: 'شراء في المنصة (نقرة 7 أيام · تاريخ النقر)',
      comparisonDefinitionName: 'طلب مؤكد في سلة (نقرة 7 أيام · تاريخ النقر)',
      ruleVersion: 1,
      revisionIds: veloxRevisions,
      assumptions: [
        'جمعنا الإنفاق والنقرات لكل حملة على مستوى اليوم بتوقيت الرياض (Asia/Riyadh).',
        'صفوف التحويلات المجمّعة من سلة اللي ما فيها campaign_id استبعدناها من ROAS وCPA على مستوى الحملة، ونتابعها لحالها.',
        'طبّقنا مجموعة القواعد الثابتة v1 على نسخ البيانات المعتمدة وقت إنشاء اللقطة.',
      ],
      snapshotMetrics: veloxOverview.summary,
      snapshotCampaigns: veloxOverview.campaigns,
      snapshotRuleResults: veloxResults,
      snapshotFindings: findings.map((f) => ({
        id: f.id,
        ruleId: f.ruleId,
        title: f.title,
        severity: f.severity,
        status: f.status,
        assigneeName: users.find((u) => u.id === f.assigneeId)?.name ?? null,
        resolutionNote: f.resolutionNote,
      })),
      geminiDraftSummary: null,
      geminiApproved: false,
      geminiModel: null,
      createdAt: '2026-11-15T11:00:00.000Z',
    },
  ];

  const activityLog: ActivityLogEntry[] = [
    {
      id: nextId('log'),
      workspaceId: 'ws-northstar',
      clientId: 'client-velox',
      actorId: 'user-omar',
      actorEmail: 'abdullah.alshehri@sana-studio.test',
      event: 'audit_run_completed',
      scope: 'client:client-velox',
      correlationId: 'seed-corr-001',
      details: 'Completed deterministic audit run run-velox-init (Nov 08–14) with 5 rules evaluated.',
      createdAt: '2026-11-15T08:20:00.000Z',
    },
    {
      id: nextId('log'),
      workspaceId: 'ws-northstar',
      clientId: 'client-velox',
      actorId: 'user-omar',
      actorEmail: 'abdullah.alshehri@sana-studio.test',
      event: 'report_snapshot_created',
      scope: 'client:client-velox',
      correlationId: 'seed-corr-002',
      details: 'Created snapshot report rep-velox-init bound to run-velox-init.',
      createdAt: '2026-11-15T11:00:00.000Z',
    },
  ];

  // Four more Saudi clients (two commercial, two service) for a varied demo workspace.
  const saudi = createSaudiClients({
    workspaceId: 'ws-northstar', adminId: 'user-nadia', adminName: users[0].name, nextId, existingFindings: findings,
  });

  return {
    workspaces,
    clients: [...clients, ...saudi.clients],
    users,
    memberships,
    sourceAccounts: [...sourceAccounts, ...saudi.sourceAccounts],
    campaigns: [...campaigns, ...saudi.campaigns],
    conversionDefinitions: [...conversionDefinitions, ...saudi.conversionDefinitions],
    revisions: [...revisions, ...saudi.revisions],
    campaignFacts: [...campaignFacts, ...saudi.campaignFacts],
    conversionFacts: [...conversionFacts, ...saudi.conversionFacts],
    ruleConfigs: [...ruleConfigs, ...saudi.ruleConfigs],
    auditRuns: [veloxRun, lumenRun, ...saudi.auditRuns],
    findings: saudi.findings,
    reports,
    jobs: [],
    activityLog,
    adminClaimed: false,
  };
}
