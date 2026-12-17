import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import { enrollmentService } from '../service/enrollment.service';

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

export const listOwn = handle((request) =>
  enrollmentService.listOwn(actorId(request)),
);

export const enroll = handle(
  (request) =>
    enrollmentService.enroll(actorId(request), request.params.courseId),
  201,
);

export const cancel = handle((request) =>
  enrollmentService.cancel(actorId(request), request.params.courseId),
);

export const listForAdmin = handle((request) =>
  enrollmentService.listForAdmin(request.params.courseId),
);
