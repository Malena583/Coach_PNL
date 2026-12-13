import * as yup from 'yup';

const plainText = (label, maxLength = 4000) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maxLength, `${label} no puede superar ${maxLength} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) =>
        value === undefined || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .required(`${label} es obligatorio`);

const commonFields = {
  title: plainText('El título del bloque', 180),
  source: plainText('La fuente', 300)
    .transform((value, originalValue) =>
      originalValue === '' ? undefined : value,
    )
    .optional(),
};

const textList = (label) =>
  yup
    .array()
    .of(plainText(label, 2000))
    .min(1, `Agrega al menos un elemento en ${label.toLowerCase()}`)
    .required(`${label} es obligatorio`);

export const techniqueBlockSchema = yup.lazy((value) => {
  switch (value?.type) {
    case 'TEXT':
      return yup
        .object({
          ...commonFields,
          type: yup.string().oneOf(['TEXT']).required(),
          body: plainText('El contenido'),
        })
        .noUnknown();
    case 'STEPS':
      return yup
        .object({
          ...commonFields,
          type: yup.string().oneOf(['STEPS']).required(),
          items: textList('Los pasos'),
        })
        .noUnknown();
    case 'COMPARISON':
      return yup
        .object({
          ...commonFields,
          type: yup.string().oneOf(['COMPARISON']).required(),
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
          type: yup.string().oneOf(['QUESTIONS']).required(),
          items: textList('Las preguntas'),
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
