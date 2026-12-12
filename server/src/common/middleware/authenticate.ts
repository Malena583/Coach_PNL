import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { dataSource } from '../../database/dataSource';
import { User } from '../../modules/auth/entity/User';
import { HttpError } from '../HttpError';

function unauthorized(): HttpError {
  return new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
}

export const authenticate: RequestHandler = async (
  request,
  _response,
  next,
) => {
  const authorization = request.header('authorization');
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return next(unauthorized());
  }

  try {
    const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET, {
      algorithms: ['HS256'],
    });
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return next(unauthorized());
    }

    const user = await dataSource.getRepository(User).findOne({
      where: { id: payload.sub, isActive: true },
      select: ['id', 'role'],
    });

    if (!user) {
      return next(unauthorized());
    }

    request.authUser = { id: user.id, role: user.role };
    return next();
  } catch (error: unknown) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next(unauthorized());
    }

    return next(error);
  }
};
