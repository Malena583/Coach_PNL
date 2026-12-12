import type { ErrorRequestHandler } from 'express';
import { HttpError } from './HttpError';

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  const isExpectedError = error instanceof HttpError;
  const status = isExpectedError ? error.status : 500;

  if (!isExpectedError) {
    console.error(
      'Unhandled server error:',
      error instanceof Error ? error.name : 'UnknownError',
    );
  }

  response.status(status).json({
    error: {
      code: isExpectedError ? error.code : 'INTERNAL_SERVER_ERROR',
      message: isExpectedError ? error.message : 'Error interno del servidor',
      details: isExpectedError ? error.details : null,
    },
  });
};
