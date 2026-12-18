import type { Request, RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import type { UsersQuery } from '../schema/users.schema';
import { usersService } from '../service/users.service';

function actorId(request: Request): string {
  if (!request.authUser) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
  }
  return request.authUser.id;
}

export const list: RequestHandler = async (request, response, next) => {
  try {
    const result = await usersService.list(
      response.locals.validatedQuery as UsersQuery,
    );
    return sendSuccess(response, result.items, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: Math.ceil(result.total / result.limit),
    });
  } catch (error: unknown) {
    return next(error);
  }
};

export const updateRole: RequestHandler = async (request, response, next) => {
  try {
    return sendSuccess(
      response,
      await usersService.updateRole(
        actorId(request),
        request.params.id,
        request.body.role,
      ),
    );
  } catch (error: unknown) {
    return next(error);
  }
};

export const updateStatus: RequestHandler = async (request, response, next) => {
  try {
    return sendSuccess(
      response,
      await usersService.updateStatus(
        actorId(request),
        request.params.id,
        request.body.isActive,
      ),
    );
  } catch (error: unknown) {
    return next(error);
  }
};
