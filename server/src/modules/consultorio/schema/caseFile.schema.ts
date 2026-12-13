import * as yup from 'yup';
import { CaseFileStatus } from '../entity/CaseFile';

const text = (maxLength = 4000) =>
  yup
    .string()
    .trim()
    .max(maxLength, `No puede superar ${maxLength} caracteres`)
    .test(
      'plain-text',
      'El contenido debe ser texto plano, sin HTML',
      (value) => value === undefined || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .defined();

const optionalText = (maxLength = 4000) =>
  yup
    .string()
    .trim()
    .max(maxLength, `No puede superar ${maxLength} caracteres`)
    .test(
      'plain-text',
      'El contenido debe ser texto plano, sin HTML',
      (value) => value === undefined || !/<\s*\/?\s*[a-z][^>]*>|<!--|-->/i.test(value),
    )
    .transform((value, originalValue) =>
      originalValue === '' ? null : value,
    )
    .nullable()
    .optional();

const dateOnly = yup
  .string()
  .matches(/^\d{4}-\d{2}-\d{2}$/, 'Usa una fecha válida')
  .test('calendar-date', 'Usa una fecha válida', (value) => {
    if (!value) return true;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.valueOf()) &&
      date.toISOString().slice(0, 10) === value &&
      value <= new Date().toISOString().slice(0, 10)
    );
  });

function isMinor(birthDate: string): boolean {
  const [year, month, day] = birthDate.split('-').map(Number);
  const today = new Date();
  let age = today.getUTCFullYear() - year;
  const birthdayHasPassed =
    today.getUTCMonth() + 1 > month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);
  if (!birthdayHasPassed) age -= 1;
  return age < 18;
}

export const caseFileDemographicsSchema = yup
  .object({
    userId: yup
      .string()
      .transform((value, originalValue) =>
        originalValue === '' ? null : value,
      )
      .uuid()
      .nullable()
      .optional(),
    name: text(180).min(2, 'El nombre debe tener al menos 2 caracteres'),
    birthDate: dateOnly.required('La fecha de nacimiento es obligatoria'),
    contact: text(500).min(1, 'El contacto es obligatorio'),
    occupation: text(300).min(1, 'La ocupación es obligatoria'),
    startDate: dateOnly.required('La fecha de inicio es obligatoria'),
    referredBy: text(500).min(1, 'Indica quién derivó o si fue consulta directa'),
    consentAcceptedAt: yup
      .date()
      .typeError('Registra la fecha de consentimiento')
      .required('El consentimiento es obligatorio'),
    guardianName: optionalText(180),
    guardianConsent: yup.boolean().nullable().optional(),
    frequency: text(120).min(1, 'La frecuencia es obligatoria'),
    sessionDuration: yup
      .number()
      .integer()
      .min(1)
      .max(480)
      .required('La duración de sesión es obligatoria'),
    fee: yup
      .number()
      .min(0)
      .max(99999999.99)
      .required('El honorario es obligatorio'),
    currency: yup
      .string()
      .trim()
      .uppercase()
      .matches(/^[A-Z]{3}$/, 'Indica una moneda de tres letras')
      .required('La moneda es obligatoria'),
    status: yup
      .mixed<CaseFileStatus>()
      .oneOf(Object.values(CaseFileStatus))
      .required(),
  })
  .noUnknown()
  .test('minor-guardian', function validateGuardian(value) {
    if (!value?.birthDate || !isMinor(value.birthDate)) return true;
    if (!value.guardianName) {
      return this.createError({
        path: 'guardianName',
        message: 'El nombre del tutor es obligatorio para menores de edad',
      });
    }
    if (value.guardianConsent !== true) {
      return this.createError({
        path: 'guardianConsent',
        message: 'El consentimiento del tutor es obligatorio para menores',
      });
    }
    return true;
  });

export const demandSchema = yup
  .object({
    demand: text(),
    presentState: text(),
    desiredState: text(),
    objective: text(),
    checks: yup
      .object({
        positive: yup.boolean().required(),
        verifiable: yup.boolean().required(),
        underControl: yup.boolean().required(),
        ecological: yup.boolean().required(),
      })
      .noUnknown()
      .required(),
    evidence: text(),
  })
  .noUnknown();

export const historySchema = yup
  .object({
    context: text(),
    previousAttempts: text(),
    previousTherapies: text(),
    resources: text(),
    strengths: text(),
  })
  .noUnknown();

export const profileSchema = yup
  .object({
    systems: yup
      .array()
      .of(yup.mixed<'V' | 'A' | 'K'>().oneOf(['V', 'A', 'K']).required())
      .min(1, 'Selecciona al menos un sistema representacional')
      .required(),
    metaprograms: text(),
    values: text(),
    criteria: text(),
    limitingBeliefs: text(),
    empoweringBeliefs: text(),
    logicalLevels: text(),
  })
  .noUnknown();

const scaleValue = yup
  .number()
  .min(0)
  .max(10)
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? null : value,
  )
  .nullable();

export const progressSchema = yup
  .object({
    initial: scaleValue.required('La escala inicial es obligatoria'),
    average: scaleValue.optional(),
    closing: scaleValue.optional(),
    ecology: text(),
    achievements: text(),
    learnings: text(),
    followUp: text(),
  })
  .noUnknown();

export const privateCoachSchema = yup
  .object({
    referralSignals: text(),
    observations: text(),
    supervision: text(),
  })
  .noUnknown();

const sessionSchema = yup
  .object({
    id: yup.string().uuid().optional(),
    number: yup.number().integer().min(1).required(),
    date: dateOnly.required(),
    topic: text(),
    techniqueIds: yup.array().of(yup.string().uuid().required()).required(),
    verbalChanges: text(),
    nonverbalChanges: text(),
    task: text(),
    nextPlan: text(),
  })
  .noUnknown();

export const sessionsSchema = yup
  .array()
  .of(sessionSchema)
  .test('unique-session-numbers', 'No repitas el número de sesión', (sessions) =>
    sessions
      ? new Set(sessions.map((session) => session.number)).size === sessions.length
      : true,
  )
  .required();

export const caseFileCreateSchema = caseFileDemographicsSchema;

export const caseFileListQuerySchema = yup
  .object({
    q: yup.string().trim().max(120).default(''),
    includeArchived: yup.boolean().default(false),
    page: yup.number().integer().min(1).default(1),
    limit: yup.number().integer().min(1).max(100).default(50),
  })
  .noUnknown();

export const caseFileIdParamsSchema = yup
  .object({ id: yup.string().uuid().required() })
  .noUnknown();

export const caseFileSectionSchemas = {
  demographics: caseFileDemographicsSchema,
  demand: demandSchema,
  history: historySchema,
  profile: profileSchema,
  sessions: sessionsSchema,
  progress: progressSchema,
  privateCoach: privateCoachSchema,
} as const;

export type CaseFileSection = keyof typeof caseFileSectionSchemas;
export type CaseFileDemographics = yup.InferType<typeof caseFileDemographicsSchema>;
export type SessionInput = yup.InferType<typeof sessionSchema>;
