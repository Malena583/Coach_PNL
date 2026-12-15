import * as yup from 'yup';

const plainText = (maxLength = 4000) =>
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

const optionalDate = dateOnly
  .transform((value, originalValue) =>
    originalValue === '' ? null : value,
  )
  .nullable()
  .optional();

const optionalNumber = yup
  .number()
  .transform((value, originalValue) =>
    originalValue === '' || originalValue === null ? null : value,
  )
  .nullable()
  .optional();

function isMinor(birthDate) {
  const [year, month, day] = birthDate.split('-').map(Number);
  const today = new Date();
  let age = today.getUTCFullYear() - year;
  const birthdayHasPassed =
    today.getUTCMonth() + 1 > month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);
  if (!birthdayHasPassed) age -= 1;
  return age < 18;
}

export const demographicsSchema = yup
  .object({
    clientUserId: yup
      .string()
      .transform((value, originalValue) =>
        originalValue === '' ? null : value,
      )
      .uuid()
      .nullable()
      .optional(),
    name: plainText(180)
      .min(2, 'El nombre debe tener al menos 2 caracteres'),
    birthDate: dateOnly.required('La fecha de nacimiento es obligatoria'),
    contact: plainText(500).min(1, 'El contacto es obligatorio'),
    occupation: plainText(300).min(1, 'La ocupación es obligatoria'),
    startDate: dateOnly.required('La fecha de inicio es obligatoria'),
    referredBy: plainText(500).min(1, 'Indica quién derivó o si fue consulta directa'),
    guardianName: optionalText(180),
    guardianConsent: yup.boolean().nullable().optional(),
    frequency: plainText(120).min(1, 'La frecuencia es obligatoria'),
    sessionDuration: yup.number().integer().min(1).max(480).required(),
    fee: yup.number().min(0).max(99999999.99).required(),
    currency: yup
      .string()
      .trim()
      .uppercase()
      .matches(/^[A-Z]{3}$/, 'Indica una moneda de tres letras')
      .default('ARS')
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

export const privacyPolicySchema = yup
  .object({
    text: plainText(20000).min(1),
    requiresReconsent: yup.boolean().required(),
  })
  .noUnknown();

export const consentAcceptanceSchema = yup
  .object({
    accepted: yup
      .boolean()
      .oneOf([true], 'Debes aceptar la política de privacidad')
      .required(),
  })
  .noUnknown();

export const clientDraftSchema = yup
  .object({
    name: optionalText(180),
    birthDate: optionalDate,
    contact: optionalText(500),
    occupation: optionalText(300),
    startDate: optionalDate,
    referredBy: optionalText(500),
    guardianName: optionalText(180),
    guardianConsent: yup.boolean().nullable().optional(),
    frequency: optionalText(120),
    sessionDuration: optionalNumber.integer().min(1).max(480),
    fee: optionalNumber.min(0).max(99999999.99),
    currency: yup
      .string()
      .trim()
      .uppercase()
      .transform((value, originalValue) =>
        originalValue === '' ? null : value,
      )
      .matches(/^[A-Z]{3}$/, 'Indica una moneda de tres letras')
      .nullable()
      .optional(),
    demand: yup
      .object({
        demand: optionalText(),
        presentState: optionalText(),
        desiredState: optionalText(),
        objective: optionalText(),
        checks: yup
          .object({
            positive: yup.boolean().optional(),
            verifiable: yup.boolean().optional(),
            underControl: yup.boolean().optional(),
            ecological: yup.boolean().optional(),
          })
          .noUnknown()
          .optional(),
        evidence: optionalText(),
      })
      .noUnknown()
      .optional()
      .default(undefined),
    history: yup
      .object({
        context: optionalText(),
        previousAttempts: optionalText(),
        previousTherapies: optionalText(),
        resources: optionalText(),
        strengths: optionalText(),
      })
      .noUnknown()
      .optional()
      .default(undefined),
  })
  .noUnknown();

const sectionText = plainText();

export const demandSchema = yup
  .object({
    demand: sectionText,
    presentState: sectionText,
    desiredState: sectionText,
    objective: sectionText,
    checks: yup
      .object({
        positive: yup.boolean().required(),
        verifiable: yup.boolean().required(),
        underControl: yup.boolean().required(),
        ecological: yup.boolean().required(),
      })
      .noUnknown()
      .required(),
    evidence: sectionText,
  })
  .noUnknown();

export const historySchema = yup
  .object({
    context: sectionText,
    previousAttempts: sectionText,
    previousTherapies: sectionText,
    resources: sectionText,
    strengths: sectionText,
  })
  .noUnknown();

export const profileSchema = yup
  .object({
    systems: yup
      .array()
      .of(yup.string().oneOf(['V', 'A', 'K']).required())
      .min(1, 'Selecciona al menos un sistema representacional')
      .required(),
    metaprograms: sectionText,
    values: sectionText,
    criteria: sectionText,
    limitingBeliefs: sectionText,
    empoweringBeliefs: sectionText,
    logicalLevels: sectionText,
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
    ecology: sectionText,
    achievements: sectionText,
    learnings: sectionText,
    followUp: sectionText,
  })
  .noUnknown();

export const privateCoachSchema = yup
  .object({
    referralSignals: sectionText,
    observations: sectionText,
    supervision: sectionText,
  })
  .noUnknown();

const sessionSchema = yup
  .object({
    id: yup.string().uuid().optional(),
    number: yup.number().integer().min(1).required(),
    date: dateOnly.required(),
    topic: sectionText,
    techniqueIds: yup.array().of(yup.string().uuid().required()).required(),
    verbalChanges: sectionText,
    nonverbalChanges: sectionText,
    task: sectionText,
    nextPlan: sectionText,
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

export const sectionSchemas = {
  demographics: demographicsSchema,
  demand: demandSchema,
  history: historySchema,
  profile: profileSchema,
  sessions: sessionsSchema,
  progress: progressSchema,
  privateCoach: privateCoachSchema,
};

export const emptySections = {
  demographics: {
    clientUserId: '',
    name: '',
    birthDate: '',
    contact: '',
    occupation: '',
    startDate: new Date().toISOString().slice(0, 10),
    referredBy: '',
    guardianName: '',
    guardianConsent: false,
    frequency: '',
    sessionDuration: 60,
    fee: '0',
    currency: 'ARS',
    consentMedium: '',
  },
  demand: {
    demand: '',
    presentState: '',
    desiredState: '',
    objective: '',
    checks: {
      positive: false,
      verifiable: false,
      underControl: false,
      ecological: false,
    },
    evidence: '',
  },
  history: {
    context: '',
    previousAttempts: '',
    previousTherapies: '',
    resources: '',
    strengths: '',
  },
  profile: {
    systems: [],
    metaprograms: '',
    values: '',
    criteria: '',
    limitingBeliefs: '',
    empoweringBeliefs: '',
    logicalLevels: '',
  },
  sessions: [],
  progress: {
    initial: 0,
    average: null,
    closing: null,
    ecology: '',
    achievements: '',
    learnings: '',
    followUp: '',
  },
  privateCoach: {
    referralSignals: '',
    observations: '',
    supervision: '',
  },
};

export const sectionTabs = [
  { key: 'demographics', label: 'Ficha' },
  { key: 'demand', label: 'Demanda y objetivo' },
  { key: 'history', label: 'Historia' },
  { key: 'profile', label: 'Perfil PNL' },
  { key: 'sessions', label: 'Sesiones' },
  { key: 'progress', label: 'Progreso' },
  { key: 'privateCoach', label: 'Privado del coach' },
];
