import * as yup from 'yup';

export const currentMaximumYear = new Date().getFullYear() + 1;
export const libraryTypeOptions = [
  { value: 'BOOK', label: 'Libro' },
  { value: 'ARTICLE', label: 'Artículo' },
  { value: 'MAGAZINE', label: 'Revista' },
];
export const libraryRightsOptions = [
  { value: 'UNKNOWN', label: 'Desconocido' },
  { value: 'RESERVED', label: 'Derechos reservados' },
  { value: 'FREE_DISTRIBUTION', label: 'Distribución libre' },
];

const plainText = (label, maximum) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) => !value || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    );

const optionalText = (label, maximum) =>
  yup
    .string()
    .trim()
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) => !value || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional();

const httpsUrl = yup
  .string()
  .trim()
  .url('Ingresa una URL válida')
  .test('https-only', 'El enlace debe comenzar con HTTPS', (value) => {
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

const coverUrl = yup
  .string()
  .trim()
  .url('La portada debe ser una URL válida')
  .test(
    'cloudinary-only',
    'La portada debe subirse desde este formulario a Cloudinary',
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
  .transform((value) => (value === '' ? null : value))
  .nullable()
  .optional();

const yearSchema = yup
  .number()
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? null : value,
  )
  .integer('El año debe ser un número entero')
  .min(1000, 'El año debe ser 1000 o posterior')
  .max(currentMaximumYear, `El año no puede superar ${currentMaximumYear}`)
  .nullable()
  .optional();

export const libraryClientSchema = yup.object({
  title: plainText('El título', 240).required('El título es obligatorio'),
  type: yup
    .string()
    .oneOf(libraryTypeOptions.map(({ value }) => value))
    .required('El tipo es obligatorio'),
  authors: plainText('Los autores', 1000).required(
    'Los autores son obligatorios',
  ),
  year: yearSchema,
  publisher: optionalText('La editorial', 300),
  edition: optionalText('La edición', 120),
  summary: plainText('El resumen', 10000).required(
    'El resumen es obligatorio',
  ),
  coverUrl,
  coverPublicId,
  coverAssetToken: yup
    .string()
    .max(4096, 'El identificador de carga no es válido')
    .transform((value) => (value === '' ? undefined : value))
    .optional(),
  externalUrl: httpsUrl,
  rightsStatus: yup
    .string()
    .transform((value) => (value === '' ? 'UNKNOWN' : value))
    .oneOf(libraryRightsOptions.map(({ value }) => value))
    .default('UNKNOWN'),
  techniqueIds: yup.array().of(yup.string().uuid()).max(30).optional(),
});
