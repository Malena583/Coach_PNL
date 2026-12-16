import * as yup from 'yup';
import {
  LibraryItemType,
  LibraryRightsStatus,
} from '../entity/LibraryItem';

const currentMaximumYear = new Date().getFullYear() + 1;

const plainText = (label: string, maximum: number) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test('plain-text', `${label} no puede contener HTML`, (value) =>
      value === undefined
        ? true
        : !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    );

const optionalText = (label: string, maximum: number) =>
  yup
    .string()
    .trim()
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test('plain-text', `${label} no puede contener HTML`, (value) =>
      value === undefined
        ? true
        : !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional();

const coverUrl = yup
  .string()
  .trim()
  .max(2048, 'La URL de portada no puede superar 2048 caracteres')
  .url('La portada debe ser una URL válida')
  .test(
    'cloudinary-cover',
    'La portada debe subirse a Cloudinary desde este formulario',
    (value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return (
          url.protocol === 'https:' &&
          url.hostname === 'res.cloudinary.com' &&
          url.pathname.includes('/image/upload/')
        );
      } catch {
        return false;
      }
    },
  )
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

const coverPublicId = yup
  .string()
  .trim()
  .max(255, 'El identificador de portada no es válido')
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

const coverAssetToken = yup
  .string()
  .max(4096, 'El identificador de carga no es válido')
  .transform((value) => (value === '' ? undefined : value))
  .optional();

const externalUrl = yup
  .string()
  .trim()
  .max(2048, 'El enlace de la fuente no puede superar 2048 caracteres')
  .url('El enlace de la fuente no es válido')
  .test('https-only', 'El enlace de la fuente debe comenzar con HTTPS', (value) => {
    if (!value) return true;
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  })
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

const year = yup
  .number()
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? null : value,
  )
  .integer('El año debe ser un número entero')
  .min(1000, 'El año debe ser 1000 o posterior')
  .max(currentMaximumYear, `El año no puede superar ${currentMaximumYear}`)
  .nullable()
  .optional();

const techniqueIds = yup
  .array()
  .of(yup.string().uuid('Selecciona técnicas válidas').required())
  .max(30)
  .optional();

const rightsStatusSchema = yup
  .string()
  .transform((value) => (value === '' ? undefined : value))
  .oneOf(Object.values(LibraryRightsStatus));

const requiredFields = {
  title: plainText('El título', 240).required('El título es obligatorio'),
  type: yup
    .mixed<LibraryItemType>()
    .oneOf(Object.values(LibraryItemType), 'Selecciona un tipo válido')
    .required('El tipo es obligatorio'),
  authors: plainText('Los autores', 1000).required(
    'Los autores son obligatorios',
  ),
  year,
  publisher: optionalText('La editorial', 300),
  edition: optionalText('La edición', 120),
  summary: plainText('El resumen', 10000).required(
    'El resumen es obligatorio',
  ),
  coverUrl,
  coverPublicId,
  coverAssetToken,
  externalUrl,
  rightsStatus: rightsStatusSchema.default(LibraryRightsStatus.UNKNOWN),
  techniqueIds,
};

function coverPairIsValid(
  value:
    | {
        coverUrl?: string | null;
        coverPublicId?: string | null;
        coverAssetToken?: string;
      }
    | undefined,
  allowUnchangedOmission: boolean,
): boolean {
  if (!value) return false;
  const url = value.coverUrl || null;
  const publicId = value.coverPublicId || null;
  const token = value.coverAssetToken;
  if (!url && !publicId) return !token;
  if (!url || !publicId) return false;
  return Boolean(token) || allowUnchangedOmission;
}

export const createLibraryItemSchema = yup
  .object(requiredFields)
  .noUnknown()
  .test(
    'cover-pair',
    'La portada debe haberse subido desde este formulario',
    (value) => coverPairIsValid(value, false),
  );

export const updateLibraryItemSchema = yup
  .object({
    title: requiredFields.title.optional(),
    type: requiredFields.type.optional(),
    authors: requiredFields.authors.optional(),
    year,
    publisher: requiredFields.publisher,
    edition: requiredFields.edition,
    summary: requiredFields.summary.optional(),
    coverUrl,
    coverPublicId,
    coverAssetToken,
    externalUrl,
    rightsStatus: rightsStatusSchema.optional(),
    techniqueIds,
  })
  .noUnknown()
  .test(
    'cover-pair',
    'Actualiza la portada desde este formulario',
    (value) => {
      if (!value || (!('coverUrl' in value) && !('coverPublicId' in value))) {
        return true;
      }
      return coverPairIsValid(value, true);
    },
  )
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );

export const libraryItemQuerySchema = yup
  .string()
  .transform((value) => (value === '' ? undefined : value))
  .oneOf(Object.values(LibraryItemType), 'Selecciona un tipo válido')
  .optional();
