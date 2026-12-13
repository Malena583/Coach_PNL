import type { Response } from 'express';

export interface ApiResponse<T> {
  data: T;
  meta: Record<string, unknown> | null;
}

export function sendSuccess<T>(
  response: Response,
  data: T,
  status = 200,
  meta: Record<string, unknown> | null = null,
): Response<ApiResponse<T>> {
  return response.status(status).json({ data, meta });
}
