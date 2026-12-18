import * as yup from 'yup';
import { InquiryVakChannel } from '../entity/Inquiry';

export const inquiryIdParamsSchema = yup.object({
  id: yup.string().uuid().required(),
});

export const createInquirySchema = yup.object({
  goal: yup
    .string()
    .trim()
    .min(1, 'Describe brevemente tu objetivo')
    .max(1000, 'No puede superar 1000 caracteres')
    .matches(/^[^<>]*$/, 'No puede contener etiquetas HTML')
    .required('Escribe tu objetivo'),
  vakChannel: yup
    .mixed<InquiryVakChannel>()
    .oneOf(Object.values(InquiryVakChannel))
    .required('Selecciona un canal'),
});

export const answerInquirySchema = yup.object({
  reply: yup
    .string()
    .trim()
    .min(1, 'Escribe una respuesta')
    .max(2000, 'No puede superar 2000 caracteres')
    .matches(/^[^<>]*$/, 'No puede contener etiquetas HTML')
    .required('Escribe una respuesta'),
  recommendedTechniqueId: yup.string().uuid().nullable().default(null),
});
