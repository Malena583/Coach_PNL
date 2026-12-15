import { createHash, randomUUID } from 'node:crypto';
import { HttpError } from '../../../common/HttpError';
import { env } from '../../../config/env';

const mimeFormats: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
};

export const cloudinaryAudioConfig = {
  mimeTypes: env.CLOUDINARY_AUDIO_MIME_TYPES.split(',').map((type) =>
    type.trim(),
  ),
  maxFileSizeBytes: env.CLOUDINARY_MAX_UPLOAD_SIZE_BYTES,
};

export async function uploadMusicAudio(
  file: Buffer,
  mimeType: string,
): Promise<{ url: string; provider: 'UPLOAD' }> {
  if (!cloudinaryAudioConfig.mimeTypes.includes(mimeType)) {
    throw new HttpError(
      415,
      'UNSUPPORTED_AUDIO_TYPE',
      'El formato de audio no está permitido',
    );
  }
  if (file.length === 0 || file.length > cloudinaryAudioConfig.maxFileSizeBytes) {
    throw new HttpError(
      file.length > cloudinaryAudioConfig.maxFileSizeBytes ? 413 : 400,
      'INVALID_AUDIO_SIZE',
      'El tamaño del archivo no es válido',
    );
  }

  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  } = env;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new HttpError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'La carga de audio no está configurada',
    );
  }

  const format = mimeFormats[mimeType];
  if (!format) {
    throw new HttpError(
      415,
      'UNSUPPORTED_AUDIO_TYPE',
      'El formato de audio no está permitido',
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = randomUUID();
  const formats = [
    ...new Set(
      cloudinaryAudioConfig.mimeTypes
        .map((type) => mimeFormats[type])
        .filter((value): value is string => value !== undefined),
    ),
  ];
  const signedParameters = {
    allowed_formats: formats.join(','),
    folder: env.CLOUDINARY_AUDIO_FOLDER,
    public_id: publicId,
    timestamp: String(timestamp),
  };
  const signatureBase = Object.entries(signedParameters)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  const signature = createHash('sha1')
    .update(`${signatureBase}${apiSecret}`)
    .digest('hex');
  const body = new FormData();
  body.set('api_key', apiKey);
  body.set('timestamp', String(timestamp));
  body.set('folder', env.CLOUDINARY_AUDIO_FOLDER);
  body.set('public_id', publicId);
  body.set('allowed_formats', formats.join(','));
  body.set('signature', signature);
  body.set(
    'file',
    new Blob([new Uint8Array(file)], { type: mimeType }),
    `${publicId}.${format}`,
  );

  let cloudinaryResponse: Response;
  try {
    cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
      { method: 'POST', body, signal: AbortSignal.timeout(60_000) },
    );
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'No se pudo completar la carga de audio',
    );
  }

  let payload: unknown;
  try {
    payload = await cloudinaryResponse.json();
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una respuesta inválida',
    );
  }
  if (
    !cloudinaryResponse.ok ||
    typeof payload !== 'object' ||
    payload === null ||
    !('secure_url' in payload) ||
    typeof payload.secure_url !== 'string'
  ) {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'No se pudo completar la carga de audio',
    );
  }

  let uploadedUrl: URL;
  try {
    uploadedUrl = new URL(payload.secure_url);
  } catch {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una URL de audio inválida',
    );
  }
  if (
    uploadedUrl.protocol !== 'https:' ||
    uploadedUrl.hostname !== 'res.cloudinary.com' ||
    !uploadedUrl.pathname.includes('/video/upload/')
  ) {
    throw new HttpError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary devolvió una URL de audio inválida',
    );
  }
  return { url: uploadedUrl.toString(), provider: 'UPLOAD' };
}
