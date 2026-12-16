import * as yup from 'yup';
import { HttpError } from '../../../common/HttpError';
import { resolveMusicPlayerUrl } from '../musicUrl';

const plainText = (label: string, maxLength: number) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maxLength, `${label} no puede superar ${maxLength} caracteres`)
    .test('plain-text', `${label} no puede contener HTML`, (value) =>
      value === undefined
        ? true
        : !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    );

const urlSchema = yup
  .string()
  .trim()
  .url('Ingresa un enlace válido')
  .max(2048, 'El enlace no puede superar 2048 caracteres')
  .test('allowed-provider', 'Dominio de música no permitido', (value) => {
    if (!value) return true;
    try {
      resolveMusicPlayerUrl(value);
      return true;
    } catch (error: unknown) {
      if (error instanceof HttpError) return false;
      throw error;
    }
  })
  .required('El enlace es obligatorio');

const trackFields = {
  title: plainText('El título', 180).required('El título es obligatorio'),
  author: plainText('El autor', 180).required('El autor es obligatorio'),
  categoryId: yup.string().uuid('Selecciona una categoría válida').required(),
  url: urlSchema,
  audioPublicId: yup
    .string()
    .trim()
    .max(255, 'El identificador del audio no es válido')
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional(),
  notes: yup
    .string()
    .trim()
    .max(2000, 'Las notas no pueden superar 2000 caracteres')
    .test('plain-text', 'Las notas no pueden contener HTML', (value) =>
      value === undefined ? true : !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
  techniqueIds: yup
    .array()
    .of(yup.string().uuid('Selecciona técnicas válidas').required())
    .max(30)
    .optional(),
};

export const createMusicTrackSchema = yup.object(trackFields).noUnknown();

export const updateMusicTrackSchema = yup
  .object({
    title: trackFields.title.optional(),
    author: trackFields.author.optional(),
    categoryId: trackFields.categoryId.optional(),
    url: trackFields.url.optional(),
    audioPublicId: trackFields.audioPublicId,
    notes: trackFields.notes,
    techniqueIds: trackFields.techniqueIds,
  })
  .noUnknown()
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );

export const createMusicCategorySchema = yup
  .object({
    title: plainText('El nombre', 100).required('El nombre es obligatorio'),
  })
  .noUnknown();

export const updateMusicCategorySchema = yup
  .object({
    title: plainText('El nombre', 100).optional(),
  })
  .noUnknown()
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );

export const musicPreviewSchema = yup
  .object({ url: urlSchema })
  .noUnknown();

export const musicTrackQuerySchema = yup
  .string()
  .uuid('La categoría no es válida')
  .transform((value) => (value === '' ? undefined : value))
  .optional();
