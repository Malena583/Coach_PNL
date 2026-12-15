import type { ErrorRequestHandler } from 'express';
import { HttpError } from './HttpError';

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  const isExpectedError = error instanceof HttpError;
  const isBodyTooLarge =
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.too.large';
  const status = isExpectedError ? error.status : isBodyTooLarge ? 413 : 500;

  if (!isExpectedError && !isBodyTooLarge) {
    console.error(
      'Unhandled server error:',
      error instanceof Error ? error.name : 'UnknownError',
    );
  }

  response.status(status).json({
    error: {
      code: isExpectedError
        ? error.code
        : isBodyTooLarge
          ? 'REQUEST_TOO_LARGE'
          : 'INTERNAL_SERVER_ERROR',
      message: isExpectedError
        ? error.message
        : isBodyTooLarge
          ? 'El archivo supera el tamaño máximo permitido'
          : 'Error interno del servidor',
      details: isExpectedError ? error.details : null,
    },
  });
};
