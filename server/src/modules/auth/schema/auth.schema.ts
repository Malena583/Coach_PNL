import * as yup from 'yup';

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
  password: yup
    .string()
    .min(12, 'debe tener al menos 12 caracteres')
    .required('es obligatoria'),
  privacyAccepted: yup
    .boolean()
    .oneOf([true], 'Debes aceptar la política de privacidad')
    .required('Debes aceptar la política de privacidad'),
});

export const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('debe ser un correo válido')
    .max(254, 'no puede superar 254 caracteres')
    .required('es obligatorio'),
  password: yup.string().required('es obligatoria'),
});
