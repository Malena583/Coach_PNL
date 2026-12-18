import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import { validate, validateParams } from '../../../common/middleware/validate';
import * as controller from '../controller/inquiries.controller';
import {
  answerInquirySchema,
  createInquirySchema,
  inquiryIdParamsSchema,
} from '../schema/inquiries.schema';

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'INQUIRIES_RATE_LIMITED',
        message: 'Demasiadas solicitudes. Inténtalo más tarde',
        details: null,
      },
    });
  },
});
const inquiryCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'INQUIRY_CREATE_RATE_LIMITED',
        message: 'Demasiados intentos de envío. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const inquiriesRouter = Router();
inquiriesRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
inquiriesRouter.use(inquiryLimiter);
inquiriesRouter.get(
  '/me',
  authenticate,
  authorize('inquiry:read_own'),
  controller.listOwn,
);
inquiriesRouter.post(
  '/me',
  inquiryCreateLimiter,
  authenticate,
  authorize('inquiry:create'),
  validate(createInquirySchema),
  controller.create,
);
inquiriesRouter.get(
  '/admin',
  authenticate,
  authorize('inquiry:read'),
  controller.listForAdmin,
);
inquiriesRouter.patch(
  '/admin/:id/answer',
  authenticate,
  authorize('inquiry:answer'),
  validateParams(inquiryIdParamsSchema),
  validate(answerInquirySchema),
  controller.answer,
);

export default inquiriesRouter;
