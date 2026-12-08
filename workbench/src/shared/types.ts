export type Role = 'workspace_admin' | 'analyst' | 'viewer';

export type ProviderType =
  | 'google_ads'
  | 'meta_ads'
  | 'tiktok_ads'
  | 'snapchat_ads'
  | 'ga4'
  | 'backend_orders';

export type SourceAccountStatus = 'csv_manual' | 'connected_readonly' | 'disconnected' | 'stale';
export type SourceAccountMode = 'campaign_media' | 'independent_conversion';

export type CountSemantics = 'one_per_click' | 'all_conversions' | 'unique_orders';
export type CreditDateConvention = 'click_date' | 'conversion_date';
export type ConversionOrigin = 'ad_platform' | 'independent_analytics';

export type RuleId = 'AUD-01' | 'AUD-02' | 'AUD-03' | 'AUD-04' | 'AUD-05';
export type RuleOutcomeStatus = 'pass' | 'fail' | 'insufficient_evidence';
export type Severity = 'low' | 'medium' | 'high';
export type FindingStatus = 'open' | 'in_progress' | 'resolved' | 'verified' | 'dismissed';

export type ImportType = 'campaign_csv' | 'conversion_csv';
export type DatasetRevisionStatus = 'active' | 'superseded' | 'rejected';

export type JobType = 'import_csv' | 'audit_run';
export type JobStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface Workspace {
  id: string;
  name: string;
  defaultTimezone: string;
  defaultLocale: 'en' | 'ar';
  createdAt: string;
  /** Partner identity shown on client reports. Absent: reports carry PMCAS branding only. */
  reportBranding?: WorkspaceReportBranding | null;
}

export interface WorkspaceReportBranding {
  partnerName: string;
  /** Canonical PNG, JPEG or WebP data URL, or null for a name-only header. */
  logoDataUrl: string | null;
  updatedAt: string;
}

export interface Client {
  reference?: string;
  id: string;
  workspaceId: string;
  name: string;
  reportingTimezone: string;
  reportingCurrency: string;
  active: boolean;
  expectedDailyCadence: boolean;
  fxConfigured: boolean;
}

export interface User {
  accountType?: 'internal' | 'client';
  id: string;
  email: string;
  name: string;
  issuer: string;
  subject: string;
  active: boolean;
}

export interface Membership {
  id: string;
  userId: string;
  workspaceId: string;
  clientId: string | null; // null = workspace-wide grant
  role: Role;
  canExport: boolean;
}

export interface SourceAccount {
  id: string;
  clientId: string;
  provider: ProviderType;
  externalAccountId: string;
  label: string;
  timezone: string;
  currency: string;
  status: SourceAccountStatus;
  mode: SourceAccountMode;
  lastSyncedAt: string | null;
}

export interface Campaign {
  id: string;
  clientId: string;
  sourceAccountId: string;
  externalCampaignId: string;
  name: string;
  status: 'active' | 'paused';
}

export interface ConversionDefinition {
  id: string;
  clientId: string;
  canonicalName: string;
  sourceEventKey: string;
  countSemantics: CountSemantics;
  creditDateConvention: CreditDateConvention;
  origin: ConversionOrigin;
  attributionWindow: string;
  version: number;
  active: boolean;
}

export interface ImportRowError {
  line: number;
  code: string;
  field: string;
  message: string;
  context?: string;
}

export interface DatasetRevision {
  id: string;
  clientId: string;
  uploadedBy: string;
  type: ImportType;
  sourceAccountId: string;
  fileHash: string;
  mappingKey?: string;
  sourceAccountIds?: string[];
  fileName: string;
  mappingVersion: number;
  dateConvention: CreditDateConvention;
  sourceTimezone: string;
  periodStart: string;
  periodEnd: string;
  status: DatasetRevisionStatus;
  replacesRevisionId: string | null;
  rowCount: number;
  createdAt: string;
  errors: ImportRowError[];
}

export interface CampaignDailyFact {
  id: string;
  revisionId: string;
  clientId: string;
  sourceAccountId: string;
  campaignId: string;
  campaignName: string;
  date: string; // YYYY-MM-DD in declared source/account timezone
  currency: string;
  spend: number; // stored to 4dp precision
  impressions: number;
  clicks: number;
}

export interface ConversionDailyFact {
  id: string;
  revisionId: string;
  clientId: string;
  sourceAccountId: string;
  campaignId: string | null; // null/blank = aggregate coverage, never added to campaign-grain sums
  eventKey: string;
  definitionId: string;
  date: string;
  conversions: number;
  conversionValue: number | null;
  currency: string;
  attributionWindow: string;
  creditDateConvention: CreditDateConvention;
}

export interface RuleConfig {
  id: string;
  clientId: string;
  version: number;
  aud01ExpectedCadenceDays: number;
  aud02SpendFloor: number;
  aud03DiscrepancyPctThreshold: number;
  aud03MinComparisonConversions: number;
  aud04RequireCampaignAttribution: boolean;
  aud05EfficiencyVariancePctThreshold: number;
  aud05MinConversionsPerPeriod: number;
  updatedAt: string;
}

export interface AuditRuleProvenance {
  periodStart: string;
  periodEnd: string;
  revisionIds: string[];
  definitionId: string | null;
  comparisonDefinitionId: string | null;
  scopedAccountIds: string[];
  missingDates?: string[];
  unmappedCampaignIds?: string[];
  previousPeriodStart?: string;
  previousPeriodEnd?: string;
}

export interface AuditRuleResult {
  id: string;
  runId: string;
  ruleId: RuleId;
  ruleName: string;
  status: RuleOutcomeStatus;
  severity: Severity;
  observedValue: string;
  thresholdValue: string;
  numerator: number | null;
  denominator: number | null;
  reason: string;
  recommendation: string;
  provenance: AuditRuleProvenance;
  evaluatedAt: string;
}

export interface AuditRun {
  id: string;
  clientId: string;
  workspaceId: string;
  createdBy: string;
  periodStart: string;
  periodEnd: string;
  definitionId: string;
  comparisonDefinitionId: string | null;
  scopeAccountIds: string[];
  /** 'all_accounts' when the run covered every connected account of the client, so finding
   * identity does not change when accounts are added or disconnected. */
  scopeKey?: string;
  revisionIds: string[];
  ruleConfigVersion: number;
  status: 'queued' | 'running' | 'completed' | 'failed';
  createdAt: string;
  completedAt: string | null;
  results: AuditRuleResult[];
}

export interface FindingEvidence {
  id: string;
  findingId: string;
  auditRunId: string;
  ruleResultId: string;
  observedValue: string;
  expectedValue: string;
  sourceWindow: string;
  summary: string;
  createdAt: string;
}

export interface FindingActivity {
  id: string;
  findingId: string;
  actorId: string;
  actorName: string;
  action: string;
  fromStatus: FindingStatus | null;
  toStatus: FindingStatus | null;
  note: string;
  createdAt: string;
}

export interface Finding {
  id: string;
  clientId: string;
  fingerprint: string;
  ruleId: RuleId;
  title: string;
  description: string;
  recommendation: string;
  severity: Severity;
  status: FindingStatus;
  assigneeId: string | null;
  dueDate: string | null;
  resolutionNote: string | null;
  verificationRationale: string | null;
  latestRunId: string;
  rowVersion: number;
  createdAt: string;
  updatedAt: string;
  evidence: FindingEvidence[];
  activity: FindingActivity[];
}

export interface MetricAvailability<T = number> {
  value: T | null;
  available: boolean;
  unavailableReason: string | null;
}

export interface OverviewMetricsSummary {
  spend: MetricAvailability<number>;
  impressions: MetricAvailability<number>;
  clicks: MetricAvailability<number>;
  ctr: MetricAvailability<number>;
  cpc: MetricAvailability<number>;
  platformConversions: MetricAvailability<number>;
  platformConversionValue: MetricAvailability<number>;
  conversionRate: MetricAvailability<number>;
  cpa: MetricAvailability<number>;
  roas: MetricAvailability<number>;
  independentConversions: MetricAvailability<number>;
  independentConversionValue: MetricAvailability<number>;
  discrepancyPct: MetricAvailability<number>;
  discrepancySignedCount: number | null;
  discrepancyEligible: boolean;
  discrepancyReason: string | null;
  currency: string | null;
  mixedCurrencies: string[];
  aggregateOnlyConversionCount: number;
  campaignGrainConversionCount: number;
}

export interface OverviewDailyPoint {
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  platformConversions: number;
  platformConversionValue: number;
  independentConversions: number;
  independentConversionValue: number;
}

export interface CampaignDrilldownRow {
  campaignId: string;
  campaignName: string;
  sourceAccountId: string;
  sourceLabel: string;
  provider: ProviderType;
  currency: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number | null;
  cpc: number | null;
  platformConversions: number;
  platformValue: number;
  independentConversions: number;
  cpa: number | null;
  roas: number | null;
}

export interface ReportSnapshot {
  publishedAt?: string | null;
  id: string;
  clientId: string;
  auditRunId: string;
  createdBy: string;
  templateVersion: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  currency: string | null;
  definitionName: string;
  comparisonDefinitionName: string | null;
  ruleVersion: number;
  revisionIds: string[];
  assumptions: string[];
  snapshotMetrics: OverviewMetricsSummary;
  snapshotCampaigns: CampaignDrilldownRow[];
  snapshotRuleResults: AuditRuleResult[];
  snapshotFindings: Array<{
    id: string;
    ruleId: RuleId;
    title: string;
    severity: Severity;
    status: FindingStatus;
    assigneeName: string | null;
    resolutionNote: string | null;
  }>;
  geminiDraftSummary: string | null;
  geminiApproved: boolean;
  geminiModel: string | null;
  createdAt: string;
}

export interface JobRecord {
  id: string;
  clientId: string;
  type: JobType;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  leaseUntil: string | null;
  idempotencyKey: string;
  progressCurrent: number;
  progressTotal: number;
  errorCategory: string | null;
  errorMessage: string | null;
  resultRefId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  workspaceId: string;
  clientId: string | null;
  actorId: string;
  actorEmail: string;
  event: string;
  scope: string;
  correlationId: string;
  details: string;
  createdAt: string;
}
