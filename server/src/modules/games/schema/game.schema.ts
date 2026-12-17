import * as yup from 'yup';
import { GameKind } from '../entity/Game';

const plainTextPattern = /<\s*\/?\s*[a-z][^>]*>|<!--|-->/i;

const plainText = (label: string, maximum: number) =>
  yup
    .string()
    .trim()
    .min(1, `${label} es obligatorio`)
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) => !value || !plainTextPattern.test(value),
    );

const optionalPlainText = (label: string, maximum: number) =>
  yup
    .string()
    .trim()
    .max(maximum, `${label} no puede superar ${maximum} caracteres`)
    .test(
      'plain-text',
      `${label} no puede contener HTML`,
      (value) => !value || !plainTextPattern.test(value),
    )
    .transform((value, originalValue) =>
      typeof originalValue === 'string' && originalValue.trim() === ''
        ? undefined
        : value,
    )
    .optional();

const optionalInteger = (label: string, maximum: number) =>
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

const gameStepSchema = yup
  .object({
    title: optionalPlainText('El título del paso', 180),
    instruction: plainText('La instrucción', 4000).required(
      'La instrucción es obligatoria',
    ),
    suggestedMinutes: optionalInteger('Los minutos sugeridos', 600),
  })
  .noUnknown();

const materialsSchema = yup
  .array()
  .of(plainText('El material', 500).required('El material es obligatorio'))
  .max(20, 'No se permiten más de 20 materiales');

const closingQuestionsSchema = yup
  .array()
  .of(plainText('La pregunta', 1000).required('La pregunta es obligatoria'))
  .max(20, 'No se permiten más de 20 preguntas de cierre');

function withGroupSizeValidation<T extends yup.AnyObjectSchema>(schema: T): T {
  return schema
    .test(
      'group-size-order',
      'El tamaño mínimo del grupo no puede superar el máximo',
      function validateOrder(value) {
        if (
          value?.groupSizeMin != null &&
          value.groupSizeMax != null &&
          value.groupSizeMin > value.groupSizeMax
        ) {
          return this.createError({
            path: 'groupSizeMax',
            message: 'El tamaño máximo no puede ser menor que el mínimo',
          });
        }
        return true;
      },
    )
    .test(
      'individual-group-size',
      'Un juego individual es para una persona',
      function validateIndividual(value) {
        if (
          value?.kind === GameKind.INDIVIDUAL &&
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
      'pair-group-size',
      'Un juego en pareja es para dos personas',
      function validatePair(value) {
        if (
          value?.kind === GameKind.PAIR &&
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
    ) as T;
}

const sharedFields = {
  title: plainText('El título', 180),
  kind: yup.string().oneOf(Object.values(GameKind)),
  objective: plainText('El objetivo', 5000),
  durationMinutes: optionalInteger('La duración', 600),
  groupSizeMin: optionalInteger('El tamaño mínimo del grupo', 100),
  groupSizeMax: optionalInteger('El tamaño máximo del grupo', 100),
  materials: materialsSchema,
  steps: yup.array().of(gameStepSchema).min(1, 'Agrega al menos un paso').max(
    30,
    'No se permiten más de 30 pasos',
  ),
  closingQuestions: closingQuestionsSchema,
  techniqueIds: yup.array().of(yup.string().uuid()).max(30),
};

export const createGameSchema = withGroupSizeValidation(
  yup
    .object({
      ...sharedFields,
      title: sharedFields.title.required('El título es obligatorio'),
      kind: sharedFields.kind.required('Selecciona el tipo de juego'),
      objective: sharedFields.objective.required('El objetivo es obligatorio'),
      steps: sharedFields.steps.required('Los pasos son obligatorios'),
    })
    .noUnknown(),
);

export const updateGameSchema = withGroupSizeValidation(
  yup
    .object({
      ...sharedFields,
      title: sharedFields.title.optional(),
      kind: sharedFields.kind.optional(),
      objective: sharedFields.objective.optional(),
      durationMinutes: sharedFields.durationMinutes.optional(),
      groupSizeMin: sharedFields.groupSizeMin.optional(),
      groupSizeMax: sharedFields.groupSizeMax.optional(),
      materials: sharedFields.materials.optional(),
      steps: sharedFields.steps.optional(),
      closingQuestions: sharedFields.closingQuestions.optional(),
      techniqueIds: sharedFields.techniqueIds.optional(),
    })
    .noUnknown(),
);

export const gameKindQuerySchema = yup
  .string()
  .oneOf(Object.values(GameKind))
  .optional();

export const gameDurationQuerySchema = yup
  .number()
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? undefined : value,
  )
  .integer()
  .min(1)
  .max(600)
  .optional();
