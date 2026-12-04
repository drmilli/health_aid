import test from 'node:test';
import assert from 'node:assert/strict';
import { canAccessSensitiveContent, protectedSurfaces, sensitiveNotification } from '../dist/common/security/sensitive-record-policy.js';
import { AiMetrics } from '../dist/common/security/ai-metrics.js';

const now = 1000;
const provider = { actorId: 'clinician', patientUserId: 'patient', authenticated: true,
  verifiedProvider: true, activeTreatingRelationship: true,
  consent: { granted: true, revoked: false, expiresAt: 2000 } };
for (const surface of protectedSurfaces) {
  test(`${surface}: patient and consented active provider only`, () => {
    assert.equal(canAccessSensitiveContent(provider, surface, now), true);
    assert.equal(canAccessSensitiveContent({ ...provider, actorId: 'patient', consent: null }, surface, now), true);
    for (const patch of [
      { authenticated: false }, { actorId: '' }, { patientUserId: '' },
      { verifiedProvider: false }, { activeTreatingRelationship: false }, { consent: null },
      { consent: { granted: false, revoked: false, expiresAt: 2000 } },
      { consent: { granted: true, revoked: true, expiresAt: 2000 } },
      { consent: { granted: true, revoked: false, expiresAt: now } },
      { consent: { granted: true, revoked: false, expiresAt: NaN } },
    ]) assert.equal(canAccessSensitiveContent({ ...provider, ...patch }, surface, now), false);
    for (const role of ['admin', 'support', 'caregiver', 'facility_admin', 'vendor']) {
      assert.equal(canAccessSensitiveContent({ ...provider, verifiedProvider: false, role,
        shareGrant: true, emergencyOverride: true }, surface, now), false);
    }
  });
}
test('notification contains no clinical content', () => {
  assert.deepEqual(sensitiveNotification(), { title: 'Health Aid update', body: 'Sign in to view your update.' });
});
const valid = { model: 'synthetic-test-model-v1', durationMs: 50, inputTokens: 10, outputTokens: 20, outcome: 'success' };
const config = { models: [valid.model], retentionMs: 100, maxEntries: 2 };
test('metrics reject clinical payloads, arbitrary strings, identifiers and getters', () => {
  const metrics = new AiMetrics(config);
  for (const key of ['prompt', 'output', 'patientId', 'recordId', 'error', 'attachments']) {
    assert.equal(metrics.record({ ...valid, [key]: 'SYNTHETIC_CLINICAL_SENTINEL' }, now), false);
  }
  for (const patch of [{ model: 'SYNTHETIC_CLINICAL_SENTINEL' }, { outcome: 'clinical detail' },
    { durationMs: NaN }, { inputTokens: -1 }, { outputTokens: 1.5 }]) {
    assert.equal(metrics.record({ ...valid, ...patch }, now), false);
  }
  assert.equal(metrics.record({ ...valid, get model() { throw new Error('must not execute'); } }, now), false);
  assert.deepEqual(metrics.read(['ai_metrics_reviewer'], now), []);
});
test('metrics expire, are bounded, and require specific reviewer permission', () => {
  const metrics = new AiMetrics(config);
  for (let i = 0; i < 3; i++) assert.equal(metrics.record(valid, now + i), true);
  assert.equal(metrics.read(['ai_metrics_reviewer'], now + 3).length, 2);
  for (const role of ['admin', 'provider', 'patient', 'support']) assert.deepEqual(metrics.read([role], now + 3), []);
  assert.deepEqual(metrics.read(['ai_metrics_reviewer'], now + 102), []);
});
test('collection defaults to disabled when retention is zero; configuration fails closed', () => {
  assert.equal(new AiMetrics({ ...config, retentionMs: 0 }).record(valid, now), false);
  assert.throws(() => new AiMetrics({ ...config, retentionMs: -1 }));
  assert.throws(() => new AiMetrics({ ...config, maxEntries: 0 }));
});
