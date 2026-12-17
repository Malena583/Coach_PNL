import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../../common/middleware/authenticate';
import { authorize } from '../../../common/middleware/authorize';
import { validate, validateParams } from '../../../common/middleware/validate';
import * as controller from '../controller/agenda.controller';
import {
  bookingIdParamsSchema,
  createSlotSchema,
  serviceIdParamsSchema,
  slotIdParamsSchema,
} from '../schema/agenda.schema';

const agendaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 90,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: 'AGENDA_RATE_LIMITED',
        message: 'Demasiadas solicitudes de agenda. Inténtalo más tarde',
        details: null,
      },
    });
  },
});

const agendaRouter = Router();
agendaRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});
agendaRouter.use(agendaLimiter);

agendaRouter.get(
  '/services/:serviceId/slots',
  validateParams(serviceIdParamsSchema),
  controller.listPublicSlots,
);
agendaRouter.get(
  '/admin/services/:serviceId/slots',
  authenticate,
  authorize('appointment:manage'),
  validateParams(serviceIdParamsSchema),
  controller.listAdminSlots,
);
agendaRouter.post(
  '/admin/services/:serviceId/slots',
  authenticate,
  authorize('appointment:manage'),
  validateParams(serviceIdParamsSchema),
  validate(createSlotSchema),
  controller.createSlot,
);
agendaRouter.patch(
  '/admin/slots/:slotId/cancel',
  authenticate,
  authorize('appointment:manage'),
  validateParams(slotIdParamsSchema),
  controller.cancelSlot,
);
agendaRouter.get(
  '/me/bookings',
  authenticate,
  authorize('appointment:read_own'),
  controller.listOwnBookings,
);
agendaRouter.post(
  '/slots/:slotId/book',
  authenticate,
  authorize('appointment:create'),
  validateParams(slotIdParamsSchema),
  controller.bookSlot,
);
agendaRouter.delete(
  '/me/bookings/:bookingId',
  authenticate,
  authorize('appointment:update_own'),
  validateParams(bookingIdParamsSchema),
  controller.cancelOwnBooking,
);

export default agendaRouter;
