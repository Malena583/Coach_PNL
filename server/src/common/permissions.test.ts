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

test('music CRUD permissions are read-only for CLIENT and manageable by ADMIN', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'music:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'music:manage'), false);
  for (const permission of [
    'music:create',
    'music:update',
    'music:delete',
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
  assert.equal(hasPermission(UserRole.ADMIN, 'music:read'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'music:read'), true);
});

test('mockup CRUD permissions are read-only for CLIENT and manageable by ADMIN', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'mockup:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'mockup:manage'), false);
  for (const permission of [
    'mockup:create',
    'mockup:update',
    'mockup:delete',
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
  assert.equal(hasPermission(UserRole.ADMIN, 'mockup:read'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'mockup:read'), true);
});

test('library CRUD permissions are read-only for CLIENT and manageable by ADMIN', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'library:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'library:manage'), false);
  for (const permission of [
    'library:create',
    'library:update',
    'library:delete',
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
  assert.equal(hasPermission(UserRole.ADMIN, 'library:read'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'library:read'), true);
});

test('game CRUD is manageable by ADMIN and progress permissions are own-only', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'game:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'game:manage'), false);
  for (const permission of [
    'game:read_progress_own',
    'game:update_progress_own',
    'game:delete_progress_own',
  ] as const) {
    assert.equal(hasPermission(UserRole.CLIENT, permission), true);
    assert.equal(hasPermission(UserRole.ADMIN, permission), false);
  }
});

test('CLIENT permissions distinguish own appointments from all appointments', () => {
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:read_own'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:read'), false);
  assert.equal(hasPermission(UserRole.ADMIN, 'appointment:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:manage'), false);
  assert.equal(hasPermission(UserRole.ADMIN, 'appointment:create'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'appointment:create'), true);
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

test('course management is restricted to ADMIN while CLIENT can enroll', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'course:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'course:manage'), false);
  assert.equal(hasPermission(UserRole.ADMIN, 'course:enroll'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'course:enroll'), true);
});

test('service management is restricted to ADMIN', () => {
  assert.equal(hasPermission(UserRole.ADMIN, 'service:manage'), true);
  assert.equal(hasPermission(UserRole.CLIENT, 'service:manage'), false);
  assert.equal(hasPermission(UserRole.CLIENT, 'service:read'), true);
  for (const permission of [
    'service:create',
    'service:update',
    'service:delete',
  ] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
});

test('user administration and inquiry permissions are limited to ADMIN', () => {
  for (const permission of ['user:read', 'user:update', 'inquiry:read', 'inquiry:answer'] as const) {
    assert.equal(hasPermission(UserRole.ADMIN, permission), true);
    assert.equal(hasPermission(UserRole.CLIENT, permission), false);
  }
  for (const permission of ['inquiry:create', 'inquiry:read_own'] as const) {
    assert.equal(hasPermission(UserRole.CLIENT, permission), true);
    assert.equal(hasPermission(UserRole.ADMIN, permission), false);
  }
});
