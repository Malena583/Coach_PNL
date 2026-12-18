import type { CookieOptions, RequestHandler, Response } from 'express';
import { env } from '../../../config/env';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import { authService } from '../service/auth.service';
import { REFRESH_TOKEN_TTL_MS } from '../service/refreshToken';

const REFRESH_COOKIE_NAME = 'refreshToken';
const refreshCookieScope: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
};

function setRefreshCookie(response: Response, token: string) {
  response.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieScope,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export const register: RequestHandler = async (request, response, next) => {
  try {
    const user = await authService.register(request.body);
    return sendSuccess(response, user, 201);
  } catch (error: unknown) {
    return next(error);
  }
};

export const login: RequestHandler = async (request, response, next) => {
  try {
    const session = await authService.login(request.body);
    setRefreshCookie(response, session.refreshToken);
    return sendSuccess(response, {
      accessToken: session.accessToken,
      user: session.user,
    });
  } catch (error: unknown) {
    return next(error);
  }
};

export const refresh: RequestHandler = async (request, response, next) => {
  const token: unknown = request.cookies?.[REFRESH_COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) {
    return next(new HttpError(401, 'INVALID_REFRESH_TOKEN', 'La sesión expiró'));
  }

  try {
    const session = await authService.refresh(token);
    setRefreshCookie(response, session.refreshToken);
    return sendSuccess(response, {
      accessToken: session.accessToken,
      user: session.user,
    });
  } catch (error: unknown) {
    return next(error);
  }
};

export const logout: RequestHandler = async (request, response, next) => {
  const token: unknown = request.cookies?.[REFRESH_COOKIE_NAME];

  try {
    await authService.logout(typeof token === 'string' ? token : undefined);
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieScope);
    return sendSuccess(response, { loggedOut: true });
  } catch (error: unknown) {
    return next(error);
  }
};

export const me: RequestHandler = async (request, response, next) => {
  if (!request.authUser) {
    return next(new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar'));
  }

  try {
    const user = await authService.me(request.authUser.id);
    return sendSuccess(response, user);
  } catch (error: unknown) {
    return next(error);
  }
};

export const updateProfile: RequestHandler = async (request, response, next) => {
  if (!request.authUser) {
    return next(new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar'));
  }

  try {
    return sendSuccess(
      response,
      await authService.updateProfile(request.authUser.id, request.body),
    );
  } catch (error: unknown) {
    return next(error);
  }
};
