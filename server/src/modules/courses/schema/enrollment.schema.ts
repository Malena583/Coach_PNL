import * as yup from 'yup';

export const courseIdParamsSchema = yup.object({
  courseId: yup.string().uuid().required(),
});
