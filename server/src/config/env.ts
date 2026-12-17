import { resolve } from 'node:path';
import dotenv from 'dotenv';
import * as yup from 'yup';

dotenv.config({ path: resolve(__dirname, '../../../.env') });

const envSchema = yup.object({
  NODE_ENV: yup
    .mixed<'development' | 'test' | 'production'>()
    .oneOf(
      ['development', 'test', 'production'],
      'debe ser development, test o production',
    )
    .default('development'),
  PORT: yup
    .number()
    .typeError('debe ser un número')
    .integer('debe ser un entero')
    .positive('debe ser mayor que cero')
    .default(3001),
  DATABASE_URL: yup
    .string()
    .required('es obligatoria')
    .matches(
      /^postgres(ql)?:\/\/.+/,
      'debe comenzar con postgres:// o postgresql:// y contener un destino',
    ),
  APP_TIMEZONE: yup
    .string()
    .trim()
    .default('America/Asuncion')
    .test('valid-time-zone', 'debe ser una zona horaria IANA válida', (value) => {
      if (!value) return false;
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }),
  ACCESS_TOKEN_SECRET: yup
    .string()
    .required('es obligatoria')
    .min(32, 'debe tener al menos 32 caracteres'),
  CONSULTORIO_ENCRYPTION_KEY: yup
    .string()
    .required('es obligatoria')
    .test(
      'aes-256-key',
      'debe ser una clave Base64 válida de exactamente 32 bytes',
      (value) => {
        if (!value || !/^[A-Za-z0-9+/]{43}=$/.test(value)) return false;
        const key = Buffer.from(value, 'base64');
        return key.length === 32 && key.toString('base64') === value;
      },
    ),
  CLOUDINARY_CLOUD_NAME: yup
    .string()
    .trim()
    .transform((value) => (value === '' ? undefined : value))
    .matches(/^[a-z0-9-]+$/i, 'debe contener solo letras, números y guiones')
    .optional(),
  CLOUDINARY_API_KEY: yup
    .string()
    .trim()
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
  CLOUDINARY_API_SECRET: yup
    .string()
    .trim()
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
  CLOUDINARY_AUDIO_FOLDER: yup
    .string()
    .trim()
    .min(1)
    .max(120)
    .default('coachpnl/music'),
  CLOUDINARY_AUDIO_MIME_TYPES: yup
    .string()
    .default('audio/mpeg,audio/mp4,audio/wav,audio/ogg')
    .test(
      'audio-mime-types',
      'contiene un tipo MIME de audio no permitido',
      (value) => {
        const supported = new Set([
          'audio/mpeg',
          'audio/mp4',
          'audio/wav',
          'audio/x-wav',
          'audio/ogg',
          'audio/aac',
          'audio/flac',
        ]);
        return Boolean(
          value &&
            value
              .split(',')
              .map((type) => type.trim())
              .every((type) => supported.has(type)),
        );
      },
    ),
  CLOUDINARY_MAX_UPLOAD_SIZE_BYTES: yup
    .number()
    .typeError('debe ser un número')
    .integer()
    .min(1)
    .max(100 * 1024 * 1024)
    .default(20 * 1024 * 1024),
  CLOUDINARY_IMAGE_FOLDER: yup
    .string()
    .trim()
    .min(1)
    .max(120)
    .default('coachpnl/images'),
  CLOUDINARY_IMAGE_MIME_TYPES: yup
    .string()
    .default('image/png,image/jpeg,image/webp')
    .test(
      'image-mime-types',
      'contiene un tipo MIME de imagen no permitido',
      (value) =>
        Boolean(
          value &&
            value
              .split(',')
              .map((type) => type.trim())
              .every((type) =>
                ['image/png', 'image/jpeg', 'image/webp'].includes(type),
              ),
        ),
    ),
  CLOUDINARY_IMAGE_MAX_UPLOAD_SIZE_BYTES: yup
    .number()
    .typeError('debe ser un número')
    .integer()
    .min(1)
    .max(100 * 1024 * 1024)
    .default(5 * 1024 * 1024),
  CLOUDINARY_SVG_FOLDER: yup
    .string()
    .trim()
    .min(1)
    .max(120)
    .default('coachpnl/svg'),
  CLOUDINARY_SVG_MIME_TYPES: yup
    .string()
    .default('image/svg+xml')
    .oneOf(['image/svg+xml']),
  CLOUDINARY_SVG_MAX_UPLOAD_SIZE_BYTES: yup
    .number()
    .typeError('debe ser un número')
    .integer()
    .min(1)
    .max(100 * 1024 * 1024)
    .default(1024 * 1024),
  CLOUDINARY_COVER_FOLDER: yup
    .string()
    .trim()
    .min(1)
    .max(120)
    .default('coachpnl/covers'),
  CLOUDINARY_COVER_MIME_TYPES: yup
    .string()
    .default('image/png,image/jpeg,image/webp')
    .test(
      'cover-mime-types',
      'contiene un tipo MIME de portada no permitido',
      (value) =>
        Boolean(
          value &&
            value
              .split(',')
              .map((type) => type.trim())
              .every((type) =>
                ['image/png', 'image/jpeg', 'image/webp'].includes(type),
              ),
        ),
    ),
  CLOUDINARY_COVER_MAX_UPLOAD_SIZE_BYTES: yup
    .number()
    .typeError('debe ser un número')
    .integer()
    .min(1)
    .max(100 * 1024 * 1024)
    .default(5 * 1024 * 1024),
  ADMIN_EMAIL: yup
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .email('debe ser un correo válido')
    .optional(),
  ADMIN_PASSWORD: yup
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .min(12, 'debe tener al menos 12 caracteres')
    .optional(),
});

export const env = (() => {
  try {
    return envSchema.validateSync(process.env, {
      abortEarly: false,
      stripUnknown: true,
    });
  } catch (error: unknown) {
    if (error instanceof yup.ValidationError) {
      const issues = error.inner.length > 0 ? error.inner : [error];
      const messages = issues.map(
        (issue) => `${issue.path ?? 'entorno'}: ${issue.message}`,
      );
      console.error(`Configuración de entorno inválida:\n${messages.join('\n')}`);
      throw new Error('Validación del entorno fallida');
    }

    throw error;
  }
})();
