import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPermission, UserRole } from './permissions';

test('ADMIN can manage content while CLIENT can only read it', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'technique:create'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'technique:create'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'technique:read'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'technique:manage'), false);
  assert.equal(hasPermission(UserRole.ADMIN, 'technique:manage'), true);
});

test('CLIENT permissions distinguish own appointments from all appointments', () => {
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:read_own'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:read'), false);
});

test('case file permissions are restricted to ADMIN', () => {
  for (const permission of [
    'casefile:read',
    'casefile:create',
    'casefile:update',
    'casefile:archive',
    'casefile:delete',
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }

  for (const permission of [
    'casefile:read_own',
    'casefile:update_own',
    'casefile:consent_own',
    'casefile:submit_own',
    'casefile:revoke_own',
    'casefile:request_erasure_own',
  ] as const) {
    assert.equal(hasPermission(UserRole.CLIENT, permission), true);
    assert.equal(hasPermission(UserRole.ADMIN, permission), false);
  }
});

test('only ADMIN can manage policy versions; CLIENT can read the active policy', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'privacy-policy:read'), true);
  assert.equal(hasPermission(UserRole.ADMIN, 'privacy-policy:create'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'privacy-policy:read'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'privacy-policy:create'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'privacy-policy:read_active'), true);
});
