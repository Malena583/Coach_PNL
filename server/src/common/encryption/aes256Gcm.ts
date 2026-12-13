import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../../config/env';
import { HttpError } from '../HttpError';

const key = Buffer.from(env.CONSULTORIO_ENCRYPTION_KEY, 'base64');

export function encryptJson(value: unknown): string {
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(value), 'utf8'),
      cipher.final(),
    ]);
    return [
      'v1',
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      ciphertext.toString('base64'),
    ].join('.');
  } catch {
    throw new HttpError(
      500,
      'PRIVATE_DATA_ENCRYPTION_FAILED',
      'No se pudo guardar la información privada',
    );
  }
}

export function decryptJson<T>(value: string): T {
  try {
    const [version, encodedIv, encodedTag, encodedCiphertext, extra] =
      value.split('.');
    if (
      version !== 'v1' ||
      !encodedIv ||
      !encodedTag ||
      !encodedCiphertext ||
      extra
    ) {
      throw new Error();
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(encodedIv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(encodedTag, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encodedCiphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    return JSON.parse(plaintext) as T;
  } catch {
    throw new HttpError(
      500,
      'PRIVATE_DATA_DECRYPTION_FAILED',
      'No se pudo leer la información privada',
    );
  }
}
