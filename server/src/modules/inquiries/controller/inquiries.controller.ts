import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import { inquiriesService } from '../service/inquiries.service';

function actorId(request: Request): string {
  if (!request.authUser) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
  }
  return request.authUser.id;
}

export const listOwn: RequestHandler = async (request, response, next) => {
  try {
    return sendSuccess(response, await inquiriesService.listOwn(actorId(request)));
  } catch (error: unknown) {
    return next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    return sendSuccess(
      response,
      await inquiriesService.create(actorId(request), request.body),
      201,
    );
  } catch (error: unknown) {
    return next(error);
  }
};

export const listForAdmin: RequestHandler = async (_request, response, next) => {
  try {
    return sendSuccess(response, await inquiriesService.listForAdmin());
  } catch (error: unknown) {
    return next(error);
  }
};

export const answer: RequestHandler = async (request, response, next) => {
  try {
    return sendSuccess(
      response,
      await inquiriesService.answer(request.params.id, request.body),
    );
  } catch (error: unknown) {
    return next(error);
  }
};
