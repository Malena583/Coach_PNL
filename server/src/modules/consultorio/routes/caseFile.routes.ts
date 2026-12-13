import { Router } from 'express';
import { authorize } from '../../../common/middleware/authorize';
import { authenticate } from '../../../common/middleware/authenticate';
import {
  validate,
  validateParams,
  validateQuery,
} from '../../../common/middleware/validate';
import {
  caseFileCreateSchema,
  caseFileIdParamsSchema,
  caseFileListQuerySchema,
  caseFileSectionSchemas,
} from '../schema/caseFile.schema';
import * as controller from '../controller/caseFile.controller';

const caseFileRouter = Router();

caseFileRouter.get(
  '/clients',
  authenticate,
  authorize('casefile:read'),
  controller.listClients,
);
caseFileRouter.get(
  '/casefiles',
  authenticate,
  authorize('casefile:read'),
  validateQuery(caseFileListQuerySchema),
  controller.listCaseFiles,
);
caseFileRouter.post(
  '/casefiles',
  authenticate,
  authorize('casefile:create'),
  validate(caseFileCreateSchema),
  controller.createCaseFile,
);
caseFileRouter.get(
  '/casefiles/:id',
  authenticate,
  authorize('casefile:read'),
  validateParams(caseFileIdParamsSchema),
  controller.getCaseFile,
);

for (const section of Object.keys(caseFileSectionSchemas) as Array<
  keyof typeof caseFileSectionSchemas
>) {
  caseFileRouter.patch(
    `/casefiles/:id/sections/${section}`,
    authenticate,
    authorize('casefile:update'),
    validateParams(caseFileIdParamsSchema),
    validate(caseFileSectionSchemas[section]),
    controller.updateCaseFileSection(section),
  );
}

caseFileRouter.post(
  '/casefiles/:id/archive',
  authenticate,
  authorize('casefile:archive'),
  validateParams(caseFileIdParamsSchema),
  controller.archiveCaseFile,
);

export default caseFileRouter;
