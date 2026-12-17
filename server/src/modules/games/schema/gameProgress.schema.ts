import * as yup from 'yup';

export const gameIdParamsSchema = yup.object({
  gameId: yup.string().uuid().required(),
});

export const completeGameSchema = yup
  .object({
    runId: yup.string().uuid().required('La sesión de juego no es válida'),
  })
  .noUnknown();

export const saveGameNotesSchema = yup
  .object({
    notes: yup
      .string()
      .trim()
      .max(2000, 'Las notas no pueden superar 2000 caracteres')
      .test(
        'plain-text',
        'Las notas no pueden contener HTML',
        (value) =>
          !value || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
      )
      .required('Las notas son obligatorias'),
  })
  .noUnknown();
