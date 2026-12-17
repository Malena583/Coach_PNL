import * as yup from 'yup';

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

export const serviceClientSchema = yup.object({
  title: plainText('El título', 180).required('El título es obligatorio'),
  summary: plainText('El resumen', 2000).required(
    'El resumen es obligatorio',
  ),
  description: plainText('La descripción', 15000).required(
    'La descripción es obligatoria',
  ),
  durationMinutes: yup
    .number()
    .transform((value, originalValue) =>
      originalValue === '' || originalValue === null ? undefined : value,
    )
    .integer('La duración debe expresarse en minutos enteros')
    .min(1, 'La duración debe ser de al menos un minuto')
    .required('La duración es obligatoria'),
});
