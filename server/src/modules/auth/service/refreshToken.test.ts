import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../../../common/HttpError';
import {
  createRefreshTokenPair,
  hashRefreshToken,
  rotateRefreshToken,
} from './refreshToken';

test('refresh tokens are hashed and rotate only once', () => {
  const now = new Date('2026-12-12T12:00:00.000Z');
  const current = createRefreshTokenPair('user-id', now);

  assert.equal(hashRefreshToken(current.token), current.record.tokenHash);

  const next = rotateRefreshToken(current.record, new Date(now.getTime() + 1000));
  assert.notEqual(next.token, current.token);
  assert.ok(current.record.revokedAt);

  assert.throws(
    () => rotateRefreshToken(current.record, new Date(now.getTime() + 2000)),
    HttpError,
  );
});

test('expired refresh tokens cannot be rotated', () => {
  const now = new Date('2026-12-12T12:00:00.000Z');
  const current = createRefreshTokenPair('user-id', now);

  assert.throws(
    () => rotateRefreshToken(current.record, new Date(current.record.expiresAt)),
    HttpError,
  );
  assert.equal(current.record.revokedAt, null);
});
