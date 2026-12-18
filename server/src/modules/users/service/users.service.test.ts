import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../../../common/HttpError';
import { ensureAnotherActiveAdmin } from '../userSafety';

test('user role and status changes cannot remove the last active administrator', () => {
  assert.throws(
    () => ensureAnotherActiveAdmin(1),
    (error: unknown) =>
      error instanceof HttpError && error.code === 'LAST_ACTIVE_ADMIN',
  );
  assert.doesNotThrow(() => ensureAnotherActiveAdmin(2));
});
