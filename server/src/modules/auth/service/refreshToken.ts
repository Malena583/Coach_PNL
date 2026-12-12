import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { HttpError } from '../../../common/HttpError';

export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface RefreshTokenRecord {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface RefreshTokenPair {
  token: string;
  record: RefreshTokenRecord;
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createRefreshTokenPair(
  userId: string,
  now = new Date(),
): RefreshTokenPair {
  const token = randomBytes(48).toString('base64url');
  return {
    token,
    record: {
      id: randomUUID(),
      tokenHash: hashRefreshToken(token),
      userId,
      expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_MS),
      revokedAt: null,
    },
  };
}

export function rotateRefreshToken(
  current: Pick<RefreshTokenRecord, 'userId' | 'expiresAt' | 'revokedAt'>,
  now = new Date(),
): RefreshTokenPair {
  if (current.revokedAt || current.expiresAt.getTime() <= now.getTime()) {
    throw new HttpError(401, 'INVALID_REFRESH_TOKEN', 'La sesión expiró');
  }

  current.revokedAt = now;
  return createRefreshTokenPair(current.userId, now);
}
