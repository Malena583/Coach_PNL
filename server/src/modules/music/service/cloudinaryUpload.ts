import { HttpError } from '../../../common/HttpError';
import {
  cloudinaryUploadProfiles,
  uploadCloudinaryAsset,
} from '../../../common/cloudinary/assetUpload';
import type { CloudinaryUploadResult } from '../../../common/cloudinary/assetUpload';

export async function uploadMusicAudio(
  file: Buffer,
  mimeType: string,
): Promise<{ url: string; publicId: string; provider: 'UPLOAD' }> {
  let uploaded: CloudinaryUploadResult;
  try {
    uploaded = await uploadCloudinaryAsset(file, 'audio', mimeType);
  } catch (error: unknown) {
    if (!(error instanceof HttpError)) throw error;
    if (error.code === 'UNSUPPORTED_FILE_TYPE') {
      throw new HttpError(
        415,
        'UNSUPPORTED_AUDIO_TYPE',
        'El formato de audio no está permitido',
      );
    }
    if (error.code === 'FILE_TOO_LARGE' || error.code === 'INVALID_FILE_SIZE') {
      throw new HttpError(
        error.status,
        'INVALID_AUDIO_SIZE',
        'El tamaño del archivo no es válido',
      );
    }
    if (error.code === 'CLOUDINARY_NOT_CONFIGURED') {
      throw new HttpError(
        503,
        'CLOUDINARY_NOT_CONFIGURED',
        'La carga de audio no está configurada',
      );
    }
    if (error.code === 'CLOUDINARY_UPLOAD_FAILED') {
      throw new HttpError(
        502,
        'CLOUDINARY_UPLOAD_FAILED',
        'No se pudo completar la carga de audio',
      );
    }
    throw error;
  }
  return {
    url: uploaded.url,
    publicId: uploaded.publicId,
    provider: 'UPLOAD',
  };
}

export const cloudinaryAudioConfig = cloudinaryUploadProfiles.audio;
