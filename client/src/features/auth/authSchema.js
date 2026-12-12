import * as yup from 'yup';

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
  password: yup
    .string()
    .min(12, 'La contraseña debe tener al menos 12 caracteres')
    .required('La contraseña es obligatoria'),
  privacyAccepted: yup
    .boolean()
    .oneOf([true], 'Debes aceptar la política de privacidad')
    .required('Debes aceptar la política de privacidad'),
});

export function toFieldErrors(validationError) {
  return (validationError.inner ?? []).reduce((errors, issue) => {
    if (issue.path) errors[issue.path] = issue.message;
    return errors;
  }, {});
}
