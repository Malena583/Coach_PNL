import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import {
  validate,
  validateParams,
  validateQuery,
} from '../../../common/middleware/validate';
import * as controller from '../controller/users.controller';
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
  usersQuerySchema,
} from '../schema/users.schema';

const usersLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'USERS_RATE_LIMITED',
        message: 'Demasiadas solicitudes. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const usersRouter = Router();
usersRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
usersRouter.use(usersLimiter);
usersRouter.get(
  '/admin',
  authenticate,
  authorize('user:read'),
  validateQuery(usersQuerySchema),
  controller.list,
);
usersRouter.patch(
  '/admin/:id/role',
  authenticate,
  authorize('user:update'),
  validateParams(userIdParamsSchema),
  validate(updateUserRoleSchema),
  controller.updateRole,
);
usersRouter.patch(
  '/admin/:id/status',
  authenticate,
  authorize('user:update'),
  validateParams(userIdParamsSchema),
  validate(updateUserStatusSchema),
  controller.updateStatus,
);

export default usersRouter;
