import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import { validateParams } from '../../../common/middleware/validate';
import * as controller from '../controller/enrollment.controller';
import { courseIdParamsSchema } from '../schema/enrollment.schema';

const enrollmentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'COURSE_ENROLLMENT_RATE_LIMITED',
        message: 'Demasiadas solicitudes de inscripción. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const enrollmentRouter = Router();
enrollmentRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
enrollmentRouter.use(enrollmentLimiter);
enrollmentRouter.get(
  '/me/enrollments',
  authenticate,
  authorize('course:enroll'),
  controller.listOwn,
);
enrollmentRouter.post(
  '/me/enrollments/:courseId',
  authenticate,
  authorize('course:enroll'),
  validateParams(courseIdParamsSchema),
  controller.enroll,
);
enrollmentRouter.delete(
  '/me/enrollments/:courseId',
  authenticate,
  authorize('course:enroll'),
  validateParams(courseIdParamsSchema),
  controller.cancel,
);
enrollmentRouter.get(
  '/admin/:courseId/enrollments',
  authenticate,
  authorize('course:manage'),
  validateParams(courseIdParamsSchema),
  controller.listForAdmin,
);

export default enrollmentRouter;
