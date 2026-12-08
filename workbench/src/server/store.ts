import { ensureReferences } from './references.ts';
import crypto from 'crypto';
import { auditScopeKey, evaluateAuditRules, reconcileFindingsFromRun } from '../shared/auditEngine.ts';
import { type CsvMappingConfig, validateAndParseCsv } from '../shared/csv.ts';
import { describeTimezoneMismatch } from '../shared/timezones.ts';
import { computeOverviewMetrics, enumerateDates } from '../shared/metrics.ts';
import type {
  ConversionDefinition,
  ActivityLogEntry,
  AuditRun,
  CampaignDailyFact,
  Client,
  ConversionDailyFact,
  DatasetRevision,
  Finding,
  FindingStatus,
  ImportType,
  JobRecord,
  Membership,
  ReportSnapshot,
  Role,
  RuleConfig,
  SourceAccount,
  SourceAccountStatus,
  User,
  Workspace,
} from '../shared/types.ts';
import { createSeedData, type PmcasStoreData } from './seedData.ts';

/** Display names for the media source account created with a new client. */
const PROVIDER_LABELS: Record<SourceAccount['provider'], string> = {
  google_ads: 'Google Ads', meta_ads: 'Meta Ads', tiktok_ads: 'TikTok Ads', snapchat_ads: 'Snapchat Ads',
  ga4: 'GA4', backend_orders: 'Orders',
};
const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface SessionClaims {
  userId: string;
  email: string;
  iat: number;
  exp: number;
  sessionId?: string;
  credentialVersion?: string;
}

function importMappingKey(mapping: CsvMappingConfig) {
  return crypto.createHash('sha256').update(JSON.stringify({
    parserVersion: 2, dateConvention: mapping.dateConvention, sourceTimezone: mapping.sourceTimezone,
    defaultDefinitionId: mapping.defaultDefinitionId ?? null,
    ...(mapping.useDefinitionCreditDate ? { useDefinitionCreditDate: true } : {}),
    columnMap: Object.entries(mapping.columnMap ?? {}).sort(([left], [right]) => left.localeCompare(right)),
  })).digest('hex');
}

export class PmcasStore {
  data: PmcasStoreData;
  private signingSecret: Buffer;
  private storageMode: 'synthetic_preview' | 'postgres_durable';
  readonly demoMode: boolean;

  constructor(initialData?: PmcasStoreData, options?: { durable: boolean; demoMode: boolean; secret: Buffer }) {
    this.storageMode = options?.durable ? 'postgres_durable' : 'synthetic_preview';
    this.demoMode = options?.demoMode ?? true;
    this.data = initialData ?? createSeedData();
    const envSecret = process.env.PMCAS_SESSION_SECRET;
    this.signingSecret = options?.secret ?? (envSecret && envSecret.length >= 32
      ? Buffer.from(envSecret, 'utf8')
      : crypto.randomBytes(32));
  }

  ensureReferences() { return ensureReferences(this.data); }

  getStorageMode(): 'synthetic_preview' | 'postgres_durable' {
    return this.storageMode;
  }

  nextId(prefix: string): string {
    return prefix + '-' + crypto.randomUUID();
  }

  // --- Password hashing (scrypt) & token signing ---
  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }).toString('hex');
    return `scrypt-v2:${salt}:${derived}`;
  }

  verifyPassword(password: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    const modern = parts[0] === 'scrypt-v2';
    const [salt, hashHex] = modern ? parts.slice(1) : parts;
    if (!salt || !hashHex || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hashHex)) return false;
    const options = modern ? { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 } : undefined;
    const derived = crypto.scryptSync(password, salt, 64, options);
    const expected = Buffer.from(hashHex, 'hex');
    return crypto.timingSafeEqual(derived, expected);
  }

  issueSessionToken(user: User): string {
    const now = Math.floor(Date.now() / 1000);
    const claims: SessionClaims = {
      userId: user.id,
      email: user.email,
      iat: now,
      exp: now + 60 * 60 * 12,
      sessionId: crypto.randomUUID(),
      credentialVersion: this.credentialVersion(user.id),
    };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  verifySessionToken(token: string): SessionClaims | null {
    if (token.length > 4096) return null;
    const parts = token.split('.');
    if (parts.length !== 2 || !parts.every((part) => /^[A-Za-z0-9_-]+$/.test(part))) return null;
    const [payload, sig] = parts;
    // Compare the canonical base64url text, not decoded bytes: a lenient decode ignores the
    // spare bits of the final character, so several distinct strings map to one signature.
    // Accepting those variants would let a revoked token reappear under a new digest.
    const expectedSig = Buffer.from(crypto.createHmac('sha256', this.signingSecret).update(payload).digest('base64url'));
    const actualSig = Buffer.from(sig);
    if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) return null;
    try {
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionClaims;
      const now = Math.floor(Date.now() / 1000);
      if (!claims || typeof claims.userId !== 'string' || typeof claims.email !== 'string' ||
          !Number.isInteger(claims.iat) || !Number.isInteger(claims.exp) ||
          claims.iat > now + 30 || claims.exp <= now || claims.exp - claims.iat > 43200 ||
          claims.exp <= claims.iat) return null;
      const digest = crypto.createHash('sha256').update(token).digest('hex');
      if (this.data.revokedSessions?.some((session) => session.expiresAt > now &&
          (session.digest === digest || (typeof claims.sessionId === 'string' && session.sessionId === claims.sessionId)))) return null;
      if (claims.credentialVersion && claims.credentialVersion !== this.credentialVersion(claims.userId)) return null;
      return claims;
    } catch {
      return null;
    }
  }

  private credentialVersion(userId: string): string {
    const user = this.data.users.find((entry) => entry.id === userId);
    const credential = userId === 'user-nadia' && process.env.PMCAS_ADMIN_PASSCODE?.trim()
      ? process.env.PMCAS_ADMIN_PASSCODE.trim() : user?.passwordHash ?? '';
    return crypto.createHmac('sha256', this.signingSecret).update(credential).digest('hex');
  }

  revokeSessionToken(token: string) {
    const claims = this.verifySessionToken(token);
    if (!claims) return;
    const now = Math.floor(Date.now() / 1000);
    const sessions = (this.data.revokedSessions ?? []).filter((session) => session.expiresAt > now);
    sessions.push({
      digest: crypto.createHash('sha256').update(token).digest('hex'),
      ...(typeof claims.sessionId === 'string' ? { sessionId: claims.sessionId } : {}),
      expiresAt: claims.exp,
    });
    this.data.revokedSessions = sessions;
  }

  getUserById(userId: string): User | null {
    const u = this.data.users.find((x) => x.id === userId && x.active);
    if (!u) return null;
    const { passwordHash: _, ...publicUser } = u;
    return publicUser;
  }

  getAuthStatus() {
    const envPasscodeSet = Boolean(process.env.PMCAS_ADMIN_PASSCODE && process.env.PMCAS_ADMIN_PASSCODE.trim().length > 0);
    return {
      demoMode: this.demoMode,
      storageMode: this.storageMode,
      adminPasscodeConfigured: envPasscodeSet || this.data.adminClaimed,
      needsFirstRunClaim: !this.demoMode && !envPasscodeSet && !this.data.adminClaimed,
      setupTokenRequired: Boolean(process.env.PMCAS_SETUP_TOKEN?.trim()),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      geminiEnabled: process.env.PMCAS_ENABLE_GEMINI_SUMMARY === 'true',
    };
  }

  claimAdminPassword(password: string, email: string, name: string, setupToken?: string): { user: User; token: string } {
    const envPasscode = process.env.PMCAS_ADMIN_PASSCODE?.trim();
    if (this.demoMode || envPasscode || this.data.adminClaimed) {
      throw new HttpError(409, 'ADMIN_ALREADY_CLAIMED', 'Admin credentials are already configured.');
    }
    // On a hosted server the first visitor must not become the administrator: the operator's
    // setup token (PMCAS_SETUP_TOKEN, kept outside the app) is required for the first claim.
    const expectedToken = process.env.PMCAS_SETUP_TOKEN?.trim();
    if (expectedToken) {
      const given = crypto.createHash('sha256').update(setupToken ?? '').digest();
      const expected = crypto.createHash('sha256').update(expectedToken).digest();
      if (!crypto.timingSafeEqual(given, expected)) {
        throw new HttpError(403, 'SETUP_TOKEN_INVALID', 'Enter the setup code from the server configuration.');
      }
    }
    if (password.length < 12) {
      throw new HttpError(400, 'WEAK_PASSWORD', 'Passcode must be at least 12 characters.');
    }
    const admin = this.data.users.find((u) => u.id === 'user-nadia');
    if (!admin) {
      throw new HttpError(404, 'ADMIN_NOT_FOUND', 'Workspace admin account not found.');
    }
    if (this.data.users.some((user) => user.id !== admin.id && user.email.toLowerCase() === email.toLowerCase())) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'This email already belongs to an account.');
    }
    admin.email = email.trim().toLowerCase();
    admin.name = name.trim();
    admin.passwordHash = this.hashPassword(password);
    this.data.adminClaimed = true;
    const { passwordHash: _, ...publicUser } = admin;
    return { user: publicUser, token: this.issueSessionToken(publicUser) };
  }

  loginWithPassword(email: string, password: string): { user: User; token: string } {
    const userRow = this.data.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.active);
    if (!userRow) {
      crypto.scryptSync(password, 'pmcas-invalid-account', 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or passcode.');
    }
    const envPasscode = process.env.PMCAS_ADMIN_PASSCODE?.trim();
    // Env passcode overrides claimed fallback for admin
    if (envPasscode && userRow.id === 'user-nadia') {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPasscode, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or passcode.');
      }
      const { passwordHash: _, ...publicUser } = userRow;
      return { user: publicUser, token: this.issueSessionToken(publicUser) };
    }
    if (!userRow.passwordHash || !this.verifyPassword(password, userRow.passwordHash)) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or passcode.');
    }
    if (!userRow.passwordHash.startsWith('scrypt-v2:')) userRow.passwordHash = this.hashPassword(password);
    const { passwordHash: _, ...publicUser } = userRow;
    return { user: publicUser, token: this.issueSessionToken(publicUser) };
  }

  loginDemoPersona(userId: string): { user: User; token: string } {
    if (!this.demoMode) {
      throw new HttpError(403, 'DEMO_MODE_DISABLED', 'Preview persona sign-in is disabled.');
    }
    const user = this.getUserById(userId);
    if (!user || user.accountType === 'client' || user.issuer !== 'pmcas-preview') {
      throw new HttpError(404, 'USER_NOT_FOUND', 'Persona not found.');
    }
    return { user, token: this.issueSessionToken(user) };
  }

  // --- RBAC (default-deny) ---
  getEffectiveClientAccess(userId: string, clientId: string): {
    allowed: boolean;
    role: Role | null;
    canExport: boolean;
    client: Client | null;
  } {
    const client = this.data.clients.find((c) => c.id === clientId && c.active) ?? null;
    if (!client) {
      return { allowed: false, role: null, canExport: false, client: null };
    }

    const userMemberships = this.data.memberships.filter(
      (m) => m.userId === userId && m.workspaceId === client.workspaceId
    );
    const wsAdmin = userMemberships.find((m) => m.clientId === null && m.role === 'workspace_admin');
    if (wsAdmin) {
      return { allowed: true, role: 'workspace_admin', canExport: true, client };
    }
    const clientMem = userMemberships.find((m) => m.clientId === clientId);
    if (clientMem) {
      return { allowed: true, role: clientMem.role, canExport: clientMem.canExport, client };
    }
    return { allowed: false, role: null, canExport: false, client: null };
  }

  requireClientAccess(userId: string, clientId: string, minRole: Role = 'viewer') {
    const access = this.getEffectiveClientAccess(userId, clientId);
    if (!access.allowed || !access.client || !access.role) {
      throw new HttpError(403, 'CLIENT_ACCESS_DENIED', 'Access denied for this client scope.');
    }
    const rank: Record<Role, number> = { viewer: 1, analyst: 2, workspace_admin: 3 };
    if (rank[access.role] < rank[minRole]) {
      throw new HttpError(403, 'INSUFFICIENT_ROLE', `Action requires ${minRole} role.`);
    }
    return { client: access.client, role: access.role, canExport: access.canExport };
  }

  requireWorkspaceAdmin(userId: string, workspaceId: string) {
    const mem = this.data.memberships.find(
      (m) =>
        m.userId === userId &&
        m.workspaceId === workspaceId &&
        m.clientId === null &&
        m.role === 'workspace_admin'
    );
    if (!mem) {
      throw new HttpError(403, 'WORKSPACE_ADMIN_REQUIRED', 'Workspace administrator role is required.');
    }
    const ws = this.data.workspaces.find((w) => w.id === workspaceId);
    if (!ws) {
      throw new HttpError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
    }
    return ws;
  }

  listAuthorizedWorkspacesAndClients(userId: string) {
    const result: Array<{
      workspace: Workspace;
      isWorkspaceAdmin: boolean;
      clients: Array<Client & { role: Role; canExport: boolean }>;
    }> = [];

    for (const ws of this.data.workspaces) {
      const wsClients = this.data.clients.filter((c) => c.workspaceId === ws.id && c.active);
      const authorizedClients: Array<Client & { role: Role; canExport: boolean }> = [];
      const isWsAdmin = this.data.memberships.some((m) => m.workspaceId === ws.id && m.userId === userId && m.clientId === null && m.role === 'workspace_admin');

      for (const c of wsClients) {
        const access = this.getEffectiveClientAccess(userId, c.id);
        if (access.allowed && access.role) {
          authorizedClients.push({
            ...c,
            role: access.role,
            canExport: access.canExport,
          });
        }
      }

      if (authorizedClients.length > 0 || isWsAdmin) {
        result.push({
          workspace: ws,
          isWorkspaceAdmin: isWsAdmin,
          clients: authorizedClients,
        });
      }
    }
    return result;
  }

  logActivity(entry: Omit<ActivityLogEntry, 'id' | 'createdAt'>) {
    this.data.activityLog.unshift({
      ...entry,
      id: this.nextId('log'),
      createdAt: new Date().toISOString(),
    });
  }

  // --- Overview & Metrics ---
  getClientOverview(params: {
    userId: string;
    clientId: string;
    periodStart?: string;
    periodEnd?: string;
    definitionId?: string;
    comparisonDefinitionId?: string | null;
    accountIds?: string[];
    campaignId?: string | null;
  }) {
    const { client, role, canExport } = this.requireClientAccess(params.userId, params.clientId, 'viewer');
    const clientDefs = this.data.conversionDefinitions.filter((d) => d.clientId === client.id && d.active);
    const clientAccounts = this.data.sourceAccounts.filter((a) => a.clientId === client.id);
    const activeRevs = this.data.revisions.filter((r) => r.clientId === client.id && r.status === 'active');
    const activeRevIds = new Set(activeRevs.map((r) => r.id));

    const activeCampaignFacts = this.data.campaignFacts.filter(
      (f) => f.clientId === client.id && activeRevIds.has(f.revisionId)
    );
    const activeConversionFacts = this.data.conversionFacts.filter(
      (f) => f.clientId === client.id && activeRevIds.has(f.revisionId)
    );

    const periodStart = params.periodStart || '2026-11-08';
    const periodEnd = params.periodEnd || '2026-11-14';
    const requestedDays = enumerateDates(periodStart, periodEnd);
    if (!requestedDays.length || requestedDays.length > 366 ||
        requestedDays[0] !== periodStart || requestedDays[requestedDays.length - 1] !== periodEnd) {
      throw new HttpError(400, 'INVALID_PERIOD', 'Choose a valid date range of at most 366 days.');
    }
    if (params.accountIds?.some((id) => !clientAccounts.some((account) => account.id === id)) ||
        params.definitionId && !clientDefs.some((definition) => definition.id === params.definitionId) ||
        params.comparisonDefinitionId && !clientDefs.some((definition) => definition.id === params.comparisonDefinitionId)) {
      throw new HttpError(400, 'INVALID_SCOPE', 'Choose accounts and definitions from this client.');
    }
    const selectedDef =
      clientDefs.find((d) => d.id === params.definitionId) ??
      clientDefs.find((d) => d.origin === 'ad_platform') ??
      clientDefs[0];
    const comparisonDef =
      params.comparisonDefinitionId === null
        ? null
        : clientDefs.find((d) => d.id === params.comparisonDefinitionId) ??
          clientDefs.find((d) => d.origin === 'independent_analytics') ??
          null;

    const overview = computeOverviewMetrics({
      periodStart,
      periodEnd,
      campaignFacts: activeCampaignFacts,
      conversionFacts: activeConversionFacts,
      sourceAccounts: clientAccounts,
      definitions: clientDefs,
      selectedDefinitionId: selectedDef?.id ?? '',
      comparisonDefinitionId: comparisonDef?.id ?? null,
      filterAccountIds: params.accountIds,
      filterCampaignId: params.campaignId ?? null,
      fxConfigured: client.fxConfigured,
    });

    return {
      client,
      role,
      canExport,
      periodStart,
      periodEnd,
      selectedDefinition: selectedDef ?? null,
      comparisonDefinition: comparisonDef ?? null,
      sourceAccounts: clientAccounts,
      definitions: clientDefs,
      activeRevisionIds: Array.from(activeRevIds),
      timezoneNote: describeTimezoneMismatch(
        activeRevs
          .filter((r) => r.periodStart <= periodEnd && r.periodEnd >= periodStart)
          .filter((r) => !params.accountIds?.length || this.revisionAccountIds(r).some((id) => params.accountIds!.includes(id)))
          .map((r) => r.sourceTimezone),
        client.reportingTimezone,
      ),
      ...overview,
    };
  }

  private revisionAccountIds(revision: DatasetRevision): string[] {
    if (revision.sourceAccountIds) return revision.sourceAccountIds;
    const facts = revision.type === 'campaign_csv' ? this.data.campaignFacts : this.data.conversionFacts;
    return [...new Set([revision.sourceAccountId, ...facts
      .filter((fact) => fact.revisionId === revision.id).map((fact) => fact.sourceAccountId)])];
  }

  // --- Imports & Revisions (UI-04) ---
  getClientDataInventory(userId: string, clientId: string) {
    const { client } = this.requireClientAccess(userId, clientId, 'viewer');
    return {
      client,
      sourceAccounts: this.data.sourceAccounts.filter((a) => a.clientId === client.id),
      definitions: this.data.conversionDefinitions.filter((d) => d.clientId === client.id),
      revisions: this.data.revisions
        .filter((r) => r.clientId === client.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      jobs: this.data.jobs
        .filter((j) => j.clientId === client.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }

  private activeDefinitionLookups(clientId: string) {
    const defByKey: Record<string, string> = Object.create(null);
    const definitionsById: Record<string, ConversionDefinition> = Object.create(null);
    this.data.conversionDefinitions
      .filter((d) => d.clientId === clientId && d.active)
      .forEach((d) => {
        defByKey[d.sourceEventKey] = d.id;
        definitionsById[d.id] = d;
      });
    return { defByKey, definitionsById };
  }

  previewCsvImport(params: {
    userId: string;
    clientId: string;
    rawCsv: string;
    type: ImportType;
    sourceAccountId: string;
    mapping: CsvMappingConfig;
  }) {
    const { client } = this.requireClientAccess(params.userId, params.clientId, 'analyst');
    if (params.mapping.defaultDefinitionId && !this.data.conversionDefinitions.some((definition) =>
      definition.id === params.mapping.defaultDefinitionId && definition.clientId === client.id && definition.active)) {
      throw new HttpError(400, 'INVALID_DEFINITION', 'Choose a conversion definition from this client.');
    }
    const account = this.data.sourceAccounts.find(
      (a) => a.id === params.sourceAccountId && a.clientId === client.id
    );
    if (!account) {
      throw new HttpError(404, 'SOURCE_ACCOUNT_NOT_FOUND', 'Scoped source account not found.');
    }

    const { defByKey, definitionsById } = this.activeDefinitionLookups(client.id);

    const validation = validateAndParseCsv({
      rawCsv: params.rawCsv,
      type: params.type,
      clientId: client.id,
      sourceAccountId: account.id,
      sourceAccountIdsByExternalId: Object.fromEntries(this.data.sourceAccounts
        .filter((source) => source.clientId === client.id)
        .map((source) => [source.externalAccountId, source.id])),
      allowedExternalAccountIds: params.type === 'campaign_csv' ? [account.externalAccountId] : this.data.sourceAccounts.filter((source) => source.clientId === client.id).map((source) => source.externalAccountId),
      mapping: params.mapping,
      definitionByEventKey: defByKey,
      definitionsById,
    });

    const importedAccountIds = [...new Set((params.type === 'campaign_csv'
      ? validation.campaignFacts : validation.conversionFacts).map((fact) => fact.sourceAccountId))];
    const periodStart = validation.detectedPeriodStart;
    const periodEnd = validation.detectedPeriodEnd;

    // Detect replacement impact on active revisions
    const overlappingActive =
      periodStart && periodEnd
        ? this.data.revisions.filter(
            (r) =>
              r.clientId === client.id &&
              r.status === 'active' &&
              r.type === params.type &&
              this.revisionAccountIds(r).some((id) => importedAccountIds.includes(id)) &&
              !(r.periodEnd < periodStart || r.periodStart > periodEnd)
          )
        : [];

    // Check for ambiguous partial overlap vs exact/superset replacement
    const partialOverlap = overlappingActive.some(
      (r) => this.revisionAccountIds(r).some((id) => !importedAccountIds.includes(id)) || !(periodStart! <= r.periodStart && periodEnd! >= r.periodEnd)
    );

    const fileHash = crypto.createHash('sha256').update(params.rawCsv.replace(/\r\n?/g, '\n').trim()).digest('hex');
    const duplicateBatch = this.data.revisions.find(
      (r) =>
        r.clientId === client.id &&
        r.sourceAccountId === account.id &&
        r.type === params.type &&
        r.fileHash === fileHash &&
        r.mappingKey === importMappingKey(params.mapping) &&
        r.status === 'active'
    );

    return {
      valid: validation.valid && !partialOverlap,
      headers: validation.headers,
      detectedPeriodStart: periodStart,
      detectedPeriodEnd: periodEnd,
      rowCount: validation.rowCount,
      errors: [
        ...validation.errors,
        ...(partialOverlap
          ? [
              {
                line: 1,
                code: 'AMBIGUOUS_PARTIAL_OVERLAP',
                field: 'date',
                message: `Upload period (${periodStart}..${periodEnd}) partially overlaps existing active revision without covering it completely. Upload a full replacement covering the active period and all source accounts.`,
              },
            ]
          : []),
      ],
      warnings: [describeTimezoneMismatch([params.mapping.sourceTimezone], client.reportingTimezone)]
        .filter((warning): warning is string => warning !== null),
      previewRows: validation.previewRows,
      willReplaceRevisions: overlappingActive.map((r) => ({
        id: r.id,
        fileName: r.fileName,
        periodStart: r.periodStart,
        periodEnd: r.periodEnd,
        rowCount: r.rowCount,
      })),
      idempotentDuplicateRevisionId: duplicateBatch?.id ?? null,
    };
  }

  commitCsvImport(params: {
    userId: string;
    clientId: string;
    rawCsv: string;
    fileName: string;
    type: ImportType;
    sourceAccountId: string;
    mapping: CsvMappingConfig;
    idempotencyKey: string;
    correlationId: string;
  }): { job: JobRecord; revision: DatasetRevision; idempotentReplay: boolean } {
    const { client } = this.requireClientAccess(params.userId, params.clientId, 'analyst');
    if (params.mapping.defaultDefinitionId && !this.data.conversionDefinitions.some((definition) =>
      definition.id === params.mapping.defaultDefinitionId && definition.clientId === client.id && definition.active)) {
      throw new HttpError(400, 'INVALID_DEFINITION', 'Choose a conversion definition from this client.');
    }
    const actor = this.getUserById(params.userId)!;

    // 1. Check idempotency key first
    const existingJob = this.data.jobs.find(
      (j) => j.clientId === client.id && j.type === 'import_csv' && j.idempotencyKey === params.idempotencyKey
    );
    if (existingJob && existingJob.status === 'completed' && existingJob.resultRefId) {
      const existingRev = this.data.revisions.find((r) => r.id === existingJob.resultRefId)!;
      return { job: existingJob, revision: existingRev, idempotentReplay: true };
    }

    const account = this.data.sourceAccounts.find(
      (a) => a.id === params.sourceAccountId && a.clientId === client.id
    );
    if (!account) {
      throw new HttpError(404, 'SOURCE_ACCOUNT_NOT_FOUND', 'Scoped source account not found.');
    }

    const normalizedCsv = params.rawCsv.replace(/\r\n?/g, '\n').trim();
    const fileHash = crypto.createHash('sha256').update(normalizedCsv).digest('hex');

    // 2. Check identical normalized file + mapping + scope
    const sameFileRev = this.data.revisions.find(
      (r) =>
        r.clientId === client.id &&
        r.sourceAccountId === account.id &&
        r.type === params.type &&
        r.fileHash === fileHash &&
        r.mappingKey === importMappingKey(params.mapping) &&
        r.status === 'active'
    );
    if (sameFileRev) {
      const job: JobRecord = {
        id: this.nextId('job'),
        clientId: client.id,
        type: 'import_csv',
        status: 'completed',
        attempts: 1,
        maxAttempts: 3,
        leaseUntil: null,
        idempotencyKey: params.idempotencyKey,
        progressCurrent: sameFileRev.rowCount,
        progressTotal: sameFileRev.rowCount,
        errorCategory: null,
        errorMessage: null,
        resultRefId: sameFileRev.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.data.jobs.push(job);
      return { job, revision: sameFileRev, idempotentReplay: true };
    }

    const { defByKey, definitionsById } = this.activeDefinitionLookups(client.id);

    const validation = validateAndParseCsv({
      rawCsv: normalizedCsv,
      type: params.type,
      clientId: client.id,
      sourceAccountId: account.id,
      sourceAccountIdsByExternalId: Object.fromEntries(this.data.sourceAccounts
        .filter((source) => source.clientId === client.id)
        .map((source) => [source.externalAccountId, source.id])),
      allowedExternalAccountIds: params.type === 'campaign_csv' ? [account.externalAccountId] : this.data.sourceAccounts.filter((source) => source.clientId === client.id).map((source) => source.externalAccountId),
      mapping: params.mapping,
      definitionByEventKey: defByKey,
      definitionsById,
    });

    const now = new Date().toISOString();
    const job: JobRecord = {
      id: this.nextId('job'),
      clientId: client.id,
      type: 'import_csv',
      status: 'running',
      attempts: 1,
      maxAttempts: 3,
      leaseUntil: new Date(Date.now() + 30000).toISOString(),
      idempotencyKey: params.idempotencyKey,
      progressCurrent: 0,
      progressTotal: validation.rowCount,
      errorCategory: null,
      errorMessage: null,
      resultRefId: null,
      createdAt: now,
      updatedAt: now,
    };
    this.data.jobs.push(job);

    if (!validation.valid || !validation.detectedPeriodStart || !validation.detectedPeriodEnd) {
      const rejectedRev: DatasetRevision = {
        id: this.nextId('rev'),
        clientId: client.id,
        uploadedBy: actor.id,
        type: params.type,
        sourceAccountId: account.id,
        fileHash,
        mappingKey: importMappingKey(params.mapping),
        fileName: params.fileName,
        mappingVersion: 2,
        dateConvention: params.mapping.dateConvention,
        sourceTimezone: params.mapping.sourceTimezone,
        periodStart: validation.detectedPeriodStart ?? '',
        periodEnd: validation.detectedPeriodEnd ?? '',
        status: 'rejected',
        replacesRevisionId: null,
        rowCount: validation.rowCount,
        createdAt: now,
        errors: validation.errors,
      };
      this.data.revisions.push(rejectedRev);
      job.status = 'failed';
      job.leaseUntil = null;
      job.errorCategory = 'VALIDATION_ERROR';
      job.errorMessage = `${validation.errors.length} row validation error(s). Active revision left intact.`;
      job.resultRefId = rejectedRev.id;
      job.updatedAt = new Date().toISOString();

      this.logActivity({
        workspaceId: client.workspaceId,
        clientId: client.id,
        actorId: actor.id,
        actorEmail: actor.email,
        event: 'import_rejected',
        scope: `client:${client.id}`,
        correlationId: params.correlationId,
        details: `Rejected ${params.fileName} with ${validation.errors.length} validation error(s).`,
      });
      return { job, revision: rejectedRev, idempotentReplay: false };
    }

    const importedAccountIds = [...new Set((params.type === 'campaign_csv'
      ? validation.campaignFacts : validation.conversionFacts).map((fact) => fact.sourceAccountId))];
    const periodStart = validation.detectedPeriodStart;
    const periodEnd = validation.detectedPeriodEnd;

    // Check overlapping revisions atomically
    const overlappingActive = this.data.revisions.filter(
      (r) =>
        r.clientId === client.id &&
        r.status === 'active' &&
        r.type === params.type &&
        this.revisionAccountIds(r).some((id) => importedAccountIds.includes(id)) &&
        !(r.periodEnd < periodStart || r.periodStart > periodEnd)
    );

    const partialOverlap = overlappingActive.some(
      (r) => this.revisionAccountIds(r).some((id) => !importedAccountIds.includes(id)) || !(periodStart <= r.periodStart && periodEnd >= r.periodEnd)
    );

    if (partialOverlap) {
      job.status = 'failed';
      job.leaseUntil = null;
      job.errorCategory = 'OVERLAP_ERROR';
      job.errorMessage = 'Ambiguous partial period overlap is disallowed.';
      job.updatedAt = new Date().toISOString();
      throw new HttpError(409, 'AMBIGUOUS_PARTIAL_OVERLAP', job.errorMessage);
    }

    // Activate new revision and supersede old overlapping active revision(s)
    const revId = this.nextId('rev');
    let replacedId: string | null = null;
    for (const old of overlappingActive) {
      old.status = 'superseded';
      replacedId = old.id;
    }

    const newRev: DatasetRevision = {
      id: revId,
      clientId: client.id,
      uploadedBy: actor.id,
      type: params.type,
      sourceAccountId: account.id,
      sourceAccountIds: importedAccountIds,
      fileHash,
      mappingKey: importMappingKey(params.mapping),
      fileName: params.fileName,
      mappingVersion: 2,
      dateConvention: params.mapping.dateConvention,
      sourceTimezone: params.mapping.sourceTimezone,
      periodStart,
      periodEnd,
      status: 'active',
      replacesRevisionId: replacedId,
      rowCount: validation.rowCount,
      createdAt: now,
      errors: [],
    };
    this.data.revisions.push(newRev);

    if (params.type === 'campaign_csv') {
      for (const row of validation.campaignFacts) {
        this.data.campaignFacts.push({
          ...row,
          id: this.nextId('cf'),
          revisionId: revId,
        });
      }
    } else {
      for (const row of validation.conversionFacts) {
        this.data.conversionFacts.push({
          ...row,
          id: this.nextId('cv'),
          revisionId: revId,
        });
      }
    }

    account.lastSyncedAt = now;
    if (account.status === 'disconnected' || account.status === 'stale') {
      account.status = 'csv_manual';
    }

    job.status = 'completed';
    job.leaseUntil = null;
    job.progressCurrent = validation.rowCount;
    job.resultRefId = revId;
    job.updatedAt = new Date().toISOString();

    this.logActivity({
      workspaceId: client.workspaceId,
      clientId: client.id,
      actorId: actor.id,
      actorEmail: actor.email,
      event: replacedId ? 'import_revision_replaced' : 'import_committed',
      scope: `client:${client.id}`,
      correlationId: params.correlationId,
      details: `Committed ${params.fileName} (${validation.rowCount} rows, ${periodStart}..${periodEnd}) as ${revId}${replacedId ? ` replacing ${replacedId}` : ''}.`,
    });

    return { job, revision: newRev, idempotentReplay: false };
  }

  // --- Audits & Jobs (UI-05) ---
  listAuditRuns(userId: string, clientId: string) {
    this.requireClientAccess(userId, clientId, 'viewer');
    return this.data.auditRuns
      .filter((r) => r.clientId === clientId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  startAuditRun(params: {
    userId: string;
    clientId: string;
    periodStart: string;
    periodEnd: string;
    definitionId: string;
    comparisonDefinitionId: string | null;
    scopeAccountIds: string[];
    idempotencyKey?: string;
    correlationId: string;
  }): { run: AuditRun; job: JobRecord } {
    const { client } = this.requireClientAccess(params.userId, params.clientId, 'analyst');
    const actor = this.getUserById(params.userId)!;

    const idemKey =
      params.idempotencyKey ||
      `audit:${client.id}:${params.periodStart}:${params.periodEnd}:${params.definitionId}:${params.comparisonDefinitionId ?? 'none'}:${Date.now()}`;

    const existingJob = this.data.jobs.find(
      (j) => j.clientId === client.id && j.type === 'audit_run' && j.idempotencyKey === idemKey
    );
    if (existingJob?.resultRefId) {
      const existingRun = this.data.auditRuns.find((r) => r.id === existingJob.resultRefId)!;
      return { run: existingRun, job: existingJob };
    }

    const definitions = this.data.conversionDefinitions.filter((entry) => entry.clientId === client.id && entry.active);
    if (!definitions.some((entry) => entry.id === params.definitionId && entry.origin === 'ad_platform') ||
        (params.comparisonDefinitionId && !definitions.some((entry) => entry.id === params.comparisonDefinitionId && entry.origin === 'independent_analytics'))) {
      throw new HttpError(400, 'INVALID_DEFINITION', 'Choose conversion definitions from this client.');
    }
    if (params.scopeAccountIds.some((id) => !this.data.sourceAccounts.some((account) => account.id === id && account.clientId === client.id))) {
      throw new HttpError(400, 'INVALID_ACCOUNT_SCOPE', 'Choose source accounts from this client.');
    }
    const days = (Date.parse(params.periodEnd) - Date.parse(params.periodStart)) / 86400000;
    if (!Number.isInteger(days) || days < 0 || days > 365 ||
        new Date(params.periodStart).toISOString().slice(0, 10) !== params.periodStart ||
        new Date(params.periodEnd).toISOString().slice(0, 10) !== params.periodEnd) {
      throw new HttpError(400, 'INVALID_PERIOD', 'Choose an audit period of at most 366 days.');
    }
    const activeRevs = this.data.revisions.filter((r) => r.clientId === client.id && r.status === 'active');
    const activeRevIds = activeRevs.map((r) => r.id);
    const ruleConfig =
      this.data.ruleConfigs
        .filter((rc) => rc.clientId === client.id)
        .sort((a, b) => b.version - a.version)[0];

    if (!ruleConfig) {
      throw new HttpError(500, 'RULE_CONFIG_MISSING', 'Client rule configuration not found.');
    }

    const now = new Date().toISOString();
    const runId = this.nextId('run');
    const run: AuditRun = {
      id: runId,
      clientId: client.id,
      workspaceId: client.workspaceId,
      createdBy: actor.id,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      definitionId: params.definitionId,
      comparisonDefinitionId: params.comparisonDefinitionId,
      scopeAccountIds: params.scopeAccountIds,
      scopeKey: auditScopeKey(params.scopeAccountIds, this.data.sourceAccounts
        .filter((account) => account.clientId === client.id && account.status !== 'disconnected')
        .map((account) => account.id)),
      revisionIds: activeRevIds,
      ruleConfigVersion: ruleConfig.version,
      status: 'queued',
      createdAt: now,
      completedAt: null,
      results: [],
    };
    this.data.auditRuns.push(run);

    const job: JobRecord = {
      id: this.nextId('job'),
      clientId: client.id,
      type: 'audit_run',
      status: 'queued',
      attempts: 0,
      maxAttempts: 3,
      leaseUntil: null,
      idempotencyKey: idemKey,
      progressCurrent: 0,
      progressTotal: 5,
      errorCategory: null,
      errorMessage: null,
      resultRefId: runId,
      createdAt: now,
      updatedAt: now,
    };
    this.data.jobs.push(job);

    if (this.storageMode === 'synthetic_preview') {
      this.executeAuditJob(job.id, actor.id, actor.name, params.correlationId);
    }

    return { run, job };
  }

  executeAuditJob(jobId: string, actorId: string, actorName: string, correlationId: string) {
    const job = this.data.jobs.find((j) => j.id === jobId);
    if (!job || job.status === 'completed') return;
    const run = this.data.auditRuns.find((r) => r.id === job.resultRefId);
    if (!run) return;
    const client = this.data.clients.find((c) => c.id === run.clientId)!;
    const ruleConfig =
      this.data.ruleConfigs.find((rc) => rc.clientId === client.id && rc.version === run.ruleConfigVersion);

    job.attempts += 1;
    job.status = 'running';
    job.leaseUntil = new Date(Date.now() + 30000).toISOString();
    job.updatedAt = new Date().toISOString();
    run.status = 'running';

    try {
      if (!ruleConfig) throw new Error('Saved rule configuration is unavailable.');
      const revSet = new Set(run.revisionIds);
      const results = evaluateAuditRules({
        runId: run.id,
        client,
        periodStart: run.periodStart,
        periodEnd: run.periodEnd,
        definitionId: run.definitionId,
        comparisonDefinitionId: run.comparisonDefinitionId,
        scopeAccountIds: run.scopeAccountIds,
        revisionIds: run.revisionIds,
        ruleConfig,
        sourceAccounts: this.data.sourceAccounts.filter((a) => a.clientId === client.id),
        definitions: this.data.conversionDefinitions.filter((d) => d.clientId === client.id),
        revisions: this.data.revisions.filter((r) => r.clientId === client.id),
        campaignFacts: this.data.campaignFacts.filter((f) => f.clientId === client.id && revSet.has(f.revisionId)),
        conversionFacts: this.data.conversionFacts.filter((f) => f.clientId === client.id && revSet.has(f.revisionId)),
      });

      const completedAt = new Date().toISOString();
      run.results = results;
      run.status = 'completed';
      run.completedAt = completedAt;

      const otherClientFindings = this.data.findings.filter((f) => f.clientId !== client.id);
      const clientFindings = this.data.findings.filter((f) => f.clientId === client.id);
      const reconciled = reconcileFindingsFromRun({
        run,
        existingFindings: clientFindings,
        actorId,
        actorName,
        idFactory: () => this.nextId('fnd'),
      });
      this.data.findings = [...otherClientFindings, ...reconciled];

      job.status = 'completed';
      job.leaseUntil = null;
      job.progressCurrent = results.length;
      job.updatedAt = completedAt;

      const actor = this.getUserById(actorId);
      this.logActivity({
        workspaceId: client.workspaceId,
        clientId: client.id,
        actorId,
        actorEmail: actor?.email ?? actorName,
        event: 'audit_run_completed',
        scope: `client:${client.id}`,
        correlationId,
        details: `Completed audit run ${run.id} (${run.periodStart}..${run.periodEnd}). Fails: ${results.filter((r) => r.status === 'fail').length}.`,
      });
    } catch (err) {
      job.status = 'failed';
      job.leaseUntil = null;
      job.errorCategory = 'AUDIT_EVALUATION_ERROR';
      job.errorMessage = err instanceof Error ? err.message : 'Audit evaluation failed.';
      job.updatedAt = new Date().toISOString();
      run.status = 'failed';
    }
  }

  getJobStatus(userId: string, clientId: string, jobId: string) {
    this.requireClientAccess(userId, clientId, 'viewer');
    const job = this.data.jobs.find((j) => j.id === jobId && j.clientId === clientId);
    if (!job) {
      throw new HttpError(404, 'JOB_NOT_FOUND', 'Job not found in client scope.');
    }
    return job;
  }

  // --- Findings (UI-06) ---
  listFindings(userId: string, clientId: string) {
    this.requireClientAccess(userId, clientId, 'viewer');
    const client = this.data.clients.find((c) => c.id === clientId)!;
    const assignableUsers = this.data.users
      .filter((u) => this.getEffectiveClientAccess(u.id, clientId).allowed)
      .map(({ passwordHash: _, ...u }) => u);

    const findings = this.data.findings
      .filter((f) => f.clientId === clientId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    return { client, findings, assignableUsers };
  }

  updateFinding(params: {
    userId: string;
    clientId: string;
    findingId: string;
    expectedRowVersion: number;
    status?: FindingStatus;
    assigneeId?: string | null;
    dueDate?: string | null;
    resolutionNote?: string | null;
    verificationRationale?: string | null;
    note?: string;
    correlationId: string;
  }): Finding {
    const { client } = this.requireClientAccess(params.userId, params.clientId, 'analyst');
    const actor = this.getUserById(params.userId)!;
    const finding = this.data.findings.find(
      (f) => f.id === params.findingId && f.clientId === client.id
    );
    if (!finding) {
      throw new HttpError(404, 'FINDING_NOT_FOUND', 'Finding not found in client scope.');
    }

    if (finding.rowVersion !== params.expectedRowVersion) {
      throw new HttpError(
        409,
        'STALE_ROW_VERSION',
        `Finding was modified concurrently (expected version ${params.expectedRowVersion}, current ${finding.rowVersion}). Refresh and retry.`
      );
    }

    const now = new Date().toISOString();
    const prevStatus = finding.status;

    if (params.assigneeId !== undefined) {
      if (params.assigneeId !== null && !this.getEffectiveClientAccess(params.assigneeId, client.id).allowed) {
        throw new HttpError(400, 'INVALID_ASSIGNEE', 'Assignee does not have access to this client.');
      }
      finding.assigneeId = params.assigneeId;
    }

    if (params.dueDate !== undefined) {
      finding.dueDate = params.dueDate;
    }

    if (params.resolutionNote !== undefined) {
      finding.resolutionNote = params.resolutionNote;
    }

    if (params.status && params.status !== prevStatus) {
      // Enforce lifecycle rules (§9)
      if (params.status === 'verified') {
        const hasPassingEvidence = finding.evidence.some((e) =>
          e.summary.startsWith('Passing check recorded')
        );
        const rationale = (params.verificationRationale ?? params.note ?? '').trim();
        if (!hasPassingEvidence && rationale.length < 12) {
          throw new HttpError(
            400,
            'VERIFICATION_EVIDENCE_REQUIRED',
            'Verification requires either a newer passing comparable audit run or an explicit rationale (at least 12 characters).'
          );
        }
        finding.verificationRationale = rationale || 'Verified against newer passing audit evidence.';
      }

      if (params.status === 'dismissed') {
        const note = (params.note ?? params.resolutionNote ?? '').trim();
        if (note.length < 6) {
          throw new HttpError(
            400,
            'DISMISSAL_NOTE_REQUIRED',
            'Dismissing a finding requires an evidence note (at least 6 characters).'
          );
        }
      }

      if (params.status === 'open' && (prevStatus === 'verified' || prevStatus === 'dismissed' || prevStatus === 'resolved')) {
        const reason = (params.note ?? '').trim();
        if (reason.length < 5) {
          throw new HttpError(
            400,
            'REOPEN_REASON_REQUIRED',
            'Reopening a finding requires a reason.'
          );
        }
      }

      finding.status = params.status;
      finding.activity.push({
        id: this.nextId('act'),
        findingId: finding.id,
        actorId: actor.id,
        actorName: actor.name,
        action: `status_${params.status}`,
        fromStatus: prevStatus,
        toStatus: params.status,
        note: params.note || params.verificationRationale || params.resolutionNote || `Changed status to ${params.status}.`,
        createdAt: now,
      });
    } else if (params.note || params.assigneeId !== undefined || params.dueDate !== undefined || params.resolutionNote !== undefined) {
      const assigneeName = finding.assigneeId
        ? this.data.users.find((u) => u.id === finding.assigneeId)?.name ?? finding.assigneeId
        : 'Unassigned';
      finding.activity.push({
        id: this.nextId('act'),
        findingId: finding.id,
        actorId: actor.id,
        actorName: actor.name,
        action: 'finding_updated',
        fromStatus: prevStatus,
        toStatus: finding.status,
        note:
          params.note ||
          `Updated assignment/details (Assignee: ${assigneeName}${finding.dueDate ? `, Due: ${finding.dueDate}` : ''}).`,
        createdAt: now,
      });
    }

    finding.rowVersion += 1;
    finding.updatedAt = now;

    this.logActivity({
      workspaceId: client.workspaceId,
      clientId: client.id,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'finding_updated',
      scope: `client:${client.id}`,
      correlationId: params.correlationId,
      details: `Updated finding ${finding.id} (${finding.ruleId}) status=${finding.status} v${finding.rowVersion}.`,
    });

    return finding;
  }

  // --- Reports (UI-07) ---
  listReports(userId: string, clientId: string) {
    const { client, canExport } = this.requireClientAccess(userId, clientId, 'viewer');
    const reports = this.data.reports
      .filter((r) => r.clientId === clientId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { client, canExport, reports };
  }

  createReportSnapshot(params: {
    userId: string;
    clientId: string;
    auditRunId: string;
    title?: string;
    correlationId: string;
  }): ReportSnapshot {
    const { client, canExport } = this.requireClientAccess(params.userId, params.clientId, 'analyst');
    if (!canExport) {
      throw new HttpError(403, 'EXPORT_PERMISSION_DENIED', 'User lacks export permission for this client.');
    }
    const actor = this.getUserById(params.userId)!;
    const run = this.data.auditRuns.find(
      (r) => r.id === params.auditRunId && r.clientId === client.id && r.status === 'completed'
    );
    if (!run) {
      throw new HttpError(404, 'AUDIT_RUN_NOT_FOUND', 'Completed audit run not found in client scope.');
    }

    // Reconstruct metrics using the exact immutable revisionIds captured in the audit run (AC-04)!
    const revSet = new Set(run.revisionIds);
    const overview = computeOverviewMetrics({
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      campaignFacts: this.data.campaignFacts.filter((f) => f.clientId === client.id && revSet.has(f.revisionId)),
      conversionFacts: this.data.conversionFacts.filter((f) => f.clientId === client.id && revSet.has(f.revisionId)),
      sourceAccounts: this.data.sourceAccounts.filter((a) => a.clientId === client.id),
      definitions: this.data.conversionDefinitions.filter((d) => d.clientId === client.id),
      selectedDefinitionId: run.definitionId,
      comparisonDefinitionId: run.comparisonDefinitionId,
      filterAccountIds: run.scopeAccountIds,
      fxConfigured: client.fxConfigured,
    });

    const primaryDef = this.data.conversionDefinitions.find((d) => d.id === run.definitionId);
    const compDef = run.comparisonDefinitionId
      ? this.data.conversionDefinitions.find((d) => d.id === run.comparisonDefinitionId)
      : null;

    const clientFindings = this.data.findings.filter((f) => f.clientId === client.id);

    const report: ReportSnapshot = {
      id: this.nextId('rep'),
      clientId: client.id,
      auditRunId: run.id,
      createdBy: actor.id,
      templateVersion: 'pmcas-report-v1',
      title: params.title?.trim() || `${client.name} · Audit Snapshot (${run.periodStart} to ${run.periodEnd})`,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      currency: overview.summary.currency,
      definitionName: primaryDef?.canonicalName ?? run.definitionId,
      comparisonDefinitionName: compDef?.canonicalName ?? null,
      ruleVersion: run.ruleConfigVersion,
      revisionIds: [...run.revisionIds],
      assumptions: [
        `Client reporting timezone: ${client.reportingTimezone}; Currency: ${overview.summary.currency ?? 'Mixed/Unavailable'}.`,
        `Audit snapshot bound to immutable dataset revisions: ${run.revisionIds.join(', ')}.`,
        `Deterministic rule-set v${run.ruleConfigVersion} evaluated on ${run.completedAt}.`,
      ],
      snapshotMetrics: overview.summary,
      snapshotCampaigns: overview.campaigns,
      snapshotRuleResults: run.results,
      snapshotFindings: clientFindings.map((f) => ({
        id: f.id,
        ruleId: f.ruleId,
        title: f.title,
        severity: f.severity,
        status: f.status,
        assigneeName: this.data.users.find((u) => u.id === f.assigneeId)?.name ?? null,
        resolutionNote: f.resolutionNote,
      })),
      geminiDraftSummary: null,
      geminiApproved: false,
      geminiModel: null,
      createdAt: new Date().toISOString(),
    };

    this.data.reports.push(report);

    this.logActivity({
      workspaceId: client.workspaceId,
      clientId: client.id,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'report_snapshot_created',
      scope: `client:${client.id}`,
      correlationId: params.correlationId,
      details: `Created report snapshot ${report.id} bound to run ${run.id}.`,
    });

    return report;
  }

  getAuthorizedReportForExport(userId: string, clientId: string, reportId: string): { client: Client; report: ReportSnapshot } {
    const { client, canExport } = this.requireClientAccess(userId, clientId, 'viewer');
    if (!canExport) {
      throw new HttpError(403, 'EXPORT_PERMISSION_DENIED', 'Export permission is required to download this report.');
    }
    const report = this.data.reports.find((r) => r.id === reportId && r.clientId === client.id);
    if (!report) {
      throw new HttpError(404, 'REPORT_NOT_FOUND', 'Report not found in client scope.');
    }
    return { client, report };
  }

  // --- Workspace Settings (UI-08) ---
  /** Sets or clears the partner branding on this workspace's client reports. Workspace administrators only. */
  setWorkspaceReportBranding(params: {
    userId: string; workspaceId: string; correlationId: string;
    branding: { partnerName: string; logoDataUrl: string | null } | null;
  }) {
    const workspace = this.requireWorkspaceAdmin(params.userId, params.workspaceId);
    workspace.reportBranding = params.branding
      ? { partnerName: params.branding.partnerName, logoDataUrl: params.branding.logoDataUrl, updatedAt: new Date().toISOString() }
      : null;
    const actor = this.getUserById(params.userId)!;
    this.logActivity({
      workspaceId: workspace.id, clientId: null, actorId: actor.id, actorEmail: actor.email,
      event: 'report_branding_updated', scope: 'workspace:' + workspace.id, correlationId: params.correlationId,
      details: params.branding ? 'Client report branding set to ' + params.branding.partnerName + '.' : 'Client report branding cleared.',
    });
    return workspace.reportBranding;
  }

  /** The report branding that applies to a client's reports, or null for PMCAS branding only. */
  reportBrandingForClient(clientId: string) {
    const client = this.data.clients.find((entry) => entry.id === clientId);
    const branding = this.data.workspaces.find((entry) => entry.id === client?.workspaceId)?.reportBranding;
    return branding ? { partnerName: branding.partnerName, logoDataUrl: branding.logoDataUrl } : null;
  }

  getWorkspaceSettings(userId: string, workspaceId: string) {
    const workspace = this.requireWorkspaceAdmin(userId, workspaceId);
    const clients = this.data.clients.filter((c) => c.workspaceId === workspaceId);
    const clientIds = new Set(clients.map((c) => c.id));
    return {
      workspace,
      clients,
      users: this.data.users.filter((u) => this.data.memberships.some((m) => m.workspaceId === workspaceId && m.userId === u.id)).map(({ passwordHash: _, ...u }) => u),
      memberships: this.data.memberships.filter((m) => m.workspaceId === workspaceId),
      sourceAccounts: this.data.sourceAccounts.filter((a) => clientIds.has(a.clientId)),
      conversionDefinitions: this.data.conversionDefinitions.filter((d) => clientIds.has(d.clientId)),
      ruleConfigs: this.data.ruleConfigs.filter((rc) => clientIds.has(rc.clientId)),
      activityLog: this.data.activityLog
        .filter((l) => l.workspaceId === workspaceId)
        .slice(0, 50),
    };
  }

  createClient(params: {
    userId: string;
    workspaceId: string;
    name: string;
    reportingTimezone: string;
    reportingCurrency: string;
    mediaProvider?: SourceAccount['provider'];
    mediaAccountId?: string;
    independentAccountId?: string;
    platformEvent?: string;
    independentEvent?: string;
    creditDateConvention?: 'click_date' | 'conversion_date';
    attributionWindow?: string;
    correlationId: string;
    /** Who the activity log names, when someone other than the administrator triggers it (self-registration). */
    activityActor?: { id: string; email: string };
  }): Client {
    this.requireWorkspaceAdmin(params.userId, params.workspaceId);
    const actor = params.activityActor ?? this.getUserById(params.userId)!;
    try { new Intl.DateTimeFormat('en', { timeZone: params.reportingTimezone }).format(); }
    catch { throw new HttpError(400, 'INVALID_TIMEZONE', 'Use a valid timezone such as Asia/Riyadh.'); }
    if (params.platformEvent && params.platformEvent === params.independentEvent) {
      throw new HttpError(400, 'DUPLICATE_EVENT_KEY', 'Use distinct event keys for the two conversion sources.');
    }
    if (params.mediaAccountId && params.mediaAccountId === params.independentAccountId) {
      throw new HttpError(400, 'DUPLICATE_ACCOUNT_ID', 'Use distinct IDs for the two source accounts.');
    }
    const clientId = this.nextId('client');
    const newClient: Client = {
      id: clientId,
      workspaceId: params.workspaceId,
      name: params.name.trim(),
      reportingTimezone: params.reportingTimezone.trim() || 'UTC',
      reportingCurrency: params.reportingCurrency.trim().toUpperCase() || 'USD',
      active: true,
      expectedDailyCadence: true,
      fxConfigured: false,
    };
    this.data.clients.push(newClient);

    this.data.sourceAccounts.push(
      {
        id: this.nextId('act'),
        clientId,
        provider: params.mediaProvider ?? 'google_ads',
        externalAccountId: params.mediaAccountId ?? clientId + "-media",
        label: `${PROVIDER_LABELS[params.mediaProvider ?? 'google_ads']} · ${newClient.name}`,
        timezone: newClient.reportingTimezone,
        currency: newClient.reportingCurrency,
        status: 'csv_manual',
        mode: 'campaign_media',
        lastSyncedAt: null,
      },
      {
        id: this.nextId('act'),
        clientId,
        provider: 'backend_orders',
        externalAccountId: params.independentAccountId ?? clientId + "-orders",
        label: `${ARABIC_SCRIPT.test(newClient.name) ? 'طلبات المتجر' : 'Store orders'} · ${newClient.name}`,
        timezone: newClient.reportingTimezone,
        currency: newClient.reportingCurrency,
        status: 'csv_manual',
        mode: 'independent_conversion',
        lastSyncedAt: null,
      }
    );

    this.data.conversionDefinitions.push(
      {
        id: this.nextId('def'),
        clientId,
        canonicalName: 'Platform conversion',
        sourceEventKey: params.platformEvent ?? 'purchase_platform',
        countSemantics: 'all_conversions',
        creditDateConvention: params.creditDateConvention ?? 'click_date',
        origin: 'ad_platform',
        attributionWindow: params.attributionWindow ?? '7d_click_1d_view',
        version: 1,
        active: true,
      },
      {
        id: this.nextId('def'),
        clientId,
        canonicalName: 'Independent conversion',
        sourceEventKey: params.independentEvent ?? 'order_confirmed',
        countSemantics: 'unique_orders',
        creditDateConvention: params.creditDateConvention ?? 'click_date',
        origin: 'independent_analytics',
        attributionWindow: params.attributionWindow ?? '7d_click_1d_view',
        version: 1,
        active: true,
      }
    );

    this.data.ruleConfigs.push({
      id: this.nextId('rc'),
      clientId,
      version: 1,
      aud01ExpectedCadenceDays: 7,
      aud02SpendFloor: 200,
      aud03DiscrepancyPctThreshold: 20,
      aud03MinComparisonConversions: 20,
      aud04RequireCampaignAttribution: true,
      aud05EfficiencyVariancePctThreshold: 25,
      aud05MinConversionsPerPeriod: 10,
      updatedAt: new Date().toISOString(),
    });

    this.logActivity({
      workspaceId: params.workspaceId,
      clientId,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'client_created',
      scope: `workspace:${params.workspaceId}`,
      correlationId: params.correlationId,
      details: `Created client "${newClient.name}" (${newClient.reportingCurrency}, ${newClient.reportingTimezone}).`,
    });

    return newClient;
  }

  updateRuleConfig(params: {
    userId: string;
    workspaceId: string;
    clientId: string;
    aud02SpendFloor: number;
    aud03DiscrepancyPctThreshold: number;
    aud03MinComparisonConversions: number;
    aud04RequireCampaignAttribution: boolean;
    aud05EfficiencyVariancePctThreshold: number;
    aud05MinConversionsPerPeriod: number;
    correlationId: string;
  }): RuleConfig {
    this.requireWorkspaceAdmin(params.userId, params.workspaceId);
    // Admin rights cover this workspace's clients only; never another workspace's or a made-up ID.
    const client = this.data.clients.find((entry) => entry.id === params.clientId && entry.workspaceId === params.workspaceId);
    if (!client) throw new HttpError(404, 'CLIENT_NOT_FOUND', 'Choose a client in this workspace.');
    const actor = this.getUserById(params.userId)!;
    const latest = this.data.ruleConfigs
      .filter((rc) => rc.clientId === params.clientId)
      .sort((a, b) => b.version - a.version)[0];
    const nextVersion = (latest?.version ?? 0) + 1;
    const created: RuleConfig = {
      id: this.nextId('rc'),
      clientId: params.clientId,
      version: nextVersion,
      aud01ExpectedCadenceDays: latest?.aud01ExpectedCadenceDays ?? 7,
      aud02SpendFloor: params.aud02SpendFloor,
      aud03DiscrepancyPctThreshold: params.aud03DiscrepancyPctThreshold,
      aud03MinComparisonConversions: params.aud03MinComparisonConversions,
      aud04RequireCampaignAttribution: params.aud04RequireCampaignAttribution,
      aud05EfficiencyVariancePctThreshold: params.aud05EfficiencyVariancePctThreshold,
      aud05MinConversionsPerPeriod: params.aud05MinConversionsPerPeriod,
      updatedAt: new Date().toISOString(),
    };
    this.data.ruleConfigs.push(created);

    this.logActivity({
      workspaceId: params.workspaceId,
      clientId: params.clientId,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'rule_config_updated',
      scope: `client:${params.clientId}`,
      correlationId: params.correlationId,
      details: `Created RuleConfig v${nextVersion} (AUD-02 floor=${params.aud02SpendFloor}, AUD-03=${params.aud03DiscrepancyPctThreshold}%, AUD-05=${params.aud05EfficiencyVariancePctThreshold}%).`,
    });

    return created;
  }

  addClientMember(params: {
    actorId: string; workspaceId: string; clientId: string; name: string;
    email: string; password?: string; role: 'analyst' | 'viewer'; canExport: boolean;
    correlationId: string;
  }) {
    this.requireWorkspaceAdmin(params.actorId, params.workspaceId);
    const client = this.data.clients.find((entry) => entry.id === params.clientId && entry.workspaceId === params.workspaceId && entry.active);
    if (!client) throw new HttpError(404, 'CLIENT_NOT_FOUND', 'Choose a client in this workspace.');
    const email = params.email.trim().toLowerCase();
    let user = this.data.users.find((entry) => entry.email.toLowerCase() === email);
    if (user && !this.data.memberships.some((entry) => entry.userId === user!.id && entry.workspaceId === params.workspaceId)) {
      throw new HttpError(409, 'EMAIL_UNAVAILABLE', 'This account is unavailable in this workspace.');
    }
    if (!user) {
      if (!params.password) throw new HttpError(400, 'PASSCODE_REQUIRED', 'Set an initial passcode for this account.');
      user = {
        id: this.nextId('user'), email, name: params.name, issuer: 'pmcas-local',
        subject: crypto.randomUUID(), active: true, passwordHash: this.hashPassword(params.password),
      };
      this.data.users.push(user);
    }
    if (this.data.memberships.some((entry) => entry.userId === user!.id && entry.clientId === client.id)) {
      throw new HttpError(409, 'MEMBERSHIP_EXISTS', 'This account already has a role for this client.');
    }
    const membership: Membership = {
      id: this.nextId('membership'), userId: user.id, workspaceId: params.workspaceId,
      clientId: client.id, role: params.role, canExport: params.canExport,
    };
    this.data.memberships.push(membership);
    this.logActivity({
      workspaceId: params.workspaceId, clientId: client.id, actorId: params.actorId,
      actorEmail: this.getUserById(params.actorId)!.email, event: 'membership_created',
      scope: 'client:' + client.id, correlationId: params.correlationId, details: params.role + ' access granted.',
    });
    return membership;
  }

  updateMembership(params: {
    userId: string;
    workspaceId: string;
    membershipId: string;
    role: Role;
    canExport: boolean;
    correlationId: string;
  }): Membership {
    this.requireWorkspaceAdmin(params.userId, params.workspaceId);
    const actor = this.getUserById(params.userId)!;
    const mem = this.data.memberships.find(
      (m) => m.id === params.membershipId && m.workspaceId === params.workspaceId
    );
    if (!mem) {
      throw new HttpError(404, 'MEMBERSHIP_NOT_FOUND', 'Membership not found.');
    }
    if (mem.clientId && params.role === 'workspace_admin') {
      throw new HttpError(400, 'INVALID_CLIENT_ROLE', 'Client memberships support analyst or viewer roles.');
    }
    if (mem.clientId === null && mem.role === 'workspace_admin' && params.role !== 'workspace_admin' &&
        !this.data.memberships.some((other) => other.id !== mem.id && other.workspaceId === params.workspaceId &&
          other.clientId === null && other.role === 'workspace_admin' && this.getUserById(other.userId))) {
      throw new HttpError(409, 'LAST_WORKSPACE_ADMIN', 'Keep at least one active workspace administrator.');
    }
    mem.role = params.role;
    mem.canExport = params.canExport;

    this.logActivity({
      workspaceId: params.workspaceId,
      clientId: mem.clientId,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'membership_updated',
      scope: mem.clientId ? `client:${mem.clientId}` : `workspace:${params.workspaceId}`,
      correlationId: params.correlationId,
      details: `Updated membership ${mem.id} for user ${mem.userId}: role=${params.role}, canExport=${params.canExport}.`,
    });

    return mem;
  }

  updateSourceAccountStatus(params: {
    userId: string;
    workspaceId: string;
    accountId: string;
    status: SourceAccountStatus;
    correlationId: string;
  }) {
    this.requireWorkspaceAdmin(params.userId, params.workspaceId);
    const actor = this.getUserById(params.userId)!;
    const acc = this.data.sourceAccounts.find((account) => account.id === params.accountId &&
      this.data.clients.some((client) => client.id === account.clientId && client.workspaceId === params.workspaceId));
    if (!acc) throw new HttpError(404, 'SOURCE_ACCOUNT_NOT_FOUND', 'Source account not found.');
    acc.status = params.status;
    this.logActivity({
      workspaceId: params.workspaceId,
      clientId: acc.clientId,
      actorId: actor.id,
      actorEmail: actor.email,
      event: 'source_account_mode_updated',
      scope: `client:${acc.clientId}`,
      correlationId: params.correlationId,
      details: `Updated source account ${acc.label} status to ${params.status}.`,
    });
    return acc;
  }
}
