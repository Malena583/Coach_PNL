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

const sharedFields = {
  title: plainText('El título', 180),
  summary: plainText('El resumen', 2000),
  description: plainText('La descripción', 15000),
  schedule: plainText('El horario', 500),
  techniqueIds: yup.array().of(yup.string().uuid()).max(30),
};

export const createCourseSchema = yup
  .object({
    ...sharedFields,
    title: sharedFields.title.required('El título es obligatorio'),
    summary: sharedFields.summary.required('El resumen es obligatorio'),
    description: sharedFields.description.required(
      'La descripción es obligatoria',
    ),
    schedule: sharedFields.schedule.required('El horario es obligatorio'),
  })
  .noUnknown();

export const updateCourseSchema = yup
  .object({
    title: sharedFields.title.optional(),
    summary: sharedFields.summary.optional(),
    description: sharedFields.description.optional(),
    schedule: sharedFields.schedule.optional(),
    techniqueIds: sharedFields.techniqueIds.optional(),
  })
  .noUnknown();
