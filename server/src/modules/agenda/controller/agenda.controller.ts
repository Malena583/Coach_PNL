import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import { agendaService } from '../service/agenda.service';

function actorId(request: Request): string {
  if (!request.authUser) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
  }
  return request.authUser.id;
}

function handle(
  operation: (request: Request) => Promise<unknown>,
  status = 200,
): RequestHandler {
  return async (request, response, next) => {
    try {
      return sendSuccess(response, await operation(request), status);
    } catch (error: unknown) {
      return next(error);
    }
  };
}

export const listPublicSlots = handle((request) =>
  agendaService.listPublicSlots(request.params.serviceId),
);

export const listAdminSlots = handle((request) =>
  agendaService.listAdminSlots(request.params.serviceId),
);

export const createSlot = handle(
  (request) =>
    agendaService.createSlot(
      request.params.serviceId,
      request.body.startsAt,
    ),
  201,
);

export const cancelSlot = handle((request) =>
  agendaService.cancelSlot(request.params.slotId),
);

export const bookSlot = handle(
  (request) => agendaService.book(actorId(request), request.params.slotId),
  201,
);

export const listOwnBookings = handle((request) =>
  agendaService.listOwnBookings(actorId(request)),
);

export const cancelOwnBooking = handle((request) =>
  agendaService.cancelOwnBooking(
    actorId(request),
    request.params.bookingId,
  ),
);
