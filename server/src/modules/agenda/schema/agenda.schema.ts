import * as yup from 'yup';

const uuid = yup.string().uuid().required();

export const serviceIdParamsSchema = yup.object({ serviceId: uuid });
export const slotIdParamsSchema = yup.object({ slotId: uuid });
export const bookingIdParamsSchema = yup.object({ bookingId: uuid });

export const createSlotSchema = yup
  .object({
    startsAt: yup
      .string()
      .matches(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
        'Indica una fecha y hora local válidas',
      )
      .required('La fecha y hora son obligatorias'),
  })
  .noUnknown();
