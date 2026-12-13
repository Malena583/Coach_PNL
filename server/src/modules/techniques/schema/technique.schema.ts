import * as yup from 'yup';
import { TechniqueVak } from '../entity/Technique';

const techniqueFields = {
  title: yup
    .string()
    .trim()
    .min(2, 'El título debe tener al menos 2 caracteres')
    .max(180, 'El título no puede superar 180 caracteres')
    .required('El título es obligatorio'),
  category: yup
    .string()
    .trim()
    .min(1, 'La categoría es obligatoria')
    .max(80, 'La categoría no puede superar 80 caracteres')
    .required('La categoría es obligatoria'),
  vak: yup
    .mixed<(typeof TechniqueVak)[keyof typeof TechniqueVak]>()
    .oneOf(Object.values(TechniqueVak), 'Selecciona un sistema VAK válido')
    .required('El sistema VAK es obligatorio'),
  summary: yup
    .string()
    .trim()
    .min(1, 'El resumen es obligatorio')
    .max(1000, 'El resumen no puede superar 1000 caracteres')
    .required('El resumen es obligatorio'),
  foundation: yup
    .string()
    .trim()
    .min(1, 'El fundamento es obligatorio')
    .required('El fundamento es obligatorio'),
  steps: yup
    .array()
    .of(
      yup
        .string()
        .trim()
        .min(1, 'Cada paso debe tener contenido')
        .max(2000, 'Cada paso no puede superar 2000 caracteres')
        .required(),
    )
    .min(1, 'Agrega al menos un paso')
    .required('Los pasos son obligatorios'),
  example: yup
    .string()
    .trim()
    .min(1, 'El ejemplo es obligatorio')
    .required('El ejemplo es obligatorio'),
};

export const createTechniqueSchema = yup.object(techniqueFields);

export const updateTechniqueSchema = yup
  .object({
    title: techniqueFields.title.optional(),
    category: techniqueFields.category.optional(),
    vak: techniqueFields.vak.optional(),
    summary: techniqueFields.summary.optional(),
    foundation: techniqueFields.foundation.optional(),
    steps: techniqueFields.steps.optional(),
    example: techniqueFields.example.optional(),
  })
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );
