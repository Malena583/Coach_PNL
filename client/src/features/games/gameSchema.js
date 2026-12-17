import * as yup from 'yup';

export const gameKindOptions = [
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'PAIR', label: 'En pareja' },
  { value: 'GROUP', label: 'Grupal' },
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

const optionalNumber = (label, maximum) =>
  yup
    .number()
    .transform((value, originalValue) =>
      originalValue === '' || originalValue === null ? null : value,
    )
    .integer(`${label} debe ser un número entero`)
    .min(1, `${label} debe ser al menos 1`)
    .max(maximum, `${label} no puede superar ${maximum}`)
    .nullable()
    .optional();

const materialsSchema = yup
  .array()
  .of(plainText('El material', 500).required())
  .max(20, 'No se permiten más de 20 materiales')
  .default([]);

const closingQuestionsSchema = yup
  .array()
  .of(plainText('La pregunta', 1000).required())
  .max(20, 'No se permiten más de 20 preguntas de cierre')
  .default([]);

const gameStepSchema = yup
  .object({
    title: yup
      .string()
      .trim()
      .max(180, 'El título del paso no puede superar 180 caracteres')
      .test(
        'plain-text',
        'El título del paso no puede contener HTML',
        (value) => !value || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
      )
      .transform((value, originalValue) =>
        typeof originalValue === 'string' && originalValue.trim() === ''
          ? undefined
          : value,
      )
      .optional(),
    instruction: plainText('La instrucción', 4000).required(
      'La instrucción es obligatoria',
    ),
    suggestedMinutes: optionalNumber('Los minutos sugeridos', 600),
  })
  .noUnknown();

const sharedFields = {
  title: plainText('El título', 180),
  kind: yup.string().oneOf(gameKindOptions.map(({ value }) => value)),
  objective: plainText('El objetivo', 5000),
  durationMinutes: optionalNumber('La duración', 600),
  groupSizeMin: optionalNumber('El tamaño mínimo del grupo', 100),
  groupSizeMax: optionalNumber('El tamaño máximo del grupo', 100),
  materials: materialsSchema,
  steps: yup
    .array()
    .of(gameStepSchema)
    .min(1, 'Agrega al menos un paso')
    .max(30, 'No se permiten más de 30 pasos')
    .required('Los pasos son obligatorios'),
  closingQuestions: closingQuestionsSchema,
  techniqueIds: yup.array().of(yup.string().uuid()).max(30).optional(),
};

function groupSizeTest(schema) {
  return schema
    .test(
      'group-size-order',
      'El tamaño mínimo no puede superar el máximo',
      function validateOrder(value) {
        return (
          value?.groupSizeMin == null ||
          value.groupSizeMax == null ||
          value.groupSizeMin <= value.groupSizeMax ||
          this.createError({
            path: 'groupSizeMax',
            message: 'El tamaño máximo no puede ser menor que el mínimo',
          })
        );
      },
    )
    .test(
      'individual-size',
      'Un juego individual es para una persona',
      function validateIndividual(value) {
        if (
          value?.kind === 'INDIVIDUAL' &&
          [value.groupSizeMin, value.groupSizeMax].some(
            (size) => size != null && size !== 1,
          )
        ) {
          return this.createError({
            path: 'groupSizeMin',
            message: 'Un juego individual debe ser para una persona',
          });
        }
        return true;
      },
    )
    .test(
      'pair-size',
      'Un juego en pareja es para dos personas',
      function validatePair(value) {
        if (
          value?.kind === 'PAIR' &&
          [value.groupSizeMin, value.groupSizeMax].some(
            (size) => size != null && size !== 2,
          )
        ) {
          return this.createError({
            path: 'groupSizeMin',
            message: 'Un juego en pareja debe ser para dos personas',
          });
        }
        return true;
      },
    );
}

export const gameClientSchema = groupSizeTest(
  yup
    .object({
      ...sharedFields,
      title: sharedFields.title.required('El título es obligatorio'),
      kind: sharedFields.kind.required('Selecciona el tipo de juego'),
      objective: sharedFields.objective.required('El objetivo es obligatorio'),
    })
    .noUnknown(),
);
