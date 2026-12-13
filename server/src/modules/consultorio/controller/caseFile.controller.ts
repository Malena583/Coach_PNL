import type { RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import type { CaseFileSection } from '../schema/caseFile.schema';
import { caseFileService } from '../service/caseFile.service';

function handle(
  action: (
    request: Parameters<RequestHandler>[0],
    response: Parameters<RequestHandler>[1],
  ) => Promise<unknown>,
): RequestHandler {
  return async (request, response, next) => {
    try {
      await action(request, response);
    } catch (error: unknown) {
      next(error);
    }
  };
}

function actorId(request: Parameters<RequestHandler>[0]): string {
  if (!request.authUser) {
    throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
  }
  return request.authUser.id;
}

export const listCaseFiles: RequestHandler = handle(async (request, response) => {
  const query = response.locals.validatedQuery as {
    q: string;
    includeArchived: boolean;
    page: number;
    limit: number;
  };
  const result = await caseFileService.list(actorId(request), query);
  sendSuccess(response, result.items, 200, result.meta);
});

export const listClients: RequestHandler = handle(async (_request, response) => {
  sendSuccess(response, await caseFileService.listClients());
});

export const getCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.get(actorId(request), request.params.id);
  sendSuccess(response, result);
});

export const createCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.create(actorId(request), request.body);
  sendSuccess(response, result, 201);
});

export function updateCaseFileSection(
  section: CaseFileSection,
): RequestHandler {
  return handle(async (request, response) => {
    const result = await caseFileService.updateSection(
      actorId(request),
      request.params.id,
      section,
      request.body,
    );
    sendSuccess(response, result);
  });
}

export const archiveCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.archive(actorId(request), request.params.id);
  sendSuccess(response, result);
});
