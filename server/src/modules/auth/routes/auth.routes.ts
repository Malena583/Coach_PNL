import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import { validate } from '../../../common/middleware/validate';
import { HttpError } from '../../../common/HttpError';
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../schema/auth.schema';
import * as authController from '../controller/auth.controller';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'LOGIN_RATE_LIMITED',
        message: 'Demasiados intentos. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'REGISTER_RATE_LIMITED',
        message: 'Demasiados intentos de registro. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const profileUpdateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'PROFILE_UPDATE_RATE_LIMITED',
        message: 'Demasiados intentos. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const authRouter = Router();

authRouter.post('/register', registerLimiter, validate(registerSchema), authController.register);
authRouter.post('/login', loginLimiter, validate(loginSchema), authController.login);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/logout', authController.logout);
authRouter.get(
  '/me',
  authenticate,
  authorize('profile:read_own'),
  authController.me,
);
authRouter.patch(
  '/me',
  profileUpdateLimiter,
  authenticate,
  authorize('profile:update_own'),
  validate(updateProfileSchema),
  authController.updateProfile,
);
authRouter.use((_request, _response, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'Ruta de autenticación no encontrada'));
});

export default authRouter;
