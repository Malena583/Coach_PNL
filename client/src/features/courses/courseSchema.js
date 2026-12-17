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

export const courseClientSchema = yup.object({
  title: plainText('El título', 180).required('El título es obligatorio'),
  summary: plainText('El resumen', 2000).required(
    'El resumen es obligatorio',
  ),
  description: plainText('La descripción', 15000).required(
    'La descripción es obligatoria',
  ),
  schedule: plainText('El horario', 500).required(
    'El horario es obligatorio',
  ),
  techniqueIds: yup.array().of(yup.string().uuid()).max(30).optional(),
});
