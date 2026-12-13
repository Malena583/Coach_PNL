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
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
});
