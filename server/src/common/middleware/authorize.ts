import type { RequestHandler } from 'express';
import { HttpError } from '../HttpError';
import { hasPermission, type Permission } from '../permissions';

export function authorize(permission: Permission): RequestHandler {
  return (request, _response, next) => {
    const user = request.authUser;

    if (!user) {
      return next(
        new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar'),
      );
    }

    if (!hasPermission(user.role, permission)) {
      return next(
        new HttpError(403, 'FORBIDDEN', 'No tienes permiso para esta acción'),
      );
    }

    return next();
  };
}
