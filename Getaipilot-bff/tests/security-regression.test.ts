import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { PermissionService } from '../src/services/permission.service.js';
import { SessionSecurityService } from '../src/services/session-security.service.js';
import { assertSafeRemoteUrl, sanitizePostgrestValue } from '../src/utils/security.js';

test('SessionSecurityService rotates refresh JTIs and revokes on replay', () => {
  const sessionId = `sess_test_${crypto.randomUUID()}`;
  const jti1 = SessionSecurityService.issueRefreshJti(sessionId);
  assert.ok(jti1);

  const jti2 = SessionSecurityService.rotateRefreshJti(sessionId, jti1);
  assert.ok(jti2 && jti2 !== jti1);

  // Replaying jti1 must fail and immediately revoke the session
  const replay = SessionSecurityService.rotateRefreshJti(sessionId, jti1);
  assert.equal(replay, null);
  assert.equal(SessionSecurityService.isSessionRevoked(sessionId), true);
});

test('SessionSecurityService revokeSession blocks subsequent checks', () => {
  const sessionId = `sess_rev_${crypto.randomUUID()}`;
  assert.equal(SessionSecurityService.isSessionRevoked(sessionId), false);
  SessionSecurityService.revokeSession(sessionId);
  assert.equal(SessionSecurityService.isSessionRevoked(sessionId), true);
});

test('PermissionService enforces RBAC boundaries between Agent and Admin/Owner', () => {
  const agentPerms = PermissionService.getPermissionsForRole('Agent');
  assert.equal(PermissionService.hasPermission(agentPerms, 'crm.read'), true);
  assert.equal(PermissionService.hasPermission(agentPerms, 'crm.delete'), false);
  assert.equal(PermissionService.hasPermission(agentPerms, 'billing.manage'), false);

  const adminPerms = PermissionService.getPermissionsForRole('Admin');
  assert.equal(PermissionService.hasPermission(adminPerms, 'crm.delete'), true);
  assert.equal(PermissionService.hasPermission(adminPerms, 'billing.manage'), true);
});

test('assertSafeRemoteUrl rejects cleartext, loopback, private, and metadata URLs', async () => {
  await assert.rejects(() => assertSafeRemoteUrl('http://getaipilot.in/test'), /HTTPS/);
  await assert.rejects(() => assertSafeRemoteUrl('https://localhost/admin'), /not permitted/);
  await assert.rejects(() => assertSafeRemoteUrl('https://127.0.0.1:4000/health'), /Private or reserved/);
  await assert.rejects(() => assertSafeRemoteUrl('https://169.254.169.254/latest/meta-data/'), /Private or reserved/);
  await assert.rejects(() => assertSafeRemoteUrl('https://10.0.0.5/internal'), /Private or reserved/);
  await assert.rejects(() => assertSafeRemoteUrl('https://192.168.1.1/'), /Private or reserved/);
});

test('sanitizePostgrestValue strips filter injection characters', () => {
  const dirty = 'test,id.eq.1,(admin).*';
  const clean = sanitizePostgrestValue(dirty);
  assert.equal(clean.includes(','), false);
  assert.equal(clean.includes('('), false);
  assert.equal(clean.includes(')'), false);
  assert.equal(clean.includes('*'), false);
});
