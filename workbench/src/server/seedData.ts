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
      name: 'Northstar Performance Studio',
      defaultTimezone: 'America/New_York',
      defaultLocale: 'en',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
  ];

  const clients: Client[] = [
    {
      id: 'client-velox',
      workspaceId: 'ws-northstar',
      name: 'Velox Athletic Gear',
      reportingTimezone: 'America/New_York',
      reportingCurrency: 'USD',
      active: true,
      expectedDailyCadence: true,
      fxConfigured: false,
    },
    {
      id: 'client-lumen',
      workspaceId: 'ws-northstar',
      name: 'Lumen Home Goods',
      reportingTimezone: 'Europe/Berlin',
      reportingCurrency: 'EUR',
      active: true,
      expectedDailyCadence: true,
      fxConfigured: false,
    },
  ];

  const users: Array<User & { passwordHash: string | null }> = [
    {
      id: 'user-nadia',
      email: 'nadia.chen@northstar.internal',
      name: 'Nadia Chen',
      issuer: 'pmcas-preview',
      subject: 'sub-nadia',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-omar',
      email: 'omar.hassan@northstar.internal',
      name: 'Omar Hassan',
      issuer: 'pmcas-preview',
      subject: 'sub-omar',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-elena',
      email: 'elena.rostova@northstar.internal',
      name: 'Elena Rostova',
      issuer: 'pmcas-preview',
      subject: 'sub-elena',
      active: true,
      passwordHash: null,
    },
    {
      id: 'user-samir',
      email: 'samir.patel@northstar.internal',
      name: 'Samir Patel',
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
      label: 'Google Ads · Velox US',
      timezone: 'America/New_York',
      currency: 'USD',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-15T08:10:00.000Z',
    },
    {
      id: 'act-velox-meta',
      clientId: 'client-velox',
      provider: 'meta_ads',
      externalAccountId: 'act_884102991',
      label: 'Meta Ads · Velox Social',
      timezone: 'America/New_York',
      currency: 'USD',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-13T07:45:00.000Z',
    },
    {
      id: 'act-velox-orders',
      clientId: 'client-velox',
      provider: 'backend_orders',
      externalAccountId: 'erp_velox_orders',
      label: 'Backend Orders · Checkout Ledger',
      timezone: 'America/New_York',
      currency: 'USD',
      status: 'csv_manual',
      mode: 'independent_conversion',
      lastSyncedAt: '2026-11-15T08:15:00.000Z',
    },
    {
      id: 'act-velox-tiktok',
      clientId: 'client-velox',
      provider: 'tiktok_ads',
      externalAccountId: 'tt_9910421',
      label: 'TikTok Ads · Future Adapter (Disconnected)',
      timezone: 'America/New_York',
      currency: 'USD',
      status: 'disconnected',
      mode: 'campaign_media',
      lastSyncedAt: null,
    },
    {
      id: 'act-lumen-gads',
      clientId: 'client-lumen',
      provider: 'google_ads',
      externalAccountId: '771-330-9912',
      label: 'Google Ads · Lumen DE',
      timezone: 'Europe/Berlin',
      currency: 'EUR',
      status: 'csv_manual',
      mode: 'campaign_media',
      lastSyncedAt: '2026-11-15T09:00:00.000Z',
    },
    {
      id: 'act-lumen-ga4',
      clientId: 'client-lumen',
      provider: 'ga4',
      externalAccountId: 'ga4_39182041',
      label: 'GA4 · Lumen Storefront',
      timezone: 'Europe/Berlin',
      currency: 'EUR',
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
      name: 'Search — Brand Core',
      status: 'active',
    },
    {
      id: 'cmp-velox-102',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-gads',
      externalCampaignId: 'CMP-102',
      name: 'Search — Performance Running',
      status: 'active',
    },
    {
      id: 'cmp-velox-104',
      clientId: 'client-velox',
      sourceAccountId: 'act-velox-meta',
      externalCampaignId: 'CMP-104',
      name: 'Paid Social — Winter Launch',
      status: 'active',
    },
    {
      id: 'cmp-lumen-201',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      externalCampaignId: 'CMP-201',
      name: 'Search — Architectural Lighting',
      status: 'active',
    },
    {
      id: 'cmp-lumen-202',
      clientId: 'client-lumen',
      sourceAccountId: 'act-lumen-gads',
      externalCampaignId: 'CMP-202',
      name: 'Shopping — Modular Shelving',
      status: 'active',
    },
  ];

  const conversionDefinitions: ConversionDefinition[] = [
    {
      id: 'def-velox-platform-purchase',
      clientId: 'client-velox',
      canonicalName: 'Platform Purchase (7d Click · Click Date)',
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
      canonicalName: 'Verified Backend Order (7d Click · Click Date)',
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
      canonicalName: 'Google Ads Purchase (7d Click · Click Date)',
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
      canonicalName: 'GA4 Purchase (30d Last Non-Direct · Conversion Date)',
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
      fileName: 'velox_gads_campaign_nov01_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'America/New_York',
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
      fileName: 'velox_meta_campaign_nov01_nov12.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'America/New_York',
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
      fileName: 'velox_conversions_nov01_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'America/New_York',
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
      fileName: 'lumen_gads_campaign_nov08_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'click_date',
      sourceTimezone: 'Europe/Berlin',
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
      fileName: 'lumen_conversions_nov08_nov14.csv',
      mappingVersion: 1,
      dateConvention: 'conversion_date',
      sourceTimezone: 'Europe/Berlin',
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
      campaignName: 'Search — Brand Core',
      date,
      currency: 'USD',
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
      currency: 'USD',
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
      currency: 'USD',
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
      campaignName: 'Search — Performance Running',
      date,
      currency: 'USD',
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
      currency: 'USD',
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
      currency: 'USD',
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
      campaignName: 'Paid Social — Winter Launch',
      date,
      currency: 'USD',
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
      campaignName: 'Search — Brand Core',
      date,
      currency: 'USD',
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
      currency: 'USD',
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
      currency: 'USD',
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
      campaignName: 'Search — Performance Running',
      date,
      currency: 'USD',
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
      currency: 'USD',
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
      currency: 'USD',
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
        campaignName: 'Paid Social — Winter Launch',
        date,
        currency: 'USD',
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
    currency: 'USD',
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
      campaignName: 'Search — Architectural Lighting',
      date,
      currency: 'EUR',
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
      campaignName: 'Shopping — Modular Shelving',
      date,
      currency: 'EUR',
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
      currency: 'EUR',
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
      currency: 'EUR',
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
      currency: 'EUR',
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
    actorName: 'Omar Hassan',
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
      actorName: 'Omar Hassan',
      action: 'status_changed',
      fromStatus: 'open',
      toStatus: 'in_progress',
      note: 'Investigating missing enhanced conversions tag on checkout confirmation page.',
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
      title: 'Velox Athletic Gear · Weekly Conversion & Media Audit (Nov 08–14)',
      periodStart: '2026-11-08',
      periodEnd: '2026-11-14',
      currency: 'USD',
      definitionName: 'Platform Purchase (7d Click · Click Date)',
      comparisonDefinitionName: 'Verified Backend Order (7d Click · Click Date)',
      ruleVersion: 1,
      revisionIds: veloxRevisions,
      assumptions: [
        'All campaign spend and clicks aggregated at campaign-day grain in America/New_York timezone.',
        'Aggregate-only backend conversion rows (blank campaign_id) excluded from campaign-grain ROAS/CPA and tracked separately.',
        'Deterministic rule set v1 evaluated against active immutable revisions at snapshot creation.',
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
      actorEmail: 'omar.hassan@northstar.internal',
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
      actorEmail: 'omar.hassan@northstar.internal',
      event: 'report_snapshot_created',
      scope: 'client:client-velox',
      correlationId: 'seed-corr-002',
      details: 'Created snapshot report rep-velox-init bound to run-velox-init.',
      createdAt: '2026-11-15T11:00:00.000Z',
    },
  ];

  return {
    workspaces,
    clients,
    users,
    memberships,
    sourceAccounts,
    campaigns,
    conversionDefinitions,
    revisions,
    campaignFacts,
    conversionFacts,
    ruleConfigs,
    auditRuns: [veloxRun, lumenRun],
    findings,
    reports,
    jobs: [],
    activityLog,
    adminClaimed: false,
  };
}
