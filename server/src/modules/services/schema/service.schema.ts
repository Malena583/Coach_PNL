import * as yup from 'yup';

const plainText = (label: string, maximum: number) =>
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

const duration = yup
  .number()
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? undefined : value,
  )
  .integer('La duración debe expresarse en minutos enteros')
  .min(1, 'La duración debe ser de al menos un minuto');

const sharedFields = {
  title: plainText('El título', 180),
  summary: plainText('El resumen', 2000),
  description: plainText('La descripción', 15000),
  durationMinutes: duration,
};

export const createServiceSchema = yup
  .object({
    ...sharedFields,
    title: sharedFields.title.required('El título es obligatorio'),
    summary: sharedFields.summary.required('El resumen es obligatorio'),
    description: sharedFields.description.required(
      'La descripción es obligatoria',
    ),
    durationMinutes: sharedFields.durationMinutes.required(
      'La duración es obligatoria',
    ),
  })
  .noUnknown();

export const updateServiceSchema = yup
  .object({
    title: sharedFields.title.optional(),
    summary: sharedFields.summary.optional(),
    description: sharedFields.description.optional(),
    durationMinutes: sharedFields.durationMinutes.optional(),
  })
  .noUnknown();
