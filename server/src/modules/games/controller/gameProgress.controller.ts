import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import { gameProgressService } from '../service/gameProgress.service';

function actorId(request: Request): string {
  if (!request.authUser) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
  }
  return request.authUser.id;
}

function handle(
  operation: (request: Request) => Promise<unknown>,
): RequestHandler {
  return async (request, response, next) => {
    try {
      return sendSuccess(response, await operation(request));
    } catch (error: unknown) {
      return next(error);
    }
  };
}

export const listOwnProgress = handle((request) =>
  gameProgressService.listOwn(actorId(request)),
);

export const getOwnProgress = handle((request) =>
  gameProgressService.getOwn(actorId(request), request.params.gameId),
);

export const saveOwnNotes = handle((request) =>
  gameProgressService.saveNotes(
    actorId(request),
    request.params.gameId,
    request.body.notes,
  ),
);

export const completeOwnGame = handle((request) =>
  gameProgressService.complete(
    actorId(request),
    request.params.gameId,
    request.body.runId,
  ),
);

export const deleteOwnProgress = handle((request) =>
  gameProgressService.deleteOwn(actorId(request), request.params.gameId),
);
