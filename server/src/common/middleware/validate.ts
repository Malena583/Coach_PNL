import type { RequestHandler } from 'express';
import * as yup from 'yup';
import { HttpError } from '../HttpError';

export function validate(schema: yup.AnySchema): RequestHandler {
  return async (request, _response, next) => {
    try {
      request.body = await schema.validate(request.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      next();
    } catch (error: unknown) {
      if (error instanceof yup.ValidationError) {
        const issues = error.inner.length > 0 ? error.inner : [error];
        return next(
          new HttpError(
            400,
            'INVALID_REQUEST',
            'Revisa los datos enviados',
            issues.map((issue) => ({
              field: issue.path ?? 'body',
              message: issue.message,
            })),
          ),
        );
      }

      return next(error);
    }
  };
}

export function validateParams(schema: yup.AnyObjectSchema): RequestHandler {
  return async (request, _response, next) => {
    try {
      request.params = await schema.validate(request.params, {
        abortEarly: false,
        stripUnknown: true,
      });
      next();
    } catch (error: unknown) {
      if (error instanceof yup.ValidationError) {
        const issues = error.inner.length > 0 ? error.inner : [error];
        return next(
          new HttpError(
            400,
            'INVALID_REQUEST',
            'La dirección solicitada no es válida',
            issues.map((issue) => ({
              field: issue.path ?? 'params',
              message: issue.message,
            })),
          ),
        );
      }

      return next(error);
    }
  };
}

export function validateQuery(schema: yup.AnyObjectSchema): RequestHandler {
  return async (request, response, next) => {
    try {
      response.locals.validatedQuery = await schema.validate(request.query, {
        abortEarly: false,
        stripUnknown: true,
      });
      next();
    } catch (error: unknown) {
      if (error instanceof yup.ValidationError) {
        const issues = error.inner.length > 0 ? error.inner : [error];
        return next(
          new HttpError(
            400,
            'INVALID_QUERY',
            'Revisa los parámetros de búsqueda',
            issues.map((issue) => ({
              field: issue.path ?? 'query',
              message: issue.message,
            })),
          ),
        );
      }

      return next(error);
    }
  };
}
