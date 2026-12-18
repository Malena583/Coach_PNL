import * as yup from 'yup';
import { UserRole } from '../../../common/permissions';

export const userIdParamsSchema = yup.object({
  id: yup.string().uuid().required(),
});

export const usersQuerySchema = yup.object({
  page: yup.number().integer().min(1).default(1),
  limit: yup.number().integer().min(1).max(50).default(20),
  search: yup.string().trim().max(100).default(''),
  role: yup.mixed<UserRole>().oneOf(Object.values(UserRole)).optional(),
});

export const updateUserRoleSchema = yup.object({
  role: yup.mixed<UserRole>().oneOf(Object.values(UserRole)).required(),
});

export const updateUserStatusSchema = yup.object({
  isActive: yup.boolean().required(),
});

export type UsersQuery = yup.InferType<typeof usersQuerySchema>;
