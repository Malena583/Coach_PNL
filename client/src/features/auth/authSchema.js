import * as yup from 'yup';

const passwordSchema = yup
  .string()
  .min(12, 'La contraseña debe tener al menos 12 caracteres')
  .required('La contraseña es obligatoria');

export const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('Ingresa un correo válido')
    .required('El correo es obligatorio'),
  password: yup.string().required('La contraseña es obligatoria'),
});

export const registerSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(120, 'El nombre no puede superar 120 caracteres')
    .required('El nombre es obligatorio'),
  email: yup
    .string()
    .trim()
    .email('Ingresa un correo válido')
    .max(254, 'El correo no puede superar 254 caracteres')
    .required('El correo es obligatorio'),
  password: passwordSchema,
  privacyAccepted: yup
    .boolean()
    .oneOf([true], 'Debes aceptar la política de privacidad')
    .required('Debes aceptar la política de privacidad'),
});

export const profileSchema = yup
  .object({
    name: yup
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(120, 'El nombre no puede superar 120 caracteres')
      .matches(/^[^<>]*$/, 'El nombre no puede contener etiquetas HTML')
      .required('El nombre es obligatorio'),
    currentPassword: yup.string().optional(),
    newPassword: yup.string().when('currentPassword', {
      is: (value) => Boolean(value),
      then: () => passwordSchema,
      otherwise: (schema) => schema.optional(),
    }),
    confirmPassword: yup.string().when('currentPassword', {
      is: (value) => Boolean(value),
      then: (schema) =>
        schema
          .required('Confirma la nueva contraseña')
          .oneOf([yup.ref('newPassword')], 'Las contraseñas no coinciden'),
      otherwise: (schema) => schema.optional(),
    }),
  })
  .test(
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

export function toFieldErrors(validationError) {
  return (validationError.inner ?? []).reduce((errors, issue) => {
    if (issue.path) errors[issue.path] = issue.message;
    return errors;
  }, {});
}
