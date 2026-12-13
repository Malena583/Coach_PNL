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
