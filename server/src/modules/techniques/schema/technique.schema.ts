import * as yup from 'yup';
import { TechniqueVak } from '../entity/Technique';

const plainText = (label: string, maxLength = 4000) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maxLength, `${label} no puede superar ${maxLength} caracteres`)
    .test('plain-text', `${label} no puede contener HTML`, (value) =>
      value === undefined ? true : !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .required(`${label} es obligatorio`);

const sourceSchema = plainText('La fuente', 300)
  .transform((value, originalValue) =>
    originalValue === '' ? undefined : value,
  )
  .optional();

const stringList = (label: string) =>
  yup
    .array()
    .of(plainText(label, 2000))
    .min(1, `Agrega al menos un elemento en ${label.toLowerCase()}`)
    .required(`${label} es obligatorio`);

export const techniqueBlockSchema = yup.lazy((value: { type?: string }) => {
  const commonFields = {
    title: plainText('El título del bloque', 180),
    source: sourceSchema,
  };
  switch (value?.type) {
    case 'TEXT':
      return yup
        .object({
          ...commonFields,
          type: yup.mixed<'TEXT'>().oneOf(['TEXT']).required(),
          body: plainText('El contenido'),
        })
        .noUnknown();
    case 'STEPS':
      return yup
        .object({
          ...commonFields,
          type: yup.mixed<'STEPS'>().oneOf(['STEPS']).required(),
          items: stringList('Los pasos'),
        })
        .noUnknown();
    case 'COMPARISON':
      return yup
        .object({
          ...commonFields,
          type: yup.mixed<'COMPARISON'>().oneOf(['COMPARISON']).required(),
          poles: yup
            .array()
            .of(
              yup
                .object({
                  name: plainText('El nombre del polo', 180),
                  description: plainText('La descripción del polo'),
                  keywords: yup
                    .array()
                    .of(plainText('La palabra clave', 120))
                    .required(),
                })
                .noUnknown(),
            )
            .min(2, 'La comparación debe incluir al menos dos polos')
            .required('Los polos son obligatorios'),
        })
        .noUnknown();
    case 'QUESTIONS':
      return yup
        .object({
          ...commonFields,
          type: yup.mixed<'QUESTIONS'>().oneOf(['QUESTIONS']).required(),
          items: stringList('Las preguntas'),
        })
        .noUnknown();
    default:
      return yup
        .object({
          type: yup
            .string()
            .oneOf(['TEXT', 'STEPS', 'COMPARISON', 'QUESTIONS'])
            .required('El tipo de bloque es obligatorio'),
        })
        .noUnknown();
  }
});

export const techniqueBlocksSchema = yup
  .array()
  .of(techniqueBlockSchema)
  .min(1, 'Agrega al menos un bloque')
  .required('Los bloques son obligatorios');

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
  blocks: techniqueBlocksSchema,
};

export const createTechniqueSchema = yup.object(techniqueFields);

export const updateTechniqueSchema = yup
  .object({
    title: techniqueFields.title.optional(),
    category: techniqueFields.category.optional(),
    vak: techniqueFields.vak.optional(),
    summary: techniqueFields.summary.optional(),
    blocks: techniqueFields.blocks.optional(),
  })
  .test(
    'has-fields',
    'Debes enviar al menos un campo para actualizar',
    (value) => Boolean(value && Object.keys(value).length > 0),
  );
