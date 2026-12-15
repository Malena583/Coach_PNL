import { pipeline } from 'node:stream/promises';
import type { RequestHandler } from 'express';
import { HttpError } from '../../../common/HttpError';
import { sendSuccess } from '../../../common/response';
import type { CaseFileSection } from '../schema/caseFile.schema';
import { caseFileService } from '../service/caseFile.service';
import { createCaseFilePdf } from '../service/caseFilePdf';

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

export const activePrivacyPolicy: RequestHandler = handle(
  async (_request, response) => {
    sendSuccess(response, await caseFileService.activePolicy());
  },
);

export const listPrivacyPolicies: RequestHandler = handle(
  async (_request, response) => {
    sendSuccess(response, await caseFileService.listPolicies());
  },
);

export const publishPrivacyPolicy: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(
      response,
      await caseFileService.publishPolicy(request.body),
      201,
    );
  },
);

export const listInbox: RequestHandler = handle(async (request, response) => {
  sendSuccess(response, await caseFileService.inbox(actorId(request)));
});

export const getCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.get(actorId(request), request.params.id);
  sendSuccess(response, result);
});

export const getMyCaseFile: RequestHandler = handle(async (request, response) => {
  sendSuccess(response, await caseFileService.getMe(actorId(request)));
});

export const getMyErasureRequest: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(response, await caseFileService.getMyErasureRequest(actorId(request)));
  },
);

export const requestMyErasure: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(
      response,
      await caseFileService.requestMyErasure(actorId(request)),
      201,
    );
  },
);

export const listErasureRequests: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(response, await caseFileService.erasureRequests(actorId(request)));
  },
);

export const updateMyCaseFile: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(
      response,
      await caseFileService.updateMe(
        actorId(request),
        request.body,
      ),
    );
  },
);

export const acceptMyConsent: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(response, await caseFileService.acceptMyConsent(actorId(request)));
  },
);

export const submitMyCaseFile: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(response, await caseFileService.submitMyCase(actorId(request)));
  },
);

export const revokeMyConsent: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(response, await caseFileService.revokeMyConsent(actorId(request)));
  },
);

export const exportCaseFile: RequestHandler = handle(
  async (request, response) => {
    const caseFile = await caseFileService.get(
      actorId(request),
      request.params.id,
    );
    const pdf = createCaseFilePdf(caseFile);
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      'attachment; filename="ficha-consultorio.pdf"',
    );
    response.setHeader('Cache-Control', 'no-store');
    await pipeline(pdf, response);
  },
);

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

export const activateCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.activate(actorId(request), request.params.id);
  sendSuccess(response, result);
});

export const eraseCaseFile: RequestHandler = handle(async (request, response) => {
  const result = await caseFileService.erase(actorId(request), request.params.id);
  sendSuccess(response, result);
});

export const resolveErasureRequest: RequestHandler = handle(
  async (request, response) => {
    sendSuccess(
      response,
      await caseFileService.resolveErasureRequest(
        actorId(request),
        request.params.id,
      ),
    );
  },
);
