import { resolve } from 'node:path';
import dotenv from 'dotenv';
import * as yup from 'yup';

dotenv.config({ path: resolve(__dirname, '../../../.env') });

const envSchema = yup.object({
  NODE_ENV: yup
    .mixed<'development' | 'test' | 'production'>()
    .oneOf(
      ['development', 'test', 'production'],
      'debe ser development, test o production',
    )
    .default('development'),
  PORT: yup
    .number()
    .typeError('debe ser un número')
    .integer('debe ser un entero')
    .positive('debe ser mayor que cero')
    .default(3001),
  DATABASE_URL: yup
    .string()
    .required('es obligatoria')
    .matches(
      /^postgres(ql)?:\/\/.+/,
      'debe comenzar con postgres:// o postgresql:// y contener un destino',
    ),
  ACCESS_TOKEN_SECRET: yup
    .string()
    .required('es obligatoria')
    .min(32, 'debe tener al menos 32 caracteres'),
  ADMIN_EMAIL: yup
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .email('debe ser un correo válido')
    .optional(),
  ADMIN_PASSWORD: yup
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .min(12, 'debe tener al menos 12 caracteres')
    .optional(),
});

export const env = (() => {
  try {
    return envSchema.validateSync(process.env, {
      abortEarly: false,
      stripUnknown: true,
    });
  } catch (error: unknown) {
    if (error instanceof yup.ValidationError) {
      const issues = error.inner.length > 0 ? error.inner : [error];
      const messages = issues.map(
        (issue) => `${issue.path ?? 'entorno'}: ${issue.message}`,
      );
      console.error(`Configuración de entorno inválida:\n${messages.join('\n')}`);
      throw new Error('Validación del entorno fallida');
    }

    throw error;
  }
})();
