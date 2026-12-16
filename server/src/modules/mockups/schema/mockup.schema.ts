import * as yup from 'yup';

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

const imageUrl = yup
  .string()
  .trim()
  .url('La imagen debe ser una URL válida')
  .max(2048, 'La URL no puede superar 2048 caracteres')
  .required('Sube una imagen o un SVG');

const imagePublicId = yup
  .string()
  .trim()
  .min(1, 'Sube el archivo de la maqueta')
  .max(255, 'El identificador del archivo no es válido')
  .required('Sube el archivo de la maqueta');

const techniqueIds = yup
  .array()
  .of(yup.string().uuid('Selecciona técnicas válidas').required())
  .max(30)
  .optional();

export const createMockupSchema = yup
  .object({
    title: plainText('El título', 180).required('El título es obligatorio'),
    description: plainText('La descripción', 5000).required(
      'La descripción es obligatoria',
    ),
    imageUrl,
    imagePublicId,
    imageAssetToken: yup
      .string()
      .max(4096, 'El identificador de carga no es válido')
      .min(1, 'Vuelve a subir la imagen antes de guardar')
      .required('Vuelve a subir la imagen antes de guardar'),
    techniqueIds,
  })
  .noUnknown();

export const updateMockupSchema = yup
  .object({
    title: plainText('El título', 180).optional(),
    description: plainText('La descripción', 5000).optional(),
    imageUrl: imageUrl.optional(),
    imagePublicId: imagePublicId.optional(),
    imageAssetToken: yup
      .string()
      .max(4096, 'El identificador de carga no es válido')
      .transform((value) => (value === '' ? undefined : value))
      .min(1)
      .optional(),
    techniqueIds,
  })
  .noUnknown()
  .test(
    'image-pair',
    'Actualiza la imagen y su identificador de Cloudinary juntos',
    (value) =>
      Boolean(value) &&
      ('imageUrl' in value === 'imagePublicId' in value),
  )
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );
