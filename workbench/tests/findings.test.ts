import assert from 'node:assert/strict';
import test from 'node:test';
import { auditScopeKey, reconcileFindingsFromRun } from '../src/shared/auditEngine.ts';
import { protectUserText, clearProtectedUserText, setTranslationLocale, translate } from '../src/client/localize.ts';
import type { AuditRun, Finding, RuleOutcomeStatus } from '../src/shared/types.ts';

let seq = 0;
const idFactory = () => `fnd-t-${++seq}`;

function run(runId: string, status: RuleOutcomeStatus, scopeAccountIds: string[], scopeKey?: string): AuditRun {
  return {
    id: runId, clientId: 'client-t', workspaceId: 'ws-t', createdBy: 'user-t', periodStart: '2026-11-08',
    periodEnd: '2026-11-14', definitionId: 'def-p', comparisonDefinitionId: null, scopeAccountIds, scopeKey,
    revisionIds: [], ruleConfigVersion: 1, status: 'completed', createdAt: '2026-11-15T00:00:00Z',
    completedAt: `2026-11-15T00:00:0${seq % 10}Z`,
    results: [{
      id: `${runId}-AUD-02`, runId, ruleId: 'AUD-02', ruleName: 'Spend with no conversions', status, severity: 'high',
      observedValue: 'x', thresholdValue: 'y', numerator: null, denominator: null, reason: 'r', recommendation: 'fix',
      provenance: { periodStart: '2026-11-08', periodEnd: '2026-11-14', revisionIds: [], definitionId: 'def-p',
        comparisonDefinitionId: null, scopedAccountIds: scopeAccountIds },
      evaluatedAt: '2026-11-15T00:00:00Z',
    }],
  };
}

const reconcile = (r: AuditRun, existingFindings: Finding[]) =>
  reconcileFindingsFromRun({ run: r, existingFindings, actorId: 'system', actorName: 'System', idFactory });

test('A resolved finding that fails again is reopened with an activity entry', () => {
  const [opened] = reconcile(run('run-1', 'fail', ['a'], 'all_accounts'), []);
  const resolved: Finding = { ...opened, status: 'resolved', resolutionNote: 'Fixed the tag' };
  const [after] = reconcile(run('run-2', 'fail', ['a'], 'all_accounts'), [resolved]);
  assert.equal(after.status, 'open');
  assert.equal(after.rowVersion, resolved.rowVersion + 1);
  assert.deepEqual(after.activity.at(-1), { ...after.activity.at(-1)!, action: 'reopened_on_recurrence', fromStatus: 'resolved', toStatus: 'open' });
});

test('Adding or disconnecting an account keeps the same finding for a whole-client audit', () => {
  assert.equal(auditScopeKey(['a', 'b'], ['a', 'b']), 'all_accounts');
  assert.equal(auditScopeKey(['a', 'b', 'c'], ['a', 'b', 'c']), 'all_accounts');
  assert.equal(auditScopeKey([], ['a']), 'all_accounts');
  assert.equal(auditScopeKey(['b'], ['a', 'b']), 'b', 'a partial scope stays its own finding');

  const first = reconcile(run('run-1', 'fail', ['a', 'b'], 'all_accounts'), []);
  const second = reconcile(run('run-2', 'fail', ['a', 'b', 'c'], 'all_accounts'), first);
  assert.equal(second.length, 1, 'no duplicate finding after a new account');
  assert.equal(second[0].evidence.length, 2);
});

test('Findings keyed by an older account list are adopted instead of duplicated', () => {
  const legacy = reconcile(run('run-1', 'fail', ['a', 'b']), []);
  assert.match(legacy[0].fingerprint, /::a,b::/);
  const next = reconcile(run('run-2', 'fail', ['a', 'b', 'c'], 'all_accounts'), legacy);
  assert.equal(next.length, 1);
  assert.match(next[0].fingerprint, /::all_accounts::/);
});

test('Arabic display keeps user-entered names exactly as typed, also inside generated text', () => {
  setTranslationLocale('ar');
  clearProtectedUserText();
  const campaign = 'Paid Social — Winter Launch';
  const generated = `${campaign}: 340.00 USD, 0 conversions`;
  protectUserText({ campaigns: [{ campaignName: campaign }], accounts: [{ label: 'Store Orders Review' }] });
  assert.equal(translate(campaign), campaign);
  assert.ok(translate(generated).startsWith(campaign + ':'), translate(generated));
  assert.notEqual(translate(generated), generated, 'system words around the name are still translated');
  assert.equal(translate('Store Orders Review'), 'Store Orders Review');
  assert.equal(translate('Open'), 'مفتوحة', 'exact interface labels still translate');
  clearProtectedUserText();
  setTranslationLocale('en');
});

test('Server-side exports keep the names they are given', async () => {
  const { translateForLocale, collectUserText } = await import('../src/client/localize.ts');
  const record = { snapshotCampaigns: [{ campaignName: 'Paid Social — Winter Launch' }], snapshotFindings: [{ assigneeName: 'Omar Hassan' }] };
  assert.deepEqual(collectUserText(record), ['Paid Social — Winter Launch', 'Omar Hassan']);
  const text = 'Paid Social — Winter Launch: 340.00 USD, 0 conversions';
  const out = translateForLocale(text, 'ar', collectUserText(record));
  assert.ok(out.startsWith('Paid Social — Winter Launch:'), out);
});
