import * as yup from 'yup';

export const passwordSchema = yup
  .string()
  .min(12, 'debe tener al menos 12 caracteres')
  .required('es obligatoria');

export const registerSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'debe tener al menos 2 caracteres')
    .max(120, 'no puede superar 120 caracteres')
    .required('es obligatorio'),
  email: yup
    .string()
    .trim()
    .email('debe ser un correo válido')
    .max(254, 'no puede superar 254 caracteres')
    .required('es obligatorio'),
  password: passwordSchema,
  privacyAccepted: yup
    .boolean()
    .oneOf([true], 'Debes aceptar la política de privacidad')
    .required('Debes aceptar la política de privacidad'),
});

export const updateProfileSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'debe tener al menos 2 caracteres')
    .max(120, 'no puede superar 120 caracteres')
    .matches(/^[^<>]*$/, 'no puede contener etiquetas HTML')
    .required('es obligatorio'),
  currentPassword: yup.string().optional(),
  newPassword: yup.string().when('currentPassword', {
    is: (value: string | undefined) => Boolean(value),
    then: () => passwordSchema,
    otherwise: () => yup.string().optional(),
  }),
  confirmPassword: yup.string().when('currentPassword', {
    is: (value: string | undefined) => Boolean(value),
    then: (schema) =>
      schema
        .required('es obligatoria')
        .oneOf([yup.ref('newPassword')], 'Las contraseñas no coinciden'),
    otherwise: (schema) => schema.optional(),
  }),
}).test(
  'password-fields-together',
  'Completa los tres campos para cambiar la contraseña',
  function (value) {
    const hasAnyPassword = Boolean(
      value?.currentPassword || value?.newPassword || value?.confirmPassword,
    );
    if (
      !hasAnyPassword ||
      (value?.currentPassword && value.newPassword && value.confirmPassword)
    ) {
      return true;
    }
    return this.createError({
      path: 'currentPassword',
      message: 'Completa los tres campos para cambiar la contraseña',
    });
  },
);

export const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('debe ser un correo válido')
    .max(254, 'no puede superar 254 caracteres')
    .required('es obligatorio'),
  password: yup.string().required('es obligatoria'),
});
